/* ============================================================
   Fexcalidraw — interaction layer
   Pointer tools · selection · transform · text editing
   ============================================================ */
'use strict';

(function () {
  const S = App.S;
  const scene = App.scene;
  const geom = App.geom;
  const bind = App.bind;
  const clamp = App.clamp;

  const canvas = document.getElementById('canvas');
  const editor = document.getElementById('texteditor');

  let drag = null;
  let spaceDown = false;
  let lastPointer = { x: 0, y: 0, down: false };
  let hoverId = null;
  let snapLines = [];

  /* ---------- helpers ---------- */
  const screenPt = (e) => ({ x: e.clientX, y: e.clientY });
  const worldPt = (e) => App.screenToWorld(e.clientX, e.clientY);
  const snapVal = (v) => (S.snap ? Math.round(v / App.GRID) * App.GRID : v);

  function topElementAt(wx, wy, tol = 8) {
    const z = S.view.zoom;
    for (let i = S.elements.length - 1; i >= 0; i--) {
      const el = S.elements[i];
      if (el.isDeleted || el.locked) continue;
      if (geom.hit(el, wx, wy, tol / z)) return el;
    }
    return null;
  }

  function expandGroup(el) {
    if (!el.groupIds || !el.groupIds.length) return [el];
    const gid = el.groupIds[el.groupIds.length - 1];
    return S.elements.filter((e) => e.groupIds && e.groupIds.includes(gid));
  }

  function setSelection(els) {
    S.selectedIds = new Set(els.map((e) => e.id));
    if (S.selectedIds.size) App.UI.hideWelcome();
    App.render();
    App.UI.sync();
  }

  function toggleSelection(el) {
    const ids = S.selectedIds;
    const group = expandGroup(el);
    const all = group.every((e) => ids.has(e.id));
    for (const e of group) all ? ids.delete(e.id) : ids.add(e.id);
    App.UI.hideWelcome();
    App.render();
    App.UI.sync();
  }

  function elementsInBox(box) {
    return S.elements.filter((el) => {
      if (el.isDeleted || el.locked) return false;
      const b = geom.worldBBox(el);
      return b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y;
    });
  }

  /* ---------- selection handles ---------- */
  function handlesFor() {
    const els = App.scene.selected();
    if (!els.length) return [];
    return geom.selectionHandles(els).handles;
  }

  function hitHandle(sx, sy) {
    const hs = handlesFor();
    for (const h of hs) {
      const r = h.kind === 'rotate' ? 9 : (h.kind === 'mid' || h.kind === 'mid-add') ? 10 : 7;
      if (Math.abs(sx - h.pt.x) <= r && Math.abs(sy - h.pt.y) <= r) return h;
    }
    return null;
  }

  App.handlesFor = handlesFor;

  /* ---------- cursor ---------- */
  /* Each grip's base cursor, indexed like App.HANDLE_MOVES:
     0 NW · 1 N · 2 NE · 3 E · 4 SE · 5 S · 6 SW · 7 W */
  const RESIZE_CURSORS = ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'];

  /* Cursor axis angle measured from horizontal, y-down, clockwise positive,
     folded into 0..180. A clockwise rotation of the shape rotates the grip's
     axis by the same amount, so the bucket shifts with el.angle. */
  const CURSOR_ANGLE = { 'ew-resize': 0, 'nwse-resize': 45, 'ns-resize': 90, 'nesw-resize': 135 };
  const CURSOR_BY_BUCKET = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'];

  /** pick the resize cursor whose arrow points along the rotated edge */
  function rotateCursor(base, angle) {
    const a = (((CURSOR_ANGLE[base] ?? 0) + (angle || 0)) % 180 + 180) % 180;
    return CURSOR_BY_BUCKET[Math.round(a / 45) % 4];
  }

  /** the element whose rotation should drive the cursor (the single selection) */
  function rotationSource() {
    const els = App.scene.selected();
    return els.length === 1 ? (els[0].angle || 0) : 0;
  }

  function updateCursor(e) {
    if (spaceDown || S.tool === 'hand') { canvas.style.cursor = lastPointer.down ? 'grabbing' : 'grab'; return; }
    if (S.tool !== 'selection') { canvas.style.cursor = 'crosshair'; return; }
    if (!e) { canvas.style.cursor = 'default'; return; }
    const h = hitHandle(e.clientX, e.clientY);
    if (h) {
      if (h.kind === 'text-scale') { canvas.style.cursor = 'nwse-resize'; return; }
      if (h.kind === 'rotate') { canvas.style.cursor = 'grab'; return; }
      if (h.kind === 'mid' || h.kind === 'mid-add') {
        /* bend grips behave exactly like the endpoints: plain pointer */
        canvas.style.cursor = 'pointer';
        return;
      }
      if (h.kind === 'end') {
        /* line/arrow endpoint: plain pointer, not a hand */
        canvas.style.cursor = 'pointer';
        return;
      }
      canvas.style.cursor = rotateCursor(RESIZE_CURSORS[h.idx] || 'nwse-resize', rotationSource());
      return;
    }
    const w = worldPt(e);
    const el = topElementAt(w.x, w.y);
    canvas.style.cursor = el ? 'move' : 'default';
  }

  /* ---------- overlay (marquee, binding highlight, snap) ---------- */
  App.drawOverlay = function drawOverlay() {
    const ctx = App.ctx;
    if (!ctx) return;
    if (drag && drag.mode === 'marquee' && drag.box) {
      const b = drag.box;
      const p1 = App.worldToScreen(b.x, b.y);
      const p2 = App.worldToScreen(b.x + b.w, b.y + b.h);
      ctx.save();
      ctx.fillStyle = 'rgba(105,101,219,.08)';
      ctx.strokeStyle = 'rgba(105,101,219,.55)';
      ctx.lineWidth = 1;
      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x + 0.5, p1.y + 0.5, p2.x - p1.x, p2.y - p1.y);
      ctx.restore();
    }
    if (drag && drag.bindTarget) {
      const el = drag.bindTarget;
      const pts = geom.rotatedCorners(el).map(([x, y]) => App.worldToScreen(x, y));
      ctx.save();
      ctx.strokeStyle = '#6965db';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x - 3, pts[0].y - 3);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x + (i === 1 || i === 2 ? 3 : -3), pts[i].y + (i >= 2 ? 3 : -3));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    if (snapLines.length) {
      ctx.save();
      ctx.strokeStyle = '#f08c00';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      for (const l of snapLines) {
        const a = App.worldToScreen(l.x1, l.y1);
        const b = App.worldToScreen(l.x2, l.y2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  /**
   * Drag one endpoint of a line/arrow.
   * If the pointer comes close to a bindable shape the endpoint binds to it
   * and snaps onto the shape's outline (and follows it when it later moves).
   */
  function resizeLinear(el, which, wx, wy) {
    const pts = App.linearPoints(el);

    /* don't let an arrow bind to itself or to another linear element */
    const target = bind.findNear(el, wx, wy, 16, [el.id]);

    if (which === 'start') {
      pts[0] = [wx, wy];
      el.startBinding = target ? { elementId: target.id, focus: bind.focusFor(target, wx, wy), gap: 0 } : null;
    } else {
      pts[pts.length - 1] = [wx, wy];
      el.endBinding = target ? { elementId: target.id, focus: bind.focusFor(target, wx, wy), gap: 0 } : null;
    }

    /* re-origin the points, then snap a bound endpoint onto the shape edge */
    const ox = pts[0][0], oy = pts[0][1];
    el.x = ox;
    el.y = oy;
    el.points = pts.map(([x, y]) => [x - ox, y - oy]);

    if (target) {
      const c = geom.center(target);
      const idx = which === 'start' ? 0 : el.points.length - 1;
      const other = el.points[which === 'start' ? 1 : el.points.length - 2] || el.points[idx];
      const ax = el.x + other[0], ay = el.y + other[1];
      const focus = which === 'start' ? el.startBinding.focus : el.endBinding.focus;
      const anchor = bind.anchorPoint(target, ax, ay, focus);
      el.points[idx] = [anchor.x - el.x, anchor.y - el.y];
    }

    const b = geom.pointsBBox(el);
    el.w = b.w;
    el.h = b.h;
  }

  /**
   * Resize a shape by dragging one of its 8 grips.
   * The grips live on the element's rotated frame, so the pointer has to be
   * taken into the element's local space before the box is recomputed.
   */
  function resizeElement(el, idx, startBox, wx, wy, keepAspect) {
    const b0 = startBox;
    const movesX = App.HANDLE_MOVES.x[idx] ?? 0;
    const movesY = App.HANDLE_MOVES.y[idx] ?? 0;
    const center0 = { x: b0.x + b0.w / 2, y: b0.y + b0.h / 2 };

    /* pointer in the element's un-rotated frame */
    const px = geom.toLocal(el, wx, wy, center0);

    let x1 = b0.x, y1 = b0.y, x2 = b0.x + b0.w, y2 = b0.y + b0.h;

    if (movesX === 1) x2 = Math.max(b0.x + 4, snapVal(px.x));
    else if (movesX === -1) x1 = Math.min(b0.x + b0.w - 4, snapVal(px.x));
    if (movesY === 1) y2 = Math.max(b0.y + 4, snapVal(px.y));
    else if (movesY === -1) y1 = Math.min(b0.y + b0.h - 4, snapVal(px.y));

    if (keepAspect && b0.w > 0 && b0.h > 0 && movesX && movesY) {
      const ratio = b0.w / b0.h;
      let w = x2 - x1, h = y2 - y1;
      if (Math.abs(w) / ratio > Math.abs(h)) h = Math.abs(w) / ratio * Math.sign(h || 1);
      else w = Math.abs(h) * ratio * Math.sign(w || 1);
      if (movesX === 1) x2 = x1 + w; else if (movesX === -1) x1 = x2 - Math.abs(w);
      if (movesY === 1) y2 = y1 + h; else if (movesY === -1) y1 = y2 - Math.abs(h);
    }

    const nb = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };

    /* The opposite corner must stay put on screen. Work out where the new
       local box has to sit so that corner doesn't move. */
    const anchorLocal = {
      x: movesX === 1 ? b0.x : b0.x + b0.w,
      y: movesY === 1 ? b0.y : b0.y + b0.h,
    };
    const anchorWorld = rotateAbout(anchorLocal, center0, el.angle);
    const newAnchorLocal = {
      x: movesX === 1 ? nb.x : nb.x + nb.w,
      y: movesY === 1 ? nb.y : nb.y + nb.h,
    };
    const newCenter = { x: nb.x + nb.w / 2, y: nb.y + nb.h / 2 };
    const newAnchorWorld = rotateAbout(newAnchorLocal, newCenter, el.angle);

    el.x = nb.x + (anchorWorld.x - newAnchorWorld.x);
    el.y = nb.y + (anchorWorld.y - newAnchorWorld.y);
    el.w = nb.w;
    el.h = nb.h;
  }

  /** rotate a point about a centre by `angle` degrees */
  function rotateAbout(p, c, angle) {
    if (!angle) return { x: p.x, y: p.y };
    const a = (angle * Math.PI) / 180;
    const dx = p.x - c.x, dy = p.y - c.y;
    return {
      x: c.x + dx * Math.cos(a) - dy * Math.sin(a),
      y: c.y + dx * Math.sin(a) + dy * Math.cos(a),
    };
  }

  /* ---------- text editing ---------- */
  let editState = null;

  App.startTextEditing = function startTextEditing(el, { isNew = false } = {}) {
    if (!el || el.type !== 'text') return;
    S.editingId = el.id;
    const container = el.containerId ? scene.byId(el.containerId) : null;
    const pad = container ? 10 : 0;
    const z = S.view.zoom;
    const fs = el.fontSize;
    editor.value = el.text || '';

    let anchorX, anchorY, width, align;
    if (container) {
      anchorX = container.x;
      anchorY = container.y;
      width = container.w;
      align = 'center';
    } else {
      anchorX = el.x;
      anchorY = el.y;
      width = el.w || Math.max(120, (editor.value.length || 6) * fs * 0.6);
      align = el.textAlign;
    }
    const sp = App.worldToScreen(anchorX, anchorY);

    editState = { el, isNew, container, pad, startText: el.text };
    editor.classList.add('active');
    editor.style.fontSize = `${fs * z}px`;
    editor.style.fontFamily = (App.FONTS[el.fontFamily] || App.FONTS.hand).css;
    editor.style.fontWeight = '400';
    editor.style.textAlign = align;
    editor.style.width = `${(container ? container.w : Math.max(width, 60)) * z + 4}px`;
    editor.style.height = `${fs * z * 1.3}px`;
    editor.style.padding = container ? `${pad * z}px 0` : '0';
    editor.style.color = el.stroke;
    editor.style.left = `${container ? sp.x : sp.x - 1}px`;
    editor.style.top = `${container ? sp.y : sp.y - 2}px`;
    if (container) {
      editor.style.height = `${container.h * z}px`;
      editor.style.paddingLeft = `${pad * z}px`;
      editor.style.paddingRight = `${pad * z}px`;
    }
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
    autoGrow();
    App.render();
  };

  function autoGrow() {
    if (!editState) return;
    const z = S.view.zoom;
    editor.style.height = 'auto';
    editor.style.height = `${Math.max(editor.scrollHeight, editState.el.fontSize * z * 1.3)}px`;
  }

  function commitText() {
    if (!editState) return;
    const { el, isNew, container } = editState;
    el.text = editor.value;
    const text = editor.value.replace(/\n+$/, '');
    if (!text.trim()) {
      S.elements = S.elements.filter((e) => e.id !== el.id);
      if (container) container.boundTextId = null;
    } else {
      el.text = text;
      const m = App.measureText(el);
      if (!container) {
        el.w = Math.max(1, Math.max(...m.lines.map((l) => {
          const c = document.createElement('canvas').getContext('2d');
          c.font = App.fontFor(el);
          return c.measureText(l).width;
        })));
        el.h = m.h;
      }
    }
    editState = null;
    S.editingId = null;
    editor.classList.remove('active');
    editor.value = '';
    App.history.push();
    App.render();
    App.UI.sync();
  }

  App.commitText = commitText;

  editor.addEventListener('input', () => {
    autoGrow();
  });
  editor.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); commitText(); canvas.focus(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commitText(); canvas.focus(); }
  });
  editor.addEventListener('blur', () => {
    if (editState) commitText();
  });

  function createTextAt(wx, wy, preset = '') {
    const el = App.createShape('text', wx, wy);
    el.text = preset;
    const m = App.measureText(el);
    el.w = Math.max(1, m.w);
    el.h = m.h;
    S.elements.push(el);
    S.selectedIds = new Set([el.id]);
    App.startTextEditing(el, { isNew: true });
    return el;
  }

  App.createTextAt = createTextAt;

  /* ---------- container text ---------- */
  function textForContainer(container) {
    if (container.boundTextId) {
      const t = scene.byId(container.boundTextId);
      if (t) return t;
    }
    let t = S.elements.find((e) => e.containerId === container.id);
    if (t) return t;
    t = App.createShape('text', container.x, container.y);
    t.containerId = container.id;
    t.text = '';
    t.textAlign = 'center';
    t.verticalAlign = 'middle';
    container.boundTextId = t.id;
    S.elements.push(t);
    return t;
  }
  App.textForContainer = textForContainer;

  /* ---------- pointer handlers ---------- */
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) e.preventDefault();
    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      startPan(e);
      return;
    }
    if (e.button !== 0) return;
    if (S.editingId) commitText();
    snapLines = [];
    App.UI.hideWelcome();

    canvas.setPointerCapture(e.pointerId);
    lastPointer = { ...screenPt(e), down: true };
    const w = worldPt(e);

    /* hand */
    if (S.tool === 'hand') { startPan(e); return; }

    /* eraser */
    if (S.tool === 'eraser') {
      drag = { mode: 'erase' };
      eraseAt(w);
      return;
    }

    /* selection tool */
    if (S.tool === 'selection') {
      const h = hitHandle(e.clientX, e.clientY);

      /* multi-selection scaling: remember every element's start box */
      if (h && h.kind === 'text-scale') {
        /* scaling text changes its font size, not its box.
           The scale reference has to be frozen at drag start: the element's
           centre moves as the box grows, so recomputing it each frame feeds
           back into the ratio and the size runs away. */
        const el = scene.selected()[0];
        if (!el) return;
        App.history.push();
        const c = geom.center(el);
        const origin = el.containerId ? null : { x: el.x, y: el.y };
        drag = {
          mode: 'text-scale',
          el,
          baseFont: el.fontSize,
          anchor: { x: el.x, y: el.y },
          center: c,
          startDist: Math.max(8, Math.hypot(w.x - c.x, w.y - c.y)),
          startPointer: { x: w.x, y: w.y },
        };
        return;
      }
      if (h && h.kind === 'resize' && App.scene.selected().length > 1) {
        App.history.push();
        drag = {
          mode: 'group-resize',
          idx: h.idx,
          box: geom.unionBBox(App.scene.selected()),
          els: App.scene.selected().map((el) => ({ el, x: el.x, y: el.y, w: el.w, h: el.h })),
          aspect: e.shiftKey,
        };
        return;
      }

      if (h && h.kind === 'mid-add') {
        /* pull the midpoint out to turn a straight line into a curve */
        const el = scene.selected()[0];
        if (!el) return;
        App.history.push();
        const pts = App.linearPoints(el).map(([x, y]) => [x - el.x, y - el.y]);
        el.points = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
        /* a bent line reads as a smooth curve, not a corner (Excalidraw) */
        el.lineStyle = 'round';
        drag = { mode: 'mid', el, idx: 1 };
        canvas.style.cursor = 'pointer';
        return;
      }
      if (h && h.kind === 'mid') {
        const el = scene.selected()[0];
        if (!el) return;
        App.history.push();
        drag = { mode: 'mid', el, idx: h.idx };
        canvas.style.cursor = 'pointer';
        return;
      }
      if (h && h.kind === 'end') {
        const el = scene.selected()[0];
        if (!el) return;
        App.history.push();
        const pts = App.linearPoints(el);
        const dStart = Math.hypot(w.x - pts[0][0], w.y - pts[0][1]);
        const dEnd = Math.hypot(w.x - pts[pts.length - 1][0], w.y - pts[pts.length - 1][1]);
        drag = { mode: 'resize-endpoint', el, which: dStart <= dEnd ? 'start' : 'end' };
        canvas.style.cursor = 'pointer';
        return;
      }
      if (h && h.kind === 'resize') {
        const el = scene.selected()[0];
        if (!el) return;
        App.history.push();
        if (el.type === 'line' || el.type === 'arrow') {
          drag = { mode: 'resize-endpoint', el };
        } else if (el.type === 'text') {
          /* text has no box resize; fall through to a normal move */
          drag = { mode: 'move', els: [el], start: w, orig: [{ el, x: el.x, y: el.y }], moved: false };
        } else {
          drag = { mode: 'resize', el, idx: h.idx, box: { x: el.x, y: el.y, w: el.w, h: el.h }, aspect: e.shiftKey };
        }
        return;
      }
      if (h && h.kind === 'rotate') {
        const els = App.scene.selected();
        if (!els.length) return;
        App.history.push();
        const b = geom.unionBBox(els);
        const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
        if (els.length === 1) {
          const cc = geom.center(els[0]);
          drag = { mode: 'rotate', el: els[0], center: cc, startAngle: els[0].angle || 0, pointerStart: Math.atan2(w.y - cc.y, w.x - cc.x) };
        } else {
          drag = {
            mode: 'group-rotate',
            center: c,
            startPointer: Math.atan2(w.y - c.y, w.x - c.x),
            els: els.map((el) => ({ el, angle: el.angle || 0, ox: el.x - c.x, oy: el.y - c.y })),
          };
        }
        return;
      }

      const hitEl = topElementAt(w.x, w.y);
      if (hitEl) {
        if (e.shiftKey) { toggleSelection(hitEl); return; }
        if (!S.selectedIds.has(hitEl.id)) setSelection(expandGroup(hitEl));
        if (e.altKey) {
          App.history.push();
          App.duplicateSelection(0, 0);
          const fresh = App.scene.selected();
          drag = { mode: 'move', els: fresh, start: w, orig: fresh.map((el) => ({ el, x: el.x, y: el.y })), moved: false };
          return;
        }
        App.history.push();
        const els = App.scene.selected();
        drag = {
          mode: 'move',
          els,
          start: w,
          orig: els.map((el) => ({ el, x: el.x, y: el.y, pts: el.points ? el.points.map((p) => [...p]) : null })),
          moved: false,
        };
        return;
      }
      // marquee
      drag = { mode: 'marquee', start: w, box: { x: w.x, y: w.y, w: 0, h: 0 }, additive: e.shiftKey, base: new Set(S.selectedIds) };
      return;
    }

    /* shape / line / arrow / draw */
    if (['rectangle', 'ellipse', 'diamond', 'line', 'arrow', 'draw'].includes(S.tool)) {
      App.history.push();
      App.UI.hideWelcome();
      const el = App.createShape(S.tool, snapVal(w.x), snapVal(w.y), 0, 0);
      if (S.tool === 'line' || S.tool === 'arrow') el.points = [[0, 0], [0, 0]];
      if (S.tool === 'draw') el.points = [[0, 0]];
      S.elements.push(el);
      drag = { mode: 'create', el, origin: { x: el.x, y: el.y }, shifted: e.shiftKey };
      App.draft = el;
      S.selectedIds = new Set([el.id]);
      return;
    }

    /* text */
    if (S.tool === 'text') {
      const existing = topElementAt(w.x, w.y);
      if (existing && existing.type === 'text') {
        setSelection([existing]);
        App.startTextEditing(existing);
        return;
      }
      App.history.push();
      App.UI.hideWelcome();
      createTextAt(snapVal(w.x), snapVal(w.y));
      if (!S.lockedTool) App.UI.setTool('selection', { keepEditing: true });
      return;
    }

    /* image: handled by file picker elsewhere */
  });

  function startPan(e) {
    drag = { mode: 'pan', start: screenPt(e), view: { ...S.view } };
    if (e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    document.body.classList.add('panning');
  }

  canvas.addEventListener('pointermove', (e) => {
    lastPointer = { ...screenPt(e), down: lastPointer.down };
    const w = worldPt(e);

    if (!drag) { updateCursor(e); return; }

    switch (drag.mode) {
      case 'pan': {
        S.view.x = drag.view.x + (e.clientX - drag.start.x);
        S.view.y = drag.view.y + (e.clientY - drag.start.y);
        App.render();
        App.UI.syncZoom && App.UI.syncZoom();
        break;
      }
      case 'move': {
        let dx = w.x - drag.start.x;
        let dy = w.y - drag.start.y;

        /* alignment guides: snap the selection's edges/centers to other elements */
        snapLines = [];
        if (!e.altKey) {
          const moved = new Set(drag.els.map((el) => el.id));
          const selBox = App.geom.unionBBox(drag.orig.map((o) => ({ ...o.el, x: o.x + dx, y: o.y + dy })));
          const TOL = 6 / S.view.zoom;
          const targetsX = [selBox.x, selBox.x + selBox.w / 2, selBox.x + selBox.w];
          const targetsY = [selBox.y, selBox.y + selBox.h / 2, selBox.y + selBox.h];
          let bestX = null, bestY = null;
          for (const other of S.elements) {
            if (moved.has(other.id) || other.isDeleted) continue;
            const ob = App.geom.worldBBox(other);
            const ox = [ob.x, ob.x + ob.w / 2, ob.x + ob.w];
            const oy = [ob.y, ob.y + ob.h / 2, ob.y + ob.h];
            for (const a of targetsX) for (const b of ox) {
              const d = b - a;
              if (Math.abs(d) < TOL && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, line: b, lo: Math.min(ob.y, selBox.y), hi: Math.max(ob.y + ob.h, selBox.y + selBox.h) };
            }
            for (const a of targetsY) for (const b of oy) {
              const d = b - a;
              if (Math.abs(d) < TOL && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, line: b, lo: Math.min(ob.x, selBox.x), hi: Math.max(ob.x + ob.w, selBox.x + selBox.w) };
            }
          }
          if (bestX) { dx += bestX.d; snapLines.push({ x1: bestX.line, y1: bestX.lo, x2: bestX.line, y2: bestX.hi }); }
          if (bestY) { dy += bestY.d; snapLines.push({ x1: bestY.lo, y1: bestY.line, x2: bestY.hi, y2: bestY.line }); }
        }

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) drag.moved = true;
        for (const o of drag.orig) {
          o.el.x = o.x + dx;
          o.el.y = o.y + dy;
        }
        /* bound arrows read their endpoints from the shapes, so their stored
           points have to be refreshed for hit-testing to stay accurate */
        App.rebaseBoundArrows(new Set(drag.els.map((el) => el.id)));
        App.render();
        break;
      }
      case 'marquee': {
        const x1 = Math.min(drag.start.x, w.x), y1 = Math.min(drag.start.y, w.y);
        const x2 = Math.max(drag.start.x, w.x), y2 = Math.max(drag.start.y, w.y);
        drag.box = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
        const hits = elementsInBox(drag.box);
        const ids = drag.additive ? new Set([...drag.base, ...hits.map((h) => h.id)]) : new Set(hits.map((h) => h.id));
        S.selectedIds = ids;
        App.render();
        App.UI.sync();
        break;
      }
      case 'resize': {
        if (e.shiftKey !== drag.aspect) drag.aspect = e.shiftKey;
        resizeElement(drag.el, drag.idx, drag.box, w.x, w.y, drag.aspect);
        App.rebaseBoundArrows(new Set([drag.el.id]));
        App.render();
        break;
      }
      case 'group-resize': {
        const b0 = drag.box;
        const movesX = App.HANDLE_MOVES.x[drag.idx] ?? 0;
        const movesY = App.HANDLE_MOVES.y[drag.idx] ?? 0;
        let x1 = b0.x, y1 = b0.y, x2 = b0.x + b0.w, y2 = b0.y + b0.h;
        if (movesX === 1) x2 = Math.max(b0.x + 4, w.x);
        else if (movesX === -1) x1 = Math.min(b0.x + b0.w - 4, w.x);
        if (movesY === 1) y2 = Math.max(b0.y + 4, w.y);
        else if (movesY === -1) y1 = Math.min(b0.y + b0.h - 4, w.y);

        let sx = (x2 - x1) / (b0.w || 1);
        let sy = (y2 - y1) / (b0.h || 1);
        /* edge handles scale only one axis */
        if (movesX === 0) { sx = 1; x1 = b0.x; x2 = b0.x + b0.w; }
        if (movesY === 0) { sy = 1; y1 = b0.y; y2 = b0.y + b0.h; }
        if (drag.aspect && movesX && movesY) {
          const s = Math.max(Math.abs(sx), Math.abs(sy));
          sx = s; sy = s;
          if (movesX === -1) x1 = x2 - b0.w * s; else x2 = x1 + b0.w * s;
          if (movesY === -1) y1 = y2 - b0.h * s; else y2 = y1 + b0.h * s;
        }
        const ox = b0.x, oy = b0.y;
        for (const o of drag.els) {
          o.el.x = x1 + (o.x - ox) * sx;
          o.el.y = y1 + (o.y - oy) * sy;
          if (o.el.type === 'text' && !o.el.containerId) {
            /* text scales by font size, not by the box */
            const base = o.baseFont || (o.baseFont = o.el.fontSize);
            o.el.fontSize = Math.max(4, Math.round(base * Math.min(Math.abs(sx), Math.abs(sy))));
            const m = App.measureText(o.el);
            o.el.w = m.w;
            o.el.h = m.h;
          } else if (o.el.type === 'line' || o.el.type === 'arrow' || o.el.type === 'draw') {
            o.el.points = o.el.points.map(([px, py]) => [px * sx, py * sy]);
            const pb = App.geom.pointsBBox(o.el);
            o.el.w = pb.w;
            o.el.h = pb.h;
          } else {
            o.el.w = Math.max(1, o.w * sx);
            o.el.h = Math.max(1, o.h * sy);
          }
        }
        App.render();
        break;
      }
      case 'group-rotate': {
        const ang = Math.atan2(w.y - drag.center.y, w.x - drag.center.x);
        let delta = (ang - drag.startPointer) * 180 / Math.PI;
        if (e.shiftKey) delta = Math.round(delta / 15) * 15;
        const rad = delta * Math.PI / 180;
        for (const o of drag.els) {
          o.el.angle = Math.round(((o.angle || 0) + delta) * 10) / 10;
          o.el.x = drag.center.x + o.ox * Math.cos(rad) - o.oy * Math.sin(rad);
          o.el.y = drag.center.y + o.ox * Math.sin(rad) + o.oy * Math.cos(rad);
        }
        App.render();
        break;
      }
      case 'resize-endpoint': {
        const which = drag.which || 'end';
        resizeLinear(drag.el, which, w.x, w.y);
        /* highlight the shape the endpoint would bind to */
        drag.bindTarget = drag.el.startBinding ? scene.byId(drag.el.startBinding.elementId)
          : drag.el.endBinding ? scene.byId(drag.el.endBinding.elementId) : null;
        App.render();
        break;
      }
      case 'text-scale': {
        /* Scale by the ratio of the pointer's distance from the ORIGINAL centre.
           The centre is frozen at drag start, so growing the box can't feed
           back into the ratio. */
        const el = drag.el;
        const c = drag.center;
        const d1 = Math.max(8, Math.hypot(w.x - c.x, w.y - c.y));
        const scale = clamp(d1 / drag.startDist, 0.15, 12);
        const next = Math.max(4, Math.round(drag.baseFont * scale));
        if (next !== el.fontSize) {
          el.fontSize = next;
          const m = App.measureText(el);
          el.w = m.w;
          el.h = m.h;
          /* keep the element where it started so only the type size changes */
          if (!el.containerId) {
            el.x = drag.anchor.x;
            el.y = drag.anchor.y;
          }
          App.render();
        }
        break;
      }
      case 'mid': {
        /* drag a bend point: the polyline gains a vertex at the pointer */
        const el = drag.el;
        const lx = w.x - el.x, ly = w.y - el.y;
        el.points[drag.idx] = [lx, ly];
        if (el.type === 'arrow' || el.type === 'line') {
          el.w = Math.max(...el.points.map((p) => p[0])) - Math.min(...el.points.map((p) => p[0]));
          el.h = Math.max(...el.points.map((p) => p[1])) - Math.min(...el.points.map((p) => p[1]));
        }
        App.render();
        break;
      }
      case 'rotate': {
        const ang = Math.atan2(w.y - drag.center.y, w.x - drag.center.x);
        let deg = drag.startAngle + ((ang - drag.pointerStart) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        drag.el.angle = Math.round(deg * 10) / 10;
        App.render();
        break;
      }
      case 'create': {
        const el = drag.el;
        const d = { x: w.x - drag.origin.x, y: w.y - drag.origin.y };

        if (el.type === 'line' || el.type === 'arrow') {
          let ex = w.x, ey = w.y;
          if (e.shiftKey) {
            if (Math.abs(d.x) > Math.abs(d.y)) ey = drag.origin.y;
            else ex = drag.origin.x;
          }
          /* the start point can bind to whatever it was drawn from */
          if (!drag.startChecked) {
            drag.startTarget = bind.findNear(el, drag.origin.x, drag.origin.y, 16);
            if (drag.startTarget) el.startBinding = { elementId: drag.startTarget.id, focus: bind.focusFor(drag.startTarget, drag.origin.x, drag.origin.y), gap: 0 };
            drag.startChecked = true;
          }
          const target = bind.findNear(el, ex, ey, 16);
          drag.bindTarget = target || drag.startTarget;
          if (target) {
            const c = geom.center(target);
            const a = bind.anchorPoint(target, drag.origin.x, drag.origin.y, bind.focusFor(target, ex, ey));
            el.endBinding = { elementId: target.id, focus: bind.focusFor(target, ex, ey), gap: 0 };
            el.points = [[0, 0], [a.x - el.x, a.y - el.y]];
          } else {
            el.endBinding = null;
            el.points = [[0, 0], [snapVal(ex) - el.x, snapVal(ey) - el.y]];
          }
          if (drag.startTarget) {
            const a = bind.anchorPoint(drag.startTarget, el.x + el.points[1][0], el.y + el.points[1][1], el.startBinding.focus);
            el.points[0] = [a.x - el.x, a.y - el.y];
          }
          const b = geom.pointsBBox(el);
          el.w = b.w;
          el.h = b.h;
        } else if (el.type === 'draw') {
          const last = el.points[el.points.length - 1];
          const lx = w.x - el.x, ly = w.y - el.y;
          if (Math.hypot(lx - last[0], ly - last[1]) > 1.5 / S.view.zoom) el.points.push([lx, ly]);
          const b = geom.pointsBBox(el);
          el.w = b.w;
          el.h = b.h;
        } else {
          let x = drag.origin.x, y = drag.origin.y, ww = d.x, hh = d.y;
          if (e.shiftKey) {
            const s = Math.max(Math.abs(ww), Math.abs(hh));
            ww = s * Math.sign(ww || 1);
            hh = s * Math.sign(hh || 1);
          }
          el.x = snapVal(ww < 0 ? x + ww : x);
          el.y = snapVal(hh < 0 ? y + hh : y);
          el.w = Math.max(1, Math.abs(ww));
          el.h = Math.max(1, Math.abs(hh));
        }
        App.render();
        break;
      }
      case 'erase': {
        eraseAt(w);
        break;
      }
      case 'drag-create-text': break;
    }
  });

  function eraseAt(w) {
    const el = topElementAt(w.x, w.y, 10);
    if (!el) return;
    const ids = new Set([el.id]);
    for (const e of S.elements) if (e.containerId === el.id || (el.containerId && e.id === el.containerId)) ids.add(e.id);
    S.elements = S.elements.filter((e) => !ids.has(e.id));
    App.render();
    App.UI.sync();
  }

  canvas.addEventListener('pointerup', (e) => {
    lastPointer = { ...screenPt(e), down: false };
    if (!drag) { updateCursor(e); return; }
    const w = worldPt(e);
    const mode = drag.mode;

    if (mode === 'create') {
      const el = drag.el;
      const tiny = Math.max(el.w, el.h) < 3;
      if (el.type === 'line' || el.type === 'arrow') {
        if (Math.hypot(el.points[1][0], el.points[1][1]) < 4) {
          // click with no drag: create a short arrow/line
          if (el.type === 'arrow') { el.points = [[0, 0], [110, 0]]; el.w = 110; el.h = 0; }
        }
      }
      if (tiny && el.type !== 'line' && el.type !== 'arrow') {
        S.elements = S.elements.filter((x) => x.id !== el.id);
      }
      App.draft = null;
      drag.bindTarget = null;
      App.history.push();
      if (!S.lockedTool) App.UI.setTool('selection');
      S.selectedIds = new Set(S.elements.some((x) => x.id === el.id) ? [el.id] : []);
      App.render();
      App.UI.sync();
      drag = null;
      document.body.classList.remove('panning');
      return;
    }

    if (mode === 'marquee') {
      // a click (not a drag) on empty canvas always clears the selection
      if (drag.box.w < 2 && drag.box.h < 2) {
        if (!drag.additive) S.selectedIds.clear();
        App.UI.closeAllMenus();
      }
      /* clear the drag first: the marquee box is drawn from it, so rendering
         before this would leave the box on screen until the next click */
      drag = null;
      App.render();
      App.UI.sync();
      document.body.classList.remove('panning');
      updateCursor(e);
      return;
    }

    if (mode === 'move' || mode === 'resize' || mode === 'resize-endpoint' || mode === 'rotate' || mode === 'group-resize' || mode === 'group-rotate' || mode === 'text-scale') {
      App.history.push();
      App.UI.sync();
    }
    if (mode === 'erase') App.history.push();

    snapLines = [];
    App.render();

    drag = null;
    document.body.classList.remove('panning');
    updateCursor(e);
  });

  canvas.addEventListener('pointercancel', () => { drag = null; document.body.classList.remove('panning'); });

  /* wheel: pan + zoom */
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const factor = Math.pow(2, -e.deltaY / 250);
      App.setZoom(S.view.zoom * factor, e.clientX, e.clientY);
    } else if (e.shiftKey) {
      S.view.x -= e.deltaY;
      App.render();
    } else {
      S.view.x -= e.deltaX;
      S.view.y -= e.deltaY;
      App.render();
    }
    App.UI.syncZoom && App.UI.syncZoom();
  }, { passive: false });

  /* double click: edit text */
  canvas.addEventListener('dblclick', (e) => {
    const w = worldPt(e);
    const el = topElementAt(w.x, w.y);
    if (!el) return;
    if (el.type === 'text') { setSelection([el]); App.startTextEditing(el); return; }
    if (el.type === 'rectangle' || el.type === 'ellipse' || el.type === 'diamond') {
      const t = textForContainer(el);
      S.selectedIds = new Set([el.id]);
      App.render();
      App.startTextEditing(t, { isNew: !t.text });
      return;
    }
    if (el.type === 'draw' && el.points.length < 6) return;
  });

  /* right-click context menu */
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const w = worldPt(e);
    const el = topElementAt(w.x, w.y);
    if (el && !S.selectedIds.has(el.id)) setSelection(expandGroup(el));
    if (!el) S.selectedIds.clear();
    App.UI.showContextMenu(e.clientX, e.clientY);
    App.render();
  });

  /* ---------- clipboard ---------- */
  async function copySelection() {
    const els = App.scene.selected();
    if (!els.length) return;
    const data = { type: 'excalidraw/clipboard', elements: JSON.parse(JSON.stringify(els)) };
    S.clipboard = data.elements;
    try { await navigator.clipboard.writeText(JSON.stringify(data)); } catch (err) { /* clipboard blocked */ }
    App.UI.toast(`${els.length} element${els.length > 1 ? 's' : ''} copied`);
  }

  async function pasteClipboard() {
    let els = S.clipboard;
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim().startsWith('{')) {
        const d = JSON.parse(text);
        if (d.elements) els = d.elements;
      } else if (text && text.trim().startsWith('[')) {
        const d = JSON.parse(text);
        if (Array.isArray(d)) els = d;
      }
    } catch (err) { /* use internal clipboard */ }
    if (!els || !els.length) return;
    App.history.push();
    const map = new Map();
    const copies = els.map((el) => {
      const c = JSON.parse(JSON.stringify(el));
      c.id = App.uid();
      c.x = (el.x ?? 0) + 20;
      c.y = (el.y ?? 0) + 20;
      if (el.containerId && map.has(el.containerId)) c.containerId = map.get(el.containerId);
      map.set(el.id, c.id);
      return c;
    });
    App.S.elements.push(...copies);
    S.selectedIds = new Set(copies.map((c) => c.id));
    App.history.push();
    App.render();
    App.UI.sync();
  }

  App.copySelection = copySelection;
  App.pasteClipboard = pasteClipboard;

  /* ---------- keyboard ---------- */
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;

    if (k === 'Escape') {
      if (S.editingId) { commitText(); return; }
      if (drag) { drag = null; App.render(); return; }
      if (S.tool !== 'selection') { App.UI.setTool('selection'); return; }
      App.clearSelection();
      App.UI.closeAllMenus();
      return;
    }

    if (mod && k.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) App.history.redo(); else App.history.undo();
      return;
    }
    if (mod && k.toLowerCase() === 'y') { e.preventDefault(); App.history.redo(); return; }
    if (mod && k.toLowerCase() === 'a') { e.preventDefault(); App.selectAll(); return; }
    if (mod && k.toLowerCase() === 'c') { e.preventDefault(); copySelection(); return; }
    if (mod && k.toLowerCase() === 'x') { e.preventDefault(); copySelection(); App.deleteSelection(); return; }
    if (mod && k.toLowerCase() === 'v') { e.preventDefault(); pasteClipboard(); return; }
    if (mod && k.toLowerCase() === 'd') { e.preventDefault(); App.duplicateSelection(); return; }
    if (mod && k.toLowerCase() === 's') { e.preventDefault(); App.UI.exportFile(); return; }
    if (mod && k.toLowerCase() === 'o') { e.preventDefault(); App.UI.openFile(); return; }
    if (mod && k.toLowerCase() === 'g') { e.preventDefault(); e.shiftKey ? App.ungroupSelection() : App.groupSelection(); return; }
    if (mod && k.toLowerCase() === 'k') { e.preventDefault(); App.UI.openCommandPalette(); return; }
    if (mod && k.toLowerCase() === 'e') { e.preventDefault(); App.UI.toggleZen(); return; }
    if (mod && (k === '=' || k === '+')) { e.preventDefault(); App.setZoom(S.view.zoom * 1.15); return; }
    if (mod && k === '-') { e.preventDefault(); App.setZoom(S.view.zoom / 1.15); return; }
    if (mod && k === '0') { e.preventDefault(); App.setZoom(1); return; }

    if (mod) return;

    if (k === ' ') { e.preventDefault(); spaceDown = true; canvas.style.cursor = 'grab'; return; }

    const toolKeys = { '1': 'selection', '2': 'rectangle', '3': 'diamond', '4': 'ellipse', '5': 'arrow', '6': 'line', '7': 'draw', '8': 'text', '9': 'image', '0': 'eraser' };
    if (toolKeys[k]) { App.UI.setTool(toolKeys[k]); return; }
    const letterTools = { v: 'selection', r: 'rectangle', d: 'diamond', o: 'ellipse', a: 'arrow', l: 'line', p: 'draw', t: 'text', e: 'eraser', h: 'hand' };
    if (letterTools[k.toLowerCase()] && !e.shiftKey) { App.UI.setTool(letterTools[k.toLowerCase()]); return; }

    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); App.deleteSelection(); return; }
    if (k === 'Enter' && S.selectedIds.size === 1) {
      const el = App.scene.selected()[0];
      if (el.type === 'text') { App.startTextEditing(el); return; }
      if (['rectangle', 'ellipse', 'diamond'].includes(el.type)) {
        const t = textForContainer(el);
        App.startTextEditing(t, { isNew: !t.text });
        return;
      }
    }
    if (k === 'Tab') { e.preventDefault(); App.UI.cycleSelection(e.shiftKey); return; }
    if (k === '/') { e.preventDefault(); App.UI.openCommandPalette(); return; }
    if (k === '?') { e.preventDefault(); App.UI.openHelp(); return; }
    if (k === 'F' || k === 'f') { App.zoomToFit(); return; }
    if (k.toLowerCase() === 'g' && e.shiftKey) { App.groupSelection(); return; }
    if (k.toLowerCase() === 'l') { App.lockSelection(); return; }

    // arrow nudge
    const nudge = e.shiftKey ? 10 : 1;
    const moves = { ArrowLeft: [-nudge, 0], ArrowRight: [nudge, 0], ArrowUp: [0, -nudge], ArrowDown: [0, nudge] };
    if (moves[k] && S.selectedIds.size) {
      e.preventDefault();
      const els = App.scene.selected();
      for (const el of els) { el.x += moves[k][0]; el.y += moves[k][1]; }        App.render();
      App.UI.sync();
      return;
    }

    // quick style keys while selection active
    if (S.selectedIds.size) {
      const num = parseInt(k, 10);
      if (num >= 1 && num <= 5) {
        App.updateStyleOfSelection({ stroke: App.PALETTE.stroke[num - 1] });
        return;
      }
      if (k === 'q') { App.updateStyleOfSelection({ strokeStyle: 'dashed' }); return; }
      if (k === 'w') { App.updateStyleOfSelection({ strokeStyle: 'dotted' }); return; }
      if (k === 's') { App.updateStyleOfSelection({ stroke: '#1e1e1e' }); return; }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') { spaceDown = false; updateCursor(e); }
  });

  window.addEventListener('blur', () => { spaceDown = false; });

  /* expose for tests / UI */
  App.interaction = { topElementAt, setSelection, toggleSelection, handlesFor, hitHandle, expandGroup, elementsInBox, dragState: () => drag };
})();
