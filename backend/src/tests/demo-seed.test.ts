import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { dataSource } from '../database/data-source';
import { seedDemo } from '../database/seed-demo';
import { Event } from '../entities/event.entity';

const codes = ['DEMO-JAZZ', 'DEMO-THEATRE', 'DEMO-TECH', 'DEMO-FOOD', 'DEMO-FILM'];
const email = `demo-admin-${randomUUID()}@example.test`;
const password = 'SyntheticAdminPassword123!';
let userId: number | undefined;
let eventIds: number[] = [];

beforeAll(async () => {
  if (dataSource.options.database !== 'event_ticket_booking_test') {
    throw new Error('Demo seed test requires the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const existing = await dataSource.getRepository(Event).createQueryBuilder('event')
    .where('event.eventCode IN (:...codes)', { codes }).getCount();
  if (existing) throw new Error('Refusing to alter preexisting demo events.');
});

afterAll(async () => {
  if (dataSource.isInitialized) {
    for (const id of eventIds) await dataSource.query('DELETE FROM events WHERE id = ?', [id]);
    if (userId) await dataSource.query('DELETE FROM users WHERE id = ?', [userId]);
    await dataSource.destroy();
  }
});

it('creates fictional events once and preserves later administrator changes', async () => {
  await seedDemo(dataSource, email, password);
  const users = await dataSource.query('SELECT id, role FROM users WHERE email = ?', [email]);
  userId = users[0]?.id;
  expect(users).toHaveLength(1);
  expect(users[0].role).toBe('admin');

  const events = await dataSource.query('SELECT id, event_code, starts_at FROM events WHERE event_code IN (?)', [codes]);
  eventIds = events.map((event: { id: number }) => event.id);
  expect(events).toHaveLength(codes.length);
  expect(events.every((event: { starts_at: Date }) => event.starts_at > new Date())).toBe(true);

  await dataSource.query('UPDATE events SET available_seats = 99 WHERE id = ?', [eventIds[0]]);
  await seedDemo(dataSource, email, password);
  const after = await dataSource.query('SELECT available_seats FROM events WHERE id = ?', [eventIds[0]]);
  expect(after[0].available_seats).toBe(99);
  const userCount = await dataSource.query('SELECT COUNT(*) AS n FROM users WHERE email = ?', [email]);
  expect(Number(userCount[0].n)).toBe(1);
});
