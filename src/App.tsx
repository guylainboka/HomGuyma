import { useCallback, useEffect, useState } from 'react';
import {
  HomeTab,
  LeftPanelMode,
  SmoothAgendaEvent,
  SmoothAppId,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
  ToastItem,
} from './types/smooth';
import {
  DEFAULT_SMOOTH_CONFIG,
  INITIAL_CLIPS,
  INITIAL_EVENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TODOS,
  SMOOTH_APPS,
  SMOOTH_ASSETS,
  SMOOTH_TRACKS,
} from './data/smoothData';
import { MacTopBar } from './components/smooth/MacTopBar';
import { WindowsStartBar } from './components/smooth/WindowsStartBar';
import { WeatherPanel } from './components/smooth/WeatherPanel';
import { QuickSettingsPanel } from './components/smooth/QuickSettingsPanel';
import { HomePanel } from './components/smooth/HomePanel';
import { StartPanel } from './components/smooth/StartPanel';
import { ClipboardModal } from './components/smooth/ClipboardModal';
import { SettingsModal } from './components/smooth/SettingsModal';

const STORAGE_KEY = 'smooth_shell_state_v1';

interface PersistedState {
  config: SmoothConfig;
  clips: StashClipItem[];
  todos: SmoothTodo[];
  events: SmoothAgendaEvent[];
  notifications: SmoothNotification[];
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
  };
}

export default function App() {
  const initial = loadState();
  const [config, setConfig] = useState<SmoothConfig>(initial.config);
  const [clips, setClips] = useState<StashClipItem[]>(initial.clips);
  const [todos, setTodos] = useState<SmoothTodo[]>(initial.todos);
  const [events, setEvents] = useState<SmoothAgendaEvent[]>(initial.events);
  const [notifications, setNotifications] = useState<SmoothNotification[]>(initial.notifications);

  // Panel visibility state: Home & Weather/Quick visible smoothly under macOS top bar;
  // Windows Start menu pops cleanly upward from the bottom button on click!
  const [homeOpen, setHomeOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [leftMode, setLeftMode] = useState<LeftPanelMode>(
    initial.config.theme === 'dark' ? 'quick' : 'weather'
  );
  const [startOpen, setStartOpen] = useState(false);
  const [homeTab, setHomeTab] = useState<HomeTab>('stash');
  const [clipboardOpen, setClipboardOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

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
      const payload: PersistedState = { config, clips, todos, events, notifications };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [config, clips, todos, events, notifications]);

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

  // Global keyboard shortcuts & tactile radial click-light ripple on buttons
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setClipboardOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setStartOpen(false);
        setSettingsOpen(false);
        setClipboardOpen(false);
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
      if (id === 'settings') {
        setStartOpen(false);
        setSettingsOpen(true);
        return;
      }
      const app = SMOOTH_APPS.find((a) => a.id === id);
      setStartOpen(false);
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

  const brightnessFilter = Math.max(0.55, Math.min(1.06, 0.52 + (config.brightness / 100) * 0.54));

  return (
    <div
      className="relative min-h-screen w-full flex flex-col overflow-x-hidden transition-[filter] duration-200"
      style={{ filter: `brightness(${brightnessFilter})` }}
    >
      {/* Dynamic Smooth Mesh Wallpapers (crossfade between light & dark) */}
      <div className="fixed inset-0 -z-20 overflow-hidden bg-[#eceaf8] dark:bg-[#100e1c]">
        <img
          src={SMOOTH_ASSETS.wallpaperLight}
          alt=""
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            config.theme === 'dark' ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <img
          src={SMOOTH_ASSETS.wallpaperDark}
          alt=""
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            config.theme === 'dark' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Night light warm scrim */}
      {config.nightLightOn && (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: 'rgba(255, 148, 48, 0.16)', mixBlendMode: 'multiply' }}
        />
      )}

      {/* macOS-style Top Menu Bar holding ALL Smooth islands, status, weather, controls, clipboard & clock */}
      <MacTopBar
        config={config}
        now={now}
        leftOpen={leftOpen}
        leftMode={leftMode}
        homeOpen={homeOpen}
        clipboardOpen={clipboardOpen}
        settingsOpen={settingsOpen}
        isPlaying={isPlaying}
        timerSeconds={timerSeconds}
        todoCount={todos.filter((t) => !t.done).length}
        onToggleHome={() => {
          setStartOpen(false);
          setHomeOpen((v) => !v);
        }}
        onOpenHomeTodo={() => {
          setStartOpen(false);
          setHomeTab('todo');
          setHomeOpen(true);
        }}
        onToggleLeftPanel={handleToggleLeftPanel}
        onToggleClipboard={() => {
          setStartOpen(false);
          setClipboardOpen((v) => !v);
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
        onCopyOtp={() => copyText('482913', 'Code 482 913 copié !')}
      />

      {/* Spacious Desktop Stage for Floating Panels from macOS Top Bar */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 pt-6 pb-24 flex flex-col items-center">
        <div className="w-full max-w-[1280px] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 lg:gap-8">
          {/* Home Panel (drops down from top center) */}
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

          {/* Weather OR Quick Settings Panel (drops down from top right) */}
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
                  onUpdate={updateConfig}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onSwitchToWeather={() => setLeftMode('weather')}
                  onNotify={notify}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Windows Start Menu Popup (rises smoothly above the bottom Windows Start button) */}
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
        onToggleStart={() => setStartOpen((v) => !v)}
      />

      {/* Clipboard Modal (Ctrl+K / Top Bar) */}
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
        config={config}
        onUpdate={updateConfig}
        onReset={() => {
          setConfig(DEFAULT_SMOOTH_CONFIG);
          setLeftMode('weather');
          setHomeOpen(true);
          setLeftOpen(true);
          notify('Paramètres Smooth réinitialisés.');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Floating Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-[58px] left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="smooth-island rounded-full px-4 py-2 text-[12.5px] font-medium smooth-text animate-smooth-drop shadow-lg"
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
