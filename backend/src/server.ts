import 'reflect-metadata';
import { app } from './app';
import { dataSource } from './database/data-source';

const port = Number(process.env.PORT ?? 3000);

dataSource
  .initialize()
  .then(() => {
    app.listen(port, () => {
      console.info(`Server listening on port ${port}`);
    });
  })
  .catch((error: unknown) => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : 'UNKNOWN';
    console.error('Failed to connect to MySQL:', code);
    process.exitCode = 1;
  });
