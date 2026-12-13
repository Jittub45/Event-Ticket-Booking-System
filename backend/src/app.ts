import express from 'express';
import { AuthController } from './controllers/auth.controller';
import { EventController } from './controllers/event.controller';
import { BookingController } from './controllers/booking.controller';
import { dataSource } from './database/data-source';
import { errorHandler } from './middleware/error-handler';
import { authenticate, requireRole } from './middleware/authentication';
import { allowConfiguredOrigin } from './middleware/cors';
import { markPublicDemoAdmin } from './middleware/public-demo-admin';
import { UserRepository } from './repositories/user.repository';
import { EventRepository } from './repositories/event.repository';
import { BookingRepository } from './repositories/booking.repository';
import { LoginService, requireJwtSecret } from './services/login.service';
import { RegistrationService } from './services/registration.service';
import { EventService } from './services/event.service';
import { BookingService } from './services/booking.service';

export const app = express();

app.use(allowConfiguredOrigin);
app.use(express.json());

app.get('/health', async (_request, response) => {
  if (!dataSource.isInitialized) {
    response.status(503).json({ status: 'unavailable' });
    return;
  }
  try {
    await dataSource.query('SELECT 1');
    response.json({ status: 'ok' });
  } catch {
    response.status(503).json({ status: 'unavailable' });
  }
});

const users = new UserRepository(dataSource);
const eventRepository = new EventRepository(dataSource);
const events = new EventController(new EventService(eventRepository, dataSource));
const bookings = new BookingController(new BookingService(dataSource, eventRepository, new BookingRepository(dataSource)));
const jwtSecret = requireJwtSecret();
const authController = new AuthController(
  new RegistrationService(users),
  new LoginService(users, jwtSecret),
);

app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.post('/api/events', authenticate(jwtSecret), requireRole('admin'), markPublicDemoAdmin, events.create);
app.get('/api/events', authenticate(jwtSecret), events.list);
app.get('/api/events/search', authenticate(jwtSecret), events.search);
app.put('/api/events/:id', authenticate(jwtSecret), requireRole('admin'), markPublicDemoAdmin, events.update);
app.delete('/api/events/:id', authenticate(jwtSecret), requireRole('admin'), markPublicDemoAdmin, events.delete);
app.post('/api/events/:id/book', authenticate(jwtSecret), bookings.book);
app.post('/api/events/:id/add-seats', authenticate(jwtSecret), requireRole('admin'), markPublicDemoAdmin, events.addSeats);
app.get('/api/bookings/me', authenticate(jwtSecret), bookings.history);
app.post('/api/bookings/:id/cancel', authenticate(jwtSecret), bookings.cancel);
app.use(errorHandler);
