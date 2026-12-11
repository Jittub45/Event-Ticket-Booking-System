import { NextFunction, Request, Response } from 'express';
import { parseEventId } from '../dtos/event-input.dto';
import { parseTicketCount } from '../dtos/booking-input.dto';
import { BookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = request.authenticatedUser!.id;
      const booking = await this.bookings.book(userId, parseEventId(request.params.id), parseTicketCount(request.body));
      response.status(201).json({
        id: booking.id,
        userId: booking.userId,
        eventId: booking.eventId,
        tickets: booking.tickets,
        totalPrice: booking.totalPrice,
        bookedAt: booking.bookedAt.toISOString(),
        status: booking.status,
      });
    } catch (error) { next(error); }
  };
}
