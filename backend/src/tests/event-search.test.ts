import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'SearchTestPassword123!';
const createdUserIds: number[] = [];
const createdEventIds: number[] = [];
const dates = [1, 2, 3, -1].map((days) => new Date(Date.now() + days * 86_400_000));
let customerToken: string;
let jazzId: number;
let techId: number;
let footballId: number;

async function createFixtureEvent(token: string, name: string, venue: string, category: string, startsAt: Date, ticketPrice: string) {
  const response = await request(app).post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ eventCode: `SEARCH-${randomUUID()}`, name, venue, category, startsAt: startsAt.toISOString(), ticketPrice, availableSeats: 25 });
  if (response.status !== 201 || !Number.isInteger(response.body.id)) {
    throw new Error('Could not create event search fixture.');
  }
  createdEventIds.push(response.body.id);
  return response.body.id as number;
}

async function search(query: object = {}) {
  return request(app).get('/api/events/search')
    .set('Authorization', `Bearer ${customerToken}`).query(query);
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run search tests outside the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
  const hash = await bcrypt.hash(password, 12);
  const tokens: Record<string, string> = {};
  for (const role of ['admin', 'customer']) {
    const email = `search-${role}-${randomUUID()}@example.test`;
    const result: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [`Search ${role}`, email, hash, role],
    );
    createdUserIds.push(result.insertId);
    const login = await request(app).post('/api/auth/login').send({ email, password });
    if (login.status !== 200 || typeof login.body.token !== 'string') {
      throw new Error(`Could not create search ${role} fixture.`);
    }
    tokens[role] = login.body.token;
  }
  customerToken = tokens.customer;
  jazzId = await createFixtureEvent(tokens.admin, 'Jazz Night', 'City Hall', 'concert', dates[0], '10.00');
  techId = await createFixtureEvent(tokens.admin, 'Tech Summit', 'Expo Hall', 'conference', dates[1], '25.00');
  footballId = await createFixtureEvent(tokens.admin, 'Football Final', 'City Stadium', 'sports', dates[2], '50.00');
  await createFixtureEvent(tokens.admin, 'Past Concert', 'Old Hall', 'concert', dates[3], '5.00');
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

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/events/search');
    expect(response.status).toBe(401);
  });

  it('returns all upcoming events with no filters and excludes past events', async () => {
    const response = await search();
    expect(response.status).toBe(200);
    const ids = response.body.map((event: { id: number }) => event.id);
    expect(ids).toEqual(expect.arrayContaining([jazzId, techId, footballId]));
    expect(ids).not.toContain(createdEventIds[3]);
  });

  it.each([
    ['name', 'jAzZ', 0],
    ['venue', 'city', 0],
    ['category', 'sports', 2],
  ])('filters by %s', async (filter, value, expectedIndex) => {
    const response = await search({ [filter]: value });
    expect(response.status).toBe(200);
    const ids = response.body.map((event: { id: number }) => event.id);
    expect(ids).toContain(createdEventIds[expectedIndex]);
    if (filter !== 'venue') expect(ids).toHaveLength(1);
    else expect(ids).toEqual(expect.arrayContaining([jazzId, footballId]));
  });

  it('filters by a date range with inclusive boundaries', async () => {
    const response = await search({ dateFrom: dates[1].toISOString(), dateTo: dates[2].toISOString() });
    expect(response.status).toBe(200);
    expect(response.body.map((event: { id: number }) => event.id)).toEqual([techId, footballId]);
  });

  it('filters by a price range with inclusive boundaries', async () => {
    const response = await search({ minPrice: '25.00', maxPrice: '50.00' });
    expect(response.status).toBe(200);
    expect(response.body.map((event: { id: number }) => event.id)).toEqual([techId, footballId]);
  });

  it('combines text, date, and price filters', async () => {
    const response = await search({ name: 'tech', venue: 'expo', category: 'conference', dateFrom: dates[1].toISOString(), maxPrice: '25.00' });
    expect(response.status).toBe(200);
    expect(response.body.map((event: { id: number }) => event.id)).toEqual([techId]);
  });

  it('returns an empty list when nothing matches', async () => {
    const response = await search({ name: 'unlisted event' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('treats SQL-looking text as search text', async () => {
    const response = await search({ name: "' OR 1=1 --" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it.each([
    { name: '%' },
    { venue: '_' },
  ])('treats SQL wildcard characters as literal search text: %j', async (query) => {
    const response = await search(query);
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it.each([
    { dateFrom: 'not-a-date' },
    { dateTo: '2030-01-01T12:00:00' },
    { dateFrom: dates[2].toISOString(), dateTo: dates[0].toISOString() },
    { minPrice: '-1' },
    { maxPrice: '1.123' },
    { minPrice: '50.00', maxPrice: '25.00' },
    { name: '   ' },
  ])('rejects invalid filter %j', async (query) => {
    const response = await search(query);
    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));
  });
});
