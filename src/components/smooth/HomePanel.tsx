import React, { useState } from 'react';
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  Cpu,
  FileText,
  HardDrive,
  Inbox,
  KeyRound,
  Link2,
  MemoryStick,
  Monitor,
  Network,
  Pause,
  Pin,
  Play,
  Plus,
  Send,
  Settings,
  SkipBack,
  SkipForward,
  Target,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  HomeTab,
  SmoothAgendaEvent,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
} from '../../types/smooth';
import { SMOOTH_ASSETS, SMOOTH_TRACKS } from '../../data/smoothData';
import { SpatialImage } from '../ui/SpatialImage';
import { formatDuration } from '../../utils/formatters';
import {
  formatBytesGo,
  formatSpeed,
  formatUptime,
  type BatteryInfo,
  type SystemSnapshot,
} from '../../utils/systemInfo';
import {
  getNotificationIcon,
  NOTIFICATION_ACCENT_HEX,
} from './IncomingNotifications';

interface HomePanelProps {
  config: SmoothConfig;
  now: Date;
  tab: HomeTab;
  onTabChange: (tab: HomeTab) => void;
  clips: StashClipItem[];
  todos: SmoothTodo[];
  notifications: SmoothNotification[];
  events: SmoothAgendaEvent[];
  system?: SystemSnapshot | null;
  battery?: BatteryInfo | null;
  trackIndex: number;
  isPlaying: boolean;
  elapsedSec: number;
  timerSeconds: number | null;
  timerRunning: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  onStartTimer: (minutes: number) => void;
  onToggleTimerRun: () => void;
  onCopyClip: (item: StashClipItem) => void;
  onTogglePinClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onToggleTodo: (id: string) => void;
  onAddTodo: (text: string) => void;
  onDeleteTodo: (id: string) => void;
  onDismissNotification: (id: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  onNotificationAction: (item: SmoothNotification) => void;
  onTestNotification: () => void;
  onAddEvent: (dayOffset: number, time: string, title: string, dateKey?: string) => void;
  onDeleteEvent: (id: string) => void;
  onOpenSettings: () => void;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DOW_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export const HomePanel: React.FC<HomePanelProps> = ({
  config,
  now,
  tab,
  onTabChange,
  clips,
  todos,
  notifications,
  events,
  system,
  battery,
  trackIndex,
  isPlaying,
  elapsedSec,
  timerSeconds,
  timerRunning,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onStartTimer,
  onToggleTimerRun,
  onCopyClip,
  onTogglePinClip,
  onDeleteClip,
  onToggleTodo,
  onAddTodo,
  onDeleteTodo,
  onDismissNotification,
  onMarkNotificationRead,
  onMarkAllRead,
  onClearNotifications,
  onNotificationAction,
  onTestNotification,
  onAddEvent,
  onDeleteEvent,
  onOpenSettings,
}) => {
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [quickInput, setQuickInput] = useState('');
  const [todoInput, setTodoInput] = useState('');

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const selectedDate = new Date(today);
  selectedDate.setDate(today.getDate() + selectedDayOffset);
  const selectedDateKey = toDateKey(selectedDate);

  // Build 7 real days centered around the week containing selectedDate
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const offset = selectedDayOffset - 3 + i;
    const dt = new Date(today);
    dt.setDate(today.getDate() + offset);
    const dateKey = toDateKey(dt);
    return {
      offset,
      dateKey,
      dow: DOW_LABELS[dt.getDay()],
      num: dt.getDate(),
      isToday: offset === 0,
    };
  });

