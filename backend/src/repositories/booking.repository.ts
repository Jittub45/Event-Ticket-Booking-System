import { DataSource, EntityManager } from 'typeorm';
import { Booking } from '../entities/booking.entity';

export class BookingRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(manager: EntityManager, input: Pick<Booking, 'userId' | 'eventId' | 'tickets' | 'totalPrice' | 'status'>): Promise<Booking> {
    const repository = manager.getRepository(Booking);
    const saved = await repository.save(repository.create(input));
    return repository.findOneByOrFail({ id: saved.id });
  }

  findByUser(userId: number): Promise<Booking[]> {
    return this.dataSource.getRepository(Booking).find({
      where: { userId }, relations: { event: true },
      order: { bookedAt: 'DESC', id: 'DESC' },
    });
  }

  findById(manager: EntityManager, id: number): Promise<Booking | null> {
    return manager.getRepository(Booking).findOneBy({ id });
  }

  findByIdForUpdate(manager: EntityManager, id: number): Promise<Booking | null> {
    return manager.getRepository(Booking).createQueryBuilder('booking')
      .setLock('pessimistic_write')
      .where('booking.id = :id', { id })
      .getOne();
  }

  async saveInTransaction(manager: EntityManager, booking: Booking): Promise<void> {
    await manager.getRepository(Booking).save(booking);
  }
}
