import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Database,
  Download,
  HardDrive,
  Home,
  Image as ImageIcon,
  Info,
  LayoutPanelTop,
  LocateFixed,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  LauncherStatus,
  LocalDbInfo,
  NotificationPosition,
  SettingsPage,
  SmoothAccent,
  SmoothConfig,
  WallpaperCategory,
  WallpaperItem,
  WallpaperPresetId,
} from '../../types/smooth';
import {
  SMOOTH_ASSETS,
  THEME_PRESETS,
  WALLPAPER_CATEGORIES,
  WALLPAPER_PRESETS,
  type ThemePresetId,
} from '../../data/smoothData';
import { SmoothLogoMark } from './AppIcons';

interface SettingsModalProps {
  open: boolean;
  initialPage?: SettingsPage;
  config: SmoothConfig;
  allWallpapers: WallpaperItem[];
  weatherLoading: boolean;
  dbInfo: LocalDbInfo | null;
  /** "Start with Windows" state, reported by the local server (null while unknown). */
  launcher: LauncherStatus | null;
  onSetLauncher: (openAtLogin: boolean) => Promise<void>;
  onUpdate: (patch: Partial<SmoothConfig>) => void;
  onSelectWallpaper: (id: string) => void;
  onApplyThemePreset: (id: ThemePresetId) => void;
  onCycleWallpaper: () => void;
  onRandomWallpaper: () => void;
  onUploadWallpaper: (file: File) => void;
  onDeleteCustomWallpaper: (id: string) => void;
  onApplyWallpaperPreset: (presetId: WallpaperPresetId) => void;
  onRefreshWeather: (city?: string) => void;
  onLocateWeather: () => void;
  onTestNotification: () => void;
  onReplayOnboarding: () => void;
  onExportSqlite: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRefreshDbInfo: () => void;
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
  { id: 'themes', label: 'Thèmes', icon: Sparkles },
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
  { id: 'cyan', label: 'Cyan technique', color: '#0e7490' },
  { id: 'teal', label: 'Turquoise pro', color: '#0d9488' },
  { id: 'rose', label: 'Rose aurore', color: '#d9467e' },
  { id: 'fuchsia', label: 'Magenta studio', color: '#c026d3' },
  { id: 'emerald', label: 'Vert sauge', color: '#16a34a' },
  { id: 'amber', label: 'Ambre doux', color: '#d97706' },
  { id: 'orange', label: 'Orangé vif', color: '#ea580c' },
  { id: 'slate', label: 'Ardoise neutre', color: '#475569' },
];

