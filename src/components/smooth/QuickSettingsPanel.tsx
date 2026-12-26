import React from 'react';
import {
  Accessibility,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BellOff,
  Bluetooth,
  Camera,
  Cast,
  ChevronRight,
  Gauge,
  Headphones,
  Image as ImageIcon,
  Lock,
  Moon,
  Pipette,
  Power,
  Settings,
  SkipForward,
  Sun,
  Target,
  Volume2,
  Wifi,
} from 'lucide-react';
import { SmoothConfig } from '../../types/smooth';
import type { BatteryInfo, SystemSnapshot } from '../../utils/systemInfo';

interface QuickSettingsPanelProps {
  config: SmoothConfig;
  wallpaperTitle: string;
  wallpaperThumb: string;
  wallpaperObjectPosition?: string;
  battery?: BatteryInfo | null;
  system?: SystemSnapshot | null;
  onUpdate: (patch: Partial<SmoothConfig>) => void;
  onOpenSettings: () => void;
  onOpenWallpapers: () => void;
  onCycleWallpaper: () => void;
  onSwitchToWeather: () => void;
  onNotify: (text: string) => void;
}

export const QuickSettingsPanel: React.FC<QuickSettingsPanelProps> = ({
  config,
  wallpaperTitle,
  wallpaperThumb,
  wallpaperObjectPosition,
  battery,
  system,
  onUpdate,
  onOpenSettings,
  onOpenWallpapers,
  onCycleWallpaper,
  onSwitchToWeather,
  onNotify,
}) => {
  const wideTileClass = (active: boolean) =>
    `flex items-center justify-between gap-1.5 px-2.5 py-2.5 rounded-[17px] text-left transition-all duration-150 cursor-pointer ${
      active
        ? 'bg-[var(--smooth-accent-soft)] border border-[var(--smooth-accent)]/25'
        : 'smooth-card hover:bg-[var(--smooth-card-hover)]'
    }`;

  const smallTileClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-[14px] text-[11px] font-medium transition-all duration-150 cursor-pointer ${
      active
        ? 'bg-[var(--smooth-accent)] text-[var(--smooth-on-accent)] shadow-sm'
        : 'smooth-card smooth-text hover:bg-[var(--smooth-card-hover)]'
    }`;

  const cyclePower = () => {
    const order: SmoothConfig['powerMode'][] = ['Équilibré', 'Performance', 'Éco'];
    const next = order[(order.indexOf(config.powerMode) + 1) % order.length];
    onUpdate({ powerMode: next });
    onNotify(`Mode d’énergie : ${next}`);
  };

  return (
    <section
      aria-label="Réglages rapides"
      className="smooth-glass rounded-[28px] p-4 w-full sm:w-[328px] shrink-0 animate-smooth-drop flex flex-col gap-3"
    >
      {/* 2x2 Wide Tiles */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onUpdate({ wifiOn: !config.wifiOn })}
          title="État visuel : HomGuyma ne coupe pas le vrai réseau Wi-Fi"
          className={wideTileClass(config.wifiOn)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                config.wifiOn
                  ? 'bg-[var(--smooth-accent)] text-[var(--smooth-on-accent)]'
                  : 'smooth-track smooth-text'
              }`}
            >
              <Wifi className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold smooth-text leading-tight truncate">Wi-Fi</div>
              <div className="text-[10.5px] smooth-dim truncate">
                {config.wifiOn ? system?.network.primary?.name || system?.hostname || 'Réseau local' : 'Désactivé'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 smooth-faint shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ bluetoothOn: !config.bluetoothOn })}
          title="État visuel : HomGuyma ne coupe pas le vrai Bluetooth"
          className={wideTileClass(config.bluetoothOn)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                config.bluetoothOn
                  ? 'bg-[var(--smooth-accent)] text-[var(--smooth-on-accent)]'
                  : 'smooth-track smooth-text'
              }`}
            >
              <Bluetooth className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold smooth-text leading-tight truncate">Bluetooth</div>
              <div className="text-[10.5px] smooth-dim truncate">
                {config.bluetoothOn ? 'Activé' : 'Désactivé'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 smooth-faint shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ soundOn: !config.soundOn })}
          title="Réglage visuel : HomGuyma ne change pas le volume de Windows"
          className={wideTileClass(config.soundOn)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                config.soundOn
                  ? 'bg-[var(--smooth-accent)] text-[var(--smooth-on-accent)]'
                  : 'smooth-track smooth-text'
              }`}
            >
              <Headphones className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold smooth-text leading-tight truncate">Son</div>
              <div className="text-[10.5px] smooth-dim truncate">
                {config.soundOn ? 'Activé' : 'Muet'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 smooth-faint shrink-0" />
        </button>

        <button type="button" onClick={cyclePower} className={wideTileClass(false)} title="Mode d’énergie : réglage visuel de HomGuyma">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-full smooth-track smooth-text flex items-center justify-center shrink-0">
              <Gauge className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold smooth-text leading-tight truncate">Énergie</div>
              <div className="text-[10.5px] smooth-dim truncate">{config.powerMode}</div>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 smooth-faint shrink-0" />
        </button>
      </div>

      {/* Wide rounded pill sliders */}
      <div className="flex flex-col gap-2">
        <div className="relative h-9 rounded-[13px] smooth-track overflow-hidden flex items-center">
          <div
            className="absolute inset-y-0 left-0 rounded-[13px] transition-all duration-75"
            style={{ width: `${config.brightness}%`, backgroundColor: 'var(--smooth-accent)' }}
          />
          <Sun
            className="w-4 h-4 absolute left-3 z-10 pointer-events-none"
            style={{ color: config.brightness > 15 ? 'var(--smooth-on-accent)' : 'var(--smooth-text)' }}
          />
          <input
            type="range"
            min={25}
            max={100}
            value={config.brightness}
            aria-label="Luminosité"
            onChange={(e) => onUpdate({ brightness: Number(e.target.value) })}
            className="smooth-wide-slider"
          />
        </div>

        <div className="relative h-9 rounded-[13px] smooth-track overflow-hidden flex items-center">
          <div
            className="absolute inset-y-0 left-0 rounded-[13px] transition-all duration-75"
            style={{ width: `${config.volume}%`, backgroundColor: 'var(--smooth-accent)' }}
          />
          <Volume2
            className="w-4 h-4 absolute left-3 z-10 pointer-events-none"
            style={{ color: config.volume > 15 ? 'var(--smooth-on-accent)' : 'var(--smooth-text)' }}
          />
          <input
            type="range"
            min={0}
            max={100}
            value={config.volume}
            aria-label="Volume"
            onChange={(e) => onUpdate({ volume: Number(e.target.value), soundOn: Number(e.target.value) > 0 })}
            className="smooth-wide-slider"
          />
        </div>
      </div>

      {/* 4x2 Quick Tiles Grid */}
      <div className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onUpdate({ quietOn: !config.quietOn })}
          className={smallTileClass(config.quietOn)}
        >
          <BellOff className="w-4 h-4" />
          <span className="truncate max-w-full">Silencieux</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ focusOn: !config.focusOn })}
          className={smallTileClass(config.focusOn)}
        >
          <Target className="w-4 h-4" />
          <span>Focus</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ theme: config.theme === 'dark' ? 'light' : 'dark' })}
          className={smallTileClass(config.theme === 'dark')}
        >
          {config.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          <span>{config.theme === 'dark' ? 'Sombre' : 'Clair'}</span>
        </button>

        <button
          type="button"
          onClick={() => onNotify('Capture d’écran : indisponible dans cette version.')}
          title="Capture d’écran : indisponible dans cette version"
          className={smallTileClass(false)}
        >
          <Camera className="w-4 h-4" />
          <span>Capture</span>
        </button>

        <button
          type="button"
          onClick={() => onNotify('Pipette : indisponible dans cette version.')}
          title="Pipette : indisponible dans cette version"
          className={smallTileClass(false)}
        >
          <Pipette className="w-4 h-4" />
          <span>Pipette</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ nightLightOn: !config.nightLightOn })}
          className={smallTileClass(config.nightLightOn)}
        >
          <Sun className="w-4 h-4" />
          <span className="truncate max-w-full">Mode nuit</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ castOn: !config.castOn })}
          title="Réglage visuel"
          className={smallTileClass(config.castOn)}
        >
          <Cast className="w-4 h-4" />
          <span>Diffuser</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ accessibilityOn: !config.accessibilityOn })}
          title="Réglage visuel"
          className={smallTileClass(config.accessibilityOn)}
        >
          <Accessibility className="w-4 h-4" />
          <span className="truncate max-w-full">Accès</span>
        </button>
      </div>

      {/* Quick Wallpaper Pack Switcher */}
      <div className="smooth-card rounded-[16px] p-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenWallpapers}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-[10px] pr-1 hover:opacity-90 transition-opacity cursor-pointer"
          title="Ouvrir la galerie des fonds d’écran"
        >
          <div className="w-11 h-8 rounded-[8px] overflow-hidden shrink-0 border border-[var(--smooth-line)]">
            <img
              src={wallpaperThumb}
              alt={wallpaperTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{ objectPosition: wallpaperObjectPosition || 'center' }}
            />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold smooth-text flex items-center gap-1 leading-tight">
              <ImageIcon className="w-3 h-3 shrink-0" style={{ color: 'var(--smooth-accent)' }} />
              <span>Fond d’écran</span>
            </div>
            <div className="text-[10.5px] smooth-dim truncate">{wallpaperTitle}</div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCycleWallpaper}
          aria-label="Fond d’écran suivant"
          title="Fond suivant"
          className="w-8 h-8 rounded-[10px] smooth-track hover:bg-[var(--smooth-accent)] hover:text-[var(--smooth-on-accent)] flex items-center justify-center shrink-0 transition-colors cursor-pointer smooth-text"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Footer: Battery (real when exposed) + Action Icons */}
      <div className="flex items-center justify-between pt-1 px-1">
        <button
          type="button"
          onClick={onSwitchToWeather}
          className="inline-flex items-center gap-2 text-[12px] smooth-dim hover:smooth-text transition-colors cursor-pointer tabular-nums"
          title="Afficher la météo"
        >
          {battery?.charging ? (
            <BatteryCharging className="w-4 h-4" style={{ color: 'var(--smooth-accent)' }} />
          ) : battery && battery.level <= 20 ? (
            <BatteryLow className="w-4 h-4 text-red-400" />
          ) : (
            <BatteryFull className="w-4 h-4" />
          )}
          <span>
            {battery
              ? `${battery.level}%${battery.charging ? ' · en charge' : ''}`
              : 'Batterie non exposée'}
          </span>
        </button>

        <div className="flex items-center gap-1 smooth-dim">
          <button
            type="button"
            aria-label="Verrouiller"
            onClick={() => onNotify('Verrouillage de session : indisponible dans cette version.')}
            title="Verrouillage de session : indisponible dans cette version"
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Paramètres"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Arrêter"
            onClick={() => onNotify('Options d’alimentation : indisponibles. Utilisez le menu Windows.')}
            title="Options d’alimentation : indisponibles dans cette version"
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
