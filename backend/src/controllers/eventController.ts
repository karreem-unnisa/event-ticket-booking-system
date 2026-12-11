import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import { EventService } from '../services/eventService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { BadRequestError } from '../utils/errors.js';

const isoDateString = z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
  message: 'Must be a valid date and time',
});

const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code must be at least 2 characters'),
  name: z.string().trim().min(2, 'Event name is required'),
  venue: z.string().trim().min(2, 'Venue is required'),
  category: z.string().trim().min(2, 'Category is required'),
  dateTime: isoDateString,
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.number().int('Seats available must be a whole number').min(0, 'Seats available cannot be negative'),
});

const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (Number.isNaN(num)) {
    throw new BadRequestError(`${fieldName} must be a valid number`);
  }
  return num;
}

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.search({
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
        includePast,
      });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.getById(String(req.params.id));
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  create = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const parsed = createEventSchema.parse(req.body);
      const event = this.eventService.create(parsed);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const parsed = updateEventSchema.parse(req.body);
      const event = this.eventService.update(String(req.params.id), parsed);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  delete = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      this.eventService.delete(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
