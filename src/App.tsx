import { useCallback, useEffect, useState } from 'react';
import {
  HomeTab,
  IncomingNotification,
  LeftPanelMode,
  SettingsPage,
  SmoothAgendaEvent,
  SmoothAppId,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
  ToastItem,
  WallpaperPresetId,
} from './types/smooth';
import {
  DEFAULT_SMOOTH_CONFIG,
  INITIAL_CLIPS,
  INITIAL_EVENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TODOS,
  SAMPLE_INCOMING_NOTIFICATIONS,
  SMOOTH_APPS,
  SMOOTH_ASSETS,
  SMOOTH_TRACKS,
  WALLPAPER_PACK,
  WALLPAPER_PRESETS,
} from './data/smoothData';
import { MacTopBar } from './components/smooth/MacTopBar';
import { WindowsStartBar } from './components/smooth/WindowsStartBar';
import { RecentAppEntry, RecentAppsDrawer } from './components/smooth/RecentAppsDrawer';
import { WeatherPanel } from './components/smooth/WeatherPanel';
import { QuickSettingsPanel } from './components/smooth/QuickSettingsPanel';
import { HomePanel } from './components/smooth/HomePanel';
import { StartPanel } from './components/smooth/StartPanel';
import { ClipboardModal } from './components/smooth/ClipboardModal';
import { SettingsModal } from './components/smooth/SettingsModal';
import { IncomingNotifications } from './components/smooth/IncomingNotifications';
import { playNotificationChime } from './utils/sound';

const STORAGE_KEY = 'homguy_shell_state_v1';

const INITIAL_RECENT_APPS: RecentAppEntry[] = [
  { id: 'explorer', time: 'à l’instant', active: true },
  { id: 'edge', time: '2 min', active: true },
  { id: 'terminal', time: '5 min' },
  { id: 'notepad', time: '14 min' },
  { id: 'paint', time: '28 min' },
];

interface PersistedState {
  config: SmoothConfig;
  clips: StashClipItem[];
  todos: SmoothTodo[];
  events: SmoothAgendaEvent[];
  notifications: SmoothNotification[];
  recentApps: RecentAppEntry[];
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        config: { ...DEFAULT_SMOOTH_CONFIG, ...(parsed.config || {}) },
        clips: Array.isArray(parsed.clips) && parsed.clips.length > 0 ? parsed.clips : INITIAL_CLIPS,
        todos: Array.isArray(parsed.todos) ? parsed.todos : INITIAL_TODOS,
        events: Array.isArray(parsed.events) ? parsed.events : INITIAL_EVENTS,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
        recentApps:
          Array.isArray(parsed.recentApps) && parsed.recentApps.length > 0
            ? parsed.recentApps
            : INITIAL_RECENT_APPS,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    config: DEFAULT_SMOOTH_CONFIG,
    clips: INITIAL_CLIPS,
    todos: INITIAL_TODOS,
    events: INITIAL_EVENTS,
    notifications: INITIAL_NOTIFICATIONS,
    recentApps: INITIAL_RECENT_APPS,
  };
}

