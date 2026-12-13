import { EventInput } from '../dtos/event-input.dto';
import { EventSearch } from '../dtos/event-search.dto';
import { Event } from '../entities/event.entity';
import { EventError } from '../errors/event-error';
import { EventRepository } from '../repositories/event.repository';
import { DataSource, EntityManager } from 'typeorm';

const demoPrefix = 'PLAY-';
const demoLimit = 20;

function requireDemoCode(code: string): void {
  if (!code.startsWith(demoPrefix))
    throw new EventError('Demo administrators may create and edit PLAY- events only.', 403);
}

function isDuplicateCode(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}

function isReferencedEvent(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_ROW_IS_REFERENCED_2';
}

export class EventService {
  constructor(private readonly events: EventRepository, private readonly dataSource: DataSource) {}

  private async requireDemoWritable(manager: EntityManager, event: Event): Promise<void> {
    if (!event.eventCode.startsWith(demoPrefix))
      throw new EventError('Baseline events are read-only for the public demo administrator.', 403);
    const rows: Array<{ count: string }> = await manager.query(
      'SELECT COUNT(*) AS count FROM bookings WHERE event_id = ?', [event.id],
    );
    if (Number(rows[0].count) > 0)
      throw new EventError('Events with bookings are read-only for the public demo administrator.', 409);
  }

  async create(input: EventInput, publicDemoAdmin = false): Promise<Event> {
    if (publicDemoAdmin) {
      requireDemoCode(input.eventCode);
      const rows: Array<{ count: string }> = await this.dataSource.query(
        "SELECT COUNT(*) AS count FROM events WHERE event_code LIKE 'PLAY-%'",
      );
      if (Number(rows[0].count) >= demoLimit)
        throw new EventError('Demo event limit reached. Delete an unbooked PLAY- event first.', 429);
    }
    try {
      return await this.events.create(input);
    } catch (error) {
      if (isDuplicateCode(error)) throw new EventError('Event code already exists.', 409);
      throw error;
    }
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.findUpcoming(new Date());
  }

  search(filters: EventSearch): Promise<Event[]> {
    return this.events.search(filters, new Date());
  }

  async update(id: number, input: EventInput, publicDemoAdmin = false): Promise<Event> {
    if (publicDemoAdmin) {
      requireDemoCode(input.eventCode);
      try {
        return await this.dataSource.transaction(async (manager) => {
          const event = await this.events.findByIdForUpdate(manager, id);
          if (!event) throw new EventError('Event not found.', 404);
          await this.requireDemoWritable(manager, event);
          Object.assign(event, input);
          await this.events.saveInTransaction(manager, event);
          return event;
        });
      } catch (error) {
        if (isDuplicateCode(error)) throw new EventError('Event code already exists.', 409);
        throw error;
      }
    }
    if (!await this.events.findById(id)) throw new EventError('Event not found.', 404);
    try {
      return await this.events.update(id, input);
    } catch (error) {
      if (isDuplicateCode(error)) throw new EventError('Event code already exists.', 409);
      throw error;
    }
  }

  async delete(id: number, publicDemoAdmin = false): Promise<void> {
    if (publicDemoAdmin) {
      await this.dataSource.transaction(async (manager) => {
        const event = await this.events.findByIdForUpdate(manager, id);
        if (!event) throw new EventError('Event not found.', 404);
        await this.requireDemoWritable(manager, event);
        await manager.getRepository(Event).delete({ id });
      });
      return;
    }
    if (!await this.events.findById(id)) throw new EventError('Event not found.', 404);
    try {
      await this.events.delete(id);
    } catch (error) {
      if (isReferencedEvent(error)) throw new EventError('Event with bookings cannot be deleted.', 409);
      throw error;
    }
  }

  addSeats(id: number, seats: number, publicDemoAdmin = false): Promise<Event> {
    return this.dataSource.transaction(async (manager) => {
      const event = await this.events.findByIdForUpdate(manager, id);
      if (!event) throw new EventError('Event not found.', 404);
      if (publicDemoAdmin) await this.requireDemoWritable(manager, event);
      if (event.availableSeats > 4294967295 - seats) {
        throw new EventError('Available seats would exceed the supported limit.', 400);
      }
      event.availableSeats += seats;
      await this.events.saveInTransaction(manager, event);
      return event;
    });
  }
}
