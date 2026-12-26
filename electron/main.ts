// HomGuyma Desktop — Electron main process.
// HomGuyma is a launcher: after a single installation it starts with the Windows
// session and stays resident in the notification area. This process embeds the
// same Express + SQLite server as the web version and shows the shell in a native window.
import { app, BrowserWindow, Menu, nativeImage, shell, Tray } from 'electron';
import type { NativeImage } from 'electron';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { LaunchPreferenceStore } from './launcher.ts';
import type { LaunchResult, LauncherBridge, LauncherStatus, RunningServer } from '../server.ts';

// `electron . --smoke-test` (or the packaged exe with the same flag) boots the
// real application, checks it end to end and exits with 0 on success. CI runs it
// on a Windows runner; in this mode nothing is registered and nothing is left behind.
const SMOKE_TEST = process.argv.includes('--smoke-test');

// ---- Environment for the embedded server (MUST be set before importing server code) ----
// In the packaged app, writable data lives in the per-user app data folder (%APPDATA%/HomGuyma).
process.env.HOMGUY_DATA_DIR = app.isPackaged
  ? path.join(app.getPath('userData'), 'data')
  : process.env.HOMGUY_DATA_DIR || path.resolve(__dirname, '..', 'data');
process.env.NODE_ENV = app.isPackaged ? 'production' : process.env.NODE_ENV || 'development';
// Where the built renderer (vite dist/) lives, relative to this bundle.
process.env.HOMGUY_DIST_DIR = path.resolve(__dirname, '..', 'dist');
// Desktop builds bind to localhost only; override with HOMGUY_PORT for debugging.
process.env.HOMGUY_PORT = process.env.HOMGUY_PORT || '0';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
// Without a tray icon (icon missing, unsupported desktop) the close button really quits.
let trayAvailable = false;
let quitting = false;
let smokeDone = false;
let serverPort = 0;
let launcherBridge: LauncherBridge | null = null;
let launchStore: LaunchPreferenceStore | null = null;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

/** Set once the application (or the Windows session) is really ending. */
function markQuitting(): void {
  quitting = true;
}

// ---- Window ----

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
      sandbox: true,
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

  win.webContents.on('render-process-gone', (_event, details) => {
    console.error(`HomGuyma: renderer gone (${details.reason}, exit code ${details.exitCode}).`);
  });

  win.once('ready-to-show', () => win.show());

  // Windows is shutting down or the user logs off: let the window close instead of
  // hiding it (a hidden window would keep the session from ending cleanly).
  win.on('query-session-end', markQuitting);
  win.on('session-end', markQuitting);

  if (trayAvailable) {
    // Launcher behaviour: the close button only hides the window. HomGuyma keeps
    // running in the notification area until "Quitter", a Windows shutdown or logoff.
    win.on('close', (event) => {
      if (!quitting) {
        event.preventDefault();
        win.hide();
      }
    });
  }

  void win.loadURL(`http://127.0.0.1:${port}/`);
  return win;
}

function showMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createWindow(serverPort);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

// ---- Notification area (tray) ----

function trayIcon(): NativeImage | null {
  // Packaged: build/ ships in extraResources. Development: source tree. Windows decodes
  // the .ico (16 and 32 px frames); elsewhere only the PNG is decodable, so it is
  // downscaled to the tray size.
  const base = app.isPackaged
    ? path.join(process.resourcesPath, 'build')
    : path.resolve(__dirname, '..', 'build');
  for (const file of ['icon.ico', 'icon.png']) {
    try {
      const iconPath = path.join(base, file);
      if (!fs.existsSync(iconPath)) continue;
      const image = nativeImage.createFromPath(iconPath);
      if (image.isEmpty()) continue;
      return file.endsWith('.png') ? image.resize({ width: 16, height: 16 }) : image;
    } catch {
      // try the next candidate
    }
  }
  return null;
}

function wantsLaunchAtLogin(): boolean {
  const status = launcherBridge?.status();
  return Boolean(status?.executableWillLaunchAtLogin ?? status?.openAtLogin);
}

