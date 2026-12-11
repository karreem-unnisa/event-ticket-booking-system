import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { ApiError, eventsApi, type EventPayload } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminEventModal } from '../components/AdminEventModal';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [includePast, setIncludePast] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [seatsError, setSeatsError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.list(includePast);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [includePast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload: EventPayload, existingId?: string) => {
    setModalLoading(true);
    setModalError(null);
    try {
      if (existingId) {
        const res = await eventsApi.update(existingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === existingId ? res.event : ev)));
        setToast(`Updated "${res.event.name}" successfully.`);
      } else {
        const res = await eventsApi.create(payload);
        setEvents((prev) =>
          [...prev, res.event].sort((a, b) => a.dateTime.localeCompare(b.dateTime))
        );
        setToast(`Created event "${res.event.name}" (${res.event.eventCode}).`);
      }
      setEventModalOpen(false);
      setEditingEvent(null);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Failed to save event');
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    setSeatsLoading(true);
    setSeatsError(null);
    try {
      const res = await eventsApi.addSeats(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? res.event : ev)));
      setToast(`Added ${seats} seats to "${res.event.name}".`);
      setSeatsEvent(null);
    } catch (err) {
      setSeatsError(err instanceof ApiError ? err.message : 'Failed to add seats');
    } finally {
      setSeatsLoading(false);
    }
  };

  const handleDelete = async (ev: EventItem) => {
    setError(null);
    try {
      await eventsApi.remove(ev.id);
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      setToast(`Deleted "${ev.name}" (${ev.eventCode}).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete event');
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            Admin Studio
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Manage Events & Seat Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create new events, update schedules or pricing, expand seat capacity, or remove events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-indigo-500"
            />
            Show Past Events
          </label>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setModalError(null);
              setEventModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:from-indigo-500 hover:to-fuchsia-500"
          >
            <Plus className="h-4 w-4" />
            Add New Event
          </button>
        </div>
      </div>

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

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event & Venue</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No events found. Click &ldquo;Add New Event&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 font-mono text-xs text-indigo-300">
                      {ev.eventCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{ev.name}</div>
                      <div className="text-xs text-slate-400">{ev.venue}</div>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-slate-300">{ev.category}</td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {formatEventDate(ev.dateTime)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-white">
                      {formatCurrency(ev.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-semibold ${
                          ev.seatsAvailable === 0 ? 'text-rose-400' : 'text-emerald-300'
                        }`}
                      >
                        {ev.seatsAvailable}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsError(null);
                            setSeatsEvent(ev);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEvent(ev);
                            setModalError(null);
                            setEventModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminEventModal
        open={eventModalOpen}
        editingEvent={editingEvent}
        loading={modalLoading}
        error={modalError}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsEvent}
        loading={seatsLoading}
        error={seatsError}
        onClose={() => setSeatsEvent(null)}
        onConfirm={handleAddSeats}
      />
    </main>
  );
}
