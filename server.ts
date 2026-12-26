import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { homguyDb } from './server/database.ts';
import { getSystemSnapshot, startSystemTelemetry } from './server/system.ts';

// Directory of this module, safe in ESM (tsx dev) and in the esbuild CJS bundle.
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

export interface ServerOptions {
  port?: number;
  host?: string;
  /**
   * Platform features of the desktop launcher (start with Windows, open real
   * applications). Injected by the Electron main process; absent in the web/dev
   * version, which then reports them as unsupported.
   */
  launcher?: LauncherBridge;
}

export interface RunningServer {
  server: ReturnType<import('express').Express['listen']>;
  port: number;
}

export interface LauncherStatus {
  supported: boolean;
  mode: 'installed' | 'portable' | 'development';
  /** true when HomGuyma's own "Run" entry exists for the current Windows user. */
  openAtLogin: boolean | null;
  /** true only if Windows will really launch the app (entry not disabled in Task Manager). */
  executableWillLaunchAtLogin: boolean | null;
  targetPath: string | null;
}

export interface LaunchResult {
  ok: boolean;
  id: string;
  name: string;
  error?: string;
}

export interface LauncherBridge {
  status(): LauncherStatus;
  setLaunchAtLogin(open: boolean): LauncherStatus;
  launchApp(id: string): Promise<LaunchResult>;
  /** Opens the default browser on a web search for the user's text. */
  searchWeb(query: string): Promise<LaunchResult>;
}

