describe('database authentication configuration', () => {
  const originalHost = process.env.DB_HOST;

  afterEach(() => {
    if (originalHost === undefined) delete process.env.DB_HOST;
    else process.env.DB_HOST = originalHost;
  });

  it.each([
    ['localhost', true],
    ['127.0.0.1', true],
    ['::1', true],
    ['mysql.railway.internal', true],
    ['mysql.production.railway.internal', true],
    ['railway.internal.evil.example', false],
    ['database.example.com', false],
  ])('allows public key retrieval for %s only on trusted private hosts', (host, expected) => {
    process.env.DB_HOST = host;
    jest.isolateModules(() => {
      const { dataSource } = require('../database/data-source');
      expect(dataSource.options.extra?.allowPublicKeyRetrieval).toBe(expected);
    });
  });
});
