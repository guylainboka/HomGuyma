import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { homguyDb } from './server/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomGuy local server listening on http://localhost:${PORT} (SQLite: data/homguy.db)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HomGuy server:', err);
  process.exit(1);
});
