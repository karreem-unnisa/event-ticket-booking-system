import crypto from 'node:crypto';
import type Database from 'better-sqlite3';

function futureIso(daysFromNow: number, hourUtc = 18): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates initial upcoming sample events when starting the server on an empty
 * database so evaluators can explore and book events immediately.
 */
export function seedSampleEventsIfEmpty(db: Database.Database): void {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
  if (countRow.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const sampleEvents = [
    {
      eventCode: 'CONC-2027-01',
      name: 'Neon Horizons Electronic Live',
      venue: 'Starlight Amphitheatre, Austin',
      category: 'concert',
      dateTime: futureIso(5, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140,
    },
    {
      eventCode: 'CONF-2027-02',
      name: 'Full-Stack Engineering Summit',
      venue: 'Metro Convention Center, San Francisco',
      category: 'conference',
      dateTime: futureIso(12, 9),
      ticketPrice: 249.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPRT-2027-03',
      name: 'Championship Finals: Apex vs Titans',
      venue: 'Grand National Arena, Chicago',
      category: 'sports',
      dateTime: futureIso(8, 19),
      ticketPrice: 120.0,
      seatsAvailable: 42,
    },
    {
      eventCode: 'THTR-2027-04',
      name: 'The Glass Orchestra',
      venue: 'Royal Lyric Theatre, New York',
      category: 'theatre',
      dateTime: futureIso(16, 19),
      ticketPrice: 95.5,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONC-2027-05',
      name: 'Midnight Acoustic Sessions',
      venue: 'Blue Note Jazz Club, Seattle',
      category: 'concert',
      dateTime: futureIso(21, 21),
      ticketPrice: 54.0,
      seatsAvailable: 28,
    },
    {
      eventCode: 'CONF-2027-06',
      name: 'AI & Distributed Systems Forum',
      venue: 'Harbor Tech Pavilion, Boston',
      category: 'conference',
      dateTime: futureIso(30, 10),
      ticketPrice: 185.0,
      seatsAvailable: 200,
    },
  ];

  const insert = db.prepare(
    `INSERT INTO events (
      id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const insertAll = db.transaction(() => {
    for (const ev of sampleEvents) {
      insert.run(
        crypto.randomUUID(),
        ev.eventCode,
        ev.name,
        ev.venue,
        ev.category,
        ev.dateTime,
        ev.ticketPrice,
        ev.seatsAvailable,
        now,
        now
      );
    }
  });

  insertAll();
}
