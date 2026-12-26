import {
  LaunchResult,
  LauncherStatus,
  LocalDbInfo,
  SmoothAgendaEvent,
  SmoothAppId,
  SmoothConfig,
  SmoothNotification,
  SmoothTodo,
  StashClipItem,
  WallpaperItem,
} from '../types/smooth';
import type { RecentAppEntry } from '../components/smooth/RecentAppsDrawer';
import type { LiveWeatherData } from './weather';

export interface SqliteStatePayload {
  config: SmoothConfig;
  clips: StashClipItem[];
  todos: SmoothTodo[];
  events: SmoothAgendaEvent[];
  notifications: SmoothNotification[];
  recentApps: RecentAppEntry[];
  customWallpapers: WallpaperItem[];
  weatherCache: LiveWeatherData | null;
  dbInfo: LocalDbInfo;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = 'Erreur de la base SQLite locale.';
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody?.error) msg = errBody.error;
    } catch {
      // Ignore parse errors
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const localDb = {
  loadState(): Promise<SqliteStatePayload> {
    return requestJson<SqliteStatePayload>('/api/db/state');
  },

  /** "Start with Windows": reported as unsupported outside the Windows app. */
  getLauncher(): Promise<LauncherStatus> {
    return requestJson<LauncherStatus>('/api/app/launcher');
  },

  setLauncher(openAtLogin: boolean): Promise<LauncherStatus> {
    return requestJson('/api/app/launcher', {
      method: 'PUT',
      body: JSON.stringify({ openAtLogin }),
    });
  },

  /** Opens the real Windows application behind a dock icon. */
  async launchApp(id: SmoothAppId): Promise<LaunchResult> {
    const res = await fetch('/api/apps/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    // A failed launch answers 502 with { ok: false, error }: a result, not a network error.
    const body = (await res.json().catch(() => null)) as Partial<LaunchResult> | null;
    if (!body) throw new Error('Impossible d’ouvrir l’application.');
    return { ok: Boolean(body.ok), id, name: body.name || id, error: body.error };
  },

  /** Opens the default browser on a web search (Windows application only). */
  async searchWeb(query: string): Promise<LaunchResult> {
    const res = await fetch('/api/apps/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const body = (await res.json().catch(() => null)) as Partial<LaunchResult> | null;
    if (!body) throw new Error('Impossible de lancer la recherche web.');
    return {
      ok: Boolean(body.ok),
      id: body.id || 'web-search',
      name: body.name || 'Recherche web',
      error: body.error,
    };
  },

  getInfo(): Promise<LocalDbInfo> {
    return requestJson<LocalDbInfo>('/api/db/info');
  },

  saveConfig(config: SmoothConfig): Promise<{ config: SmoothConfig; dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  saveWeatherCache(weather: LiveWeatherData): Promise<{ ok: boolean }> {
    return requestJson('/api/db/weather-cache', {
      method: 'PUT',
      body: JSON.stringify(weather),
    });
  },

  togglePinClip(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/clips/${encodeURIComponent(id)}/pin`, {
      method: 'PATCH',
    });
  },

  deleteClip(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/clips/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  addTodo(todo: SmoothTodo): Promise<{ item: SmoothTodo; dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/todos', {
      method: 'POST',
      body: JSON.stringify(todo),
    });
  },

  toggleTodo(id: string, done: boolean): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/todos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ done }),
    });
  },

  deleteTodo(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/todos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  addEvent(event: SmoothAgendaEvent): Promise<{ item: SmoothAgendaEvent; dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  },

  deleteEvent(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  addNotification(entry: SmoothNotification): Promise<{ item: SmoothNotification; dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/notifications', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  markNotificationRead(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead(): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/notifications/mark-all-read', {
      method: 'POST',
    });
  },

  deleteNotification(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/notifications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  clearNotifications(): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/notifications', {
      method: 'DELETE',
    });
  },

  saveRecentApps(items: RecentAppEntry[]): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/recent-apps', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
  },

  addCustomWallpaper(item: WallpaperItem): Promise<{ item: WallpaperItem; dbInfo: LocalDbInfo }> {
    return requestJson('/api/db/wallpapers', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  deleteCustomWallpaper(id: string): Promise<{ dbInfo: LocalDbInfo }> {
    return requestJson(`/api/db/wallpapers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  importJson(payload: unknown): Promise<SqliteStatePayload> {
    return requestJson<SqliteStatePayload>('/api/db/import-json', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reset(): Promise<SqliteStatePayload> {
    return requestJson<SqliteStatePayload>('/api/db/reset', {
      method: 'POST',
    });
  },

  async downloadFile(endpoint: string, fallbackName: string): Promise<void> {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error('Échec de l’export local.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const match = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/);
    a.download = match?.[1] || fallbackName;
    a.click();
    URL.revokeObjectURL(url);
  },
};
