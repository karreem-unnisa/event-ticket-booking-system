import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../components/EventCard';
import { BookingsList } from '../components/BookingsList';
import { AuthForm } from '../components/AuthForm';
import type { BookingItem, EventItem } from '../types';

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const baseEvent: EventItem = {
  id: 'ev-1',
  eventCode: 'CONC-01',
  name: 'Neon Synth Live',
  venue: 'Metro Arena',
  category: 'concert',
  dateTime: futureDate,
  ticketPrice: 65,
  seatsAvailable: 25,
  createdAt: futureDate,
  updatedAt: futureDate,
};

describe('EventCard component', () => {
  it('enables Book button for upcoming events with available seats and opens booking action', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} onBookClick={onBook} />);

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();

    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBookClick={vi.fn()} />);

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(<EventCard event={{ ...baseEvent, dateTime: pastDate }} onBookClick={vi.fn()} />);

    const startedBtn = screen.getByRole('button', { name: /event started/i });
    expect(startedBtn).toBeDisabled();
  });
});

describe('BookingsList component', () => {
  it('shows Cancel button only for confirmed future bookings', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const bookings: BookingItem[] = [
      {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'ev-1',
        tickets: 2,
        totalPrice: 130,
        bookedAt: pastDate,
        status: 'confirmed',
        event: {
          id: 'ev-1',
          eventCode: 'CONC-01',
          name: 'Upcoming Show',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 65,
        },
      },
      {
        id: 'bk-2',
        userId: 'u-1',
        eventId: 'ev-2',
        tickets: 1,
        totalPrice: 50,
        bookedAt: pastDate,
        status: 'cancelled',
        event: {
          id: 'ev-2',
          eventCode: 'CONF-02',
          name: 'Cancelled Conf',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: futureDate,
          ticketPrice: 50,
        },
      },
      {
        id: 'bk-3',
        userId: 'u-1',
        eventId: 'ev-3',
        tickets: 3,
        totalPrice: 90,
        bookedAt: pastDate,
        status: 'confirmed',
        event: {
          id: 'ev-3',
          eventCode: 'PAST-03',
          name: 'Started Event',
          venue: 'Old Arena',
          category: 'sports',
          dateTime: pastDate,
          ticketPrice: 30,
        },
      },
    ];

    render(<BookingsList bookings={bookings} cancellingId={null} onCancel={onCancel} />);

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith('bk-1');
  });
});

describe('AuthForm component', () => {
  it('switches between Sign In and Create Account modes and submits credentials', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthForm onLogin={onLogin} onRegister={onRegister} error={null} loading={false} />);

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(onLogin).toHaveBeenCalledWith('alice@example.com', 'Password123!');

    await user.click(screen.getByRole('button', { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(onRegister).toHaveBeenCalledWith('Alice', 'alice@example.com', 'Password123!');
  });
});
