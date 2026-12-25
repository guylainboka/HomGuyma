import {
  SmoothAgendaEvent,
  SmoothAppItem,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
} from '../types/smooth';

export const SMOOTH_ASSETS = {
  wallpaperLight: '/src/assets/images/smooth_wallpaper_light_1798197729556.jpg',
  wallpaperDark: '/src/assets/images/smooth_wallpaper_dark_1798197730512.jpg',
  albumNorthern: '/src/assets/images/smooth_album_northern_1798197730499.jpg',
  avatarDaniel: '/src/assets/images/avatar_daniel_1798197554049.jpg',
  screenshotThumb: '/src/assets/images/desktop_wallpaper_dark_1798197553408.jpg',
  pictureThumb: '/src/assets/images/ambient_cover_1798197555756.jpg',
};

export const DEFAULT_SMOOTH_CONFIG: SmoothConfig = {
  userName: 'Ada',
  theme: 'light',
  accent: 'violet',
  glassStrength: 0.78,
  blurEnabled: true,
  barPosition: 'bottom',
  showWeatherIsland: true,
  showSystemIslands: true,
  showFocusIsland: true,
  showDiskIsland: true,
  showMedia: true,
  showTimer: true,
  showCalendar: true,
  showRecentFiles: true,
  format24h: true,
  wifiOn: true,
  bluetoothOn: true,
  soundOn: true,
  powerMode: 'Équilibré',
  brightness: 66,
  volume: 58,
  quietOn: false,
  focusOn: false,
  nightLightOn: false,
  castOn: false,
  accessibilityOn: false,
  city: 'Kraków',
  tempUnit: 'C',
};

export const SMOOTH_APPS: SmoothAppItem[] = [
  { id: 'explorer', name: 'Explorateur', pinned: true, subtitle: 'Fichiers et dossiers', running: true },
  { id: 'notepad', name: 'Bloc-notes', pinned: true, subtitle: 'Éditeur de texte' },
  { id: 'calculator', name: 'Calculatrice', pinned: true, subtitle: 'Outils de calcul' },
  { id: 'paint', name: 'Paint', pinned: true, subtitle: 'Dessin et retouche' },
  { id: 'terminal', name: 'Terminal', pinned: true, subtitle: 'PowerShell 7' },
  { id: 'edge', name: 'Microsoft Edge', subtitle: 'Navigateur web' },
  { id: 'notes', name: 'Notes', subtitle: 'Bloc-notes rapide' },
  { id: 'settings', name: 'Paramètres', subtitle: 'Configuration Smooth' },
];

export const RECENT_FILES = [
  { id: 'rf1', name: 'notepad.exe', path: 'C:\\Windows\\System32\\notepad.exe', icon: 'notepad' as const },
  { id: 'rf2', name: 'win.ini', path: 'C:\\Windows\\win.ini', icon: 'file' as const },
];

export const INITIAL_CLIPS: StashClipItem[] = [
  {
    id: 'c1',
    kind: 'code',
    title: '482 913',
    subtitle: 'Code depuis Messages',
    value: '482913',
    time: 'à l’instant',
    pinned: false,
    meta: 'Code de vérification',
  },
  {
    id: 'c2',
    kind: 'text',
    title: 'Rendez-vous à l’entrée nord, 13:00',
    subtitle: 'Note épinglée',
    value: 'Rendez-vous à l’entrée nord, 13:00',
    time: 'à l’instant',
    pinned: true,
    meta: '34 caractères',
  },
  {
    id: 'c3',
    kind: 'file',
    title: 'notepad.exe +1',
    subtitle: '2 fichiers · Windows',
    value: 'C:\\Windows\\System32\\notepad.exe',
    time: '1 min',
    pinned: false,
    meta: 'Fichiers système',
  },
  {
    id: 'c4',
    kind: 'link',
    title: 'github.com/fursonek/smooth',
    subtitle: 'Lien web',
    value: 'https://github.com/fursonek/smooth',
    time: '8 min',
    pinned: false,
    meta: 'github.com',
  },
  {
    id: 'c5',
    kind: 'text',
    title: 'Le bureau du port ouvre à huit heures. Apportez le dossier bleu et...',
    subtitle: 'Texte copié',
    value: 'Le bureau du port ouvre à huit heures. Apportez le dossier bleu et les clés de la salle nord avant le briefing.',
    time: '12 min',
    pinned: false,
    meta: '127 caractères',
  },
  {
    id: 'c6',
    kind: 'color',
    title: '#2f7cf6',
    subtitle: 'Couleur hexadécimale',
    value: '#2f7cf6',
    time: '18 min',
    pinned: false,
    meta: 'RGB(47, 124, 246)',
  },
  {
    id: 'c7',
    kind: 'picture',
    title: 'Capture d’écran',
    subtitle: '3840 × 2400',
    value: 'Capture d’écran 3840×2400',
    time: '1 min',
    pinned: false,
    meta: '3840 × 2400',
    imageUrl: SMOOTH_ASSETS.screenshotThumb,
  },
  {
    id: 'c8',
    kind: 'picture',
    title: 'Image ambiante',
    subtitle: '3840 × 2400',
    value: 'Image ambiante 3840×2400',
    time: '5 min',
    pinned: false,
    meta: '3840 × 2400',
    imageUrl: SMOOTH_ASSETS.pictureThumb,
  },
];

