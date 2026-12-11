import { ErrorRequestHandler } from 'express';
import { RegistrationError } from '../errors/registration-error';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof RegistrationError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  response.status(500).json({ error: 'Internal server error.' });
};
