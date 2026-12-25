import React from 'react';
import {
  BatteryFull,
  CloudSun,
  HardDrive,
  Moon,
  MoreHorizontal,
  Settings,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { LeftPanelMode, SmoothConfig } from '../../types/smooth';
import { CPU_SPARKLINE } from '../../data/smoothData';
import { SmoothLogoMark } from './AppIcons';
import { formatDuration } from '../../utils/formatters';
import { triggerRipple } from '../../utils/ripple';

interface MacTopBarProps {
  config: SmoothConfig;
  now: Date;
  leftOpen: boolean;
  leftMode: LeftPanelMode;
  homeOpen: boolean;
  recentOpen: boolean;
  settingsOpen: boolean;
  isPlaying: boolean;
  timerSeconds: number | null;
  liveTempC?: number | null;
  onToggleHome: () => void;
  onToggleLeftPanel: (mode: LeftPanelMode) => void;
  onToggleRecent: () => void;
  onToggleSettings: () => void;
  onToggleTheme: () => void;
  onToggleClipboard: () => void;
}

export const MacTopBar: React.FC<MacTopBarProps> = ({
  config,
  now,
  leftOpen,
  leftMode,
  homeOpen,
  recentOpen,
  settingsOpen,
  isPlaying,
  timerSeconds,
  liveTempC,
  onToggleHome,
  onToggleLeftPanel,
  onToggleRecent,
  onToggleSettings,
  onToggleTheme,
  onToggleClipboard,
}) => {
  const timeStr = config.format24h
    ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    : now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const baseTempC = typeof liveTempC === 'number' ? liveTempC : 17;
  const tempVal = config.tempUnit === 'F' ? Math.round((baseTempC * 9) / 5 + 32) : baseTempC;

  const sparkPoints = CPU_SPARKLINE.map((val, idx) => {
    const x = (idx / (CPU_SPARKLINE.length - 1)) * 34;
    const y = 14 - ((val - 30) / 28) * 12;
    return `${x},${y}`;
  }).join(' ');

  const iconBtn = (active: boolean) =>
    `smooth-press relative inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors shrink-0 cursor-pointer ${
      active
        ? 'bg-[var(--smooth-accent-soft)] text-[var(--smooth-accent)]'
        : 'smooth-text hover:bg-[var(--smooth-card)]'
    }`;

  return (
    <div className="sticky top-3 z-40 w-full flex justify-center px-3 sm:px-6 pointer-events-none">
      <header
        aria-label="Barre supérieure HomGuy"
        className="smooth-island pointer-events-auto h-[48px] w-full max-w-[1040px] rounded-full px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4"
      >
        {/* Left: HomGuy Brand + Essential CPU / RAM / Disk Graphics */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleHome();
            }}
            className={`smooth-press relative inline-flex items-center gap-2 h-8 px-3 rounded-full whitespace-nowrap shrink-0 cursor-pointer ${
              homeOpen ? 'bg-[var(--smooth-card)]' : 'hover:bg-[var(--smooth-card)]'
            }`}
            title="Ouvrir / masquer l'accueil HomGuy"
          >
            <SmoothLogoMark className="w-[18px] h-[18px] shrink-0" />
            <span className="font-headline font-semibold text-[14px] tracking-tight smooth-text">
              HomGuy
            </span>
          </button>

          {config.showSystemIslands && (
            <div className="hidden md:flex items-center gap-1 pl-1">
              {/* CPU sparkline */}
              <button
                type="button"
                onClick={(e) => {
                  triggerRipple(e);
                  onToggleHome();
                }}
                className="smooth-press relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
                title="Graphique processeur (41%)"
              >
                <span className="text-[11px] smooth-dim font-medium">CPU</span>
                <span className="font-semibold tabular-nums">41%</span>
                <svg width="34" height="16" viewBox="0 0 34 16" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke="var(--smooth-accent)"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkPoints}
                  />
                </svg>
              </button>

              {/* RAM circular ring */}
              <button
                type="button"
                onClick={(e) => {
                  triggerRipple(e);
                  onToggleHome();
                }}
                className="smooth-press relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
                title="Mémoire vive (84% · 27 Go)"
              >
                <svg width="15" height="15" viewBox="0 0 20 20" className="-rotate-90 shrink-0" aria-hidden="true">
                  <circle cx="10" cy="10" r="7.5" fill="none" stroke="var(--smooth-track)" strokeWidth="2.6" />
                  <circle
                    cx="10"
                    cy="10"
                    r="7.5"
                    fill="none"
                    stroke="#d98a4e"
                    strokeWidth="2.6"
                    strokeDasharray="39.5 47.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-[11px] smooth-dim font-medium">RAM</span>
                <span className="font-semibold tabular-nums">84%</span>
              </button>

              {/* Disk mini bar */}
              {config.showDiskIsland && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerRipple(e);
                    onToggleClipboard();
                  }}
                  className="smooth-press relative hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
                  title="Stockage libre (296 Go) · Ouvrir le presse-papiers"
                >
                  <HardDrive className="w-3.5 h-3.5 text-[var(--smooth-accent)]" />
                  <span className="font-semibold tabular-nums">296 Go</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center: Clean Live Clock / Active Timer / Audio Wave */}
        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleHome();
          }}
          className="smooth-press relative inline-flex items-center gap-2 h-8 px-3.5 rounded-full hover:bg-[var(--smooth-card)] text-[13px] font-semibold smooth-text tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
          title="Ouvrir le panneau d'accueil"
        >
          {timerSeconds !== null ? (
            <>
              <Timer className="w-3.5 h-3.5 text-[var(--smooth-accent)]" />
              <span className="font-mono">{formatDuration(timerSeconds)}</span>
            </>
          ) : isPlaying ? (
            <>
              <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
                <span className="w-[2.5px] h-3 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-1" />
                <span className="w-[2.5px] h-3.5 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-2" />
                <span className="w-[2.5px] h-2.5 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-3" />
              </span>
              <span className="hidden sm:inline text-[12.5px]">Northern Lights</span>
            </>
          ) : (
            <span>{timeStr}</span>
          )}
        </button>

        {/* Right: Weather + Quick Status + Theme + Settings + 3-dot Recent Apps toggle */}
        <div className="flex items-center gap-1 shrink-0">
          {config.showWeatherIsland && (
            <button
              type="button"
              onClick={(e) => {
                triggerRipple(e);
                onToggleLeftPanel('weather');
              }}
              className={`smooth-press relative hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] font-semibold smooth-text whitespace-nowrap shrink-0 cursor-pointer ${
                leftOpen && leftMode === 'weather'
                  ? 'bg-[var(--smooth-accent-soft)] text-[var(--smooth-accent)]'
                  : 'hover:bg-[var(--smooth-card)]'
              }`}
              title="Météo locale"
            >
              <CloudSun className="w-3.5 h-3.5 text-amber-400" />
              <span className="tabular-nums">{tempVal}°</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleLeftPanel('quick');
            }}
            className={`smooth-press relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] smooth-text whitespace-nowrap shrink-0 cursor-pointer ${
              leftOpen && leftMode === 'quick'
                ? 'bg-[var(--smooth-accent-soft)] text-[var(--smooth-accent)]'
                : 'hover:bg-[var(--smooth-card)]'
            }`}
            title="Réglages rapides (Wi-Fi, Son, Batterie)"
          >
            <Wifi className={`w-3.5 h-3.5 ${config.wifiOn ? '' : 'opacity-35'}`} />
            {config.volume === 0 || !config.soundOn ? (
              <VolumeX className="w-3.5 h-3.5 opacity-55 hidden sm:inline" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 hidden sm:inline" />
            )}
            <BatteryFull className="w-4 h-4 hidden sm:inline" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleTheme();
            }}
            aria-label={config.theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
            title={config.theme === 'dark' ? 'Passer en clair' : 'Passer en sombre'}
            className={iconBtn(false)}
          >
            {config.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleSettings();
            }}
            aria-label="Paramètres HomGuy"
            title="Paramètres"
            className={iconBtn(settingsOpen)}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-[var(--smooth-line)] mx-0.5" aria-hidden="true" />

          {/* 3-dot button to open/close right-side Recent Apps tab */}
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleRecent();
            }}
            aria-expanded={recentOpen}
            aria-label="Applications récemment utilisées"
            title="Applications récentes"
            className={iconBtn(recentOpen)}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>
    </div>
  );
};
