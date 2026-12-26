import {
  SmoothAccent,
  SmoothAgendaEvent,
  SmoothAppItem,
  SmoothConfig,
  SmoothNotification,
  SmoothTheme,
  SmoothTodo,
  StashClipItem,
  WallpaperCategory,
  WallpaperItem,
  WallpaperPresetId,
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
  userName: '',
  onboardingCompleted: false,
  theme: 'light',
  accent: 'violet',
  accentCustomHex: '#6857e8',
  wallpaperId: 'windows-10-remix',
  wallpaperBlur: 0,
  wallpaperContrast: 106,
  wallpaperSaturate: 112,
  wallpaperVignette: 22,
  wallpaperDim: 10,
  wallpaperPreset: 'crisp',
  notificationsEnabled: true,
  notificationSound: true,
  notificationPosition: 'top-right',
  notificationDuration: 5,
  notificationHidePreview: false,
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
  city: 'Paris',
  tempUnit: 'C',
};

export const SMOOTH_APPS: SmoothAppItem[] = [
  { id: 'explorer', name: 'Explorateur', pinned: true, subtitle: 'Fichiers et dossiers' },
  { id: 'notepad', name: 'Bloc-notes', pinned: true, subtitle: 'Éditeur de texte' },
  { id: 'calculator', name: 'Calculatrice', pinned: true, subtitle: 'Outils de calcul' },
  { id: 'paint', name: 'Paint', pinned: true, subtitle: 'Dessin et retouche' },
  { id: 'terminal', name: 'Terminal', pinned: true, subtitle: 'Windows Terminal ou PowerShell' },
  { id: 'edge', name: 'Microsoft Edge', subtitle: 'Navigateur web' },
  { id: 'notes', name: 'Notes', subtitle: 'Ouvre le Bloc-notes' },
  { id: 'settings', name: 'Paramètres', subtitle: 'Configuration HomGuyma' },
];

// Start-up state before the local database answers: nothing invented, real content arrives with it.
export const INITIAL_CLIPS: StashClipItem[] = [];

export const INITIAL_TODOS: SmoothTodo[] = [];

export const INITIAL_NOTIFICATIONS: SmoothNotification[] = [];

// Sent by the "Tester" button of the Alertes tab. They are HomGuyma's own test notifications,
// never messages pretending to come from another application or person.
export const SAMPLE_INCOMING_NOTIFICATIONS: Array<Omit<SmoothNotification, 'id' | 'time' | 'read'>> = [
  {
    app: 'HomGuyma',
    title: 'Notification de test',
    body: 'Vos réglages de position, de durée et de son sont appliqués à cet affichage.',
    category: 'system',
    accent: 'violet',
  },
  {
    app: 'HomGuyma',
    title: 'Notification de test · seconde couleur',
    body: 'Le même affichage avec une autre couleur d’accent.',
    category: 'system',
    accent: 'blue',
  },
];

export const INITIAL_EVENTS: SmoothAgendaEvent[] = [];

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

// ---------- Thèmes pro en un clic ----------