  const rawMonthLabel = selectedDate.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  const monthLabel = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1);

  const eventMatchesDay = (ev: SmoothAgendaEvent, dateKey: string, offset: number) =>
    ev.dateKey ? ev.dateKey === dateKey : ev.dayOffset === offset;

  const track = SMOOTH_TRACKS[trackIndex] || SMOOTH_TRACKS[0];
  const pct = track.durationSec > 0 ? Math.min(100, (elapsedSec / track.durationSec) * 100) : 0;

  const hour = now.getHours();
  const greeting =
    hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dayLabel = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const formattedDay = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);

  const openTodoCount = todos.filter((t) => !t.done).length;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const stashPreview = clips.filter((c) => c.kind !== 'picture').slice(0, 4);
  const dayEvents = events.filter((e) => eventMatchesDay(e, selectedDateKey, selectedDayOffset));

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickInput.trim();
    if (!raw) return;
    // Detect optional HH:MM time
    const match = raw.match(/(\d{1,2}[:h]\d{2})/);
    const time = match ? match[1].replace('h', ':') : '13:00';
    const title = match ? raw.replace(match[0], '').trim() : raw;
    onAddEvent(selectedDayOffset, time, title || raw, selectedDateKey);
    setQuickInput('');
  };

  const handleTodoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = todoInput.trim();
    if (!cleaned) return;
    onAddTodo(cleaned);
    setTodoInput('');
  };

  // Idle label is a duration, like the preset buttons next to it; it must fit on one line.
  const timerLabel =
    timerSeconds === null
      ? '1h30'
      : `${formatDuration(timerSeconds)}${timerRunning ? '' : ' · pause'}`;

  return (
    <section
      aria-label="Panneau d'accueil HomGuyma"
      className="smooth-glass smooth-scroll rounded-[28px] p-5 w-full sm:w-[392px] shrink-0 animate-smooth-drop flex flex-col gap-3 [&>*]:shrink-0 lg:max-h-[calc(100vh-10.25rem)] lg:overflow-y-auto"
    >
      {/* Header Greeting & Clock */}
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-headline font-semibold text-[19px] leading-tight smooth-text truncate">
            {config.userName ? `${greeting}, ${config.userName}` : greeting}
          </h1>
          <p className="text-[12.5px] smooth-dim mt-0.5">{formattedDay}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display font-semibold text-[28px] leading-none tracking-tight smooth-text tabular-nums">
            {clockStr}
          </span>
          <button
            type="button"
            aria-label="Paramètres HomGuyma"
            onClick={onOpenSettings}
            className="w-8 h-8 rounded-full flex items-center justify-center smooth-dim hover:smooth-text hover:bg-[var(--smooth-card)] transition-colors cursor-pointer"
          >
            <Settings className="w-[17px] h-[17px]" />
          </button>
        </div>
      </header>

      {/* Media Player Card */}
      {config.showMedia && (
        <div
          className="rounded-[20px] p-3 flex items-center gap-3.5 border border-white/15"
          style={{
            background:
              config.theme === 'dark'
                ? 'linear-gradient(125deg, rgba(114, 96, 68, 0.34) 0%, rgba(44, 38, 38, 0.56) 100%)'
                : 'linear-gradient(125deg, rgba(226, 211, 184, 0.55) 0%, rgba(242, 238, 246, 0.65) 100%)',
          }}
        >
          <div className="w-[74px] h-[74px] rounded-[14px] overflow-hidden shrink-0 shadow-sm">
            <SpatialImage
              src={SMOOTH_ASSETS.albumNorthern}
              alt={track.title}
              fallbackLabel="NL"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-title font-semibold text-[14px] smooth-text truncate">
                  {track.title}
                </div>
                <div className="text-[12px] smooth-dim truncate">{track.artist}</div>
              </div>
              {/* The player is a demonstration: HomGuyma does not read what Windows plays. */}
              <span
                className="shrink-0 px-1.5 py-0.5 rounded-full smooth-track text-[9.5px] font-semibold uppercase tracking-wide smooth-dim"
                title="Lecteur de démonstration : HomGuyma ne lit pas le son de votre PC"
              >
                Démo
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10.5px] smooth-dim tabular-nums">
                {formatDuration(elapsedSec)}
              </span>
              <input
                type="range"
                min={0}
                max={track.durationSec}
                value={elapsedSec}
                aria-label="Progression de lecture"
                onChange={(e) => onSeek(Number(e.target.value))}
                className="smooth-scrubber flex-1"
                style={{
                  background: `linear-gradient(to right, #e5b769 ${pct}%, rgba(128,128,140,0.32) ${pct}%)`,
                }}
              />
              <span className="font-mono text-[10.5px] smooth-dim tabular-nums">
                {formatDuration(track.durationSec)}
              </span>
            </div>

            <div className="flex items-center justify-center gap-4 pt-0.5">
              <button
                type="button"
                aria-label="Piste précédente"
                onClick={onPrevTrack}
                className="smooth-dim hover:smooth-text transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
                onClick={onTogglePlay}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: config.theme === 'dark' ? '#f6f6f8' : '#16161a',
                  color: config.theme === 'dark' ? '#16161a' : '#f6f6f8',
                }}
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Piste suivante"
                onClick={onNextTrack}
                className="smooth-dim hover:smooth-text transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timer & Focus Row */}
      {config.showTimer && (
        <div className="smooth-card rounded-[16px] px-2.5 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={timerSeconds === null ? () => onStartTimer(90) : onToggleTimerRun}
            className="flex items-center gap-1.5 text-[12px] smooth-dim hover:smooth-text min-w-0 flex-1 pl-1 cursor-pointer tabular-nums"
            title={
              timerSeconds === null
                ? 'Démarrer un minuteur de 1 h 30'
                : timerRunning
                  ? 'Mettre le minuteur en pause'
                  : 'Reprendre le minuteur'
            }
          >
            <Timer className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{timerLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onStartTimer(5)}
            className="px-2 py-1.5 rounded-[10px] smooth-track text-[11.5px] font-semibold smooth-text hover:opacity-85 transition-opacity whitespace-nowrap cursor-pointer"
          >
            5 min
          </button>
          <button
            type="button"
            onClick={() => onStartTimer(15)}
            className="px-2 py-1.5 rounded-[10px] smooth-track text-[11.5px] font-semibold smooth-text hover:opacity-85 transition-opacity whitespace-nowrap cursor-pointer"
          >
            15 min
          </button>
          <button
            type="button"
            onClick={() => onStartTimer(25)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[11.5px] font-semibold whitespace-nowrap shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundColor: 'var(--smooth-accent)',
              color: 'var(--smooth-on-accent)',
            }}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Focus 25</span>
          </button>
        </div>
      )}

      {/* Segmented Tabs: Réserve | À faire | Notifications | Système */}
      <div className="smooth-well rounded-[12px] p-1 grid grid-cols-4 gap-1">
        {([
          { id: 'stash' as HomeTab, label: 'Réserve', count: null },
          { id: 'todo' as HomeTab, label: 'À faire', count: openTodoCount },
          { id: 'notifications' as HomeTab, label: 'Alertes', count: unreadNotifCount || notifications.length },
          { id: 'system' as HomeTab, label: 'Système', count: null },
        ]).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`py-1.5 px-2 rounded-[9px] text-[12px] font-medium transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                active ? 'smooth-raised smooth-text' : 'smooth-dim hover:smooth-text'
              }`}
            >
              <span>{item.label}</span>
              {item.count !== null && item.count > 0 && (
                <span className="font-mono text-[10.5px] smooth-faint tabular-nums">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="min-h-[168px] flex flex-col gap-1">
        {tab === 'stash' &&
          (stashPreview.length === 0 ? (
            <div className="py-6 flex flex-col items-center gap-2 text-center" data-testid="stash-empty">
              <span className="w-9 h-9 rounded-full smooth-track flex items-center justify-center smooth-faint">
                <Inbox className="w-4 h-4" />
              </span>
              <span className="text-[12px] smooth-faint leading-snug max-w-[260px]">
                Réserve vide : les textes, liens et codes que vous enregistrez depuis le presse-papiers
                apparaîtront ici.
              </span>
            </div>
          ) : (
            stashPreview.map((item) => (
            <div
              key={item.id}
              className="group flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-[12px] hover:bg-[var(--smooth-card)] transition-colors"
            >
              <button
                type="button"
                onClick={() => onCopyClip(item)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className="w-8 h-8 rounded-[10px] smooth-track flex items-center justify-center shrink-0 smooth-dim">
                  {item.kind === 'code' ? (
                    <KeyRound className="w-4 h-4" />
                  ) : item.kind === 'link' ? (
                    <Link2 className="w-4 h-4" />
                  ) : item.kind === 'file' ? (
                    <FileText className="w-4 h-4" />
                  ) : (
                    <span className="text-[11px] font-semibold">Aa</span>
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium smooth-text truncate">{item.title}</div>
                  {item.kind === 'code' && (
                    <div className="text-[10.5px] smooth-dim truncate">{item.subtitle}</div>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10.5px] smooth-faint tabular-nums">{item.time}</span>
                {item.pinned && (
                  <button
                    type="button"
                    aria-label="Désépingler"
                    onClick={() => onTogglePinClip(item.id)}
                    className="text-[var(--smooth-accent)] cursor-pointer"
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Supprimer"
                  onClick={() => onDeleteClip(item.id)}
                  className="p-0.5 smooth-faint hover:smooth-text transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            ))
          ))}

        {tab === 'todo' && (
          <div className="flex flex-col gap-1.5">
            {todos.length === 0 && (
              <p className="text-[12px] smooth-faint px-1 py-1">Aucune tâche : écrivez la première ci-dessous.</p>
            )}
            {todos.map((todo) => (
              <div
                key={todo.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[11px] smooth-card"
              >
                <button
                  type="button"
                  onClick={() => onToggleTodo(todo.id)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  {todo.done ? (
                    <CircleCheck className="w-4 h-4 text-success shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 smooth-faint shrink-0" />
                  )}
                  <span
                    className={`text-[12.5px] truncate ${
                      todo.done ? 'line-through smooth-faint' : 'smooth-text'
                    }`}
                  >
                    {todo.text}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Supprimer la tâche"
                  onClick={() => onDeleteTodo(todo.id)}
                  className="p-0.5 smooth-faint hover:smooth-text cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <form onSubmit={handleTodoSubmit} className="mt-1">
              <div className="flex items-center gap-2 px-3 py-2 rounded-[11px] smooth-well">
                <Plus className="w-3.5 h-3.5 smooth-faint shrink-0" />
                <input
                  type="text"
                  value={todoInput}
                  onChange={(e) => setTodoInput(e.target.value)}
                  placeholder="Ajouter une tâche..."
                  className="w-full bg-transparent text-[12px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none"
                />
              </div>
            </form>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="flex flex-col gap-2">
            {/* Compact controls bar */}
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-medium smooth-dim tabular-nums">
                {unreadNotifCount > 0
                  ? `${unreadNotifCount} non lue${unreadNotifCount > 1 ? 's' : ''}`
                  : 'Tout est lu'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full smooth-track hover:opacity-90 text-[10.5px] font-semibold smooth-text cursor-pointer transition-opacity"
                  title="Envoyer une notification entrante"
                >
                  <Send className="w-2.5 h-2.5" />
                  <span>Tester</span>
                </button>
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="p-1 rounded-full smooth-dim hover:smooth-text hover:bg-[var(--smooth-card)] cursor-pointer transition-colors"
                    title="Tout marquer comme lu"
                    aria-label="Tout marquer comme lu"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="p-1 rounded-full smooth-dim hover:text-danger hover:bg-[var(--smooth-card)] cursor-pointer transition-colors"
                    title="Effacer toutes les notifications"
                    aria-label="Effacer toutes les notifications"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {notifications.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-2 text-center">
                <span className="w-9 h-9 rounded-full smooth-track flex items-center justify-center smooth-faint">
                  <Bell className="w-4 h-4" />
                </span>
                <span className="text-[12px] smooth-faint">
                  Aucune notification pour le moment.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-[210px] overflow-y-auto no-scrollbar pr-0.5">
                {notifications.map((n) => {
                  const Icon = getNotificationIcon(n.category || 'system');
                  const color = NOTIFICATION_ACCENT_HEX[n.accent || 'violet'];
                  return (
                    <div
                      key={n.id}
                      onClick={() => !n.read && onMarkNotificationRead(n.id)}
                      className={`group relative flex items-start gap-2.5 px-2.5 py-2.5 rounded-[14px] smooth-card transition-all cursor-pointer ${
                        n.read ? 'opacity-78 hover:opacity-100' : 'shadow-sm'
                      }`}
                    >
                      {!n.read && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-full"
                          style={{ backgroundColor: color }}
                        />
                      )}
                      <span
                        className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          background: `linear-gradient(145deg, ${color}30 0%, ${color}14 100%)`,
                          border: `1px solid ${color}38`,
                          color,
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="text-[10px] font-semibold uppercase tracking-wide truncate"
                              style={{ color }}
                            >
                              {n.app}
                            </span>
                            <span className="text-[10px] smooth-faint shrink-0">{n.time}</span>
                          </div>
                          <button
                            type="button"
                            aria-label="Fermer la notification"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismissNotification(n.id);
                            }}
                            className="p-0.5 rounded-full smooth-faint hover:smooth-text cursor-pointer shrink-0 opacity-70 group-hover:opacity-100"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {!n.read && (
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: color }}
                            />
                          )}
                          <span className="text-[12px] font-semibold smooth-text truncate">
                            {n.title}
                          </span>
                        </div>
                        <p className="text-[11px] smooth-dim leading-snug mt-0.5 line-clamp-2">
                          {config.notificationHidePreview
                            ? 'Contenu masqué.'
                            : n.body}
                        </p>
                        {n.actionLabel && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNotificationAction(n);
                            }}
                            className="mt-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                            style={{ backgroundColor: `${color}22`, color }}
                          >
                            {n.actionLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'system' && (
          <div className="grid grid-cols-2 gap-2">
            {/* CPU (real) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5 col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                  <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  <span>Processeur</span>
                </span>
                <span className="text-[15px] font-semibold smooth-text tabular-nums">
                  {system?.cpu.usagePercent !== undefined && system?.cpu.usagePercent !== null
                    ? `${system.cpu.usagePercent}%`
                    : '···'}
                </span>
              </div>
              <svg width="100%" height="34" viewBox="0 0 320 34" preserveAspectRatio="none" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="var(--smooth-accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={
                    system?.cpuHistory && system.cpuHistory.length > 1
                      ? system.cpuHistory
                          .map((val, idx) => {
                            const x = (idx / (system.cpuHistory.length - 1)) * 320;
                            const y = 32 - ((Math.max(0, Math.min(100, val)) - 2) / 96) * 30;
                            return `${x.toFixed(1)},${y.toFixed(1)}`;
                          })
                          .join(' ')
                      : '0,32 320,32'
                  }
                />
              </svg>
              <div className="text-[10.5px] smooth-dim truncate">
                {system
                  ? `${system.cpu.cores} cœurs · ${formatSpeed(system.cpu.speedMhz)} · ${system.cpu.model}`
                  : 'Connexion à la télémétrie locale…'}
              </div>
            </div>

            {/* RAM (real) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                  <MemoryStick className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  <span>Mémoire</span>
                </span>
                <span className="text-[12.5px] font-semibold smooth-text tabular-nums">
                  {system ? `${system.memory.usedPercent}%` : '···'}
                </span>
              </div>
              <div className="h-1.5 rounded-full smooth-track overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${system?.memory.usedPercent ?? 0}%`,
                    backgroundColor: 'var(--smooth-accent)',
                  }}
                />
              </div>
              <div className="text-[10.5px] smooth-dim tabular-nums truncate">
                {system
                  ? `${formatBytesGo(system.memory.totalBytes - system.memory.freeBytes)} utilisées · ${formatBytesGo(system.memory.totalBytes, 0)}`
                  : '—'}
              </div>
            </div>

            {/* Disk (real) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                  <HardDrive className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  <span>Disque</span>
                </span>
                <span className="text-[12.5px] font-semibold smooth-text tabular-nums">
                  {system?.disk ? `${system.disk.usedPercent}%` : '···'}
                </span>
              </div>
              <div className="h-1.5 rounded-full smooth-track overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${system?.disk?.usedPercent ?? 0}%`,
                    backgroundColor: 'var(--smooth-accent)',
                  }}
                />
              </div>
              <div className="text-[10.5px] smooth-dim tabular-nums truncate">
                {system?.disk
                  ? `${formatBytesGo(system.disk.freeBytes, 0)} libres · ${formatBytesGo(system.disk.totalBytes, 0)}`
                  : 'Volume non détecté'}
              </div>
            </div>

            {/* Network (real) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5 col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                  <Network className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  <span>Réseau local</span>
                </span>
                <span className="text-[10.5px] smooth-faint tabular-nums">
                  {system ? `${system.network.interfaces.length} interface(s)` : '—'}
                </span>
              </div>
              <div className="text-[10.5px] smooth-dim tabular-nums truncate">
                {system?.network.primary
                  ? `${system.network.primary.name} · IP ${system.network.primary.ipv4 || '—'}`
                  : 'Aucune interface active'}
              </div>
              <div className="text-[10.5px] smooth-faint truncate">
                {system ? `Poste : ${system.hostname}` : '—'}
              </div>
            </div>

            {/* Battery (real when exposed) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                  {battery?.charging ? (
                    <BatteryCharging className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  ) : battery && battery.level <= 20 ? (
                    <BatteryLow className="w-3.5 h-3.5 text-red-400" />
                  ) : (
                    <BatteryFull className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                  )}
                  <span>Batterie</span>
                </span>
                <span className="text-[12.5px] font-semibold smooth-text tabular-nums">
                  {battery ? `${battery.level}%` : '···'}
                </span>
              </div>
              <div className="h-1.5 rounded-full smooth-track overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${battery?.level ?? 0}%`,
                    backgroundColor: battery && battery.level <= 20 ? '#f87171' : 'var(--smooth-accent)',
                  }}
                />
              </div>
              <div className="text-[10.5px] smooth-dim truncate">
                {battery
                  ? battery.charging
                    ? 'Charge en cours'
                    : 'Sur batterie'
                  : 'Non exposée par ce poste'}
              </div>
            </div>

            {/* OS / session (real) */}
            <div className="smooth-card rounded-[14px] p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold smooth-text">
                <Monitor className="w-3.5 h-3.5" style={{ color: 'var(--smooth-accent)' }} />
                <span>Session</span>
              </div>
              <div className="text-[10.5px] smooth-dim truncate">
                {system ? `${system.platformLabel} ${system.arch}` : '—'}
              </div>
              <div className="text-[10.5px] smooth-faint tabular-nums truncate">
                {system ? system.osRelease : '—'}
              </div>
              <div className="text-[10.5px] smooth-dim truncate">
                {system ? `Allumé depuis ${formatUptime(system.uptimeSec)}` : '—'}
              </div>
              <div className="text-[10.5px] smooth-faint truncate">
                {system?.user ? `Utilisateur : ${system.user.name}` : 'Utilisateur inconnu'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calendar & Agenda Section */}
      {config.showCalendar && (
        <div className="flex flex-col gap-2.5 pt-1 border-t smooth-divider">
          <div className="flex items-center justify-between px-0.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedDayOffset(0)}
              className="text-[13px] font-semibold smooth-text hover:opacity-80 transition-opacity cursor-pointer"
              title="Revenir à aujourd’hui"
            >
              {monthLabel}
              {selectedDayOffset !== 0 && (
                <span className="ml-2 text-[10.5px] font-medium smooth-dim">· Aujourd’hui</span>
              )}
            </button>
            <div className="flex items-center gap-1 smooth-dim">
              <button
                type="button"
                aria-label="Jour précédent"
                onClick={() => setSelectedDayOffset((d) => d - 1)}
                className="p-1 rounded-md hover:bg-[var(--smooth-card)] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jour suivant"
                onClick={() => setSelectedDayOffset((d) => d + 1)}
                className="p-1 rounded-md hover:bg-[var(--smooth-card)] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {weekDays.map((d) => {
              const active = d.offset === selectedDayOffset;
              const eventCount = events.filter((e) =>
                eventMatchesDay(e, d.dateKey, d.offset)
              ).length;
              return (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => setSelectedDayOffset(d.offset)}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className={`text-[10.5px] ${d.isToday ? 'font-semibold smooth-text' : 'smooth-dim'}`}>
                    {d.dow}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-[10px] flex flex-col items-center justify-center text-[12px] font-semibold tabular-nums transition-all ${
                      active
                        ? 'shadow-sm'
                        : d.isToday
                          ? 'smooth-text ring-1 ring-[var(--smooth-accent)]/50'
                          : 'smooth-text hover:bg-[var(--smooth-card)]'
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
                    <span>{d.num}</span>
                    {eventCount > 0 && (
                      <span className="flex gap-[2px] -mt-0.5">
                        {Array.from({ length: Math.min(3, eventCount) }).map((_, idx) => (
                          <span
                            key={idx}
                            className="w-[3px] h-[3px] rounded-full"
                            style={{
                              backgroundColor: active
                                ? 'var(--smooth-on-accent)'
                                : 'var(--smooth-accent)',
                            }}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Agenda events */}
          <div className="flex flex-col gap-1.5">
            {dayEvents.length === 0 ? (
              <div className="smooth-card rounded-[11px] px-3 py-2 text-[12px] smooth-faint">
                Aucun événement prévu ce jour.
              </div>
            ) : (
              dayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="group smooth-card rounded-[11px] px-3 py-2 flex items-center justify-between gap-2 relative overflow-hidden"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-[3px] h-5 rounded-full shrink-0"
                      style={{ backgroundColor: 'var(--smooth-accent)' }}
                    />
                    <span className="font-mono text-[11.5px] smooth-dim tabular-nums shrink-0">
                      {ev.time}
                    </span>
                    <span className="text-[12.5px] font-medium smooth-text truncate">{ev.title}</span>
                    {ev.place && (
                      <span className="text-[11px] smooth-faint truncate hidden sm:inline">
                        {ev.place}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Supprimer ${ev.title}`}
                    onClick={() => onDeleteEvent(ev.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 smooth-faint hover:smooth-text transition-opacity cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Quick-add input */}
          <form onSubmit={handleQuickAdd}>
            <div className="flex items-center gap-2 px-3 py-2 rounded-[11px] smooth-well">
              <Plus className="w-3.5 h-3.5 smooth-faint shrink-0" />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Ajouter aujourd’hui : déjeuner 13:00"
                className="w-full bg-transparent text-[12px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none"
              />
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
