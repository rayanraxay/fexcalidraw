/* ============================================================
   Fexcalidraw — UI chrome
   Toolbar · properties panel · menus · palette · dialogs
   ============================================================ */
'use strict';

(function () {
  const S = App.S;
  const $ = (sel) => document.querySelector(sel);
  const UI = (App.UI = {});
  const scene = App.scene;

  /* ================= icons ================= */
  const I = (paths, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${extra}>${paths}</svg>`;

  const ICON = {
    menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>', 'stroke-width="1.6"'),
    lock: I('<rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
    hand: I('<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V6a1.5 1.5 0 0 1 3 0v7.5c0 3.6-2.4 6-5.5 6S7 17.5 6 15l-1.4-3.6a1.4 1.4 0 0 1 2.6-1L8 12"/>'),
    select: I('<path d="M5 3l14 8.5-6.2 1.6L10 20 5 3z"/>', 'fill="currentColor" stroke-width="1.2"'),
    rect: I('<rect x="4" y="5" width="16" height="14" rx="2"/>'),
    diamond: I('<path d="M12 3l9 9-9 9-9-9 9-9z"/>'),
    ellipse: I('<circle cx="12" cy="12" r="8.5"/>'),
    arrow: I('<path d="M4 18L19 5M19 5h-6M19 5v6"/>'),
    line: I('<path d="M4 20L20 4"/>'),
    draw: I('<path d="M3 17c3-1 4-5 7-6s3 4 6 3 4-4 5-6"/><path d="M3 20c4-1 5-3 9-3"/>'),
    text: I('<path d="M5 6V4.5h14V6M12 4.5V20M9 20h6"/>', 'stroke-width="1.6"'),
    image: I('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-5 4 4 3-3 4 4"/>'),
    eraser: I('<path d="M8 20h11M3.5 15.5l7-7a2 2 0 0 1 2.8 0l4.2 4.2a2 2 0 0 1 0 2.8l-4 4H8l-4.5-4z"/>'),
    more: I('<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>'),
    frame: I('<path d="M7 3v18M17 3v18M3 7h18M3 17h18"/>'),
    undo: I('<path d="M9 7L4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 0 12h-2" transform="translate(0 -4)"/>'),
    redo: I('<path d="M15 7l5 5-5 5"/><path d="M20 12h-9a6 6 0 0 0 0 12h2" transform="translate(0 -4)"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    minus: I('<path d="M5 12h14"/>'),
    fit: I('<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>'),
    help: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.4 2.6c-.8.3-1 .9-1 1.7"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>'),
    share: I('<path d="M12 3v11M12 3L8 7M12 3l4 4"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/>'),
    export: I('<path d="M12 15V4M12 4L8 8M12 4l4 4"/><path d="M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>'),
    save: I('<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 4v5h6V4M8 20v-6h8v6"/>'),
    folder: I('<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-10z"/>'),
    moon: I('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
    sun: I('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
    grid: I('<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>'),
    zen: I('<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/><circle cx="12" cy="12" r="2.4"/>'),
    trash: I('<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>'),
    copy: I('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 5H6a1 1 0 0 0-1 1v10"/>'),
    align: I('<path d="M4 4v16M8 8h9M8 16h6"/>'),
    group: I('<rect x="3.5" y="3.5" width="8" height="8" rx="1.5"/><rect x="12.5" y="12.5" width="8" height="8" rx="1.5"/>'),
    bring: I('<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M4 10V5.5A1.5 1.5 0 0 1 5.5 4H10M20 14v4.5a1.5 1.5 0 0 1-1.5 1.5H14"/>'),
  };

  UI.ICON = ICON;

  /* ================= toolbar ================= */
  const TOOLS = [
    { id: 'lock', icon: 'lock', label: 'Keep selected tool active after drawing', toggle: 'lock' },
    { id: 'hand', icon: 'hand', label: 'Hand (panning tool) — H' },
    { id: 'selection', icon: 'select', label: 'Selection — V', key: '1' },
    { id: 'rectangle', icon: 'rect', label: 'Rectangle — R', key: '2' },
    { id: 'diamond', icon: 'diamond', label: 'Diamond — D', key: '3' },
    { id: 'ellipse', icon: 'ellipse', label: 'Ellipse — O', key: '4' },
    { id: 'arrow', icon: 'arrow', label: 'Arrow — A', key: '5' },
    { id: 'line', icon: 'line', label: 'Line — L', key: '6' },
    { id: 'draw', icon: 'draw', label: 'Draw — P', key: '7' },
    { id: 'text', icon: 'text', label: 'Text — T', key: '8' },
    { id: 'image', icon: 'image', label: 'Insert image', key: '9' },
    { id: 'eraser', icon: 'eraser', label: 'Eraser — E', key: '0' },
    { id: 'frame', icon: 'frame', label: 'Frame tool — F', sep: true },
    { id: 'more', icon: 'more', label: 'More tools' },
  ];

  function buildToolbar() {
    const bar = $('#toolbar');
    bar.innerHTML = TOOLS.map((t) => {
      const digit = t.key ? `<span class="kbd-hint">${t.key}</span>` : '';
      return `${t.sep ? '<span class="tool-sep"></span>' : ''}
        <button class="tool" data-tool="${t.id}" data-label="${t.label}" aria-label="${t.label}" aria-pressed="false">
          ${ICON[t.icon] || ''}${t.id === 'selection' || t.id === 'hand' ? '' : digit}
        </button>`;
    }).join('');
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tool]');
      if (!btn) return;
      const id = btn.dataset.tool;
      if (id === 'more') { UI.showMoreMenu(btn); return; }
      if (id === 'lock') { S.lockedTool = !S.lockedTool; UI.sync(); return; }
      if (id === 'image') { UI.pickImage(); return; }
      if (id === 'frame') { toast('Frames are not part of this clone'); return; }
      UI.setTool(id);
    });
    bar.addEventListener('pointerenter', (e) => {
      const btn = e.target.closest('[data-label]');
      if (btn) $('#toolbarHint').textContent = '';
    }, true);
  }

  UI.setTool = function setTool(tool, { keepEditing = false } = {}) {
    if (S.editingId && !keepEditing) App.commitText();
    S.tool = tool;
    if (tool !== 'selection' && tool !== 'hand') UI.hideWelcome();
    document.body.className = document.body.className.replace(/tool-\S+/g, '').trim();
    document.body.classList.add('tool-' + tool);
    UI.sync();
    App.render();
  };

  /* ================= colour picker ================= */
  /** open the full palette popover for the given row ('stroke' | 'bg') */
  UI.openColorPicker = function openColorPicker(kind, anchorEl) {
    const pop = $('#colorpicker');
    if (!pop.hidden && pop.dataset.kind === kind) { pop.hidden = true; return; }
    closeMenus();
    pop.dataset.kind = kind;
    const isBg = kind === 'bg';
    const all = isBg ? App.PALETTE.background : App.PALETTE.stroke;
    const cur = isBg ? S.style.background : S.style.stroke;

    const cells = all.map((c) => {
      const cls = c === 'transparent' ? 'cp-cell transparent' : 'cp-cell';
      const style = c === 'transparent' ? '' : `background:${c}`;
      return `<button class="${cls} ${c === cur ? 'active' : ''}" data-pick="${c}" style="${style}" title="${c}"></button>`;
    }).join('');

    pop.innerHTML = `
      <div class="cp-title">${isBg ? 'Background' : 'Stroke'} colors</div>
      <div class="cp-grid">${cells}</div>
      <div class="cp-sub">Hex code</div>
      <div class="cp-hex">
        <span>#</span>
        <input id="cpInput" value="${cur === 'transparent' ? 'transparent' : cur.replace('#', '')}" spellcheck="false" autocomplete="off">
        <input type="color" class="cp-native" id="cpNative" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#1e1e1e'}">
      </div>
      <p class="cp-tip">Pick any colour, or type a hex code and press Enter.</p>`;

    const r = anchorEl.getBoundingClientRect();
    pop.hidden = false;
    const ph = pop.getBoundingClientRect();
    const left = Math.min(r.right + 8, window.innerWidth - ph.width - 12);
    const top = Math.min(r.top, window.innerHeight - ph.height - 12);
    pop.style.left = `${Math.max(8, left)}px`;
    pop.style.top = `${Math.max(8, top)}px`;

    const apply = (color) => {
      const patch = isBg ? { background: color } : { stroke: color };
      if (S.selectedIds.size) App.updateStyleOfSelection(patch);
      Object.assign(S.style, patch);
      App.render();
      UI.sync();
      UI.openColorPicker(kind, anchorEl); // re-render popover state
      pop.hidden = false;
    };

    pop.onclick = (e) => {
      const cell = e.target.closest('[data-pick]');
      if (cell) { apply(cell.dataset.pick); return; }
    };
    const input = pop.querySelector('#cpInput');
    input.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      let v = input.value.trim();
      if (v === 'transparent') { apply('transparent'); return; }
      if (!v.startsWith('#')) v = '#' + v;
      if (/^#[0-9a-f]{6}$/i.test(v) || /^#[0-9a-f]{3}$/i.test(v)) apply(v);
    });
    input.addEventListener('focus', () => { pop.dataset.typing = '1'; });
    input.addEventListener('blur', () => { delete pop.dataset.typing; });
    pop.querySelector('#cpNative').addEventListener('input', (ev) => apply(ev.target.value));
    setTimeout(() => input.focus(), 0);
  };

  /* ================= properties panel ================= */
  UI.sync = function sync() {
    const els = scene.selected();
    const bar = $('#toolbar');
    bar.querySelectorAll('[data-tool]').forEach((b) => {
      const id = b.dataset.tool;
      let on = false;
      if (id === 'lock') on = S.lockedTool;
      else if (id === 'hand') on = S.tool === 'hand';
      else on = S.tool === id;
      b.setAttribute('aria-pressed', String(on));
    });

    const panel = $('#panel');
    if (els.length) {
      panel.hidden = false;
      renderPanel(els);
    } else if (S.tool !== 'selection' && S.tool !== 'hand') {
      panel.hidden = false;
      renderPanel([]);
    } else {
      panel.hidden = true;
    }
    UI.syncHistory();
    UI.syncZoom();
  };

  UI.syncHistory = function syncHistory() {
    const u = $('[data-act="undo"]');
    const r = $('[data-act="redo"]');
    if (u) u.disabled = !App.history.past.length;
    if (r) r.disabled = !App.history.future.length;
  };

  UI.syncZoom = function syncZoom() {
    const lab = $('#zoomlabel');
    if (lab) lab.textContent = `${Math.round(S.view.zoom * 100)}%`;
  };

  /**
   * A colour row: the five quick swatches plus the "more" chip that opens the
   * full picker. The more chip paints the current colour (or a colour-wheel
   * pattern) rather than a plus sign, so the row reads as six colours.
   */
  function colorRow(kind, all, active) {
    const QUICK = 5;
    const quick = all.slice(0, QUICK);
    const cells = quick.map((c) => swatchBtn(kind, c, active === c)).join('');
    const isCustom = active && !quick.includes(active);
    const moreStyle = isCustom
      ? `background:${active === 'transparent' ? '#fff' : active}`
      : 'background:conic-gradient(from 210deg,#e03131,#f08c00,#2f9e44,#1971c2,#7048e8,#e03131)';
    const more = `<button class="pbtn more-swatch" data-picker="${kind}" aria-pressed="${!!isCustom}" title="More colors…">
        <span class="swatch more ${isCustom ? 'sel' : ''}" style="${moreStyle}"></span></button>`;
    return `<div class="prow">${cells}${more}</div>`;
  }

  const strokeSwatches = () =>
    App.PALETTE.stroke
      .map(
        (c, i) => `<button class="pbtn" data-stroke="${c}" aria-pressed="${S.style.stroke === c}" title="Stroke ${i + 1}">
          <span class="swatch" style="background:${c}"></span></button>`
      )
      .join('');

  const bgSwatches = () =>
    App.PALETTE.background
      .map(
        (c) => `<button class="pbtn" data-bg="${c}" aria-pressed="${S.style.background === c}">
          <span class="swatch ${c === 'transparent' ? 'transparent' : ''}" style="${c === 'transparent' ? '' : `background:${c}`}"></span></button>`
      )
      .join('');

  function renderPanel(els) {
    const panel = $('#panel');
    const has = els.length > 0;
    const selStyle = has ? els[els.length - 1] : S.style;
    const anyText = els.some((e) => e.type === 'text');
    const anyContainer = els.some((e) => ['rectangle', 'ellipse', 'diamond'].includes(e.type));
    const allLocked = has && els.every((e) => e.locked);
    const multi = els.length > 1;

    const grp = (label, inner, cls = '') => `<div class="pgroup ${cls}"><div class="plabel">${label}</div>${inner}</div>`;

    let html = '';
    const textOnly = has && els.every((e) => e.type === 'text');

    if (!textOnly) {
      html += grp('Stroke', colorRow('stroke', App.PALETTE.stroke, selStyle.stroke));
      html += grp('Background', colorRow('bg', App.PALETTE.background, selStyle.background));
      html += grp(
        'Fill',
        `<div class="prow">
          ${pbtn('fillStyle', 'hachure', fillIcon('hachure'), selStyle.fillStyle === 'hachure', 'Hachure')}
          ${pbtn('fillStyle', 'cross-hatch', fillIcon('cross-hatch'), selStyle.fillStyle === 'cross-hatch', 'Cross-hatch')}
          ${pbtn('fillStyle', 'solid', fillIcon('solid'), selStyle.fillStyle === 'solid', 'Solid')}
        </div>`
      );
      html += grp(
        'Stroke width',
        `<div class="prow">
          ${pbtn('strokeWidth', 1, widthIcon(1), selStyle.strokeWidth === 1, 'Thin')}
          ${pbtn('strokeWidth', 2, widthIcon(2), selStyle.strokeWidth === 2, 'Bold')}
          ${pbtn('strokeWidth', 4, widthIcon(4), selStyle.strokeWidth === 4, 'Extra bold')}
        </div>`
      );
      html += grp(
        'Stroke style',
        `<div class="prow">
          ${pbtn('strokeStyle', 'solid', lineIcon('solid'), selStyle.strokeStyle === 'solid', 'Solid')}
          ${pbtn('strokeStyle', 'dashed', lineIcon('dashed'), selStyle.strokeStyle === 'dashed', 'Dashed')}
          ${pbtn('strokeStyle', 'dotted', lineIcon('dotted'), selStyle.strokeStyle === 'dotted', 'Dotted')}
        </div>`
      );
      html += grp(
        'Sloppiness',
        `<div class="prow">
          ${pbtn('roughness', 0, slopIcon('architect'), selStyle.roughness === 0, 'Architect')}
          ${pbtn('roughness', 1, slopIcon('artist'), selStyle.roughness === 1, 'Artist')}
          ${pbtn('roughness', 2, slopIcon('cartoonist'), selStyle.roughness === 2, 'Cartoonist')}
        </div>`
      );
      if (els.every((e) => e.type === 'rectangle' || e.type === 'diamond') || !has) {
        html += grp(
          'Edges',
          `<div class="prow">
            ${pbtn('edges', 'sharp', edgeIcon('sharp'), S.style.edges === 'sharp', 'Sharp')}
            ${pbtn('edges', 'round', edgeIcon('round'), S.style.edges === 'round', 'Round')}
          </div>`
        );
      }
      if (els.some((e) => e.type === 'arrow' || e.type === 'line')) {
        html += grp(
          'Arrowheads',
          `<div class="prow">
            ${pbtn('arrowheadEnd', 'arrow', headIcon('arrow'), S.style.arrowheadEnd === 'arrow', 'Arrow')}
            ${pbtn('arrowheadEnd', 'triangle', headIcon('triangle'), S.style.arrowheadEnd === 'triangle', 'Triangle')}
            ${pbtn('arrowheadEnd', 'bar', headIcon('bar'), S.style.arrowheadEnd === 'bar', 'Bar')}
            ${pbtn('arrowheadEnd', 'dot', headIcon('dot'), S.style.arrowheadEnd === 'dot', 'Dot')}
            ${pbtn('arrowheadEnd', null, headIcon('none'), S.style.arrowheadEnd === null, 'None')}
          </div>`
        );
        html += grp(
          'Line style',
          `<div class="prow">
            ${pbtn('lineStyle', 'sharp', lineStyleIcon('sharp'), (selStyle.lineStyle || 'sharp') === 'sharp', 'Sharp')}
            ${pbtn('lineStyle', 'round', lineStyleIcon('round'), selStyle.lineStyle === 'round', 'Curved')}
            ${pbtn('lineStyle', 'elbow', lineStyleIcon('elbow'), selStyle.lineStyle === 'elbow', 'Elbow')}
          </div>`
        );
      }
    }

    if (textOnly || (anyText && !multi)) {
      html += grp('Font family', `<div class="prow">
        ${pbtn('fontFamily', 'hand', fontIcon('Virgil', 'hand'), selStyle.fontFamily === 'hand', 'Hand-drawn')}
        ${pbtn('fontFamily', 'normal', fontIcon('Normal', 'normal'), selStyle.fontFamily === 'normal', 'Normal')}
        ${pbtn('fontFamily', 'code', fontIcon('Code', 'code'), selStyle.fontFamily === 'code', 'Code')}
      </div>`);
      html += grp('Font size', `<div class="prow">
        ${pbtn('fontSize', 16, sizeIcon('S'), selStyle.fontSize === 16, 'Small')}
        ${pbtn('fontSize', 20, sizeIcon('M'), selStyle.fontSize === 20, 'Medium')}
        ${pbtn('fontSize', 28, sizeIcon('L'), selStyle.fontSize === 28, 'Large')}
        ${pbtn('fontSize', 36, sizeIcon('XL'), selStyle.fontSize === 36, 'Extra large')}
      </div>`);
      if (textOnly) {
        html += grp('Text align', `<div class="prow">
          ${pbtn('textAlign', 'left', alignIcon('left'), S.style.textAlign === 'left', 'Left')}
          ${pbtn('textAlign', 'center', alignIcon('center'), S.style.textAlign === 'center', 'Center')}
          ${pbtn('textAlign', 'right', alignIcon('right'), S.style.textAlign === 'right', 'Right')}
        </div>`);
      }
    }

    html += grp(
      'Opacity',
      `<input type="range" min="0" max="100" step="10" value="${has ? Math.round(els[0].opacity ?? 100) : 100}" data-opacity>
       <div class="prange-labels"><span>0</span><span>100</span></div>`
    );

    if (has) {
      html += grp(
        'Layers',
        `<div class="prow">
          ${pbtn('z', 'back', layerIcon('back'), false, 'Send to back')}
          ${pbtn('z', 'backward', layerIcon('backward'), false, 'Send backward')}
          ${pbtn('z', 'forward', layerIcon('forward'), false, 'Bring forward')}
          ${pbtn('z', 'front', layerIcon('front'), false, 'Bring to front')}
        </div>`
      );
      if (multi) {
        html += grp(
          'Align',
          `<div class="prow">
            ${pbtn('align', 'left', alignObj('left'), false, 'Align left')}
            ${pbtn('align', 'cx', alignObj('cx'), false, 'Align horizontal center')}
            ${pbtn('align', 'right', alignObj('right'), false, 'Align right')}
            ${pbtn('align', 'top', alignObj('top'), false, 'Align top')}
            ${pbtn('align', 'cy', alignObj('cy'), false, 'Align vertical center')}
            ${pbtn('align', 'bottom', alignObj('bottom'), false, 'Align bottom')}
          </div>`
        );
      }
      html += grp(
        'Actions',
        `<div class="prow">
          ${pbtn('action', 'duplicate', ICON.copy, false, 'Duplicate — Ctrl+D')}
          ${pbtn('action', 'group', ICON.group, false, multi ? 'Group — Ctrl+G' : 'Group needs 2+ elements')}
          ${pbtn('action', 'lock', ICON.lock, allLocked, allLocked ? 'Unlock' : 'Lock')}
          ${pbtn('action', 'delete', ICON.trash, false, 'Delete — Del')}
          ${pbtn('action', 'link', ICON.share, false, 'Export')}
        </div>`
      );
    }

    panel.innerHTML = html;

    /* Dragging the opacity slider must not rebuild the panel: replacing the
       innerHTML would destroy the slider node and end the drag. Apply the
       value straight to the elements and only record history on release. */
    let opacityDragging = false;
    panel.oninput = (e) => {
      if (!e.target.matches('[data-opacity]')) return;
      const v = +e.target.value;
      if (!opacityDragging) { opacityDragging = true; App.history.push(); }
      S.style.opacity = v;
      if (has) {
        for (const el of scene.selected()) el.opacity = v;
        App.render();
      }
    };
    panel.onchange = (e) => {
      if (!e.target.matches('[data-opacity]') || !opacityDragging) return;
      opacityDragging = false;
      App.history.push();
      UI.sync();
    };

    panel.onclick = (e) => {
      const picker = e.target.closest('[data-picker]');
      if (picker) { UI.openColorPicker(picker.dataset.picker, picker); return; }
      const b = e.target.closest('[data-stroke],[data-bg],[data-fillStyle],[data-strokeWidth],[data-strokeStyle],[data-roughness],[data-edges],[data-arrowheadEnd],[data-lineStyle],[data-fontFamily],[data-fontSize],[data-textAlign],[data-Z],[data-align],[data-action],[data-z]');
      if (!b) return;
      const d = b.dataset;
      const apply = (patch) => {
        if (has) App.updateStyleOfSelection(patch);
        Object.assign(S.style, patch);
        if (!has) { App.render(); UI.sync(); }
      };
      if (d.stroke) apply({ stroke: d.stroke });
      if (d.bg) apply({ background: d.bg });
      if (d.fillstyle) apply({ fillStyle: d.fillstyle });
      if (d.strokewidth) apply({ strokeWidth: +d.strokewidth });
      if (d.strokestyle) apply({ strokeStyle: d.strokestyle });
      if (d.roughness) apply({ roughness: +d.roughness });
      if (d.edges) {
        apply({ edges: d.edges });
        if (has) for (const el of scene.selected()) if (el.type === 'rectangle') el.roundness = d.edges === 'round' ? { type: 3 } : null;
        App.render();
      }
      if (d.arrowheadend !== undefined) apply({ arrowheadEnd: d.arrowheadend || null });
      if (d.linestyle) apply({ lineStyle: d.linestyle });
      if (d.fontfamily) apply({ fontFamily: d.fontfamily });
      if (d.fontsize) apply({ fontSize: +d.fontsize });
      if (d.textalign) apply({ textAlign: d.textalign });
      if (d.z) App.zOrder(d.z);
      if (d.align) App.alignSelection(d.align);
      if (d.action) {
        if (d.action === 'duplicate') App.duplicateSelection();
        if (d.action === 'delete') App.deleteSelection();
        if (d.action === 'group') (multi ? App.groupSelection() : App.ungroupSelection());
        if (d.action === 'lock') App.lockSelection();
        if (d.action === 'link') UI.exportFile();
      }
      e.preventDefault();
    };
  }

  const swatchBtn = (kind, color, active) =>
    `<button class="pbtn" data-${kind}="${color}" aria-pressed="${active}">
       <span class="swatch ${color === 'transparent' ? 'transparent' : ''} ${active ? 'sel' : ''}" style="${color === 'transparent' ? '' : `background:${color}`}"></span>
     </button>`;

  const pbtn = (kind, value, inner, active, title) =>
    `<button class="pbtn" data-${kind.toLowerCase()}="${value === null ? '' : value}" aria-pressed="${!!active}" title="${title}">${inner}</button>`;

  /* small inline icons for the panel */
  const fillIcon = (t) => {
    if (t === 'solid') return `<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" fill="currentColor" opacity=".9"/></svg>`;
    if (t === 'cross-hatch') return `<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3 8l5-5M3 13l10-10M3 18L18 3M8 18L18 8M13 18l5-5" stroke="currentColor" stroke-width=".9"/></svg>`;
    return `<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M6 15L16 5M9 16l8-8" stroke="currentColor" stroke-width=".9"/></svg>`;
  };
  const widthIcon = (w) => `<svg viewBox="0 0 20 20"><path d="M3 10h14" stroke="currentColor" stroke-width="${w * 1.4 + .6}" stroke-linecap="round"/></svg>`;
  const lineIcon = (t) => `<svg viewBox="0 0 20 20"><path d="M3 10h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" ${t === 'dashed' ? 'stroke-dasharray="4 3"' : t === 'dotted' ? 'stroke-dasharray="1 3"' : ''}/></svg>`;
  const slopIcon = (t) => {
    if (t === 'architect') return `<svg viewBox="0 0 20 20"><path d="M3 13h14" stroke="currentColor" stroke-width="1.6"/><path d="M3 7h14" stroke="currentColor" stroke-width="1.6"/></svg>`;
    if (t === 'cartoonist') return `<svg viewBox="0 0 20 20"><path d="M3 14c3-2 4 1 7 0s4-3 7-1" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M3 8c3-2 4 1 7 0s4-3 7-1" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
    return `<svg viewBox="0 0 20 20"><path d="M3 13c3-1 4-2 7-1s4 2 7 1" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M3 7c3-1 4-2 7-1s4 2 7 1" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  };
  const edgeIcon = (t) => t === 'sharp'
    ? `<svg viewBox="0 0 20 20"><path d="M4 16V4h12" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="4" cy="4" r="1.4" fill="currentColor"/></svg>`
    : `<svg viewBox="0 0 20 20"><path d="M4 16V8a4 4 0 0 1 4-4h8" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="4" cy="8" r="1.4" fill="currentColor"/></svg>`;
  const lineStyleIcon = (t) => {
    const d = t === 'sharp' ? 'M3 16L17 4'
      : t === 'round' ? 'M3 16C3 8 8 4 17 4'
        : 'M3 16v-5a2 2 0 0 1 2-2h7a2 2 0 0 0 2-2V4';
    return `<svg viewBox="0 0 20 20"><path d="${d}" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
  };
  const headIcon = (t) => {
    const paths = {
      arrow: 'M3 10h12M9 6l4 4-4 4',
      triangle: 'M3 10h9M8 6l4 4-4 4z',
      bar: 'M3 10h11M14 5v10',
      dot: 'M3 10h10M15 10a2 2 0 1 0 .01 0',
      none: 'M3 10h13',
    };
    return `<svg viewBox="0 0 20 20"><path d="${paths[t]}" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  const fontIcon = (label, t) => `<span style="font-family:${App.FONTS[t].css};font-size:15px;line-height:1;color:var(--text)">Aa</span>`;
  const sizeIcon = (s) => `<span style="font-size:${s === 'S' ? 11 : s === 'M' ? 13 : s === 'L' ? 15 : 17}px;font-weight:500;line-height:1">Aa</span>`;
  const alignIcon = (t) => {
    const xs = { left: 3, center: 10, right: 17 };
    return `<svg viewBox="0 0 20 20"><path d="M${xs[t]} 4v12" stroke="currentColor" stroke-width="1.2"/><path d="M4 7h12M4 13h12" stroke="currentColor" stroke-width="1.6" opacity="${t === 'center' ? 1 : 1}"/></svg>`;
  };
  const alignObj = (t) => {
    if (t === 'left') return `<svg viewBox="0 0 20 20"><path d="M3 3v14" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="6" width="9" height="3" rx="1" fill="currentColor" opacity=".5"/><rect x="6" y="11" width="6" height="3" rx="1" fill="currentColor" opacity=".5"/></svg>`;
    if (t === 'right') return `<svg viewBox="0 0 20 20"><path d="M17 3v14" stroke="currentColor" stroke-width="1.3"/><rect x="5" y="6" width="9" height="3" rx="1" fill="currentColor" opacity=".5"/><rect x="8" y="11" width="6" height="3" rx="1" fill="currentColor" opacity=".5"/></svg>`;
    if (t === 'cx') return `<svg viewBox="0 0 20 20"><path d="M10 3v14" stroke="currentColor" stroke-width="1.3"/><rect x="5" y="6" width="10" height="3" rx="1" fill="currentColor" opacity=".5"/><rect x="7" y="11" width="6" height="3" rx="1" fill="currentColor" opacity=".5"/></svg>`;
    if (t === 'top') return `<svg viewBox="0 0 20 20"><path d="M3 3h14" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="6" width="3" height="9" rx="1" fill="currentColor" opacity=".5"/><rect x="11" y="6" width="3" height="6" rx="1" fill="currentColor" opacity=".5"/></svg>`;
    if (t === 'bottom') return `<svg viewBox="0 0 20 20"><path d="M3 17h14" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="5" width="3" height="9" rx="1" fill="currentColor" opacity=".5"/><rect x="11" y="8" width="3" height="6" rx="1" fill="currentColor" opacity=".5"/></svg>`;
    return `<svg viewBox="0 0 20 20"><path d="M10 3v14" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="5" width="3" height="10" rx="1" fill="currentColor" opacity=".5"/><rect x="11" y="7" width="3" height="6" rx="1" fill="currentColor" opacity=".5"/></svg>`;
  };
  const layerIcon = (t) => {
    const map = {
      back: '<path d="M4 4h8v8H4z" opacity=".4"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
      backward: '<rect x="4" y="8" width="8" height="8" rx="1"/><rect x="8" y="4" width="8" height="8" rx="1" opacity=".4"/>',
      forward: '<rect x="8" y="4" width="8" height="8" rx="1"/><rect x="4" y="8" width="8" height="8" rx="1" opacity=".4"/>',
      front: '<rect x="4" y="4" width="8" height="8" rx="1" opacity=".4"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    };
    return `<svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.3" fill="none">${map[t]}</svg>`;
  };

  /* ================= top-left / top-right ================= */
  function buildTopLeft() {
    const el = $('#topleft');
    el.innerHTML = `<button class="brand-btn" data-act="menu" aria-label="Main menu">${ICON.menu}</button>`;
    el.onclick = () => UI.toggleMainMenu();
  }

  function buildTopRight() {
    const el = $('#topright');
    el.innerHTML = `
      <button class="btn" data-act="collab">${ICON.share}<span>Share</span></button>
      <button class="brand-btn" data-act="export" aria-label="Export">${ICON.export}</button>`;
    el.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'collab') UI.openCollabDialog();
      if (b.dataset.act === 'export') UI.openExportDialog();
    };
  }

  /* ================= zoom bar ================= */
  function buildZoom() {
    const el = $('#zoombar');
    el.innerHTML = `
      <button class="zbtn" data-act="zoom-out" aria-label="Zoom out">${ICON.minus}</button>
      <button class="zbtn" data-act="zoom-label" id="zoomlabel">100%</button>
      <button class="zbtn" data-act="zoom-in" aria-label="Zoom in">${ICON.plus}</button>
      <span class="tool-sep"></span>
      <button class="zbtn" data-act="undo" aria-label="Undo">${ICON.undo}</button>
      <button class="zbtn" data-act="redo" aria-label="Redo">${ICON.redo}</button>
      <span class="tool-sep"></span>
      <button class="zbtn" data-act="fit" aria-label="Zoom to fit">${ICON.fit}</button>`;
    el.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'zoom-in') App.setZoom(S.view.zoom * 1.15);
      if (act === 'zoom-out') App.setZoom(S.view.zoom / 1.15);
      if (act === 'zoom-label') cycleZoom();
      if (act === 'undo') App.history.undo();
      if (act === 'redo') App.history.redo();
      if (act === 'fit') App.zoomToFit();
    };
    const el2 = $('#helpbar');
    el2.innerHTML = ICON.help;
    el2.onclick = () => UI.openHelp();
  }

  const ZOOMS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 4];
  function cycleZoom() {
    const cur = S.view.zoom;
    const next = ZOOMS.find((z) => z > cur + 1e-4) ?? ZOOMS[0];
    App.setZoom(next);
  }

  /* ================= main menu ================= */
  function menuItem({ icon, label, key, act, sub, disabled, check }) {
    return `<button data-menu-act="${act}" ${disabled ? 'disabled' : ''}>
      <span class="mi">${check ? '<span class="mcheck">✓</span>' : icon || ''}</span>
      <span class="mt">${label}${sub ? `<span class="msub"><br>${sub}</span>` : ''}</span>
      ${key ? `<span class="mk">${key}</span>` : ''}
    </button>`;
  }
  const menuSep = '<div class="msep"></div>';
  const menuHead = (t) => `<div class="mhead">${t}</div>`;

  UI.toggleMainMenu = function toggleMainMenu() {
    const m = $('#mainmenu');
    if (!m.hidden) { m.hidden = true; return; }
    closeMenus();
    const isDark = S.theme === 'dark';
    m.innerHTML = `
      ${menuItem({ icon: ICON.folder, label: 'Open', key: 'Ctrl+O', act: 'open' })}
      ${menuItem({ icon: ICON.save, label: 'Save to…', key: 'Ctrl+S', act: 'save' })}
      ${menuItem({ icon: ICON.export, label: 'Export image…', key: 'Ctrl+Shift+E', act: 'export' })}
      ${menuSep}
      ${menuItem({ icon: ICON.zen, label: 'Zen mode', key: 'Alt+Z', act: 'zen' })}
      ${menuItem({ icon: ICON.grid, label: 'Show grid', act: 'grid', check: S.grid })}
      ${menuItem({ icon: S.snap ? ICON.grid : ICON.grid, label: 'Snap to grid', act: 'snap', check: S.snap })}
      ${menuItem({ icon: isDark ? ICON.sun : ICON.moon, label: isDark ? 'Light theme' : 'Dark theme', act: 'theme' })}
      ${menuSep}
      ${menuItem({ icon: ICON.copy, label: 'Duplicate', key: 'Ctrl+D', act: 'duplicate' })}
      ${menuItem({ icon: ICON.trash, label: 'Delete', key: 'Del', act: 'delete' })}
      ${menuItem({ icon: ICON.select, label: 'Select all', key: 'Ctrl+A', act: 'all' })}
      ${menuSep}
      ${menuHead('Help')}
      ${menuItem({ icon: ICON.help, label: 'Help', key: '?', act: 'help' })}
      ${menuItem({ icon: ICON.text, label: 'Keyboard shortcuts', key: '/', act: 'palette' })}
      ${menuItem({ icon: ICON.help, label: 'About', act: 'about' })}
    `;
    m.style.left = '16px';
    m.style.top = '64px';
    m.hidden = false;
    m.onclick = (e) => {
      const b = e.target.closest('[data-menu-act]');
      if (!b) return;
      const act = b.dataset.menuAct;
      closeMenus();
      switch (act) {
        case 'open': UI.openFile(); break;
        case 'save': UI.exportFile(); break;
        case 'export': UI.openExportDialog(); break;
        case 'zen': UI.toggleZen(); break;
        case 'grid': S.grid = !S.grid; toast('Grid placeholder — snap is what matters'); break;
        case 'snap': S.snap = !S.snap; toast(S.snap ? 'Snap to grid on' : 'Snap off'); break;
        case 'theme': UI.setTheme(S.theme === 'dark' ? 'light' : 'dark'); break;
        case 'duplicate': App.duplicateSelection(); break;
        case 'delete': App.deleteSelection(); break;
        case 'all': App.selectAll(); break;
        case 'help': UI.openHelp(); break;
        case 'palette': UI.openCommandPalette(); break;
        case 'about': UI.openAbout(); break;
      }
    };
  };

  UI.showMoreMenu = function showMoreMenu(anchor) {
    const m = $('#moremenu');
    if (!m.hidden) { m.hidden = true; return; }
    m.innerHTML = `
      ${menuItem({ icon: ICON.frame, label: 'Frame', key: 'F', act: 'frame', sub: 'not in this clone' })}
      ${menuItem({ icon: ICON.eraser, label: 'Eraser', key: '0', act: 'eraser' })}
      ${menuItem({ icon: ICON.image, label: 'Insert image', key: '9', act: 'image' })}
      ${menuItem({ icon: ICON.more, label: 'Web embed', act: 'embed', sub: 'not in this clone' })}
      ${menuSep}
      ${menuItem({ icon: ICON.lock, label: 'Lock / unlock selection', act: 'lock' })}
      ${menuItem({ icon: ICON.group, label: 'Group selection', key: 'Ctrl+G', act: 'group' })}
      ${menuItem({ icon: ICON.trash, label: 'Clear canvas', act: 'clear' })}
    `;
    const r = anchor.getBoundingClientRect();
    m.style.left = `${Math.max(8, Math.min(window.innerWidth - 240, r.left + r.width / 2 - 110))}px`;
    m.style.top = `${r.bottom + 8}px`;
    m.hidden = false;
    m.onclick = (e) => {
      const b = e.target.closest('[data-menu-act]');
      if (!b) return;
      const act = b.dataset.menuAct;
      closeMenus();
      if (act === 'eraser') UI.setTool('eraser');
      if (act === 'image') UI.pickImage();
      if (act === 'lock') App.lockSelection();
      if (act === 'group') App.groupSelection();
      if (act === 'clear') UI.clearCanvas();
      if (act === 'frame' || act === 'embed') toast('Not included in this clone');
    };
  };

  UI.showContextMenu = function showContextMenu(x, y) {
    const m = $('#ctxmenu');
    closeMenus();
    const hasSel = S.selectedIds.size > 0;
    const multi = S.selectedIds.size > 1;
    m.innerHTML = hasSel
      ? `
        ${menuItem({ icon: ICON.copy, label: 'Copy', key: 'Ctrl+C', act: 'copy' })}
        ${menuItem({ icon: ICON.copy, label: 'Paste', key: 'Ctrl+V', act: 'paste' })}
        ${menuItem({ icon: ICON.copy, label: 'Duplicate', key: 'Ctrl+D', act: 'duplicate' })}
        ${menuSep}
        ${menuItem({ icon: ICON.lock, label: S.elements && [...S.selectedIds].every((id) => (scene.byId(id) || {}).locked) ? 'Unlock' : 'Lock', act: 'lock' })}
        ${menuItem({ icon: ICON.group, label: multi ? 'Group selection' : 'Ungroup', key: 'Ctrl+G', act: 'group' })}
        ${menuItem({ icon: ICON.align, label: 'Bring to front', act: 'front' })}
        ${menuItem({ icon: ICON.align, label: 'Send to back', act: 'back' })}
        ${menuSep}
        ${menuItem({ icon: ICON.export, label: 'Save selection as PNG', act: 'save-png' })}
        ${menuItem({ icon: ICON.export, label: 'Save selection as SVG', act: 'save-svg' })}
        ${menuItem({ icon: ICON.export, label: 'Export selection…', act: 'export' })}
        ${menuItem({ icon: ICON.trash, label: 'Delete', key: 'Del', act: 'delete' })}`
      : `
        ${menuItem({ icon: ICON.copy, label: 'Paste', key: 'Ctrl+V', act: 'paste' })}
        ${menuItem({ icon: ICON.select, label: 'Select all', key: 'Ctrl+A', act: 'all' })}
        ${menuSep}
        ${menuItem({ icon: ICON.export, label: 'Save as PNG…', act: 'save-png' })}
        ${menuItem({ icon: ICON.export, label: 'Save as SVG…', act: 'save-svg' })}
        ${menuSep}
        ${menuItem({ icon: ICON.grid, label: 'Zoom to fit', key: 'Shift+1', act: 'fit' })}
        ${menuItem({ icon: ICON.fit, label: 'Reset zoom', key: 'Ctrl+0', act: 'resetzoom' })}`;
    m.style.left = `${Math.min(x, window.innerWidth - 220)}px`;
    m.style.top = `${Math.min(y, window.innerHeight - m.scrollHeight - 20)}px`;
    m.hidden = false;
    m.onclick = (e) => {
      const b = e.target.closest('[data-menu-act]');
      if (!b) return;
      const act = b.dataset.menuAct;
      closeMenus();
      const map = {
        copy: () => App.copySelection(),
        paste: () => App.pasteClipboard(),
        duplicate: () => App.duplicateSelection(),
        lock: () => App.lockSelection(),
        group: () => (multi ? App.groupSelection() : App.ungroupSelection()),
        front: () => App.zOrder('front'),
        back: () => App.zOrder('back'),
        delete: () => App.deleteSelection(),
        export: () => UI.openExportDialog(),
        'save-png': () => UI.saveQuick('png'),
        'save-svg': () => UI.saveQuick('svg'),
        all: () => App.selectAll(),
        fit: () => App.zoomToFit(),
        resetzoom: () => App.setZoom(1),
      };
      map[act] && map[act]();
    };
  };

  function closeMenus() {
    ['#mainmenu', '#ctxmenu', '#moremenu', '#colorpicker'].forEach((s) => { const el = $(s); if (el) el.hidden = true; });
  }
  UI.closeAllMenus = closeMenus;

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.menu') || e.target.closest('[data-act="menu"]') || e.target.closest('[data-tool="more"]') || e.target.closest('[data-picker]')) return;
    closeMenus();
  }, true);

  /* ================= command palette ================= */
  const COMMANDS = [
    { id: 'select-all', label: 'Select all', key: 'Ctrl+A', icon: ICON.select, run: () => App.selectAll() },
    { id: 'clear', label: 'Clear canvas', icon: ICON.trash, run: () => UI.clearCanvas() },
    { id: 'delete', label: 'Delete selection', key: 'Del', icon: ICON.trash, run: () => App.deleteSelection() },
    { id: 'duplicate', label: 'Duplicate selection', key: 'Ctrl+D', icon: ICON.copy, run: () => App.duplicateSelection() },
    { id: 'copy', label: 'Copy selection', key: 'Ctrl+C', icon: ICON.copy, run: () => App.copySelection() },
    { id: 'paste', label: 'Paste', key: 'Ctrl+V', icon: ICON.copy, run: () => App.pasteClipboard() },
    { id: 'group', label: 'Group selection', key: 'Ctrl+G', icon: ICON.group, run: () => App.groupSelection() },
    { id: 'ungroup', label: 'Ungroup selection', key: 'Ctrl+Shift+G', icon: ICON.group, run: () => App.ungroupSelection() },
    { id: 'lock', label: 'Lock / unlock selection', icon: ICON.lock, run: () => App.lockSelection() },
    { id: 'zoom-fit', label: 'Zoom to fit', key: 'Shift+1', icon: ICON.fit, run: () => App.zoomToFit() },
    { id: 'zoom-100', label: 'Zoom to 100%', key: 'Ctrl+0', icon: ICON.plus, run: () => App.setZoom(1) },
    { id: 'zen', label: 'Toggle zen mode', key: 'Alt+Z', icon: ICON.zen, run: () => UI.toggleZen() },
    { id: 'theme', label: 'Toggle dark mode', icon: ICON.moon, run: () => UI.setTheme(S.theme === 'dark' ? 'light' : 'dark') },
    { id: 'snap', label: 'Toggle snap to grid', icon: ICON.grid, run: () => { S.snap = !S.snap; toast(S.snap ? 'Snap on' : 'Snap off'); } },
    { id: 'export', label: 'Export image (PNG / SVG)', key: 'Ctrl+Shift+E', icon: ICON.export, run: () => UI.openExportDialog() },
    { id: 'export-json', label: 'Save to file (.excalidraw)', key: 'Ctrl+S', icon: ICON.save, run: () => UI.exportFile() },
    { id: 'open', label: 'Open file', key: 'Ctrl+O', icon: ICON.folder, run: () => UI.openFile() },
    { id: 'help', label: 'Keyboard shortcuts & help', key: '?', icon: ICON.help, run: () => UI.openHelp() },
    { id: 'welcome', label: 'Show welcome screen', icon: ICON.more, run: () => UI.showWelcome() },
    { id: 'collab', label: 'Live collaboration…', icon: ICON.share, run: () => UI.openCollabDialog() },
  ];

  let paletteIndex = 0;
  let paletteFiltered = [];

  UI.openCommandPalette = function openCommandPalette() {
    const p = $('#palette');
    p.hidden = false;
    const input = $('#paletteInput');
    input.value = '';
    paletteIndex = 0;
    renderPalette('');
    input.focus();
  };

  function renderPalette(q) {
    paletteFiltered = COMMANDS.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));
    paletteIndex = Math.min(paletteIndex, Math.max(0, paletteFiltered.length - 1));
    $('#paletteList').innerHTML = paletteFiltered
      .map((c, i) => `<div class="palette-item ${i === paletteIndex ? 'on' : ''}" data-ci="${i}">
        <span class="pi">${c.icon || ''}</span><span>${c.label}</span>${c.key ? `<span class="pk">${c.key}</span>` : ''}</div>`)
      .join('') || '<div class="palette-item" style="color:var(--text-faint)">No commands found</div>';
  }

  function runPalette(i) {
    const c = paletteFiltered[i];
    if (!c) return;
    $('#palette').hidden = true;
    c.run();
  }

  /* ================= dialogs ================= */
  function openDialog({ title, body, okLabel = 'Done', cancelLabel = 'Cancel', onOk, wide }) {
    const d = $('#dialog');
    $('#dialogTitle').textContent = title;
    $('#dialogBody').innerHTML = body || '';
    const ok = d.querySelector('[data-dialog-ok]');
    const cancel = d.querySelector('[data-dialog-cancel]');
    ok.textContent = okLabel;
    cancel.textContent = cancelLabel;
    ok.style.display = okLabel ? '' : 'none';
    cancel.style.display = cancelLabel ? '' : 'none';
    d.hidden = false;
    d.onclick = (e) => {
      if (e.target === d) closeDialog();
    };
    d.querySelector('[data-dialog-ok]').onclick = () => { const keep = onOk && onOk(d); if (keep !== true) closeDialog(); };
    d.querySelector('[data-dialog-cancel]').onclick = closeDialog;
    return d;
  }
  function closeDialog() { $('#dialog').hidden = true; }
  UI.openDialog = openDialog;
  UI.closeDialog = closeDialog;

  /* ================= export ================= */
  UI.openExportDialog = function openExportDialog() {
    const hasSel = S.selectedIds.size > 0;
    openDialog({
      title: 'Export image',
      body: `
        <div style="display:flex;flex-direction:column;gap:10px">
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="expDark" style="accent-color:#6965db"> Dark background</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="expSel" ${hasSel ? '' : 'disabled'} style="accent-color:#6965db"> Export selected only</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="expBg" checked style="accent-color:#6965db"> Background</label>
          <label style="display:flex;gap:8px;align-items:center">Scale
            <input type="range" id="expScale" min="1" max="4" step="1" value="2" style="flex:1">
            <span id="expScaleVal">2x</span>
          </label>
          <div style="display:flex;gap:8px;margin-top:4px">
            <button class="btn" id="expPng" style="flex:1">PNG</button>
            <button class="btn" id="expSvg" style="flex:1">SVG</button>
            <button class="btn" id="expClip" style="flex:1">Copy PNG</button>
          </div>
        </div>`,
      okLabel: '',
      cancelLabel: 'Close',
    });
    const d = $('#dialog');
    const scale = d.querySelector('#expScale');
    scale.oninput = () => { d.querySelector('#expScaleVal').textContent = scale.value + 'x'; };
    d.querySelector('#expPng').onclick = () => { exportPNG(+scale.value, d.querySelector('#expDark').checked, d.querySelector('#expSel').checked, d.querySelector('#expBg').checked); };
    d.querySelector('#expSvg').onclick = () => { exportSVG(d.querySelector('#expDark').checked, d.querySelector('#expSel').checked); };
    d.querySelector('#expClip').onclick = async () => {
      const blob = await renderBlob(+scale.value, d.querySelector('#expDark').checked, d.querySelector('#expSel').checked, true);
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('Copied to clipboard');
      } catch (err) { toast('Clipboard blocked by browser'); }
    };
  };

  function exportTargets(selOnly) {
    const els = selOnly && S.selectedIds.size ? scene.selected() : S.elements;
    return els.filter((e) => !e.isDeleted);
  }

  async function renderBlob(scale, dark, selOnly, hideBg) {
    const els = exportTargets(selOnly);
    if (!els.length) return null;
    const cv = document.createElement('canvas');
    App.renderToCanvas(cv, els, { scale });
    if (hideBg) return new Promise((res) => cv.toBlob(res, 'image/png'));
    const out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    const c = out.getContext('2d');
    c.fillStyle = dark ? '#121212' : '#ffffff';
    c.fillRect(0, 0, out.width, out.height);
    c.drawImage(cv, 0, 0);
    return new Promise((res) => out.toBlob(res, 'image/png'));
  }

  /**
   * Save straight to a file with no dialog, the way Excalidraw's context menu
   * does. Exports the selection when there is one, else the whole canvas.
   */
  UI.saveQuick = async function saveQuick(format) {
    const selOnly = S.selectedIds.size > 0;
    const els = exportTargets(selOnly);
    if (!els.length) { toast('Nothing to save'); return; }
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    if (format === 'png') {
      const blob = await renderBlob(2, S.theme === 'dark', selOnly, false);
      if (!blob) { toast('Nothing to save'); return; }
      download(blob, `fexcalidraw-${stamp}.png`);
      toast(selOnly ? 'Selection saved as PNG' : 'Canvas saved as PNG');
    } else {
      download(new Blob([svgMarkup(S.theme === 'dark', selOnly)], { type: 'image/svg+xml' }), `fexcalidraw-${stamp}.svg`);
      toast(selOnly ? 'Selection saved as SVG' : 'Canvas saved as SVG');
    }
  };

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function exportPNG(scale, dark, selOnly, bg) {
    if (!S.elements.length) { toast('Nothing to export'); return; }
    const blob = await renderBlob(scale, dark, selOnly, !bg);
    if (!blob) { toast('Nothing to export'); return; }
    download(blob, `fexcalidraw-${Date.now()}.png`);
    toast('PNG exported');
    closeDialog();
  }

  /**
   * Build the SVG document from the live scene, using rough.js's SVG generator
   * so the export keeps the hand-drawn look instead of turning into clean
   * geometric primitives.
   */
  function svgMarkup(dark, selOnly) {
    const els = exportTargets(selOnly);
    if (!els.length) return '';
    const b = App.geom.unionBBox(els);
    const pad = 16;
    const W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2);
    const NS = 'http://www.w3.org/2000/svg';

    /* rough.js's SVG renderer builds a <g> and returns it without inserting it,
       so each primitive's return value is the node to keep. */
    const scratch = document.createElementNS(NS, 'svg');
    const rc = RG.svg(scratch);

    const groups = [];
    const push = (node) => { if (node) groups.push(new XMLSerializer().serializeToString(node)); };

    for (const el of els) {
      const g = document.createElementNS(NS, 'g');
      if (el.angle) g.setAttribute('transform', `rotate(${el.angle} ${el.x + el.w / 2} ${el.y + el.h / 2})`);

      const opts = {
        seed: el.seed,
        stroke: el.stroke,
        strokeWidth: el.strokeWidth,
        roughness: el.roughness === 0 ? 0 : el.roughness === 1 ? 1 : 2.2,
        fill: el.background === 'transparent' ? undefined : el.background,
        fillStyle: el.fillStyle,
        hachureGap: el.strokeWidth * 4 + 2,
        hachureAngle: -41,
        fillWeight: el.strokeWidth * 0.8,
        preserveVertices: true,
      };
      if (el.strokeStyle === 'dashed') opts.strokeLineDash = [8, 8];
      if (el.strokeStyle === 'dotted') opts.strokeLineDash = [2, 6];

      const nodes = [];
      if (el.type === 'rectangle') {
        const r = el.roundness ? Math.min(Math.min(el.w, el.h) / 4, 32) : 0;
        nodes.push(r > 0.5
          ? rc.path(App.roundRectPath(el.x, el.y, el.w, el.h, r), opts)
          : rc.rectangle(el.x, el.y, el.w, el.h, opts));
      } else if (el.type === 'ellipse') {
        /* generate, fit to the box, then hand the fitted drawable to the SVG renderer */
        const drawable = App.fitDrawable(
          RG.generator().ellipse(el.x + el.w / 2, el.y + el.h / 2, el.w, el.h, opts),
          el.w, el.h, el.x, el.y
        );
        nodes.push(rc.draw(drawable));
      } else if (el.type === 'diamond') {
        nodes.push(rc.polygon([
          [el.x + el.w / 2, el.y], [el.x + el.w, el.y + el.h / 2],
          [el.x + el.w / 2, el.y + el.h], [el.x, el.y + el.h / 2],
        ], opts));
      } else if (el.type === 'line' || el.type === 'arrow' || el.type === 'draw') {
        const pts = App.linearPoints(el);
        nodes.push(rc.linearPath(pts, opts));
        if (el.type === 'arrow' && el.arrowheadEnd) {
          const a = pts[pts.length - 2], tip = pts[pts.length - 1];
          const ang = Math.atan2(tip[1] - a[1], tip[0] - a[0]);
          const len = Math.max(16, el.strokeWidth * 5.5 + 10), spread = Math.PI / 6;
          nodes.push(rc.linearPath([
            [tip[0] - len * Math.cos(ang - spread), tip[1] - len * Math.sin(ang - spread)],
            tip,
            [tip[0] - len * Math.cos(ang + spread), tip[1] - len * Math.sin(ang + spread)],
          ], { ...opts, fill: undefined }));
        }
      } else if (el.type === 'text') {
        const lines = String(el.text || '').split('\n');
        const fam = (App.FONTS[el.fontFamily] || App.FONTS.hand).css;
        const lh = el.fontSize * 1.25;
        lines.forEach((line, i) => {
          const node = document.createElementNS(NS, 'text');
          node.setAttribute('x', el.x);
          node.setAttribute('y', el.y + i * lh + el.fontSize * 0.95);
          node.setAttribute('fill', el.stroke);
          node.setAttribute('font-family', fam.replace(/"/g, "'"));
          node.setAttribute('font-size', el.fontSize);
          node.setAttribute('xml:space', 'preserve');
          node.textContent = line;
          nodes.push(node);
        });
      }

      for (const n of nodes) if (n) g.appendChild(n);
      if ((el.opacity ?? 100) < 100) g.setAttribute('opacity', (el.opacity / 100).toFixed(2));
      push(g);
    }

    const out = [];
    out.push(`<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="${b.x - pad} ${b.y - pad} ${W} ${H}">`);
    if (dark) out.push(`<rect x="${b.x - pad}" y="${b.y - pad}" width="${W}" height="${H}" fill="#121212"/>`);
    out.push(...groups);
    out.push('</svg>');
    return out.join('\n');
  }

  function exportSVG(dark, selOnly) {
    if (!exportTargets(selOnly).length) { toast('Nothing to export'); return; }
    download(new Blob([svgMarkup(dark, selOnly)], { type: 'image/svg+xml' }), `fexcalidraw-${Date.now()}.svg`);
    toast('SVG exported');
    closeDialog();
  }

  function escapeXml(s) { return s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }

  UI.exportFile = function exportFile() {
    const data = App.serialize();
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${(data.elements[0] || {}).id ? '' : ''}fexcalidraw-${Date.now()}.excalidraw`);
    toast('Saved to file');
  };

  UI.openFile = function openFile() { $('#fileinput').click(); };

  UI.pickImage = function pickImage() { $('#imginput').click(); };

  /* ================= collab / about / help ================= */
  UI.openCollabDialog = function openCollabDialog() {
    const room = Math.random().toString(36).slice(2, 10);
    openDialog({
      title: 'Live collaboration',
      body: `<p>Share this link with your team. Everyone with the link can draw together in real time.</p>
        <div style="display:flex;gap:8px;margin-top:10px">
          <input readonly id="collabLink" value="${location.href.split('?')[0]}?room=${room}" style="flex:1;border:1px solid var(--border);border-radius:8px;padding:8px;background:var(--canvas-bg);color:var(--text)">
          <button class="btn" id="copyLink">Copy</button>
        </div>
        <p style="margin-top:12px;color:var(--text-faint);font-size:12px">Real-time sync requires a backend; this clone shares the UI, not the server.</p>`,
      okLabel: '',
      cancelLabel: 'Close',
    });
    $('#copyLink').onclick = async () => {
      try { await navigator.clipboard.writeText($('#collabLink').value); toast('Link copied'); } catch (e) { $('#collabLink').select(); }
    };
  };

  UI.openAbout = function openAbout() {
    openDialog({
      title: 'About',
      body: `<p><strong>Fexcalidraw</strong> — virtual whiteboard for sketching hand-drawn like diagrams.</p>
        <p style="margin-top:8px">A UI/UX clone: canvas, hand-drawn rendering via rough.js, full property panel, bindings, text containers, export.</p>
        <p style="margin-top:8px;color:var(--text-faint)">An independent study project, not affiliated with Excalidraw Inc.</p>`,
      okLabel: '',
      cancelLabel: 'Close',
    });
  };

  UI.openHelp = function openHelp() {
    const rows = [
      ['Select', 'V / 1'], ['Rectangle', 'R / 2'], ['Diamond', 'D / 3'], ['Ellipse', 'O / 4'],
      ['Arrow', 'A / 5'], ['Line', 'L / 6'], ['Draw', 'P / 7'], ['Text', 'T / 8'],
      ['Image', '9'], ['Eraser', '0'], ['Pan', 'H or Space+drag'], ['Zoom', 'Ctrl + wheel'],
      ['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'], ['Copy / Paste', 'Ctrl+C / Ctrl+V'], ['Duplicate', 'Ctrl+D'],
      ['Delete', 'Del'], ['Group / Ungroup', 'Ctrl+G / Ctrl+Shift+G'], ['Lock', 'Ctrl+Shift+L'],
      ['Select all', 'Ctrl+A'], ['Zoom to fit', 'Shift+1'], ['Reset zoom', 'Ctrl+0'],
      ['Command palette', 'Ctrl+K or /'], ['Zen mode', 'Alt+Z'], ['Save to file', 'Ctrl+S'],
    ];
    openDialog({
      title: 'Keyboard shortcuts',
      body: `<div style="display:grid;grid-template-columns:1fr auto;gap:6px 18px;font-size:13px">${rows.map(([a, b]) => `<span>${a}</span><kbd style="font:inherit;color:var(--text);background:var(--island-bg);border:1px solid var(--border);border-radius:5px;padding:1px 6px;justify-self:end">${b}</kbd>`).join('')}</div>`,
      okLabel: '',
      cancelLabel: 'Close',
    });
  };

  /* ================= image insert ================= */
  UI.loadImageFile = function loadImageFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        App.history.push();
        const el = App.createShape('image', -img.width / 2, -img.height / 2, img.width, img.height);
        const v = S.view;
        const cx = (window.innerWidth / 2 - v.x) / v.zoom;
        const cy = (window.innerHeight / 2 - v.y) / v.zoom;
        el.x = cx - img.width / 2;
        el.y = cy - img.height / 2;
        el.src = reader.result;
        el.naturalW = img.width;
        el.naturalH = img.height;
        S.elements.push(el);
        S.selectedIds = new Set([el.id]);
        App.history.push();
        App.render();
        UI.sync();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  /* ================= theme / zen / toast ================= */
  UI.setTheme = function setTheme(t) {
    const prev = S.theme;
    S.theme = t;
    document.documentElement.dataset.theme = t;

    /* swap the palette, and recolour existing elements that were still using
       the previous theme's default ink so nothing goes invisible */
    const prevPal = App.PALETTE[prev] || App.PALETTE.light;
    const nextPal = App.PALETTE[t] || App.PALETTE.light;
    App.applyThemePalette(t);
    for (const el of S.elements) {
      const pi = prevPal.stroke.indexOf(el.stroke);
      if (pi >= 0) el.stroke = nextPal.stroke[pi];
      const bi = prevPal.background.indexOf(el.background);
      if (bi >= 0) el.background = nextPal.background[bi];
    }

    App.render();
    UI.sync();
  };

  UI.toggleZen = function toggleZen() {
    S.zen = !S.zen;
    document.body.classList.toggle('zen', S.zen);
    ['#toolbar', '#topleft', '#topright', '#zoombar', '#helpbar', '#panel', '#welcome', '#toolbarHint'].forEach((s) => {
      const el = $(s);
      if (el) el.style.visibility = S.zen ? 'hidden' : '';
    });
    toast(S.zen ? 'Zen mode — press Ctrl+E to exit' : 'Zen mode off');
  };

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
  }
  UI.toast = toast;
  window.toast = toast;

  UI.showWelcome = function () { $('#welcome').hidden = false; };
  UI.hideWelcome = function () { $('#welcome').hidden = true; };

  UI.clearCanvas = function clearCanvas() {
    if (!S.elements.length) return;
    openDialog({
      title: 'Clear the canvas?',
      body: '<p>This will remove all elements. You can still undo it.</p>',
      okLabel: 'Clear',
      onOk: () => {
        App.history.push();
        S.elements = [];
        S.selectedIds.clear();
        App.history.push();
        App.render();
        UI.sync();
        UI.showWelcome();
      },
    });
  };

  UI.cycleSelection = function cycleSelection(reverse) {
    const els = S.elements.filter((e) => !e.isDeleted && !e.locked);
    if (!els.length) return;
    const cur = els.findIndex((e) => S.selectedIds.has(e.id));
    const next = reverse ? (cur - 1 + els.length) % els.length : (cur + 1) % els.length;
    S.selectedIds = new Set([els[next].id]);
    App.render();
    UI.sync();
  };

  /* ================= wiring ================= */
  UI.init = function init() {
    buildToolbar();
    buildTopLeft();
    buildTopRight();
    buildZoom();

    $('#paletteInput').addEventListener('input', (e) => { paletteIndex = 0; renderPalette(e.target.value); });
    $('#paletteInput').addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { $('#palette').hidden = true; return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); paletteIndex = Math.min(paletteIndex + 1, paletteFiltered.length - 1); renderPalette($('#paletteInput').value); }
      if (e.key === 'ArrowUp') { e.preventDefault(); paletteIndex = Math.max(paletteIndex - 1, 0); renderPalette($('#paletteInput').value); }
      if (e.key === 'Enter') { e.preventDefault(); runPalette(paletteIndex); }
    });
    $('#paletteList').addEventListener('mousedown', (e) => {
      const item = e.target.closest('[data-ci]');
      if (item) { e.preventDefault(); runPalette(+item.dataset.ci); }
    });
    $('#palette').addEventListener('mousedown', (e) => { if (e.target.id === 'palette') $('#palette').hidden = true; });

    $('#fileinput').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const text = await f.text();
      try {
        const data = JSON.parse(text);
        UI.hideWelcome();
        App.loadScene(data);
        toast('Drawing loaded');
      } catch (err) { toast('Not a valid .excalidraw file'); }
      e.target.value = '';
    });

    $('#imginput').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (f) { UI.loadImageFile(f); UI.hideWelcome(); }
      e.target.value = '';
    });

    document.querySelectorAll('[data-welcome]').forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.welcome;
        if (act === 'open') UI.openFile();
        if (act === 'collab') UI.openCollabDialog();
        if (act === 'help') UI.openHelp();
        if (act === 'reset') UI.clearCanvas();
      };
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeMenus(); closeDialog(); $('#palette').hidden = true; }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') { e.preventDefault(); UI.openExportDialog(); }
    });

    UI.sync();
  };
})();
