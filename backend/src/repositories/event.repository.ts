import { DataSource, MoreThan } from 'typeorm';
import { Event } from '../entities/event.entity';
import { EventInput } from '../dtos/event-input.dto';

export class EventRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(input: EventInput): Promise<Event> {
    const repository = this.dataSource.getRepository(Event);
    const saved = await repository.save(repository.create(input));
    return saved;
  }

  findUpcoming(now: Date): Promise<Event[]> {
    return this.dataSource.getRepository(Event).find({
      where: { startsAt: MoreThan(now) },
      order: { startsAt: 'ASC', id: 'ASC' },
    });
  }

  findById(id: number): Promise<Event | null> {
    return this.dataSource.getRepository(Event).findOneBy({ id });
  }

  async update(id: number, input: EventInput): Promise<Event> {
    const repository = this.dataSource.getRepository(Event);
    await repository.update({ id }, input);
    const updated = await repository.findOneBy({ id });
    if (!updated) throw new Error('Updated event was not found.');
    return updated;
  }

  async delete(id: number): Promise<void> {
    await this.dataSource.getRepository(Event).delete({ id });
  }
}
