import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { EventItem } from '../types';
import { CATEGORY_CONFIG, formatEventTime, toLocalDateInputValue } from '../utils/formatters';
import { WeatherIcon } from './WeatherBadge';

interface CalendarViewProps {
  events: EventItem[];
  onSelectEvent: (event: EventItem) => void;
  onCreateAtDate: (dateStr: string) => void;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function CalendarView({ events, onSelectEvent, onCreateAtDate }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const ev of events) {
      const d = new Date(ev.eventDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = toLocalDateInputValue(d);
      const list = map.get(key) || [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ date: Date; isCurrentMonth: boolean; key: string }> = [];

    for (let i = firstDayWeek - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ date: d, isCurrentMonth: false, key: toLocalDateInputValue(d) });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ date: d, isCurrentMonth: true, key: toLocalDateInputValue(d) });
    }

    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (firstDayWeek + daysInMonth) + 1;
      const d = new Date(year, month + 1, nextIdx);
      cells.push({ date: d, isCurrentMonth: false, key: toLocalDateInputValue(d) });
    }

    return cells;
  }, [currentMonth]);

  const monthTitle = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(currentMonth);

  const todayKey = toLocalDateInputValue(new Date());

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80">
        <h3 className="text-base font-bold capitalize text-slate-900">{monthTitle}</h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
            }
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            title="Mês anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
            }
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            title="Próximo mês"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200/80 bg-slate-50/70">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/70">
        {calendarDays.map(({ date, isCurrentMonth, key }) => {
          const dayEvents = eventsByDate.get(key) || [];
          const isToday = key === todayKey;

          return (
            <div
              key={key}
              className={`min-h-[116px] p-2 transition-colors group ${
                isCurrentMonth ? 'bg-white' : 'bg-slate-50/50 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                    isToday
                      ? 'bg-slate-900 text-white'
                      : isCurrentMonth
                        ? 'text-slate-700'
                        : 'text-slate-400'
                  }`}
                >
                  {date.getDate()}
                </span>

                <button
                  type="button"
                  onClick={() => onCreateAtDate(key)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-opacity cursor-pointer"
                  title={`Criar compromisso em ${key}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                {dayEvents.slice(0, 3).map((ev) => {
                  const cat = CATEGORY_CONFIG[ev.category] || CATEGORY_CONFIG.WORK;
                  const completed = ev.status === 'COMPLETED';
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className={`w-full text-left rounded-lg px-2 py-1 text-[11px] border flex items-center justify-between gap-1 transition-all hover:brightness-95 cursor-pointer ${
                        completed
                          ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          : cat.badgeClass
                      }`}
                    >
                      <span className="truncate font-medium">
                        {formatEventTime(ev.eventDate)} {ev.title}
                      </span>
                      {ev.weatherCode != null && (
                        <WeatherIcon code={ev.weatherCode} className="w-3 h-3 shrink-0" />
                      )}
                    </button>
                  );
                })}

                {dayEvents.length > 3 && (
                  <p className="text-[10px] font-semibold text-slate-500 pl-1">
                    +{dayEvents.length - 3} mais
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
