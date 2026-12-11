import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';

export class UserRepository {
  constructor(private readonly dataSource: DataSource) {}

  findByEmail(email: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOneBy({ email });
  }

  findForLoginByEmail(email: string): Promise<User | null> {
    return this.dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  save(user: Pick<User, 'name' | 'email' | 'passwordHash' | 'role'>): Promise<User> {
    const repository = this.dataSource.getRepository(User);
    return repository.save(repository.create(user));
  }
}
