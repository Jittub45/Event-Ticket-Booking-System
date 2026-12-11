import { DataSource } from 'typeorm';
import { Booking } from '../entities/booking.entity';
import { BookingError } from '../errors/booking-error';
import { EventRepository } from '../repositories/event.repository';
import { BookingRepository } from '../repositories/booking.repository';

function totalPrice(price: string, tickets: number): string {
  const [whole, fraction = ''] = price.split('.');
  const cents = (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))) * BigInt(tickets);
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

export class BookingService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
  ) {}

  book(userId: number, eventId: number, tickets: number): Promise<Booking> {
    return this.dataSource.transaction(async (manager) => {
      const event = await this.events.findByIdForUpdate(manager, eventId);
      if (!event) throw new BookingError('Event not found.', 404);
      if (event.startsAt <= new Date()) throw new BookingError('Event has already started.', 400);
      if (tickets > event.availableSeats) throw new BookingError('Not enough seats available.', 409);

      event.availableSeats -= tickets;
      await this.events.saveInTransaction(manager, event);
      return this.bookings.create(manager, {
        userId, eventId, tickets,
        totalPrice: totalPrice(event.ticketPrice, tickets),
        status: 'confirmed',
      });
    });
  }

  history(userId: number): Promise<Booking[]> {
    return this.bookings.findByUser(userId);
  }

  cancel(userId: number, bookingId: number): Promise<Booking> {
    return this.dataSource.transaction(async (manager) => {
      const bookingToCancel = await this.bookings.findById(manager, bookingId);
      if (!bookingToCancel) throw new BookingError('Booking not found.', 404);
      if (bookingToCancel.userId !== userId) throw new BookingError('Forbidden.', 403);

      // Event locks are acquired before booking locks, matching the booking path.
      const event = await this.events.findByIdForUpdate(manager, bookingToCancel.eventId);
      if (!event) throw new BookingError('Event not found.', 404);
      const booking = await this.bookings.findByIdForUpdate(manager, bookingId);
      if (!booking) throw new BookingError('Booking not found.', 404);
      if (booking.status === 'cancelled') throw new BookingError('Booking is already cancelled.', 409);
      if (event.startsAt <= new Date()) throw new BookingError('Event has already started.', 400);
      if (event.availableSeats > 4294967295 - booking.tickets) {
        throw new BookingError('Available seats would exceed the supported limit.', 409);
      }

      booking.status = 'cancelled';
      event.availableSeats += booking.tickets;
      await this.bookings.saveInTransaction(manager, booking);
      await this.events.saveInTransaction(manager, event);
      return booking;
    });
  }
}