export type ThemePresetId =
  | 'midnight-pro'
  | 'corporate-slate'
  | 'nord-blueprint'
  | 'aurora-emerald'
  | 'cyber-amber'
  | 'rose-executive'
  | 'ocean-deep'
  | 'studio-magenta';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  desc: string;
  theme: SmoothTheme;
  accent: SmoothAccent;
  wallpaperId: string;
  glassStrength: number;
  wallpaperPreset: WallpaperPresetId;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'midnight-pro',
    name: 'Midnight Pro',
    desc: 'Verre sombre violet, profondeur cinéma',
    theme: 'dark',
    accent: 'violet',
    wallpaperId: 'smooth-dark',
    glassStrength: 0.82,
    wallpaperPreset: 'cinema',
  },
  {
    id: 'corporate-slate',
    name: 'Corporate Slate',
    desc: 'Clair, ardoise neutre, rendu naturel',
    theme: 'light',
    accent: 'slate',
    wallpaperId: 'smooth-light',
    glassStrength: 0.72,
    wallpaperPreset: 'natural',
  },
  {
    id: 'nord-blueprint',
    name: 'Nord Blueprint',
    desc: 'Cyan technique, bokeh studio',
    theme: 'dark',
    accent: 'cyan',
    wallpaperId: 'tech-desk',
    glassStrength: 0.78,
    wallpaperPreset: 'depth',
  },
  {
    id: 'aurora-emerald',
    name: 'Aurora Émeraude',
    desc: 'Vert néon net et éclatant',
    theme: 'dark',
    accent: 'emerald',
    wallpaperId: 'ghost-neon',
    glassStrength: 0.76,
    wallpaperPreset: 'crisp',
  },
  {
    id: 'cyber-amber',
    name: 'Cyber Ambre',
    desc: 'Ambre chaud, contraste profond',
    theme: 'dark',
    accent: 'amber',
    wallpaperId: 'jeep-amber',
    glassStrength: 0.8,
    wallpaperPreset: 'cinema',
  },
  {
    id: 'rose-executive',
    name: 'Rose Exécutif',
    desc: 'Clair élégant, rose aurore',
    theme: 'light',
    accent: 'rose',
    wallpaperId: 'macos-tahoe',
    glassStrength: 0.7,
    wallpaperPreset: 'crisp',
  },
  {
    id: 'ocean-deep',
    name: 'Océan Profond',
    desc: 'Bleu azur derrière verre dépoli',
    theme: 'dark',
    accent: 'blue',
    wallpaperId: 'windows-10-remix',
    glassStrength: 0.8,
    wallpaperPreset: 'frosted',
  },
  {
    id: 'studio-magenta',
    name: 'Studio Magenta',
    desc: 'Fuchsia créatif, ambiance scène',
    theme: 'dark',
    accent: 'fuchsia',
    wallpaperId: 'money-heist',
    glassStrength: 0.78,
    wallpaperPreset: 'depth',
  },
];

export const WALLPAPER_CATEGORIES: Array<{ id: WallpaperCategory; label: string }> = [
  { id: 'all', label: 'Tout' },
  { id: 'custom', label: 'Mes fonds' },
  { id: 'default', label: 'Par défaut' },
  { id: 'movies', label: 'Films & Séries' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'cars', label: 'Voitures' },
  { id: 'anime', label: 'Anime & Cartoons' },
  { id: 'tech', label: 'Tech & OS' },
];

