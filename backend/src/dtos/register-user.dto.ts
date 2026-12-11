import { RegistrationError } from '../errors/registration-error';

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

  const normalizedEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new RegistrationError('A valid email address is required.', 400);
  }

  return { name: name.trim(), email: normalizedEmail, password };
}
