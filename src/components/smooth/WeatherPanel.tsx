import React from 'react';
import { Cloud, CloudRain, CloudSun, Sun } from 'lucide-react';
import { SmoothConfig } from '../../types/smooth';
import { DAILY_WEATHER, HOURLY_WEATHER } from '../../data/smoothData';

interface WeatherPanelProps {
  config: SmoothConfig;
  onSwitchToQuick: () => void;
}

const SkyIcon: React.FC<{ sky: 'sun' | 'partly' | 'cloud' | 'rain'; className?: string }> = ({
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

export const WeatherPanel: React.FC<WeatherPanelProps> = ({ config, onSwitchToQuick }) => {
  const fmtTemp = (c: number) => (config.tempUnit === 'F' ? Math.round((c * 9) / 5 + 32) : c);

  return (
    <section
      aria-label="Météo locale"
      className="smooth-glass rounded-[28px] p-5 w-full sm:w-[304px] shrink-0 animate-smooth-drop flex flex-col gap-4"
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-11 shrink-0 flex items-center justify-center">
            <span className="absolute right-0.5 top-0.5 w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-orange-400 shadow-sm" />
            <Cloud className="w-10 h-10 text-white fill-white drop-shadow relative z-10 mt-2 mr-1" />
          </div>
          <span className="font-display font-semibold text-[38px] leading-none tracking-tight smooth-text tabular-nums">
            {fmtTemp(17)}°
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToQuick}
          className="text-right hover:opacity-80 transition-opacity cursor-pointer"
          title="Ouvrir les réglages rapides"
        >
          <div className="font-title font-semibold text-[15px] smooth-text leading-tight">
            {config.city}
          </div>
          <div className="text-[12px] smooth-dim">Partiellement nuageux</div>
        </button>
      </div>

      {/* Metrics row */}
      <div className="flex items-center justify-between text-[11.5px] smooth-dim tabular-nums px-0.5">
        <span>Ressenti <strong className="smooth-text font-semibold">{fmtTemp(15)}°</strong></span>
        <span>Vent <strong className="smooth-text font-semibold">14 km/h</strong></span>
        <span>Humidité <strong className="smooth-text font-semibold">62%</strong></span>
      </div>

      {/* Hourly strip */}
      <div className="smooth-card rounded-[16px] px-2.5 py-3 grid grid-cols-7 gap-0.5 text-center">
        {HOURLY_WEATHER.map((h) => (
          <div key={h.time} className="flex flex-col items-center gap-1">
            <span className="text-[10.5px] smooth-dim tabular-nums">{h.time}</span>
            <SkyIcon sky={h.sky} className="w-4 h-4 my-0.5" />
            <span className="text-[12px] font-semibold smooth-text tabular-nums">{fmtTemp(h.temp)}°</span>
            <span className="text-[10px] font-medium text-[var(--smooth-accent)] h-3 tabular-nums">
              {h.rain ? `${h.rain}%` : ''}
            </span>
          </div>
        ))}
      </div>

      {/* 5-day forecast */}
      <div className="flex flex-col gap-2.5 text-[12.5px] px-0.5">
        {DAILY_WEATHER.map((d) => (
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
