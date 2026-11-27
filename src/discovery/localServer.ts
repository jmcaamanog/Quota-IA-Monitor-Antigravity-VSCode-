import { execFile } from 'child_process';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { EndpointCandidate, ServerCandidate } from '../types';

function execQuiet(cmd: string, args: string[]): Promise<string> {
  return new Promise(resolve => {
    execFile(
      cmd,
      args,
      { windowsHide: true, maxBuffer: 8 * 1024 * 1024, timeout: 15000 },
      (err, stdout) => resolve(err ? '' : String(stdout))
    );
  });
}

function extractCliFlag(line: string, name: string): string | null {
  const m = line.match(new RegExp(`--${name}(?:=|\\s+)("?)([^\\s"]+)\\1`));
  return m ? m[2] : null;
}

export function isPidAlive(pid: number | null | undefined): boolean {
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e: unknown) {
    return Boolean(e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === 'EPERM');
  }
}

function daemonFolders(): string[] {
  const dirs: string[] = [];
  if (process.env.ANTIGRAVITY_APP_DATA_DIR) {
    dirs.push(path.join(process.env.ANTIGRAVITY_APP_DATA_DIR, 'daemon'));
  }
  const geminiDir = process.env.ANTIGRAVITY_GEMINI_DIR || path.join(os.homedir(), '.gemini');
  dirs.push(path.join(geminiDir, 'antigravity', 'daemon'));
  return [...new Set(dirs.map(d => path.normalize(d)))];
}

async function discoverDaemonCandidates(): Promise<ServerCandidate[]> {
  const found: ServerCandidate[] = [];

  for (const dir of daemonFolders()) {
    let entries: string[];
    try {
      entries = await fs.readdir(dir);
    } catch {
      continue;
    }

    for (const fileName of entries) {
      if (!/^hub_\d+\.json$/i.test(fileName)) continue;
      const fullPath = path.join(dir, fileName);
      try {
        const [stat, raw] = await Promise.all([
          fs.stat(fullPath),
          fs.readFile(fullPath, 'utf8'),
        ]);
        const data = JSON.parse(raw) as {
          pid?: unknown;
          csrfToken?: unknown;
          httpsPort?: unknown;
          httpPort?: unknown;
          lsVersion?: unknown;
        };
        const pid = Number(data.pid);
        if (!data.csrfToken || !isPidAlive(pid)) continue;

        const endpoints: EndpointCandidate[] = [];
        if (Number(data.httpsPort) > 0) {
          endpoints.push({ esquema: 'https', puerto: Number(data.httpsPort) });
        }
        if (Number(data.httpPort) > 0) {
          endpoints.push({ esquema: 'http', puerto: Number(data.httpPort) });
        }
        if (!endpoints.length) continue;

        found.push({
          origen: 'daemon',
          archivo: fileName,
          pid,
          nombre: process.platform === 'win32' ? 'agy.exe' : 'agy',
          version: typeof data.lsVersion === 'string' ? data.lsVersion : null,
          token: String(data.csrfToken),
          endpoints,
          mtimeMs: stat.mtimeMs,
        });
      } catch {
        // Ignore partially written or malformed hub files.
      }
    }
  }

  found.sort((a, b) => (b.mtimeMs ?? 0) - (a.mtimeMs ?? 0));
  return found;
}

function discoverEnvCandidate(): ServerCandidate | null {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const token = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (!addr || !token) return null;

  const match = String(addr).trim().match(/^(localhost|127\.0\.0\.1|\[::1\]|::1):(\d+)$/i);
  if (!match) return null;

  const port = Number(match[2]);
  if (!port) return null;

  return {
    origen: 'env',
    archivo: null,
    pid: null,
    nombre: 'ANTIGRAVITY_LS_ADDRESS',
    version: process.env.ANTIGRAVITY_LS_VERSION || null,
    token: String(token),
    endpoints: [
      { esquema: 'http', puerto: port },
      { esquema: 'https', puerto: port },
    ],
  };
}