export default function App() {
  const initial = loadState();
  const [config, setConfig] = useState<SmoothConfig>(initial.config);
  const [clips, setClips] = useState<StashClipItem[]>(initial.clips);
  const [todos, setTodos] = useState<SmoothTodo[]>(initial.todos);
  const [events, setEvents] = useState<SmoothAgendaEvent[]>(initial.events);
  const [notifications, setNotifications] = useState<SmoothNotification[]>(initial.notifications);
  const [recentApps, setRecentApps] = useState<RecentAppEntry[]>(initial.recentApps);

  const [homeOpen, setHomeOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [leftMode, setLeftMode] = useState<LeftPanelMode>(
    initial.config.theme === 'dark' ? 'quick' : 'weather'
  );
  const [recentOpen, setRecentOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [homeTab, setHomeTab] = useState<HomeTab>('stash');
  const [clipboardOpen, setClipboardOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialPage, setSettingsInitialPage] = useState<SettingsPage>('look');
  const [now, setNow] = useState(() => new Date());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [incomingQueue, setIncomingQueue] = useState<IncomingNotification[]>([]);
  const [sampleNotifIdx, setSampleNotifIdx] = useState(0);

  // Media player state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(83);

  // Focus Timer state
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const pushIncomingNotification = useCallback(
    (payload: Omit<SmoothNotification, 'id' | 'time' | 'read'>) => {
      const id = `nt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const entry: SmoothNotification = {
        ...payload,
        id,
        time: 'à l’instant',
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 12));
      if (config.notificationsEnabled && !config.quietOn) {
        if (config.notificationSound) {
          playNotificationChime();
        }
        setIncomingQueue((prev) => [
          ...prev.slice(-2),
          { ...entry, durationSec: config.notificationDuration, createdAt: Date.now() },
        ]);
      }
    },
    [
      config.notificationsEnabled,
      config.quietOn,
      config.notificationSound,
      config.notificationDuration,
    ]
  );

  const handleSendTestNotification = useCallback(() => {
    const sample = SAMPLE_INCOMING_NOTIFICATIONS[sampleNotifIdx % SAMPLE_INCOMING_NOTIFICATIONS.length];
    setSampleNotifIdx((i) => i + 1);
    pushIncomingNotification(sample);
  }, [sampleNotifIdx, pushIncomingNotification]);

  // Sync theme, accent, blur & glass opacity onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', config.theme === 'dark');
    root.classList.toggle('smooth-no-blur', !config.blurEnabled);
    root.setAttribute('data-smooth-accent', config.accent);
    root.style.setProperty('--smooth-glass-strength', String(config.glassStrength));
  }, [config.theme, config.accent, config.blurEnabled, config.glassStrength]);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        config,
        clips,
        todos,
        events,
        notifications,
        recentApps,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [config, clips, todos, events, notifications, recentApps]);

  // Live clock
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Audio playback ticker
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const dur = SMOOTH_TRACKS[trackIndex]?.durationSec || 200;
        if (prev + 1 >= dur) {
          setTrackIndex((idx) => (idx + 1) % SMOOTH_TRACKS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, trackIndex]);

  // Focus timer ticker
  useEffect(() => {
    if (!timerRunning || timerSeconds === null) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev === null || prev <= 1) {
          setTimerRunning(false);
          notify('Session terminée !');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSeconds, notify]);

  // Global keyboard shortcuts & tactile radial click-light ripple
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setClipboardOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setStartOpen(false);
        setSettingsOpen(false);
        setClipboardOpen(false);
        setRecentOpen(false);
      }
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const onPointerDown = (e: MouseEvent) => {
      if (reducedMotion) return;
      const target = (e.target as HTMLElement | null)?.closest('button');
      if (!target || target.classList.contains('no-ripple') || target.closest('header')) return;
      const rect = target.getBoundingClientRect();
      if (rect.width < 28 || rect.height < 24) return;

      const size = Math.max(rect.width, rect.height) * 1.8;
      const dot = document.createElement('span');
      dot.className = 'smooth-ripple-dot';
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - rect.left - size / 2}px`;
      dot.style.top = `${e.clientY - rect.top - size / 2}px`;

      const prevPos = getComputedStyle(target).position;
      if (prevPos === 'static') target.style.position = 'relative';
      const prevOverflow = target.style.overflow;
      target.style.overflow = 'hidden';

      target.appendChild(dot);
      window.setTimeout(() => {
        dot.remove();
        if (!target.querySelector('.smooth-ripple-dot')) {
          target.style.overflow = prevOverflow;
        }
      }, 500);
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const updateConfig = useCallback((patch: Partial<SmoothConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const copyText = useCallback(
    (value: string, label?: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).catch(() => {});
      }
      notify(label || `Copié : ${value.slice(0, 32)}`);
    },
    [notify]
  );

  const handleLaunchApp = useCallback(
    (id: SmoothAppId) => {
      setStartOpen(false);
      // Push launched app to top of recent apps list
      setRecentApps((prev) => {
        const rest = prev.filter((item) => item.id !== id).map((item) => ({
          ...item,
          time: item.time === 'à l’instant' ? '1 min' : item.time,
        }));
        return [{ id, time: 'à l’instant', active: true }, ...rest].slice(0, 6);
      });
      if (id === 'settings') {
        setSettingsOpen(true);
        return;
      }
      const app = SMOOTH_APPS.find((a) => a.id === id);
      notify(`Ouverture de ${app?.name || id}`);
    },
    [notify]
  );

  const handleStartTimer = useCallback(
    (minutes: number) => {
      setTimerSeconds(minutes * 60);
      setTimerRunning(true);
      notify(`Minuteur lancé : ${minutes} min`);
    },
    [notify]
  );

  const handleToggleLeftPanel = useCallback(
    (mode: LeftPanelMode) => {
      setStartOpen(false);
      if (leftOpen && leftMode === mode) {
        setLeftOpen(false);
      } else {
        setLeftMode(mode);
        setLeftOpen(true);
      }
    },
    [leftOpen, leftMode]
  );

  const openSettingsPage = useCallback((page: SettingsPage) => {
    setStartOpen(false);
    setSettingsInitialPage(page);
    setSettingsOpen(true);
  }, []);

  const handleSelectWallpaper = useCallback(
    (id: string) => {
      updateConfig({ wallpaperId: id });
      const wp = WALLPAPER_PACK.find((w) => w.id === id);
      if (wp) notify(`Fond appliqué : ${wp.title}`);
    },
    [updateConfig, notify]
  );

  const handleCycleWallpaper = useCallback(() => {
    const idx = WALLPAPER_PACK.findIndex((w) => w.id === config.wallpaperId);
    const next = WALLPAPER_PACK[(idx + 1) % WALLPAPER_PACK.length];
    updateConfig({ wallpaperId: next.id });
    notify(`Fond : ${next.title}`);
  }, [config.wallpaperId, updateConfig, notify]);

  const handleRandomWallpaper = useCallback(() => {
    const candidates = WALLPAPER_PACK.filter((w) => w.id !== config.wallpaperId);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || WALLPAPER_PACK[0];
    updateConfig({ wallpaperId: pick.id });
    notify(`Fond aléatoire : ${pick.title}`);
  }, [config.wallpaperId, updateConfig, notify]);

  const handleApplyWallpaperPreset = useCallback(
    (presetId: WallpaperPresetId) => {
      const preset = WALLPAPER_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      updateConfig({
        wallpaperPreset: preset.id,
        wallpaperBlur: preset.wallpaperBlur,
        wallpaperContrast: preset.wallpaperContrast,
        wallpaperSaturate: preset.wallpaperSaturate,
        wallpaperVignette: preset.wallpaperVignette,
        wallpaperDim: preset.wallpaperDim,
      });
      notify(`Rendu : ${preset.label}`);
    },
    [updateConfig, notify]
  );

  const handleNotificationAction = useCallback(
    (item: SmoothNotification) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      setIncomingQueue((prev) => prev.filter((n) => n.id !== item.id));
      if (item.category === 'system') {
        openSettingsPage('wallpapers');
      } else if (item.category === 'media') {
        setHomeOpen(true);
        setIsPlaying(true);
      } else if (item.category === 'app') {
        setHomeOpen(true);
      } else {
        notify(`${item.actionLabel || 'Action'} · ${item.title}`);
      }
    },
    [openSettingsPage, notify]
  );

  const activeWallpaper =
    WALLPAPER_PACK.find((w) => w.id === config.wallpaperId) || WALLPAPER_PACK[0];
  const isCustomWallpaper = activeWallpaper.id !== 'auto';
  const activeWallpaperThumb = isCustomWallpaper
    ? activeWallpaper.src
    : config.theme === 'dark'
      ? SMOOTH_ASSETS.wallpaperDark
      : SMOOTH_ASSETS.wallpaperLight;

  const wallpaperScale = 1 + Math.max(0, config.wallpaperBlur) * 0.0045;
  const wallpaperFilterStyle = `blur(${config.wallpaperBlur}px) contrast(${config.wallpaperContrast}%) saturate(${config.wallpaperSaturate}%)`;

  const brightnessFilter = Math.max(0.55, Math.min(1.06, 0.52 + (config.brightness / 100) * 0.54));

  return (
    <div
      className="relative min-h-screen w-full flex flex-col overflow-x-hidden transition-[filter] duration-200"
      style={{ filter: `brightness(${brightnessFilter})` }}
    >
      {/* Dynamic HomGuy Wallpapers with Gaussian Blur & Pro Color Grading */}
      <div className="fixed inset-0 -z-20 overflow-hidden bg-[#eceaf8] dark:bg-[#100e1c]">
        <div
          className="absolute inset-0 transition-[filter,transform] duration-300 ease-out transform-gpu"
          style={{
            filter: wallpaperFilterStyle,
            transform: `scale(${wallpaperScale})`,
          }}
        >
          <img
            src={SMOOTH_ASSETS.wallpaperLight}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              !isCustomWallpaper && config.theme !== 'dark' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <img
            src={SMOOTH_ASSETS.wallpaperDark}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              !isCustomWallpaper && config.theme === 'dark' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {isCustomWallpaper && (
            <img
              key={activeWallpaper.id}
              src={activeWallpaper.src}
              alt={activeWallpaper.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
              style={{ objectPosition: activeWallpaper.objectPosition || 'center' }}
            />
          )}
        </div>

        {/* Adaptive contrast dim scrim */}
        {config.wallpaperDim > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              backgroundColor:
                config.theme === 'dark'
                  ? `rgba(8, 8, 16, ${config.wallpaperDim / 100})`
                  : `rgba(255, 255, 255, ${(config.wallpaperDim * 0.55) / 100})`,
            }}
          />
        )}

        {/* Cinematic vignette */}
        {config.wallpaperVignette > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(ellipse at center, transparent 42%, rgba(0, 0, 0, ${config.wallpaperVignette / 100}) 100%)`,
            }}
          />
        )}
      </div>

      {/* Night light warm scrim */}
      {config.nightLightOn && (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: 'rgba(255, 148, 48, 0.16)', mixBlendMode: 'multiply' }}
        />
      )}

      {/* Clean, rounded floating frosted glass top bar (HomGuy) */}
      <MacTopBar
        config={config}
        now={now}
        leftOpen={leftOpen}
        leftMode={leftMode}
        homeOpen={homeOpen}
        recentOpen={recentOpen}
        settingsOpen={settingsOpen}
        isPlaying={isPlaying}
        timerSeconds={timerSeconds}
        onToggleHome={() => {
          setStartOpen(false);
          setHomeOpen((v) => !v);
        }}
        onToggleLeftPanel={handleToggleLeftPanel}
        onToggleRecent={() => {
          setStartOpen(false);
          setRecentOpen((v) => !v);
        }}
        onToggleSettings={() => {
          setStartOpen(false);
          setSettingsOpen((v) => !v);
        }}
        onToggleTheme={() => {
          const next = config.theme === 'dark' ? 'light' : 'dark';
          updateConfig({ theme: next });
          setLeftMode(next === 'dark' ? 'quick' : 'weather');
          setLeftOpen(true);
        }}
        onToggleClipboard={() => {
          setStartOpen(false);
          setClipboardOpen((v) => !v);
        }}
      />

      {/* Spacious Desktop Stage */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-14 pt-8 pb-24 flex flex-col items-center">
        <div className="w-full max-w-[1160px] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 lg:gap-8">
          {/* Home Panel */}
          {homeOpen && (
            <HomePanel
              config={config}
              now={now}
              tab={homeTab}
              onTabChange={setHomeTab}
              clips={clips}
              todos={todos}
              notifications={notifications}
              events={events}
              trackIndex={trackIndex}
              isPlaying={isPlaying}
              elapsedSec={elapsedSec}
              timerSeconds={timerSeconds}
              timerRunning={timerRunning}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onPrevTrack={() => {
                setTrackIndex((i) => (i - 1 + SMOOTH_TRACKS.length) % SMOOTH_TRACKS.length);
                setElapsedSec(0);
              }}
              onNextTrack={() => {
                setTrackIndex((i) => (i + 1) % SMOOTH_TRACKS.length);
                setElapsedSec(0);
              }}
              onSeek={(sec) => setElapsedSec(sec)}
              onStartTimer={handleStartTimer}
              onToggleTimerRun={() => setTimerRunning((r) => !r)}
              onCopyClip={(item) => copyText(item.value, `Copié : ${item.title}`)}
              onTogglePinClip={(id) =>
                setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
              }
              onDeleteClip={(id) => setClips((prev) => prev.filter((c) => c.id !== id))}
              onToggleTodo={(id) =>
                setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
              }
              onAddTodo={(text) => {
                setTodos((prev) => [...prev, { id: `td-${Date.now()}`, text, done: false }]);
                notify('Tâche ajoutée.');
              }}
              onDeleteTodo={(id) => setTodos((prev) => prev.filter((t) => t.id !== id))}
              onDismissNotification={(id) =>
                setNotifications((prev) => prev.filter((n) => n.id !== id))
              }
              onMarkNotificationRead={(id) =>
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, read: true } : n))
                )
              }
              onMarkAllRead={() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                notify('Toutes les alertes sont marquées lues.');
              }}
              onClearNotifications={() => {
                setNotifications([]);
                notify('Centre de notifications vidé.');
              }}
              onNotificationAction={handleNotificationAction}
              onTestNotification={handleSendTestNotification}
              onAddEvent={(dayOffset, time, title) => {
                setEvents((prev) => [
                  ...prev,
                  { id: `ev-${Date.now()}`, dayOffset, time, title },
                ]);
                notify(`Ajouté : ${time} ${title}`);
              }}
              onDeleteEvent={(id) => setEvents((prev) => prev.filter((e) => e.id !== id))}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenClipboard={() => setClipboardOpen(true)}
            />
          )}

          {/* Weather OR Quick Settings Panel */}
          {leftOpen && (
            <div className="w-full sm:w-auto flex justify-center">
              {leftMode === 'weather' ? (
                <WeatherPanel
                  config={config}
                  onSwitchToQuick={() => setLeftMode('quick')}
                />
              ) : (
                <QuickSettingsPanel
                  config={config}
                  wallpaperTitle={activeWallpaper.title}
                  wallpaperThumb={activeWallpaperThumb}
                  wallpaperObjectPosition={activeWallpaper.objectPosition}
                  onUpdate={updateConfig}
                  onOpenSettings={() => openSettingsPage('look')}
                  onOpenWallpapers={() => openSettingsPage('wallpapers')}
                  onCycleWallpaper={handleCycleWallpaper}
                  onSwitchToWeather={() => setLeftMode('weather')}
                  onNotify={notify}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Right-side collapsible Recent Apps Drawer with 3-dots handle */}
      <RecentAppsDrawer
        open={recentOpen}
        items={recentApps}
        onToggle={() => setRecentOpen((v) => !v)}
        onLaunchApp={handleLaunchApp}
        onClose={() => setRecentOpen(false)}
      />

      {/* Windows Start Menu Popup */}
      {startOpen && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center pb-[80px] px-3 bg-black/15 backdrop-blur-[2px] transition-opacity duration-200"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setStartOpen(false);
          }}
        >
          <StartPanel
            config={config}
            onLaunchApp={handleLaunchApp}
            onOpenSettings={() => {
              setStartOpen(false);
              setSettingsOpen(true);
            }}
            onOpenClipboard={() => {
              setStartOpen(false);
              setClipboardOpen(true);
            }}
            onNotify={notify}
          />
        </div>
      )}

      {/* Bottom Dock: ONLY the Windows Start button */}
      <WindowsStartBar
        startOpen={startOpen}
        onToggleStart={() => {
          setRecentOpen(false);
          setStartOpen((v) => !v);
        }}
      />

      {/* Clipboard Modal (Ctrl+K) */}
      <ClipboardModal
        open={clipboardOpen}
        clips={clips}
        onClose={() => setClipboardOpen(false)}
        onPaste={(item) => {
          copyText(item.value, `Collé : ${item.title}`);
          setClipboardOpen(false);
        }}
        onCopy={(item) => copyText(item.value, `Copié : ${item.title}`)}
        onTogglePin={(id) =>
          setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
        }
        onDelete={(id) => {
          setClips((prev) => prev.filter((c) => c.id !== id));
          notify('Élément supprimé.');
        }}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        initialPage={settingsInitialPage}
        config={config}
        onUpdate={updateConfig}
        onSelectWallpaper={handleSelectWallpaper}
        onCycleWallpaper={handleCycleWallpaper}
        onRandomWallpaper={handleRandomWallpaper}
        onApplyWallpaperPreset={handleApplyWallpaperPreset}
        onTestNotification={handleSendTestNotification}
        onReset={() => {
          setConfig(DEFAULT_SMOOTH_CONFIG);
          setLeftMode('weather');
          setHomeOpen(true);
          setLeftOpen(true);
          notify('Paramètres HomGuy réinitialisés.');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Redesigned Incoming Notifications */}
      <IncomingNotifications
        items={incomingQueue}
        position={config.notificationPosition}
        hidePreview={config.notificationHidePreview}
        onDismiss={(id) =>
          setIncomingQueue((prev) => prev.filter((item) => item.id !== id))
        }
        onAction={handleNotificationAction}
      />

      {/* Lightweight Micro-Action Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[86px] left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="smooth-island rounded-full px-4 py-2 text-[12.5px] font-medium smooth-text animate-smooth-rise shadow-lg"
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
