import React, { useMemo, useState } from 'react';
import { Lock, Power, Search, Settings } from 'lucide-react';
import { SmoothAppId, SmoothConfig } from '../../types/smooth';
import { RECENT_FILES, SMOOTH_APPS } from '../../data/smoothData';
import { SmoothAppIcon } from './AppIcons';

interface StartPanelProps {
  config: SmoothConfig;
  onLaunchApp: (id: SmoothAppId) => void;
  onOpenSettings: () => void;
  onOpenClipboard: () => void;
  onNotify: (text: string) => void;
}

export const StartPanel: React.FC<StartPanelProps> = ({
  config,
  onLaunchApp,
  onOpenSettings,
  onOpenClipboard,
  onNotify,
}) => {
  const [query, setQuery] = useState('');

  const pinnedApps = useMemo(() => SMOOTH_APPS.filter((a) => a.pinned), []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const appHits = SMOOTH_APPS.filter(
      (a) => a.name.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
    ).map((a) => ({ id: a.id, name: a.name, subtitle: a.subtitle, type: 'app' as const }));

    const fileHits = RECENT_FILES.filter((f) => f.name.toLowerCase().includes(q)).map((f) => ({
      id: f.id,
      name: f.name,
      subtitle: f.path,
      type: 'file' as const,
    }));

    return [...appHits, ...fileHits];
  }, [query]);

  const initial = config.userName.charAt(0).toUpperCase() || 'A';

  return (
    <section
      aria-label="Menu Démarrer et recherche"
      className="smooth-glass rounded-[28px] p-5 w-full sm:w-[540px] max-w-[94vw] shrink-0 animate-smooth-rise flex flex-col gap-4"
    >
      {/* Search well */}
      <div className="smooth-well rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 border border-[var(--smooth-line)]">
        <Search className="w-4 h-4 smooth-dim shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher applis, fichiers et le web"
          aria-label="Rechercher applis, fichiers et le web"
          className="w-full bg-transparent text-[13.5px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none"
        />
      </div>

      {query.trim() ? (
        <div className="flex flex-col gap-1.5 min-h-[296px]">
          <div className="text-[11.5px] font-medium smooth-dim px-1">Résultats</div>
          {searchResults.length === 0 ? (
            <div className="smooth-card rounded-[16px] p-6 text-center text-[12.5px] smooth-dim flex flex-col items-center gap-2">
              <p>Aucun résultat local pour « {query} ».</p>
              <button
                type="button"
                onClick={() => {
                  onNotify(`Recherche web ouverte pour « ${query} ».`);
                  setQuery('');
                }}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--smooth-accent)',
                  color: 'var(--smooth-on-accent)',
                }}
              >
                Rechercher sur le web
              </button>
            </div>
          ) : (
            searchResults.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  if (hit.type === 'app') {
                    onLaunchApp(hit.id as SmoothAppId);
                  } else {
                    onNotify(`Ouverture de ${hit.name}`);
                  }
                  setQuery('');
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-[14px] hover:bg-[var(--smooth-card)] transition-colors text-left cursor-pointer"
              >
                <SmoothAppIcon
                  id={hit.type === 'app' ? (hit.id as SmoothAppId) : 'file'}
                  className="w-8 h-8 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold smooth-text truncate">{hit.name}</div>
                  <div className="text-[11.5px] smooth-dim truncate">{hit.subtitle}</div>
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Pinned */}
          <div className="flex flex-col gap-2.5">
            <div className="text-[12px] font-medium smooth-dim px-1">Épinglés</div>
            <div className="grid grid-cols-5 gap-2">
              {pinnedApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onLaunchApp(app.id)}
                  className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-[14px] hover:bg-[var(--smooth-card)] transition-colors smooth-icon-btn cursor-pointer"
                >
                  <SmoothAppIcon id={app.id} className="w-9 h-9" />
                  <span className="text-[11px] font-medium smooth-text truncate max-w-full">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent */}
          {config.showRecentFiles && (
            <div className="flex flex-col gap-2">
              <div className="text-[12px] font-medium smooth-dim px-1">Récents</div>
              <div className="grid grid-cols-2 gap-2">
                {RECENT_FILES.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onNotify(`Ouverture de ${file.name}`)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-[12px] hover:bg-[var(--smooth-card)] transition-colors text-left cursor-pointer"
                  >
                    <SmoothAppIcon id={file.icon} className="w-6 h-6 shrink-0" />
                    <span className="text-[12px] font-medium smooth-text truncate">{file.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* All apps */}
          <div className="flex flex-col gap-2.5">
            <div className="text-[12px] font-medium smooth-dim px-1">Toutes les applis</div>
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-y-3 gap-x-1.5">
              {SMOOTH_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() =>
                    app.id === 'settings' ? onOpenSettings() : onLaunchApp(app.id)
                  }
                  className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-[14px] hover:bg-[var(--smooth-card)] transition-colors smooth-icon-btn cursor-pointer"
                >
                  <SmoothAppIcon id={app.id} className="w-9 h-9" />
                  <span className="text-[10.5px] font-medium smooth-text text-center leading-tight line-clamp-1">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer user bar */}
      <footer className="flex items-center justify-between pt-3 mt-1 border-t smooth-divider">
        <button
          type="button"
          onClick={onOpenClipboard}
          className="inline-flex items-center gap-2.5 hover:opacity-85 transition-opacity cursor-pointer"
          title="Ouvrir le presse-papiers (Win+V)"
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-semibold"
            style={{
              backgroundColor: 'var(--smooth-accent)',
              color: 'var(--smooth-on-accent)',
            }}
          >
            {initial}
          </span>
          <span className="text-[12.5px] font-medium smooth-text">{config.userName} Nowak</span>
        </button>

        <div className="flex items-center gap-1 smooth-dim">
          <button
            type="button"
            aria-label="Paramètres"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Verrouiller"
            onClick={() => onNotify('Session verrouillée (simulation).')}
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Alimentation"
            onClick={() => onNotify('Options d’alimentation affichées.')}
            className="p-1.5 rounded-lg hover:bg-[var(--smooth-card)] hover:smooth-text transition-colors cursor-pointer"
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </section>
  );
};
