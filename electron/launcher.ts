// HomGuyma — platform adapter of the launcher.
// Bridges the local API (server.ts, which never imports Electron) to Windows:
// "start with session" registration and launching of real Windows applications.
import { app, shell } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { LaunchResult, LauncherBridge, LauncherStatus } from '../server.ts';

// Value name written under HKCU\Software\Microsoft\Windows\CurrentVersion\Run.
// build/installer.nsh removes the same name when HomGuyma is uninstalled.
export const AUTOSTART_ENTRY_NAME = 'HomGuyma';

const UNSUPPORTED_STATUS: LauncherStatus = {
  supported: false,
  mode: 'development',
  openAtLogin: null,
  executableWillLaunchAtLogin: null,
  targetPath: null,
};

/** Where the "start with Windows" choice is kept between launches. */
export interface LaunchPreferenceStore {
  read(): boolean | null;
  write(open: boolean | null): void;
}

/** True when running from the self-extracting portable exe (electron-builder). */
export function isPortableBuild(): boolean {
  // The portable launcher unpacks the app into a random temp folder, so the
  // stable executable to register is the portable file itself.
  return Boolean(process.env.PORTABLE_EXECUTABLE_DIR && process.env.PORTABLE_EXECUTABLE_FILE);
}

function autostartTarget(): { path: string; args: string[] } {
  if (isPortableBuild()) {
    return { path: String(process.env.PORTABLE_EXECUTABLE_FILE), args: [] };
  }
  return { path: process.execPath, args: [] };
}

export function getLauncherStatus(): LauncherStatus {
  if (process.platform !== 'win32' || !app.isPackaged) return { ...UNSUPPORTED_STATUS };
  const target = autostartTarget();
  const settings = app.getLoginItemSettings({ path: target.path, args: target.args });
  return {
    supported: true,
    mode: isPortableBuild() ? 'portable' : 'installed',
    openAtLogin: Boolean(settings.openAtLogin),
    executableWillLaunchAtLogin: Boolean(settings.executableWillLaunchAtLogin),
    targetPath: target.path,
  };
}

export function setLaunchAtLogin(open: boolean): LauncherStatus {
  if (process.platform !== 'win32' || !app.isPackaged) {
    throw new Error('Démarrage automatique non disponible dans cette version.');
  }
  const target = autostartTarget();
  app.setLoginItemSettings({
    openAtLogin: open,
    path: target.path,
    args: target.args,
    name: AUTOSTART_ENTRY_NAME,
    // Also marks the entry as enabled in Task Manager when turned back on.
    enabled: open,
  });
  return getLauncherStatus();
}

/**
 * Applies the stored choice at launch. Only the installed build is registered by
 * default; a portable exe can be moved or deleted, so it opts in explicitly.
 * An entry the user disabled in the Windows Task Manager is never forced back on.
 */
export function applyLaunchPreference(store: LaunchPreferenceStore): LauncherStatus {
  const status = getLauncherStatus();
  if (!status.supported) return status;
  const stored = store.read();
  const wanted = stored === null ? status.mode === 'installed' : stored;
  // Windows does not always report the entry back under openAtLogin (portable build: the
  // registered file is not the running executable). Either flag means "registered".
  const registered = Boolean(status.openAtLogin || status.executableWillLaunchAtLogin);
  if (wanted !== registered) return setLaunchAtLogin(wanted);
  return status;
}

// ---- Launching real Windows applications ----------------------------------

function runDetached(command: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const done = (err?: Error) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve();
    };
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(command, [], { detached: true, stdio: 'ignore', windowsHide: true });
    } catch (err) {
      done(err instanceof Error ? err : new Error(String(err)));
      return;
    }
    const timer = setTimeout(() => done(new Error('Délai dépassé.')), 4000);
    child.once('error', (err) => {
      clearTimeout(timer);
      done(err instanceof Error ? err : new Error(String(err)));
    });
    child.once('spawn', () => {
      clearTimeout(timer);
      child.unref();
      done();
    });
  });
}

async function openEdge(): Promise<void> {
  const candidates = [
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ];
  const installed = candidates.find((candidate) => fs.existsSync(candidate));
  if (installed) {
    await runDetached(installed);
    return;
  }
  // Fallback: the protocol handler registered by Edge itself.
  await shell.openExternal('microsoft-edge:');
}

interface LaunchableApp {
  name: string;
  open: () => Promise<void>;
}

/** Fixed allow-list: the renderer only ever sends an id, never a command. */
const WINDOWS_APPS: Record<string, LaunchableApp> = {
  explorer: { name: 'Explorateur de fichiers', open: () => runDetached('explorer.exe') },
  notepad: { name: 'Bloc-notes', open: () => runDetached('notepad.exe') },
  calculator: { name: 'Calculatrice', open: () => runDetached('calc.exe') },
  paint: { name: 'Paint', open: () => runDetached('mspaint.exe') },
  notes: { name: 'Notes (Bloc-notes)', open: () => runDetached('notepad.exe') },
  terminal: {
    name: 'Terminal',
    open: async () => {
      try {
        await runDetached('wt.exe');
      } catch {
        await runDetached('powershell.exe');
      }
    },
  },
  edge: { name: 'Microsoft Edge', open: openEdge },
};

export async function launchApp(id: string): Promise<LaunchResult> {
  const known = Object.prototype.hasOwnProperty.call(WINDOWS_APPS, id) ? WINDOWS_APPS[id] : undefined;
  if (process.platform !== 'win32') {
    return { ok: false, id, name: known?.name ?? id, error: 'Ouverture des applications disponible sous Windows.' };
  }
  if (!known) {
    return { ok: false, id, name: id, error: 'Application inconnue.' };
  }
  try {
    await known.open();
    return { ok: true, id, name: known.name };
  } catch (err) {
    console.error(`HomGuyma: cannot open ${id}:`, err);
    return { ok: false, id, name: known.name, error: `Impossible d’ouvrir ${known.name}.` };
  }
}

// ---- Web search from the start menu ---------------------------------------

// Only this fixed address is ever opened: the user's text is appended, URL-encoded,
// as the query of a search; it can never become the address itself.
const WEB_SEARCH_URL = 'https://www.bing.com/search?q=';
const WEB_SEARCH_ID = 'web-search';

export async function searchWeb(query: string): Promise<LaunchResult> {
  const name = 'Recherche web';
  try {
    await shell.openExternal(WEB_SEARCH_URL + encodeURIComponent(query));
    return { ok: true, id: WEB_SEARCH_ID, name };
  } catch (err) {
    console.error('HomGuyma: cannot open the web search:', err);
    return { ok: false, id: WEB_SEARCH_ID, name, error: 'Impossible d’ouvrir le navigateur.' };
  }
}

export function createLauncherBridge(store: LaunchPreferenceStore): LauncherBridge {
  return {
    status: getLauncherStatus,
    setLaunchAtLogin(open: boolean): LauncherStatus {
      const status = setLaunchAtLogin(open);
      store.write(open);
      return status;
    },
    launchApp,
    searchWeb,
  };
}
