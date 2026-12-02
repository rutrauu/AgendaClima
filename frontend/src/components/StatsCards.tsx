import { CalendarDays, CheckCircle2, Clock, CloudRainWind } from 'lucide-react';
import { EventStats } from '../types';

interface StatsCardsProps {
  stats: EventStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total na Agenda
          </span>
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
            <CalendarDays className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.total}</p>
        <p className="mt-1 text-xs text-slate-500">
          {stats.upcoming7Days} compromisso(s) nos próximos 7 dias
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pendentes / Ativos
          </span>
          <div className="w-9 h-9 rounded-xl bg-sky-50 flex items-center justify-center text-sky-700">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.pending}</p>
        <p className="mt-1 text-xs text-slate-500">Aguardando execução ou em andamento</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Concluídos
          </span>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <p className="text-3xl font-extrabold text-slate-900">{stats.completed}</p>
          <span className="text-xs font-semibold text-emerald-700">{completionRate}%</span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Alertas de Clima
          </span>
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              stats.weatherAlerts > 0
                ? 'bg-amber-100 text-amber-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <CloudRainWind className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.weatherAlerts}</p>
        <p className="mt-1 text-xs text-slate-500">
          {stats.weatherAlerts > 0
            ? 'Compromisso(s) com risco de chuva'
            : 'Nenhum alerta crítico previsto'}
        </p>
      </div>
    </div>
  );
}
