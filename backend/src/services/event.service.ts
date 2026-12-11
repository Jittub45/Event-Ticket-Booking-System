import { EventInput } from '../dtos/event-input.dto';
import { EventSearch } from '../dtos/event-search.dto';
import { Event } from '../entities/event.entity';
import { EventError } from '../errors/event-error';
import { EventRepository } from '../repositories/event.repository';

function isDuplicateCode(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}

function isReferencedEvent(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_ROW_IS_REFERENCED_2';
}

export class EventService {
  constructor(private readonly events: EventRepository) {}

  async create(input: EventInput): Promise<Event> {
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

  async update(id: number, input: EventInput): Promise<Event> {
    if (!await this.events.findById(id)) throw new EventError('Event not found.', 404);
    try {
      return await this.events.update(id, input);
    } catch (error) {
      if (isDuplicateCode(error)) throw new EventError('Event code already exists.', 409);
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    if (!await this.events.findById(id)) throw new EventError('Event not found.', 404);
    try {
      await this.events.delete(id);
    } catch (error) {
      if (isReferencedEvent(error)) throw new EventError('Event with bookings cannot be deleted.', 409);
      throw error;
    }
  }
}
