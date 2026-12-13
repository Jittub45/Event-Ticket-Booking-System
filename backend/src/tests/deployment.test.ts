import 'reflect-metadata';
import request from 'supertest';
import { app } from '../app';
import { dataSource } from '../database/data-source';

const origin = 'https://evently-demo.vercel.app';

beforeAll(async () => {
  if (dataSource.options.database !== 'event_ticket_booking_test') {
    throw new Error('Deployment checks require the isolated test database.');
  }
  await dataSource.initialize();
  await dataSource.runMigrations();
});

afterAll(async () => {
  delete process.env.CORS_ORIGIN;
  if (dataSource.isInitialized) await dataSource.destroy();
});

describe('deployment health and browser origin', () => {
  it('reports database readiness without a login', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('allows preflight only for the configured frontend origin', async () => {
    process.env.CORS_ORIGIN = origin;
    const allowed = await request(app)
      .options('/api/events')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'GET');
    expect(allowed.status).toBe(204);
    expect(allowed.headers['access-control-allow-origin']).toBe(origin);
    expect(allowed.headers.vary).toContain('Origin');

    const denied = await request(app)
      .options('/api/events')
      .set('Origin', 'https://other.example.test')
      .set('Access-Control-Request-Method', 'GET');
    expect(denied.status).toBe(403);
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
