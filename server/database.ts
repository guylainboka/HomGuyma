import fs from 'node:fs';
import path from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

// Directory of this module, safe in ESM (tsx dev) and in the esbuild CJS bundle
// where import.meta is unavailable.
function moduleDir(): string {
  try {
    const u = (import.meta as unknown as { url?: string }).url;
    if (typeof u === 'string' && u) return path.dirname(fileURLToPath(u));
  } catch {
    // not available
  }
  try {
    if (typeof __dirname === 'string') return __dirname;
  } catch {
    // not defined in ESM
  }
  return process.cwd();
}

// Data folder: overridable so the packaged desktop app (Electron) can point it
// at the writable per-user directory (%APPDATA%/HomGuyma/data on Windows).
export const DATA_DIR = process.env.HOMGUY_DATA_DIR
  ? path.resolve(process.env.HOMGUY_DATA_DIR)
  : path.resolve(moduleDir(), '..', 'data');
export const DB_FILENAME = 'homguy.db';
export const DB_RELATIVE_PATH = 'data/homguy.db';
export const SCHEMA_VERSION = 1;

function resolveSafeDataPath(filename: string): string {
  const safeBase = path.basename(filename);
  const resolved = path.resolve(DATA_DIR, safeBase);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Chemin de fichier non autorisé.');
  }
  return resolved;
}

export const DB_PATH = resolveSafeDataPath(DB_FILENAME);

const ALLOWED_CLIP_KINDS = new Set(['code', 'text', 'link', 'file', 'color', 'picture']);
const ALLOWED_NOTIF_CATEGORIES = new Set(['system', 'message', 'media', 'app', 'alert']);
// Every accent proposed by the interface must round-trip through the database,
// otherwise a theme picked in the UI silently falls back to another colour on
// the next launch. 'custom' is used together with accentCustomHex.
const ALLOWED_ACCENTS = new Set([
  'violet',
  'blue',
  'cyan',
  'teal',
  'rose',
  'fuchsia',
  'emerald',
  'amber',
  'orange',
  'slate',
  'custom',
]);
const CUSTOM_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;
const ALLOWED_THEMES = new Set(['light', 'dark']);
const ALLOWED_APPS = new Set([
  'explorer',
  'notepad',
  'calculator',
  'paint',
  'terminal',
  'edge',
  'notes',
  'settings',
]);
const ALLOWED_WALLPAPER_PRESETS = new Set(['natural', 'crisp', 'cinema', 'frosted', 'depth']);
const ALLOWED_NOTIF_POSITIONS = new Set(['top-right', 'top-center', 'bottom-right']);
const ALLOWED_NOTIF_DURATIONS = new Set([0, 3, 5, 8]);
const ALLOWED_POWER_MODES = new Set(['Équilibré', 'Performance', 'Éco']);

