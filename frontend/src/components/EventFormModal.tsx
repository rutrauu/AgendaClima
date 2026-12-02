import React, { useEffect, useState } from 'react';
import {
  CloudSun,
  Droplets,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Trees,
  Wind,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import {
  CityGeocode,
  EventCategory,
  EventItem,
  EventPayload,
  EventPriority,
  EventStatus,
  WeatherForecast,
} from '../types';
import {
  formatCep,
  toLocalDateInputValue,
  toLocalTimeInputValue,
} from '../utils/formatters';
import { WeatherIcon } from './WeatherBadge';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  initialDate?: string | null;
  onClose: () => void;
  onSaved: (saved: EventItem, isEdit: boolean) => void;
}

export function EventFormModal({
  isOpen,
  editingEvent,
  initialDate,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('WORK');
  const [priority, setPriority] = useState<EventPriority>('MEDIUM');
  const [status, setStatus] = useState<EventStatus>('PENDING');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isOutdoor, setIsOutdoor] = useState(false);

  // Endereço (ViaCEP + Open-Meteo Geocoding)
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // Busca alternativa de cidade sem CEP
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<CityGeocode[]>([]);
  const [isSearchingCities, setIsSearchingCities] = useState(false);

  // Estados assíncronos de integração externa
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [cepFeedback, setCepFeedback] = useState<string | null>(null);
  const [weatherPreview, setWeatherPreview] = useState<WeatherForecast | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setCepFeedback(null);
    setCitySearchQuery('');
    setCitySuggestions([]);

    if (editingEvent) {
      const dt = new Date(editingEvent.eventDate);
      setTitle(editingEvent.title);
      setDescription(editingEvent.description || '');
      setCategory(editingEvent.category);
      setPriority(editingEvent.priority);
      setStatus(editingEvent.status);
      setDateStr(toLocalDateInputValue(dt));
      setTimeStr(toLocalTimeInputValue(dt));
      setEndTime(editingEvent.endTime || '');
      setIsOutdoor(editingEvent.isOutdoor);

      setCep(editingEvent.cep || '');
      setStreet(editingEvent.street || '');
      setNumber(editingEvent.number || '');
      setComplement(editingEvent.complement || '');
      setNeighborhood(editingEvent.neighborhood || '');
      setCity(editingEvent.city || '');
      setStateUf(editingEvent.state || '');
      setLatitude(editingEvent.latitude ?? null);
      setLongitude(editingEvent.longitude ?? null);
      setWeatherPreview(null);
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setTitle('');
      setDescription('');
      setCategory('WORK');
      setPriority('MEDIUM');
      setStatus('PENDING');
      setDateStr(initialDate || toLocalDateInputValue(tomorrow));
      setTimeStr('09:00');
      setEndTime('10:00');
      setIsOutdoor(false);

      setCep('');
      setStreet('');
      setNumber('');
      setComplement('');
      setNeighborhood('');
      setCity('');
      setStateUf('');
      setLatitude(null);
      setLongitude(null);
      setWeatherPreview(null);
    }
  }, [isOpen, editingEvent, initialDate]);

  // Previsão climática automática (Open-Meteo) sempre que coordenadas ou data mudam
  useEffect(() => {
    if (!isOpen || latitude == null || longitude == null || !dateStr) {
      setWeatherPreview(null);
      return;
    }

    let active = true;
    setIsLoadingWeather(true);

    api.integrations
      .getWeather(latitude, longitude, dateStr)
      .then(({ forecast }) => {
        if (active) setWeatherPreview(forecast);
      })
      .catch(() => {
        if (active) setWeatherPreview(null);
      })
      .finally(() => {
        if (active) setIsLoadingWeather(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, latitude, longitude, dateStr]);

  if (!isOpen) return null;

  const handleLookupCep = async (cepToSearch?: string) => {
    const raw = (cepToSearch ?? cep).replace(/\D/g, '');
    if (raw.length !== 8) {
      setCepFeedback('Informe os 8 dígitos do CEP para buscar automaticamente.');
      return;
    }

    setIsLoadingCep(true);
    setCepFeedback(null);

    try {
      const { address } = await api.integrations.lookupCep(raw);
      setCep(address.cep);
      setStreet(address.street || street);
      if (address.complement) setComplement(address.complement);
      setNeighborhood(address.neighborhood || neighborhood);
      setCity(address.city);
      setStateUf(address.state);
      if (address.latitude != null && address.longitude != null) {
        setLatitude(address.latitude);
        setLongitude(address.longitude);
      }
      setCepFeedback(`Endereço localizado via ViaCEP: ${address.city}/${address.state}`);
    } catch (err) {
      setCepFeedback(err instanceof Error ? err.message : 'Erro ao buscar CEP.');
    } finally {
      setIsLoadingCep(false);
    }
  };

  const handleCepChange = (value: string) => {
    const formatted = formatCep(value);
    setCep(formatted);
    const digits = formatted.replace(/\D/g, '');
    if (digits.length === 8) {
      void handleLookupCep(digits);
    }
  };

  const handleSearchCities = async () => {
    if (citySearchQuery.trim().length < 2) return;
    setIsSearchingCities(true);
    try {
      const { cities } = await api.integrations.searchCities(citySearchQuery);
      setCitySuggestions(cities);
    } catch {
      setCitySuggestions([]);
    } finally {
      setIsSearchingCities(false);
    }
  };

  const handleSelectCitySuggestion = (item: CityGeocode) => {
    setCity(item.name);
    setStateUf(item.state ? item.state.slice(0, 10) : '');
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setCitySuggestions([]);
    setCitySearchQuery('');
    setCepFeedback(`Coordenadas definidas para ${item.displayName}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Informe um título com pelo menos 2 caracteres.');
      return;
    }

    if (!dateStr || !timeStr) {
      setFormError('Informe a data e o horário de início do compromisso.');
      return;
    }

    const combinedDate = new Date(`${dateStr}T${timeStr}:00`);
    if (Number.isNaN(combinedDate.getTime())) {
      setFormError('Data ou horário inválido.');
      return;
    }

    const payload: EventPayload = {
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      status,
      eventDate: combinedDate.toISOString(),
      endTime: endTime.trim() || null,
      isOutdoor,
      cep: cep.trim() || null,
      street: street.trim() || null,
      number: number.trim() || null,
      complement: complement.trim() || null,
      neighborhood: neighborhood.trim() || null,
      city: city.trim() || null,
      state: stateUf.trim() || null,
      latitude,
      longitude,
      weatherSummary: weatherPreview?.weatherSummary ?? editingEvent?.weatherSummary ?? null,
      weatherCode: weatherPreview?.weatherCode ?? editingEvent?.weatherCode ?? null,
      tempMax: weatherPreview?.tempMax ?? editingEvent?.tempMax ?? null,
      tempMin: weatherPreview?.tempMin ?? editingEvent?.tempMin ?? null,
      rainProb: weatherPreview?.rainProb ?? editingEvent?.rainProb ?? null,
      autoSyncExternal: true,
    };

    setIsSubmitting(true);
    try {
      if (editingEvent) {
        const { event } = await api.events.update(editingEvent.id, payload);
        onSaved(event, true);
      } else {
        const { event } = await api.events.create(payload);
        onSaved(event, false);
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível salvar o compromisso.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingEvent ? 'Editar Compromisso' : 'Novo Compromisso na Agenda'}
            </h2>
            <p className="text-xs text-slate-500">
              Preencha os detalhes e consulte endereço (ViaCEP) e clima (Open-Meteo) em tempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          {/* Dados Principais */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Título do Compromisso / Tarefa *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Reunião com cliente, Corrida no parque, Entrega de projeto..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value as EventCategory;
                    setCategory(val);
                    if (val === 'OUTDOOR') setIsOutdoor(true);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="WORK">Trabalho</option>
                  <option value="STUDY">Estudos</option>
                  <option value="MEETING">Reunião</option>
                  <option value="PERSONAL">Pessoal</option>
                  <option value="HEALTH">Saúde</option>
                  <option value="OUTDOOR">Ao Ar Livre</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Prioridade
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as EventPriority)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="HIGH">Alta</option>
                  <option value="MEDIUM">Média</option>
                  <option value="LOW">Baixa</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EventStatus)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="PENDING">Pendente</option>
                  <option value="IN_PROGRESS">Em Andamento</option>
                  <option value="COMPLETED">Concluído</option>
                  <option value="CANCELLED">Cancelado</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Data *
                </label>
                <input
                  type="date"
                  required
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Início *
                </label>
                <input
                  type="time"
                  required
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                  Término
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isOutdoor}
                onChange={(e) => setIsOutdoor(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <Trees className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">
                  Atividade ao ar livre / sensível ao clima
                </span>
                <span className="block text-slate-500">
                  Ativa alertas automáticos caso haja alta probabilidade de chuva no horário.
                </span>
              </div>
            </label>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Descrição / Anotações
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Pauta da reunião, itens para levar, observações..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Seção Localização & ViaCEP */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Localização & Endereço Automático (ViaCEP)
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">Opcional • Habilita previsão climática</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  CEP (preenchimento automático)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={cep}
                    onChange={(e) => handleCepChange(e.target.value)}
                    placeholder="01310-100"
                    maxLength={9}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleLookupCep()}
                    disabled={isLoadingCep}
                    className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 shrink-0 cursor-pointer"
                  >
                    {isLoadingCep ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Buscar'}
                  </button>
                </div>
              </div>

              <div className="sm:col-span-7 relative">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ou pesquise direto pela cidade (sem CEP)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={citySearchQuery}
                    onChange={(e) => setCitySearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSearchCities();
                      }
                    }}
                    placeholder="Ex.: Florianópolis, Belo Horizonte..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSearchCities}
                    disabled={isSearchingCities}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 shrink-0 cursor-pointer"
                  >
                    {isSearchingCities ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {citySuggestions.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg max-h-44 overflow-y-auto divide-y divide-slate-100">
                    {citySuggestions.map((item, i) => (
                      <button
                        key={`${item.latitude}-${item.longitude}-${i}`}
                        type="button"
                        onClick={() => handleSelectCitySuggestion(item)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-sky-50 text-slate-700 font-medium cursor-pointer"
                      >
                        {item.displayName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {cepFeedback && (
              <p className="text-xs font-medium text-sky-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {cepFeedback}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7">
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Rua / Avenida / Logradouro"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Nº"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Complemento"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Bairro"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Cidade"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                  placeholder="UF"
                  maxLength={10}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Preview de Clima em Tempo Real (Open-Meteo API) */}
            {(isLoadingWeather || weatherPreview) && (
              <div
                className={`rounded-xl border p-3.5 transition-all ${
                  weatherPreview?.hasWeatherAlert
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-white border-sky-200 text-slate-800'
                }`}
              >
                {isLoadingWeather ? (
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                    Consultando previsão meteorológica no Open-Meteo...
                  </div>
                ) : (
                  weatherPreview && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <WeatherIcon code={weatherPreview.weatherCode} className="w-5 h-5" />
                          <span className="text-xs font-bold">
                            Previsão Open-Meteo ({city || 'Local selecionado'}):{' '}
                            {weatherPreview.weatherSummary}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <CloudSun className="w-3.5 h-3.5 text-amber-500" />
                            {Math.round(weatherPreview.tempMin)}°C a{' '}
                            {Math.round(weatherPreview.tempMax)}°C
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-700">
                            <Droplets className="w-3.5 h-3.5" />
                            {weatherPreview.rainProb}% chuva
                          </span>
                          {weatherPreview.windSpeed != null && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <Wind className="w-3.5 h-3.5" />
                              {Math.round(weatherPreview.windSpeed)} km/h
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {weatherPreview.outdoorRecommendation}
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? 'Salvando...'
                : editingEvent
                  ? 'Salvar Alterações'
                  : 'Cadastrar Compromisso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
