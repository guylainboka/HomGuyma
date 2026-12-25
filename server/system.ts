// HomGuyma — real system telemetry for desktop widgets (localhost only).
// Samples the host machine (CPU, RAM, disk, network, user) so the shell shows
// REAL values instead of demo numbers. Runs inside the same process as the app.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

// ---------- CPU sampler (rolling history) ----------

const SAMPLE_INTERVAL_MS = 2000;
const CPU_HISTORY_LIMIT = 60; // 2 minutes of history

interface CpuTimes {
  user: number;
  nice: number;
  sys: number;
  idle: number;
  irq: number;
}

let samplerStarted = false;
let cpuHistory: number[] = [];
let lastCpuTimes: CpuTimes[] = os.cpus().map((c) => c.times);

function captureCpuTimes(): CpuTimes[] {
  return os.cpus().map((c) => c.times);
}

function computeUsagePercent(prev: CpuTimes[], curr: CpuTimes[]): number {
  let idleDelta = 0;
  let totalDelta = 0;
  for (let i = 0; i < curr.length; i += 1) {
    const a = prev[i];
    const b = curr[i];
    if (!a || !b) continue;
    const total = b.user + b.nice + b.sys + b.idle + b.irq;
    const prevTotal = a.user + a.nice + a.sys + a.idle + a.irq;
    idleDelta += b.idle - a.idle;
    totalDelta += total - prevTotal;
  }
  if (totalDelta <= 0) return 0;
  const pct = (1 - idleDelta / totalDelta) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)));
}

function startSampler(): void {
  if (samplerStarted) return;
  samplerStarted = true;
  const timer = setInterval(() => {
    try {
      const curr = captureCpuTimes();
      cpuHistory.push(computeUsagePercent(lastCpuTimes, curr));
      if (cpuHistory.length > CPU_HISTORY_LIMIT) {
        cpuHistory = cpuHistory.slice(-CPU_HISTORY_LIMIT);
      }
      lastCpuTimes = curr;
    } catch {
      // Sampling must never crash the server.
    }
  }, SAMPLE_INTERVAL_MS);
  timer.unref();
}

// ---------- Snapshot ----------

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

function platformLabel(platform: string): string {
  if (platform === 'win32') return 'Windows';
  if (platform === 'darwin') return 'macOS';
  if (platform === 'linux') return 'Linux';
  return platform;
}

async function readDisk(mountPath: string): Promise<SystemSnapshot['disk']> {
  try {
    const stats = await fs.statfs(mountPath);
    const bsize = Number(stats.bsize) || 4096;
    const totalBytes = Number(stats.blocks) * bsize;
    const freeBytes = Number(stats.bavail) * bsize;
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) return null;
    const usedPercent = totalBytes > 0
      ? Math.round(((totalBytes - freeBytes) / totalBytes) * 100)
      : 0;
    return {
      mountPath,
      totalBytes,
      freeBytes,
      usedPercent: Math.max(0, Math.min(100, usedPercent)),
    };
  } catch {
    return null;
  }
}

function readInterfaces(): SystemNetworkInterface[] {
  try {
    const nets = os.networkInterfaces();
    const out: SystemNetworkInterface[] = [];
    for (const [name, addrs] of Object.entries(nets)) {
      if (!addrs) continue;
      const ipv4 = addrs.find((a) => a.family === 'IPv4' && !a.internal) || null;
      const mac = addrs.find((a) => !a.internal)?.mac || '';
      if (!ipv4 && !mac) continue;
      out.push({
        name,
        mac,
        ipv4: ipv4 ? ipv4.address : null,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function readOsUser(): SystemSnapshot['user'] {
  try {
    const info = os.userInfo({ encoding: 'utf8' });
    return { name: info.username, homeDir: info.homedir };
  } catch {
    return null;
  }
}

export async function getSystemSnapshot(): Promise<SystemSnapshot> {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const interfaces = readInterfaces();
  const primary = interfaces.find((i) => i.ipv4) || interfaces[0] || null;
  const dataDir = process.env.HOMGUY_DATA_DIR
    ? path.resolve(process.env.HOMGUY_DATA_DIR)
    : path.resolve(process.cwd(), 'data');
  const disk = await readDisk(dataDir);
  const speeds = cpus.map((c) => c.speed).filter((s) => s > 0);
  const avgSpeed = speeds.length > 0
    ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length)
    : 0;

  return {
    hostname: os.hostname(),
    platform: process.platform,
    platformLabel: platformLabel(process.platform),
    arch: process.arch,
    osRelease: os.release(),
    uptimeSec: Math.floor(os.uptime()),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    user: readOsUser(),
    cpu: {
      model: cpus[0]?.model?.trim() || 'Processeur inconnu',
      cores: cpus.length || 1,
      speedMhz: avgSpeed,
      usagePercent: cpuHistory.length > 0 ? cpuHistory[cpuHistory.length - 1] : null,
    },
    memory: {
      totalBytes: totalMem,
      freeBytes: freeMem,
      usedPercent: totalMem > 0
        ? Math.round(((totalMem - freeMem) / totalMem) * 100)
        : 0,
      processRssBytes: process.memoryUsage().rss,
    },
    disk,
    network: {
      primary,
      interfaces,
    },
    nodeVersion: process.version,
    cpuHistory: [...cpuHistory],
    sampledAt: new Date().toISOString(),
  };
}

export function startSystemTelemetry(): void {
  startSampler();
}
