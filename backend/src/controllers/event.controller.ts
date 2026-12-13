import { NextFunction, Request, Response } from 'express';
import { parseEventId, parseEventInput } from '../dtos/event-input.dto';
import { parseEventSearch } from '../dtos/event-search.dto';
import { parseSeatAddition } from '../dtos/add-seats.dto';
import { Event } from '../entities/event.entity';
import { EventService } from '../services/event.service';

function eventResponse(event: Event) {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: event.ticketPrice,
    availableSeats: event.availableSeats,
  };
}

export class EventController {
  constructor(private readonly events: EventService) {}

  create = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.events.create(parseEventInput(request.body), request.publicDemoAdmin);
      response.status(201).json(eventResponse(event));
    } catch (error) { next(error); }
  };

  list = async (_request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.events.listUpcoming();
      response.json(events.map(eventResponse));
    } catch (error) { next(error); }
  };

  search = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.events.search(parseEventSearch(request.query));
      response.json(events.map(eventResponse));
    } catch (error) { next(error); }
  };

  update = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.events.update(parseEventId(request.params.id), parseEventInput(request.body), request.publicDemoAdmin);
      response.json(eventResponse(event));
    } catch (error) { next(error); }
  };

  delete = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      await this.events.delete(parseEventId(request.params.id), request.publicDemoAdmin);
      response.status(204).end();
    } catch (error) { next(error); }
  };

  addSeats = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.events.addSeats(parseEventId(request.params.id), parseSeatAddition(request.body), request.publicDemoAdmin);
      response.json(eventResponse(event));
    } catch (error) { next(error); }
  };
}
