import React, { useState } from 'react';
import {
  Bell,
  Home,
  Info,
  LayoutPanelTop,
  Palette,
  RotateCcw,
  Search,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { SettingsPage, SmoothAccent, SmoothConfig } from '../../types/smooth';
import { SmoothLogoMark } from './AppIcons';

interface SettingsModalProps {
  open: boolean;
  config: SmoothConfig;
  onUpdate: (patch: Partial<SmoothConfig>) => void;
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
  config,
  onUpdate,
  onReset,
  onClose,
}) => {
  const [page, setPage] = useState<SettingsPage>('look');

  if (!open) return null;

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
        aria-label="Paramètres Smooth"
        className="smooth-glass w-full max-w-[880px] h-[610px] max-h-[90vh] rounded-[28px] overflow-hidden flex flex-col sm:flex-row animate-smooth-modal"
      >
        {/* Left Navigation Sidebar */}
        <aside className="w-full sm:w-[220px] shrink-0 p-3.5 border-b sm:border-b-0 sm:border-r smooth-divider flex flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar">
          <div className="flex items-center gap-2.5 px-2.5 py-2.5 mb-1">
            <SmoothLogoMark className="w-5 h-5 shrink-0" />
            <span className="font-headline font-semibold text-[16px] smooth-text">Smooth</span>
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
              </>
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
              <>
                <SwitchRow
                  title="Mode silencieux"
                  desc="Mettre en pause les alertes visuelles"
                  checked={config.quietOn}
                  onChange={(v) => onUpdate({ quietOn: v })}
                />
                <SwitchRow
                  title="Mode Focus"
                  desc="Limiter les distractions pendant les sessions"
                  checked={config.focusOn}
                  onChange={(v) => onUpdate({ focusOn: v })}
                />
              </>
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
                    <div className="font-headline font-semibold text-[18px] smooth-text">Smooth</div>
                    <div className="text-[12.5px] smooth-dim">Maquette inspirée de fursonek/smooth (v0.4)</div>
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
