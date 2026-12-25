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
  userName: 'Ada',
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
    app: 'HomGuy',
    title: 'Pack HD retouché prêt',
    body: '6 fonds d’écran ont été sublimés et les réglages de flou gaussien sont actifs.',
    time: 'à l’instant',
    read: false,
    category: 'system',
    accent: 'violet',
    actionLabel: 'Voir la galerie',
  },
  {
    id: 'nt2',
    app: 'Audio',
    title: 'Profil casque USB calibré',
    body: 'Sortie stéréo active à 58 % avec spatialisation douce.',
    time: '4 min',
    read: false,
    category: 'media',
    accent: 'amber',
  },
  {
    id: 'nt3',
    app: 'Messages',
    title: 'Ola · Revue design',
    body: 'Tu peux vérifier la version finale du bureau vers 16h30 ?',
    time: '9 min',
    read: true,
    category: 'message',
    accent: 'blue',
    actionLabel: 'Marquer vu',
  },
];

export const SAMPLE_INCOMING_NOTIFICATIONS: Array<Omit<SmoothNotification, 'id' | 'time' | 'read'>> = [
  {
    app: 'Messages',
    title: 'Ola · Nouveau message',
    body: 'Le rendu verre et le flou gaussien sur ton nouveau fond sont superbes !',
    category: 'message',
    accent: 'blue',
    actionLabel: 'Répondre',
  },
  {
    app: 'HomGuy Studio',
    title: 'Traitement photo terminé',
    body: 'Netteté et contraste optimisés sur votre fond d’écran actif.',
    category: 'system',
    accent: 'violet',
    actionLabel: 'Personnaliser',
  },
  {
    app: 'Lecteur Audio',
    title: 'Lecture · Northern Lights',
    body: 'The Quiet Hours — ambiance nocturne prête sur Casque USB.',
    category: 'media',
    accent: 'amber',
    actionLabel: 'Ouvrir',
  },
  {
    app: 'Système',
    title: 'Batterie · Mode optimal',
    body: 'Autonomie estimée à 5h 12m (78 % restants).',
    category: 'alert',
    accent: 'emerald',
    actionLabel: 'Détails',
  },
  {
    app: 'Calendrier',
    title: 'Dans 15 minutes · Revue design',
    body: 'Petite salle — pensez à emporter le dossier bleu.',
    category: 'app',
    accent: 'rose',
    actionLabel: 'Voir l’agenda',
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

// ---------- Thèmes pro en un clic (v1.1.0) ----------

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
    title: 'Dynamique HomGuy',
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
    src: '/assets/aistudio/The_professor_morte_money_heist___Tokyo_and_Rio_actor_Denver_Raquel_murillo_and_nairobi_acefa97e.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'pirates-caribbean',
    title: 'Pirates des Caraïbes',
    category: 'movies',
    src: '/assets/aistudio/Piratas_do_caribe_e342fb26.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'jon-snow-ghost',
    title: 'Jon Snow & Fantôme',
    category: 'movies',
    src: '/assets/aistudio/t_l_chargement__13__f10d421c.jpg',
    objectPosition: 'center 22%',
    recommendedTheme: 'dark',
  },
  {
    id: 'spiderman-night',
    title: 'Spider-Man Nuit',
    category: 'movies',
    src: '/assets/aistudio/t_l_chargement__16__d54c1a2a.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'spiderman-mask',
    title: 'Spider-Man Masque',
    category: 'movies',
    src: '/assets/aistudio/t_l_chargement__15__933d30bf.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'hulk-comic',
    title: 'Hulk Comic',
    category: 'movies',
    src: '/assets/aistudio/t_l_chargement__14__c684c12d.jpg',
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
    src: '/assets/aistudio/t_l_chargement__20__f31a0ec5.jpg',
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
    src: '/assets/aistudio/t_l_chargement__19__b1507aed.jpg',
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
    src: '/assets/aistudio/t_l_chargement__18__774cf10f.jpg',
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
    src: '/assets/aistudio/t_l_chargement__11__1f57ce56.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'kung-fu-panda',
    title: 'Kung Fu Panda — Po',
    category: 'anime',
    src: '/assets/aistudio/t_l_chargement__21__3bcbdf08.jpg',
    recommendedTheme: 'light',
  },
  {
    id: 'doraemon-street',
    title: 'Doraemon Streetwear',
    category: 'anime',
    src: '/assets/aistudio/t_l_chargement__12__efb80508.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'jerry-night',
    title: 'Jerry Nuit',
    category: 'anime',
    src: '/assets/aistudio/t_l_chargement__10__927f0116.jpg',
    recommendedTheme: 'dark',
  },
  {
    id: 'tom-night',
    title: 'Tom Nuit',
    category: 'anime',
    src: '/assets/aistudio/t_l_chargement__9__be0c0513.jpg',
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
    src: '/assets/aistudio/macOS_26_Tahoe__The_Ars_Technica_review_8e6399ac.jpg',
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
