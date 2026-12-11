import express from 'express';
import { AuthController } from './controllers/auth.controller';
import { EventController } from './controllers/event.controller';
import { dataSource } from './database/data-source';
import { errorHandler } from './middleware/error-handler';
import { authenticate, requireRole } from './middleware/authentication';
import { UserRepository } from './repositories/user.repository';
import { EventRepository } from './repositories/event.repository';
import { LoginService, requireJwtSecret } from './services/login.service';
import { RegistrationService } from './services/registration.service';
import { EventService } from './services/event.service';

export const app = express();

app.use(express.json());

const users = new UserRepository(dataSource);
const events = new EventController(new EventService(new EventRepository(dataSource)));
const jwtSecret = requireJwtSecret();
const authController = new AuthController(
  new RegistrationService(users),
  new LoginService(users, jwtSecret),
);

app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.post('/api/events', authenticate(jwtSecret), requireRole('admin'), events.create);
app.get('/api/events', authenticate(jwtSecret), events.list);
app.get('/api/events/search', authenticate(jwtSecret), events.search);
app.put('/api/events/:id', authenticate(jwtSecret), requireRole('admin'), events.update);
app.delete('/api/events/:id', authenticate(jwtSecret), requireRole('admin'), events.delete);
app.use(errorHandler);
