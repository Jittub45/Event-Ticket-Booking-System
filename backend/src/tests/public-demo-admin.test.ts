import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';
import { seedPublicDemoAdmin } from '../database/seed-demo';
import { resetPublicDemoEvents } from '../database/reset-public-demo';

const demoEmail = 'demo.admin@evently.example';
const demoPassword = 'EventlyDemoAdmin2026!';
const createdIds: number[] = [];
let demoId: number;
let demoToken: string;
let baselineId: number;
let customerId: number;
let bookingId: number;
const originalFlag = process.env.PUBLIC_DEMO_ADMIN_ENABLED;

function eventBody(code = `PLAY-${randomUUID()}`) {
  return {
    eventCode: code, name: 'Fictional Demo Event', venue: 'Test Hall', category: 'Music',
    startsAt: new Date(Date.now() + 86_400_000).toISOString(), ticketPrice: '10.00', availableSeats: 10,
  };
}

beforeAll(async () => {
  if (dataSource.options.database !== 'event_ticket_booking_test')
    throw new Error('Public demo tests require isolated MySQL.');
  process.env.PUBLIC_DEMO_ADMIN_ENABLED = 'true';
  await dataSource.initialize();
  await dataSource.runMigrations();
  const existing = await dataSource.query('SELECT id FROM users WHERE email = ?', [demoEmail]);
  if (existing.length) throw new Error('Refusing to replace an existing demo administrator.');
  await seedPublicDemoAdmin(dataSource);
  await seedPublicDemoAdmin(dataSource);
  const seeded = await dataSource.query('SELECT id, role FROM users WHERE email = ?', [demoEmail]);
  expect(seeded).toHaveLength(1);
  expect(seeded[0].role).toBe('admin');
  demoId = seeded[0].id;
  const login = await request(app).post('/api/auth/login').send({ email: demoEmail, password: demoPassword });
  expect(login.status).toBe(200);
  demoToken = login.body.token;
  const baseline = await dataSource.getRepository('events').save(eventBody(`BASE-${randomUUID()}`));
  baselineId = baseline.id;
  createdIds.push(baselineId);
});

afterAll(async () => {
  if (dataSource.isInitialized) {
    if (bookingId) await dataSource.query('DELETE FROM bookings WHERE id = ?', [bookingId]);
    for (const id of createdIds) await dataSource.query('DELETE FROM events WHERE id = ?', [id]);
    if (customerId) await dataSource.query('DELETE FROM users WHERE id = ?', [customerId]);
    if (demoId) await dataSource.query('DELETE FROM users WHERE id = ?', [demoId]);
    await dataSource.destroy();
  }
  if (originalFlag === undefined) delete process.env.PUBLIC_DEMO_ADMIN_ENABLED;
  else process.env.PUBLIC_DEMO_ADMIN_ENABLED = originalFlag;
});

it('rejects non-PLAY codes and duplicate codes in the public demo', async () => {
  const auth = `Bearer ${demoToken}`;
  expect((await request(app).post('/api/events').set('Authorization', auth)
    .send(eventBody(`DEMO-${randomUUID()}`))).status).toBe(403);
  const body = eventBody();
  const created = await request(app).post('/api/events').set('Authorization', auth).send(body);
  expect(created.status).toBe(201);
  createdIds.push(created.body.id);
  const duplicate = await request(app).post('/api/events').set('Authorization', auth).send(body);
  expect(duplicate.status).toBe(409);
});

it('keeps a PLAY event read-only once another user has booked it', async () => {
  const hash = await bcrypt.hash('CustomerPassword123!', 12);
  const inserted: { insertId: number } = await dataSource.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Demo Customer', `demo-customer-${randomUUID()}@example.test`, hash, 'customer'],
  );
  customerId = inserted.insertId;
  const created = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${demoToken}`).send(eventBody());
  expect(created.status).toBe(201);
  createdIds.push(created.body.id);
  const booked: { insertId: number } = await dataSource.query(
    'INSERT INTO bookings (user_id, event_id, tickets, total_price, status) VALUES (?, ?, ?, ?, ?)',
    [customerId, created.body.id, 1, '10.00', 'confirmed'],
  );
  bookingId = booked.insertId;
  const response = await request(app).put(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${demoToken}`).send(eventBody(created.body.eventCode));
  expect(response.status).toBe(409);
  const seats = await request(app).post(`/api/events/${created.body.id}/add-seats`)
    .set('Authorization', `Bearer ${demoToken}`).send({ seats: 1 });
  expect(seats.status).toBe(409);
  const deletion = await request(app).delete(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${demoToken}`);
  expect(deletion.status).toBe(409);
});

it('blocks the public demo administrator from editing baseline events', async () => {
  const response = await request(app).put(`/api/events/${baselineId}`)
    .set('Authorization', `Bearer ${demoToken}`).send(eventBody());
  expect(response.status).toBe(403);
  const stored = await dataSource.query('SELECT name FROM events WHERE id = ?', [baselineId]);
  expect(stored[0].name).toBe('Fictional Demo Event');
});

it('allows public demo creation, editing, seat addition and deletion of its own fixture', async () => {
  const created = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${demoToken}`).send(eventBody());
  expect(created.status).toBe(201);
  createdIds.push(created.body.id);
  const updated = await request(app).put(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${demoToken}`)
    .send(eventBody(created.body.eventCode));
  expect(updated.status).toBe(200);
  const seats = await request(app).post(`/api/events/${created.body.id}/add-seats`)
    .set('Authorization', `Bearer ${demoToken}`).send({ seats: 3 });
  expect(seats.status).toBe(200);
  expect(seats.body.availableSeats).toBe(13);
  const deleted = await request(app).delete(`/api/events/${created.body.id}`)
    .set('Authorization', `Bearer ${demoToken}`);
  expect(deleted.status).toBe(204);
  createdIds.pop();
});

it('blocks public demo deletion and seat addition on baseline events', async () => {
  const auth = `Bearer ${demoToken}`;
  expect((await request(app).delete(`/api/events/${baselineId}`).set('Authorization', auth)).status).toBe(403);
  expect((await request(app).post(`/api/events/${baselineId}/add-seats`)
    .set('Authorization', auth).send({ seats: 1 })).status).toBe(403);
});

it('rate limits repeated public demo mutations', async () => {
  let limited = false;
  for (let attempt = 0; attempt < 31; attempt += 1) {
    const response = await request(app).put(`/api/events/${baselineId}`)
      .set('Authorization', `Bearer ${demoToken}`).send(eventBody());
    if (response.status === 429) { limited = true; break; }
    expect(response.status).toBe(403);
  }
  expect(limited).toBe(true);
});

it('resets only unbooked PLAY fixtures and preserves baseline and booking records', async () => {
  const dryRun = await resetPublicDemoEvents(dataSource);
  expect(dryRun).toBeGreaterThan(0);
  const removed = await resetPublicDemoEvents(dataSource, true);
  expect(removed).toBe(dryRun);
  const baseline = await dataSource.query('SELECT id FROM events WHERE id = ?', [baselineId]);
  const booked = await dataSource.query('SELECT id FROM bookings WHERE id = ?', [bookingId]);
  expect(baseline).toHaveLength(1);
  expect(booked).toHaveLength(1);
});
