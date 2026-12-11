import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const password = 'ExamplePassword123!';
const registrationEmails = new Set<string>();

function uniqueEmail(): string {
  return `registration-${randomUUID()}@example.test`;
}

function validRegistration(email = uniqueEmail()) {
  registrationEmails.add(email);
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
    try {
      if (dataSource.options.database !== testDatabase) {
        throw new Error('Refusing to clean up outside the test database.');
      }
      const emails = [...registrationEmails];
      if (emails.length > 0) {
        const placeholders = emails.map(() => '?').join(', ');
        await dataSource.query(`DELETE FROM users WHERE email IN (${placeholders})`, emails);
      }
    } finally {
      await dataSource.destroy();
    }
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

  it.each([
    ['ASCII', 'a'.repeat(73)],
    ['multibyte', `${'😀'.repeat(18)}a`],
  ])('rejects a %s password exceeding 72 UTF-8 bytes', async (_kind, longPassword) => {
    expect(Buffer.byteLength(longPassword, 'utf8')).toBeGreaterThan(72);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration(), password: longPassword });

    expect(response.status).toBe(400);
  });

  it.each([
    ['ASCII', 'a'.repeat(72)],
    ['multibyte', '😀'.repeat(18)],
  ])('accepts a %s password of exactly 72 UTF-8 bytes', async (_kind, boundaryPassword) => {
    expect(Buffer.byteLength(boundaryPassword, 'utf8')).toBe(72);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration(), password: boundaryPassword });

    expect(response.status).toBe(201);
  });

  it('rejects consecutive dots in the email domain', async () => {
    const email = `registration-${randomUUID()}@example..com`;

    const response = await request(app)
      .post('/api/auth/register')
      .send(validRegistration(email));

    expect(response.status).toBe(400);
  });

  it.each([
    ['consecutive dots in the local part', `registration..${randomUUID()}@example.test`],
    ['a domain label starting with a hyphen', `registration-${randomUUID()}@-example.test`],
    ['a domain label ending with a hyphen', `registration-${randomUUID()}@example-.test`],
  ])('rejects %s', async (_description, email) => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(validRegistration(email));

    expect(response.status).toBe(400);
  });

  it('rejects a name longer than its database column', async () => {
    const name = 'N'.repeat(256);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration(), name });

    expect(response.status).toBe(400);
  });

  it('rejects an email longer than its database column', async () => {
    const email = `${'a'.repeat(240)}-${randomUUID()}@example.test`;
    expect(email.length).toBeGreaterThan(255);

    const response = await request(app)
      .post('/api/auth/register')
      .send(validRegistration(email));

    expect(response.status).toBe(400);
  });

  it('returns 400 for malformed JSON without echoing its contents', async () => {
    const testSecret = `test-only-secret-${randomUUID()}`;
    const malformedBody = `{"name":"Test User","password":"${testSecret}`;

    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send(malformedBody);

    expect(response.text).not.toContain(testSecret);
    expect(response.status).toBe(400);
  });

  it('returns 413 for an oversized JSON request', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration(), password: 'x'.repeat(110_000) });

    expect(response.status).toBe(413);
    expect(response.text).not.toContain('xxxxx');
  });

  it('rejects a second registration with the same email', async () => {
    const registration = validRegistration();

    const first = await request(app).post('/api/auth/register').send(registration);
    const second = await request(app).post('/api/auth/register').send(registration);

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
  });

  it('allows only one of two concurrent registrations for the same email', async () => {
    const registration = validRegistration();

    const responses = await Promise.all([
      request(app).post('/api/auth/register').send(registration),
      request(app).post('/api/auth/register').send(registration),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);

    const rows: Array<{ count: number | string }> = await dataSource.query(
      'SELECT COUNT(*) AS count FROM users WHERE email = ?',
      [registration.email],
    );
    expect(Number(rows[0].count)).toBe(1);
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
      expect(await bcrypt.compare(registration.password, storedValue as string)).toBe(true);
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
    expect(response.body.role).toBe('customer');

    const rows: Record<string, unknown>[] = await dataSource.query(
      'SELECT * FROM users WHERE email = ?',
      [registration.email],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].role).not.toBe('admin');
    expect(rows[0].isAdmin).not.toBe(true);
    expect(rows[0].role).toBe('customer');
  });
});
