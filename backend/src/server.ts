import 'reflect-metadata';
import { app } from './app';
import { dataSource } from './database/data-source';
import { seedDemo, seedPublicDemoAdmin } from './database/seed-demo';

const port = Number(process.env.PORT ?? 3000);

async function start(): Promise<void> {
  try {
    await dataSource.initialize();
    if (process.env.RUN_MIGRATIONS === 'true') await dataSource.runMigrations();
    if (process.env.SEED_DEMO === 'true') {
      await seedDemo(dataSource, process.env.DEMO_ADMIN_EMAIL ?? '', process.env.DEMO_ADMIN_PASSWORD ?? '');
    }
    if (process.env.PUBLIC_DEMO_ADMIN_ENABLED === 'true') await seedPublicDemoAdmin(dataSource);
    app.listen(port, () => console.info(`Server listening on port ${port}`));
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : 'UNKNOWN';
    console.error('Failed to start application:', code);
    if (dataSource.isInitialized) await dataSource.destroy();
    process.exitCode = 1;
  }
}

void start();
