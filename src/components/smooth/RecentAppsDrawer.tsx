import React from 'react';
import { MoreVertical, X } from 'lucide-react';
import { SmoothAppId } from '../../types/smooth';
import { SMOOTH_APPS } from '../../data/smoothData';
import { SmoothAppIcon } from './AppIcons';

export interface RecentAppEntry {
  id: SmoothAppId;
  time: string;
  active?: boolean;
}

interface RecentAppsDrawerProps {
  open: boolean;
  items: RecentAppEntry[];
  onToggle: () => void;
  onLaunchApp: (id: SmoothAppId) => void;
  onClose: () => void;
}

export const RecentAppsDrawer: React.FC<RecentAppsDrawerProps> = ({
  open,
  items,
  onToggle,
  onLaunchApp,
  onClose,
}) => {
  return (
    <div className="fixed right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 flex items-center gap-2">
      {/* Collapsible glass drawer when open */}
      {open && (
        <aside
          aria-label="Applications récemment utilisées"
          className="smooth-glass w-[240px] rounded-[24px] p-3.5 animate-smooth-slide-right flex flex-col gap-2.5 shadow-2xl"
        >
          <header className="flex items-center justify-between px-1">
            <h2 className="font-title font-semibold text-[13px] smooth-text">
              Récentes
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les applications récentes"
              className="w-6 h-6 rounded-full hover:bg-[var(--smooth-card)] flex items-center justify-center smooth-dim hover:smooth-text transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </header>

          {items.length === 0 ? (
            <p className="px-2 py-3 text-[12px] smooth-dim leading-relaxed">
              Aucune application lancée pour l’instant. Utilisez le dock ou le menu Démarrer :
              les applications ouvertes apparaissent ici.
            </p>
          ) : (
          <ul className="flex flex-col gap-1">
            {items.map((entry) => {
              const app = SMOOTH_APPS.find((a) => a.id === entry.id);
              if (!app) return null;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => onLaunchApp(entry.id)}
                    className="smooth-press w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-[14px] hover:bg-[var(--smooth-card)] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SmoothAppIcon
                        id={app.id}
                        className="w-8 h-8 shrink-0 transition-transform duration-150 group-hover:scale-105"
                      />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold smooth-text truncate">
                          {app.name}
                        </div>
                        <div className="text-[10.5px] smooth-dim truncate">
                          {entry.time}
                        </div>
                      </div>
                    </div>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: entry.active
                          ? 'var(--smooth-accent)'
                          : 'transparent',
                      }}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          )}
        </aside>
      )}

      {/* Always-accessible 3-dot glass handle tab on the right edge */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? 'Masquer les applications récentes' : 'Afficher les applications récentes'}
        title="Applications récentes"
        className={`smooth-island smooth-press w-9 h-16 rounded-full flex items-center justify-center cursor-pointer ${
          open ? 'smooth-active-ring' : ''
        }`}
      >
        <MoreVertical
          className="w-4 h-4 smooth-text transition-transform duration-200"
          style={open ? { color: 'var(--smooth-accent)' } : undefined}
        />
      </button>
    </div>
  );
};
