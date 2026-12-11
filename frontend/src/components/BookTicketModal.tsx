import { useState, type FormEvent } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface BookTicketModalProps {
  event: EventItem | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookTicketModal({
  event,
  loading,
  error,
  onClose,
  onConfirm,
}: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const maxTickets = event.seatsAvailable;
  const total = event.ticketPrice * tickets;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onConfirm(event.id, tickets);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-xs text-indigo-300">
              {event.eventCode}
            </span>
            <h2 id="book-modal-title" className="mt-2 text-xl font-bold text-white">
              {event.name}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {event.venue} · {formatEventDate(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Available Seats</span>
              <span className="font-semibold text-white">{event.seatsAvailable}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-400">Price per Ticket</span>
              <span className="font-semibold text-white">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-4">
              <label htmlFor="ticket-count" className="text-sm font-medium text-slate-200">
                Number of Tickets
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={maxTickets}
                  value={tickets}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) {
                      setTickets(Math.min(maxTickets, Math.max(1, val)));
                    }
                  }}
                  className="w-16 rounded-lg border border-slate-700 bg-slate-950 py-1 text-center text-sm font-semibold text-white"
                />
                <button
                  type="button"
                  onClick={() => setTickets((prev) => Math.min(maxTickets, prev + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-4 py-3">
            <span className="text-sm font-medium text-indigo-200">Total Amount</span>
            <span className="text-xl font-extrabold text-white">{formatCurrency(total)}</span>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:from-indigo-500 hover:to-fuchsia-500 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              {loading ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
