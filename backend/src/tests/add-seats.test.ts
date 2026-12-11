import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'AddSeatsTestPassword123!';
const createdUserIds: number[] = [];
const createdEventIds: number[] = [];
let adminToken: string;
let customerToken: string;
let eventId: number;
let emptyEventId: number;

async function availableSeats(id: number): Promise<number> {
  const rows: Array<{ available_seats: number }> = await dataSource.query(
    'SELECT available_seats FROM events WHERE id = ?', [id],
  );
  return rows[0].available_seats;
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run add-seats tests outside the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const hash = await bcrypt.hash(password, 12);
  for (const role of ['admin', 'customer']) {
    const email = `seats-${role}-${randomUUID()}@example.test`;
    const result: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [`Seats ${role}`, email, hash, role],
    );
    createdUserIds.push(result.insertId);
    const login = await request(app).post('/api/auth/login').send({ email, password });
    if (login.status !== 200 || typeof login.body.token !== 'string') {
      throw new Error(`Could not create ${role} fixture.`);
    }
    if (role === 'admin') adminToken = login.body.token;
    else customerToken = login.body.token;
  }
  for (const seats of [10, 0]) {
    const response = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: `SEATS-${randomUUID()}`, name: 'Seats Test', venue: 'Test Hall',
        category: 'concert', startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: '10.00', availableSeats: seats });
    if (response.status !== 201 || !Number.isInteger(response.body.id)) {
      throw new Error('Could not create add-seats event fixture.');
    }
    createdEventIds.push(response.body.id);
  }
  [eventId, emptyEventId] = createdEventIds;
});

afterAll(async () => {
  if (!dataSource.isInitialized) return;
  try {
    if (dataSource.options.database !== testDatabase) {
      throw new Error('Refusing to clean up outside the isolated test database.');
    }
    if (createdEventIds.length) {
      await dataSource.query(`DELETE FROM events WHERE id IN (${createdEventIds.map(() => '?').join(', ')})`, createdEventIds);
    }
    if (createdUserIds.length) {
      await dataSource.query(`DELETE FROM users WHERE id IN (${createdUserIds.map(() => '?').join(', ')})`, createdUserIds);
    }
  } finally {
    await dataSource.destroy();
  }
});

describe('POST /api/events/:id/add-seats', () => {
  it('requires authentication', async () => {
    const response = await request(app).post(`/api/events/${eventId}/add-seats`).send({ seats: 1 });
    expect(response.status).toBe(401);
  });

  it('rejects a customer', async () => {
    const response = await request(app).post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${customerToken}`).send({ seats: 1 });
    expect(response.status).toBe(403);
  });

  it('adds seats and persists the new availability', async () => {
    const before = await availableSeats(eventId);
    const response = await request(app).post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`).send({ seats: 5 });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: eventId, availableSeats: before + 5 });
    expect(await availableSeats(eventId)).toBe(before + 5);
  });

  it.each([{ seats: 0 }, { seats: -1 }, { seats: 1.5 }, { seats: '5' }, {}])(
    'rejects invalid seat addition %j without changing availability', async (body) => {
      const before = await availableSeats(eventId);
      const response = await request(app).post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`).send(body);
      expect(response.status).toBe(400);
      expect(response.body.error).toEqual(expect.any(String));
      expect(await availableSeats(eventId)).toBe(before);
    },
  );

  it('returns 404 for an unknown event', async () => {
    const response = await request(app).post('/api/events/2147483647/add-seats')
      .set('Authorization', `Bearer ${adminToken}`).send({ seats: 1 });
    expect(response.status).toBe(404);
    expect(response.body.error).toMatch(/event/i);
  });

  it('adds seats correctly under concurrent requests', async () => {
    const responses = await Promise.all([2, 3].map((seats) =>
      request(app).post(`/api/events/${emptyEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`).send({ seats }),
    ));
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await availableSeats(emptyEventId)).toBe(5);
  });
});
