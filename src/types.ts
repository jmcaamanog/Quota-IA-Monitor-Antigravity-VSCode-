export type AvatarLevel = 100 | 80 | 60 | 40 | 20 | 10 | 0;

export type AvatarPack = 'jmc' | 'minimal' | 'custom';

export type StatusBarMode = 'gemini' | 'all' | 'compact';

export type ThemeMode = 'antigravity' | 'vscode';

export type LanguageMode = 'auto' | 'en' | 'es';

export type LocaleCode = 'en' | 'es';

export interface QuotaWindow {
  tipo: string;
  nombre: string;
  restante: number;
  usado: number;
  reinicio: string | null;
  reiniciada: boolean;
  modelo?: string | null;
}

export interface QuotaGroup {
  id: string;
  nombre: string;
  ventanas: QuotaWindow[];
}

export interface QuotaSnapshot {
  actualizado: string;
  origen: string;
  ventanas: QuotaWindow[];
  grupos: QuotaGroup[];
}

export interface QuotaResult {
  snapshot?: QuotaSnapshot;
  error?: string;
}

export interface ExtensionConfig {
  refreshInterval: number;
  animate: boolean;
  avatarPack: AvatarPack;
  customAvatarDir: string;
  statusBarMode: StatusBarMode;
  statusBarLabel: string;
  theme: ThemeMode;
  language: LanguageMode;
}

export interface EndpointCandidate {
  esquema: 'http' | 'https';
  puerto: number;
  token?: string;
}

export interface ServerCandidate {
  origen: 'daemon' | 'env' | 'proceso';
  archivo: string | null;
  pid: number | null;
  nombre: string;
  version: string | null;
  token: string;
  endpoints: EndpointCandidate[] | null;
  puertoExt?: string | null;
  tokenExt?: string | null;
  mtimeMs?: number;
}

export interface DiagnosticEntry {
  origen: string;
  archivo?: string;
  pid: number | null;
  nombre: string;
  version?: string;
  endpoints: string[];
  tieneToken: boolean;
  respuestas: Record<string, unknown>;
}
