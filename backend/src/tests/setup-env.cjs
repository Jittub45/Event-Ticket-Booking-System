const { randomBytes } = require('node:crypto');

const developmentDatabase = 'event_ticket_booking';
const testDatabase = 'event_ticket_booking_test';

if (process.env.DB_NAME !== developmentDatabase) {
  throw new Error('Tests require the configured development database name for the safety check.');
}

if (testDatabase === developmentDatabase) {
  throw new Error('The test database must differ from the development database.');
}

process.env.NODE_ENV = 'test';
process.env.DB_NAME = testDatabase;
process.env.JWT_SECRET = randomBytes(32).toString('hex');
