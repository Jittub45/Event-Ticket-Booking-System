import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'ExamplePassword123!';

function uniqueEmail(): string {
  return `registration-${randomUUID()}@example.test`;
}

function validRegistration(email = uniqueEmail()) {
  return { name: 'Test User', email, password };
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run registration tests outside the test database.');
  }

  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.query('SELECT 1');
});

afterAll(async () => {
  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }
});

describe('POST /api/auth/register', () => {
  it('registers a user with name, email, and password without exposing password data', async () => {
    const registration = validRegistration();

    const response = await request(app).post('/api/auth/register').send(registration);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: registration.name,
      email: registration.email,
    });
    expect(JSON.stringify(response.body)).not.toMatch(/password|hash/i);
    expect(JSON.stringify(response.body)).not.toContain(registration.password);
  });

  it.each([
    ['name', { email: uniqueEmail(), password }],
    ['email', { name: 'Test User', password }],
    ['password', { name: 'Test User', email: uniqueEmail() }],
  ])('rejects a missing %s', async (_field, body) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
  });

  it.each([
    ['name', { name: '   ', email: uniqueEmail(), password }],
    ['email', { name: 'Test User', email: '   ', password }],
    ['password', { name: 'Test User', email: uniqueEmail(), password: '   ' }],
  ])('rejects a blank %s', async (_field, body) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
  });

  it.each(['not-an-email', 'missing-at.example.com'])(
    'rejects malformed email %s',
    async (email) => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(validRegistration(email));

      expect(response.status).toBe(400);
    },
  );

  it('rejects a second registration with the same email', async () => {
    const registration = validRegistration();

    const first = await request(app).post('/api/auth/register').send(registration);
    const second = await request(app).post('/api/auth/register').send(registration);

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
  });

  it('stores a password value that is not plaintext', async () => {
    const registration = validRegistration();

    const response = await request(app).post('/api/auth/register').send(registration);
    expect(response.status).toBe(201);

    const rows: Record<string, unknown>[] = await dataSource.query(
      'SELECT * FROM users WHERE email = ?',
      [registration.email],
    );
    expect(rows).toHaveLength(1);

    const passwordFields = Object.entries(rows[0]).filter(([key]) => /password/i.test(key));
    expect(passwordFields.length).toBeGreaterThan(0);
    for (const [, storedValue] of passwordFields) {
      expect(typeof storedValue).toBe('string');
      expect(storedValue).not.toBe(registration.password);
    }
  });

  it('does not allow public registration to grant admin privileges', async () => {
    const registration = validRegistration();

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...registration, role: 'admin', isAdmin: true });
    expect(response.status).toBe(201);
    expect(response.body.role).not.toBe('admin');
    expect(response.body.isAdmin).not.toBe(true);

    const rows: Record<string, unknown>[] = await dataSource.query(
      'SELECT * FROM users WHERE email = ?',
      [registration.email],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].role).not.toBe('admin');
    expect(rows[0].isAdmin).not.toBe(true);
  });
});
