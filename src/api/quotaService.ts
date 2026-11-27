import { Labels } from '../i18n/en';
import { DiagnosticEntry, QuotaResult, QuotaSnapshot } from '../types';
import { discoverServers, isPidAlive, resolveEndpoints } from '../discovery/localServer';
import { QUOTA_METHODS, requestLocalQuota } from './client';
import { parseGroups } from './parser';

interface CachedEndpoint {
  pid: number | null;
  esquema: 'http' | 'https';
  puerto: number;
  token: string;
}

let endpointCache: CachedEndpoint | null = null;
let consecutiveNotFound = 0;

export function resetQuotaBackoff(): void {
  consecutiveNotFound = 0;
}

async function queryEndpoint(ep: CachedEndpoint, labels: Labels): Promise<QuotaSnapshot | null> {
  for (const method of QUOTA_METHODS) {
    const json = await requestLocalQuota(ep.esquema, ep.puerto, ep.token, method);
    if (!json) continue;
    const grupos = parseGroups(json, labels);
    const gemini = grupos.find(g => g.id === 'gemini') || grupos[0];
    if (gemini && gemini.ventanas.length) {
      return {
        actualizado: new Date().toISOString(),
        origen: method,
        ventanas: gemini.ventanas,
        grupos,
      };
    }
  }
  return null;
}

export async function fetchQuota(labels: Labels, manual = false): Promise<QuotaResult> {
  if (manual) {
    consecutiveNotFound = 0;
  }

  if (endpointCache) {
    if (!endpointCache.pid || isPidAlive(endpointCache.pid)) {
      const snapshot = await queryEndpoint(endpointCache, labels);
      if (snapshot) {
        consecutiveNotFound = 0;
        return { snapshot };
      }
    }
    endpointCache = null;
  }

  // Avoid spawning PowerShell fallback every poll cycle when Antigravity isn't running.
  const allowFallback =
    manual || consecutiveNotFound < 2 || consecutiveNotFound % 5 === 0;

  const servers = await discoverServers(allowFallback);
  if (!servers.length) {
    consecutiveNotFound++;
    return { error: labels.errServerNotFound };
  }

  for (const srv of servers) {
    const endpoints = await resolveEndpoints(srv);
    for (const ep of endpoints) {
      const candidate: CachedEndpoint = {
        pid: srv.pid,
        esquema: ep.esquema,
        puerto: ep.puerto,
        token: ep.token || srv.token,
      };
      const snapshot = await queryEndpoint(candidate, labels);
      if (snapshot) {
        endpointCache = candidate;
        consecutiveNotFound = 0;
        return { snapshot };
      }
    }
  }

  consecutiveNotFound++;
  return { error: labels.errNoQuotaPort };
}

/**
 * Safe diagnostics: lists candidates, ports, and top-level response keys ONLY.
 * Never outputs CSRF tokens or private values.
 */
export async function runDiagnostics(labels: Labels): Promise<DiagnosticEntry[]> {
  const servers = await discoverServers(true);
  const out: DiagnosticEntry[] = [];

  for (const srv of servers) {
    const endpoints = await resolveEndpoints(srv);
    const responses: Record<string, unknown> = {};

    for (const ep of endpoints) {
      for (const method of QUOTA_METHODS) {
        const json = await requestLocalQuota(ep.esquema, ep.puerto, ep.token || srv.token, method);
        responses[`${ep.esquema}:${ep.puerto} ${method}`] =
          json && typeof json === 'object'
            ? {
                fields: Object.keys(json as Record<string, unknown>).slice(0, 12),
                groups: parseGroups(json, labels).map(g => ({
                  id: g.id,
                  windows: g.ventanas.map(v => v.tipo),
                })),
              }
            : 'no response';
      }
    }

    out.push({
      origen: srv.origen,
      archivo: srv.archivo ?? undefined,
      pid: srv.pid,
      nombre: srv.nombre,
      version: srv.version ?? undefined,
      endpoints: endpoints.map(e => `${e.esquema}:${e.puerto}`),
      tieneToken: Boolean(srv.token),
      respuestas: responses,
    });
  }

  return out;
}
