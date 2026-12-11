import { useState, type FormEvent } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({
  event,
  loading,
  error,
  onClose,
  onConfirm,
}: AddSeatsModalProps) {
  const [seats, setSeats] = useState(25);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onConfirm(event.id, seats);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Add Seats</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {event.name} ({event.eventCode}) · Currently {event.seatsAvailable} available
        </p>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="add-seats-input" className="mb-1 block text-xs font-medium text-slate-300">
              Additional Seats
            </label>
            <input
              id="add-seats-input"
              type="number"
              required
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              {loading ? 'Updating...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
