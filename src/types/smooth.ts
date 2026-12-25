export type SmoothTheme = 'light' | 'dark';

export type SmoothAccent = 'violet' | 'blue' | 'rose' | 'emerald' | 'amber';

export type BarPosition = 'bottom' | 'top';

export type LeftPanelMode = 'weather' | 'quick';

export type HomeTab = 'stash' | 'todo' | 'notifications';

export type ClipFilter = 'all' | 'pictures' | 'texts' | 'files';

export type ClipKind = 'code' | 'text' | 'link' | 'file' | 'color' | 'picture';

export type SettingsPage =
  | 'general'
  | 'look'
  | 'bar'
  | 'home'
  | 'search'
  | 'alerts'
  | 'privacy'
  | 'about';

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
  dayOffset: number; // 0 = selected default Thu 14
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
}

export interface SmoothConfig {
  userName: string;
  theme: SmoothTheme;
  accent: SmoothAccent;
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
