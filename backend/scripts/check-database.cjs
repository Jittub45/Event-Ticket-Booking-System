const target = process.argv[2];
if (target !== 'development' && target !== 'test') {
  console.error('Usage: node scripts/check-database.cjs development|test');
  process.exit(1);
}

process.loadEnvFile('.env');
if (target === 'development' && process.env.DB_NAME !== 'event_ticket_booking') {
  throw new Error('Development database name does not match the expected project database.');
}
if (target === 'test') process.env.DB_NAME = 'event_ticket_booking_test';

const { dataSource } = require('../dist/database/data-source.js');
dataSource.initialize().then(async () => {
  try {
    const tables = (await dataSource.query('SHOW TABLES')).map((row) => Object.values(row)[0]);
    const counts = {};
    for (const table of ['users', 'events', 'bookings']) {
      counts[table] = tables.includes(table)
        ? Number((await dataSource.query(`SELECT COUNT(*) AS count FROM ${table}`))[0].count)
        : null;
    }
    console.log(JSON.stringify({ database: dataSource.options.database, ...counts }));
  } finally {
    await dataSource.destroy();
  }
}).catch((error) => {
  console.error('Database check failed:', error.code ?? 'UNKNOWN');
  process.exitCode = 1;
});
