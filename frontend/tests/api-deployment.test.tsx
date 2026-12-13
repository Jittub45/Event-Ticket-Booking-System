import { afterEach, expect, it, vi } from 'vitest';
import { api } from '../src/api';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('calls the configured HTTPS API origin in a production build', async () => {
  vi.stubEnv('VITE_API_BASE_URL', 'https://evently-api.up.railway.app/api/');
  const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => [] } as Response));
  vi.stubGlobal('fetch', fetch);

  await api('/events', 'signed-token');

  expect(fetch).toHaveBeenCalledWith(
    'https://evently-api.up.railway.app/api/events',
    expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer signed-token' }),
    }),
  );
});
