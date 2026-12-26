import React from 'react';
import {
  Cloud,
  CloudOff,
  CloudRain,
  CloudSun,
  LocateFixed,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { SmoothConfig } from '../../types/smooth';
import { LiveWeatherData, WeatherSky } from '../../utils/weather';

interface WeatherPanelProps {
  config: SmoothConfig;
  liveWeather: LiveWeatherData | null;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  onLocateWeather: () => void;
  onSwitchToQuick: () => void;
}

const SkyIcon: React.FC<{ sky: WeatherSky; className?: string }> = ({
  sky,
  className = 'w-4 h-4',
}) => {
  switch (sky) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'rain':
      return <CloudRain className={`${className} text-sky-400`} />;
    case 'cloud':
      return <Cloud className={`${className} text-slate-400`} />;
    default:
      return <CloudSun className={`${className} text-amber-400`} />;
  }
};

// A copy restored from the local cache is shown with its age once it is older than this.
const STALE_AFTER_MS = 30 * 60 * 1000;

export const WeatherPanel: React.FC<WeatherPanelProps> = ({
  config,
  liveWeather,
  weatherLoading,
  onRefreshWeather,
  onLocateWeather,
  onSwitchToQuick,
}) => {
  const fmtTemp = (c: number) => (config.tempUnit === 'F' ? Math.round((c * 9) / 5 + 32) : c);

  // Without live data (or a copy saved by a previous session) nothing is invented:
  // the panel states that the weather is unavailable.
  const cityName = liveWeather?.city || config.city;
  const currentSky: WeatherSky | null = liveWeather?.sky || null;
  const condition = liveWeather?.conditionLabel || null;
  const hourly = liveWeather?.hourly ?? [];
  const daily = liveWeather?.daily ?? [];
  const stale = liveWeather !== null && Date.now() - liveWeather.updatedAt > STALE_AFTER_MS;

  return (
    <section
      aria-label="Météo locale"
      className="smooth-glass rounded-[28px] p-5 w-full sm:w-[328px] shrink-0 animate-smooth-drop flex flex-col gap-4"
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-11 shrink-0 flex items-center justify-center">
            {currentSky === null ? (
              <CloudOff className="w-10 h-10 smooth-faint" />
            ) : currentSky === 'sun' ? (
              <Sun className="w-10 h-10 text-amber-400 fill-amber-300/80 drop-shadow" />
            ) : currentSky === 'rain' ? (
              <CloudRain className="w-10 h-10 text-sky-400 drop-shadow" />
            ) : currentSky === 'cloud' ? (
              <Cloud className="w-10 h-10 text-slate-300 fill-slate-200/80 drop-shadow" />
            ) : (
              <>
                <span className="absolute right-0.5 top-0.5 w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-orange-400 shadow-sm" />
                <Cloud className="w-10 h-10 text-white fill-white drop-shadow relative z-10 mt-2 mr-1" />
              </>
            )}
          </div>
          <span className="font-display font-semibold text-[38px] leading-none tracking-tight smooth-text tabular-nums">
            {liveWeather ? `${fmtTemp(liveWeather.currentTemp)}°` : '–°'}
          </span>
        </div>

        <div className="text-right min-w-0 flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={onSwitchToQuick}
            className="text-right hover:opacity-80 transition-opacity cursor-pointer"
            title="Ouvrir les réglages rapides"
          >
            <div className="font-title font-semibold text-[15px] smooth-text leading-tight truncate max-w-[128px]">
              {cityName}
            </div>
            <div className="text-[11.5px] smooth-dim truncate max-w-[132px]">
              {condition ?? (weatherLoading ? 'Chargement…' : 'Indisponible')}
            </div>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onLocateWeather}
              aria-label="Localiser automatiquement"
              title="Ma position"
              className="p-1 rounded-full smooth-dim hover:smooth-text hover:bg-[var(--smooth-card)] cursor-pointer transition-colors"
            >
              <LocateFixed className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={onRefreshWeather}
              aria-label="Actualiser la météo"
              title="Actualiser"
              className="p-1 rounded-full smooth-dim hover:smooth-text hover:bg-[var(--smooth-card)] cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${weatherLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {!liveWeather && (
        <div className="smooth-card rounded-[16px] px-3 py-4 text-center">
          <p className="text-[12.5px] smooth-dim leading-snug">
            {weatherLoading
              ? 'Récupération de la météo en cours…'
              : 'Météo indisponible. Vérifiez votre connexion Internet, puis actualisez.'}
          </p>
        </div>
      )}

      {liveWeather && (
        <>
          {/* Metrics row */}
          <div className="flex items-center justify-between text-[11.5px] smooth-dim tabular-nums px-0.5">
            <span>
              Ressenti <strong className="smooth-text font-semibold">{fmtTemp(liveWeather.feelsLike)}°</strong>
            </span>
            <span>
              Vent <strong className="smooth-text font-semibold">{liveWeather.windKmh} km/h</strong>
            </span>
            <span>
              Humidité <strong className="smooth-text font-semibold">{liveWeather.humidity}%</strong>
            </span>
          </div>

          {/* A copy kept from an earlier session is never presented as current. */}
          {stale && (
            <p className="text-[11px] smooth-faint -mt-2.5 tabular-nums">
              Dernières données reçues à{' '}
              {new Date(liveWeather.updatedAt).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              .
            </p>
          )}

          {/* Hourly strip */}
          {hourly.length > 0 && (
            <div className="smooth-card rounded-[16px] px-2.5 py-3 grid grid-cols-7 gap-0.5 text-center">
              {hourly.map((h) => (
                <div key={h.time} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] smooth-dim tabular-nums">{h.time}</span>
                  <SkyIcon sky={h.sky} className="w-4 h-4 my-0.5" />
                  <span className="text-[11.5px] font-semibold smooth-text tabular-nums">{fmtTemp(h.temp)}°</span>
                  <span className="text-[9.5px] font-medium text-[var(--smooth-accent)] h-3 tabular-nums">
                    {h.rain ? `${h.rain}%` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* 5-day forecast */}
          {daily.length > 0 && (
            <div className="flex flex-col gap-2.5 text-[12.5px] px-0.5">
              {daily.map((d) => (
                <div key={d.day} className="grid grid-cols-[1fr_24px_26px_78px_28px] items-center gap-2">
                  <span className="smooth-text font-medium truncate">{d.day}</span>
                  <SkyIcon sky={d.sky} className="w-4 h-4 mx-auto" />
                  <span className="smooth-dim text-right tabular-nums">{fmtTemp(d.low)}°</span>
                  <div className="h-[5px] rounded-full smooth-track relative overflow-hidden">
                    <div
                      className="h-full rounded-full absolute top-0"
                      style={{
                        left: `${d.start}%`,
                        width: `${d.width}%`,
                        background: 'linear-gradient(90deg, #8b7bff 0%, #c98850 65%, #b4692b 100%)',
                      }}
                    />
                  </div>
                  <span className="smooth-text font-semibold text-right tabular-nums">{fmtTemp(d.high)}°</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <button
        type="button"
        onClick={onSwitchToQuick}
        className="w-full py-2 rounded-[12px] smooth-card text-[12px] font-medium smooth-dim hover:smooth-text hover:bg-[var(--smooth-card-hover)] transition-colors cursor-pointer"
      >
        Afficher les réglages rapides
      </button>
    </section>
  );
};
