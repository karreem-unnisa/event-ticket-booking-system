import type { BookingItem, EventItem, User } from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  return localStorage.getItem('stagepass_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || `Request failed (${response.status})`, response.status);
  }

  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  me: () => request<{ user: User }>('/auth/me'),
};

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const eventsApi = {
  list: (includePast = false) =>
    request<{ events: EventItem[] }>(`/events${includePast ? '?includePast=true' : ''}`),

  search: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
  },

  create: (payload: EventPayload) =>
    request<{ event: EventItem }>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<EventPayload>) =>
    request<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    }),

  book: (id: string, tickets: number) =>
    request<{ booking: BookingItem }>(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  addSeats: (id: string, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),
};

export const bookingsApi = {
  myBookings: () => request<{ bookings: BookingItem[] }>('/bookings/me'),

  cancel: (bookingId: string) =>
    request<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};
