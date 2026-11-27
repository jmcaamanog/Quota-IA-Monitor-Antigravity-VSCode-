import * as fs from 'fs';
import * as path from 'path';
import { AvatarLevel } from '../types';
import { AVATAR_LEVELS } from '../api/parser';

const SUPPORTED_EXTS = ['.png', '.svg', '.webp', '.gif', '.jpg', '.jpeg'];

function findImageInDir(resolvedDir: string, baseName: string): string | null {
  for (const ext of SUPPORTED_EXTS) {
    const candidate = path.resolve(resolvedDir, `${baseName}${ext}`);
    const rel = path.relative(resolvedDir, candidate);
    if (rel.startsWith('..') || path.isAbsolute(rel)) continue;
    try {
      const stat = fs.statSync(candidate);
      if (stat.isFile()) return candidate;
    } catch {
      // Ignore missing candidates.
    }
  }
  return null;
}

/**
 * Resolves custom avatar files in `dirPath` for each level (`100`, `80`, `60`, `40`, `20`, `10`, `0`),
 * falling back to `default.<ext>` if present, or `null` when missing.
 */
export function resolveCustomAvatarPaths(
  dirPath: string
): Record<AvatarLevel, string | null> {
  const result: Record<AvatarLevel, string | null> = {
    100: null,
    80: null,
    60: null,
    40: null,
    20: null,
    10: null,
    0: null,
  };

  if (!dirPath || !dirPath.trim()) return result;

  const resolvedDir = path.resolve(dirPath.trim());
  try {
    if (!fs.statSync(resolvedDir).isDirectory()) return result;
  } catch {
    return result;
  }

  const defaultFile = findImageInDir(resolvedDir, 'default');
  for (const level of AVATAR_LEVELS) {
    result[level] = findImageInDir(resolvedDir, String(level)) ?? defaultFile;
  }
  return result;
}