const SwitchRow: React.FC<{
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}> = ({ title, desc, checked, onChange, disabled = false }) => (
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
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${checked ? '' : 'smooth-track'}`}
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
  allWallpapers,
  weatherLoading,
  dbInfo,
  launcher,
  onSetLauncher,
  onUpdate,
  onSelectWallpaper,
  onApplyThemePreset,
  onCycleWallpaper,
  onRandomWallpaper,
  onUploadWallpaper,
  onDeleteCustomWallpaper,
  onApplyWallpaperPreset,
  onRefreshWeather,
  onLocateWeather,
  onTestNotification,
  onReplayOnboarding,
  onExportSqlite,
  onExportBackup,
  onImportBackup,
  onRefreshDbInfo,
  onReset,
  onClose,
}) => {
  const [page, setPage] = useState<SettingsPage>(initialPage);
  const [wpCategory, setWpCategory] = useState<WallpaperCategory>('all');
  const wpFileRef = useRef<HTMLInputElement>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);

  // The switch shows what Windows will really do: an entry disabled from the Task
  // Manager still exists in the registry but will not launch HomGuyma.
  const launcherOn = launcher?.executableWillLaunchAtLogin ?? launcher?.openAtLogin ?? false;
  let launcherDesc = 'Lecture du réglage Windows…';
  if (launcher && !launcher.supported) {
    launcherDesc = 'Disponible dans l’application Windows HomGuyma';
  } else if (launcher?.openAtLogin && !launcher.executableWillLaunchAtLogin) {
    launcherDesc = 'Entrée désactivée dans le Gestionnaire des tâches de Windows';
  } else if (launcher) {
    launcherDesc =
      launcher.mode === 'portable'
        ? 'HomGuyma s’ouvre à chaque session (la version portable doit rester à la même place)'
        : 'HomGuyma s’ouvre à chaque ouverture de session Windows';
  }

  useEffect(() => {
    if (open) {
      setPage(initialPage);
    }
  }, [open, initialPage]);

  if (!open) return null;

  const activeWallpaper =
    allWallpapers.find((w) => w.id === config.wallpaperId) || allWallpapers[0];
  const filteredWallpapers =
    wpCategory === 'all'
      ? allWallpapers
      : allWallpapers.filter((w) => w.category === wpCategory);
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
        aria-label="Paramètres HomGuyma"
        className="smooth-glass w-full max-w-[880px] h-[610px] max-h-[90vh] rounded-[28px] overflow-hidden flex flex-col sm:flex-row animate-smooth-modal"
      >
        {/* Left Navigation Sidebar */}
        <aside className="w-full sm:w-[220px] shrink-0 p-3.5 border-b sm:border-b-0 sm:border-r smooth-divider flex flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar">
          <div className="flex items-center gap-2.5 px-2.5 py-2.5 mb-1">
            <SmoothLogoMark className="w-5 h-5 shrink-0" />
            <span className="font-headline font-semibold text-[16px] smooth-text">HomGuyma</span>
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
                <SwitchRow
                  title="Démarrer avec Windows"
                  desc={launcherDesc}
                  checked={launcherOn}
                  disabled={!launcher?.supported}
                  onChange={(v) => void onSetLauncher(v)}
                />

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

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">Ville météo en direct</div>
                    <div className="text-[12px] smooth-dim">Données réelles via Open-Meteo</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={config.city}
                      onChange={(e) => onUpdate({ city: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onRefreshWeather(config.city);
                      }}
                      className="w-32 px-3 py-1.5 rounded-[10px] smooth-well border border-[var(--smooth-line)] text-[13px] smooth-text focus:outline-none focus:ring-1 focus:ring-[var(--smooth-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => onRefreshWeather(config.city)}
                      title="Actualiser la météo"
                      aria-label="Actualiser la météo"
                      className="w-8 h-8 rounded-[10px] smooth-well hover:bg-[var(--smooth-card-hover)] flex items-center justify-center smooth-text cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={onLocateWeather}
                      title="Ma position"
                      aria-label="Ma position"
                      className="w-8 h-8 rounded-[10px] smooth-well hover:bg-[var(--smooth-card-hover)] flex items-center justify-center smooth-text cursor-pointer"
                    >
                      <LocateFixed className="w-3.5 h-3.5" />
                    </button>
                  </div>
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

                <div className="smooth-card rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Assistant de bienvenue
                    </div>
                    <div className="text-[12px] smooth-dim">
                      Relancer la configuration rapide de première ouverture
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onReplayOnboarding}
                    className="px-3.5 py-1.5 rounded-full smooth-well hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text cursor-pointer whitespace-nowrap"
                  >
                    Relancer
                  </button>
                </div>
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
                    {/* Custom accent: swatch + native color picker overlay */}
                    <div className="relative w-6 h-6 shrink-0">
                      <button
                        type="button"
                        title="Couleur personnalisée"
                        aria-label="Couleur personnalisée"
                        onClick={() => onUpdate({ accent: 'custom' })}
                        style={{ backgroundColor: config.accentCustomHex }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          config.accent === 'custom'
                            ? 'ring-2 ring-[var(--smooth-text)] ring-offset-2 ring-offset-transparent scale-110'
                            : 'hover:scale-105'
                        }`}
                      />
                      <input
                        type="color"
                        value={config.accentCustomHex}
                        aria-label="Choisir une couleur personnalisée"
                        onChange={(e) =>
                          onUpdate({ accent: 'custom', accentCustomHex: e.target.value })
                        }
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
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
                        Actuel : {activeWallpaper.title} · {allWallpapers.length} fonds
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 smooth-faint shrink-0" />
                </button>
              </>
            )}

            {page === 'themes' && (
              <>
                <div className="smooth-card rounded-[16px] px-4 py-3.5">
                  <div className="text-[13.5px] font-semibold smooth-text">Thèmes professionnels</div>
                  <div className="text-[12px] smooth-dim mt-0.5">
                    Un clic applique l’ambiance complète : thème, couleur d’accent, fond d’écran,
                    opacité du verre et réglages d’image.
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {THEME_PRESETS.map((preset) => {
                    const wp = allWallpapers.find((w) => w.id === preset.wallpaperId);
                    const thumb =
                      !wp || wp.id === 'auto'
                        ? preset.theme === 'dark'
                          ? SMOOTH_ASSETS.wallpaperDark
                          : SMOOTH_ASSETS.wallpaperLight
                        : wp.src;
                    const accentColor =
                      preset.accent === 'custom'
                        ? config.accentCustomHex
                        : ACCENTS.find((a) => a.id === preset.accent)?.color || '#888';
                    const active =
                      config.theme === preset.theme &&
                      config.accent === preset.accent &&
                      config.wallpaperId === preset.wallpaperId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyThemePreset(preset.id)}
                        className={`smooth-card rounded-[16px] p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer hover:bg-[var(--smooth-card-hover)] ${
                          active ? 'ring-1 ring-[var(--smooth-accent)]' : ''
                        }`}
                      >
                        <div className="relative w-16 h-11 rounded-[10px] overflow-hidden shrink-0 border border-[var(--smooth-line)]">
                          <img
                            src={thumb}
                            alt={preset.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            style={{ objectPosition: wp?.objectPosition || 'center' }}
                          />
                          <span
                            className="absolute bottom-1 left-1 w-3.5 h-3.5 rounded-full border border-white/60"
                            style={{ backgroundColor: accentColor }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold smooth-text truncate flex items-center gap-1.5">
                            <span className="truncate">{preset.name}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--smooth-accent)' }} />}
                          </div>
                          <div className="text-[11.5px] smooth-dim leading-snug">{preset.desc}</div>
                          <div className="text-[10.5px] smooth-faint mt-0.5">
                            {preset.theme === 'dark' ? 'Sombre' : 'Clair'} · verre {Math.round(preset.glassStrength * 100)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="smooth-card rounded-[16px] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold smooth-text">Réglage manuel complet</div>
                    <div className="text-[11.5px] smooth-dim">Couleur exacte, filtres du fond, opacité du verre</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage('look')}
                    className="px-3 py-1.5 rounded-full smooth-well hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text cursor-pointer whitespace-nowrap"
                  >
                    Ouvrir l’apparence
                  </button>
                </div>
              </>
            )}

            {page === 'wallpapers' && (
              <div className="flex flex-col gap-4">
                <input
                  ref={wpFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadWallpaper(file);
                    e.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold smooth-text truncate">
                      {activeWallpaper.title}
                    </div>
                    <div className="text-[12px] smooth-dim">
                      {allWallpapers.length} fonds disponibles · Importez vos propres images
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => wpFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full smooth-card hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                      Importer
                    </button>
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
                        ? allWallpapers.length
                        : allWallpapers.filter((w) => w.category === cat.id).length;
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
                {filteredWallpapers.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => wpFileRef.current?.click()}
                    className="smooth-card rounded-[18px] p-8 flex flex-col items-center gap-2 text-center hover:bg-[var(--smooth-card-hover)] transition-colors cursor-pointer"
                  >
                    <Upload className="w-6 h-6" style={{ color: 'var(--smooth-accent)' }} />
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Importer votre premier fond d’écran
                    </div>
                    <div className="text-[12px] smooth-dim">
                      JPG, PNG ou WebP · Optimisé automatiquement
                    </div>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-2">
                    {filteredWallpapers.map((wp) => {
                      const isSelected = config.wallpaperId === wp.id;
                      const isAuto = wp.id === 'auto';
                      return (
                        <div
                          key={wp.id}
                          className={`group relative aspect-[16/10] rounded-[14px] overflow-hidden transition-all duration-200 border ${
                            isSelected
                              ? 'ring-2 ring-[var(--smooth-accent)] ring-offset-2 ring-offset-transparent border-transparent shadow-md'
                              : 'border-[var(--smooth-line)] hover:scale-[1.02] hover:shadow-md'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectWallpaper(wp.id)}
                            aria-pressed={isSelected}
                            className="w-full h-full text-left cursor-pointer block"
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
                            {wp.isCustom && (
                              <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/55 backdrop-blur-md border border-white/20 text-[9.5px] font-semibold text-white">
                                Perso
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

                          {wp.isCustom && (
                            <button
                              type="button"
                              aria-label={`Supprimer ${wp.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteCustomWallpaper(wp.id);
                              }}
                              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 hover:bg-danger text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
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
                  title="Lecteur audio (démo)"
                  desc="Lecteur de démonstration : HomGuyma ne lit pas le son de votre PC"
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
                  title="Afficher les applications récentes"
                  desc="Lister vos dernières applications ouvertes dans Démarrer"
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
              <div className="flex flex-col gap-3">
                {/* Real Local SQLite 3 Database Card */}
                <div className="smooth-card rounded-[18px] p-4 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--smooth-accent) 16%, transparent)',
                          color: 'var(--smooth-accent)',
                        }}
                      >
                        <Database className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold smooth-text flex items-center gap-2">
                          Base de données locale SQLite 3
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <HardDrive className="w-3 h-3" />
                            100 % hors ligne
                          </span>
                        </div>
                        <div className="text-[12px] smooth-dim mt-0.5">
                          {dbInfo
                            ? `Fichier ${dbInfo.relativePath} · Mode ${dbInfo.journalMode} · Schéma v${dbInfo.schemaVersion}`
                            : 'Connexion à la base locale…'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onRefreshDbInfo}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full smooth-well hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Actualiser
                      </button>
                      <button
                        type="button"
                        onClick={onExportSqlite}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer shadow-sm"
                        style={{
                          backgroundColor: 'var(--smooth-accent)',
                          color: 'var(--smooth-on-accent)',
                        }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Exporter .db
                      </button>
                    </div>
                  </div>

                  {dbInfo && (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Taille disque', value: dbInfo.sizeBytes >= 1024 * 1024 ? `${(dbInfo.sizeBytes / (1024 * 1024)).toFixed(2)} Mo` : `${Math.max(1, Math.round(dbInfo.sizeBytes / 1024))} Ko` },
                          { label: 'Tâches', value: String(dbInfo.counts.todos) },
                          { label: 'Événements', value: String(dbInfo.counts.events) },
                          { label: 'Presse-papiers', value: String(dbInfo.counts.clips) },
                          { label: 'Alertes', value: String(dbInfo.counts.notifications) },
                          { label: 'Fonds perso', value: String(dbInfo.counts.customWallpapers) },
                          { label: 'Apps récentes', value: String(dbInfo.counts.recentApps) },
                          {
                            label: 'Dernière écriture',
                            value: new Date(dbInfo.lastSavedAt).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            }),
                          },
                        ].map((stat) => (
                          <div key={stat.label} className="smooth-well rounded-[12px] px-3 py-2">
                            <div className="text-[10.5px] smooth-dim">{stat.label}</div>
                            <div className="text-[13.5px] font-semibold smooth-text tabular-nums">
                              {stat.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <p className="text-[12px] smooth-dim leading-relaxed">
                    Toutes vos données sont stockées sur ce PC dans une vraie base relationnelle
                    SQLite (<code className="font-mono text-[11px]">homguy.db</code>), sans compte ni
                    serveur HomGuyma. Vous pouvez télécharger le fichier{' '}
                    <code className="font-mono text-[11px]">.db</code> et l’ouvrir avec DB Browser
                    for SQLite.
                  </p>
                </div>

                <div className="smooth-card rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold smooth-text">
                      Sauvegarde portable (.json)
                    </div>
                    <div className="text-[12px] smooth-dim">
                      Exporter ou restaurer l’intégralité des tables SQLite depuis un fichier JSON
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={backupFileRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackup(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => backupFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full smooth-well hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Importer
                    </button>
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full smooth-well hover:bg-[var(--smooth-card-hover)] text-[12px] font-semibold smooth-text cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Exporter JSON
                    </button>
                  </div>
                </div>
              </div>
            )}

            {page === 'about' && (
              <div className="smooth-card rounded-[18px] p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <SmoothLogoMark className="w-8 h-8" />
                  <div>
                    <div className="font-headline font-semibold text-[18px] smooth-text">HomGuyma</div>
                    <div className="text-[12.5px] smooth-dim">
                      Launcher Windows · Base locale SQLite 3
                    </div>
                  </div>
                </div>
                <p className="text-[13px] smooth-dim leading-relaxed">
                  HomGuyma s’installe une fois, s’ouvre avec votre session Windows et reste
                  disponible depuis la zone de notification : barre d’îlots en verre dépoli,
                  panneau d’accueil, dock qui lance vos vraies applications, météo en direct et
                  base de données SQLite 3 locale (<code className="font-mono text-[11.5px]">homguy.db</code>).
                  Gratuit, sans inscription.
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
