export type EventCategory = 'WORK' | 'STUDY' | 'PERSONAL' | 'HEALTH' | 'OUTDOOR' | 'MEETING';
export type EventPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type EventStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  defaultCity?: string | null;
  createdAt?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description?: string | null;
  category: EventCategory;
  priority: EventPriority;
  status: EventStatus;
  eventDate: string;
  endTime?: string | null;
  isOutdoor: boolean;

  cep?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;

  weatherSummary?: string | null;
  weatherCode?: number | null;
  tempMax?: number | null;
  tempMin?: number | null;
  rainProb?: number | null;

  createdAt: string;
  updatedAt: string;
}

export interface EventStats {
  total: number;
  completed: number;
  pending: number;
  upcoming7Days: number;
  weatherAlerts: number;
}

export interface CepAddress {
  cep: string;
  street: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
}

export interface CityGeocode {
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  displayName: string;
}

export interface WeatherForecast {
  targetDate: string;
  isExactDateForecast: boolean;
  weatherCode: number;
  weatherSummary: string;
  tempMax: number;
  tempMin: number;
  rainProb: number;
  currentTemp?: number;
  windSpeed?: number;
  humidity?: number;
  outdoorRecommendation: string;
  hasWeatherAlert: boolean;
}

export interface EventPayload {
  title: string;
  description?: string | null;
  category: EventCategory;
  priority: EventPriority;
  status: EventStatus;
  eventDate: string;
  endTime?: string | null;
  isOutdoor: boolean;
  cep?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  weatherSummary?: string | null;
  weatherCode?: number | null;
  tempMax?: number | null;
  tempMin?: number | null;
  rainProb?: number | null;
  autoSyncExternal?: boolean;
}
