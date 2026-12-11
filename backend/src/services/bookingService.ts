import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { BookingRepository } from '../repositories/bookingRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/index.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors.js';

export class BookingService {
  constructor(
    private readonly db: Database.Database,
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository
  ) {}

  bookTickets(userId: string, eventId: string, tickets: number): BookingRecord {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Ticket count must be a whole number of at least 1');
    }

    const executeBooking = this.db.transaction((): BookingRecord => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new BadRequestError('Cannot book tickets for a past or already started event');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`
        );
      }

      const nowIso = now.toISOString();
      const decremented = this.eventRepo.decrementSeatsIfAvailable(eventId, tickets, nowIso);
      if (!decremented) {
        throw new BadRequestError('Insufficient seats available for this booking');
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      const booking: BookingRecord = {
        id: crypto.randomUUID(),
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: nowIso,
        status: 'confirmed',
      };

      return this.bookingRepo.create(booking);
    });

    return executeBooking();
  }

  addSeats(eventId: string, seats: number): EventRecord {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats to add must be a whole number of at least 1');
    }

    const executeAddSeats = this.db.transaction((): EventRecord => {
      const existing = this.eventRepo.findById(eventId);
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      this.eventRepo.incrementSeats(eventId, seats, new Date().toISOString());
      return this.eventRepo.findById(eventId)!;
    });

    return executeAddSeats();
  }

  getUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepo.findByUserIdWithEvent(userId);
  }

  cancelBooking(userId: string, bookingId: string): BookingRecord {
    const executeCancel = this.db.transaction((): BookingRecord => {
      const booking = this.bookingRepo.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking is already cancelled');
      }

      const event = this.eventRepo.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      const now = new Date();
      if (new Date(event.dateTime).getTime() <= now.getTime()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      this.eventRepo.incrementSeats(event.id, booking.tickets, now.toISOString());
      return this.bookingRepo.updateStatus(booking.id, 'cancelled')!;
    });

    return executeCancel();
  }
}
