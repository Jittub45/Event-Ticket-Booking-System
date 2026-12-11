import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'BookingManagementPassword123!';
const createdUserIds: number[] = [];
const createdEventIds: number[] = [];
const createdBookingIds: number[] = [];
const tokens: string[] = [];

async function createEvent(seats = 5, price = '12.50'): Promise<number> {
  const response = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${tokens[0]}`)
    .send({ eventCode: `MANAGE-${randomUUID()}`, name: 'Booking History Event',
      venue: 'Test Arena', category: 'conference',
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      ticketPrice: price, availableSeats: seats });
  if (response.status !== 201 || !Number.isInteger(response.body.id)) {
    throw new Error('Could not create booking management event fixture.');
  }
  createdEventIds.push(response.body.id);
  return response.body.id as number;
}

async function book(eventId: number, customer = 1, tickets = 1) {
  const response = await request(app).post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${tokens[customer]}`).send({ tickets });
  if (response.status !== 201 || !Number.isInteger(response.body.id)) {
    throw new Error('Could not create booking management booking fixture.');
  }
  createdBookingIds.push(response.body.id);
  return response.body as { id: number; totalPrice: string };
}

async function cancel(bookingId: number, customer = 1) {
  return request(app).post(`/api/bookings/${bookingId}/cancel`)
    .set('Authorization', `Bearer ${tokens[customer]}`);
}

async function seats(eventId: number): Promise<number> {
  const rows: Array<{ available_seats: number }> = await dataSource.query(
    'SELECT available_seats FROM events WHERE id = ?', [eventId],
  );
  return rows[0].available_seats;
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run booking management tests outside the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const hash = await bcrypt.hash(password, 12);
  for (const role of ['admin', 'customer', 'customer']) {
    const email = `manage-${randomUUID()}@example.test`;
    const result: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [`Manage ${role}`, email, hash, role],
    );
    createdUserIds.push(result.insertId);
    const login = await request(app).post('/api/auth/login').send({ email, password });
    if (login.status !== 200 || typeof login.body.token !== 'string') {
      throw new Error('Could not create management login fixture.');
    }
    tokens.push(login.body.token);
  }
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

describe('GET /api/bookings/me', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/bookings/me');
    expect(response.status).toBe(401);
  });

  it('returns only the authenticated user bookings with event details', async () => {
    const firstEvent = await createEvent();
    const secondEvent = await createEvent();
    const mine = await book(firstEvent, 1, 2);
    const theirs = await book(secondEvent, 2);
    const response = await request(app).get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokens[1]}`);
    expect(response.status).toBe(200);
    const myBooking = response.body.find((item: { id: number }) => item.id === mine.id);
    expect(myBooking).toMatchObject({
      id: mine.id, tickets: 2, totalPrice: '25.00', status: 'confirmed',
      event: { id: firstEvent, name: 'Booking History Event', venue: 'Test Arena', category: 'conference', startsAt: expect.any(String) },
    });
    expect(response.body.map((item: { id: number }) => item.id)).not.toContain(theirs.id);
  });

  it('preserves historical price in booking history after an event price update', async () => {
    const eventId = await createEvent(5, '0.10');
    const booking = await book(eventId, 1, 3);
    await dataSource.query('UPDATE events SET ticket_price = ? WHERE id = ?', ['1.00', eventId]);
    const response = await request(app).get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokens[1]}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: booking.id, totalPrice: '0.30' }),
    ]));
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('requires authentication', async () => {
    const response = await request(app).post('/api/bookings/1/cancel');
    expect(response.status).toBe(401);
  });

  it('allows the owner to cancel before start, retains the record, and restores seats', async () => {
    const eventId = await createEvent(5);
    const booking = await book(eventId, 1, 2);
    expect(await seats(eventId)).toBe(3);
    const response = await cancel(booking.id);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: booking.id, status: 'cancelled', tickets: 2 });
    expect(await seats(eventId)).toBe(5);
    const rows: Array<{ status: string }> = await dataSource.query('SELECT status FROM bookings WHERE id = ?', [booking.id]);
    expect(rows).toEqual([{ status: 'cancelled' }]);
    const history = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${tokens[1]}`);
    expect(history.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: booking.id, status: 'cancelled' }),
    ]));
  });

  it('rejects another user without changing status or restoring seats', async () => {
    const eventId = await createEvent(3);
    const booking = await book(eventId, 1, 1);
    const response = await cancel(booking.id, 2);
    expect(response.status).toBe(403);
    expect(await seats(eventId)).toBe(2);
    const rows: Array<{ status: string }> = await dataSource.query('SELECT status FROM bookings WHERE id = ?', [booking.id]);
    expect(rows).toEqual([{ status: 'confirmed' }]);
  });

  it('rejects cancellation after the event starts', async () => {
    const eventId = await createEvent(3);
    const booking = await book(eventId);
    await dataSource.query('UPDATE events SET starts_at = ? WHERE id = ?', [new Date(Date.now() - 86_400_000), eventId]);
    const response = await cancel(booking.id);
    expect(response.status).toBe(400);
    expect(await seats(eventId)).toBe(2);
    const rows: Array<{ status: string }> = await dataSource.query('SELECT status FROM bookings WHERE id = ?', [booking.id]);
    expect(rows).toEqual([{ status: 'confirmed' }]);
  });

  it('rejects cancelling the same booking twice', async () => {
    const eventId = await createEvent(3);
    const booking = await book(eventId);
    expect((await cancel(booking.id)).status).toBe(200);
    const response = await cancel(booking.id);
    expect(response.status).toBe(409);
    expect(await seats(eventId)).toBe(3);
  });

  it('returns 404 for an unknown booking', async () => {
    const response = await cancel(2147483647);
    expect(response.status).toBe(404);
    expect(response.body.error).toMatch(/booking/i);
  });

  it('restores seats exactly once under concurrent cancellation requests', async () => {
    const eventId = await createEvent(3);
    const booking = await book(eventId, 1, 2);
    const responses = await Promise.all([cancel(booking.id), cancel(booking.id)]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await seats(eventId)).toBe(3);
    const rows: Array<{ status: string }> = await dataSource.query('SELECT status FROM bookings WHERE id = ?', [booking.id]);
    expect(rows).toEqual([{ status: 'cancelled' }]);
  });
});
