import { DataSource, EntityManager, MoreThan } from 'typeorm';
import { Event } from '../entities/event.entity';
import { EventInput } from '../dtos/event-input.dto';
import { EventSearch } from '../dtos/event-search.dto';

function containsPattern(value: string): string {
  return `%${value.toLowerCase().replace(/[!%_]/g, (character) => `!${character}`)}%`;
}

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

  search(filters: EventSearch, now: Date): Promise<Event[]> {
    const query = this.dataSource.getRepository(Event)
      .createQueryBuilder('event')
      .where('event.starts_at > :now', { now });
    if (filters.name) query.andWhere("LOWER(event.name) LIKE :name ESCAPE '!'", { name: containsPattern(filters.name) });
    if (filters.venue) query.andWhere("LOWER(event.venue) LIKE :venue ESCAPE '!'", { venue: containsPattern(filters.venue) });
    if (filters.category) query.andWhere('LOWER(event.category) = :category', { category: filters.category.toLowerCase() });
    if (filters.dateFrom) query.andWhere('event.starts_at >= :dateFrom', { dateFrom: filters.dateFrom });
    if (filters.dateTo) query.andWhere('event.starts_at <= :dateTo', { dateTo: filters.dateTo });
    if (filters.minPrice) query.andWhere('event.ticket_price >= :minPrice', { minPrice: filters.minPrice });
    if (filters.maxPrice) query.andWhere('event.ticket_price <= :maxPrice', { maxPrice: filters.maxPrice });
    return query.orderBy('event.starts_at', 'ASC').addOrderBy('event.id', 'ASC').getMany();
  }

  findById(id: number): Promise<Event | null> {
    return this.dataSource.getRepository(Event).findOneBy({ id });
  }

  findByIdForUpdate(manager: EntityManager, id: number): Promise<Event | null> {
    return manager.getRepository(Event).createQueryBuilder('event')
      .setLock('pessimistic_write')
      .where('event.id = :id', { id })
      .getOne();
  }

  async saveInTransaction(manager: EntityManager, event: Event): Promise<void> {
    await manager.getRepository(Event).save(event);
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
