import {
  CepAddress,
  CityGeocode,
  EventItem,
  EventPayload,
  EventStats,
  EventStatus,
  User,
  WeatherForecast,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3333/api').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'agendaclima_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // ignore non-json error body
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      setStoredToken(null);
      window.dispatchEvent(new Event('agendaclima:unauthorized'));
    }
    const message = typeof data.error === 'string' ? data.error : 'Erro inesperado na comunicação com o servidor.';
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),

    register: (name: string, email: string, password: string, defaultCity?: string) =>
      request<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, defaultCity }),
      }),

    me: () => request<{ user: User }>('/auth/me'),
  },

  events: {
    list: (filters?: {
      search?: string;
      status?: string;
      category?: string;
      priority?: string;
    }) => {
      const params = new URLSearchParams();
      if (filters?.search) params.set('search', filters.search);
      if (filters?.status && filters.status !== 'ALL') params.set('status', filters.status);
      if (filters?.category && filters.category !== 'ALL') params.set('category', filters.category);
      if (filters?.priority && filters.priority !== 'ALL') params.set('priority', filters.priority);
      const qs = params.toString();
      return request<{ events: EventItem[] }>(`/events${qs ? `?${qs}` : ''}`);
    },

    stats: () => request<{ stats: EventStats }>('/events/stats'),

    create: (payload: EventPayload) =>
      request<{ event: EventItem }>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    update: (id: string, payload: EventPayload) =>
      request<{ event: EventItem }>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),

    updateStatus: (id: string, status: EventStatus) =>
      request<{ event: EventItem }>(`/events/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),

    refreshWeather: (id: string) =>
      request<{ event: EventItem; forecast: WeatherForecast }>(`/events/${id}/refresh-weather`, {
        method: 'POST',
      }),

    remove: (id: string) =>
      request<void>(`/events/${id}`, {
        method: 'DELETE',
      }),
  },

  integrations: {
    lookupCep: (cep: string) =>
      request<{ address: CepAddress }>(`/integrations/cep/${encodeURIComponent(cep)}`),

    searchCities: (query: string) =>
      request<{ cities: CityGeocode[] }>(`/integrations/cities?q=${encodeURIComponent(query)}`),

    getWeather: (lat: number, lon: number, date?: string) => {
      const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lon),
      });
      if (date) params.set('date', date);
      return request<{ forecast: WeatherForecast }>(`/integrations/weather?${params.toString()}`);
    },
  },
};
