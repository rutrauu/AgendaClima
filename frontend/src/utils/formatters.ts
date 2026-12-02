import { EventCategory, EventPriority, EventStatus } from '../types';

export const CATEGORY_CONFIG: Record<
  EventCategory,
  { label: string; badgeClass: string; dotClass: string }
> = {
  WORK: {
    label: 'Trabalho',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  STUDY: {
    label: 'Estudos',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  PERSONAL: {
    label: 'Pessoal',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500',
  },
  HEALTH: {
    label: 'Saúde',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  OUTDOOR: {
    label: 'Ao Ar Livre',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  MEETING: {
    label: 'Reunião',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-600',
  },
};

export const PRIORITY_CONFIG: Record<EventPriority, { label: string; badgeClass: string }> = {
  HIGH: {
    label: 'Alta',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
  },
  MEDIUM: {
    label: 'Média',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  LOW: {
    label: 'Baixa',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export const STATUS_CONFIG: Record<EventStatus, { label: string; badgeClass: string }> = {
  PENDING: {
    label: 'Pendente',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  IN_PROGRESS: {
    label: 'Em Andamento',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  COMPLETED: {
    label: 'Concluído',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  CANCELLED: {
    label: 'Cancelado',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
  },
};

export function formatCep(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatEventTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalTimeInputValue(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
