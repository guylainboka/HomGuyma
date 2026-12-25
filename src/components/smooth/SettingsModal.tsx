import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Home,
  Image as ImageIcon,
  Info,
  LayoutPanelTop,
  Palette,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  NotificationPosition,
  SettingsPage,
  SmoothAccent,
  SmoothConfig,
  WallpaperCategory,
  WallpaperPresetId,
} from '../../types/smooth';
import {
  SMOOTH_ASSETS,
  WALLPAPER_CATEGORIES,
  WALLPAPER_PACK,
  WALLPAPER_PRESETS,
} from '../../data/smoothData';
import { SmoothLogoMark } from './AppIcons';

interface SettingsModalProps {
  open: boolean;
  initialPage?: SettingsPage;
  config: SmoothConfig;
  onUpdate: (patch: Partial<SmoothConfig>) => void;
  onSelectWallpaper: (id: string) => void;
  onCycleWallpaper: () => void;
  onRandomWallpaper: () => void;
  onApplyWallpaperPreset: (presetId: WallpaperPresetId) => void;
  onTestNotification: () => void;
  onReset: () => void;
  onClose: () => void;
}

const NAV_ITEMS: Array<{
  id: SettingsPage;
  label: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}> = [
  { id: 'general', label: 'Général', icon: Settings },
  { id: 'look', label: 'Apparence', icon: Palette },
  { id: 'wallpapers', label: 'Fonds d’écran', icon: ImageIcon },
  { id: 'bar', label: 'Barre d’îlots', icon: LayoutPanelTop },
  { id: 'home', label: 'Panneau d’accueil', icon: Home },
  { id: 'search', label: 'Démarrer & recherche', icon: Search },
  { id: 'alerts', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Confidentialité', icon: Shield },
  { id: 'about', label: 'À propos', icon: Info },
];

const ACCENTS: Array<{ id: SmoothAccent; label: string; color: string }> = [
  { id: 'violet', label: 'Violet Smooth', color: '#7b68ee' },
  { id: 'blue', label: 'Bleu azur', color: '#2563eb' },
  { id: 'rose', label: 'Rose aurore', color: '#d9467e' },
  { id: 'emerald', label: 'Vert sauge', color: '#16a34a' },
  { id: 'amber', label: 'Ambre doux', color: '#d97706' },
];

const SwitchRow: React.FC<{
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ title, desc, checked, onChange }) => (
  <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
    <div className="min-w-0">
      <div className="text-[13.5px] font-semibold smooth-text">{title}</div>
      <div className="text-[12px] smooth-dim">{desc}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
        checked ? '' : 'smooth-track'
      }`}
      style={checked ? { backgroundColor: 'var(--smooth-accent)' } : undefined}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialPage = 'look',
  config,
  onUpdate,
  onSelectWallpaper,
  onCycleWallpaper,
  onRandomWallpaper,
  onApplyWallpaperPreset,
  onTestNotification,
  onReset,
  onClose,
}) => {
  const [page, setPage] = useState<SettingsPage>(initialPage);
  const [wpCategory, setWpCategory] = useState<WallpaperCategory>('all');

  useEffect(() => {
    if (open) {
      setPage(initialPage);
    }
  }, [open, initialPage]);

  if (!open) return null;

  const activeWallpaper =
    WALLPAPER_PACK.find((w) => w.id === config.wallpaperId) || WALLPAPER_PACK[0];
  const filteredWallpapers =
    wpCategory === 'all'
      ? WALLPAPER_PACK
      : WALLPAPER_PACK.filter((w) => w.category === wpCategory);
  const activePreviewSrc =
    activeWallpaper.id === 'auto'
      ? config.theme === 'dark'
        ? SMOOTH_ASSETS.wallpaperDark
        : SMOOTH_ASSETS.wallpaperLight
      : activeWallpaper.src;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paramètres HomGuy"
        className="smooth-glass w-full max-w-[880px] h-[610px] max-h-[90vh] rounded-[28px] overflow-hidden flex flex-col sm:flex-row animate-smooth-modal"
      >
        {/* Left Navigation Sidebar */}
        <aside className="w-full sm:w-[220px] shrink-0 p-3.5 border-b sm:border-b-0 sm:border-r smooth-divider flex flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar">
          <div className="flex items-center gap-2.5 px-2.5 py-2.5 mb-1">
            <SmoothLogoMark className="w-5 h-5 shrink-0" />
            <span className="font-headline font-semibold text-[16px] smooth-text">HomGuy</span>
          </div>

          <div className="flex sm:flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPage(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[12px] text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--smooth-card)] font-semibold smooth-text shadow-sm'
                      : 'smooth-dim hover:smooth-text hover:bg-[var(--smooth-well)]'
                  }`}
                >
                  <Icon
                    className="w-4 h-4 shrink-0"
                    style={active ? { color: 'var(--smooth-accent)' } : undefined}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="px-6 py-4 flex items-center justify-between border-b smooth-divider">
            <h2 className="font-headline font-semibold text-[20px] smooth-text">
              {NAV_ITEMS.find((i) => i.id === page)?.label}
            </h2>
            <button
              type="button"
              aria-label="Fermer les paramètres"
              onClick={onClose}
              className="w-8 h-8 rounded-full smooth-card flex items-center justify-center smooth-dim hover:smooth-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto no-scrollbar p-6 flex flex-col gap-3">
            {page === 'general' && (
              <>
                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Prénom affiché</div>
                    <div className="text-[12px] smooth-dim">Utilisé dans le message d’accueil</div>
                  </div>
                  <input
                    type="text"
                    value={config.userName}
                    onChange={(e) => onUpdate({ userName: e.target.value })}
                    className="w-36 px-3 py-1.5 rounded-[10px] smooth-well border border-[var(--smooth-line)] text-[13px] smooth-text focus:outline-none focus:ring-1 focus:ring-[var(--smooth-accent)]"
                  />
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Ville météo</div>
                    <div className="text-[12px] smooth-dim">Affichée dans l’îlot et le panneau météo</div>
                  </div>
                  <input
                    type="text"
                    value={config.city}
                    onChange={(e) => onUpdate({ city: e.target.value })}
                    className="w-36 px-3 py-1.5 rounded-[10px] smooth-well border border-[var(--smooth-line)] text-[13px] smooth-text focus:outline-none focus:ring-1 focus:ring-[var(--smooth-accent)]"
                  />
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Unité de température</div>
                    <div className="text-[12px] smooth-dim">Celsius ou Fahrenheit</div>
                  </div>
                  <div className="smooth-well rounded-[10px] p-0.5 flex gap-0.5">
                    {(['C', 'F'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => onUpdate({ tempUnit: unit })}
                        className={`px-3 py-1 rounded-[8px] text-xs font-semibold cursor-pointer ${
                          config.tempUnit === unit ? 'smooth-raised smooth-text' : 'smooth-dim'
                        }`}
                      >
                        °{unit}
                      </button>
                    ))}
                  </div>
                </div>

                <SwitchRow
                  title="Format 24 heures"
                  desc="Afficher l’horloge en 24h (ex. 16:29)"
                  checked={config.format24h}
                  onChange={(v) => onUpdate({ format24h: v })}
                />
              </>
            )}

            {page === 'look' && (
              <>
                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Thème</div>
                    <div className="text-[12px] smooth-dim">Verre clair ou verre sombre adaptatif</div>
                  </div>
                  <div className="smooth-well rounded-[10px] p-0.5 flex gap-0.5">
                    {([
                      ['light', 'Clair'],
                      ['dark', 'Sombre'],
                    ] as const).map(([t, label]) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onUpdate({ theme: t })}
                        className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                          config.theme === t ? 'smooth-raised smooth-text' : 'smooth-dim'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Couleur d’accent</div>
                    <div className="text-[12px] smooth-dim">Appliquée aux boutons, anneaux et curseurs</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {ACCENTS.map((acc) => {
                      const active = config.accent === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          title={acc.label}
                          aria-label={acc.label}
                          onClick={() => onUpdate({ accent: acc.id })}
                          style={{ backgroundColor: acc.color }}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                            active ? 'ring-2 ring-[var(--smooth-text)] ring-offset-2 ring-offset-transparent scale-110' : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[13.5px] font-semibold smooth-text">Opacité du verre</div>
                      <div className="text-[12px] smooth-dim">Dosage du flou et de la teinte de fond</div>
                    </div>
                    <span className="font-mono text-xs smooth-text tabular-nums">
                      {Math.round(config.glassStrength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={0.94}
                    step={0.02}
                    value={config.glassStrength}
                    onChange={(e) => onUpdate({ glassStrength: Number(e.target.value) })}
                    className="smooth-scrubber w-full"
                    style={{
                      background: `linear-gradient(to right, var(--smooth-accent) ${((config.glassStrength - 0.35) / 0.59) * 100}%, rgba(128,128,140,0.28) ${((config.glassStrength - 0.35) / 0.59) * 100}%)`,
                    }}
                  />
                </div>

                <SwitchRow
                  title="Effet de flou optique"
                  desc="Flouter l’arrière-plan derrière chaque îlot et panneau"
                  checked={config.blurEnabled}
                  onChange={(v) => onUpdate({ blurEnabled: v })}
                />

                <SwitchRow
                  title="Éclairage nocturne"
                  desc="Appliquer une teinte chaude douce à l’écran"
                  checked={config.nightLightOn}
                  onChange={(v) => onUpdate({ nightLightOn: v })}
                />

                <button
                  type="button"
                  onClick={() => setPage('wallpapers')}
                  className="smooth-card rounded-[16px] p-3 flex items-center justify-between gap-3.5 text-left hover:bg-[var(--smooth-card-hover)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-20 h-12 rounded-[10px] overflow-hidden shrink-0 border border-[var(--smooth-line)]">
                      <img
                        src={activePreviewSrc}
                        alt={activeWallpaper.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={{ objectPosition: activeWallpaper.objectPosition || 'center' }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold smooth-text">
                        Pack de fonds d’écran
                      </div>
                      <div className="text-[12px] smooth-dim truncate">
                        Actuel : {activeWallpaper.title} · {WALLPAPER_PACK.length} fonds
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 smooth-faint shrink-0" />
                </button>
              </>
            )}

            {page === 'wallpapers' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold smooth-text truncate">
                      {activeWallpaper.title}
                    </div>
                    <div className="text-[12px] smooth-dim">
                      {WALLPAPER_PACK.length} fonds disponibles · Enregistré automatiquement
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onRandomWallpaper}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full smooth-card hover:bg-[var(--smooth-card-hover)] text-[12px] font-medium smooth-text transition-colors cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Aléatoire
                    </button>
                    <button
                      type="button"
                      onClick={onCycleWallpaper}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--smooth-accent)',
                        color: 'var(--smooth-on-accent)',
                      }}
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      Suivant
                    </button>
                  </div>
                </div>

                {/* Pro Image Treatment & Gaussian Blur Card */}
                <div className="smooth-card rounded-[18px] p-4 flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--smooth-accent)' }}
                      />
                      <div>
                        <div className="text-[13px] font-semibold smooth-text leading-tight">
                          Traitement pro & Flou gaussien
                        </div>
                        <div className="text-[11px] smooth-dim">
                          Affinez la netteté, la profondeur et le rendu derrière le verre
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApplyWallpaperPreset('crisp')}
                      className="text-[11px] font-medium smooth-dim hover:smooth-text px-2.5 py-1 rounded-full smooth-well cursor-pointer"
                    >
                      Réinitialiser
                    </button>
                  </div>

                  {/* Preset Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {WALLPAPER_PRESETS.map((preset) => {
                      const active = config.wallpaperPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onApplyWallpaperPreset(preset.id)}
                          title={preset.desc}
                          className={`px-3 py-1 rounded-full text-[11.5px] font-medium transition-all cursor-pointer ${
                            active
                              ? 'shadow-sm'
                              : 'smooth-well smooth-dim hover:smooth-text'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--smooth-accent)',
                                  color: 'var(--smooth-on-accent)',
                                }
                              : undefined
                          }
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Live sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 pt-0.5">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-medium smooth-text">Flou gaussien</span>
                        <span className="font-mono smooth-dim tabular-nums">
                          {config.wallpaperBlur} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        step={1}
                        value={config.wallpaperBlur}
                        aria-label="Flou gaussien"
                        onChange={(e) =>
                          onUpdate({ wallpaperBlur: Number(e.target.value) })
                        }
                        className="smooth-scrubber w-full"
                        style={{
                          background: `linear-gradient(to right, var(--smooth-accent) ${(config.wallpaperBlur / 24) * 100}%, rgba(128,128,140,0.28) ${(config.wallpaperBlur / 24) * 100}%)`,
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-medium smooth-text">Contraste / Netteté</span>
                        <span className="font-mono smooth-dim tabular-nums">
                          {config.wallpaperContrast}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={85}
                        max={130}
                        step={1}
                        value={config.wallpaperContrast}
                        aria-label="Contraste du fond"
                        onChange={(e) =>
                          onUpdate({ wallpaperContrast: Number(e.target.value) })
                        }
                        className="smooth-scrubber w-full"
                        style={{
                          background: `linear-gradient(to right, var(--smooth-accent) ${((config.wallpaperContrast - 85) / 45) * 100}%, rgba(128,128,140,0.28) ${((config.wallpaperContrast - 85) / 45) * 100}%)`,
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-medium smooth-text">Éclat des couleurs</span>
                        <span className="font-mono smooth-dim tabular-nums">
                          {config.wallpaperSaturate}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={70}
                        max={145}
                        step={1}
                        value={config.wallpaperSaturate}
                        aria-label="Saturation du fond"
                        onChange={(e) =>
                          onUpdate({ wallpaperSaturate: Number(e.target.value) })
                        }
                        className="smooth-scrubber w-full"
                        style={{
                          background: `linear-gradient(to right, var(--smooth-accent) ${((config.wallpaperSaturate - 70) / 75) * 100}%, rgba(128,128,140,0.28) ${((config.wallpaperSaturate - 70) / 75) * 100}%)`,
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-medium smooth-text">Vignette cinéma</span>
                        <span className="font-mono smooth-dim tabular-nums">
                          {config.wallpaperVignette}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={65}
                        step={1}
                        value={config.wallpaperVignette}
                        aria-label="Vignette cinéma"
                        onChange={(e) =>
                          onUpdate({ wallpaperVignette: Number(e.target.value) })
                        }
                        className="smooth-scrubber w-full"
                        style={{
                          background: `linear-gradient(to right, var(--smooth-accent) ${(config.wallpaperVignette / 65) * 100}%, rgba(128,128,140,0.28) ${(config.wallpaperVignette / 65) * 100}%)`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Category Filter Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {WALLPAPER_CATEGORIES.map((cat) => {
                    const active = wpCategory === cat.id;
                    const count =
                      cat.id === 'all'
                        ? WALLPAPER_PACK.length
                        : WALLPAPER_PACK.filter((w) => w.category === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setWpCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                          active
                            ? 'shadow-sm'
                            : 'smooth-card smooth-dim hover:smooth-text hover:bg-[var(--smooth-card-hover)]'
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--smooth-accent)',
                                color: 'var(--smooth-on-accent)',
                              }
                            : undefined
                        }
                      >
                        {cat.label}
                        <span className="ml-1.5 opacity-70 tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Wallpaper Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-2">
                  {filteredWallpapers.map((wp) => {
                    const isSelected = config.wallpaperId === wp.id;
                    const isAuto = wp.id === 'auto';
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onSelectWallpaper(wp.id)}
                        aria-pressed={isSelected}
                        className={`group relative aspect-[16/10] rounded-[14px] overflow-hidden text-left transition-all duration-200 cursor-pointer border ${
                          isSelected
                            ? 'ring-2 ring-[var(--smooth-accent)] ring-offset-2 ring-offset-transparent border-transparent shadow-md'
                            : 'border-[var(--smooth-line)] hover:scale-[1.02] hover:shadow-md'
                        }`}
                      >
                        {isAuto ? (
                          <div className="w-full h-full grid grid-cols-2">
                            <img
                              src={SMOOTH_ASSETS.wallpaperLight}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <img
                              src={SMOOTH_ASSETS.wallpaperDark}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <img
                            src={wp.src}
                            alt={wp.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            style={{ objectPosition: wp.objectPosition || 'center' }}
                          />
                        )}

                        {wp.remastered && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/55 backdrop-blur-md border border-white/20 text-[9.5px] font-semibold text-white tracking-wide">
                            <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                            HD Pro
                          </span>
                        )}

                        <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between gap-2">
                          <span className="text-[11.5px] font-semibold text-white truncate drop-shadow-sm">
                            {wp.title}
                          </span>
                          {isSelected && (
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 shadow-sm"
                              style={{
                                backgroundColor: 'var(--smooth-accent)',
                                color: 'var(--smooth-on-accent)',
                              }}
                            >
                              <Check className="w-3 h-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {page === 'bar' && (
              <>
                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Position de la barre</div>
                    <div className="text-[12px] smooth-dim">En bas (recommandé) ou en haut de l’écran</div>
                  </div>
                  <div className="smooth-well rounded-[10px] p-0.5 flex gap-0.5">
                    {([
                      ['bottom', 'Bas'],
                      ['top', 'Haut'],
                    ] as const).map(([pos, label]) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => onUpdate({ barPosition: pos })}
                        className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                          config.barPosition === pos ? 'smooth-raised smooth-text' : 'smooth-dim'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <SwitchRow
                  title="Îlot Focus / habitudes"
                  desc="Compteur quotidien et points de progression"
                  checked={config.showFocusIsland}
                  onChange={(v) => onUpdate({ showFocusIsland: v })}
                />
                <SwitchRow
                  title="Îlots CPU & RAM"
                  desc="Courbe processeur et jauge mémoire en direct"
                  checked={config.showSystemIslands}
                  onChange={(v) => onUpdate({ showSystemIslands: v })}
                />
                <SwitchRow
                  title="Îlot Météo & statut"
                  desc="Température, Wi-Fi, son, batterie et horloge"
                  checked={config.showWeatherIsland}
                  onChange={(v) => onUpdate({ showWeatherIsland: v })}
                />
                <SwitchRow
                  title="Îlot Espace disque"
                  desc="Afficher la capacité libre (296 Go)"
                  checked={config.showDiskIsland}
                  onChange={(v) => onUpdate({ showDiskIsland: v })}
                />
              </>
            )}

            {page === 'home' && (
              <>
                <SwitchRow
                  title="Lecteur audio"
                  desc="Pochette, lecture et barre de progression dorée"
                  checked={config.showMedia}
                  onChange={(v) => onUpdate({ showMedia: v })}
                />
                <SwitchRow
                  title="Minuteur & Focus"
                  desc="Raccourcis 5 min, 15 min et Focus 25"
                  checked={config.showTimer}
                  onChange={(v) => onUpdate({ showTimer: v })}
                />
                <SwitchRow
                  title="Calendrier & agenda"
                  desc="Semaine interactive, événements et ajout rapide"
                  checked={config.showCalendar}
                  onChange={(v) => onUpdate({ showCalendar: v })}
                />
              </>
            )}

            {page === 'search' && (
              <>
                <SwitchRow
                  title="Afficher les fichiers récents"
                  desc="Lister notepad.exe et win.ini dans Démarrer"
                  checked={config.showRecentFiles}
                  onChange={(v) => onUpdate({ showRecentFiles: v })}
                />
              </>
            )}

            {page === 'alerts' && (
              <div className="flex flex-col gap-3">
                <div className="smooth-card rounded-[18px] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Notifications entrantes personnalisées
                    </div>
                    <div className="text-[12px] smooth-dim">
                      Bannières en verre dépoli avec icône par catégorie et barre de lecture
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onTestNotification}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--smooth-accent)',
                      color: 'var(--smooth-on-accent)',
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    Envoyer un test
                  </button>
                </div>

                <SwitchRow
                  title="Afficher les bannières entrantes"
                  desc="Faire glisser les nouvelles alertes sur le bureau"
                  checked={config.notificationsEnabled}
                  onChange={(v) => onUpdate({ notificationsEnabled: v })}
                />

                <SwitchRow
                  title="Son doux de notification"
                  desc="Carillon discret lors de la réception d’une alerte"
                  checked={config.notificationSound}
                  onChange={(v) => onUpdate({ notificationSound: v })}
                />

                <SwitchRow
                  title="Masquer l’aperçu du texte"
                  desc="Confidentialité : afficher uniquement l’expéditeur et le titre"
                  checked={config.notificationHidePreview}
                  onChange={(v) => onUpdate({ notificationHidePreview: v })}
                />

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Position à l’écran
                    </div>
                    <div className="text-[12px] smooth-dim">
                      Emplacement d’apparition des bannières
                    </div>
                  </div>
                  <div className="smooth-well rounded-[10px] p-0.5 flex gap-0.5">
                    {([
                      ['top-right', 'Haut droite'],
                      ['top-center', 'Haut centre'],
                      ['bottom-right', 'Bas droite'],
                    ] as Array<[NotificationPosition, string]>).map(([pos, label]) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => onUpdate({ notificationPosition: pos })}
                        className={`px-2.5 py-1.5 rounded-[8px] text-[11.5px] font-semibold cursor-pointer ${
                          config.notificationPosition === pos
                            ? 'smooth-raised smooth-text'
                            : 'smooth-dim'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Durée d’affichage
                    </div>
                    <div className="text-[12px] smooth-dim">
                      Se met en pause automatiquement au survol
                    </div>
                  </div>
                  <div className="smooth-well rounded-[10px] p-0.5 flex gap-0.5">
                    {([
                      [3, '3 s'],
                      [5, '5 s'],
                      [8, '8 s'],
                      [0, 'Fixe'],
                    ] as Array<[3 | 5 | 8 | 0, string]>).map(([dur, label]) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => onUpdate({ notificationDuration: dur })}
                        className={`px-3 py-1.5 rounded-[8px] text-[11.5px] font-semibold cursor-pointer tabular-nums ${
                          config.notificationDuration === dur
                            ? 'smooth-raised smooth-text'
                            : 'smooth-dim'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <SwitchRow
                  title="Mode silencieux"
                  desc="Mettre en pause les alertes visuelles et sonores"
                  checked={config.quietOn}
                  onChange={(v) => onUpdate({ quietOn: v })}
                />
                <SwitchRow
                  title="Mode Focus"
                  desc="Limiter les distractions pendant les sessions"
                  checked={config.focusOn}
                  onChange={(v) => onUpdate({ focusOn: v })}
                />
              </div>
            )}

            {page === 'privacy' && (
              <div className="smooth-card rounded-[16px] p-4 space-y-2 text-[13px] smooth-dim leading-relaxed">
                <div className="font-semibold smooth-text">Données locales uniquement</div>
                <p>
                  Toutes vos préférences, tâches, événements et éléments du presse-papiers sont
                  conservés localement dans votre navigateur. Aucune donnée n’est envoyée à un
                  serveur externe.
                </p>
              </div>
            )}

            {page === 'about' && (
              <div className="smooth-card rounded-[18px] p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <SmoothLogoMark className="w-8 h-8" />
                  <div>
                    <div className="font-headline font-semibold text-[18px] smooth-text">HomGuy</div>
                    <div className="text-[12.5px] smooth-dim">Bureau spatial Windows · Édition verre</div>
                  </div>
                </div>
                <p className="text-[13px] smooth-dim leading-relaxed">
                  Un shell Windows 11 moderne : une barre flottante d’îlots en verre teinté par le
                  fond d’écran, une pilule centrale dynamique, météo, réglages rapides, panneau
                  d’accueil, menu Démarrer et presse-papiers (Win+V).
                </p>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-semibold text-danger border border-danger/30 hover:bg-danger/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réinitialiser les paramètres par défaut
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