function trayMenu(): Menu {
  const status = launcherBridge?.status();
  return Menu.buildFromTemplate([
    { label: 'Ouvrir HomGuyma', click: showMainWindow },
    { type: 'separator' },
    {
      label: 'Démarrer avec Windows',
      type: 'checkbox',
      checked: wantsLaunchAtLogin(),
      enabled: Boolean(status?.supported),
      click: () => toggleLaunchAtLogin(),
    },
    { type: 'separator' },
    { label: 'Quitter HomGuyma', click: () => app.quit() },
  ]);
}

function createTray(): void {
  if (tray) return;
  if (process.platform !== 'win32' && !app.isPackaged && !SMOKE_TEST) return;
  try {
    const image = trayIcon();
    if (!image) throw new Error('icône de notification introuvable');
    tray = new Tray(image);
    tray.setToolTip('HomGuyma — clic : ouvrir · clic droit : options');
    tray.setIgnoreDoubleClickEvents(true);
    tray.on('click', () => showMainWindow());
    tray.setContextMenu(trayMenu());
    trayAvailable = true;
  } catch (err) {
    // Never leave an invisible process: without its tray icon, closing the window quits.
    tray = null;
    trayAvailable = false;
    console.error('HomGuyma: tray icon unavailable, closing the window will quit —', err);
  }
}

function toggleLaunchAtLogin(): void {
  if (!launcherBridge) return;
  try {
    launcherBridge.setLaunchAtLogin(!wantsLaunchAtLogin());
  } catch (err) {
    console.error('HomGuyma: cannot change "start with Windows" —', err);
  }
  tray?.setContextMenu(trayMenu());
}

// ---- Smoke test (CI) ----

interface JsonResponse {
  status: number;
  json: unknown;
}

