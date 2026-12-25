import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  MessageCircle,
  Music2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  IncomingNotification,
  NotificationCategory,
  NotificationPosition,
  SmoothAccent,
} from '../../types/smooth';

export const NOTIFICATION_ACCENT_HEX: Record<SmoothAccent, string> = {
  violet: '#7b68ee',
  blue: '#2f7cf6',
  rose: '#e14984',
  emerald: '#16a34a',
  amber: '#d97706',
  cyan: '#0891b2',
  teal: '#0d9488',
  orange: '#ea580c',
  fuchsia: '#c026d3',
  slate: '#64748b',
  custom: '#7b68ee', // replaced at runtime when config.accent === 'custom'
};

export function getNotificationIcon(category: NotificationCategory) {
  switch (category) {
    case 'message':
      return MessageCircle;
    case 'media':
      return Music2;
    case 'system':
      return Sparkles;
    case 'alert':
      return AlertTriangle;
    case 'app':
      return Calendar;
    default:
      return Bell;
  }
}

interface IncomingNotificationsProps {
  items: IncomingNotification[];
  position: NotificationPosition;
  hidePreview: boolean;
  onDismiss: (id: string) => void;
  onAction: (item: IncomingNotification) => void;
}

const NotificationCard: React.FC<{
  item: IncomingNotification;
  position: NotificationPosition;
  hidePreview: boolean;
  onDismiss: (id: string) => void;
  onAction: (item: IncomingNotification) => void;
}> = ({ item, position, hidePreview, onDismiss, onAction }) => {
  const [paused, setPaused] = useState(false);
  const Icon = getNotificationIcon(item.category);
  const color = NOTIFICATION_ACCENT_HEX[item.accent || 'violet'];
  const animClass =
    position === 'top-center'
      ? 'animate-smooth-notif-center'
      : 'animate-smooth-notif-right';

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative w-[348px] max-w-[calc(100vw-24px)] rounded-[20px] smooth-island overflow-hidden ${animClass} group`}
    >
      {/* Subtle left accent bar */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full"
        style={{ backgroundColor: color }}
      />

      <div className="pl-4 pr-3.5 py-3 flex items-start gap-3">
        {/* Tinted App Icon Badge */}
        <span
          className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 shadow-sm mt-0.5"
          style={{
            background: `linear-gradient(145deg, ${color}33 0%, ${color}18 100%)`,
            border: `1px solid ${color}40`,
            color,
          }}
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={2.2} />
        </span>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-wide truncate"
                style={{ color }}
              >
                {item.app}
              </span>
              <span className="text-[10px] smooth-faint">·</span>
              <span className="text-[10.5px] smooth-faint shrink-0">{item.time}</span>
            </div>
            <button
              type="button"
              aria-label="Fermer la notification"
              onClick={() => onDismiss(item.id)}
              className="p-1 -mr-1 -mt-1 rounded-full smooth-faint hover:smooth-text hover:bg-[var(--smooth-well)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-[13px] font-semibold smooth-text leading-snug mt-0.5 truncate">
            {item.title}
          </div>

          <p className="text-[12px] smooth-dim leading-snug mt-0.5 line-clamp-2">
            {hidePreview ? 'Aperçu masqué — ouvrez pour lire.' : item.body}
          </p>

          {item.actionLabel && (
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => onAction(item)}
                className="px-3 py-1 rounded-full text-[11px] font-semibold transition-all hover:opacity-90 active:scale-95 cursor-pointer shadow-sm"
                style={{ backgroundColor: color, color: '#ffffff' }}
              >
                {item.actionLabel}
              </button>
              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium smooth-dim hover:smooth-text hover:bg-[var(--smooth-well)] transition-colors cursor-pointer"
              >
                Ignorer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Auto-dismiss countdown bar (pauses on hover) */}
      {item.durationSec > 0 && (
        <div className="h-[2.5px] w-full bg-black/5 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full w-full animate-smooth-notif-progress"
            style={{
              backgroundColor: color,
              animationDuration: `${item.durationSec}s`,
              animationPlayState: paused ? 'paused' : 'running',
            }}
            onAnimationEnd={() => onDismiss(item.id)}
          />
        </div>
      )}
    </div>
  );
};

export const IncomingNotifications: React.FC<IncomingNotificationsProps> = ({
  items,
  position,
  hidePreview,
  onDismiss,
  onAction,
}) => {
  if (items.length === 0) return null;

  const posClass =
    position === 'top-center'
      ? 'top-[72px] left-1/2 -translate-x-1/2 items-center'
      : position === 'bottom-right'
        ? 'bottom-[24px] right-4 sm:right-6 items-end'
        : 'top-[72px] right-4 sm:right-6 items-end';

  return (
    <div
      aria-live="polite"
      className={`fixed z-[65] flex flex-col gap-2.5 pointer-events-none ${posClass}`}
    >
      {items.map((item) => (
        <NotificationCard
          key={item.id}
          item={item}
          position={position}
          hidePreview={hidePreview}
          onDismiss={onDismiss}
          onAction={onAction}
        />
      ))}
    </div>
  );
};
