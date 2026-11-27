import * as path from 'path';
import * as vscode from 'vscode';
import { AVATAR_LEVELS } from '../api/parser';
import { AvatarLevel, AvatarPack } from '../types';
import { resolveCustomAvatarPaths } from './avatarPaths';

export interface ResolvedAvatars {
  uris: Record<AvatarLevel, string>;
  extraRoots: vscode.Uri[];
  activePack: AvatarPack;
  missingCustomCount: number;
}

export function buildAvatarMap(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  pack: AvatarPack,
  customDir: string
): ResolvedAvatars {
  const minimalMap = {} as Record<AvatarLevel, string>;
  for (const level of AVATAR_LEVELS) {
    const uri = vscode.Uri.joinPath(extensionUri, 'media', 'avatars', 'minimal', `${level}.svg`);
    minimalMap[level] = webview.asWebviewUri(uri).toString();
  }

  if (pack === 'minimal') {
    return {
      uris: minimalMap,
      extraRoots: [],
      activePack: 'minimal',
      missingCustomCount: 0,
    };
  }

  if (pack === 'jmc') {
    const jmcMap = {} as Record<AvatarLevel, string>;
    for (const level of AVATAR_LEVELS) {
      const uri = vscode.Uri.joinPath(extensionUri, 'media', 'avatars', 'jmc', `${level}.png`);
      jmcMap[level] = webview.asWebviewUri(uri).toString();
    }
    return {
      uris: jmcMap,
      extraRoots: [],
      activePack: 'jmc',
      missingCustomCount: 0,
    };
  }

  // Custom folder with seamless per-level fallback to Minimal SVGs.
  const customPaths = resolveCustomAvatarPaths(customDir);
  const customMap = {} as Record<AvatarLevel, string>;
  let missingCustomCount = 0;

  for (const level of AVATAR_LEVELS) {
    const filePath = customPaths[level];
    if (filePath) {
      customMap[level] = webview.asWebviewUri(vscode.Uri.file(filePath)).toString();
    } else {
      customMap[level] = minimalMap[level];
      missingCustomCount++;
    }
  }

  const extraRoots: vscode.Uri[] = [];
  if (customDir && customDir.trim()) {
    extraRoots.push(vscode.Uri.file(path.resolve(customDir.trim())));
  }

  return {
    uris: customMap,
    extraRoots,
    activePack: 'custom',
    missingCustomCount,
  };
}