function request(
  port: number,
  method: string,
  pathname: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<JsonResponse> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? null : JSON.stringify(body);
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        method,
        path: pathname,
        headers: {
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}),
          ...(headers || {}),
        },
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json: unknown = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = raw;
          }
          resolve({ status: res.statusCode ?? 0, json });
        });
      },
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function waitPageLoaded(win: BrowserWindow, timeoutMs: number): Promise<void> {
  if (!win.webContents.isLoading()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout while loading the page')), timeoutMs);
    win.webContents.once('did-finish-load', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function runSmokeTest(port: number): Promise<void> {
  const report: Record<string, unknown> = { ok: false, platform: process.platform, packaged: app.isPackaged };
  const steps: string[] = [];
  const step = (name: string) => steps.push(name);
  try {
    const win = mainWindow;
    if (!win) throw new Error('no window');
    await waitPageLoaded(win, 60_000);
    if (!win.webContents.getURL().startsWith(`http://127.0.0.1:${port}/`)) {
      throw new Error(`unexpected page url ${win.webContents.getURL()}`);
    }
    step('window');

    const system = await request(port, 'GET', '/api/system');
    if (system.status !== 200 || !(system.json as { cpu?: unknown })?.cpu) throw new Error('GET /api/system');
    const state = await request(port, 'GET', '/api/db/state');
    if (state.status !== 200) throw new Error('GET /api/db/state');
    step('api');

    // Every accent and the custom colour must survive a save + reload.
    const before = (state.json as { config: Record<string, unknown> }).config;
    const saved = await request(port, 'PUT', '/api/db/config', { accent: 'fuchsia', accentCustomHex: '#12AB34' });
    const reread = (await request(port, 'GET', '/api/db/state')).json as { config: Record<string, unknown> };
    if (saved.status !== 200 || reread.config.accent !== 'fuchsia' || reread.config.accentCustomHex !== '#12ab34') {
      throw new Error('accent not persisted');
    }
    await request(port, 'PUT', '/api/db/config', before);
    step('accent-persisted');

    // "Start with Windows" choice survives a full-config save and a reset.
    if (launchStore) {
      const previous = launchStore.read();
      launchStore.write(true);
      await request(port, 'PUT', '/api/db/config', before);
      const kept = launchStore.read();
      launchStore.write(previous);
      if (kept !== true) throw new Error('start-with-Windows choice overwritten');
    }
    step('launch-preference');

    const launcher = await request(port, 'GET', '/api/app/launcher');
    if (launcher.status !== 200 || typeof (launcher.json as LauncherStatus)?.supported !== 'boolean') {
      throw new Error('GET /api/app/launcher');
    }
    const badLaunch = await request(port, 'POST', '/api/apps/launch', { id: 'notepad.exe' });
    if (badLaunch.status !== 400) throw new Error('launch id must be validated');
    const rebinding = await request(port, 'GET', '/api/db/info', undefined, { Host: 'rebind.example:80' });
    if (rebinding.status !== 403) throw new Error('non-local Host header must be refused');
    step('launcher-api');

    // Web search from the start menu: validation always, the real default-browser
    // opening only where the launcher is supported (CI sets HOMGUYMA_SMOKE_LAUNCH=1).
    const searchEmpty = await request(port, 'POST', '/api/apps/search', { query: '   ' });
    if (searchEmpty.status !== 400) throw new Error('empty web search must be refused');
    if (process.env.HOMGUYMA_SMOKE_LAUNCH === '1' && (launcher.json as LauncherStatus).supported) {
      const search = await request(port, 'POST', '/api/apps/search', { query: 'HomGuyma launcher Windows' });
      if (search.status !== 200 || !(search.json as LaunchResult | null)?.ok) {
        throw new Error(`web search ${JSON.stringify(search.json)}`);
      }
      step('real-web-search');
    }

    const status = launcher.json as LauncherStatus;
    if (status.supported) {
      // Real registration on Windows (packaged build only): turn the entry on, read it
      // back, turn it off, then restore exactly the state found before the test.
      const previousChoice = launchStore?.read() ?? null;
      // Windows does not always report the entry under openAtLogin when the registered
      // file is not the running executable (portable build): either flag means registered.
      const registered = (s: { openAtLogin?: boolean | null; executableWillLaunchAtLogin?: boolean | null } | null | undefined) =>
        Boolean(s?.openAtLogin || s?.executableWillLaunchAtLogin);
      const wasRegistered = registered(status);
      const on = (await request(port, 'PUT', '/api/app/launcher', { openAtLogin: true })).json as LauncherStatus | null;
      const off = (await request(port, 'PUT', '/api/app/launcher', { openAtLogin: false })).json as LauncherStatus | null;
      await request(port, 'PUT', '/api/app/launcher', { openAtLogin: wasRegistered });
      launchStore?.write(previousChoice);
      if (!registered(on) || registered(off)) {
        throw new Error(`start with Windows registration ${JSON.stringify({ on, off })}`);
      }
      step('autostart-register-unregister');
    }

    // Closing the window keeps the application resident (no quit requested).
    let quitRequested = false;
    app.once('before-quit', () => {
      quitRequested = true;
    });
    win.close();
    await sleep(400);
    if (win.isDestroyed() || win.isVisible()) throw new Error('window must be hidden, not destroyed');
    if (quitRequested) throw new Error('closing the window must not quit the launcher');
    showMainWindow();
    await sleep(400);
    if (mainWindow !== win || !win.isVisible()) throw new Error('hidden window must reopen');
    step('resident-close-reopen');

    // Optional CI check: open a real Windows application through the dock API.
    if (process.env.HOMGUYMA_SMOKE_LAUNCH === '1' && (launcher.json as LauncherStatus).supported) {
      const launch = await request(port, 'POST', '/api/apps/launch', { id: 'notepad' });
      if (launch.status !== 200 || !(launch.json as LaunchResult | null)?.ok) {
        throw new Error(`real application launch ${JSON.stringify(launch.json)}`);
      }
      step('real-app-launch');
    }

    // The renderer must paint with the bundled fonts, show the new brand and offer the
    // "start with Windows" switch at the top of Settings > General.
    const dom = (await win.webContents.executeJavaScript(`(async () => {
      const loaded = {};
      for (const [key, font] of Object.entries({
        wix: "600 16px 'Wix Madefor Display'",
        instrument: "400 13px 'Instrument Sans'",
        mono: "500 12px 'Red Hat Mono'",
      })) {
        loaded[key] = (await document.fonts.load(font)).length > 0 && document.fonts.check(font);
      }
      return { loaded, oldBrand: /\\bHomGuy\\b/.test(document.body.innerText) };
    })()`)) as { loaded: Record<string, boolean>; oldBrand: boolean };
    if (!dom.loaded.wix || !dom.loaded.instrument || !dom.loaded.mono || dom.oldBrand) {
      throw new Error(`renderer fonts/brand ${JSON.stringify(dom)}`);
    }
    // A fresh profile opens the welcome wizard above everything: skip it ("Passer").
    await win.webContents.executeJavaScript(
      `Array.from(document.querySelectorAll('[role="dialog"] button')).find((b) => b.textContent.trim() === 'Passer')?.click()`,
    );
    await sleep(600);
    await win.webContents.executeJavaScript(
      `(document.querySelector('[aria-label="Paramètres HomGuyma"]') || document.querySelector('[aria-label="Paramètres"]')).click()`,
    );
    await sleep(600);
    await win.webContents.executeJavaScript(
      `Array.from(document.querySelectorAll('[role="dialog"] aside button')).find((b) => b.textContent.trim() === 'Général').click()`,
    );
    await sleep(600);
    const startSwitch = (await win.webContents.executeJavaScript(`(() => {
      const sw = document.querySelector('[role="dialog"] [role="switch"]');
      return sw ? { label: sw.getAttribute('aria-label'), checked: sw.getAttribute('aria-checked'), disabled: sw.disabled } : null;
    })()`)) as { label: string | null; checked: string | null; disabled: boolean } | null;
    if (startSwitch?.label !== 'Démarrer avec Windows') throw new Error('settings switch missing');
    if (Boolean(status.supported) === startSwitch.disabled) throw new Error(`settings switch state ${JSON.stringify(startSwitch)}`);
    report.startSwitch = startSwitch;
    step('renderer-ui');

    // The start menu lists only real applications: no invented "recent files", and
    // an honest hint as long as nothing has been opened.
    await win.webContents.executeJavaScript(`document.querySelector('[aria-label="Fermer les paramètres"]')?.click()`);
    await sleep(500);
    await win.webContents.executeJavaScript(`document.querySelector('[title="Menu Démarrer"]').click()`);
    await sleep(500);
    const startMenu = (await win.webContents.executeJavaScript(`(() => {
      const menu = document.querySelector('[aria-label="Menu Démarrer et recherche"]');
      if (!menu) return null;
      const text = menu.innerText;
      return { fake: /notepad\\.exe|win\\.ini/.test(text), hint: /Rien pour l’instant/.test(text) };
    })()`)) as { fake: boolean; hint: boolean } | null;
    if (!startMenu || startMenu.fake || !startMenu.hint) {
      throw new Error(`start menu recents ${JSON.stringify(startMenu)}`);
    }
    await win.webContents.executeJavaScript(`document.querySelector('[title="Menu Démarrer"]').click()`);
    await sleep(300);
    step('start-menu');

    // Optional screenshots (CI artifacts): the main window, then Settings > General.
    const shotDir = process.env.HOMGUYMA_SMOKE_SCREENSHOTS;
    if (shotDir) {
      fs.mkdirSync(shotDir, { recursive: true });
      // The main window, without the settings dialog.
      win.webContents.executeJavaScript(`document.querySelector('[aria-label="Fermer les paramètres"]')?.click()`);
      await sleep(700);
      fs.writeFileSync(path.join(shotDir, 'homguyma-window.png'), (await win.webContents.capturePage()).toPNG());
      await win.webContents.executeJavaScript(
        `(document.querySelector('[aria-label="Paramètres HomGuyma"]') || document.querySelector('[aria-label="Paramètres HomGuyma"]')).click()`,
      );
      await sleep(500);
      await win.webContents.executeJavaScript(
        `Array.from(document.querySelectorAll('[role="dialog"] aside button')).find((b) => b.textContent.trim() === 'Général').click()`,
      );
      await sleep(800);
      fs.writeFileSync(path.join(shotDir, 'homguyma-settings.png'), (await win.webContents.capturePage()).toPNG());
      step('screenshots');
    }

    report.tray = trayAvailable;
    report.launcher = launcher.json;
    report.steps = steps;
    report.ok = true;
    await finishSmokeTest(report, 0);
  } catch (err) {
    report.steps = steps;
    report.error = err instanceof Error ? err.message : String(err);
    await finishSmokeTest(report, 1);
  }
}

async function finishSmokeTest(report: Record<string, unknown>, code: number): Promise<void> {
  smokeDone = true;
  const line = `HOMGUYMA_SMOKE ${JSON.stringify(report)}`;
  (code === 0 ? console.log : console.error).call(console, line);
  const outputFile = process.env.HOMGUYMA_SMOKE_OUTPUT;
  if (outputFile) {
    try {
      fs.writeFileSync(outputFile, JSON.stringify(report, null, 2));
    } catch (err) {
      console.error('HomGuyma: cannot write the smoke report —', err);
      code = 1;
    }
  }
  server?.close();
  app.exit(code);
}

// ---- Bootstrap ----

let server: RunningServer['server'] | null = null;

async function bootstrap(): Promise<void> {
  // Imported after env vars are set so the SQLite layer resolves the right data folder.
  const { startServer } = await import('../server');
  const { homguyDb } = await import('../server/database');
  const { applyLaunchPreference, createLauncherBridge } = await import('./launcher');

  launchStore = {
    read: () => homguyDb.getLaunchAtLoginPreference(),
    write: (open) => homguyDb.setLaunchAtLoginPreference(open),
  };
  launcherBridge = createLauncherBridge(launchStore);

  if (app.isPackaged && !SMOKE_TEST) {
    try {
      // One installation is enough: the first launch registers HomGuyma for this
      // Windows user; the choice made later in Settings is always honoured.
      const status = applyLaunchPreference(launchStore);
      console.log(`HomGuyma: start with Windows — ${status.supported ? status.executableWillLaunchAtLogin : 'unsupported'}`);
    } catch (err) {
      // A registration failure must never prevent the shell from starting.
      console.error('HomGuyma: cannot apply "start with Windows" —', err);
    }
  }

  const running = await startServer({
    port: Number(process.env.HOMGUY_PORT) || 0,
    host: '127.0.0.1',
    launcher: launcherBridge,
  });
  server = running.server;
  serverPort = running.port;
  server.on('close', () => app.quit());

  createTray();
  mainWindow = createWindow(serverPort);

  app.on('activate', () => showMainWindow());

  if (SMOKE_TEST) {
    // A watchdog: a hung boot must fail the test instead of stalling the runner.
    setTimeout(() => {
      console.error('HOMGUYMA_SMOKE {"ok":false,"error":"timeout"}');
      app.exit(2);
    }, 90_000);
    void runSmokeTest(serverPort);
  }
}

// One instance only per Windows user: launching the exe again focuses the existing window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showMainWindow());

  app.on('before-quit', () => {
    markQuitting();
    // A smoke test that ends before writing its report must fail, never exit with 0.
    if (SMOKE_TEST && !smokeDone) {
      console.error('HOMGUYMA_SMOKE {"ok":false,"error":"application quit before the end of the smoke test"}');
      app.exit(1);
    }
  });

  app.on('will-quit', () => {
    tray?.destroy();
    tray = null;
    server?.close();
  });

  app.on('window-all-closed', () => {
    // Resident while the tray icon exists; otherwise nothing could reopen the app.
    if (!trayAvailable) app.quit();
  });

  app.whenReady().then(bootstrap).catch((err) => {
    console.error('HomGuyma failed to start:', err);
    app.exit(1);
  });

  // Keep the dev console honest about unhandled errors.
  process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
}
