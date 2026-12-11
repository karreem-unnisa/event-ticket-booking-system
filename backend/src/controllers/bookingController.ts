import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import { BookingService } from '../services/bookingService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';

const bookTicketsSchema = z.object({
  tickets: z.number({ invalid_type_error: 'tickets must be a number' }).int('tickets must be a whole number').min(1, 'tickets must be at least 1'),
});

const addSeatsSchema = z.object({
  seats: z.number({ invalid_type_error: 'seats must be a number' }).int('seats must be a whole number').min(1, 'seats must be at least 1'),
});

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const parsed = bookTicketsSchema.parse(req.body);
      const booking = this.bookingService.bookTickets(
        req.user!.sub,
        String(req.params.id),
        parsed.tickets
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const parsed = addSeatsSchema.parse(req.body);
      const event = this.bookingService.addSeats(String(req.params.id), parsed.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  myBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const bookings = this.bookingService.getUserBookings(req.user!.sub);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const booking = this.bookingService.cancelBooking(req.user!.sub, String(req.params.id));
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
