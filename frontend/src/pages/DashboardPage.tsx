import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CloudSunRain,
  Filter,
  LayoutList,
  Loader2,
  LogOut,
  Plus,
  Search,
} from 'lucide-react';
import { CityWeatherWidget } from '../components/CityWeatherWidget';
import { CalendarView } from '../components/CalendarView';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { EventCard } from '../components/EventCard';
import { EventFormModal } from '../components/EventFormModal';
import { StatsCards } from '../components/StatsCards';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { EventItem, EventStats, EventStatus } from '../types';

export function DashboardPage() {
  const { user, logout } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState<EventStats>({
    total: 0,
    completed: 0,
    pending: 0,
    upcoming7Days: 0,
    weatherAlerts: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Modais e estados de ação
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [initialModalDate, setInitialModalDate] = useState<string | null>(null);

  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshingWeatherId, setRefreshingWeatherId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3500);
  };

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [eventsRes, statsRes] = await Promise.all([
        api.events.list({
          search,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
        }),
        api.events.stats(),
      ]);
      setEvents(eventsRes.events);
      setStats(statsRes.stats);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao carregar agenda.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter, categoryFilter, priorityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDashboardData();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDashboardData]);

  const handleOpenCreate = (dateStr?: string) => {
    setEditingEvent(null);
    setInitialModalDate(dateStr || null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (event: EventItem) => {
    setEditingEvent(event);
    setInitialModalDate(null);
    setIsModalOpen(true);
  };

  const handleSaved = (_saved: EventItem, isEdit: boolean) => {
    showToast(isEdit ? 'Compromisso atualizado com sucesso!' : 'Compromisso adicionado à agenda!');
    void fetchDashboardData();
  };

  const handleToggleStatus = async (event: EventItem, nextStatus: EventStatus) => {
    try {
      await api.events.updateStatus(event.id, nextStatus);
      showToast(
        nextStatus === 'COMPLETED' ? 'Compromisso marcado como concluído!' : 'Compromisso reaberto!'
      );
      void fetchDashboardData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar status.', 'error');
    }
  };

  const handleRefreshWeather = async (event: EventItem) => {
    setRefreshingWeatherId(event.id);
    try {
      await api.events.refreshWeather(event.id);
      showToast('Previsão meteorológica atualizada com sucesso!');
      void fetchDashboardData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar clima.', 'error');
    } finally {
      setRefreshingWeatherId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await api.events.remove(deletingEvent.id);
      setDeletingEvent(null);
      showToast('Compromisso excluído da agenda.');
      void fetchDashboardData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao excluir compromisso.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    priorityFilter !== 'ALL';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Barra de Navegação Superior */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center">
              <CloudSunRain className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                AgendaClima
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500 leading-none">
                Gestão de Compromissos & Clima
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => handleOpenCreate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Compromisso</span>
            </button>

            <div className="hidden md:flex flex-col items-end pl-2 border-l border-slate-200">
              <span className="text-xs font-bold text-slate-800">{user?.name}</span>
              <span className="text-[11px] text-slate-500">{user?.email}</span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Notificação Flutuante (Toast) */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`rounded-xl px-4 py-3 text-xs font-bold shadow-lg border ${
              toast.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Widget Climático em Tempo Real */}
        <CityWeatherWidget defaultCity={user?.defaultCity} />

        {/* Indicadores Resumo */}
        <StatsCards stats={stats} />

        {/* Barra de Busca, Filtros e Modo de Exibição */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar por título, descrição, rua, bairro ou cidade..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-2 text-sm text-slate-900 focus:bg-white focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  Lista
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'calendar'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  Calendário
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              Filtros:
            </span>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="ALL">Todos os Status</option>
              <option value="PENDING">Pendentes</option>
              <option value="IN_PROGRESS">Em Andamento</option>
              <option value="COMPLETED">Concluídos</option>
              <option value="CANCELLED">Cancelados</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="ALL">Todas as Categorias</option>
              <option value="WORK">Trabalho</option>
              <option value="STUDY">Estudos</option>
              <option value="MEETING">Reunião</option>
              <option value="PERSONAL">Pessoal</option>
              <option value="HEALTH">Saúde</option>
              <option value="OUTDOOR">Ao Ar Livre</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="ALL">Todas as Prioridades</option>
              <option value="HIGH">Prioridade Alta</option>
              <option value="MEDIUM">Prioridade Média</option>
              <option value="LOW">Prioridade Baixa</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setCategoryFilter('ALL');
                  setPriorityFilter('ALL');
                }}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 ml-1 cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </section>

        {/* Listagem de Eventos ou Calendário */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
            <p className="text-sm font-medium text-slate-500">Carregando seus compromissos...</p>
          </div>
        ) : viewMode === 'calendar' ? (
          <CalendarView
            events={events}
            onSelectEvent={handleOpenEdit}
            onCreateAtDate={(dateStr) => handleOpenCreate(dateStr)}
          />
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
              <CalendarDays className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {hasActiveFilters
                ? 'Nenhum compromisso encontrado para os filtros aplicados'
                : 'Sua agenda ainda está vazia'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Tente ajustar os filtros ou limpar a busca acima.'
                : 'Cadastre seu primeiro evento ou tarefa e aproveite o preenchimento de CEP e previsão climática integrada.'}
            </p>
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={() => handleOpenCreate()}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Criar Primeiro Compromisso
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onToggleStatus={handleToggleStatus}
                onEdit={handleOpenEdit}
                onDelete={(ev) => setDeletingEvent(ev)}
                onRefreshWeather={handleRefreshWeather}
                refreshingId={refreshingWeatherId}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal Criar / Editar */}
      <EventFormModal
        isOpen={isModalOpen}
        editingEvent={editingEvent}
        initialDate={initialModalDate}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleSaved}
      />

      {/* Modal Confirmar Exclusão */}
      <DeleteConfirmModal
        event={deletingEvent}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingEvent(null)}
      />
    </div>
  );
}
