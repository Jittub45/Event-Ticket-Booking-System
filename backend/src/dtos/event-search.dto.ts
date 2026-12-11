import { parseEventDate, parseTicketPrice } from './event-input.dto';
import { EventError } from '../errors/event-error';

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: string;
  maxPrice?: string;
}

function optionalText(value: unknown, label: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new EventError(`${label} filter is invalid.`, 400);
  }
  return value.trim();
}

export function parseEventSearch(query: Record<string, unknown>): EventSearch {
  const name = optionalText(query.name, 'Name', 255);
  const venue = optionalText(query.venue, 'Venue', 255);
  const category = optionalText(query.category, 'Category', 100);
  const dateFrom = query.dateFrom === undefined ? undefined : parseEventDate(query.dateFrom);
  const dateTo = query.dateTo === undefined ? undefined : parseEventDate(query.dateTo);
  const minPrice = query.minPrice === undefined ? undefined : parseTicketPrice(query.minPrice);
  const maxPrice = query.maxPrice === undefined ? undefined : parseTicketPrice(query.maxPrice);
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new EventError('Date range is invalid.', 400);
  }
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    throw new EventError('Price range is invalid.', 400);
  }
  return { name, venue, category, dateFrom, dateTo, minPrice, maxPrice };
}
