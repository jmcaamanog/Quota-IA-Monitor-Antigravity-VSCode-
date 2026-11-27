import * as vscode from 'vscode';
import { COLORS, LOGO_CYCLE, renderProgressBar, stateColor } from '../api/parser';
import { formatCompactDH, formatCompactHM, Labels } from '../i18n';
import { ExtensionConfig, QuotaSnapshot, QuotaWindow } from '../types';
import { buildQuotaTooltip } from './tooltip';

const HEX = '⬢';
const CELLS = 10;

export class StatusBarController implements vscode.Disposable {
  private readonly itemLogo: vscode.StatusBarItem;
  private readonly itemGem5h: vscode.StatusBarItem;
  private readonly itemGem7d: vscode.StatusBarItem;
  private readonly itemOther5h: vscode.StatusBarItem;
  private frame = 0;

  constructor() {
    this.itemLogo = vscode.window.createStatusBarItem(
      'antigravityQuota.logo',
      vscode.StatusBarAlignment.Right,
      1004
    );
    this.itemGem5h = vscode.window.createStatusBarItem(
      'antigravityQuota.gemini5h',
      vscode.StatusBarAlignment.Right,
      1003
    );
    this.itemGem7d = vscode.window.createStatusBarItem(
      'antigravityQuota.gemini7d',
      vscode.StatusBarAlignment.Right,
      1002
    );
    this.itemOther5h = vscode.window.createStatusBarItem(
      'antigravityQuota.other5h',
      vscode.StatusBarAlignment.Right,
      1001
    );

    this.itemLogo.name = 'Antigravity Quota · Logo';
    this.itemGem5h.name = 'Antigravity Quota · Gemini (5h)';
    this.itemGem7d.name = 'Antigravity Quota · Gemini (7d)';
    this.itemOther5h.name = 'Antigravity Quota · Claude & GPT';

    for (const item of [this.itemLogo, this.itemGem5h, this.itemGem7d, this.itemOther5h]) {
      item.command = 'antigravityQuota.openPanel';
    }
    this.itemLogo.show();
  }

  /**
   * Lightweight animation tick: updates ONLY itemLogo.color so zero tooltip/date work runs every 540ms.
   */
  public tickLogoColor(animate: boolean, focused: boolean): void {
    if (!animate || !focused) {
      if (this.itemLogo.color !== COLORS.blue) {
        this.itemLogo.color = COLORS.blue;
      }
      return;
    }
    this.frame = (this.frame + 1) % LOGO_CYCLE.length;
    this.itemLogo.color = LOGO_CYCLE[this.frame];
  }

  /**
   * Updates status bar items and tooltip ONLY when data, config, or minute countdown changes.
   */
  public renderQuota(
    snapshot: QuotaSnapshot | null,
    lastError: string | null,
    cfg: ExtensionConfig,
    labels: Labels
  ): void {
    const label = cfg.statusBarLabel;
    this.itemLogo.text = label ? `${HEX} ${label}` : HEX;
    if (!cfg.animate) {
      this.itemLogo.color = COLORS.blue;
    }

    const tooltip = buildQuotaTooltip(snapshot, lastError, labels);
    for (const item of [this.itemLogo, this.itemGem5h, this.itemGem7d, this.itemOther5h]) {
      item.tooltip = tooltip;
    }

    const gemGroup = snapshot?.grupos.find(g => g.id === 'gemini') || snapshot?.grupos[0];
    const otherGroup = snapshot?.grupos.find(g => g.id === 'claude_gpt');
    const g5 = gemGroup?.ventanas.find(w => w.tipo === 'five_hour') ?? null;
    const g7 = gemGroup?.ventanas.find(w => w.tipo === 'seven_day') ?? null;
    const o5 = otherGroup?.ventanas.find(w => w.tipo === 'five_hour') ?? otherGroup?.ventanas[0] ?? null;

    if (cfg.statusBarMode === 'compact') {
      const allWindows = snapshot?.grupos.flatMap(g => g.ventanas) ?? [];
      const lowest = allWindows.length
        ? allWindows.reduce((a, b) => (a.restante <= b.restante ? a : b))
        : null;

      this.itemGem5h.text = lowest
        ? `${labels.compactLabel} ${renderProgressBar(lowest.restante, 8)} ${lowest.restante}%`
        : `${labels.compactLabel} ${'▱'.repeat(8)} —`;
      this.itemGem5h.color = stateColor(lowest?.restante ?? null);
      this.itemGem5h.show();
      this.itemGem7d.hide();
      this.itemOther5h.hide();
      return;
    }

    this.renderWindowItem(this.itemGem5h, '5h', g5, w => formatCompactHM(w.reinicio, w.reiniciada));
    this.itemGem5h.show();

    this.renderWindowItem(this.itemGem7d, '7d', g7, w => formatCompactDH(w.reinicio, w.reiniciada));
    this.itemGem7d.show();

    if (cfg.statusBarMode === 'all' && o5) {
      this.renderWindowItem(this.itemOther5h, 'C/G', o5, w => formatCompactHM(w.reinicio, w.reiniciada));
      this.itemOther5h.show();
    } else {
      this.itemOther5h.hide();
    }
  }

  private renderWindowItem(
    item: vscode.StatusBarItem,
    prefix: string,
    win: QuotaWindow | null,
    formatClock: (w: QuotaWindow) => string
  ): void {
    if (!win) {
      item.text = `${prefix} ${'▱'.repeat(CELLS)} —`;
      item.color = stateColor(null);
      return;
    }
    item.text = win.reinicio
      ? `${prefix} ${renderProgressBar(win.restante, CELLS)} ${win.restante}% $(clock) ${formatClock(win)}`
      : `${prefix} ${renderProgressBar(win.restante, CELLS)} ${win.restante}%`;
    item.color = stateColor(win.restante);
  }

  public dispose(): void {
    this.itemLogo.dispose();
    this.itemGem5h.dispose();
    this.itemGem7d.dispose();
    this.itemOther5h.dispose();
  }
}
