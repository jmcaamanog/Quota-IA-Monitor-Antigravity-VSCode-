import { Labels } from '../i18n/en';
import { AvatarLevel, QuotaGroup, QuotaWindow } from '../types';

export const COLORS = {
  blue: '#3186FF',
  blueLight: '#749BFF',
  green: '#00B95C',
  yellow: '#FBBC04',
  red: '#FC413D',
  ok: '#00B95C',
  warn: '#FBBC04',
  error: '#FC413D',
  noData: '#6E7687',
};

export const AVATAR_LEVELS: readonly AvatarLevel[] = [100, 80, 60, 40, 20, 10, 0];

export const LOGO_CYCLE = [
  COLORS.blue,
  '#19A0AD',
  COLORS.green,
  '#7EBA30',
  COLORS.yellow,
  '#FC7E20',
  COLORS.red,
  '#B86E9E',
  COLORS.blueLight,
  '#5390FF',
] as const;

export function avatarLevel(remaining: number | null | undefined): AvatarLevel {
  if (remaining == null || Number.isNaN(Number(remaining))) return 80;
  const r = Math.max(0, Math.min(100, Number(remaining)));
  if (r >= 80) return 100;
  if (r >= 60) return 80;
  if (r >= 40) return 60;
  if (r >= 20) return 40;
  if (r >= 10) return 20;
  if (r >= 1) return 10;
  return 0;
}

export function stateColor(remaining: number | null | undefined): string {
  if (remaining == null || Number.isNaN(Number(remaining))) return COLORS.noData;
  if (remaining <= 10) return COLORS.error;
  if (remaining <= 30) return COLORS.warn;
  return COLORS.ok;
}

/**
 * Safely parses ISO strings, protobuf `{ seconds }`, or numeric timestamps (both seconds and milliseconds).
 */
export function parseTimestamp(value: unknown): string | null {
  if (value == null || value === '') return null;

  let ms: number;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    ms = value > 1e12 ? value : value * 1000;
  } else if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const num = Number(value.trim());
    if (!Number.isFinite(num) || num <= 0) return null;
    ms = num > 1e12 ? num : num * 1000;
  } else if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const secs = Number((value as { seconds: unknown }).seconds);
    if (!Number.isFinite(secs) || secs <= 0) return null;
    ms = secs * 1000;
  } else if (typeof value === 'string') {
    ms = Date.parse(value);
  } else {
    return null;
  }

  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function pctRemaining(fraction: number): number {
  if (!Number.isFinite(fraction)) return 0;
  return Math.max(0, Math.min(100, Math.round(fraction * 100)));
}

export interface RawBucket {
  bucketId?: string;
  window?: string;
  displayName?: string;
  resetTime?: unknown;
  remainingFraction?: number | null;
  remaining?: {
    resetTime?: unknown;
    remainingFraction?: number | null;
  };
}

export interface RawWindowInput {
  tipo: string;
  nombre?: string;
  restante?: number | null;
  porcentaje?: number | null;
  reinicio: string | null;
  modelo?: string | null;
}

export function normalizeWindow(
  w: RawWindowInput | QuotaWindow,
  labels: Pick<Labels, 'window5h' | 'window7d'>,
  nowMs = Date.now()
): QuotaWindow {
  const parsedReset = w.reinicio ? Date.parse(w.reinicio) : Number.NaN;
  const reiniciada = Boolean(w.reinicio && !Number.isNaN(parsedReset) && parsedReset <= nowMs);
  const rawPct = 'porcentaje' in w && w.porcentaje != null ? Number(w.porcentaje) : 0;
  const baseRemaining = w.restante != null ? Number(w.restante) : 100 - rawPct;
  const restante = reiniciada ? 100 : Math.max(0, Math.min(100, Math.round(baseRemaining)));

  const nombre =
    w.nombre ||
    (w.tipo === 'five_hour'
      ? labels.window5h
      : w.tipo === 'seven_day'
        ? labels.window7d
        : w.tipo);

  return {
    tipo: w.tipo,
    nombre,
    restante,
    usado: 100 - restante,
    reinicio: w.reinicio,
    reiniciada,
    modelo: w.modelo ?? null,
  };
}

