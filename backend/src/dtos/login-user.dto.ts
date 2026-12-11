import { LoginError } from '../errors/login-error';
import {
  isValidEmailFormat,
  MAX_EMAIL_LENGTH,
  normalizeEmail,
  passwordFitsBcrypt,
} from './auth-input-validation';

export interface LoginUserDto {
  email: string;
  password: string;
}

export function parseLoginUserDto(body: unknown): LoginUserDto {
  if (typeof body !== 'object' || body === null) {
    throw new LoginError('Email and password are required.', 400);
  }

  const fields = body as Record<string, unknown>;
  const { email, password } = fields;
  if (
    typeof email !== 'string' || !email.trim() ||
    typeof password !== 'string' || !password.trim()
  ) {
    throw new LoginError('Email and password are required.', 400);
  }

  const normalizedEmail = normalizeEmail(email);
  if (normalizedEmail.length > MAX_EMAIL_LENGTH || !isValidEmailFormat(normalizedEmail)) {
    throw new LoginError('A valid email address is required.', 400);
  }

  if (!passwordFitsBcrypt(password)) {
    throw new LoginError('Password exceeds 72 UTF-8 bytes.', 400);
  }

  return { email: normalizedEmail, password };
}
