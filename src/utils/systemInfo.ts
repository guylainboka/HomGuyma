// HomGuyma — client hook for real host telemetry (/api/system) + battery.
// The shell shows real CPU / RAM / disk / network values from the machine.
import { useEffect, useState } from 'react';

export interface SystemNetworkInterface {
  name: string;
  mac: string;
  ipv4: string | null;
}

export interface SystemSnapshot {
  hostname: string;
  platform: string;
  platformLabel: string;
  arch: string;
  osRelease: string;
  uptimeSec: number;
  timezone: string;
  user: { name: string; homeDir: string } | null;
  cpu: {
    model: string;
    cores: number;
    speedMhz: number;
    usagePercent: number | null;
  };
  memory: {
    totalBytes: number;
    freeBytes: number;
    usedPercent: number;
    processRssBytes: number;
  };
  disk: {
    mountPath: string;
    totalBytes: number;
    freeBytes: number;
    usedPercent: number;
  } | null;
  network: {
    primary: SystemNetworkInterface | null;
    interfaces: SystemNetworkInterface[];
  };
  nodeVersion: string;
  cpuHistory: number[];
  sampledAt: string;
}

export interface BatteryInfo {
  level: number; // 0 - 100
  charging: boolean;
}

export function useSystemInfo(pollMs = 2500): {
  system: SystemSnapshot | null;
  battery: BatteryInfo | null;
  connected: boolean;
} {
  const [system, setSystem] = useState<SystemSnapshot | null>(null);
  const [battery, setBattery] = useState<BatteryInfo | null>(null);
  const [connected, setConnected] = useState(false);

  // Poll the local telemetry endpoint. The server samples every 2s, so a
  // slightly slower client poll keeps the UI smooth without extra work.
  useEffect(() => {
    let alive = true;
    let timer = 0;
    const tick = async () => {
      try {
        const res = await fetch('/api/system', { cache: 'no-store' });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = (await res.json()) as SystemSnapshot;
        if (!alive) return;
        setSystem(data);
        setConnected(true);
      } catch {
        if (alive) setConnected(false);
      } finally {
        if (alive) timer = window.setTimeout(tick, Math.max(1000, pollMs));
      }
    };
    void tick();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [pollMs]);

  // Real battery level from the Chromium/Electron renderer when exposed.
  useEffect(() => {
    let alive = true;
    type BatteryManager = {
      level: number;
      charging: boolean;
      addEventListener?: (type: string, listener: () => void) => void;
    };
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> };
    if (typeof nav.getBattery !== 'function') return;
    nav
      .getBattery()
      .then((b) => {
        if (!alive) return;
        const update = () => {
          if (!alive) return;
          setBattery({
            level: Math.round(Math.max(0, Math.min(1, b.level)) * 100),
            charging: Boolean(b.charging),
          });
        };
        update();
        b.addEventListener?.('levelchange', update);
        b.addEventListener?.('chargingchange', update);
      })
      .catch(() => {
        // Battery API unavailable: widgets will show "indisponible".
      });
    return () => {
      alive = false;
    };
  }, []);

  return { system, battery, connected };
}

// ---------- Formatting helpers shared by the system widgets ----------

export function formatBytesGo(bytes: number, digits = 1): string {
  const go = bytes / 1000 ** 3;
  if (go >= 100) return `${Math.round(go)} Go`;
  return `${go.toFixed(digits)} Go`;
}

export function formatUptime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days} j ${hours} h`;
  if (hours > 0) return `${hours} h ${String(mins).padStart(2, '0')} min`;
  return `${mins} min`;
}

export function formatSpeed(mhz: number): string {
  if (!mhz || mhz <= 0) return '';
  const ghz = mhz / 1000;
  return `${ghz.toFixed(2)} GHz`;
}
