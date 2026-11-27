import * as vscode from 'vscode';
import { escapeMarkdown } from '../api/parser';
import { formatLocalTime, formatTimeLeft, Labels } from '../i18n';
import { QuotaSnapshot } from '../types';

export function buildQuotaTooltip(
  snapshot: QuotaSnapshot | null,
  lastError: string | null,
  labels: Labels
): vscode.MarkdownString {
  const md = new vscode.MarkdownString(undefined, true);
  md.supportHtml = true;
  md.isTrusted = {
    enabledCommands: ['antigravityQuota.openPanel', 'antigravityQuota.refresh'],
  };

  md.appendMarkdown(`**${escapeMarkdown(labels.tooltipHeader)}**  \n`);
  md.appendMarkdown(`*${escapeMarkdown(labels.tooltipAuthor)}* · [${escapeMarkdown(labels.tooltipWebsite)}](https://jmcaamanog.com)\n\n`);

  if (!snapshot) {
    md.appendMarkdown(`${escapeMarkdown(labels.tooltipNoData)}\n\n`);
    if (lastError) {
      md.appendMarkdown(`${escapeMarkdown(labels.tooltipReason)}: ${escapeMarkdown(lastError)}\n\n`);
    }
  } else {
    for (const g of snapshot.grupos) {
      md.appendMarkdown(`**${escapeMarkdown(g.nombre)}**\n\n`);
      md.appendMarkdown(
        `| ${escapeMarkdown(labels.tooltipColWindow)} | ${escapeMarkdown(labels.tooltipColLeft)} | ${escapeMarkdown(labels.tooltipColResets)} | ${escapeMarkdown(labels.tooltipColIn)} |\n|---|---:|---|---|\n`
      );
      for (const v of g.ventanas) {
        const resetState = !v.reinicio
          ? labels.tooltipNoUsage
          : v.reiniciada
            ? labels.resetDone
            : formatTimeLeft(v.reinicio);
        md.appendMarkdown(
          `| ${escapeMarkdown(v.nombre)} | **${v.restante}%** | ${escapeMarkdown(
            formatLocalTime(v.reinicio, labels.dateLocale)
          )} | ${escapeMarkdown(resetState)} |\n`
        );
      }
      md.appendMarkdown('\n');
    }
    md.appendMarkdown(
      `${escapeMarkdown(labels.updatedPrefix)}: ${escapeMarkdown(
        formatLocalTime(snapshot.actualizado, labels.dateLocale)
      )} · ${escapeMarkdown(labels.sourcePrefix)}: \`${escapeMarkdown(snapshot.origen)}\`\n\n`
    );
    if (lastError) {
      md.appendMarkdown(`${escapeMarkdown(labels.tooltipLastNotice)}: ${escapeMarkdown(lastError)}\n\n`);
    }
  }

  md.appendMarkdown(
    `[${escapeMarkdown(labels.tooltipOpenPanel)}](command:antigravityQuota.openPanel) · [${escapeMarkdown(
      labels.tooltipRefresh
    )}](command:antigravityQuota.refresh)`
  );
  return md;
}
