import express from 'express';
import { AuthController } from './controllers/auth.controller';
import { dataSource } from './database/data-source';
import { errorHandler } from './middleware/error-handler';
import { UserRepository } from './repositories/user.repository';
import { RegistrationService } from './services/registration.service';

export const app = express();

app.use(express.json());

const authController = new AuthController(
  new RegistrationService(new UserRepository(dataSource)),
);

app.post('/api/auth/register', authController.register);
app.use(errorHandler);
