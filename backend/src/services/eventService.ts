import crypto from 'node:crypto';
import { EventRepository } from '../repositories/eventRepository.js';
import type { EventRecord } from '../types/index.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface SearchEventsQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  listUpcoming(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepo.findAll();
    }
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  getById(id: string): EventRecord {
    const event = this.eventRepo.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  search(query: SearchEventsQuery): EventRecord[] {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot be greater than maxPrice');
    }

    const startDate = query.startDate ? this.normalizeBoundaryDate(query.startDate, 'start') : undefined;
    const endDate = query.endDate ? this.normalizeBoundaryDate(query.endDate, 'end') : undefined;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    return this.eventRepo.search({
      name: query.name?.trim() || undefined,
      venue: query.venue?.trim() || undefined,
      category: query.category?.trim() || undefined,
      startDate,
      endDate,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      includePast: query.includePast,
      nowIso: new Date().toISOString(),
    });
  }

  create(input: CreateEventInput): EventRecord {
    const normalizedCode = input.eventCode.trim();
    const existing = this.eventRepo.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`Event code "${normalizedCode}" is already in use`);
    }

    const now = new Date().toISOString();
    const event: EventRecord = {
      id: crypto.randomUUID(),
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: this.normalizeIsoDateTime(input.dateTime),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };

    return this.eventRepo.create(event);
  }

  update(id: string, input: UpdateEventInput): EventRecord {
    const existing = this.getById(id);

    const nextCode = input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode;
    if (input.eventCode !== undefined) {
      const conflict = this.eventRepo.findByEventCode(nextCode);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(`Event code "${nextCode}" is already in use`);
      }
    }

    const updated: EventRecord = {
      ...existing,
      eventCode: nextCode,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      venue: input.venue !== undefined ? input.venue.trim() : existing.venue,
      category: input.category !== undefined ? input.category.trim().toLowerCase() : existing.category,
      dateTime: input.dateTime !== undefined ? this.normalizeIsoDateTime(input.dateTime) : existing.dateTime,
      ticketPrice: input.ticketPrice !== undefined ? input.ticketPrice : existing.ticketPrice,
      seatsAvailable: input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable,
      updatedAt: new Date().toISOString(),
    };

    return this.eventRepo.update(updated);
  }

  delete(id: string): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  private normalizeIsoDateTime(value: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError('Invalid event date and time');
    }
    return parsed.toISOString();
  }

  private normalizeBoundaryDate(value: string, bound: 'start' | 'end'): string {
    const trimmed = value.trim();
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
    const parsed = isDateOnly
      ? new Date(`${trimmed}T${bound === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`)
      : new Date(trimmed);

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError(`Invalid ${bound}Date filter`);
    }
    return parsed.toISOString();
  }
}
