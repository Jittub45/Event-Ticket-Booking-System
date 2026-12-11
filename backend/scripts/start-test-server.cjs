process.loadEnvFile('.env');
process.env.DB_NAME = 'event_ticket_booking_test';
process.env.PORT = '3100';
require('../dist/server.js');
