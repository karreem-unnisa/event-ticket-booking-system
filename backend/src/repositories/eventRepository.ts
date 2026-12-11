import type Database from 'better-sqlite3';
import type { EventRecord } from '../types/index.js';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findByEventCode(eventCode: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)')
      .get(eventCode) as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  findAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.name) {
      clauses.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }

    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }

    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereSql} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  create(event: EventRecord): EventRecord {
    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        event.id,
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt
      );

    return event;
  }

  update(event: EventRecord): EventRecord {
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.updatedAt,
        event.id
      );

    return event;
  }

  delete(id: string): boolean {
    const info = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return info.changes > 0;
  }

  decrementSeatsIfAvailable(id: string, tickets: number, updatedAt: string): boolean {
    const info = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND seats_available >= ?`
      )
      .run(tickets, updatedAt, id, tickets);

    return info.changes > 0;
  }

  incrementSeats(id: string, seats: number, updatedAt: string): boolean {
    const info = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(seats, updatedAt, id);

    return info.changes > 0;
  }

  private mapRow(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
