import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface BookingsListProps {
  bookings: BookingItem[];
  cancellingId: string | null;
  onCancel: (bookingId: string) => void;
}

export function BookingsList({ bookings, cancellingId, onCancel }: BookingsListProps) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
        <Ticket className="mx-auto h-10 w-10 text-slate-600" />
        <h3 className="mt-3 text-lg font-semibold text-white">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-400">
          Explore upcoming events and reserve your tickets to see them here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const eventStarted = new Date(booking.event.dateTime).getTime() <= Date.now();
        const canCancel = booking.status === 'confirmed' && !eventStarted;

        return (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-lg sm:flex-row sm:items-center"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-400">
                  {booking.event.eventCode}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    booking.status === 'confirmed'
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {booking.status}
                </span>
                {eventStarted && booking.status === 'confirmed' && (
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                    Event Started
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold text-white">{booking.event.name}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-400" />
                  {booking.event.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-indigo-400" />
                  {formatEventDate(booking.event.dateTime)}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Booked on {formatEventDate(booking.bookedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4 sm:border-t-0 sm:pt-0">
              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-400">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="text-xl font-extrabold text-white">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  disabled={cancellingId === booking.id}
                  onClick={() => onCancel(booking.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