function findMatchingNodes<T>(
  node: unknown,
  predicate: (obj: Record<string, unknown>) => boolean,
  out: T[] = []
): T[] {
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (predicate(obj)) out.push(obj as T);
    for (const val of Object.values(obj)) {
      findMatchingNodes(val, predicate, out);
    }
  }
  return out;
}

function bucketWindowType(b: RawBucket): string {
  const ref = `${b.window || ''} ${b.bucketId || ''}`.toLowerCase();
  if (/(^|\W|-)5h(\W|$)|five[_-]?hour/.test(ref)) return 'five_hour';
  if (/weekly|seven[_-]?day|7d/.test(ref)) return 'seven_day';
  return b.bucketId || b.window || 'other';
}

function groupMeta(
  displayName: string | undefined,
  buckets: RawBucket[],
  labels: Pick<Labels, 'groupGemini' | 'groupClaudeGpt' | 'groupOther'>
): { id: string; nombre: string } {
  const text = `${displayName || ''} ${buckets.map(b => b.bucketId || '').join(' ')}`.toLowerCase();
  if (/gemini/.test(text)) return { id: 'gemini', nombre: labels.groupGemini };
  if (/claude|gpt|3p/.test(text)) return { id: 'claude_gpt', nombre: labels.groupClaudeGpt };
  const slug =
    String(displayName || 'other')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'other';
  return { id: slug, nombre: displayName || labels.groupOther };
}

function convertBucket(
  b: RawBucket,
  labels: Pick<Labels, 'window5h' | 'window7d'>,
  nowMs: number
): QuotaWindow | null {
  const reinicio = parseTimestamp(b.resetTime ?? b.remaining?.resetTime);
  let frac =
    b.remainingFraction != null
      ? b.remainingFraction
      : b.remaining?.remainingFraction != null
        ? b.remaining.remainingFraction
        : null;

  // In protobuf3 JSON, remainingFraction === 0 may be omitted when quota is exhausted.
  if (frac == null && reinicio) frac = 0;
  if (frac == null) return null;

  const restante = pctRemaining(Number(frac));
  const tipo = bucketWindowType(b);
  return normalizeWindow(
    {
      tipo,
      nombre:
        tipo === 'five_hour'
          ? labels.window5h
          : tipo === 'seven_day'
            ? labels.window7d
            : b.displayName || tipo,
      restante,
      reinicio,
    },
    labels,
    nowMs
  );
}

function sortWindows(windows: QuotaWindow[]): void {
  const order: Record<string, number> = { five_hour: 0, seven_day: 1 };
  windows.sort((a, b) => (order[a.tipo] ?? 9) - (order[b.tipo] ?? 9));
}

