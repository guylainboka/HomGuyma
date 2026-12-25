import React from 'react';
import {
  BatteryFull,
  Braces,
  ClipboardList,
  CloudSun,
  Copy,
  Cpu,
  HardDrive,
  KeyRound,
  Moon,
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
  clipboardOpen: boolean;
  settingsOpen: boolean;
  isPlaying: boolean;
  timerSeconds: number | null;
  todoCount: number;
  onToggleHome: () => void;
  onOpenHomeTodo: () => void;
  onToggleLeftPanel: (mode: LeftPanelMode) => void;
  onToggleClipboard: () => void;
  onToggleSettings: () => void;
  onToggleTheme: () => void;
  onCopyOtp: () => void;
}

export const MacTopBar: React.FC<MacTopBarProps> = ({
  config,
  now,
  leftOpen,
  leftMode,
  homeOpen,
  clipboardOpen,
  settingsOpen,
  isPlaying,
  timerSeconds,
  todoCount,
  onToggleHome,
  onOpenHomeTodo,
  onToggleLeftPanel,
  onToggleClipboard,
  onToggleSettings,
  onToggleTheme,
  onCopyOtp,
}) => {
  const timeStr = config.format24h
    ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    : now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const dayShort = now.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '');
  const capDay = dayShort.charAt(0).toUpperCase() + dayShort.slice(1);
  const tempVal = config.tempUnit === 'F' ? 63 : 17;

  const sparkPoints = CPU_SPARKLINE.map((val, idx) => {
    const x = (idx / (CPU_SPARKLINE.length - 1)) * 32;
    const y = 13 - ((val - 30) / 28) * 11;
    return `${x},${y}`;
  }).join(' ');

  const pillBtn = (active: boolean) =>
    `smooth-press relative inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-[var(--smooth-accent-soft)] text-[var(--smooth-accent)]'
        : 'smooth-text hover:bg-[var(--smooth-card)]'
    }`;

  return (
    <header
      aria-label="Barre supérieure macOS"
      className="smooth-island sticky top-0 z-40 w-full rounded-none border-x-0 border-t-0 px-3 sm:px-5 h-[46px] flex items-center justify-between gap-2 sm:gap-4"
    >
      {/* Left Zone: Brand + macOS-style System Islands */}
      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleHome();
          }}
          className="smooth-press relative inline-flex items-center gap-2 h-[30px] px-2.5 rounded-full text-[13px] font-semibold smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
          title="Afficher / masquer le panneau d'accueil"
        >
          <SmoothLogoMark className="w-4 h-4 shrink-0" />
          <span className="font-headline tracking-tight">Smooth</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleHome();
          }}
          className={pillBtn(homeOpen)}
        >
          <span>Accueil</span>
        </button>

        {config.showFocusIsland && (
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onOpenHomeTodo();
            }}
            className="smooth-press relative hidden xl:inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
            title="Voir les tâches du jour"
          >
            <Braces className="w-3.5 h-3.5 smooth-dim" />
            <span className="font-semibold tabular-nums">{Math.max(4, todoCount + 2)}</span>
            <span className="flex items-center gap-0.5 ml-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: i <= 4 ? 'var(--smooth-accent)' : 'var(--smooth-track)',
                  }}
                />
              ))}
            </span>
          </button>
        )}

        {config.showSystemIslands && (
          <>
            <button
              type="button"
              onClick={(e) => {
                triggerRipple(e);
                onToggleHome();
              }}
              className="smooth-press relative hidden lg:inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
              title="Processeur 41%"
            >
              <Cpu className="w-3.5 h-3.5 smooth-dim" />
              <span className="font-semibold tabular-nums">41%</span>
              <svg width="32" height="14" viewBox="0 0 32 14" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="var(--smooth-accent)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparkPoints}
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={(e) => {
                triggerRipple(e);
                onToggleHome();
              }}
              className="smooth-press relative hidden xl:inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
              title="Mémoire vive 84%"
            >
              <svg width="15" height="15" viewBox="0 0 20 20" className="-rotate-90 shrink-0" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5" fill="none" stroke="var(--smooth-track)" strokeWidth="2.4" />
                <circle
                  cx="10"
                  cy="10"
                  r="7.5"
                  fill="none"
                  stroke="#d98a4e"
                  strokeWidth="2.4"
                  strokeDasharray="39.5 47.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-semibold tabular-nums">84%</span>
            </button>
          </>
        )}
      </div>

      {/* Center Zone: Dynamic Smooth Hero Pill */}
      <button
        type="button"
        onClick={(e) => {
          triggerRipple(e);
          if (timerSeconds !== null) {
            onToggleHome();
          } else {
            onCopyOtp();
          }
        }}
        className="smooth-press relative hidden md:inline-flex items-center gap-2 h-[32px] px-4 rounded-full smooth-card text-[12.5px] font-semibold smooth-text hover:bg-[var(--smooth-card-hover)] whitespace-nowrap shrink-0 cursor-pointer"
        title={timerSeconds !== null ? 'Ouvrir le minuteur' : 'Copier le code 482 913'}
      >
        {timerSeconds !== null ? (
          <>
            <Timer className="w-3.5 h-3.5 text-[var(--smooth-accent)]" />
            <span className="font-mono tabular-nums">{formatDuration(timerSeconds)}</span>
          </>
        ) : isPlaying ? (
          <>
            <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
              <span className="w-[2.5px] h-3 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-1" />
              <span className="w-[2.5px] h-3.5 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-2" />
              <span className="w-[2.5px] h-3 rounded-full bg-[var(--smooth-accent)] animate-smooth-wave-3" />
            </span>
            <span>Northern Lights</span>
          </>
        ) : (
          <>
            <KeyRound className="w-3.5 h-3.5 smooth-dim" />
            <span className="font-mono tracking-wide tabular-nums">482 913</span>
            <Copy className="w-3 h-3 smooth-faint" />
          </>
        )}
      </button>

      {/* Right Zone: Storage, Clipboard, Weather, Status/Quick Settings, Theme, Settings, Clock */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {config.showDiskIsland && (
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleClipboard();
            }}
            className="smooth-press relative hidden xl:inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] smooth-text hover:bg-[var(--smooth-card)] whitespace-nowrap shrink-0 cursor-pointer"
            title="Espace libre · Presse-papiers"
          >
            <HardDrive className="w-3.5 h-3.5 text-[var(--smooth-accent)]" />
            <span className="font-semibold tabular-nums">296 Go</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleClipboard();
          }}
          aria-label="Presse-papiers"
          title="Presse-papiers (Ctrl+K)"
          className={pillBtn(clipboardOpen)}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Presse-papiers</span>
        </button>

        {config.showWeatherIsland && (
          <button
            type="button"
            onClick={(e) => {
              triggerRipple(e);
              onToggleLeftPanel('weather');
            }}
            className={pillBtn(leftOpen && leftMode === 'weather')}
            title="Ouvrir la météo"
          >
            <CloudSun className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold tabular-nums">{tempVal}°</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleLeftPanel('quick');
          }}
          className={pillBtn(leftOpen && leftMode === 'quick')}
          title="Réglages rapides"
        >
          <Wifi className={`w-3.5 h-3.5 ${config.wifiOn ? '' : 'opacity-35'}`} />
          {config.volume === 0 || !config.soundOn ? (
            <VolumeX className="w-3.5 h-3.5 opacity-55 hidden sm:inline" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 hidden sm:inline" />
          )}
          <span className="hidden sm:inline-flex items-center gap-1 tabular-nums">
            <BatteryFull className="w-4 h-4" />
            <span>78%</span>
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleTheme();
          }}
          aria-label={config.theme === 'dark' ? 'Passer en clair' : 'Passer en sombre'}
          title={config.theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
          className="smooth-press relative inline-flex items-center justify-center w-[30px] h-[30px] rounded-full smooth-text hover:bg-[var(--smooth-card)] cursor-pointer shrink-0"
        >
          {config.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleSettings();
          }}
          aria-label="Paramètres"
          title="Paramètres Smooth"
          className={pillBtn(settingsOpen)}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            triggerRipple(e);
            onToggleHome();
          }}
          className="smooth-press relative inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full text-[12px] font-semibold smooth-text hover:bg-[var(--smooth-card)] tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="hidden md:inline font-medium smooth-dim">{capDay}</span>
          <span>{timeStr}</span>
        </button>
      </div>
    </header>
  );
};
