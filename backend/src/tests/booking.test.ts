import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'BookingTestPassword123!';
const createdUserIds: number[] = [];
const createdEventIds: number[] = [];
const createdBookingIds: number[] = [];
const tokens: string[] = [];
let futureEventId: number;
let soldOutEventId: number;
let pastEventId: number;
let invalidEventId: number;

async function createEvent(seats: number, startsAt: Date, ticketPrice = '19.95') {
  const response = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${tokens[0]}`)
    .send({
      eventCode: `BOOK-${randomUUID()}`,
      name: 'Booking Test Event', venue: 'Test Hall', category: 'concert',
      startsAt: startsAt.toISOString(), ticketPrice, availableSeats: seats,
    });
  if (response.status !== 201 || !Number.isInteger(response.body.id)) {
    throw new Error('Could not create booking event fixture.');
  }
  createdEventIds.push(response.body.id);
  return response.body.id as number;
}

async function book(eventId: number, body: object, token = tokens[1]) {
  const response = await request(app).post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`).send(body);
  if (response.status === 201 && Number.isInteger(response.body.id)) {
    createdBookingIds.push(response.body.id);
  }
  return response;
}

async function seats(eventId: number): Promise<number> {
  const rows: Array<{ available_seats: number }> = await dataSource.query(
    'SELECT available_seats FROM events WHERE id = ?', [eventId],
  );
  return rows[0].available_seats;
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run booking tests outside the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const hash = await bcrypt.hash(password, 12);
  for (const role of ['admin', 'customer', 'customer']) {
    const email = `booking-${randomUUID()}@example.test`;
    const result: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [`Booking ${role}`, email, hash, role],
    );
    createdUserIds.push(result.insertId);
    const login = await request(app).post('/api/auth/login').send({ email, password });
    if (login.status !== 200 || typeof login.body.token !== 'string') {
      throw new Error('Could not create booking login fixture.');
    }
    tokens.push(login.body.token);
  }
  futureEventId = await createEvent(3, new Date(Date.now() + 86_400_000));
  soldOutEventId = await createEvent(0, new Date(Date.now() + 86_400_000));
  pastEventId = await createEvent(3, new Date(Date.now() - 86_400_000));
  invalidEventId = await createEvent(3, new Date(Date.now() + 86_400_000));
});