export function parseGroups(
  json: unknown,
  labels: Pick<Labels, 'window5h' | 'window7d' | 'groupGemini' | 'groupClaudeGpt' | 'groupOther'>,
  nowMs = Date.now()
): QuotaGroup[] {
  // 1) RetrieveUserQuotaSummary: response.groups[].buckets[]
  const rawGroups = findMatchingNodes<{ displayName?: string; buckets: RawBucket[] }>(
    json,
    o => Array.isArray(o.buckets) && o.buckets.some(b => b && typeof (b as RawBucket).bucketId === 'string')
  );

  if (rawGroups.length) {
    const groups: QuotaGroup[] = [];
    for (const g of rawGroups) {
      const meta = groupMeta(g.displayName, g.buckets, labels);
      const ventanas = g.buckets
        .map(b => convertBucket(b, labels, nowMs))
        .filter((w): w is QuotaWindow => w !== null);
      sortWindows(ventanas);
      if (ventanas.length) groups.push({ id: meta.id, nombre: meta.nombre, ventanas });
    }
    groups.sort((a, b) => (a.id === 'gemini' ? -1 : b.id === 'gemini' ? 1 : 0));
    if (groups.length) return groups;
  }

  // 2) Loose buckets fallback
  const looseBuckets = findMatchingNodes<RawBucket>(json, o => typeof o.bucketId === 'string');
  if (looseBuckets.length) {
    const gem = looseBuckets
      .filter(b => /gemini/i.test(b.bucketId || ''))
      .map(b => convertBucket(b, labels, nowMs))
      .filter((w): w is QuotaWindow => w !== null);
    const others = looseBuckets
      .filter(b => /3p|claude|gpt/i.test(b.bucketId || ''))
      .map(b => convertBucket(b, labels, nowMs))
      .filter((w): w is QuotaWindow => w !== null);
    sortWindows(gem);
    sortWindows(others);
    const groups: QuotaGroup[] = [];
    if (gem.length) groups.push({ id: 'gemini', nombre: labels.groupGemini, ventanas: gem });
    if (others.length) groups.push({ id: 'claude_gpt', nombre: labels.groupClaudeGpt, ventanas: others });
    if (groups.length) return groups;
  }

  // 3) GetUserStatus fallback: clientModelConfigs[].quotaInfo
  interface RawModelConfig {
    label?: string;
    modelId?: string;
    modelOrAlias?: { model?: string };
    model?: string;
    displayName?: string;
    quotaInfo: {
      remainingFraction?: number | null;
      resetTime?: unknown;
    };
  }

  const models = findMatchingNodes<RawModelConfig>(
    json,
    o =>
      Boolean(o.quotaInfo) &&
      typeof o.quotaInfo === 'object' &&
      ((o.quotaInfo as { remainingFraction?: unknown }).remainingFraction != null ||
        (o.quotaInfo as { resetTime?: unknown }).resetTime != null)
  );

  if (models.length) {
    const getFrac = (m: RawModelConfig): number =>
      m.quotaInfo.remainingFraction != null ? Number(m.quotaInfo.remainingFraction) : 0;

    const pickWorst = (list: RawModelConfig[]): QuotaWindow | null => {
      if (!list.length) return null;
      const worst = list.reduce((a, b) => (getFrac(a) <= getFrac(b) ? a : b));
      const restante = pctRemaining(getFrac(worst));
      return normalizeWindow(
        {
          tipo: 'five_hour',
          nombre: labels.window5h,
          restante,
          reinicio: parseTimestamp(worst.quotaInfo.resetTime),
          modelo: worst.label || worst.modelId || worst.modelOrAlias?.model || null,
        },
        labels,
        nowMs
      );
    };

    const keyOf = (m: RawModelConfig): string =>
      JSON.stringify([m.label, m.modelId, m.modelOrAlias, m.model, m.displayName]);

    const gem = pickWorst(models.filter(m => /gemini/i.test(keyOf(m))));
    const claudeGpt = pickWorst(models.filter(m => /claude|gpt|openai/i.test(keyOf(m))));
    const groups: QuotaGroup[] = [];
    if (gem) groups.push({ id: 'gemini', nombre: labels.groupGemini, ventanas: [gem] });
    if (claudeGpt) groups.push({ id: 'claude_gpt', nombre: labels.groupClaudeGpt, ventanas: [claudeGpt] });
    if (!groups.length) {
      const generic = pickWorst(models);
      if (generic) groups.push({ id: 'gemini', nombre: labels.groupGemini, ventanas: [generic] });
    }
    return groups;
  }

  return [];
}

export function renderProgressBar(remaining: number, cells = 10): string {
  const filled = Math.max(0, Math.min(cells, Math.round((remaining / 100) * cells)));
  return '▱'.repeat(cells - filled) + '▰'.repeat(filled);
}

export function escapeMarkdown(text: string): string {
  return String(text).replace(/[\\`*_{}[\]()#+\-.!|]/g, '\\$&');
}
