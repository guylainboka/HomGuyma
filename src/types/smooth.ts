export type SmoothTheme = 'light' | 'dark';

export type SmoothAccent =
  | 'violet'
  | 'blue'
  | 'rose'
  | 'emerald'
  | 'amber'
  | 'cyan'
  | 'teal'
  | 'orange'
  | 'fuchsia'
  | 'slate'
  | 'custom';

export type BarPosition = 'bottom' | 'top';

export type LeftPanelMode = 'weather' | 'quick';

export type HomeTab = 'stash' | 'todo' | 'notifications' | 'system';

export type ClipFilter = 'all' | 'pictures' | 'texts' | 'files';

export type ClipKind = 'code' | 'text' | 'link' | 'file' | 'color' | 'picture';

export type SettingsPage =
  | 'general'
  | 'look'
  | 'themes'
  | 'wallpapers'
  | 'bar'
  | 'home'
  | 'search'
  | 'alerts'
  | 'privacy'
  | 'about';

export type WallpaperCategory =
  | 'all'
  | 'custom'
  | 'default'
  | 'movies'
  | 'gaming'
  | 'cars'
  | 'anime'
  | 'tech';

export type WallpaperPresetId = 'natural' | 'crisp' | 'cinema' | 'frosted' | 'depth';

export interface WallpaperItem {
  id: string;
  title: string;
  category: Exclude<WallpaperCategory, 'all'>;
  src: string;
  objectPosition?: string;
  recommendedTheme?: SmoothTheme;
  remastered?: boolean;
  isCustom?: boolean;
}

export type NotificationCategory = 'system' | 'message' | 'media' | 'app' | 'alert';

export type NotificationPosition = 'top-right' | 'top-center' | 'bottom-right';

export type SmoothAppId =
  | 'explorer'
  | 'notepad'
  | 'calculator'
  | 'paint'
  | 'terminal'
  | 'edge'
  | 'notes'
  | 'settings';

export interface SmoothAppItem {
  id: SmoothAppId;
  name: string;
  pinned?: boolean;
  subtitle: string;
  running?: boolean;
}

export interface StashClipItem {
  id: string;
  kind: ClipKind;
  title: string;
  subtitle: string;
  value: string;
  time: string;
  pinned: boolean;
  meta?: string;
  imageUrl?: string;
}

export interface SmoothTodo {
  id: string;
  text: string;
  done: boolean;
}

export interface SmoothAgendaEvent {
  id: string;
  dayOffset: number; // relative offset fallback
  dateKey?: string; // real YYYY-MM-DD date
  time: string;
  title: string;
  place?: string;
}

export interface SmoothNotification {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  category: NotificationCategory;
  accent?: SmoothAccent;
  actionLabel?: string;
}

export interface IncomingNotification extends SmoothNotification {
  durationSec: number; // 0 = persistent
  createdAt: number;
}

export interface SmoothConfig {
  userName: string;
  onboardingCompleted: boolean;
  theme: SmoothTheme;
  accent: SmoothAccent;
  accentCustomHex: string; // used when accent === 'custom'
  wallpaperId: string;
  wallpaperBlur: number; // 0 - 24 px Gaussian blur
  wallpaperContrast: number; // 85 - 130 %
  wallpaperSaturate: number; // 70 - 145 %
  wallpaperVignette: number; // 0 - 65 %
  wallpaperDim: number; // 0 - 45 %
  wallpaperPreset: WallpaperPresetId;
  notificationsEnabled: boolean;
  notificationSound: boolean;
  notificationPosition: NotificationPosition;
  notificationDuration: 3 | 5 | 8 | 0;
  notificationHidePreview: boolean;
  glassStrength: number; // 0.35 - 0.92
  blurEnabled: boolean;
  barPosition: BarPosition;
  showWeatherIsland: boolean;
  showSystemIslands: boolean;
  showFocusIsland: boolean;
  showDiskIsland: boolean;
  showMedia: boolean;
  showTimer: boolean;
  showCalendar: boolean;
  showRecentFiles: boolean;
  format24h: boolean;
  wifiOn: boolean;
  bluetoothOn: boolean;
  soundOn: boolean;
  powerMode: 'Équilibré' | 'Performance' | 'Éco';
  brightness: number;
  volume: number;
  quietOn: boolean;
  focusOn: boolean;
  nightLightOn: boolean;
  castOn: boolean;
  accessibilityOn: boolean;
  city: string;
  tempUnit: 'C' | 'F';
}

export interface ToastItem {
  id: string;
  text: string;
}

export interface LocalDbInfo {
  engine: string;
  fileName: string;
  relativePath: string;
  journalMode: string;
  schemaVersion: number;
  sizeBytes: number;
  lastSavedAt: string;
  counts: {
    clips: number;
    todos: number;
    events: number;
    notifications: number;
    recentApps: number;
    customWallpapers: number;
  };
}


/** How the desktop app was launched: installer, portable exe, or plain `npm run dev`. */
export type LauncherMode = 'installed' | 'portable' | 'development';

/** State of the "start with Windows" feature, reported by the local server. */
export interface LauncherStatus {
  /** false outside the Windows application (web version, development). */
  supported: boolean;
  mode: LauncherMode;
  /** true when HomGuyma's own "Run" entry exists for the current Windows user. */
  openAtLogin: boolean | null;
  /** true only if Windows will really launch the app (not disabled in Task Manager). */
  executableWillLaunchAtLogin: boolean | null;
  targetPath: string | null;
}

/** Result of opening a real application of the dock. */
export interface LaunchResult {
  ok: boolean;
  id: string;
  name: string;
  error?: string;
}
