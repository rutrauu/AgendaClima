import { useEffect, useState } from 'react';
import { Droplets, Loader2, MapPin, RefreshCw, Search, Wind } from 'lucide-react';
import { api } from '../services/api';
import { CityGeocode, WeatherForecast } from '../types';
import { WeatherIcon } from './WeatherBadge';

interface CityWeatherWidgetProps {
  defaultCity?: string | null;
}

export function CityWeatherWidget({ defaultCity }: CityWeatherWidgetProps) {
  const [cityName, setCityName] = useState(defaultCity || 'São Paulo');
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: -23.5505,
    lon: -46.6333,
  });
  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChangingCity, setIsChangingCity] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityGeocode[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!defaultCity || defaultCity.toLowerCase() === 'são paulo') return;
    let active = true;
    api.integrations
      .searchCities(defaultCity)
      .then(({ cities }) => {
        if (active && cities[0]) {
          setCityName(cities[0].name);
          setCoords({ lat: cities[0].latitude, lon: cities[0].longitude });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [defaultCity]);

  const loadWeather = async (lat = coords.lat, lon = coords.lon) => {
    setIsLoading(true);
    try {
      const { forecast } = await api.integrations.getWeather(lat, lon);
      setForecast(forecast);
    } catch {
      // mantém estado anterior caso falhe temporariamente
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadWeather(coords.lat, coords.lon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords.lat, coords.lon]);

  const handleSearch = async () => {
    if (query.trim().length < 2) return;
    setIsSearching(true);
    try {
      const { cities } = await api.integrations.searchCities(query);
      setResults(cities);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <MapPin className="w-3.5 h-3.5" />
            <span>Clima Atual via Open-Meteo API</span>
            <span className="text-slate-600">•</span>
            <button
              type="button"
              onClick={() => setIsChangingCity((prev) => !prev)}
              className="underline underline-offset-2 hover:text-white cursor-pointer"
            >
              {isChangingCity ? 'Fechar busca' : 'Trocar cidade'}
            </button>
          </div>

          <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2.5">
            {cityName}
            <button
              type="button"
              onClick={() => loadWeather()}
              disabled={isLoading}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Atualizar clima agora"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </h2>

          {forecast && (
            <p className="text-xs text-slate-300 max-w-xl">{forecast.outdoorRecommendation}</p>
          )}
        </div>

        {isLoading && !forecast ? (
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            Carregando meteorologia...
          </div>
        ) : (
          forecast && (
            <div className="flex flex-wrap items-center gap-5 bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <WeatherIcon code={forecast.weatherCode} className="w-8 h-8" />
                <div>
                  <div className="text-2xl font-extrabold leading-none">
                    {forecast.currentTemp != null
                      ? `${Math.round(forecast.currentTemp)}°C`
                      : `${Math.round(forecast.tempMax)}°C`}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {forecast.weatherSummary}
                  </div>
                </div>
              </div>

              <div className="h-8 w-px bg-slate-700 hidden sm:block" />

              <div className="flex items-center gap-4 text-xs text-slate-300">
                <div>
                  <span className="block text-[10px] uppercase text-slate-400">Mín / Máx</span>
                  <span className="font-bold text-white">
                    {Math.round(forecast.tempMin)}° / {Math.round(forecast.tempMax)}°
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-400" />
                  <div>
                    <span className="block text-[10px] uppercase text-slate-400">Chuva hoje</span>
                    <span className="font-bold text-white">{forecast.rainProb}%</span>
                  </div>
                </div>

                {forecast.windSpeed != null && (
                  <div className="flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">Vento</span>
                      <span className="font-bold text-white">
                        {Math.round(forecast.windSpeed)} km/h
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </div>

      {isChangingCity && (
        <div className="mt-4 pt-4 border-t border-slate-800">
          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              placeholder="Digite o nome de qualquer cidade..."
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSearch}
              disabled={isSearching}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Buscar
            </button>
          </div>

          {results.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {results.map((c, idx) => (
                <button
                  key={`${c.latitude}-${c.longitude}-${idx}`}
                  type="button"
                  onClick={() => {
                    setCityName(`${c.name}${c.state ? `, ${c.state}` : ''}`);
                    setCoords({ lat: c.latitude, lon: c.longitude });
                    setIsChangingCity(false);
                    setResults([]);
                    setQuery('');
                  }}
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
                >
                  {c.displayName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
