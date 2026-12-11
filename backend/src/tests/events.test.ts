import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'EventTestPassword123!';
const createdUserIds: number[] = [];
const createdEventIds: number[] = [];
let adminToken: string;
let customerToken: string;

function eventBody(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: `EV-${randomUUID()}`,
    name: 'Future Concert',
    venue: 'City Hall',
    category: 'concert',
    startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    ticketPrice: '49.95',
    availableSeats: 40,
    ...overrides,
  };
}

async function createEvent(body = eventBody()) {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(body);
  if (response.status === 201 && Number.isInteger(response.body.id)) {
    createdEventIds.push(response.body.id);
  }
  return response;
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run event tests outside the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const hash = await bcrypt.hash(password, 12);
  for (const role of ['admin', 'customer']) {
    const email = `event-${role}-${randomUUID()}@example.test`;
    const result: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [`Event ${role}`, email, hash, role],
    );
    createdUserIds.push(result.insertId);
    const login = await request(app).post('/api/auth/login').send({ email, password });
    if (login.status !== 200 || typeof login.body.token !== 'string') {
      throw new Error(`Could not create ${role} login fixture.`);
    }
    if (role === 'admin') adminToken = login.body.token;
    else customerToken = login.body.token;
  }
});

afterAll(async () => {
  if (!dataSource.isInitialized) return;
  try {
    if (dataSource.options.database !== testDatabase) {
      throw new Error('Refusing to clean up outside the isolated test database.');
    }
    if (createdEventIds.length) {
      await dataSource.query(
        `DELETE FROM events WHERE id IN (${createdEventIds.map(() => '?').join(', ')})`,
        createdEventIds,
      );
    }
    if (createdUserIds.length) {
      await dataSource.query(
        `DELETE FROM users WHERE id IN (${createdUserIds.map(() => '?').join(', ')})`,
        createdUserIds,
      );
    }
  } finally {
    await dataSource.destroy();
  }
});

describe('event management', () => {
  it('requires authentication to view events', async () => {
    const response = await request(app).get('/api/events');
    expect(response.status).toBe(401);
  });

  it('rejects a customer trying to create an event', async () => {
    const response = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`).send(eventBody());
    expect(response.status).toBe(403);
  });

  it('creates and persists an event with all required fields', async () => {
    const body = eventBody();
    const response = await createEvent(body);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: expect.any(Number),
      eventCode: body.eventCode,
      name: body.name,
      venue: body.venue,
      category: body.category,
      startsAt: body.startsAt,
      ticketPrice: body.ticketPrice,
      availableSeats: body.availableSeats,
    });
    const rows: Array<{ id: number; event_code: string }> = await dataSource.query(
      'SELECT id, event_code FROM events WHERE id = ?', [response.body.id],
    );
    expect(rows).toEqual([{ id: response.body.id, event_code: body.eventCode }]);
  });

  it.each(['eventCode', 'name', 'venue', 'category', 'startsAt', 'ticketPrice', 'availableSeats'])(
    'rejects missing required field %s', async (field) => {
      const body = eventBody();
      delete (body as Record<string, unknown>)[field];
      const response = await createEvent(body);
      expect(response.status).toBe(400);
      expect(response.body.error).toEqual(expect.any(String));
    },
  );

  it.each([
    { ticketPrice: '-1.00' },
    { ticketPrice: '12.345' },
    { ticketPrice: 'NaN' },
    { availableSeats: -1 },
    { availableSeats: 1.5 },
    { startsAt: 'tomorrow' },
    { startsAt: '2027-01-01T12:00:00' },
    { startsAt: '2030-02-30T12:00:00Z' },
    { eventCode: '   ' },
  ])('rejects invalid event input %j', async (override) => {
    const response = await createEvent(eventBody(override));
    expect(response.status).toBe(400);
  });

  it('rejects duplicate event codes with a clear conflict error', async () => {
    const first = eventBody();
    expect((await createEvent(first)).status).toBe(201);
    const response = await createEvent(eventBody({ eventCode: first.eventCode }));
    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/event code/i);
  });

  it('stores offset event times as UTC in MySQL', async () => {
    const response = await createEvent(eventBody({ startsAt: '2030-06-01T18:30:00+05:30' }));
    expect(response.status).toBe(201);
    expect(response.body.startsAt).toBe('2030-06-01T13:00:00.000Z');
    const rows: Array<{ utcTime: string }> = await dataSource.query(
      "SELECT DATE_FORMAT(starts_at, '%Y-%m-%dT%H:%i:%s') AS utcTime FROM events WHERE id = ?",
      [response.body.id],
    );
    expect(rows).toEqual([{ utcTime: '2030-06-01T13:00:00' }]);
  });

  it('lists upcoming events and excludes past events', async () => {
    const upcoming = await createEvent();
    const past = await createEvent(eventBody({ startsAt: new Date(Date.now() - 86_400_000).toISOString() }));
    expect(upcoming.status).toBe(201);
    expect(past.status).toBe(201);
    const response = await request(app).get('/api/events').set('Authorization', `Bearer ${customerToken}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(expect.arrayContaining([expect.objectContaining({ id: upcoming.body.id })]));
    expect(response.body).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: past.body.id })]));
  });

  it('allows an admin to update an event', async () => {
    const created = await createEvent();
    expect(created.status).toBe(201);
    const update = eventBody({ name: 'Updated Concert' });
    const response = await request(app).put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`).send(update);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: created.body.id, name: 'Updated Concert', eventCode: update.eventCode });
  });

  it('rejects a duplicate event code during update', async () => {
    const first = await createEvent();
    const second = await createEvent();
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const response = await request(app).put(`/api/events/${second.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(eventBody({ eventCode: first.body.eventCode }));
    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/event code/i);
  });

  it('rejects a customer attempting to update or delete an event', async () => {
    const created = await createEvent();
    expect(created.status).toBe(201);
    const update = await request(app).put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${customerToken}`).send(eventBody());
    const deletion = await request(app).delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(update.status).toBe(403);
    expect(deletion.status).toBe(403);
  });

  it('allows an admin to delete an event without bookings', async () => {
    const created = await createEvent();
    expect(created.status).toBe(201);
    const response = await request(app).delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(response.status).toBe(204);
    const rows: Array<{ id: number }> = await dataSource.query('SELECT id FROM events WHERE id = ?', [created.body.id]);
    expect(rows).toHaveLength(0);
  });

  it('returns 404 for updating or deleting an unknown event', async () => {
    const update = await request(app).put('/api/events/2147483647')
      .set('Authorization', `Bearer ${adminToken}`).send(eventBody());
    const deletion = await request(app).delete('/api/events/2147483647')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(update.status).toBe(404);
    expect(deletion.status).toBe(404);
    expect(update.body.error).toMatch(/event/i);
    expect(deletion.body.error).toMatch(/event/i);
  });
});