export const WALLPAPER_PACK: WallpaperItem[] = [
  {
    id: 'auto',
    title: 'Dynamique HomGuyma',
    category: 'default',
    src: SMOOTH_ASSETS.wallpaperLight,
  },
  {
    id: 'smooth-light',
    title: 'Brume Pastel',
    category: 'default',
    src: SMOOTH_ASSETS.wallpaperLight,
    recommendedTheme: 'light',
  },
  {
    id: 'smooth-dark',
    title: 'Aurore Sombre',
    category: 'default',
    src: SMOOTH_ASSETS.wallpaperDark,
    recommendedTheme: 'dark',
  },
  // Films & Séries
  {
    id: 'money-heist',
    title: 'La Casa de Papel',
    category: 'movies',
    src: '/assets/wallpapers/The_professor_morte_money_heist___Tokyo_and_Rio_actor_Denver_Raquel_murillo_and_nairobi_acefa97e.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'pirates-caribbean',
    title: 'Pirates des Caraïbes',
    category: 'movies',
    src: '/assets/wallpapers/Piratas_do_caribe_e342fb26.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'jon-snow-ghost',
    title: 'Jon Snow & Fantôme',
    category: 'movies',
    src: '/assets/wallpapers/t_l_chargement__13__f10d421c.jpg',
    objectPosition: 'center 22%',
    recommendedTheme: 'dark',
  },
  {
    id: 'spiderman-night',
    title: 'Spider-Man Nuit',
    category: 'movies',
    src: '/assets/wallpapers/t_l_chargement__16__d54c1a2a.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'spiderman-mask',
    title: 'Spider-Man Masque',
    category: 'movies',
    src: '/assets/wallpapers/t_l_chargement__15__933d30bf.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'hulk-comic',
    title: 'Hulk Comic',
    category: 'movies',
    src: '/assets/wallpapers/t_l_chargement__14__c684c12d.jpg',
    recommendedTheme: 'light',
  },
  // Gaming
  {
    id: 'ghost-red',
    title: 'Ghost — Braises Rouges',
    category: 'gaming',
    src: '/src/assets/images/ghost_remastered_1798203668300.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  {
    id: 'ghost-neon',
    title: 'Ghost Néon Vert',
    category: 'gaming',
    src: '/assets/wallpapers/t_l_chargement__20__f31a0ec5.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'kratos-gow',
    title: 'Kratos — God of War',
    category: 'gaming',
    src: '/src/assets/images/kratos_remastered_1798203677316.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  // Voitures
  {
    id: 'jeep-rain',
    title: 'Jeep Wrangler Pluie',
    category: 'cars',
    src: '/assets/wallpapers/t_l_chargement__19__b1507aed.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'jeep-amber',
    title: 'Jeep Phares Ambre',
    category: 'cars',
    src: '/src/assets/images/jeep_amber_remastered_1798203668586.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  {
    id: 'dodge-charger',
    title: 'Dodge Charger Burnout',
    category: 'cars',
    src: '/assets/wallpapers/t_l_chargement__18__774cf10f.jpg',
    recommendedTheme: 'dark',
  },
  // Anime & Cartoons
  {
    id: 'luffy-one-piece',
    title: 'Luffy — One Piece',
    category: 'anime',
    src: '/src/assets/images/luffy_remastered_1798203671380.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  {
    id: 'sasuke-naruto',
    title: 'Sasuke — Naruto',
    category: 'anime',
    src: '/assets/wallpapers/t_l_chargement__11__1f57ce56.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'kung-fu-panda',
    title: 'Kung Fu Panda — Po',
    category: 'anime',
    src: '/assets/wallpapers/t_l_chargement__21__3bcbdf08.jpg',
    recommendedTheme: 'light',
  },
  {
    id: 'doraemon-street',
    title: 'Doraemon Streetwear',
    category: 'anime',
    src: '/assets/wallpapers/t_l_chargement__12__efb80508.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'jerry-night',
    title: 'Jerry Nuit',
    category: 'anime',
    src: '/assets/wallpapers/t_l_chargement__10__927f0116.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'tom-night',
    title: 'Tom Nuit',
    category: 'anime',
    src: '/assets/wallpapers/t_l_chargement__9__be0c0513.jpg',
    recommendedTheme: 'dark',
  },
  // Tech & OS
  {
    id: 'tech-desk',
    title: 'Bureau Tech',
    category: 'tech',
    src: '/src/assets/images/tech_desk_remastered_1798203671009.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  {
    id: 'windows-10-remix',
    title: 'Windows 10 Remix',
    category: 'tech',
    src: '/src/assets/images/win10_remix_remastered_1798203670838.jpg',
    recommendedTheme: 'dark',
    remastered: true,
  },
  {
    id: 'macos-tahoe',
    title: 'macOS 26 Tahoe',
    category: 'tech',
    src: '/assets/wallpapers/macOS_26_Tahoe__The_Ars_Technica_review_8e6399ac.jpg',
    recommendedTheme: 'light',
  },
];

export interface WallpaperPreset {
  id: WallpaperPresetId;
  label: string;
  desc: string;
  wallpaperBlur: number;
  wallpaperContrast: number;
  wallpaperSaturate: number;
  wallpaperVignette: number;
  wallpaperDim: number;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'natural',
    label: 'Naturel',
    desc: 'Rendu original pur',
    wallpaperBlur: 0,
    wallpaperContrast: 100,
    wallpaperSaturate: 100,
    wallpaperVignette: 0,
    wallpaperDim: 0,
  },
  {
    id: 'crisp',
    label: 'Net & Vif',
    desc: 'Clarté et éclat équilibrés',
    wallpaperBlur: 0,
    wallpaperContrast: 106,
    wallpaperSaturate: 112,
    wallpaperVignette: 22,
    wallpaperDim: 10,
  },
  {
    id: 'cinema',
    label: 'Cinéma',
    desc: 'Contraste profond & vignette',
    wallpaperBlur: 2,
    wallpaperContrast: 114,
    wallpaperSaturate: 118,
    wallpaperVignette: 44,
    wallpaperDim: 16,
  },
  {
    id: 'frosted',
    label: 'Flou Gaussien',
    desc: 'Doux derrière le verre',
    wallpaperBlur: 12,
    wallpaperContrast: 104,
    wallpaperSaturate: 114,
    wallpaperVignette: 24,
    wallpaperDim: 14,
  },
  {
    id: 'depth',
    label: 'Profondeur Pro',
    desc: 'Bokeh studio intense',
    wallpaperBlur: 18,
    wallpaperContrast: 108,
    wallpaperSaturate: 120,
    wallpaperVignette: 36,
    wallpaperDim: 18,
  },
];