async function discoverProcessCandidates(): Promise<ServerCandidate[]> {
  const rows: Array<{ pid: number; nombre: string; linea: string }> = [];

  if (process.platform === 'win32') {
    const ps =
      "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'csrf_token' -and $_.CommandLine -match 'antigravity|agy' } | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress";
    const out = await execQuiet('powershell.exe', ['-NoProfile', '-Command', ps]);
    let parsed: unknown = [];
    try {
      parsed = JSON.parse(out || '[]');
    } catch {
      parsed = [];
    }
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (item && typeof item === 'object' && 'CommandLine' in item) {
        const rec = item as { ProcessId?: unknown; Name?: unknown; CommandLine?: unknown };
        if (rec.CommandLine) {
          rows.push({
            pid: Number(rec.ProcessId),
            nombre: String(rec.Name || ''),
            linea: String(rec.CommandLine),
          });
        }
      }
    }
  } else {
    const out = await execQuiet('ps', ['-ax', '-o', 'pid=,command=']);
    for (const line of out.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(.*)$/);
      if (
        m &&
        /(language[_-]server|\bagy\b)/i.test(m[2]) &&
        /antigravity|agy/i.test(m[2]) &&
        /--csrf_token/.test(m[2])
      ) {
        rows.push({ pid: Number(m[1]), nombre: '', linea: m[2] });
      }
    }
  }

  return rows
    .map(p => ({
      origen: 'proceso' as const,
      archivo: null,
      pid: p.pid,
      nombre: p.nombre || 'language_server',
      version: null,
      token: extractCliFlag(p.linea, 'csrf_token') || '',
      puertoExt: extractCliFlag(p.linea, 'extension_server_port'),
      tokenExt: extractCliFlag(p.linea, 'extension_server_csrf_token'),
      endpoints: null,
      linea: p.linea,
    }))
    .filter(p => /(language[_-]server|\bagy\b)/i.test(`${p.nombre} ${p.linea}`) && Boolean(p.token))
    .map(({ linea: _discarded, ...rest }) => rest);
}

async function listListeningPorts(pid: number): Promise<number[]> {
  if (process.platform === 'win32') {
    const out = await execQuiet('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Get-NetTCPConnection -State Listen -OwningProcess ${Number(pid)} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LocalPort`,
    ]);
    return [...new Set(out.split(/\s+/).map(Number).filter(Boolean))];
  }

  const lsofOut = await execQuiet('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-a', '-p', String(pid)]);
  if (lsofOut) {
    return [...new Set([...lsofOut.matchAll(/:(\d+)\s+\(LISTEN\)/g)].map(m => Number(m[1])))];
  }

  // Fallback for Linux distributions without lsof installed by default.
  const ssOut = await execQuiet('ss', ['-tlnp']);
  const ports = new Set<number>();
  const pidRegex = new RegExp(`pid=${Number(pid)}\\b`);
  for (const line of ssOut.split('\n')) {
    if (!pidRegex.test(line)) continue;
    const match = line.match(/:(\d+)\s/);
    if (match) ports.add(Number(match[1]));
  }
  return [...ports];
}

export async function discoverServers(allowProcessFallback = true): Promise<ServerCandidate[]> {
  const list = await discoverDaemonCandidates();
  const envCand = discoverEnvCandidate();
  if (envCand && envCand.endpoints) {
    const alreadyCovered = list.some(c =>
      c.endpoints?.some(e => e.puerto === envCand.endpoints?.[0].puerto)
    );
    if (!alreadyCovered) list.push(envCand);
  }
  if (list.length || !allowProcessFallback) return list;
  return discoverProcessCandidates();
}

export async function resolveEndpoints(candidate: ServerCandidate): Promise<EndpointCandidate[]> {
  if (Array.isArray(candidate.endpoints) && candidate.endpoints.length) {
    return candidate.endpoints;
  }
  const eps: EndpointCandidate[] = [];
  if (candidate.pid != null) {
    for (const port of await listListeningPorts(candidate.pid)) {
      eps.push({ esquema: 'https', puerto: port, token: candidate.token });
      eps.push({ esquema: 'http', puerto: port, token: candidate.token });
    }
  }
  if (candidate.puertoExt) {
    eps.push({
      esquema: 'http',
      puerto: Number(candidate.puertoExt),
      token: candidate.tokenExt || candidate.token,
    });
  }
  return eps;
}
