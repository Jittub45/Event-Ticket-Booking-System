import { ErrorRequestHandler } from 'express';
import { LoginError } from '../errors/login-error';
import { EventError } from '../errors/event-error';
import { BookingError } from '../errors/booking-error';
import { RegistrationError } from '../errors/registration-error';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof RegistrationError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof LoginError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof EventError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof BookingError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'Malformed JSON request.' });
    return;
  }

  if (error?.type === 'entity.too.large') {
    response.status(413).json({ error: 'Request body is too large.' });
    return;
  }

  response.status(500).json({ error: 'Internal server error.' });
};
