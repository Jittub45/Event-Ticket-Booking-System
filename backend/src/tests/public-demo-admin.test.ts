import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const demoEmail = 'demo.admin@evently.example';
const demoPassword = 'EventlyDemoAdmin2026!';
const createdIds: number[] = [];
let demoId: number;
let demoToken: string;
let baselineId: number;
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
  const hash = await bcrypt.hash(demoPassword, 12);
  const inserted: { insertId: number } = await dataSource.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Public Demo Administrator', demoEmail, hash, 'admin'],
  );
  demoId = inserted.insertId;
  const login = await request(app).post('/api/auth/login').send({ email: demoEmail, password: demoPassword });
  expect(login.status).toBe(200);
  demoToken = login.body.token;
  const baseline = await dataSource.getRepository('events').save(eventBody(`BASE-${randomUUID()}`));
  baselineId = baseline.id;
  createdIds.push(baselineId);
});

afterAll(async () => {
  if (dataSource.isInitialized) {
    for (const id of createdIds) await dataSource.query('DELETE FROM events WHERE id = ?', [id]);
    if (demoId) await dataSource.query('DELETE FROM users WHERE id = ?', [demoId]);
    await dataSource.destroy();
  }
  if (originalFlag === undefined) delete process.env.PUBLIC_DEMO_ADMIN_ENABLED;
  else process.env.PUBLIC_DEMO_ADMIN_ENABLED = originalFlag;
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
