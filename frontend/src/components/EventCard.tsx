import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryStyle } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;
  const style = getCategoryStyle(event.category);

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-lg transition hover:-translate-y-0.5 hover:border-slate-700 hover:shadow-indigo-950/30">
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${style.gradient} opacity-80`}
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style.badge}`}
          >
            {event.category}
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3.5 text-lg font-bold tracking-tight text-white group-hover:text-indigo-200">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2 text-slate-400">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formatEventDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            {isSoldOut ? (
              <span className="font-semibold text-rose-400">0 seats available</span>
            ) : (
              <span className="text-slate-300">
                <strong className="font-semibold text-white">{event.seatsAvailable}</strong> seats
                available
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-500">
            Ticket Price
          </span>
          <span className="text-xl font-extrabold text-white">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed border border-slate-800 bg-slate-800/60 text-slate-500'
              : 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-lg shadow-indigo-600/20 hover:from-indigo-500 hover:to-fuchsia-500'
          }`}
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
