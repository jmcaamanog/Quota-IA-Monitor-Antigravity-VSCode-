import * as vscode from 'vscode';
import {
  AvatarPack,
  ExtensionConfig,
  LanguageMode,
  StatusBarMode,
  ThemeMode,
} from './types';

const SECTION = 'antigravityQuota';

let cachedConfig: ExtensionConfig | null = null;

function readConfigFromWorkspace(): ExtensionConfig {
  const cfg = vscode.workspace.getConfiguration(SECTION);
  const rawInterval = Number(cfg.get<number>('refreshInterval', 60));
  const refreshInterval = Number.isFinite(rawInterval)
    ? Math.max(20, Math.min(3600, Math.round(rawInterval)))
    : 60;

  const pack = cfg.get<string>('avatarPack', 'jmc');
  const avatarPack: AvatarPack =
    pack === 'minimal' || pack === 'custom' ? pack : 'jmc';

  const mode = cfg.get<string>('statusBarMode', 'gemini');
  const statusBarMode: StatusBarMode =
    mode === 'all' || mode === 'compact' ? mode : 'gemini';

  const themeRaw = cfg.get<string>('theme', 'antigravity');
  const theme: ThemeMode = themeRaw === 'vscode' ? 'vscode' : 'antigravity';

  const langRaw = cfg.get<string>('language', 'auto');
  const language: LanguageMode =
    langRaw === 'en' || langRaw === 'es' ? langRaw : 'auto';

  const labelRaw = cfg.get<string>('statusBarLabel', 'JMC');
  const statusBarLabel = typeof labelRaw === 'string' ? labelRaw.trim().slice(0, 16) : 'JMC';

  const customDirRaw = cfg.get<string>('customAvatarDir', '');
  const customAvatarDir = typeof customDirRaw === 'string' ? customDirRaw.trim() : '';

  return {
    refreshInterval,
    animate: Boolean(cfg.get<boolean>('animate', true)),
    avatarPack,
    customAvatarDir,
    statusBarMode,
    statusBarLabel,
    theme,
    language,
  };
}

/**
 * Returns a cached snapshot of extension settings to avoid repeated workspace lookups in timers.
 */
export function getConfig(): ExtensionConfig {
  if (!cachedConfig) {
    cachedConfig = readConfigFromWorkspace();
  }
  return cachedConfig;
}

export function refreshConfigCache(): ExtensionConfig {
  cachedConfig = readConfigFromWorkspace();
  return cachedConfig;
}

export async function updateSetting<K extends keyof ExtensionConfig>(
  key: K,
  value: ExtensionConfig[K]
): Promise<void> {
  await vscode.workspace
    .getConfiguration(SECTION)
    .update(key, value, vscode.ConfigurationTarget.Global);
  refreshConfigCache();
}
