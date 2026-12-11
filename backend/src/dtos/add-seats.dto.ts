import { EventError } from '../errors/event-error';

export function parseSeatAddition(body: unknown): number {
  const seats = typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>).seats
    : undefined;
  if (!Number.isSafeInteger(seats) || (seats as number) < 1 || (seats as number) > 4294967295) {
    throw new EventError('Seats must be a positive whole number.', 400);
  }
  return seats as number;
}
