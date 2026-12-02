export interface CepLookupResult {
  cep: string;
  street: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  ibge?: string;
  latitude: number | null;
  longitude: number | null;
}

export interface CityGeocodeResult {
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  displayName: string;
}

export interface WeatherForecastResult {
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

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Céu limpo e ensolarado',
  1: 'Predominantemente limpo',
  2: 'Parcialmente nublado',
  3: 'Nublado / Encoberto',
  45: 'Neblina',
  48: 'Neblina densa',
  51: 'Garoa leve',
  53: 'Garoa moderada',
  55: 'Garoa intensa',
  56: 'Garoa gelada leve',
  57: 'Garoa gelada densa',
  61: 'Chuva fraca',
  63: 'Chuva moderada',
  65: 'Chuva forte',
  66: 'Chuva congelante leve',
  67: 'Chuva congelante forte',
  71: 'Neve fraca',
  73: 'Neve moderada',
  75: 'Neve intensa',
  77: 'Grãos de neve',
  80: 'Pancadas de chuva leves',
  81: 'Pancadas de chuva moderadas',
  82: 'Pancadas de chuva fortes',
  85: 'Pancadas de neve leves',
  86: 'Pancadas de neve fortes',
  95: 'Tempestade com trovoadas',
  96: 'Tempestade com granizo leve',
  99: 'Tempestade severa com granizo',
};

const BR_STATES_MAP: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

export function describeWeatherCode(code: number): string {
  return WMO_DESCRIPTIONS[code] || 'Condição climática variável';
}

export function buildOutdoorRecommendation(code: number, rainProb: number, tempMax: number): {
  recommendation: string;
  hasAlert: boolean;
} {
  if (code >= 95) {
    return {
      recommendation: 'Alerta de tempestade! Considere reagendar ou transferir atividades ao ar livre para local coberto.',
      hasAlert: true,
    };
  }
  if (rainProb >= 60 || (code >= 61 && code <= 82)) {
    return {
      recommendation: `Alta chance de chuva (${rainProb}%). Leve guarda-chuva ou planeje alternativa coberta.`,
      hasAlert: true,
    };
  }
  if (tempMax >= 34) {
    return {
      recommendation: `Calor intenso previsto (${Math.round(tempMax)}°C). Hidrate-se e evite exposição solar direta entre 10h e 16h.`,
      hasAlert: true,
    };
  }
  if (rainProb >= 35) {
    return {
      recommendation: `Possibilidade moderada de chuva (${rainProb}%). Vale acompanhar a previsão mais próximo do horário.`,
      hasAlert: false,
    };
  }
  return {
    recommendation: 'Condições favoráveis para compromissos presenciais e atividades ao ar livre!',
    hasAlert: false,
  };
}

