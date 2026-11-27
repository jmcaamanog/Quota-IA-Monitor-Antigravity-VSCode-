(() => {
  const vscode = acquireVsCodeApi();
  const initNode = document.getElementById('panel-init');
  const INIT = JSON.parse(initNode ? initNode.textContent : '{}');
  const AVATARS = INIT.avatars || {};
  const GROUP_COLORS = INIT.colors || {};

  const btnRefresh = document.getElementById('btn-act');
  const btnAnim = document.getElementById('btn-anim');
  const btnFolder = document.getElementById('btn-folder');
  const linkWeb = document.getElementById('link-web');
  const packButtons = Array.from(document.querySelectorAll('.pill[data-pack]'));
  const groupsContainer = document.getElementById('grupos');
  const cardMap = new Map();

  let currentTextos = {};

  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => vscode.postMessage({ tipo: 'actualizar' }));
  }
  if (btnAnim) {
    btnAnim.addEventListener('click', () => vscode.postMessage({ tipo: 'alternarAnimacion' }));
  }
  if (btnFolder) {
    btnFolder.addEventListener('click', () => vscode.postMessage({ tipo: 'elegirCarpeta' }));
  }
  for (const btn of packButtons) {
    btn.addEventListener('click', () => {
      vscode.postMessage({ tipo: 'cambiarPack', pack: btn.dataset.pack });
    });
  }
  if (linkWeb) {
    linkWeb.addEventListener('click', ev => {
      ev.preventDefault();
      vscode.postMessage({ tipo: 'abrirUrl', url: linkWeb.dataset.url });
    });
  }

  function setFace(imgEl, level, title, animatePop) {
    if (!imgEl) return;
    const src = AVATARS[level] || AVATARS[80];
    if (imgEl.dataset.nivel !== String(level)) {
      imgEl.src = src;
      imgEl.dataset.nivel = String(level);
      if (animatePop) {
        imgEl.classList.add('pop');
        setTimeout(() => imgEl.classList.remove('pop'), 260);
      }
    }
    if (title) imgEl.title = title;
  }

  function buildCard(key, name) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.key = key;

    const row = document.createElement('div');
    row.className = 'fila';
    const nom = document.createElement('span');
    nom.className = 'nom';
    nom.textContent = name;
    const cifras = document.createElement('span');
    cifras.className = 'cifras';
    const etq = document.createElement('span');
    etq.className = 'etq-resto';
    etq.textContent = currentTextos.remainingWord || 'remaining';
    const pct = document.createElement('span');
    pct.className = 'pct';
    pct.textContent = '—';
    cifras.append(etq, pct);
    row.append(nom, cifras);

    const trackWrap = document.createElement('div');
    trackWrap.className = 'pista-wrap';
    const track = document.createElement('div');
    track.className = 'pista';
    const fill = document.createElement('div');
    fill.className = 'relleno';
    const marker = document.createElement('div');
    marker.className = 'marcador';
    const img = document.createElement('img');
    img.src = AVATARS[80] || '';
    img.alt = 'AI Quota Avatar';
    marker.appendChild(img);
    track.append(fill, marker);
    trackWrap.appendChild(track);

    const meta = document.createElement('div');
    meta.className = 'meta';
    const m1 = document.createElement('span');
    m1.className = 'm1 vacio';
    m1.textContent = `${currentTextos.resetsAt || 'Resets'}: —`;
    const m2 = document.createElement('span');
    m2.className = 'm2 vacio';
    m2.textContent = `${currentTextos.timeLeft || 'In'}: —`;
    meta.append(m1, m2);

    card.append(row, trackWrap, meta);
    return card;
  }

  function updateCard(card, win) {
    const fill = card.querySelector('.relleno');
    const marker = card.querySelector('.marcador');
    const img = card.querySelector('.marcador img');
    const pctEl = card.querySelector('.pct');
    const etq = card.querySelector('.etq-resto');
    const m1 = card.querySelector('.m1');
    const m2 = card.querySelector('.m2');
    const moods = currentTextos.moods || {};

    if (!win) {
      pctEl.textContent = '—';
      etq.textContent = '';
      fill.style.width = '0%';
      marker.style.left = '0%';
      setFace(img, 80, currentTextos.noDataPrefix || 'No data', false);
      m1.textContent = `${currentTextos.resetsAt || 'Resets'}: —`;
      m2.textContent = `${currentTextos.timeLeft || 'In'}: —`;
      m1.classList.add('vacio');
      m2.classList.add('vacio');
      return;
    }

    const remaining = Math.max(0, Math.min(100, Number(win.restante) || 0));
    const used = 100 - remaining;
    pctEl.textContent = `${remaining}%`;
    etq.textContent =
      win.usado > 0
        ? `${currentTextos.remainingWord || 'remaining'} (${win.usado}%)`
        : currentTextos.remainingWord || 'remaining';
    fill.style.width = `${remaining}%`;
    fill.style.background = win.color;
    marker.style.left = `${used}%`;

    const moodLabel = moods[win.nivel] ? ` · ${moods[win.nivel]}` : '';
    setFace(img, win.nivel, `${remaining}%${moodLabel}`, true);

    m1.textContent = win.tieneReinicio
      ? `${currentTextos.resetsAt || 'Resets'}: ${win.reinicio}`
      : win.reinicio;
    m2.textContent = win.tieneReinicio
      ? `${currentTextos.timeLeft || 'In'}: ${win.falta}`
      : win.falta;
    m1.classList.toggle('vacio', !win.tieneReinicio);
    m2.classList.toggle('vacio', !win.tieneReinicio);
  }

  function renderGroups(groups) {
    const list =
      groups && groups.length
        ? groups
        : [
            {
              id: 'gemini',
              nombre: currentTextos.groupGemini || 'Gemini Models',
              ventanas: [
                { tipo: 'five_hour', nombre: currentTextos.window5h || 'Session (5 h)', _empty: true },
                { tipo: 'seven_day', nombre: currentTextos.window7d || 'Weekly (7 days)', _empty: true },
              ],
            },
            {
              id: 'claude_gpt',
              nombre: currentTextos.groupClaudeGpt || 'Claude & GPT Models',
              ventanas: [
                { tipo: 'five_hour', nombre: currentTextos.window5h || 'Session (5 h)', _empty: true },
                { tipo: 'seven_day', nombre: currentTextos.window7d || 'Weekly (7 days)', _empty: true },
              ],
            },
          ];

    const sig = list.map(g => `${g.id}:${g.ventanas.map(v => `${v.tipo}=${v.nombre}`).join(',')}`).join('|');
    if (groupsContainer.dataset.firma !== sig) {
      groupsContainer.textContent = '';
      cardMap.clear();
      groupsContainer.dataset.firma = sig;

      for (const g of list) {
        const sec = document.createElement('div');
        sec.className = 'seccion';

        const tit = document.createElement('div');
        tit.className = 'seccion-titulo';
        const dotColor = GROUP_COLORS[g.id] || GROUP_COLORS.fallback || '#00B95C';
        const dot = document.createElement('span');
        dot.className = 'punto';
        dot.style.background = dotColor;
        dot.style.color = dotColor;
        const span = document.createElement('span');
        span.textContent = g.nombre;
        tit.append(dot, span);
        sec.appendChild(tit);

        for (const v of g.ventanas) {
          const key = `${g.id}:${v.tipo}`;
          const card = buildCard(key, v.nombre);
          cardMap.set(key, card);
          sec.appendChild(card);
        }
        groupsContainer.appendChild(sec);
      }
    }

    requestAnimationFrame(() => {
      for (const g of list) {
        for (const v of g.ventanas) {
          const card = cardMap.get(`${g.id}:${v.tipo}`);
          if (card) updateCard(card, v._empty ? null : v);
        }
      }
    });
  }

  window.addEventListener('message', ev => {
    const d = ev.data && ev.data.datos;
    if (!d) return;

    currentTextos = d.textos || {};
    document.body.dataset.theme = d.tema || 'antigravity';
    document.body.classList.toggle('pausado', d.animar === false);

    if (currentTextos.panelTitle) {
      const h1 = document.getElementById('panel-title');
      if (h1) h1.textContent = currentTextos.panelTitle;
    }
    if (currentTextos.panelSubtitle) {
      const subTitle = document.getElementById('panel-subtitle');
      if (subTitle) subTitle.textContent = currentTextos.panelSubtitle;
    }
    if (currentTextos.multiAiBadge) {
      const badge = document.getElementById('badge-multi');
      if (badge) badge.textContent = currentTextos.multiAiBadge;
    }
    if (btnRefresh && currentTextos.refreshBtn) btnRefresh.textContent = currentTextos.refreshBtn;
    if (btnAnim && currentTextos.animBtn) btnAnim.textContent = currentTextos.animBtn;
    if (btnFolder && currentTextos.chooseFolderBtn) btnFolder.textContent = currentTextos.chooseFolderBtn;

    const packLabel = document.getElementById('pack-label');
    if (packLabel && currentTextos.avatarPackLabel) {
      packLabel.textContent = `${currentTextos.avatarPackLabel}:`;
    }

    for (const btn of packButtons) {
      const p = btn.dataset.pack;
      btn.classList.toggle('active', p === d.pack);
      if (p === 'jmc' && currentTextos.packJmc) btn.textContent = currentTextos.packJmc;
      if (p === 'minimal' && currentTextos.packMinimal) btn.textContent = currentTextos.packMinimal;
      if (p === 'custom' && currentTextos.packCustom) btn.textContent = currentTextos.packCustom;
    }

    if (btnFolder) {
      btnFolder.hidden = d.pack !== 'custom' && !d.hasCustomDir;
    }

    const warnBox = document.getElementById('aviso-custom');
    if (warnBox) {
      if (currentTextos.customWarn) {
        warnBox.textContent = currentTextos.customWarn;
        warnBox.hidden = false;
      } else {
        warnBox.hidden = true;
      }
    }

    const footerWitty = document.getElementById('pie-witty');
    if (footerWitty && currentTextos.footerWitty) footerWitty.textContent = currentTextos.footerWitty;
    const footerPrefix = document.getElementById('pie-prefix');
    if (footerPrefix && currentTextos.footerPrefix) footerPrefix.textContent = currentTextos.footerPrefix;

    const sub = document.getElementById('act');
    if (sub) {
      if (d.actualizado) {
        sub.textContent = `${currentTextos.updatedPrefix || 'Updated'}: ${d.actualizado}${
          d.origen ? ` · ${d.origen}` : ''
        }`;
      } else {
        sub.textContent = d.error
          ? `${currentTextos.noDataPrefix || 'No data'}: ${d.error}`
          : currentTextos.noDataHint || '';
      }
    }

    const headerAvatar = document.getElementById('img-cabecera');
    const level = d.nivelGeneral != null ? d.nivelGeneral : 80;
    const moods = currentTextos.moods || {};
    setFace(headerAvatar, level, moods[level] || 'JMC', false);
    renderGroups(d.grupos);
  });

  vscode.postMessage({ tipo: 'listo' });
})();
