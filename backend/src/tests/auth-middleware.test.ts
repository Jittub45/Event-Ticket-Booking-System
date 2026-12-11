import 'reflect-metadata';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate, requireRole } from '../middleware/authentication';

const secret = 'test-only-secret-longer-than-thirty-two-bytes';
const customer = { id: 101, role: 'customer' };
const admin = { id: 202, role: 'admin' };

const probe = express();
probe.use(express.json());
probe.get('/customer', authenticate(secret), (req, res) => {
  res.json({ user: req.authenticatedUser });
});
probe.post('/admin', authenticate(secret), requireRole('admin'), (req, res) => {
  res.json({ user: req.authenticatedUser });
});

function token(claims: object, options: jwt.SignOptions = {}): string {
  return jwt.sign(claims, secret, { algorithm: 'HS256', expiresIn: '1h', ...options });
}

describe('JWT authentication and role authorization', () => {
  it('rejects a missing Authorization header', async () => {
    const response = await request(probe).get('/customer');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: expect.any(String) });
  });

  it.each(['Basic abc', 'Bearer', 'Bearer ', 'Bearer a b', 'bearer abc'])(
    'rejects malformed Authorization header %s',
    async (authorization) => {
      const response = await request(probe).get('/customer').set('Authorization', authorization);
      expect(response.status).toBe(401);
    },
  );

  it('rejects an invalid token', async () => {
    const response = await request(probe).get('/customer').set('Authorization', 'Bearer not-a-jwt');
    expect(response.status).toBe(401);
  });

  it('rejects a token signed with a different secret', async () => {
    const foreign = jwt.sign(customer, 'different-long-test-secret-with-enough-bytes', { algorithm: 'HS256' });
    const response = await request(probe).get('/customer').set('Authorization', `Bearer ${foreign}`);
    expect(response.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = token(customer, { expiresIn: -1 });
    const response = await request(probe).get('/customer').set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
  });

  it('rejects a token signed with a different algorithm', async () => {
    const otherAlgorithm = jwt.sign(customer, secret, { algorithm: 'HS384' });
    const response = await request(probe).get('/customer').set('Authorization', `Bearer ${otherAlgorithm}`);
    expect(response.status).toBe(401);
  });

  it('rejects a token with a tampered payload', async () => {
    const signed = token(customer);
    const parts = signed.split('.');
    const changed = Buffer.from(JSON.stringify({ id: 101, role: 'admin' })).toString('base64url');
    const response = await request(probe).get('/customer').set('Authorization', `Bearer ${parts[0]}.${changed}.${parts[2]}`);
    expect(response.status).toBe(401);
  });

  it.each([{ role: 'customer' }, { id: 1 }, { id: '1', role: 'customer' }, { id: -1, role: 'customer' }, { id: 1, role: 'owner' }])(
    'rejects invalid identity claims %j',
    async (claims) => {
      const response = await request(probe).get('/customer').set('Authorization', `Bearer ${token(claims)}`);
      expect(response.status).toBe(401);
    },
  );

  it('accepts an authenticated customer and provides trusted identity', async () => {
    const response = await request(probe).get('/customer').set('Authorization', `Bearer ${token(customer)}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ user: customer });
  });

  it('rejects a customer from an admin-only operation even if request body claims admin', async () => {
    const response = await request(probe).post('/admin').set('Authorization', `Bearer ${token(customer)}`).send({ role: 'admin' });
    expect(response.status).toBe(403);
  });

  it('allows an admin token on an admin-only operation', async () => {
    const response = await request(probe).post('/admin').set('Authorization', `Bearer ${token(admin)}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ user: admin });
  });
});
