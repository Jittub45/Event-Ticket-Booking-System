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
    console.error('Failed to connect to MySQL', error);
    process.exitCode = 1;
  });
