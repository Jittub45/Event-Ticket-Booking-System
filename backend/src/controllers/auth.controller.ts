import { NextFunction, Request, Response } from 'express';
import { parseRegisterUserDto } from '../dtos/register-user.dto';
import { RegistrationService } from '../services/registration.service';

export class AuthController {
  constructor(private readonly registration: RegistrationService) {}

  register = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseRegisterUserDto(request.body);
      const user = await this.registration.register(input);
      response.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };
}
