import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
} from 'lucide-react';

interface WeatherIconProps {
  code?: number | null;
  className?: string;
}

export function WeatherIcon({ code, className = 'w-5 h-5' }: WeatherIconProps) {
  const c = code ?? 0;
  if (c === 0 || c === 1) return <Sun className={`${className} text-amber-500`} />;
  if (c === 2) return <CloudSun className={`${className} text-amber-500`} />;
  if (c === 3) return <Cloud className={`${className} text-slate-500`} />;
  if (c === 45 || c === 48) return <CloudFog className={`${className} text-slate-400`} />;
  if (c >= 51 && c <= 57) return <CloudDrizzle className={`${className} text-sky-500`} />;
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) {
    return <CloudRain className={`${className} text-sky-600`} />;
  }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
    return <CloudSnow className={`${className} text-cyan-500`} />;
  }
  if (c >= 95) return <CloudLightning className={`${className} text-amber-600`} />;
  return <CloudSun className={`${className} text-slate-500`} />;
}

interface WeatherSummaryStripProps {
  summary?: string | null;
  code?: number | null;
  tempMin?: number | null;
  tempMax?: number | null;
  rainProb?: number | null;
  isOutdoor?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function WeatherSummaryStrip({
  summary,
  code,
  tempMin,
  tempMax,
  rainProb,
  isOutdoor,
  onRefresh,
  isRefreshing,
}: WeatherSummaryStripProps) {
  if (!summary && tempMax == null) return null;

  const highRainAlert = (rainProb ?? 0) >= 50 || (code ?? 0) >= 61;

  return (
    <div
      className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
        isOutdoor && highRainAlert
          ? 'bg-amber-50/90 border-amber-300 text-amber-950'
          : 'bg-slate-50/90 border-slate-200/80 text-slate-700'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <WeatherIcon code={code} className="w-4 h-4 shrink-0" />
          <span className="font-medium">{summary || 'Clima previsto'}</span>
          {tempMax != null && tempMin != null && (
            <span className="text-slate-500 font-semibold">
              {Math.round(tempMin)}°C – {Math.round(tempMax)}°C
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {rainProb != null && (
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                rainProb >= 50 ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              {rainProb}% chuva
            </span>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 disabled:opacity-50 cursor-pointer"
              title="Atualizar previsão em tempo real via Open-Meteo"
            >
              {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </button>
          )}
        </div>
      </div>

      {isOutdoor && highRainAlert && (
        <p className="mt-1.5 text-[11px] font-medium text-amber-800">
          ⚠️ Atenção: evento ao ar livre com previsão de chuva elevada. Considere plano alternativo coberto.
        </p>
      )}
    </div>
  );
}
