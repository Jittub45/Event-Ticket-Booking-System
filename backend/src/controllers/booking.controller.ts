import { NextFunction, Request, Response } from 'express';
import { parseEventId } from '../dtos/event-input.dto';
import { parseBookingId, parseTicketCount } from '../dtos/booking-input.dto';
import { Booking } from '../entities/booking.entity';
import { BookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = request.authenticatedUser!.id;
      const booking = await this.bookings.book(userId, parseEventId(request.params.id), parseTicketCount(request.body));
      response.status(201).json(bookingResponse(booking));
    } catch (error) { next(error); }
  };

  history = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const bookings = await this.bookings.history(request.authenticatedUser!.id);
      response.json(bookings.map(bookingResponse));
    } catch (error) { next(error); }
  };

  cancel = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const booking = await this.bookings.cancel(request.authenticatedUser!.id, parseBookingId(request.params.id));
      response.json(bookingResponse(booking));
    } catch (error) { next(error); }
  };
}

function bookingResponse(booking: Booking) {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    ...(booking.event ? { event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      startsAt: booking.event.startsAt.toISOString(),
      ticketPrice: booking.event.ticketPrice,
      availableSeats: booking.event.availableSeats,
    } } : {}),
  };
}
