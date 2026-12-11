import { EventError } from '../errors/event-error';

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPrice: string;
  availableSeats: number;
}

function stringField(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new EventError(`${label} is required and must be at most ${maxLength} characters.`, 400);
  }
  return value.trim();
}

export function parseEventDate(value: unknown): Date {
  const dateParts = typeof value === 'string'
    ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.exec(value)
    : null;
  if (!dateParts) {
    throw new EventError('Date and time must include a timezone.', 400);
  }
  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = dateParts;
  const [year, month, day, hour, minute, second] =
    [yearText, monthText, dayText, hourText, minuteText, secondText].map(Number);
  const calendarDay = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDay.getUTCFullYear() !== year ||
    calendarDay.getUTCMonth() + 1 !== month ||
    calendarDay.getUTCDate() !== day ||
    hour > 23 || minute > 59 || second > 59
  ) {
    throw new EventError('Date and time are invalid.', 400);
  }
  const startsAt = new Date(dateParts[0]);
  if (!Number.isFinite(startsAt.getTime())) {
    throw new EventError('Date and time are invalid.', 400);
  }
  return startsAt;
}

export function parseTicketPrice(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(value)
  ) {
    throw new EventError('Ticket price must be a nonnegative amount with at most two decimals.', 400);
  }
  return Number(value).toFixed(2);
}

export function parseEventInput(body: unknown): EventInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new EventError('Event details are required.', 400);
  }
  const input = body as Record<string, unknown>;
  const eventCode = stringField(input.eventCode, 'Event code', 64);
  const name = stringField(input.name, 'Name', 255);
  const venue = stringField(input.venue, 'Venue', 255);
  const category = stringField(input.category, 'Category', 100);
  const startsAt = parseEventDate(input.startsAt);
  const ticketPrice = parseTicketPrice(input.ticketPrice);

  if (
    !Number.isSafeInteger(input.availableSeats) ||
    (input.availableSeats as number) < 0 ||
    (input.availableSeats as number) > 4294967295
  ) {
    throw new EventError('Available seats must be a nonnegative whole number.', 400);
  }

  return { eventCode, name, venue, category, startsAt, ticketPrice, availableSeats: input.availableSeats as number };
}

export function parseEventId(value: unknown): number {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new EventError('Event ID is invalid.', 400);
  }
  return id;
}
