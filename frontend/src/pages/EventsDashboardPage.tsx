import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Sparkles, Ticket } from 'lucide-react';
import { ApiError, eventsApi, type EventSearchParams } from '../api/client';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import type { EventItem } from '../types';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
};

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const fetchEvents = useCallback(async (activeFilters?: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const f = activeFilters ?? EMPTY_FILTERS;
      const hasFilters = Object.values(f).some((val) => Boolean(val));
      const res = hasFilters ? await eventsApi.search(f) : await eventsApi.list();
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    setBookingLoading(true);
    setBookingError(null);
    try {
      const res = await eventsApi.book(eventId, tickets);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, seatsAvailable: ev.seatsAvailable - tickets } : ev
        )
      );
      setToast(
        `Confirmed ${res.booking.tickets} ticket(s) for ${selectedEvent?.name ?? 'event'}!`
      );
      setSelectedEvent(null);
    } catch (err) {
      setBookingError(err instanceof ApiError ? err.message : 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Live Event Discovery
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Upcoming Events
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
              Browse live concerts, conferences, sports matchups, and theatre productions. Book
              instantly with real-time seat tracking.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CalendarDays className="h-4 w-4 text-indigo-400" />
                Upcoming Shows
              </div>
              <p className="mt-1 text-2xl font-extrabold text-white">{events.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Ticket className="h-4 w-4 text-fuchsia-400" />
                Open Seats
              </div>
              <p className="mt-1 text-2xl font-extrabold text-white">{totalSeats}</p>
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-semibold text-emerald-300 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onSubmit={() => fetchEvents(filters)}
        onReset={() => {
          setFilters(EMPTY_FILTERS);
          fetchEvents(EMPTY_FILTERS);
        }}
      />

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-3 text-lg font-semibold text-white">No matching upcoming events</h3>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your search filters or check back later for newly added events.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookClick={(ev) => {
                setBookingError(null);
                setSelectedEvent(ev);
              }}
            />
          ))}
        </div>
      )}

      <BookTicketModal
        key={selectedEvent?.id ?? 'closed'}
        event={selectedEvent}
        loading={bookingLoading}
        error={bookingError}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleBookConfirm}
      />
    </main>
  );
}
