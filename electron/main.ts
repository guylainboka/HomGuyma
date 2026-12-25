// HomGuyma Desktop — Electron main process.
// Embeds the same Express + SQLite server as the web version and shows it in a native window.
import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';

// ---- Environment for the embedded server (MUST be set before importing server code) ----
// In the packaged app, writable data lives in the per-user app data folder (%APPDATA%/HomGuyma).
process.env.HOMGUY_DATA_DIR = app.isPackaged
  ? path.join(app.getPath('userData'), 'data')
  : path.resolve(__dirname, '..', 'data');
process.env.NODE_ENV = app.isPackaged ? 'production' : process.env.NODE_ENV || 'development';
// Where the built renderer (vite dist/) lives, relative to this bundle.
process.env.HOMGUY_DIST_DIR = path.resolve(__dirname, '..', 'dist');
// Desktop builds bind to localhost only; override with HOMGUY_PORT for debugging.
process.env.HOMGUY_PORT = process.env.HOMGUY_PORT || '0';

function createWindow(port: number): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0a0a12',
    autoHideMenuBar: true,
    title: 'HomGuyma',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  // Open external links (weather sources, etc.) in the system browser, never in the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return { action: 'allow' };
    }
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  win.once('ready-to-show', () => win.show());
  win.loadURL(`http://127.0.0.1:${port}/`);
  return win;
}

async function bootstrap(): Promise<void> {
  // Import after env vars are set so the SQLite layer resolves the right data folder.
  const { startServer } = await import('../server');

  const { server, port } = await startServer({
    port: Number(process.env.HOMGUY_PORT) || 0,
    host: '127.0.0.1',
  });
  server.on('close', () => app.quit());
  createWindow(port);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(port);
  });
}

// One instance only: launching the exe twice focuses the existing window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(bootstrap).catch((err) => {
    console.error('HomGuyma failed to start:', err);
    app.quit();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  // Keep the dev console honest about unhandled errors.
  process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
}
