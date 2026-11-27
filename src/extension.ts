import * as vscode from 'vscode';
import { fetchQuota, resetQuotaBackoff, runDiagnostics } from './api/quotaService';
import { getConfig, refreshConfigCache, updateSetting } from './config';
import { getLabels, resolveLocale } from './i18n';
import { AvatarPack, QuotaSnapshot } from './types';
import { resolveCustomAvatarPaths } from './ui/avatarPaths';
import { StatusBarController } from './ui/statusBar';
import { QuotaWebviewPanel } from './ui/webviewPanel';

let snapshot: QuotaSnapshot | null = null;
let lastError: string | null = null;
let isFetching = false;
let consecutiveErrors = 0;

export function activate(context: vscode.ExtensionContext): void {
  const outputChannel = vscode.window.createOutputChannel('Antigravity Quota Monitor');
  const statusBar = new StatusBarController();

  const currentLabels = () => {
    const cfg = getConfig();
    return getLabels(resolveLocale(cfg.language, vscode.env.language));
  };

  let panel: QuotaWebviewPanel;

  const chooseCustomFolder = async (): Promise<void> => {
    const labels = currentLabels();
    const picked = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: labels.pickCustomConfirm,
      title: labels.pickCustomTitle,
    });
    if (!picked || !picked.length) return;

    const dir = picked[0].fsPath;
    await updateSetting('customAvatarDir', dir);
    await updateSetting('avatarPack', 'custom');

    const resolved = resolveCustomAvatarPaths(dir);
    const missing = Object.values(resolved).filter(v => v === null).length;
    void vscode.window.showInformationMessage(
      missing > 0 ? labels.customPartialMsg(missing) : labels.customSavedMsg(dir)
    );
    panel.syncConfigAndData(snapshot, lastError, getConfig(), currentLabels());
  };

  const selectAvatarPack = async (explicit?: AvatarPack): Promise<void> => {
    const labels = currentLabels();
    let chosen = explicit;

    if (!chosen) {
      const pick = await vscode.window.showQuickPick(
        [
          { label: labels.packJmc, description: labels.pickPackJmcDesc, pack: 'jmc' as const },
          { label: labels.packMinimal, description: labels.pickPackMinimalDesc, pack: 'minimal' as const },
          { label: labels.packCustom, description: labels.pickPackCustomDesc, pack: 'custom' as const },
        ],
        { placeHolder: labels.pickPackPlaceholder }
      );
      if (!pick) return;
      chosen = pick.pack;
    }

    if (chosen === 'custom' && !getConfig().customAvatarDir) {
      await chooseCustomFolder();
      return;
    }

    await updateSetting('avatarPack', chosen);
    panel.syncConfigAndData(snapshot, lastError, getConfig(), currentLabels());
  };

  const refreshQuota = async (manual = false): Promise<void> => {
    if (isFetching) return;
    isFetching = true;
    try {
      const labels = currentLabels();
      const result = await fetchQuota(labels, manual);
      if (result.snapshot) {
        snapshot = result.snapshot;
        lastError = null;
        consecutiveErrors = 0;
      } else {
        lastError = result.error || labels.errNoResponse;
        consecutiveErrors++;
        if (lastError === labels.errServerNotFound || consecutiveErrors >= 2) {
          snapshot = null;
        }
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      consecutiveErrors++;
      if (consecutiveErrors >= 2) {
        snapshot = null;
      }
    } finally {
      isFetching = false;
    }

    const cfg = getConfig();
    const labels = currentLabels();
    statusBar.renderQuota(snapshot, lastError, cfg, labels);
    panel.postUpdate(snapshot, lastError, cfg, labels);
  };

  panel = new QuotaWebviewPanel(context.extensionUri, {
    onRefresh: () => {
      resetQuotaBackoff();
      void refreshQuota(true);
    },
    onSelectPack: pack => void selectAvatarPack(pack),
    onChooseCustomFolder: () => void chooseCustomFolder(),
    onToggleAnimation: () => void vscode.commands.executeCommand('antigravityQuota.toggleAnimation'),
  });

  let pollTimer: NodeJS.Timeout | undefined;
  const schedulePoll = (): void => {
    if (pollTimer) clearInterval(pollTimer);
    const ms = getConfig().refreshInterval * 1000;
    pollTimer = setInterval(() => {
      void refreshQuota(false);
    }, ms);
  };

  let windowFocused = vscode.window.state.focused;

  // Lightweight color tick for the logo only (540ms, zero tooltip or Date formatting).
  const logoTimer = setInterval(() => {
    statusBar.tickLogoColor(getConfig().animate, windowFocused);
  }, 540);

  // Minute tick keeps countdown clocks fresh even when refreshInterval > 60s.
  const countdownTimer = setInterval(() => {
    if (snapshot) {
      statusBar.renderQuota(snapshot, lastError, getConfig(), currentLabels());
    }
  }, 60_000);

  const startupTimer = setTimeout(() => {
    void refreshQuota(false);
  }, 2000);

  context.subscriptions.push(
    outputChannel,
    statusBar,
    panel,
    vscode.commands.registerCommand('antigravityQuota.openPanel', () => {
      panel.openOrReveal(snapshot, lastError, getConfig(), currentLabels());
    }),
    vscode.commands.registerCommand('antigravityQuota.refresh', () => {
      resetQuotaBackoff();
      void refreshQuota(true);
    }),
    vscode.commands.registerCommand('antigravityQuota.toggleAnimation', async () => {
      const next = !getConfig().animate;
      await updateSetting('animate', next);
      const cfg = getConfig();
      const labels = currentLabels();
      statusBar.renderQuota(snapshot, lastError, cfg, labels);
      panel.postUpdate(snapshot, lastError, cfg, labels);
    }),
    vscode.commands.registerCommand('antigravityQuota.selectAvatarPack', () => selectAvatarPack()),
    vscode.commands.registerCommand('antigravityQuota.chooseCustomAvatars', () => chooseCustomFolder()),
    vscode.commands.registerCommand('antigravityQuota.diagnostics', async () => {
      const labels = currentLabels();
      outputChannel.show(true);
      outputChannel.appendLine(`--- Diagnostics ${new Date().toISOString()} ---`);
      const report = await runDiagnostics(labels);
      outputChannel.appendLine(JSON.stringify(report, null, 2));
    }),
    vscode.workspace.onDidChangeConfiguration(ev => {
      if (!ev.affectsConfiguration('antigravityQuota')) return;
      const cfg = refreshConfigCache();
      const labels = currentLabels();
      if (ev.affectsConfiguration('antigravityQuota.refreshInterval')) {
        schedulePoll();
      }
      statusBar.renderQuota(snapshot, lastError, cfg, labels);
      panel.syncConfigAndData(snapshot, lastError, cfg, labels);
    }),
    vscode.window.onDidChangeWindowState(state => {
      windowFocused = state.focused;
      if (!windowFocused) {
        statusBar.tickLogoColor(getConfig().animate, false);
      }
    }),
    {
      dispose: () => {
        clearTimeout(startupTimer);
        clearInterval(logoTimer);
        clearInterval(countdownTimer);
        if (pollTimer) clearInterval(pollTimer);
      },
    }
  );

  statusBar.renderQuota(snapshot, lastError, getConfig(), currentLabels());
  schedulePoll();
}

export function deactivate(): void {}
