export type WeatherSky = 'sun' | 'partly' | 'cloud' | 'rain';

export interface LiveWeatherData {
  city: string;
  country?: string;
  currentTemp: number;
  feelsLike: number;
  windKmh: number;
  humidity: number;
  conditionLabel: string;
  sky: WeatherSky;
  hourly: Array<{ time: string; temp: number; rain: number | null; sky: WeatherSky }>;
  daily: Array<{ day: string; low: number; high: number; sky: WeatherSky; start: number; width: number }>;
  updatedAt: number;
  isLive: boolean;
}

function wmoToSkyAndLabel(code: number): { sky: WeatherSky; label: string } {
  if (code === 0) return { sky: 'sun', label: 'Ciel dégagé' };
  if (code === 1 || code === 2) return { sky: 'partly', label: 'Partiellement nuageux' };
  if (code === 3) return { sky: 'cloud', label: 'Couvert' };
  if (code === 45 || code === 48) return { sky: 'cloud', label: 'Brouillard' };
  if (code >= 51 && code <= 67) return { sky: 'rain', label: 'Pluie fine' };
  if (code >= 71 && code <= 77) return { sky: 'cloud', label: 'Neige' };
  if (code >= 80 && code <= 82) return { sky: 'rain', label: 'Averses' };
  if (code >= 95) return { sky: 'rain', label: 'Orage' };
  return { sky: 'partly', label: 'Variable' };
}

function formatDayFr(isoDate: string, idx: number): string {
  if (idx === 0) return 'Aujourd’hui';
  if (idx === 1) return 'Demain';
  const d = new Date(`${isoDate}T12:00:00`);
  const raw = d.toLocaleDateString('fr-FR', { weekday: 'long' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export async function fetchLiveWeatherByCoords(
  lat: number,
  lon: number,
  cityLabel: string,
  countryLabel?: string
): Promise<LiveWeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=6`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Erreur météo');
  const data = await res.json();

  const current = data.current || {};
  const { sky, label } = wmoToSkyAndLabel(Number(current.weather_code ?? 2));

  // Pick next 7 entries sampled every 2 hours starting from current hour
  const hourlyTimes: string[] = data.hourly?.time || [];
  const hourlyTemps: number[] = data.hourly?.temperature_2m || [];
  const hourlyRain: number[] = data.hourly?.precipitation_probability || [];
  const hourlyCodes: number[] = data.hourly?.weather_code || [];

  const nowIso = String(current.time || '').slice(0, 13);
  let startIdx = hourlyTimes.findIndex((t) => t.slice(0, 13) >= nowIso);
  if (startIdx < 0) startIdx = 0;

  const hourly = [];
  for (let i = 0; i < 7; i++) {
    const idx = startIdx + i * 2;
    if (idx >= hourlyTimes.length) break;
    const hh = hourlyTimes[idx].slice(11, 16);
    const rainProb = Number(hourlyRain[idx] ?? 0);
    hourly.push({
      time: hh,
      temp: Math.round(Number(hourlyTemps[idx] ?? current.temperature_2m ?? 0)),
      rain: rainProb >= 10 ? Math.round(rainProb) : null,
      sky: wmoToSkyAndLabel(Number(hourlyCodes[idx] ?? 2)).sky,
    });
  }

  const dailyTimes: string[] = data.daily?.time || [];
  const dailyMax: number[] = data.daily?.temperature_2m_max || [];
  const dailyMin: number[] = data.daily?.temperature_2m_min || [];
  const dailyCodes: number[] = data.daily?.weather_code || [];

  const slicedCount = Math.min(5, dailyTimes.length);
  const absMin = Math.min(...dailyMin.slice(0, slicedCount));
  const absMax = Math.max(...dailyMax.slice(0, slicedCount));
  const span = Math.max(1, absMax - absMin);

  const daily = dailyTimes.slice(0, slicedCount).map((iso, idx) => {
    const low = Math.round(Number(dailyMin[idx] ?? 0));
    const high = Math.round(Number(dailyMax[idx] ?? 0));
    const start = Math.round(((low - absMin) / span) * 76);
    const width = Math.max(18, Math.round(((high - low) / span) * 76));
    return {
      day: formatDayFr(iso, idx),
      low,
      high,
      sky: wmoToSkyAndLabel(Number(dailyCodes[idx] ?? 2)).sky,
      start: Math.min(82, Math.max(0, start)),
      width: Math.min(100 - Math.min(82, Math.max(0, start)), width),
    };
  });

  return {
    city: cityLabel,
    country: countryLabel,
    currentTemp: Math.round(Number(current.temperature_2m ?? 0)),
    feelsLike: Math.round(Number(current.apparent_temperature ?? current.temperature_2m ?? 0)),
    windKmh: Math.round(Number(current.wind_speed_10m ?? 0)),
    humidity: Math.round(Number(current.relative_humidity_2m ?? 50)),
    conditionLabel: label,
    sky,
    hourly,
    daily,
    updatedAt: Date.now(),
    isLive: true,
  };
}

export async function fetchLiveWeatherByCity(city: string): Promise<LiveWeatherData> {
  const clean = city.trim();
  if (!clean) throw new Error('Ville vide');
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=fr&format=json`
  );
  if (!geoRes.ok) throw new Error('Recherche ville indisponible');
  const geo = await geoRes.json();
  const match = geo?.results?.[0];
  if (!match) throw new Error(`Ville introuvable : ${clean}`);

  return fetchLiveWeatherByCoords(
    match.latitude,
    match.longitude,
    match.name || clean,
    match.country
  );
}
