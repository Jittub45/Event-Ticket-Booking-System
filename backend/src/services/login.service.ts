import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { LoginUserDto } from '../dtos/login-user.dto';
import { RegisteredUserDto } from '../dtos/register-user.dto';
import { LoginError } from '../errors/login-error';
import { UserRepository } from '../repositories/user.repository';

const unavailableUserHash = bcrypt.hashSync(randomBytes(32).toString('hex'), 12);

export function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }
  return secret;
}

export interface LoginResult {
  token: string;
  user: RegisteredUserDto;
}

export class LoginService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
  ) {}

  async login(input: LoginUserDto): Promise<LoginResult> {
    const user = await this.users.findForLoginByEmail(input.email);
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? unavailableUserHash,
    );

    if (!user || !passwordMatches) {
      throw new LoginError('Invalid credentials.', 401);
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      this.jwtSecret,
      { algorithm: 'HS256', expiresIn: '1h' },
    );

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