afterAll(async () => {
  if (!dataSource.isInitialized) return;
  try {
    if (dataSource.options.database !== testDatabase) {
      throw new Error('Refusing to clean up outside the isolated test database.');
    }
    if (createdBookingIds.length) {
      await dataSource.query(`DELETE FROM bookings WHERE id IN (${createdBookingIds.map(() => '?').join(', ')})`, createdBookingIds);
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

describe('POST /api/events/:id/book', () => {
  it('requires authentication', async () => {
    const response = await request(app).post(`/api/events/${futureEventId}/book`).send({ tickets: 1 });
    expect(response.status).toBe(401);
  });

  it('books tickets, decreases seats, and persists user, event, price, time, and confirmed status', async () => {
    const before = await seats(futureEventId);
    const response = await book(futureEventId, { tickets: 2, userId: createdUserIds[2] });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: expect.any(Number), userId: createdUserIds[1], eventId: futureEventId,
      tickets: 2, totalPrice: '39.90', status: 'confirmed', bookedAt: expect.any(String),
    });
    expect(Date.parse(response.body.bookedAt)).toBeGreaterThan(0);
    expect(await seats(futureEventId)).toBe(before - 2);
    const rows: Array<{ user_id: number; event_id: number; tickets: number; total_price: string; status: string }> =
      await dataSource.query('SELECT user_id, event_id, tickets, total_price, status FROM bookings WHERE id = ?', [response.body.id]);
    expect(rows).toEqual([{ user_id: createdUserIds[1], event_id: futureEventId, tickets: 2, total_price: '39.90', status: 'confirmed' }]);
  });

  it.each([{ tickets: 0 }, { tickets: -1 }, { tickets: 1.5 }, { tickets: '2' }, {}])(
    'rejects invalid ticket count %j without changing seats', async (body) => {
      const before = await seats(invalidEventId);
      const response = await book(invalidEventId, body);
      expect(response.status).toBe(400);
      expect(response.body.error).toEqual(expect.any(String));
      expect(await seats(invalidEventId)).toBe(before);
    },
  );

  it('rejects a request exceeding available seats without changing seats', async () => {
    const before = await seats(invalidEventId);
    const response = await book(invalidEventId, { tickets: 4 });
    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/seat/i);
    expect(await seats(invalidEventId)).toBe(before);
  });

  it('rejects sold-out events without changing seats', async () => {
    const response = await book(soldOutEventId, { tickets: 1 });
    expect(response.status).toBe(409);
    expect(await seats(soldOutEventId)).toBe(0);
  });

  it('rejects a past event without changing seats', async () => {
    const before = await seats(pastEventId);
    const response = await book(pastEventId, { tickets: 1 });
    expect(response.status).toBe(400);
    expect(await seats(pastEventId)).toBe(before);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await book(2147483647, { tickets: 1 });
    expect(response.status).toBe(404);
    expect(response.body.error).toMatch(/event/i);
  });

  it('preserves the price at booking time after the event price changes', async () => {
    const eventId = await createEvent(5, new Date(Date.now() + 86_400_000), '0.10');
    const booking = await book(eventId, { tickets: 3 });
    expect(booking.status).toBe(201);
    expect(booking.body.totalPrice).toBe('0.30');
    const event: Array<{ event_code: string; name: string; venue: string; category: string; starts_at: Date; available_seats: number }> =
      await dataSource.query('SELECT event_code, name, venue, category, starts_at, available_seats FROM events WHERE id = ?', [eventId]);
    const update = await request(app).put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokens[0]}`).send({
        eventCode: event[0].event_code, name: event[0].name, venue: event[0].venue,
        category: event[0].category, startsAt: event[0].starts_at.toISOString(),
        ticketPrice: '1.00', availableSeats: event[0].available_seats,
      });
    expect(update.status).toBe(200);
    const rows: Array<{ total_price: string }> = await dataSource.query('SELECT total_price FROM bookings WHERE id = ?', [booking.body.id]);
    expect(rows).toEqual([{ total_price: '0.30' }]);
  });

  it('does not oversell under simultaneous requests for the final seat', async () => {
    const eventId = await createEvent(1, new Date(Date.now() + 86_400_000));
    const responses = await Promise.all([
      book(eventId, { tickets: 1 }, tokens[1]),
      book(eventId, { tickets: 1 }, tokens[2]),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(await seats(eventId)).toBe(0);
    const rows: Array<{ n: string }> = await dataSource.query('SELECT COUNT(*) AS n FROM bookings WHERE event_id = ?', [eventId]);
    expect(Number(rows[0].n)).toBe(1);
  });

  it('rolls back a seat update if booking persistence fails', async () => {
    const eventId = await createEvent(1, new Date(Date.now() + 86_400_000));
    const missingUserId = 2147483647;
    const existing: Array<{ id: number }> = await dataSource.query('SELECT id FROM users WHERE id = ?', [missingUserId]);
    expect(existing).toHaveLength(0);
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('Test JWT secret is missing.');
    const staleToken = jwt.sign({ id: missingUserId, role: 'customer' }, secret, { algorithm: 'HS256', expiresIn: '1h' });
    const response = await book(eventId, { tickets: 1 }, staleToken);
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error.' });
    expect(await seats(eventId)).toBe(1);
    const rows: Array<{ n: string }> = await dataSource.query('SELECT COUNT(*) AS n FROM bookings WHERE event_id = ?', [eventId]);
    expect(Number(rows[0].n)).toBe(0);
  });

  it('rejects deleting an event with a booking and preserves both records', async () => {
    const eventId = await createEvent(2, new Date(Date.now() + 86_400_000));
    const booking = await book(eventId, { tickets: 1 });
    expect(booking.status).toBe(201);
    const response = await request(app).delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokens[0]}`);
    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/booking/i);
    expect(await seats(eventId)).toBe(1);
    const rows: Array<{ id: number }> = await dataSource.query('SELECT id FROM bookings WHERE id = ?', [booking.body.id]);
    expect(rows).toEqual([{ id: booking.body.id }]);
  });
});
