import { RegistrationError } from '../errors/registration-error';
import {
  isValidEmailFormat,
  MAX_EMAIL_LENGTH,
  normalizeEmail,
  passwordFitsBcrypt,
} from './auth-input-validation';

export interface RegisterUserDto {
  name: string;
  email: string;
  password: string;
}

export interface RegisteredUserDto {
  id: number;
  name: string;
  email: string;
  role: string;
}

export function parseRegisterUserDto(body: unknown): RegisterUserDto {
  if (typeof body !== 'object' || body === null) {
    throw new RegistrationError('Name, email, and password are required.', 400);
  }

  const fields = body as Record<string, unknown>;
  const { name, email, password } = fields;

  if (
    typeof name !== 'string' || !name.trim() ||
    typeof email !== 'string' || !email.trim() ||
    typeof password !== 'string' || !password.trim()
  ) {
    throw new RegistrationError('Name, email, and password are required.', 400);
  }

  const normalizedName = name.trim();
  const normalizedEmail = normalizeEmail(email);

  if (normalizedName.length > 255 || normalizedEmail.length > MAX_EMAIL_LENGTH) {
    throw new RegistrationError('Name or email is too long.', 400);
  }

  if (!passwordFitsBcrypt(password)) {
    throw new RegistrationError('Password exceeds 72 UTF-8 bytes.', 400);
  }

  if (!isValidEmailFormat(normalizedEmail)) {
    throw new RegistrationError('A valid email address is required.', 400);
  }

  return { name: normalizedName, email: normalizedEmail, password };
}
