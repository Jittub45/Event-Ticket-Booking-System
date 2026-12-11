import { DataSource, EntityManager } from 'typeorm';
import { Booking } from '../entities/booking.entity';

export class BookingRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(manager: EntityManager, input: Pick<Booking, 'userId' | 'eventId' | 'tickets' | 'totalPrice' | 'status'>): Promise<Booking> {
    const repository = manager.getRepository(Booking);
    const saved = await repository.save(repository.create(input));
    return repository.findOneByOrFail({ id: saved.id });
  }
}