async function startServer(options: ServerOptions = {}): Promise<RunningServer> {
  // Port 0 = random free port (used by the desktop app); unset/invalid → 3000 (web dev default).
  const rawPort = options.port ?? process.env.PORT;
  const parsedPort = rawPort === undefined || rawPort === null ? NaN : Number(rawPort);
  const PORT = Number.isFinite(parsedPort) ? parsedPort : 3000;
  const HOST = options.host || '0.0.0.0';
  const isProd = process.env.NODE_ENV === 'production';
  const launcher = options.launcher;

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  if (HOST === '127.0.0.1') {
    // Desktop mode only serves the embedded window. A request that arrives under
    // another host name comes from a rebinding domain, not from HomGuyma, and
    // must not reach the local API (it can start applications).
    app.use('/api', (req, res, next) => {
      const hostname = String(req.hostname || '').toLowerCase();
      if (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1') {
        next();
        return;
      }
      res.status(403).json({ error: 'Requête locale refusée.' });
    });
  }

  // Real host telemetry for the desktop widgets (CPU, RAM, disk, network, user).
  startSystemTelemetry();
  app.get('/api/system', async (_req, res) => {
    try {
      res.json(await getSystemSnapshot());
    } catch {
      res.status(500).json({ error: 'Impossible de lire les informations système.' });
    }
  });

  // ---- Launcher features (Electron main process) ----
  app.get('/api/app/launcher', (_req, res) => {
    try {
      res.json(launcher ? launcher.status() : ({ supported: false, mode: 'development', openAtLogin: null, executableWillLaunchAtLogin: null, targetPath: null } as LauncherStatus));
    } catch {
      res.status(500).json({ error: 'Impossible de lire le démarrage automatique.' });
    }
  });

  app.put('/api/app/launcher', (req, res) => {
    if (!launcher) {
      res.status(409).json({ error: 'Démarrage automatique disponible dans l’application Windows HomGuyma.' });
      return;
    }
    const open = req.body?.openAtLogin;
    if (typeof open !== 'boolean') {
      res.status(400).json({ error: 'Valeur de démarrage automatique invalide.' });
      return;
    }
    try {
      // The bridge applies the change to Windows and remembers the choice itself.
      res.json(launcher.setLaunchAtLogin(open));
    } catch {
      res.status(500).json({ error: 'Impossible de modifier le démarrage automatique.' });
    }
  });

  app.post('/api/apps/launch', async (req, res) => {
    const id = typeof req.body?.id === 'string' ? String(req.body.id) : '';
    if (!launcher) {
      res.status(409).json({ error: 'Ouverture des applications disponible dans l’application Windows HomGuyma.' });
      return;
    }
    if (!/^[a-z]{1,24}$/.test(id)) {
      res.status(400).json({ error: 'Application inconnue.' });
      return;
    }
    try {
      const result = await launcher.launchApp(id);
      res.status(result.ok ? 200 : 502).json(result);
    } catch {
      res.status(500).json({ error: 'Impossible d’ouvrir l’application.' });
    }
  });

  // Web search from the start menu: the text goes to the default browser only
  // (URL-encoded as the query of a fixed search address), never to this server.
  app.post('/api/apps/search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 200) {
      res.status(400).json({ error: 'Recherche vide ou trop longue.' });
      return;
    }
    if (!launcher) {
      res.status(409).json({ error: 'Recherche web disponible dans l’application Windows HomGuyma.' });
      return;
    }
    try {
      const result = await launcher.searchWeb(query);
      res.status(result.ok ? 200 : 502).json(result);
    } catch {
      res.status(500).json({ error: 'Impossible d’ouvrir la recherche web.' });
    }
  });

  // Local SQLite REST API (same-origin, zero cloud dependencies)
  app.get('/api/db/state', (_req, res) => {
    try {
      res.json(homguyDb.getFullState());
    } catch {
      res.status(500).json({ error: 'Erreur de lecture SQLite.' });
    }
  });

  app.get('/api/db/info', (_req, res) => {
    try {
      res.json(homguyDb.getInfo());
    } catch {
      res.status(500).json({ error: 'Impossible de lire les infos SQLite.' });
    }
  });

  app.put('/api/db/config', (req, res) => {
    try {
      const config = homguyDb.updateConfig(req.body);
      res.json({ config, dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Configuration invalide.' });
    }
  });

  app.put('/api/db/weather-cache', (req, res) => {
    try {
      homguyDb.setWeatherCache(req.body);
      res.json({ ok: true });
    } catch {
      res.status(400).json({ error: 'Cache météo invalide.' });
    }
  });

  app.patch('/api/db/clips/:id/pin', (req, res) => {
    try {
      homguyDb.togglePinClip(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de modifier l’épingle.' });
    }
  });

  app.delete('/api/db/clips/:id', (req, res) => {
    try {
      homguyDb.deleteClip(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de supprimer l’élément.' });
    }
  });

  app.post('/api/db/todos', (req, res) => {
    try {
      const item = homguyDb.addTodo(String(req.body?.id || ''), String(req.body?.text || ''));
      res.status(201).json({ item, dbInfo: homguyDb.getInfo() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Tâche invalide.' });
    }
  });

  app.patch('/api/db/todos/:id', (req, res) => {
    try {
      const done = typeof req.body?.done === 'boolean' ? req.body.done : undefined;
      homguyDb.toggleTodo(req.params.id, done);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de mettre à jour la tâche.' });
    }
  });

  app.delete('/api/db/todos/:id', (req, res) => {
    try {
      homguyDb.deleteTodo(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de supprimer la tâche.' });
    }
  });

  app.post('/api/db/events', (req, res) => {
    try {
      const item = homguyDb.addEvent((req.body || {}) as Record<string, unknown>);
      res.status(201).json({ item, dbInfo: homguyDb.getInfo() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Événement invalide.' });
    }
  });

  app.delete('/api/db/events/:id', (req, res) => {
    try {
      homguyDb.deleteEvent(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de supprimer l’événement.' });
    }
  });

  app.post('/api/db/notifications', (req, res) => {
    try {
      const item = homguyDb.addNotification((req.body || {}) as Record<string, unknown>);
      res.status(201).json({ item, dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Notification invalide.' });
    }
  });

  app.post('/api/db/notifications/mark-all-read', (_req, res) => {
    try {
      homguyDb.markAllNotificationsRead();
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(500).json({ error: 'Erreur SQLite.' });
    }
  });

  app.patch('/api/db/notifications/:id/read', (req, res) => {
    try {
      homguyDb.markNotificationRead(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Erreur SQLite.' });
    }
  });

  app.delete('/api/db/notifications/:id', (req, res) => {
    try {
      homguyDb.deleteNotification(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Erreur SQLite.' });
    }
  });

  app.delete('/api/db/notifications', (_req, res) => {
    try {
      homguyDb.clearNotifications();
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(500).json({ error: 'Erreur SQLite.' });
    }
  });

  app.put('/api/db/recent-apps', (req, res) => {
    try {
      homguyDb.saveRecentApps(req.body?.items);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Liste d’applications invalide.' });
    }
  });

  app.post('/api/db/wallpapers', (req, res) => {
    try {
      const item = homguyDb.addCustomWallpaper((req.body || {}) as Record<string, unknown>);
      res.status(201).json({ item, dbInfo: homguyDb.getInfo() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Image invalide.' });
    }
  });

  app.delete('/api/db/wallpapers/:id', (req, res) => {
    try {
      homguyDb.deleteCustomWallpaper(req.params.id);
      res.json({ dbInfo: homguyDb.getInfo() });
    } catch {
      res.status(400).json({ error: 'Impossible de supprimer le fond.' });
    }
  });

  app.get('/api/db/export-sqlite', async (_req, res) => {
    let tempPath: string | null = null;
    try {
      tempPath = await homguyDb.createConsistentBackupFile();
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/x-sqlite3');
      res.setHeader('Content-Disposition', `attachment; filename="homguy-${dateStr}.db"`);
      res.sendFile(tempPath, () => {
        if (tempPath && fs.existsSync(tempPath)) {
          fs.unlink(tempPath, () => {});
        }
      });
    } catch {
      if (tempPath && fs.existsSync(tempPath)) {
        fs.unlink(tempPath, () => {});
      }
      res.status(500).json({ error: 'Impossible de créer la sauvegarde SQLite.' });
    }
  });

  app.get('/api/db/export-json', (_req, res) => {
    try {
      const state = homguyDb.getFullState();
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="homguy-sauvegarde-${dateStr}.json"`);
      res.send(
        JSON.stringify(
          {
            config: state.config,
            clips: state.clips,
            todos: state.todos,
            events: state.events,
            notifications: state.notifications,
            recentApps: state.recentApps,
            customWallpapers: state.customWallpapers,
          },
          null,
          2
        )
      );
    } catch {
      res.status(500).json({ error: 'Impossible d’exporter le JSON.' });
    }
  });

  app.post('/api/db/import-json', (req, res) => {
    try {
      const state = homguyDb.replaceAllState(req.body);
      res.json(state);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Sauvegarde invalide.' });
    }
  });

  app.post('/api/db/reset', (_req, res) => {
    try {
      const state = homguyDb.resetDefaults();
      res.json(state);
    } catch {
      res.status(500).json({ error: 'Impossible de réinitialiser SQLite.' });
    }
  });

  // Return 404 JSON for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Route API introuvable.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Built renderer files. The Electron bundle overrides this via HOMGUY_DIST_DIR
    // because __dirname there is dist-electron/, not the project root.
    const distDir = process.env.HOMGUY_DIST_DIR
      ? path.resolve(process.env.HOMGUY_DIST_DIR)
      : path.resolve(moduleDir(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, HOST);
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const realPort = (server.address() as { port: number }).port;
  console.log(`HomGuyma server listening on http://${HOST}:${realPort} (SQLite: ${process.env.HOMGUY_DATA_DIR || 'data'}/homguy.db, mode: ${isProd ? 'production' : 'development'})`);
  return { server, port: realPort };
}

// Auto-start only when this file is the entry point (npm run dev / start).
// The Electron desktop app imports startServer() instead and controls port/host.
function isDirectRun(): boolean {
  try {
    const u = (import.meta as unknown as { url?: string }).url;
    if (typeof u === 'string' && u && process.argv[1]) {
      return u === new URL(`file://${path.resolve(process.argv[1]).replace(/\\/g, '/')}`).href;
    }
  } catch {
    // import.meta unavailable (CJS bundle): never auto-start there
  }
  return false;
}

if (isDirectRun()) {
  startServer().catch((err) => {
    console.error('Failed to start HomGuyma server:', err);
    process.exit(1);
  });
}

export { startServer };