export const INITIAL_TODOS: SmoothTodo[] = [
  { id: 'td1', text: 'Revoir les îlots de la barre', done: false },
  { id: 'td2', text: 'Tester le mode sombre et clair', done: false },
];

export const INITIAL_NOTIFICATIONS: SmoothNotification[] = [
  {
    id: 'nt1',
    app: 'Smooth',
    title: 'Design mis à jour',
    body: 'Nouvelle interface en verre inspirée de fursonek/smooth.',
    time: 'à l’instant',
    read: false,
  },
  {
    id: 'nt2',
    app: 'Système',
    title: 'Profil audio prêt',
    body: 'Casque USB connecté et réglé à 58%.',
    time: '4 min',
    read: false,
  },
];

export const INITIAL_EVENTS: SmoothAgendaEvent[] = [
  { id: 'ev1', dayOffset: 0, time: '16:30', title: 'Revue design', place: 'Petite salle' },
  { id: 'ev2', dayOffset: 0, time: '17:30', title: 'Appeler la banque' },
  { id: 'ev3', dayOffset: 0, time: '19:00', title: 'Dîner avec Ola' },
  { id: 'ev4', dayOffset: 2, time: '11:00', title: 'Café d’équipe', place: 'Terrasse' },
];

export const HOURLY_WEATHER = [
  { time: '16:00', temp: 17, rain: null, sky: 'partly' as const },
  { time: '18:00', temp: 16, rain: 14, sky: 'partly' as const },
  { time: '20:00', temp: 15, rain: 28, sky: 'cloud' as const },
  { time: '22:00', temp: 15, rain: 42, sky: 'cloud' as const },
  { time: '00:00', temp: 14, rain: 56, sky: 'rain' as const },
  { time: '02:00', temp: 13, rain: 10, sky: 'cloud' as const },
  { time: '04:00', temp: 12, rain: 24, sky: 'cloud' as const },
];

export const DAILY_WEATHER = [
  { day: 'Aujourd’hui', low: 6, high: 15, sky: 'partly' as const, start: 12, width: 46 },
  { day: 'Vendredi', low: 7, high: 17, sky: 'rain' as const, start: 18, width: 52 },
  { day: 'Samedi', low: 8, high: 19, sky: 'sun' as const, start: 26, width: 60 },
  { day: 'Dimanche', low: 9, high: 15, sky: 'partly' as const, start: 34, width: 38 },
  { day: 'Lundi', low: 10, high: 17, sky: 'rain' as const, start: 40, width: 44 },
];

export const SMOOTH_TRACKS = [
  {
    id: 'tr1',
    title: 'Northern Lights',
    artist: 'The Quiet Hours',
    durationSec: 214,
  },
  {
    id: 'tr2',
    title: 'Glass Horizon',
    artist: 'Atelier Nord',
    durationSec: 198,
  },
  {
    id: 'tr3',
    title: 'Evening Drift',
    artist: 'Clara & Co',
    durationSec: 246,
  },
];

export const CPU_SPARKLINE = [38, 42, 35, 48, 39, 44, 52, 40, 36, 45, 41, 46, 39, 41];
