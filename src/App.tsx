import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HomeTab,
  IncomingNotification,
  LauncherStatus,
  LeftPanelMode,
  LocalDbInfo,
  SettingsPage,
  SmoothAgendaEvent,
  SmoothAppId,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
  ToastItem,
  WallpaperItem,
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
  THEME_PRESETS,
  WALLPAPER_PACK,
  WALLPAPER_PRESETS,
  type ThemePresetId,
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
import { OnboardingModal } from './components/smooth/OnboardingModal';
import { playNotificationChime } from './utils/sound';
import {
  fetchLiveWeatherByCity,
  fetchLiveWeatherByCoords,
  LiveWeatherData,
} from './utils/weather';
import { processCustomWallpaperFile } from './utils/wallpaperUpload';
import { useSystemInfo } from './utils/systemInfo';
import { localDb } from './utils/localDb';

const LEGACY_STORAGE_KEY = 'homguy_shell_state_v1';

export default function App() {
  const [config, setConfig] = useState<SmoothConfig>(DEFAULT_SMOOTH_CONFIG);
  const [clips, setClips] = useState<StashClipItem[]>(INITIAL_CLIPS);
  const [todos, setTodos] = useState<SmoothTodo[]>(INITIAL_TODOS);
  const [events, setEvents] = useState<SmoothAgendaEvent[]>(INITIAL_EVENTS);
  const [notifications, setNotifications] = useState<SmoothNotification[]>(INITIAL_NOTIFICATIONS);
  // Recent applications are real: empty until the user launches something from the dock.
  const [recentApps, setRecentApps] = useState<RecentAppEntry[]>([]);
  const [customWallpapers, setCustomWallpapers] = useState<WallpaperItem[]>([]);
  const [dbInfo, setDbInfo] = useState<LocalDbInfo | null>(null);
  // "Start with Windows": state of the launcher, reported by the local server.
  const [launcher, setLauncher] = useState<LauncherStatus | null>(null);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const { system: hostSystem, battery: hostBattery } = useSystemInfo(2500);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const configSaveTimerRef = useRef<number | null>(null);

  const [homeOpen, setHomeOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [leftMode, setLeftMode] = useState<LeftPanelMode>('weather');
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
      localDb
        .addNotification(entry)
        .then((res) => setDbInfo(res.dbInfo))
        .catch(() => {});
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

    // Custom accent: override the CSS variables inline with the picked color.
    if (config.accent === 'custom' && /^#[0-9a-fA-F]{6}$/.test(config.accentCustomHex)) {
      const hex = config.accentCustomHex;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      root.style.setProperty('--smooth-accent', hex);
      root.style.setProperty('--smooth-accent-soft', `rgba(${r}, ${g}, ${b}, 0.18)`);
      root.style.setProperty('--smooth-accent-ring', `rgba(${r}, ${g}, ${b}, 0.6)`);
    } else {
      root.style.removeProperty('--smooth-accent');
      root.style.removeProperty('--smooth-accent-soft');
      root.style.removeProperty('--smooth-accent-ring');
    }
  }, [config.theme, config.accent, config.accentCustomHex, config.blurEnabled, config.glassStrength]);

  const refreshWeather = useCallback(
    async (cityOverride?: string, silent = false) => {
      const target = (cityOverride ?? config.city).trim();
      if (!target) return;
      setWeatherLoading(true);
      try {
        const data = await fetchLiveWeatherByCity(target);
        setLiveWeather(data);
        localDb.saveWeatherCache(data).catch(() => {});
        if (!silent) notify(`Météo mise à jour : ${data.city} (${data.currentTemp}°C)`);
      } catch (err) {
        if (!silent) {
          notify(err instanceof Error ? err.message : 'Météo indisponible (mode hors ligne).');
        }
      } finally {
        setWeatherLoading(false);
      }
    },
    [config.city, notify]
  );

  // Hydrate full application state from real local SQLite 3 database (with one-time legacy migration)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let state = await localDb.loadState();

        // One-time migration from legacy localStorage if present
        try {
          const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
          if (legacyRaw) {
            const legacyParsed = JSON.parse(legacyRaw) as Record<string, unknown>;
            if (legacyParsed && typeof legacyParsed === 'object' && legacyParsed.config) {
              state = await localDb.importJson(legacyParsed);
            }
            window.localStorage.removeItem(LEGACY_STORAGE_KEY);
          }
        } catch {
          // Ignore legacy read/migration issues
        }

        if (!active) return;
        const nextConfig = { ...DEFAULT_SMOOTH_CONFIG, ...state.config };
        setConfig(nextConfig);
        setClips(state.clips);
        setTodos(state.todos);
        setEvents(state.events);
        setNotifications(state.notifications);
        setRecentApps(state.recentApps || []);
        setCustomWallpapers(state.customWallpapers || []);
        setDbInfo(state.dbInfo);
        setLeftMode(nextConfig.theme === 'dark' ? 'quick' : 'weather');
        setOnboardingOpen(!nextConfig.onboardingCompleted);

        if (state.weatherCache) {
          setLiveWeather(state.weatherCache);
        }
      } catch {
        if (active) {
          notify('Base SQLite locale indisponible.');
        }
      } finally {
        if (active) setDbLoaded(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [notify]);

  // Persist config changes to SQLite with light debounce (smooth for sliders)
  useEffect(() => {
    if (!dbLoaded) return;
    if (configSaveTimerRef.current) {
      window.clearTimeout(configSaveTimerRef.current);
    }
    configSaveTimerRef.current = window.setTimeout(() => {
      localDb
        .saveConfig(config)
        .then((res) => setDbInfo(res.dbInfo))
        .catch(() => {});
    }, 180);
    return () => {
      if (configSaveTimerRef.current) {
        window.clearTimeout(configSaveTimerRef.current);
      }
    };
  }, [config, dbLoaded]);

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
      if (id === 'settings') {
        setSettingsOpen(true);
        return;
      }
      // The local server asks the desktop app to open the real Windows application.
      localDb
        .launchApp(id)
        .then((result) => {
          // Only an application that really opened enters the recents list.
          if (result.ok) {
            setRecentApps((prev) => {
              const rest = prev.filter((item) => item.id !== id).map((item) => ({
                ...item,
                time: item.time === 'à l’instant' ? '1 min' : item.time,
              }));
              const next = [{ id, time: 'à l’instant', active: true }, ...rest].slice(0, 6);
              localDb
                .saveRecentApps(next)
                .then((res) => setDbInfo(res.dbInfo))
                .catch(() => {});
              return next;
            });
          }
          notify(result.ok ? `${result.name} ouvert.` : result.error || `Impossible d’ouvrir ${result.name}.`);
        })
        .catch(() => notify('Impossible d’ouvrir l’application.'));
    },
    [notify]
  );

  // "Rechercher sur le web" of the start menu: the desktop app opens the default browser.
  const handleSearchWeb = useCallback(
    (query: string) => {
      const clean = query.trim();
      if (!clean) return;
      setStartOpen(false);
      localDb
        .searchWeb(clean)
        .then((result) => {
          notify(
            result.ok
              ? 'Recherche web ouverte dans votre navigateur.'
              : result.error || 'Recherche web indisponible.'
          );
        })
        .catch(() => notify('Recherche web indisponible.'));
    },
    [notify]
  );

  // The "start with Windows" state also changes from the tray menu or the Task
  // Manager: read it at startup and whenever the window gets the focus back.
  useEffect(() => {
    const refresh = () => {
      localDb
        .getLauncher()
        .then(setLauncher)
        .catch(() => setLauncher(null));
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const handleSetLauncher = useCallback(
    async (openAtLogin: boolean) => {
      try {
        setLauncher(await localDb.setLauncher(openAtLogin));
        notify(openAtLogin ? 'HomGuyma démarrera avec Windows.' : 'HomGuyma ne démarrera plus avec Windows.');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Impossible de modifier le démarrage automatique.');
      }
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

  const handleApplyThemePreset = useCallback(
    (id: ThemePresetId) => {
      const preset = THEME_PRESETS.find((p) => p.id === id);
      if (!preset) return;
      const wpPreset = WALLPAPER_PRESETS.find((p) => p.id === preset.wallpaperPreset);
      updateConfig({
        theme: preset.theme,
        accent: preset.accent,
        wallpaperId: preset.wallpaperId,
        glassStrength: preset.glassStrength,
        wallpaperPreset: preset.wallpaperPreset,
        ...(wpPreset
          ? {
              wallpaperBlur: wpPreset.wallpaperBlur,
              wallpaperContrast: wpPreset.wallpaperContrast,
              wallpaperSaturate: wpPreset.wallpaperSaturate,
              wallpaperVignette: wpPreset.wallpaperVignette,
              wallpaperDim: wpPreset.wallpaperDim,
            }
          : {}),
      });
      notify(`Thème appliqué : ${preset.name}`);
    },
    [updateConfig, notify]
  );

  const allWallpapers = [...customWallpapers, ...WALLPAPER_PACK];

  const handleSelectWallpaper = useCallback(
    (id: string) => {
      updateConfig({ wallpaperId: id });
      const wp = allWallpapers.find((w) => w.id === id);
      if (wp) notify(`Fond appliqué : ${wp.title}`);
    },
    [allWallpapers, updateConfig, notify]
  );

  const handleCycleWallpaper = useCallback(() => {
    const idx = allWallpapers.findIndex((w) => w.id === config.wallpaperId);
    const next = allWallpapers[(idx + 1) % allWallpapers.length];
    updateConfig({ wallpaperId: next.id });
    notify(`Fond : ${next.title}`);
  }, [allWallpapers, config.wallpaperId, updateConfig, notify]);

  const handleRandomWallpaper = useCallback(() => {
    const candidates = allWallpapers.filter((w) => w.id !== config.wallpaperId);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || allWallpapers[0];
    updateConfig({ wallpaperId: pick.id });
    notify(`Fond aléatoire : ${pick.title}`);
  }, [allWallpapers, config.wallpaperId, updateConfig, notify]);

  const handleUploadWallpaper = useCallback(
    async (file: File) => {
      try {
        const { dataUrl, title } = await processCustomWallpaperFile(file);
        const item: WallpaperItem = {
          id: `custom-${Date.now()}`,
          title,
          category: 'custom',
          src: dataUrl,
          isCustom: true,
        };
        const res = await localDb.addCustomWallpaper(item);
        setDbInfo(res.dbInfo);
        setCustomWallpapers((prev) => [item, ...prev].slice(0, 20));
        updateConfig({ wallpaperId: item.id });
        notify(`Fond enregistré dans SQLite : ${title}`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur lors de l’import.');
      }
    },
    [updateConfig, notify]
  );

  const handleDeleteCustomWallpaper = useCallback(
    (id: string) => {
      setCustomWallpapers((prev) => prev.filter((w) => w.id !== id));
      localDb
        .deleteCustomWallpaper(id)
        .then((res) => setDbInfo(res.dbInfo))
        .catch(() => {});
      if (config.wallpaperId === id) {
        updateConfig({ wallpaperId: DEFAULT_SMOOTH_CONFIG.wallpaperId });
      }
      notify('Fond personnel supprimé.');
    },
    [config.wallpaperId, updateConfig, notify]
  );

  const handleLocateWeather = useCallback(() => {
    if (!navigator.geolocation) {
      notify('Géolocalisation non disponible sur ce navigateur.');
      return;
    }
    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await fetchLiveWeatherByCoords(
            pos.coords.latitude,
            pos.coords.longitude,
            'Position actuelle'
          );
          setLiveWeather(data);
          localDb.saveWeatherCache(data).catch(() => {});
          updateConfig({ city: 'Position actuelle' });
          notify(`Météo locale : ${data.currentTemp}°C`);
        } catch {
          notify('Impossible de charger la météo locale.');
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeatherLoading(false);
        notify('Autorisation de position refusée.');
      },
      { timeout: 8000 }
    );
  }, [updateConfig, notify]);

  const handleExportSqlite = useCallback(async () => {
    try {
      await localDb.downloadFile(
        '/api/db/export-sqlite',
        `homguy-${new Date().toISOString().slice(0, 10)}.db`
      );
      notify('Base SQLite (.db) exportée !');
    } catch {
      notify('Impossible d’exporter la base SQLite.');
    }
  }, [notify]);

  const handleExportBackup = useCallback(async () => {
    try {
      await localDb.downloadFile(
        '/api/db/export-json',
        `homguy-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
      );
      notify('Sauvegarde JSON exportée !');
    } catch {
      notify('Impossible d’exporter la sauvegarde.');
    }
  }, [notify]);

  const handleRefreshDbInfo = useCallback(async () => {
    try {
      const info = await localDb.getInfo();
      setDbInfo(info);
      notify('Infos SQLite actualisées.');
    } catch {
      notify('Impossible de lire les infos SQLite.');
    }
  }, [notify]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || !parsed.config) {
          throw new Error('Fichier de sauvegarde invalide.');
        }
        const restored = await localDb.importJson(parsed);
        setConfig({ ...DEFAULT_SMOOTH_CONFIG, ...restored.config });
        setClips(restored.clips);
        setTodos(restored.todos);
        setEvents(restored.events);
        setNotifications(restored.notifications);
        setRecentApps(restored.recentApps || []);
        setCustomWallpapers(restored.customWallpapers || []);
        setDbInfo(restored.dbInfo);
        notify('Base SQLite restaurée !');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Échec de la restauration.');
      }
    },
    [notify]
  );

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
      localDb
        .markNotificationRead(item.id)
        .then((res) => setDbInfo(res.dbInfo))
        .catch(() => {});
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
    allWallpapers.find((w) => w.id === config.wallpaperId) || allWallpapers[0];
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
      // The brightness filter makes every `position: fixed` child anchor to this
      // element instead of the window: it must therefore stay exactly one window
      // high and let <main> scroll, or the bottom "Démarrer" bar sinks below the fold.
      className="relative h-screen w-full flex flex-col overflow-hidden transition-[filter] duration-200"
      style={{ filter: `brightness(${brightnessFilter})` }}
    >
      {/* Dynamic HomGuyma Wallpapers with Gaussian Blur & Pro Color Grading */}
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

      {/* Clean, rounded floating frosted glass top bar (HomGuyma) */}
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
        liveTempC={liveWeather?.currentTemp ?? null}
        system={hostSystem}
        battery={hostBattery}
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

      {/* Spacious Desktop Stage (scrolls on its own when content is taller than the window) */}
      <main className="flex-1 min-h-0 w-full px-4 sm:px-6 lg:px-14 pt-8 pb-21 flex flex-col items-center overflow-y-auto smooth-scroll">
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
              system={hostSystem}
              battery={hostBattery}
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
              onTogglePinClip={(id) => {
                setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));
                localDb
                  .togglePinClip(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onDeleteClip={(id) => {
                setClips((prev) => prev.filter((c) => c.id !== id));
                localDb
                  .deleteClip(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onToggleTodo={(id) => {
                setTodos((prev) => {
                  const target = prev.find((t) => t.id === id);
                  const nextDone = target ? !target.done : true;
                  localDb
                    .toggleTodo(id, nextDone)
                    .then((res) => setDbInfo(res.dbInfo))
                    .catch(() => {});
                  return prev.map((t) => (t.id === id ? { ...t, done: nextDone } : t));
                });
              }}
              onAddTodo={(text) => {
                const entry: SmoothTodo = { id: `td-${Date.now()}`, text, done: false };
                setTodos((prev) => [...prev, entry]);
                localDb
                  .addTodo(entry)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
                notify('Tâche enregistrée dans SQLite.');
              }}
              onDeleteTodo={(id) => {
                setTodos((prev) => prev.filter((t) => t.id !== id));
                localDb
                  .deleteTodo(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onDismissNotification={(id) => {
                setNotifications((prev) => prev.filter((n) => n.id !== id));
                localDb
                  .deleteNotification(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onMarkNotificationRead={(id) => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, read: true } : n))
                );
                localDb
                  .markNotificationRead(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onMarkAllRead={() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                localDb
                  .markAllNotificationsRead()
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
                notify('Toutes les alertes sont marquées lues.');
              }}
              onClearNotifications={() => {
                setNotifications([]);
                localDb
                  .clearNotifications()
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
                notify('Centre de notifications vidé.');
              }}
              onNotificationAction={handleNotificationAction}
              onTestNotification={handleSendTestNotification}
              onAddEvent={(dayOffset, time, title, dateKey) => {
                const entry: SmoothAgendaEvent = {
                  id: `ev-${Date.now()}`,
                  dayOffset,
                  dateKey,
                  time,
                  title,
                };
                setEvents((prev) => [...prev, entry]);
                localDb
                  .addEvent(entry)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
                notify(`Ajouté : ${time} ${title}`);
              }}
              onDeleteEvent={(id) => {
                setEvents((prev) => prev.filter((e) => e.id !== id));
                localDb
                  .deleteEvent(id)
                  .then((res) => setDbInfo(res.dbInfo))
                  .catch(() => {});
              }}
              onOpenSettings={() => openSettingsPage('look')}
            />
          )}

          {/* Weather OR Quick Settings Panel */}
          {leftOpen && (
            <div className="w-full sm:w-auto flex justify-center">
              {leftMode === 'weather' ? (
                <WeatherPanel
                  config={config}
                  liveWeather={liveWeather}
                  weatherLoading={weatherLoading}
                  onRefreshWeather={() => refreshWeather(config.city)}
                  onLocateWeather={handleLocateWeather}
                  onSwitchToQuick={() => setLeftMode('quick')}
                />
              ) : (
                <QuickSettingsPanel
                  config={config}
                  wallpaperTitle={activeWallpaper.title}
                  wallpaperThumb={activeWallpaperThumb}
                  wallpaperObjectPosition={activeWallpaper.objectPosition}
                  battery={hostBattery}
                  system={hostSystem}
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
            recentApps={recentApps}
            onLaunchApp={handleLaunchApp}
            onSearchWeb={handleSearchWeb}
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
        onTogglePin={(id) => {
          setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));
          localDb
            .togglePinClip(id)
            .then((res) => setDbInfo(res.dbInfo))
            .catch(() => {});
        }}
        onDelete={(id) => {
          setClips((prev) => prev.filter((c) => c.id !== id));
          localDb
            .deleteClip(id)
            .then((res) => setDbInfo(res.dbInfo))
            .catch(() => {});
          notify('Élément supprimé.');
        }}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        initialPage={settingsInitialPage}
        config={config}
        allWallpapers={allWallpapers}
        weatherLoading={weatherLoading}
        dbInfo={dbInfo}
        launcher={launcher}
        onSetLauncher={handleSetLauncher}
        onUpdate={updateConfig}
        onSelectWallpaper={handleSelectWallpaper}
        onApplyThemePreset={handleApplyThemePreset}
        onCycleWallpaper={handleCycleWallpaper}
        onRandomWallpaper={handleRandomWallpaper}
        onUploadWallpaper={handleUploadWallpaper}
        onDeleteCustomWallpaper={handleDeleteCustomWallpaper}
        onApplyWallpaperPreset={handleApplyWallpaperPreset}
        onRefreshWeather={(city) => refreshWeather(city)}
        onLocateWeather={handleLocateWeather}
        onTestNotification={handleSendTestNotification}
        onReplayOnboarding={() => {
          setSettingsOpen(false);
          setOnboardingOpen(true);
        }}
        onExportSqlite={handleExportSqlite}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onRefreshDbInfo={handleRefreshDbInfo}
        onReset={async () => {
          try {
            const restored = await localDb.reset();
            setConfig({ ...DEFAULT_SMOOTH_CONFIG, ...restored.config });
            setCustomWallpapers([]);
            setDbInfo(restored.dbInfo);
          } catch {
            setConfig({ ...DEFAULT_SMOOTH_CONFIG, onboardingCompleted: true });
            setCustomWallpapers([]);
          }
          setLeftMode('weather');
          setHomeOpen(true);
          setLeftOpen(true);
          notify('Paramètres HomGuyma réinitialisés.');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {/* First-Launch Onboarding Wizard */}
      <OnboardingModal
        open={onboardingOpen}
        config={config}
        wallpapers={allWallpapers}
        onUpdate={updateConfig}
        onRefreshWeather={(city) => refreshWeather(city)}
        onLocateWeather={handleLocateWeather}
        onComplete={() => {
          setOnboardingOpen(false);
          notify('Bienvenue sur HomGuyma !');
        }}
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
