import express from 'express';
import { AuthController } from './controllers/auth.controller';
import { dataSource } from './database/data-source';
import { errorHandler } from './middleware/error-handler';
import { UserRepository } from './repositories/user.repository';
import { LoginService, requireJwtSecret } from './services/login.service';
import { RegistrationService } from './services/registration.service';

export const app = express();

app.use(express.json());

const users = new UserRepository(dataSource);
const authController = new AuthController(
  new RegistrationService(users),
  new LoginService(users, requireJwtSecret()),
);

app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.use(errorHandler);
