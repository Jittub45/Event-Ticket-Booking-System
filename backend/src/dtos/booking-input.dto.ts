import { BookingError } from '../errors/booking-error';

export function parseTicketCount(body: unknown): number {
  const tickets = typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>).tickets
    : undefined;
  if (!Number.isSafeInteger(tickets) || (tickets as number) < 1 || (tickets as number) > 4294967295) {
    throw new BookingError('Tickets must be a positive whole number.', 400);
  }
  return tickets as number;
}

export function parseBookingId(value: unknown): number {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new BookingError('Booking ID is invalid.', 400);
  }
  return id;
}
