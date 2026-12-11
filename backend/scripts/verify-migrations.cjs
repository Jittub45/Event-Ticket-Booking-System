const { randomBytes } = require('node:crypto');
const mysql = require('mysql2/promise');
const { DataSource } = require('typeorm');

process.loadEnvFile('.env');
if (process.env.DB_NAME !== 'event_ticket_booking') {
  throw new Error('Expected the development configuration before isolated migration verification.');
}

const temporaryName = `event_ticket_booking_migration_${randomBytes(6).toString('hex')}`;
let admin;
let isolated;
let created = false;

(async () => {
  admin = await mysql.createConnection({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  await admin.query(`CREATE DATABASE \`${temporaryName}\``);
  created = true;
  const { dataSource } = require('../dist/database/data-source.js');
  isolated = new DataSource({ ...dataSource.options, database: temporaryName, logging: false });
  await isolated.initialize();
  const applied = await isolated.runMigrations();
  if (applied.length !== 3) throw new Error(`Expected three migrations; applied ${applied.length}.`);
  const afterUp = (await isolated.query('SHOW TABLES')).map((row) => Object.values(row)[0]);
  if (!['users', 'events', 'bookings'].every((table) => afterUp.includes(table))) {
    throw new Error('Migration up did not create all required tables.');
  }
  await isolated.undoLastMigration();
  await isolated.undoLastMigration();
  await isolated.undoLastMigration();
  const afterDown = (await isolated.query('SHOW TABLES')).map((row) => Object.values(row)[0]);
  if (['users', 'events', 'bookings'].some((table) => afterDown.includes(table))) {
    throw new Error('Migration down did not remove all created tables.');
  }
  console.log('All three migrations applied and reversed in an isolated temporary database.');
})().catch((error) => {
  console.error('Migration verification failed:', error.code ?? error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (isolated?.isInitialized) await isolated.destroy();
  if (admin) {
    if (created && /^event_ticket_booking_migration_[0-9a-f]{12}$/.test(temporaryName)) {
      await admin.query(`DROP DATABASE \`${temporaryName}\``);
    }
    await admin.end();
  }
});
