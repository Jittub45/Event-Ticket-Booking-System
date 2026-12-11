import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt, { JwtPayload } from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const testDatabase = 'event_ticket_booking_test';
const testPassword = 'LoginTestPassword123!';
const customerEmail = `login-customer-${randomUUID()}@example.test`;
const adminEmail = `login-admin-${randomUUID()}@example.test`;
const createdUserIds: number[] = [];
let customerId: number;
let adminId: number;

function verifyToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Test JWT secret is missing.');
  }

  const payload = jwt.verify(token, secret);
  if (typeof payload === 'string') {
    throw new Error('JWT payload must be an object.');
  }
  return payload;
}

beforeAll(async () => {
  if (dataSource.options.database !== testDatabase) {
    throw new Error('Refusing to run login tests outside the test database.');
  }

  await dataSource.initialize();
  await dataSource.runMigrations();

  const passwordHash = await bcrypt.hash(testPassword, 12);
  const customerResult: { insertId: number } = await dataSource.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Test Customer', customerEmail, passwordHash, 'customer'],
  );
  customerId = customerResult.insertId;
  createdUserIds.push(customerId);

  const adminResult: { insertId: number } = await dataSource.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Test Admin', adminEmail, passwordHash, 'admin'],
  );
  adminId = adminResult.insertId;
  createdUserIds.push(adminId);
});

afterAll(async () => {
  if (dataSource.isInitialized) {
    try {
      if (dataSource.options.database !== testDatabase) {
        throw new Error('Refusing to clean up outside the test database.');
      }
      if (createdUserIds.length > 0) {
        const placeholders = createdUserIds.map(() => '?').join(', ');
        await dataSource.query(
          `DELETE FROM users WHERE id IN (${placeholders})`,
          createdUserIds,
        );
      }
    } finally {
      await dataSource.destroy();
    }
  }
});

describe('POST /api/auth/login', () => {
  it('returns 200 for a valid email and password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
  });

  it('returns a JWT that verifies with the configured secret', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(verifyToken(response.body.token)).toBeDefined();
  });

  it('signs a JWT that verifies only under the explicit HS256 policy', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    const decoded = jwt.decode(response.body.token, { complete: true });
    expect(decoded && typeof decoded !== 'string' && decoded.header.alg).toBe('HS256');
    expect(jwt.verify(response.body.token, process.env.JWT_SECRET!, { algorithms: ['HS256'] }))
      .toMatchObject({ id: customerId, role: 'customer' });
  });

  it('places the authenticated user ID and role in the JWT', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    const payload = verifyToken(response.body.token);
    expect(String(payload.id ?? payload.sub)).toBe(String(customerId));
    expect(payload.role).toBe('customer');
  });

  it('sets JWT expiration to one hour', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    const payload = verifyToken(response.body.token);
    expect(typeof payload.iat).toBe('number');
    expect(typeof payload.exp).toBe('number');
    expect(payload.exp! - payload.iat!).toBe(3600);
  });

  it('returns 401 for an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: 'WrongPassword123!' });

    expect(response.status).toBe(401);
  });

  it('returns 401 for an unregistered email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: `absent-${randomUUID()}@example.test`, password: testPassword });

    expect(response.status).toBe(401);
  });

  it('uses the same generic error for incorrect password and unregistered email', async () => {
    const absentEmail = `absent-${randomUUID()}@example.test`;
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: 'WrongPassword123!' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: absentEmail, password: testPassword });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(typeof wrongPassword.body.error).toBe('string');
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
    expect(wrongPassword.body.error).not.toContain(customerEmail);
    expect(wrongPassword.body.error).not.toContain(absentEmail);
  });

  it.each([
    ['email', { password: testPassword }],
    ['password', { email: customerEmail }],
  ])('returns 400 when %s is missing', async (_field, body) => {
    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
  });

  it.each([
    ['email', { email: '   ', password: testPassword }],
    ['password', { email: customerEmail, password: '   ' }],
  ])('returns 400 when %s is blank', async (_field, body) => {
    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
  });

  it('returns 400 for a malformed email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: testPassword });

    expect(response.status).toBe(400);
  });

  it.each([
    ['consecutive dots in the local part', `login..${randomUUID()}@example.test`],
    ['a domain label starting with a hyphen', `login-${randomUUID()}@-example.test`],
    ['a domain label ending with a hyphen', `login-${randomUUID()}@example-.test`],
  ])('returns 400 for %s', async (_description, email) => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: testPassword });

    expect(response.status).toBe(400);
  });

  it('returns 400 for a password exceeding 72 UTF-8 bytes', async () => {
    const longPassword = `${'😀'.repeat(18)}a`;
    expect(Buffer.byteLength(longPassword, 'utf8')).toBeGreaterThan(72);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: longPassword });

    expect(response.status).toBe(400);
  });

  it.each([
    ['ASCII', 'a'.repeat(72)],
    ['multibyte', '😀'.repeat(18)],
  ])('accepts a valid %s password of exactly 72 UTF-8 bytes', async (_kind, boundaryPassword) => {
    expect(Buffer.byteLength(boundaryPassword, 'utf8')).toBe(72);
    const email = `login-boundary-${randomUUID()}@example.test`;
    const passwordHash = await bcrypt.hash(boundaryPassword, 12);
    const insert: { insertId: number } = await dataSource.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Boundary User', email, passwordHash, 'customer'],
    );
    createdUserIds.push(insert.insertId);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: boundaryPassword });

    expect(response.status).toBe(200);
    expect(verifyToken(response.body.token)).toMatchObject({ id: insert.insertId, role: 'customer' });
  });

  it('normalizes surrounding whitespace in an email before lookup', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: `  ${customerEmail}  `, password: testPassword });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(customerEmail);
  });

  it('does not expose plaintext passwords or password hashes in a login response', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain(testPassword);
    expect(serialized).not.toMatch(/password|hash/i);
    const payload = verifyToken(response.body.token);
    expect(JSON.stringify(payload)).not.toContain(testPassword);
    expect(JSON.stringify(payload)).not.toMatch(/password|hash/i);
  });

  it('issues a customer-role token for a customer', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: testPassword });

    expect(response.status).toBe(200);
    expect(verifyToken(response.body.token).role).toBe('customer');
  });

  it('issues an admin-role token for an admin', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password: testPassword });

    expect(response.status).toBe(200);
    const payload = verifyToken(response.body.token);
    expect(String(payload.id ?? payload.sub)).toBe(String(adminId));
    expect(payload.role).toBe('admin');
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":"incomplete@example.test","password":"unterminated');

    expect(response.status).toBe(400);
  });

  it('returns 413 for an oversized JSON request', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: customerEmail, password: 'x'.repeat(110_000) });

    expect(response.status).toBe(413);
    expect(response.text).not.toContain('xxxxx');
  });
});
