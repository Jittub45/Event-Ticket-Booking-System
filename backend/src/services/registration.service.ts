import bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import { RegisterUserDto, RegisteredUserDto } from '../dtos/register-user.dto';
import { RegistrationError } from '../errors/registration-error';
import { UserRepository } from '../repositories/user.repository';

export class RegistrationService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterUserDto): Promise<RegisteredUserDto> {
    if (await this.users.findByEmail(input.email)) {
      throw new RegistrationError('Email is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      const user = await this.users.save({
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'customer',
      });

      return { id: user.id, name: user.name, email: user.email, role: user.role };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new RegistrationError('Email is already registered.', 409);
      }
      throw error;
    }
  }
}