const DEFAULT_CONFIG: Record<string, unknown> = {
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

// A new database contains nothing invented: no fake clipboard history, task, appointment
// or message. Its only notification is HomGuyma's own welcome note.
const WELCOME_NOTIFICATION = {
  id: 'nt-welcome',
  app: 'HomGuyma',
  title: 'Bienvenue dans HomGuyma',
  body: 'Vos réglages, tâches et réserves sont enregistrés sur cet ordinateur : aucun compte, aucune inscription.',
  time: 'à l’instant',
  category: 'system',
  accent: 'violet',
};

// Rows that versions up to 1.1.0 wrote into every new database as if they were the user's
// own history (a verification code, appointments, a message…). removeLegacyDemoRows()
// deletes them once, comparing id AND content, never the id alone.
const LEGACY_DEMO_CLIPS: Array<{ id: string; values: string[]; seededPinned: boolean }> = [
  { id: 'c1', values: ['482913'], seededPinned: false },
  { id: 'c2', values: ['Rendez-vous à l’entrée nord, 13:00'], seededPinned: true },
  { id: 'c3', values: ['C:\\Windows\\System32\\notepad.exe'], seededPinned: false },
  {
    id: 'c4',
    values: ['https://github.com/fursonek/smooth', 'https://github.com/guylainboka/HomGuyma'],
    seededPinned: false,
  },
  {
    id: 'c5',
    values: [
      'Le bureau du port ouvre à huit heures. Apportez le dossier bleu et les clés de la salle nord avant le briefing.',
    ],
    seededPinned: false,
  },
  { id: 'c6', values: ['#2f7cf6'], seededPinned: false },
  { id: 'c7', values: ['Capture d’écran 3840×2400'], seededPinned: false },
  { id: 'c8', values: ['Image ambiante 3840×2400'], seededPinned: false },
];
const LEGACY_DEMO_TODOS: Array<[string, string]> = [
  ['td1', 'Revoir les îlots de la barre'],
  ['td2', 'Tester le mode sombre et clair'],
];
const LEGACY_DEMO_EVENTS: Array<[string, string]> = [
  ['ev1', 'Revue design'],
  ['ev2', 'Appeler la banque'],
  ['ev3', 'Dîner avec Ola'],
  ['ev4', 'Café d’équipe'],
];
const LEGACY_DEMO_NOTIFICATIONS: Array<[string, string]> = [
  ['nt1', 'Base SQLite locale active'],
  ['nt2', 'Profil casque USB calibré'],
  ['nt3', 'Ola · Revue design'],
];

function asStr(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function asBool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  return fallback;
}

function asNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const trimmed = value.trim();
  if (trimmed.length > 3_500_000) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeConfig(raw: unknown, base: Record<string, unknown> = DEFAULT_CONFIG): Record<string, unknown> {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const merged: Record<string, unknown> = { ...base };

  if ('userName' in input) merged.userName = asStr(input.userName, 60, String(base.userName));
  if ('onboardingCompleted' in input) merged.onboardingCompleted = asBool(input.onboardingCompleted);
  if ('theme' in input && ALLOWED_THEMES.has(String(input.theme))) merged.theme = input.theme;
  if ('accent' in input && ALLOWED_ACCENTS.has(String(input.accent))) merged.accent = input.accent;
  if ('accentCustomHex' in input && typeof input.accentCustomHex === 'string') {
    // Only a plain #rrggbb value, always normalised to lower case.
    const hex = input.accentCustomHex.trim();
    if (CUSTOM_HEX_PATTERN.test(hex)) merged.accentCustomHex = hex.toLowerCase();
  }
  if ('wallpaperId' in input) merged.wallpaperId = asStr(input.wallpaperId, 120, 'windows-10-remix');
  if ('wallpaperBlur' in input) merged.wallpaperBlur = Math.round(asNum(input.wallpaperBlur, 0, 24, 0));
  if ('wallpaperContrast' in input) merged.wallpaperContrast = Math.round(asNum(input.wallpaperContrast, 85, 130, 106));
  if ('wallpaperSaturate' in input) merged.wallpaperSaturate = Math.round(asNum(input.wallpaperSaturate, 70, 145, 112));
  if ('wallpaperVignette' in input) merged.wallpaperVignette = Math.round(asNum(input.wallpaperVignette, 0, 65, 22));
  if ('wallpaperDim' in input) merged.wallpaperDim = Math.round(asNum(input.wallpaperDim, 0, 45, 10));
  if ('wallpaperPreset' in input && ALLOWED_WALLPAPER_PRESETS.has(String(input.wallpaperPreset))) {
    merged.wallpaperPreset = input.wallpaperPreset;
  }
  if ('notificationsEnabled' in input) merged.notificationsEnabled = asBool(input.notificationsEnabled, true);
  if ('notificationSound' in input) merged.notificationSound = asBool(input.notificationSound, true);
  if ('notificationPosition' in input && ALLOWED_NOTIF_POSITIONS.has(String(input.notificationPosition))) {
    merged.notificationPosition = input.notificationPosition;
  }
  if ('notificationDuration' in input && ALLOWED_NOTIF_DURATIONS.has(Number(input.notificationDuration))) {
    merged.notificationDuration = Number(input.notificationDuration);
  }
  if ('notificationHidePreview' in input) {
    merged.notificationHidePreview = asBool(input.notificationHidePreview, false);
  }
  if ('glassStrength' in input) merged.glassStrength = Number(asNum(input.glassStrength, 0.35, 0.92, 0.78).toFixed(2));
  if ('blurEnabled' in input) merged.blurEnabled = asBool(input.blurEnabled, true);
  if ('barPosition' in input && (input.barPosition === 'bottom' || input.barPosition === 'top')) {
    merged.barPosition = input.barPosition;
  }
  if ('showWeatherIsland' in input) merged.showWeatherIsland = asBool(input.showWeatherIsland, true);
  if ('showSystemIslands' in input) merged.showSystemIslands = asBool(input.showSystemIslands, true);
  if ('showFocusIsland' in input) merged.showFocusIsland = asBool(input.showFocusIsland, true);
  if ('showDiskIsland' in input) merged.showDiskIsland = asBool(input.showDiskIsland, true);
  if ('showMedia' in input) merged.showMedia = asBool(input.showMedia, true);
  if ('showTimer' in input) merged.showTimer = asBool(input.showTimer, true);
  if ('showCalendar' in input) merged.showCalendar = asBool(input.showCalendar, true);
  if ('showRecentFiles' in input) merged.showRecentFiles = asBool(input.showRecentFiles, true);
  if ('format24h' in input) merged.format24h = asBool(input.format24h, true);
  if ('wifiOn' in input) merged.wifiOn = asBool(input.wifiOn, true);
  if ('bluetoothOn' in input) merged.bluetoothOn = asBool(input.bluetoothOn, true);
  if ('soundOn' in input) merged.soundOn = asBool(input.soundOn, true);
  if ('powerMode' in input && ALLOWED_POWER_MODES.has(String(input.powerMode))) merged.powerMode = input.powerMode;
  if ('brightness' in input) merged.brightness = Math.round(asNum(input.brightness, 15, 100, 66));
  if ('volume' in input) merged.volume = Math.round(asNum(input.volume, 0, 100, 58));
  if ('quietOn' in input) merged.quietOn = asBool(input.quietOn, false);
  if ('focusOn' in input) merged.focusOn = asBool(input.focusOn, false);
  if ('nightLightOn' in input) merged.nightLightOn = asBool(input.nightLightOn, false);
  if ('castOn' in input) merged.castOn = asBool(input.castOn, false);
  if ('accessibilityOn' in input) merged.accessibilityOn = asBool(input.accessibilityOn, false);
  if ('city' in input) merged.city = asStr(input.city, 80, 'Paris');
  if ('tempUnit' in input && (input.tempUnit === 'C' || input.tempUnit === 'F')) merged.tempUnit = input.tempUnit;

  return merged;
}

export interface DbTableCounts {
  clips: number;
  todos: number;
  events: number;
  notifications: number;
  recentApps: number;
  customWallpapers: number;
}

export interface LocalDbInfo {
  engine: string;
  fileName: string;
  relativePath: string;
  journalMode: string;
  schemaVersion: number;
  sizeBytes: number;
  lastSavedAt: string;
  counts: DbTableCounts;
}

export interface FullDbState {
  config: Record<string, unknown>;
  clips: Array<Record<string, unknown>>;
  todos: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  notifications: Array<Record<string, unknown>>;
  recentApps: Array<Record<string, unknown>>;
  customWallpapers: Array<Record<string, unknown>>;
  weatherCache: Record<string, unknown> | null;
  dbInfo: LocalDbInfo;
}

class HomGuyDatabase {
  db: DatabaseSync;

  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    this.db = new DatabaseSync(DB_PATH);
    this.initSchema();
    this.seedIfEmpty();
    this.removeLegacyDemoRows();
  }

  private initSchema(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS clips (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL,
        value TEXT NOT NULL,
        time TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0,
        meta TEXT,
        image_url TEXT,
        position INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        day_offset INTEGER NOT NULL DEFAULT 0,
        date_key TEXT,
        time TEXT NOT NULL,
        title TEXT NOT NULL,
        place TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        app TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        time TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        category TEXT NOT NULL,
        accent TEXT,
        action_label TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS recent_apps (
        id TEXT PRIMARY KEY,
        time TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 0,
        position INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS custom_wallpapers (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'custom',
        src TEXT NOT NULL,
        object_position TEXT,
        recommended_theme TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_events_date_key ON events(date_key);
      CREATE INDEX IF NOT EXISTS idx_todos_created ON todos(created_at);
      CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_clips_position ON clips(position);
      CREATE INDEX IF NOT EXISTS idx_recent_apps_pos ON recent_apps(position);
    `);
  }

  private runInTransaction(fn: () => void): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      fn();
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  private touchLastSaved(): void {
    const nowIso = new Date().toISOString();
    this.db
      .prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run('last_saved_at', nowIso);
  }

  private seedIfEmpty(): void {
    const existing = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('seeded');
    if (existing) return;

    const nowIso = new Date().toISOString();

    this.runInTransaction(() => {
      this.db
        .prepare('INSERT OR REPLACE INTO config (id, data, updated_at) VALUES (1, ?, ?)')
        .run(JSON.stringify(DEFAULT_CONFIG), nowIso);

      // Nothing else is written: clips, tasks, appointments and recent applications only
      // ever contain what the user really saved or launched. The one notification is
      // HomGuyma's own.
      this.db
        .prepare(`INSERT OR IGNORE INTO notifications (id, app, title, body, time, read, category, accent, action_label, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(
          WELCOME_NOTIFICATION.id,
          WELCOME_NOTIFICATION.app,
          WELCOME_NOTIFICATION.title,
          WELCOME_NOTIFICATION.body,
          WELCOME_NOTIFICATION.time,
          0,
          WELCOME_NOTIFICATION.category,
          WELCOME_NOTIFICATION.accent,
          null,
          Date.now(),
        );

      const setMeta = this.db.prepare(
        'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      );
      setMeta.run('schema_version', String(SCHEMA_VERSION));
      setMeta.run('created_at', nowIso);
      setMeta.run('last_saved_at', nowIso);
      setMeta.run('seeded', '1');
    });
  }

  /**
   * Versions up to 1.1.0 filled a new database with demonstration rows presented as the
   * user's own data. They are removed once, and only when their id and content are
   * untouched: anything the user pinned or ticked off is kept. The operation is recorded
   * in `meta` and, when something was removed, the user is told by a notification.
   */
  private removeLegacyDemoRows(): void {
    const done = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('demo_rows_removed');
    if (done) return;

    let removed = 0;
    this.runInTransaction(() => {
      const delClip = this.db.prepare('DELETE FROM clips WHERE id = ? AND value = ? AND pinned = 0');
      const delPinnedSeedClip = this.db.prepare('DELETE FROM clips WHERE id = ? AND value = ?');
      const delTodo = this.db.prepare('DELETE FROM todos WHERE id = ? AND text = ? AND done = 0');
      const delEvent = this.db.prepare('DELETE FROM events WHERE id = ? AND title = ?');
      const delNotif = this.db.prepare('DELETE FROM notifications WHERE id = ? AND title = ?');
      const changes = (result: { changes: number | bigint }): number => Number(result.changes);

      for (const clip of LEGACY_DEMO_CLIPS) {
        for (const value of clip.values) {
          // c2 was seeded already pinned: its pin is not a sign that the user chose it.
          const statement = clip.seededPinned ? delPinnedSeedClip : delClip;
          removed += changes(statement.run(clip.id, value));
        }
      }
      for (const [id, text] of LEGACY_DEMO_TODOS) removed += changes(delTodo.run(id, text));
      for (const [id, title] of LEGACY_DEMO_EVENTS) removed += changes(delEvent.run(id, title));
      for (const [id, title] of LEGACY_DEMO_NOTIFICATIONS) removed += changes(delNotif.run(id, title));

      if (removed > 0) {
        this.db
          .prepare(`INSERT OR REPLACE INTO notifications (id, app, title, body, time, read, category, accent, action_label, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(
            'nt-demo-removed',
            'HomGuyma',
            'Données d’exemple retirées',
            'Les éléments de démonstration des versions précédentes ont été enlevés de vos listes. Ce que vous aviez épinglé ou coché a été conservé.',
            'à l’instant',
            0,
            'system',
            'violet',
            null,
            Date.now(),
          );
      }
      this.db
        .prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .run('demo_rows_removed', String(removed));
    });
  }

  getInfo(): LocalDbInfo {
    const countOf = (table: string): number => {
      const allowed: Record<string, string> = {
        clips: 'SELECT COUNT(*) AS count FROM clips',
        todos: 'SELECT COUNT(*) AS count FROM todos',
        events: 'SELECT COUNT(*) AS count FROM events',
        notifications: 'SELECT COUNT(*) AS count FROM notifications',
        recent_apps: 'SELECT COUNT(*) AS count FROM recent_apps',
        custom_wallpapers: 'SELECT COUNT(*) AS count FROM custom_wallpapers',
      };
      const sql = allowed[table];
      const row = this.db.prepare(sql).get();
      return Number(row?.count ?? 0);
    };

    const journalRow = this.db.prepare('PRAGMA journal_mode').get();
    const lastSavedRow = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('last_saved_at');

    let sizeBytes = 0;
    try {
      sizeBytes += fs.statSync(DB_PATH).size;
      const walPath = `${DB_PATH}-wal`;
      if (fs.existsSync(walPath)) sizeBytes += fs.statSync(walPath).size;
    } catch {
      sizeBytes = 0;
    }

    return {
      engine: 'SQLite 3',
      fileName: DB_FILENAME,
      relativePath: DB_RELATIVE_PATH,
      journalMode: String(journalRow?.journal_mode ?? 'wal').toUpperCase(),
      schemaVersion: SCHEMA_VERSION,
      sizeBytes,
      lastSavedAt: String(lastSavedRow?.value ?? new Date().toISOString()),
      counts: {
        clips: countOf('clips'),
        todos: countOf('todos'),
        events: countOf('events'),
        notifications: countOf('notifications'),
        recentApps: countOf('recent_apps'),
        customWallpapers: countOf('custom_wallpapers'),
      },
    };
  }

  getConfig(): Record<string, unknown> {
    const row = this.db.prepare('SELECT data FROM config WHERE id = 1').get();
    if (!row || typeof row.data !== 'string') return { ...DEFAULT_CONFIG };
    try {
      return sanitizeConfig(JSON.parse(row.data), DEFAULT_CONFIG);
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  updateConfig(patch: unknown): Record<string, unknown> {
    const current = this.getConfig();
    const next = sanitizeConfig(patch, current);
    const nowIso = new Date().toISOString();
    this.db
      .prepare('INSERT INTO config (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
      .run(JSON.stringify(next), nowIso);
    this.touchLastSaved();
    return next;
  }

  // ---- "Start with Windows" preference -------------------------------------
  // Kept in `meta` on purpose: it is a Windows launcher setting, not a shell
  // setting, so it must survive both full-config saves from the UI and "reset".

  /** null = the user never chose (the desktop app then applies its default). */
  getLaunchAtLoginPreference(): boolean | null {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('launch_at_login');
    if (!row || (row.value !== '0' && row.value !== '1')) return null;
    return row.value === '1';
  }

  setLaunchAtLoginPreference(open: boolean | null): void {
    if (open === null) {
      this.db.prepare('DELETE FROM meta WHERE key = ?').run('launch_at_login');
      return;
    }
    this.db
      .prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run('launch_at_login', open ? '1' : '0');
  }

  getWeatherCache(): Record<string, unknown> | null {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('weather_cache');
    if (!row || typeof row.value !== 'string') return null;
    try {
      return JSON.parse(row.value) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  setWeatherCache(payload: unknown): void {
    if (!payload || typeof payload !== 'object') return;
    const raw = payload as Record<string, unknown>;
    const serialized = JSON.stringify({
      city: asStr(raw.city, 80, 'Paris'),
      country: raw.country ? asStr(raw.country, 80) : undefined,
      currentTemp: Math.round(asNum(raw.currentTemp, -90, 70, 15)),
      feelsLike: Math.round(asNum(raw.feelsLike, -90, 70, 15)),
      windKmh: Math.round(asNum(raw.windKmh, 0, 350, 10)),
      humidity: Math.round(asNum(raw.humidity, 0, 100, 50)),
      conditionLabel: asStr(raw.conditionLabel, 80, 'Variable'),
      sky: ['sun', 'partly', 'cloud', 'rain'].includes(String(raw.sky)) ? String(raw.sky) : 'partly',
      hourly: Array.isArray(raw.hourly) ? raw.hourly.slice(0, 12) : [],
      daily: Array.isArray(raw.daily) ? raw.daily.slice(0, 7) : [],
      updatedAt: asNum(raw.updatedAt, 0, Date.now() + 86400_000, Date.now()),
      isLive: Boolean(raw.isLive),
    });
    this.db
      .prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run('weather_cache', serialized);
    this.touchLastSaved();
  }

  getFullState(): FullDbState {
    const clips = this.db
      .prepare('SELECT id, kind, title, subtitle, value, time, pinned, meta, image_url FROM clips ORDER BY pinned DESC, position ASC, created_at DESC')
      .all()
      .map((row) => ({
        id: String(row.id),
        kind: String(row.kind),
        title: String(row.title),
        subtitle: String(row.subtitle),
        value: String(row.value),
        time: String(row.time),
        pinned: Boolean(row.pinned),
        meta: row.meta ? String(row.meta) : undefined,
        imageUrl: row.image_url ? String(row.image_url) : undefined,
      }));

    const todos = this.db
      .prepare('SELECT id, text, done FROM todos ORDER BY created_at ASC')
      .all()
      .map((row) => ({
        id: String(row.id),
        text: String(row.text),
        done: Boolean(row.done),
      }));

    const events = this.db
      .prepare('SELECT id, day_offset, date_key, time, title, place FROM events ORDER BY time ASC, created_at ASC')
      .all()
      .map((row) => ({
        id: String(row.id),
        dayOffset: Number(row.day_offset),
        dateKey: row.date_key ? String(row.date_key) : undefined,
        time: String(row.time),
        title: String(row.title),
        place: row.place ? String(row.place) : undefined,
      }));

    const notifications = this.db
      .prepare('SELECT id, app, title, body, time, read, category, accent, action_label FROM notifications ORDER BY created_at DESC LIMIT 20')
      .all()
      .map((row) => ({
        id: String(row.id),
        app: String(row.app),
        title: String(row.title),
        body: String(row.body),
        time: String(row.time),
        read: Boolean(row.read),
        category: String(row.category),
        accent: row.accent ? String(row.accent) : undefined,
        actionLabel: row.action_label ? String(row.action_label) : undefined,
      }));

    const recentApps = this.db
      .prepare('SELECT id, time, active FROM recent_apps ORDER BY position ASC, updated_at DESC LIMIT 8')
      .all()
      .map((row) => ({
        id: String(row.id),
        time: String(row.time),
        active: Boolean(row.active),
      }));

    const customWallpapers = this.db
      .prepare('SELECT id, title, category, src, object_position, recommended_theme FROM custom_wallpapers ORDER BY created_at DESC LIMIT 20')
      .all()
      .map((row) => ({
        id: String(row.id),
        title: String(row.title),
        category: 'custom',
        src: String(row.src),
        objectPosition: row.object_position ? String(row.object_position) : undefined,
        recommendedTheme: row.recommended_theme ? String(row.recommended_theme) : undefined,
        isCustom: true,
      }));

    return {
      config: this.getConfig(),
      clips,
      todos,
      events,
      notifications,
      recentApps,
      customWallpapers,
      weatherCache: this.getWeatherCache(),
      dbInfo: this.getInfo(),
    };
  }

  togglePinClip(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('UPDATE clips SET pinned = CASE WHEN pinned = 1 THEN 0 ELSE 1 END WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  deleteClip(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('DELETE FROM clips WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  addTodo(id: string, text: string): Record<string, unknown> {
    const cleanId = asStr(id, 120) || `td-${Date.now()}`;
    const cleanText = asStr(text, 240).trim();
    if (!cleanText) throw new Error('Texte de tâche vide.');
    this.db
      .prepare('INSERT INTO todos (id, text, done, created_at) VALUES (?, ?, 0, ?)')
      .run(cleanId, cleanText, Date.now());
    this.touchLastSaved();
    return { id: cleanId, text: cleanText, done: false };
  }

  toggleTodo(id: string, done?: boolean): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    if (typeof done === 'boolean') {
      this.db.prepare('UPDATE todos SET done = ? WHERE id = ?').run(done ? 1 : 0, cleanId);
    } else {
      this.db.prepare('UPDATE todos SET done = CASE WHEN done = 1 THEN 0 ELSE 1 END WHERE id = ?').run(cleanId);
    }
    this.touchLastSaved();
  }

  deleteTodo(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('DELETE FROM todos WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  addEvent(payload: Record<string, unknown>): Record<string, unknown> {
    const id = asStr(payload.id, 120) || `ev-${Date.now()}`;
    const dayOffset = Math.round(asNum(payload.dayOffset, -365, 365, 0));
    const dateKeyRaw = typeof payload.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.dateKey)
      ? payload.dateKey
      : null;
    const time = asStr(payload.time, 16, '12:00');
    const title = asStr(payload.title, 180).trim();
    const place = typeof payload.place === 'string' ? asStr(payload.place, 120).trim() || null : null;
    if (!title) throw new Error('Titre d’événement vide.');

    this.db
      .prepare('INSERT INTO events (id, day_offset, date_key, time, title, place, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, dayOffset, dateKeyRaw, time, title, place, Date.now());
    this.touchLastSaved();
    return {
      id,
      dayOffset,
      dateKey: dateKeyRaw ?? undefined,
      time,
      title,
      place: place ?? undefined,
    };
  }

  deleteEvent(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('DELETE FROM events WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  addNotification(payload: Record<string, unknown>): Record<string, unknown> {
    const id = asStr(payload.id, 120) || `nt-${Date.now()}`;
    const app = asStr(payload.app, 60, 'HomGuyma');
    const title = asStr(payload.title, 160).trim() || 'Notification';
    const body = asStr(payload.body, 500, '');
    const time = asStr(payload.time, 40, 'à l’instant');
    const category = ALLOWED_NOTIF_CATEGORIES.has(String(payload.category)) ? String(payload.category) : 'system';
    const accent = payload.accent && ALLOWED_ACCENTS.has(String(payload.accent)) ? String(payload.accent) : null;
    const actionLabel = typeof payload.actionLabel === 'string' ? asStr(payload.actionLabel, 40).trim() || null : null;
    const read = asBool(payload.read, false);

    this.db
      .prepare(
        'INSERT OR REPLACE INTO notifications (id, app, title, body, time, read, category, accent, action_label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, app, title, body, time, read ? 1 : 0, category, accent, actionLabel, Date.now());

    // Keep latest 20 entries so the local DB stays tidy
    this.db.exec(`
      DELETE FROM notifications WHERE id NOT IN (
        SELECT id FROM notifications ORDER BY created_at DESC LIMIT 20
      )
    `);
    this.touchLastSaved();
    return { id, app, title, body, time, read, category, accent: accent ?? undefined, actionLabel: actionLabel ?? undefined };
  }

  markNotificationRead(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  markAllNotificationsRead(): void {
    this.db.prepare('UPDATE notifications SET read = 1').run();
    this.touchLastSaved();
  }

  deleteNotification(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('DELETE FROM notifications WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  clearNotifications(): void {
    this.db.prepare('DELETE FROM notifications').run();
    this.touchLastSaved();
  }

  saveRecentApps(items: unknown): void {
    if (!Array.isArray(items)) return;
    const clean = items
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .filter((item) => ALLOWED_APPS.has(String(item.id)))
      .slice(0, 8);

    const nowMs = Date.now();
    this.runInTransaction(() => {
      this.db.prepare('DELETE FROM recent_apps').run();
      const stmt = this.db.prepare(
        'INSERT INTO recent_apps (id, time, active, position, updated_at) VALUES (?, ?, ?, ?, ?)'
      );
      clean.forEach((item, idx) => {
        stmt.run(String(item.id), asStr(item.time, 40, 'à l’instant'), item.active ? 1 : 0, idx, nowMs - idx);
      });
    });
    this.touchLastSaved();
  }

  addCustomWallpaper(payload: Record<string, unknown>): Record<string, unknown> {
    const id = asStr(payload.id, 120) || `custom-${Date.now()}`;
    const title = asStr(payload.title, 100).trim() || 'Fond personnel';
    const src = payload.src;
    if (!isSafeImageSrc(src)) {
      throw new Error('Format d’image non pris en charge.');
    }
    const objectPosition = typeof payload.objectPosition === 'string' ? asStr(payload.objectPosition, 40) : null;
    const recommendedTheme =
      payload.recommendedTheme && ALLOWED_THEMES.has(String(payload.recommendedTheme))
        ? String(payload.recommendedTheme)
        : null;

    this.db
      .prepare(
        'INSERT OR REPLACE INTO custom_wallpapers (id, title, category, src, object_position, recommended_theme, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, title, 'custom', src, objectPosition, recommendedTheme, Date.now());

    // Cap at 20 custom wallpapers (much higher than localStorage!)
    this.db.exec(`
      DELETE FROM custom_wallpapers WHERE id NOT IN (
        SELECT id FROM custom_wallpapers ORDER BY created_at DESC LIMIT 20
      )
    `);
    this.touchLastSaved();
    return {
      id,
      title,
      category: 'custom',
      src,
      objectPosition: objectPosition ?? undefined,
      recommendedTheme: recommendedTheme ?? undefined,
      isCustom: true,
    };
  }

  deleteCustomWallpaper(id: string): void {
    const cleanId = asStr(id, 120);
    if (!cleanId) return;
    this.db.prepare('DELETE FROM custom_wallpapers WHERE id = ?').run(cleanId);
    this.touchLastSaved();
  }

  replaceAllState(payload: unknown): FullDbState {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Données de sauvegarde invalides.');
    }
    const data = payload as Record<string, unknown>;
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    this.runInTransaction(() => {
      if (data.config && typeof data.config === 'object') {
        const sanitized = sanitizeConfig(data.config, DEFAULT_CONFIG);
        this.db
          .prepare('INSERT INTO config (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
          .run(JSON.stringify(sanitized), nowIso);
      }

      if (Array.isArray(data.clips)) {
        this.db.prepare('DELETE FROM clips').run();
        const stmt = this.db.prepare(`
          INSERT OR REPLACE INTO clips (id, kind, title, subtitle, value, time, pinned, meta, image_url, position, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        data.clips.slice(0, 100).forEach((raw, idx) => {
          if (!raw || typeof raw !== 'object') return;
          const item = raw as Record<string, unknown>;
          const kind = ALLOWED_CLIP_KINDS.has(String(item.kind)) ? String(item.kind) : 'text';
          const imageUrl = isSafeImageSrc(item.imageUrl) ? item.imageUrl : null;
          stmt.run(
            asStr(item.id, 120) || `c-${idx}-${nowMs}`,
            kind,
            asStr(item.title, 200, 'Élément'),
            asStr(item.subtitle, 160, ''),
            asStr(item.value, 5000, ''),
            asStr(item.time, 40, 'à l’instant'),
            item.pinned ? 1 : 0,
            typeof item.meta === 'string' ? asStr(item.meta, 120) : null,
            imageUrl,
            idx,
            nowMs - idx
          );
        });
      }

      if (Array.isArray(data.todos)) {
        this.db.prepare('DELETE FROM todos').run();
        const stmt = this.db.prepare('INSERT OR REPLACE INTO todos (id, text, done, created_at) VALUES (?, ?, ?, ?)');
        data.todos.slice(0, 200).forEach((raw, idx) => {
          if (!raw || typeof raw !== 'object') return;
          const item = raw as Record<string, unknown>;
          const text = asStr(item.text, 240).trim();
          if (!text) return;
          stmt.run(asStr(item.id, 120) || `td-${idx}-${nowMs}`, text, item.done ? 1 : 0, nowMs + idx);
        });
      }

      if (Array.isArray(data.events)) {
        this.db.prepare('DELETE FROM events').run();
        const stmt = this.db.prepare(
          'INSERT OR REPLACE INTO events (id, day_offset, date_key, time, title, place, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        data.events.slice(0, 500).forEach((raw, idx) => {
          if (!raw || typeof raw !== 'object') return;
          const item = raw as Record<string, unknown>;
          const title = asStr(item.title, 180).trim();
          if (!title) return;
          const dateKey =
            typeof item.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey)
              ? item.dateKey
              : null;
          stmt.run(
            asStr(item.id, 120) || `ev-${idx}-${nowMs}`,
            Math.round(asNum(item.dayOffset, -365, 365, 0)),
            dateKey,
            asStr(item.time, 16, '12:00'),
            title,
            typeof item.place === 'string' ? asStr(item.place, 120) || null : null,
            nowMs + idx
          );
        });
      }

      if (Array.isArray(data.notifications)) {
        this.db.prepare('DELETE FROM notifications').run();
        const stmt = this.db.prepare(
          'INSERT OR REPLACE INTO notifications (id, app, title, body, time, read, category, accent, action_label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        data.notifications.slice(0, 20).forEach((raw, idx) => {
          if (!raw || typeof raw !== 'object') return;
          const item = raw as Record<string, unknown>;
          const category = ALLOWED_NOTIF_CATEGORIES.has(String(item.category)) ? String(item.category) : 'system';
          const accent = item.accent && ALLOWED_ACCENTS.has(String(item.accent)) ? String(item.accent) : null;
          stmt.run(
            asStr(item.id, 120) || `nt-${idx}-${nowMs}`,
            asStr(item.app, 60, 'HomGuyma'),
            asStr(item.title, 160, 'Notification'),
            asStr(item.body, 500, ''),
            asStr(item.time, 40, 'à l’instant'),
            item.read ? 1 : 0,
            category,
            accent,
            typeof item.actionLabel === 'string' ? asStr(item.actionLabel, 40) || null : null,
            nowMs - idx * 1000
          );
        });
      }

      if (Array.isArray(data.recentApps)) {
        this.db.prepare('DELETE FROM recent_apps').run();
        const stmt = this.db.prepare(
          'INSERT OR REPLACE INTO recent_apps (id, time, active, position, updated_at) VALUES (?, ?, ?, ?, ?)'
        );
        data.recentApps
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .filter((item) => ALLOWED_APPS.has(String(item.id)))
          .slice(0, 8)
          .forEach((item, idx) => {
            stmt.run(String(item.id), asStr(item.time, 40, 'à l’instant'), item.active ? 1 : 0, idx, nowMs - idx);
          });
      }

      if (Array.isArray(data.customWallpapers)) {
        this.db.prepare('DELETE FROM custom_wallpapers').run();
        const stmt = this.db.prepare(
          'INSERT OR REPLACE INTO custom_wallpapers (id, title, category, src, object_position, recommended_theme, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        data.customWallpapers.slice(0, 20).forEach((raw, idx) => {
          if (!raw || typeof raw !== 'object') return;
          const item = raw as Record<string, unknown>;
          if (!isSafeImageSrc(item.src)) return;
          stmt.run(
            asStr(item.id, 120) || `custom-${idx}-${nowMs}`,
            asStr(item.title, 100, 'Fond personnel'),
            'custom',
            item.src,
            typeof item.objectPosition === 'string' ? asStr(item.objectPosition, 40) : null,
            item.recommendedTheme && ALLOWED_THEMES.has(String(item.recommendedTheme))
              ? String(item.recommendedTheme)
              : null,
            nowMs - idx
          );
        });
      }

      this.touchLastSaved();
    });

    return this.getFullState();
  }

  resetDefaults(): FullDbState {
    const nextConfig = { ...DEFAULT_CONFIG, onboardingCompleted: true };
    const nowIso = new Date().toISOString();
    this.runInTransaction(() => {
      this.db
        .prepare('INSERT INTO config (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
        .run(JSON.stringify(nextConfig), nowIso);
      this.db.prepare('DELETE FROM custom_wallpapers').run();
      this.touchLastSaved();
    });
    return this.getFullState();
  }

  async createConsistentBackupFile(): Promise<string> {
    const backupName = `homguy-backup-${Date.now()}.db.tmp`;
    const targetPath = resolveSafeDataPath(backupName);
    await backup(this.db, targetPath);
    return targetPath;
  }
}

export const homguyDb = new HomGuyDatabase();
