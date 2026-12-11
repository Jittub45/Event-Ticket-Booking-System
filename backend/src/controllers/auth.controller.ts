import { NextFunction, Request, Response } from 'express';
import { parseLoginUserDto } from '../dtos/login-user.dto';
import { parseRegisterUserDto } from '../dtos/register-user.dto';
import { LoginService } from '../services/login.service';
import { RegistrationService } from '../services/registration.service';

export class AuthController {
  constructor(
    private readonly registration: RegistrationService,
    private readonly loginService: LoginService,
  ) {}

  register = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseRegisterUserDto(request.body);
      const user = await this.registration.register(input);
      response.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };

  login = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseLoginUserDto(request.body);
      const result = await this.loginService.login(input);
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
