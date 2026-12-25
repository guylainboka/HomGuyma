import React from 'react';

interface WindowsStartBarProps {
  startOpen: boolean;
  onToggleStart: () => void;
}

const WindowsLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="winStartGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#60c8ff" />
        <stop offset="100%" stopColor="#1c7be8" />
      </linearGradient>
    </defs>
    <rect x="2.5" y="2.5" width="8.7" height="8.7" rx="1.6" fill="url(#winStartGrad)" />
    <rect x="12.8" y="2.5" width="8.7" height="8.7" rx="1.6" fill="url(#winStartGrad)" opacity="0.92" />
    <rect x="2.5" y="12.8" width="8.7" height="8.7" rx="1.6" fill="url(#winStartGrad)" opacity="0.86" />
    <rect x="12.8" y="12.8" width="8.7" height="8.7" rx="1.6" fill="url(#winStartGrad)" />
  </svg>
);

export const WindowsStartBar: React.FC<WindowsStartBarProps> = ({
  startOpen,
  onToggleStart,
}) => {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
      <button
        type="button"
        onClick={onToggleStart}
        aria-expanded={startOpen}
        aria-label={startOpen ? 'Fermer le menu Démarrer de Windows' : 'Ouvrir le menu Démarrer de Windows'}
        title="Menu Démarrer"
        className={`smooth-island smooth-icon-btn relative h-[52px] px-4 rounded-[18px] inline-flex items-center gap-2.5 cursor-pointer ${
          startOpen ? 'smooth-active-ring animate-smooth-hop' : ''
        }`}
      >
        <WindowsLogo className="w-[24px] h-[24px] shrink-0" />
        <span className="font-title font-semibold text-[13.5px] smooth-text whitespace-nowrap">
          Démarrer
        </span>
        <span
          aria-hidden="true"
          className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 h-[3px] rounded-full transition-all duration-200 ${
            startOpen ? 'w-5 opacity-100' : 'w-1.5 opacity-45'
          }`}
          style={{ backgroundColor: 'var(--smooth-accent)' }}
        />
      </button>
    </div>
  );
};
