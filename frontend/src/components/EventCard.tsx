import {
  Calendar,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
  Trees,
} from 'lucide-react';
import { EventItem, EventStatus } from '../types';
import {
  CATEGORY_CONFIG,
  PRIORITY_CONFIG,
  STATUS_CONFIG,
  formatEventDate,
  formatEventTime,
} from '../utils/formatters';
import { WeatherSummaryStrip } from './WeatherBadge';

interface EventCardProps {
  event: EventItem;
  onToggleStatus: (event: EventItem, nextStatus: EventStatus) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onRefreshWeather: (event: EventItem) => void;
  refreshingId: string | null;
}

export function EventCard({
  event,
  onToggleStatus,
  onEdit,
  onDelete,
  onRefreshWeather,
  refreshingId,
}: EventCardProps) {
  const isCompleted = event.status === 'COMPLETED';
  const category = CATEGORY_CONFIG[event.category] || CATEGORY_CONFIG.WORK;
  const priority = PRIORITY_CONFIG[event.priority] || PRIORITY_CONFIG.MEDIUM;
  const status = STATUS_CONFIG[event.status] || STATUS_CONFIG.PENDING;

  const addressParts = [
    event.street ? `${event.street}${event.number ? `, ${event.number}` : ''}` : '',
    event.neighborhood || '',
    event.city ? `${event.city}${event.state ? `/${event.state}` : ''}` : '',
  ].filter(Boolean);

  const fullAddress = addressParts.join(' • ');

  const mapsQuery =
    event.latitude != null && event.longitude != null
      ? `${event.latitude},${event.longitude}`
      : fullAddress;

  return (
    <article
      className={`group bg-white rounded-2xl border p-5 transition-all shadow-xs hover:shadow-md ${
        isCompleted ? 'border-slate-200/70 bg-slate-50/40' : 'border-slate-200/90'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleStatus(event, isCompleted ? 'PENDING' : 'COMPLETED')}
            title={isCompleted ? 'Reabrir tarefa' : 'Marcar como concluído'}
            className={`mt-0.5 w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-300 hover:border-emerald-500 text-transparent hover:text-emerald-200'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${category.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${category.dotClass}`} />
                {category.label}
              </span>

              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${priority.badgeClass}`}
              >
                Prioridade {priority.label}
              </span>

              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
              >
                {status.label}
              </span>

              {event.isOutdoor && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <Trees className="w-3 h-3" />
                  Ao ar livre
                </span>
              )}
            </div>

            <h3
              className={`text-base font-bold leading-snug ${
                isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
              }`}
            >
              {event.title}
            </h3>

            {event.description && (
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed line-clamp-2">
                {event.description}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {formatEventDate(event.eventDate)}
              </span>

              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {formatEventTime(event.eventDate)}
                {event.endTime ? ` – ${event.endTime}` : ''}
              </span>

              {fullAddress && (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="truncate">{fullAddress}</span>
                  {mapsQuery && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-700 hover:text-sky-900 font-semibold shrink-0"
                      title="Ver localização no Google Maps"
                    >
                      Mapa
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </span>
              )}
            </div>

            <WeatherSummaryStrip
              summary={event.weatherSummary}
              code={event.weatherCode}
              tempMin={event.tempMin}
              tempMax={event.tempMax}
              rainProb={event.rainProb}
              isOutdoor={event.isOutdoor}
              onRefresh={
                event.latitude != null && event.longitude != null
                  ? () => onRefreshWeather(event)
                  : undefined
              }
              isRefreshing={refreshingId === event.id}
            />
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Editar compromisso"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(event)}
            className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            title="Excluir compromisso"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