export async function searchCities(query: string): Promise<CityGeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=pt&format=json`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });

  if (!response.ok) {
    throw new Error('Falha ao consultar serviço de geocodificação Open-Meteo.');
  }

  const data = (await response.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  if (!data.results || data.results.length === 0) {
    return [];
  }

  return data.results.map((item) => {
    const state = item.admin1 || '';
    const country = item.country || item.country_code || '';
    const parts = [item.name, state, country].filter(Boolean);
    return {
      name: item.name,
      state,
      country,
      latitude: item.latitude,
      longitude: item.longitude,
      displayName: parts.join(', '),
    };
  });
}

export async function lookupCep(rawCep: string): Promise<CepLookupResult> {
  const cleanCep = rawCep.replace(/\D/g, '');
  if (cleanCep.length !== 8) {
    throw new Error('CEP inválido. Informe um CEP contendo 8 dígitos numéricos.');
  }

  const viaCepUrl = `https://viacep.com.br/ws/${cleanCep}/json/`;
  const response = await fetch(viaCepUrl, { signal: AbortSignal.timeout(8000) });

  if (!response.ok) {
    throw new Error('Serviço ViaCEP indisponível no momento.');
  }

  const data = (await response.json()) as {
    cep?: string;
    logradouro?: string;
    complemento?: string;
    bairro?: string;
    localidade?: string;
    uf?: string;
    ibge?: string;
    erro?: boolean | string;
  };

  if (data.erro === true || data.erro === 'true' || !data.localidade) {
    throw new Error('CEP não encontrado na base do ViaCEP.');
  }

  let latitude: number | null = null;
  let longitude: number | null = null;

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      data.localidade
    )}&count=10&language=pt&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(6000) });

    if (geoRes.ok) {
      const geoData = (await geoRes.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country_code?: string;
          latitude: number;
          longitude: number;
        }>;
      };

      const results = geoData.results || [];
      const expectedStateName = data.uf ? BR_STATES_MAP[data.uf.toUpperCase()] : undefined;

      const bestMatch =
        results.find(
          (r) =>
            r.country_code === 'BR' &&
            expectedStateName &&
            r.admin1?.toLowerCase() === expectedStateName.toLowerCase()
        ) ||
        results.find((r) => r.country_code === 'BR') ||
        results[0];

      if (bestMatch) {
        latitude = bestMatch.latitude;
        longitude = bestMatch.longitude;
      }
    }
  } catch {
    // Caso a geocodificação falhe momentaneamente, ainda retornamos o endereço completo do ViaCEP
  }

  const formattedCep = `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}`;

  return {
    cep: data.cep || formattedCep,
    street: data.logradouro || '',
    complement: data.complemento || '',
    neighborhood: data.bairro || '',
    city: data.localidade,
    state: data.uf || '',
    ibge: data.ibge,
    latitude,
    longitude,
  };
}

export async function getWeatherForecast(
  latitude: number,
  longitude: number,
  dateInput?: string
): Promise<WeatherForecastResult> {
  const targetDateObj = dateInput ? new Date(dateInput) : new Date();
  const validDate = Number.isNaN(targetDateObj.getTime()) ? new Date() : targetDateObj;
  const targetDateStr = validDate.toISOString().slice(0, 10);

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}` +
    `&longitude=${encodeURIComponent(longitude)}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m` +
    `&past_days=2&forecast_days=16&timezone=auto`;

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });

  if (!response.ok) {
    throw new Error('Falha ao consultar previsão meteorológica no Open-Meteo.');
  }

  const data = (await response.json()) as {
    current?: {
      temperature_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
      relative_humidity_2m?: number;
    };
    daily?: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: Array<number | null>;
    };
  };

  const daily = data.daily;
  const current = data.current;

  if (!daily || !daily.time || daily.time.length === 0) {
    throw new Error('Dados meteorológicos indisponíveis para esta localização.');
  }

  const exactIdx = daily.time.indexOf(targetDateStr);
  const isExactDateForecast = exactIdx !== -1;
  // Se estiver fora da janela de 16 dias, usamos o dia atual (índice 2 pois past_days=2, ou 0)
  const fallbackIdx = Math.min(2, daily.time.length - 1);
  const idx = isExactDateForecast ? exactIdx : fallbackIdx;

  const weatherCode = daily.weather_code[idx] ?? current?.weather_code ?? 0;
  const tempMax = daily.temperature_2m_max[idx] ?? current?.temperature_2m ?? 25;
  const tempMin = daily.temperature_2m_min[idx] ?? tempMax - 6;
  const rainProb = daily.precipitation_probability_max[idx] ?? 0;

  const weatherSummary = describeWeatherCode(weatherCode);
  const { recommendation, hasAlert } = buildOutdoorRecommendation(weatherCode, rainProb, tempMax);

  const finalRecommendation = isExactDateForecast
    ? recommendation
    : `Data fora do alcance de 16 dias da previsão diária. Referência atual da região: ${recommendation}`;

  return {
    targetDate: targetDateStr,
    isExactDateForecast,
    weatherCode,
    weatherSummary,
    tempMax: Number(tempMax.toFixed(1)),
    tempMin: Number(tempMin.toFixed(1)),
    rainProb: Math.round(rainProb),
    currentTemp: current?.temperature_2m,
    windSpeed: current?.wind_speed_10m,
    humidity: current?.relative_humidity_2m,
    outdoorRecommendation: finalRecommendation,
    hasWeatherAlert: hasAlert,
  };
}
