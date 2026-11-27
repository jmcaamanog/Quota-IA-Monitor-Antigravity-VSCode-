import * as crypto from 'crypto';
import * as vscode from 'vscode';
import { avatarLevel, COLORS, stateColor } from '../api/parser';
import { formatLocalTime, formatTimeLeft, Labels } from '../i18n';
import { AvatarLevel, AvatarPack, ExtensionConfig, QuotaSnapshot } from '../types';
import { buildAvatarMap, ResolvedAvatars } from './avatars';

export interface PanelCallbacks {
  onRefresh: () => void;
  onSelectPack: (pack: AvatarPack) => void;
  onChooseCustomFolder: () => void;
  onToggleAnimation: () => void;
}

export class QuotaWebviewPanel implements vscode.Disposable {
  private panel: vscode.WebviewPanel | null = null;
  private resolvedAvatars: ResolvedAvatars | null = null;
  private lastResourceKey = '';

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly callbacks: PanelCallbacks
  ) {}

  public isOpen(): boolean {
    return this.panel !== null;
  }

  public openOrReveal(
    snapshot: QuotaSnapshot | null,
    lastError: string | null,
    cfg: ExtensionConfig,
    labels: Labels
  ): void {
    const resourceKey = `${cfg.avatarPack}|${cfg.customAvatarDir}`;
    if (this.panel) {
      if (resourceKey !== this.lastResourceKey) {
        this.rebuildHtml(cfg, labels);
      }
      this.panel.reveal(vscode.ViewColumn.Beside);
      this.postUpdate(snapshot, lastError, cfg, labels);
      return;
    }

    const mediaRoot = vscode.Uri.joinPath(this.extensionUri, 'media');
    const customRoot =
      cfg.customAvatarDir && cfg.customAvatarDir.trim()
        ? [vscode.Uri.file(cfg.customAvatarDir.trim())]
        : [];

    this.panel = vscode.window.createWebviewPanel(
      'antigravityQuotaMonitor',
      labels.panelTitle,
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        localResourceRoots: [mediaRoot, ...customRoot],
      }
    );

    this.panel.iconPath = vscode.Uri.joinPath(this.extensionUri, 'media', 'icon.png');

    this.panel.webview.onDidReceiveMessage((msg: { tipo?: string; pack?: string; url?: string }) => {
      if (!msg) return;
      if (msg.tipo === 'listo') {
        this.postUpdate(snapshot, lastError, cfg, labels);
      } else if (msg.tipo === 'actualizar') {
        this.callbacks.onRefresh();
      } else if (msg.tipo === 'cambiarPack' && (msg.pack === 'jmc' || msg.pack === 'minimal' || msg.pack === 'custom')) {
        this.callbacks.onSelectPack(msg.pack);
      } else if (msg.tipo === 'elegirCarpeta') {
        this.callbacks.onChooseCustomFolder();
      } else if (msg.tipo === 'alternarAnimacion') {
        this.callbacks.onToggleAnimation();
      } else if (msg.tipo === 'abrirUrl' && msg.url === 'https://jmcaamanog.com') {
        void vscode.env.openExternal(vscode.Uri.parse(msg.url));
      }
    });

    this.panel.onDidDispose(() => {
      this.panel = null;
      this.resolvedAvatars = null;
      this.lastResourceKey = '';
    });

    this.rebuildHtml(cfg, labels);
    this.postUpdate(snapshot, lastError, cfg, labels);
  }

  public syncConfigAndData(
    snapshot: QuotaSnapshot | null,
    lastError: string | null,
    cfg: ExtensionConfig,
    labels: Labels
  ): void {
    if (!this.panel) return;
    const resourceKey = `${cfg.avatarPack}|${cfg.customAvatarDir}`;
    if (resourceKey !== this.lastResourceKey) {
      // Ensure localResourceRoots includes any newly picked custom folder.
      const mediaRoot = vscode.Uri.joinPath(this.extensionUri, 'media');
      const customRoot =
        cfg.customAvatarDir && cfg.customAvatarDir.trim()
          ? [vscode.Uri.file(cfg.customAvatarDir.trim())]
          : [];
      this.panel.webview.options = {
        enableScripts: true,
        localResourceRoots: [mediaRoot, ...customRoot],
      };
      this.rebuildHtml(cfg, labels);
    }
    this.panel.title = labels.panelTitle;
    this.postUpdate(snapshot, lastError, cfg, labels);
  }

  public postUpdate(
    snapshot: QuotaSnapshot | null,
    lastError: string | null,
    cfg: ExtensionConfig,
    labels: Labels
  ): void {
    if (!this.panel) return;
    const payload = this.buildViewModel(snapshot, lastError, cfg, labels);
    void this.panel.webview.postMessage({ tipo: 'datos', datos: payload });
  }

  private rebuildHtml(cfg: ExtensionConfig, labels: Labels): void {
    if (!this.panel) return;
    this.lastResourceKey = `${cfg.avatarPack}|${cfg.customAvatarDir}`;
    this.resolvedAvatars = buildAvatarMap(
      this.panel.webview,
      this.extensionUri,
      cfg.avatarPack,
      cfg.customAvatarDir
    );
    this.panel.webview.html = this.buildHtml(this.panel.webview, this.resolvedAvatars.uris, cfg, labels);
  }

  private buildViewModel(
    snapshot: QuotaSnapshot | null,
    lastError: string | null,
    cfg: ExtensionConfig,
    labels: Labels
  ) {
    const grupos = (snapshot?.grupos ?? []).map(g => ({
      id: g.id,
      nombre: g.nombre,
      ventanas: g.ventanas.map(v => ({
        tipo: v.tipo,
        nombre: v.nombre,
        restante: v.restante,
        usado: v.usado,
        nivel: avatarLevel(v.restante),
        color: stateColor(v.restante),
        reinicio: v.reinicio ? formatLocalTime(v.reinicio, labels.dateLocale) : labels.noUsageYet,
        falta: !v.reinicio
          ? labels.fullQuota
          : v.reiniciada
            ? labels.resetDone
            : formatTimeLeft(v.reinicio),
        tieneReinicio: Boolean(v.reinicio),
      })),
    }));

    const allRemaining = grupos.flatMap(g => g.ventanas.map(v => v.restante));
    const lowest = allRemaining.length ? Math.min(...allRemaining) : null;

    return {
      grupos,
      nivelGeneral: avatarLevel(lowest),
      actualizado: snapshot ? formatLocalTime(snapshot.actualizado, labels.dateLocale) : null,
      origen: snapshot ? snapshot.origen : null,
      error: lastError,
      animar: cfg.animate,
      tema: cfg.theme,
      pack: cfg.avatarPack,
      customMissingCount: this.resolvedAvatars?.missingCustomCount ?? 0,
      hasCustomDir: Boolean(cfg.customAvatarDir),
      textos: {
        panelTitle: labels.panelTitle,
        panelSubtitle: labels.panelSubtitle,
        multiAiBadge: labels.multiAiBadge,
        refreshBtn: labels.refreshBtn,
        updatedPrefix: labels.updatedPrefix,
        noDataPrefix: labels.noDataPrefix,
        noDataHint: labels.noDataHint,
        remainingWord: labels.remainingWord,
        resetsAt: labels.resetsAt,
        timeLeft: labels.timeLeft,
        groupGemini: labels.groupGemini,
        groupClaudeGpt: labels.groupClaudeGpt,
        window5h: labels.window5h,
        window7d: labels.window7d,
        avatarPackLabel: labels.avatarPackLabel,
        packJmc: labels.packJmc,
        packMinimal: labels.packMinimal,
        packCustom: labels.packCustom,
        chooseFolderBtn: labels.chooseFolderBtn,
        animBtn: cfg.animate ? labels.animOnBtn : labels.animOffBtn,
        customWarn:
          cfg.avatarPack === 'custom' && (this.resolvedAvatars?.missingCustomCount ?? 0) > 0
            ? labels.customMissingWarn(this.resolvedAvatars?.missingCustomCount ?? 0)
            : '',
        footerPrefix: labels.footerPrefix,
        footerWitty: labels.footerWitty,
        footerSiteLabel: labels.footerSiteLabel,
        moods: labels.moods,
      },
    };
  }

  private buildHtml(
    webview: vscode.Webview,
    avatars: Record<AvatarLevel, string>,
    cfg: ExtensionConfig,
    labels: Labels
  ): string {
    const nonce = crypto.randomBytes(16).toString('base64');
    const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'panel.css'));
    const jsUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'panel.js'));

    const initJson = JSON.stringify({
      avatars,
      colors: {
        gemini: COLORS.blue,
        claude_gpt: COLORS.blueLight,
        fallback: COLORS.green,
      },
    }).replace(/</g, '\\u003c');

    return `<!doctype html>
<html lang="${labels.locale}">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${cssUri.toString()}">
  <title>${labels.panelTitle}</title>
</head>
<body data-theme="${cfg.theme}">
  <header class="cabecera">
    <div class="perfil">
      <img class="avatar-cabecera" id="img-cabecera" src="${avatars[80]}" alt="AI Quota Avatar">
      <div>
        <div class="titulo-row">
          <h1 id="panel-title">${labels.panelTitle}</h1>
          <span class="badge-multi" id="badge-multi">${labels.multiAiBadge}</span>
        </div>
        <div class="autor" id="panel-subtitle">${labels.panelSubtitle}</div>
      </div>
    </div>
    <div class="acciones">
      <button class="btn" id="btn-anim" type="button">${cfg.animate ? labels.animOnBtn : labels.animOffBtn}</button>
      <button class="btn btn-primary" id="btn-act" type="button">${labels.refreshBtn}</button>
    </div>
  </header>

  <div class="acento"></div>

  <section class="toolbar">
    <div class="pack-group" role="group" aria-label="${labels.avatarPackLabel}">
      <span class="pack-label" id="pack-label">${labels.avatarPackLabel}:</span>
      <button class="pill" data-pack="jmc" type="button">${labels.packJmc}</button>
      <button class="pill" data-pack="minimal" type="button">${labels.packMinimal}</button>
      <button class="pill" data-pack="custom" type="button">${labels.packCustom}</button>
      <button class="btn btn-sm" id="btn-folder" type="button">${labels.chooseFolderBtn}</button>
    </div>
    <div class="sub" id="act">${labels.waitingData}</div>
  </section>

  <div class="aviso-custom" id="aviso-custom" hidden></div>
  <main id="grupos"></main>

  <footer class="pie">
    <div class="pie-witty" id="pie-witty">${labels.footerWitty}</div>
    <div class="pie-credit">
      <span id="pie-prefix">${labels.footerPrefix}</span>
      <strong>José Manuel Caamaño (JMC)</strong> ·
      <a href="#" id="link-web" data-url="https://jmcaamanog.com">${labels.footerSiteLabel} ↗</a>
    </div>
  </footer>

  <script nonce="${nonce}" id="panel-init" type="application/json">${initJson}</script>
  <script nonce="${nonce}" src="${jsUri.toString()}"></script>
</body>
</html>`;
  }

  public dispose(): void {
    this.panel?.dispose();
    this.panel = null;
  }
}
