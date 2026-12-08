/* ============================================================
   Fexcalidraw — engine
   Element model · geometry · hand-drawn rendering · history
   ============================================================ */
'use strict';

const App = (window.App = {});
const RG = window.rough;

/* ---------------- constants ---------------- */
/* Stroke palette is theme-aware: on a dark canvas the light inks come first,
   otherwise the default stroke is invisible. Excalidraw does the same.
   The extra shades after the first five mirror Excalidraw's open-swatch rows. */
const PALETTE = {
  light: {
    stroke: [
      '#1e1e1e', '#e03131', '#2f9e44', '#1971c2', '#f08c00',
      '#343a40', '#7048e8', '#c2255c', '#0c8599', '#5c940d',
      '#e8590c', '#ae3ec9', '#1098ad', '#846358', '#495057',
    ],
    background: [
      'transparent', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#ffec99',
      '#d0bfff', '#ffd8a8', '#fcc2d7', '#99e9f2', '#c0eb75',
      '#e9ecef', '#ced4da',
    ],
  },
  dark: {
    stroke: [
      '#e9e9ee', '#ff8787', '#69db7c', '#4dabf7', '#ffc078',
      '#ced4da', '#b197fc', '#faa2c1', '#66d9e8', '#a9e34b',
      '#ffa94d', '#da77f2', '#3bc9db', '#d2bab0', '#adb5bd',
    ],
    background: [
      'transparent', '#5f3d3d', '#3d5f45', '#2f4a63', '#5f5330',
      '#463f66', '#5c4630', '#5c3d4b', '#2c5058', '#44502c',
      '#33363a', '#3b3f45',
    ],
  },
};
PALETTE.stroke = PALETTE.light.stroke;
PALETTE.background = PALETTE.light.background;

App.applyThemePalette = function applyThemePalette(theme) {
  const p = PALETTE[theme] || PALETTE.light;
  PALETTE.stroke = p.stroke;
  PALETTE.background = p.background;
  App.S.style.stroke = p.stroke[0];
  App.S.style.background = 'transparent';
};
const FONTS = {
  hand: { css: 'Virgil, Comic Sans MS, Segoe Print, cursive', label: 'Hand-drawn' },
  normal: { css: '"Assistant", Segoe UI, Helvetica, Arial, sans-serif', label: 'Normal' },
  code: { css: '"Cascadia Code", Consolas, "SF Mono", monospace', label: 'Code' },
};
const GRID = 20;

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rad = (deg) => (deg * Math.PI) / 180;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const round2 = (n) => Math.round(n * 100) / 100;

/* ---------------- state ---------------- */
App.S = {
  elements: [],
  selectedIds: new Set(),
  tool: 'selection',
  lockedTool: false,
  editingId: null,
  view: { x: 0, y: 0, zoom: 1 },
  theme: 'light',
  zen: false,
  grid: false,
  cursor: 'default',
  clipboard: [],
  style: {
    stroke: '#1e1e1e',
    background: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    edges: 'round',
    opacity: 100,
    fontSize: 20,
    fontFamily: 'hand',
    textAlign: 'left',
    arrowheadStart: null,
    arrowheadEnd: 'arrow',
  },
  snap: false,
  stats: { created: 0 },
};

App.PALETTE = PALETTE;
App.FONTS = FONTS;
App.uid = uid;
App.clamp = clamp;
App.GRID = GRID;

/* ---------------- element helpers ---------------- */
const scene = (App.scene = {
  byId: (id) => App.S.elements.find((e) => e.id === id),
  index: (id) => App.S.elements.findIndex((e) => e.id === id),
  add: (el) => { App.S.elements.push(el); return el; },
  remove: (id) => { App.S.elements = App.S.elements.filter((e) => e.id !== id); },
  selected: () => App.S.elements.filter((e) => App.S.selectedIds.has(e.id)),
});

function baseElement(type, x, y, w, h) {
  const st = App.S.style;
  return {
    id: uid(),
    type,
    x, y,
    w: Math.max(1, w),
    h: Math.max(1, h),
    angle: 0,
    stroke: st.stroke,
    background: type === 'text' || type === 'line' || type === 'arrow' || type === 'draw' ? 'transparent' : st.background,
    fillStyle: st.fillStyle,
    strokeWidth: st.strokeWidth,
    strokeStyle: st.strokeStyle,
    roughness: st.roughness,
    opacity: st.opacity,
    seed: Math.floor(Math.random() * 2 ** 31),
    roundness: type === 'rectangle' && st.edges === 'round' ? { type: 3 } : null,
    groupIds: [],
    locked: false,
    version: 0,
  };
}

App.createShape = function createShape(type, x, y, w = 0, h = 0) {
  const el = baseElement(type, x, y, w, h);
  if (type === 'text') {
    el.text = '';
    el.fontSize = App.S.style.fontSize;
    el.fontFamily = App.S.style.fontFamily;
    el.textAlign = 'left';
    el.stroke = App.S.style.stroke;
    el.background = 'transparent';
    el.w = 0;
    el.h = 0;
    el.originalText = '';
  }
  if (type === 'arrow' || type === 'line') {
    el.points = [[0, 0], [w, h]];
    el.startBinding = null;
    el.endBinding = null;
    el.lineStyle = 'sharp';
    if (type === 'arrow') {
      el.arrowheadStart = App.S.style.arrowheadStart;
      el.arrowheadEnd = App.S.style.arrowheadEnd;
    }
  }
  if (type === 'draw') el.points = [[0, 0]];
  if (type === 'image') { el.src = null; el.naturalW = 0; el.naturalH = 0; }
  return el;
};

/* text measurement */
function fontFor(el) {
  const fam = (FONTS[el.fontFamily] || FONTS.hand).css;
  return `${el.fontSize}px ${fam}`;
}
App.fontFor = fontFor;

function wrapText(ctx, text, maxW) {
  if (!maxW) return text.split('\n');
  const out = [];
  for (const para of text.split('\n')) {
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; }
      else line = test;
    }
    out.push(line);
  }
  return out;
}

const measureCtx = document.createElement('canvas').getContext('2d');

App.measureText = function measureText(el) {
  const container = el.containerId ? scene.byId(el.containerId) : null;
  const pad = container ? 10 : 0;
  measureCtx.save();
  measureCtx.font = fontFor(el);
  const maxW = container ? Math.max(20, container.w - pad * 2) : 0;
  const lines = wrapText(measureCtx, el.text || '', maxW);
  const w = Math.max(1, ...lines.map((l) => measureCtx.measureText(l).width)) + pad * 2;
  const lh = el.fontSize * 1.25;
  measureCtx.restore();
  return { lines, w: maxW ? maxW + pad * 2 : w, h: Math.max(lh, lines.length * lh), lh };
};

/* ---------------- geometry ---------------- */
const geom = (App.geom = {});

geom.pointsBBox = function (el) {
  const xs = el.points.map((p) => p[0]);
  const ys = el.points.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

geom.localBBox = function (el) {
  if (el.type === 'line' || el.type === 'arrow' || el.type === 'draw') {
    const b = geom.pointsBBox(el);
    return { x: el.x + b.x, y: el.y + b.y, w: b.w, h: b.h };
  }
  let w, h;
  if (el.type === 'text') {
    /* the box is always the measured glyph extent, never a stale w/h —
       otherwise the selection frame drifts away from the text */
    const m = App.measureText(el);
    w = m.w;
    h = m.h;
  } else {
    w = el.w;
    h = el.h;
  }
  return { x: el.x, y: el.y, w, h };
};

geom.center = (el) => {
  const b = geom.localBBox(el);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
};

geom.rotatedCorners = function (el) {
  const b = geom.localBBox(el);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const pts = [
    [b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h],
  ];
  if (!el.angle) return pts;
  const a = rad(el.angle);
  return pts.map(([x, y]) => {
    const dx = x - c.x, dy = y - c.y;
    return [c.x + dx * Math.cos(a) - dy * Math.sin(a), c.y + dx * Math.sin(a) + dy * Math.cos(a)];
  });
};

geom.worldBBox = function (el) {
  const pts = geom.rotatedCorners(el);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

geom.unionBBox = function (els) {
  if (!els.length) return null;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const el of els) {
    const b = geom.worldBBox(el);
    x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
    x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
};

geom.toLocal = function (el, px, py, centerOverride) {
  const c = centerOverride || geom.center(el);
  if (!el.angle) return { x: px, y: py };
  const a = -rad(el.angle);
  const dx = px - c.x, dy = py - c.y;
  return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
};

/* Handle order: 0 NW · 1 N · 2 NE · 3 E · 4 SE · 5 S · 6 SW · 7 W
   The move vectors tell a resize which edges follow the pointer. */
App.HANDLE_MOVES = { x: [-1, 0, 1, 1, 1, 0, -1, -1], y: [-1, -1, -1, 0, 1, 1, 1, 0] };

/**
 * The one place selection handles are computed.
 * Returns screen-space corners + handles so the renderer and the hit-test
 * can never drift apart (they must agree, or the visible squares sit
 * somewhere the click target isn't).
 */
geom.selectionHandles = function selectionHandles(els) {
  const out = { corners: [], handles: [] };
  if (!els.length) return out;
  const single = els.length === 1 ? els[0] : null;

  /* linear elements: endpoints plus a midpoint grip to bend them */
  if (single && (single.type === 'line' || single.type === 'arrow')) {
    const pts = App.linearPoints(single);
    out.handles = [
      { kind: 'end', pt: App.worldToScreen(pts[0][0], pts[0][1]) },
      { kind: 'end', pt: App.worldToScreen(pts[pts.length - 1][0], pts[pts.length - 1][1]) },
    ];
    for (let i = 1; i < single.points.length - 1; i++) {
      out.handles.push({ kind: 'mid', idx: i, pt: App.worldToScreen(pts[i][0], pts[i][1]) });
    }
    if (single.points.length === 2) {
      out.handles.push({ kind: 'mid-add', pt: App.worldToScreen((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2) });
    }
    return out;
  }

  /* text: no box grip (the box is the glyphs), but a corner grip that scales
     the font, which is how text is resized. */
  if (single && single.type === 'text') {
    const b = geom.worldBBox(single);
    out.corners = geom.rotatedCorners(single).map(([x, y]) => App.worldToScreen(x, y));
    out.handles = [{ kind: 'text-scale', pt: App.worldToScreen(b.x + b.w, b.y + b.h) }];
    out.handles.push({ kind: 'rotate', pt: (() => {
      const c = geom.center(single);
      const a = rad(single.angle || 0);
      const top = { x: b.x + b.w / 2, y: b.y };
      const dx = top.x - (b.x + b.w / 2), dy = top.y - (b.y + b.h / 2);
      const wx = c.x + dx * Math.cos(a) - dy * Math.sin(a);
      const wy = c.y + dx * Math.sin(a) + dy * Math.cos(a);
      const sp = App.worldToScreen(wx, wy);
      return { x: sp.x + Math.sin(a) * 18, y: sp.y - Math.cos(a) * 18 };
    })() });
    return out;
  }

  /* images: full 8-grip resize plus rotation, like any other box */
  if (single && single.type === 'image') {
    const corners = geom.rotatedCorners(single).map(([x, y]) => App.worldToScreen(x, y));
    out.corners = corners;
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const spots = [
      corners[0], mid(corners[0], corners[1]), corners[1], mid(corners[1], corners[2]),
      corners[2], mid(corners[2], corners[3]), corners[3], mid(corners[3], corners[0]),
    ];
    spots.forEach((pt, i) => out.handles.push({ kind: 'resize', idx: i, pt, corner: i % 2 === 0 }));
    const b = geom.localBBox(single);
    const c = geom.center(single);
    const a = rad(single.angle || 0);
    const dx = b.x + b.w / 2 - c.x, dy = b.y - c.y;
    const wx = c.x + dx * Math.cos(a) - dy * Math.sin(a);
    const wy = c.y + dx * Math.sin(a) + dy * Math.cos(a);
    const sp = App.worldToScreen(wx, wy);
    out.handles.push({ kind: 'rotate', pt: { x: sp.x + Math.sin(a) * 18, y: sp.y - Math.cos(a) * 18 } });
    return out;
  }

  /* freehand strokes: rotation only (their points aren't a box) */
  if (single && single.type === 'draw') {
    out.corners = [];
    out.handles = [];
    return out;
  }

  let corners;
  if (single) {
    /* rotated element: the frame and its handles rotate with it */
    corners = geom.rotatedCorners(single).map(([x, y]) => App.worldToScreen(x, y));
  } else {
    const b = geom.unionBBox(els);
    corners = [
      [b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h],
    ].map(([x, y]) => App.worldToScreen(x, y));
  }
  out.corners = corners;

  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const spots = [
    corners[0], mid(corners[0], corners[1]), corners[1], mid(corners[1], corners[2]),
    corners[2], mid(corners[2], corners[3]), corners[3], mid(corners[3], corners[0]),
  ];
  spots.forEach((pt, i) => out.handles.push({ kind: 'resize', idx: i, pt, corner: i % 2 === 0 }));

  /* rotation grip sits just outside the top edge, perpendicular to it */
  let rot;
  if (single) {
    const b = geom.localBBox(single);
    const c = geom.center(single);
    const a = rad(single.angle || 0);
    const dx = b.x + b.w / 2 - c.x, dy = b.y - c.y;
    const wx = c.x + dx * Math.cos(a) - dy * Math.sin(a);
    const wy = c.y + dx * Math.sin(a) + dy * Math.cos(a);
    const sp = App.worldToScreen(wx, wy);
    rot = { x: sp.x + Math.sin(a) * 18, y: sp.y - Math.cos(a) * 18 };
  } else {
    const topMid = mid(corners[0], corners[1]);
    rot = { x: topMid.x, y: topMid.y - 18 };
  }
  out.handles.push({ kind: 'rotate', pt: rot });
  return out;
};

function pointSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = dx * dx + dy * dy;
  let t = len ? ((px - x1) * dx + (py - y1) * dy) / len : 0;
  t = clamp(t, 0, 1);
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

geom.hit = function (el, wx, wy, tol = 10) {
  const p = geom.toLocal(el, wx, wy);
  const b = geom.localBBox(el);
  if (el.type === 'line' || el.type === 'arrow' || el.type === 'draw') {
    const pts = el.points.map(([x, y]) => [el.x + x, el.y + y]);
    for (let i = 1; i < pts.length; i++) {
      if (pointSegDist(p.x, p.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= tol) return true;
    }
    return false;
  }
  if (el.type === 'ellipse') {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const rx = b.w / 2 + tol, ry = b.h / 2 + tol;
    if (rx <= 0 || ry <= 0) return false;
    return ((p.x - cx) / rx) ** 2 + ((p.y - cy) / ry) ** 2 <= 1;
  }
  if (el.type === 'diamond') {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const dx = Math.abs(p.x - cx) / (b.w / 2 + tol);
    const dy = Math.abs(p.y - cy) / (b.h / 2 + tol);
    return dx + dy <= 1;
  }
  return p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol;
};

/* ---------------- bindings ---------------- */
const bind = (App.bind = {});

/**
 * Where an arrow endpoint meets a shape.
 * `focus` is the normalized spot on the shape (0,0 = centre, ±1 = edges) that
 * was grabbed when binding, so an arrow can attach to the top, a corner, or
 * anywhere else and stay there as the shape moves.
 *
 * A focus dropped well inside the shape keeps its interior position (the
 * endpoint stays inside, as Excalidraw does). A focus grabbed on or near the
 * border is projected onto the outline instead, so the arrow meets the edge.
 * Without a focus the anchor is the outline point facing the other end.
 */
bind.anchorPoint = function (el, towardX, towardY, focus) {
  const b = geom.localBBox(el);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;

  /* interior focus: keep the exact spot, no projection to the border */
  if (focus && focus.inside) {
    let ix = cx + focus.x * (b.w / 2), iy = cy + focus.y * (b.h / 2);
    if (el.angle) {
      const a = rad(el.angle);
      const ox = ix - cx, oy = iy - cy;
      ix = cx + ox * Math.cos(a) - oy * Math.sin(a);
      iy = cy + ox * Math.sin(a) + oy * Math.cos(a);
    }
    return { x: ix, y: iy };
  }

  let dx, dy;
  if (focus && (focus.x || focus.y)) {
    dx = focus.x * (b.w / 2);
    dy = focus.y * (b.h / 2);
  } else {
    dx = towardX - cx;
    dy = towardY - cy;
  }
  if (!dx && !dy) return { x: cx, y: cy };
  let t;
  if (el.type === 'ellipse') {
    t = 1 / Math.sqrt((dx * dx) / ((b.w / 2) ** 2 || 1) + (dy * dy) / ((b.h / 2) ** 2 || 1));
  } else if (el.type === 'diamond') {
    t = 1 / (Math.abs(dx) / ((b.w / 2) || 1) + Math.abs(dy) / ((b.h / 2) || 1));
  } else {
    const sx = dx ? (b.w / 2) / Math.abs(dx) : Infinity;
    const sy = dy ? (b.h / 2) / Math.abs(dy) : Infinity;
    t = Math.min(sx, sy);
  }
  let px = cx + dx * t, py = cy + dy * t;
  if (el.angle) {
    const a = rad(el.angle);
    const ox = px - cx, oy = py - cy;
    px = cx + ox * Math.cos(a) - oy * Math.sin(a);
    py = cy + ox * Math.sin(a) + oy * Math.cos(a);
  }
  return { x: px, y: py };
};

/** normalized grab position on a shape, for storing on a binding */
bind.focusFor = function (shape, wx, wy) {
  const b = geom.localBBox(shape);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const p = geom.toLocal(shape, wx, wy);
  const fx = clamp((p.x - c.x) / (b.w / 2 || 1), -1, 1);
  const fy = clamp((p.y - c.y) / (b.h / 2 || 1), -1, 1);

  /* Is the drop point strictly inside the shape? For an ellipse/diamond the
     normalized radius has to be under 1; for a box both fractions are under 1.
     Anything well inside keeps its interior position instead of being pushed
     out to the border (mirrors Excalidraw's inner binding). */
  let inside;
  if (shape.type === 'ellipse') inside = fx * fx + fy * fy < 0.9;
  else if (shape.type === 'diamond') inside = Math.abs(fx) + Math.abs(fy) < 0.9;
  else inside = Math.abs(fx) < 0.92 && Math.abs(fy) < 0.92;

  return {
    x: +fx.toFixed(3),
    y: +fy.toFixed(3),
    inside,
  };
};

bind.findNear = function (el, wx, wy, threshold = 14, exclude = []) {
  const tol = threshold / App.S.view.zoom;
  let best = null, bestD = Infinity;
  for (const other of App.S.elements) {
    if (other.id === el.id || exclude.includes(other.id)) continue;
    if (other.type === 'arrow' || other.type === 'line' || other.type === 'draw' || other.type === 'text') continue;
    if (other.locked) continue;
    if (geom.hit(other, wx, wy, tol)) {
      const c = geom.center(other);
      const d = dist(wx, wy, c.x, c.y);
      if (d < bestD) { bestD = d; best = other; }
    }
  }
  return best;
};

/** absolute endpoints of a linear element, honoring bindings */
App.linearPoints = function linearPoints(el) {
  const pts = el.points.map(([x, y]) => [el.x + x, el.y + y]);
  if (!pts.length) return pts;
  if (el.startBinding) {
    const t = scene.byId(el.startBinding.elementId);
    if (t) {
      const c = geom.center(t);
      const a = bind.anchorPoint(t, pts[1] ? pts[1][0] : c.x, pts[1] ? pts[1][1] : c.y, el.startBinding.focus);
      pts[0] = [a.x, a.y];
    }
  }
  if (el.endBinding) {
    const t = scene.byId(el.endBinding.elementId);
    if (t) {
      const c = geom.center(t);
      const last = pts[pts.length - 2] || pts[0];
      const a = bind.anchorPoint(t, last[0], last[1], el.endBinding.focus);
      pts[pts.length - 1] = [a.x, a.y];
    }
  }
  return pts;
};

/**
 * The points actually drawn for a linear element, expanded for its line style:
 *   sharp  the raw polyline
 *   round  a Catmull-Rom smoothed curve sampled back to points
 *   elbow  orthogonal segments (only meaningful for arrow-like routing)
 */
App.linePathPoints = function linePathPoints(el) {
  const pts = App.linearPoints(el);
  if (el.type !== 'arrow' && el.type !== 'line') return pts;
  const style = el.lineStyle || 'sharp';
  if (style === 'sharp' || pts.length < 2) return pts;

  if (style === 'elbow') {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = out[out.length - 1];
      const [x1, y1] = pts[i];
      const dx = x1 - x0, dy = y1 - y0;
      if (Math.abs(dx) > Math.abs(dy)) {
        // horizontal-first routing
        out.push([x0 + dx / 2, y0]);
        out.push([x0 + dx / 2, y1]);
      } else {
        out.push([x0, y0 + dy / 2]);
        out.push([x1, y0 + dy / 2]);
      }
      out.push([x1, y1]);
    }
    return out;
  }

  /* round: Catmull-Rom through the points, sampled densely */
  const out = [];
  const p = pts.map(([x, y]) => ({ x, y }));
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p[i + 1];
    const steps = 16;
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      ]);
    }
  }
  out.push([p[p.length - 1].x, p[p.length - 1].y]);
  return out;
};

/* ---------------- history ---------------- */
const hist = (App.history = { past: [], future: [], last: '' });

hist.snapshot = () =>
  JSON.stringify({
    els: App.S.elements,
    sel: [...App.S.selectedIds],
  });

hist.push = function push() {
  const snap = hist.snapshot();
  if (snap === hist.last) return;
  hist.past.push(hist.last);
  if (hist.past.length > 120) hist.past.shift();
  hist.last = snap;
  hist.future.length = 0;
  App.UI && App.UI.syncHistory && App.UI.syncHistory();
};

hist.reset = function () {
  hist.past.length = 0;
  hist.future.length = 0;
  hist.last = hist.snapshot();
  App.UI && App.UI.syncHistory && App.UI.syncHistory();
};

hist.restore = function (snap) {
  const d = JSON.parse(snap);
  App.S.elements = d.els;
  App.S.selectedIds = new Set(d.sel.filter((id) => d.els.some((e) => e.id === id)));
};

hist.undo = function () {
  if (!hist.past.length) return;
  hist.future.push(hist.last);
  const snap = hist.past.pop();
  hist.last = snap;
  hist.restore(snap);
  App.render();
  App.UI.sync();
};

hist.redo = function () {
  if (!hist.future.length) return;
  hist.past.push(hist.last);
  const snap = hist.future.pop();
  hist.last = snap;
  hist.restore(snap);
  App.render();
  App.UI.sync();
};

/* ---------------- canvas / view ---------------- */
let canvas, ctx, dpr = 1;

App.initCanvas = function initCanvas(cv) {
  canvas = cv;
  ctx = cv.getContext('2d');
  App.canvas = cv;
  App.ctx = ctx;
  resize();
  window.addEventListener('resize', resize);
};

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  App.render();
}

App.screenToWorld = (sx, sy) => ({
  x: (sx - App.S.view.x) / App.S.view.zoom,
  y: (sy - App.S.view.y) / App.S.view.zoom,
});
App.worldToScreen = (wx, wy) => ({
  x: wx * App.S.view.zoom + App.S.view.x,
  y: wy * App.S.view.zoom + App.S.view.y,
});

App.setZoom = function setZoom(z, cx, cy) {
  const view = App.S.view;
  const nz = clamp(z, 0.1, 30);
  cx = cx ?? window.innerWidth / 2;
  cy = cy ?? window.innerHeight / 2;
  const wx = (cx - view.x) / view.zoom;
  const wy = (cy - view.y) / view.zoom;
  view.zoom = nz;
  view.x = cx - wx * nz;
  view.y = cy - wy * nz;
  App.render();
  App.UI && App.UI.syncZoom && App.UI.syncZoom();
};

App.zoomToFit = function zoomToFit(margin = 60) {
  const els = App.S.elements.filter((e) => !e.isDeleted);
  if (!els.length) { App.S.view = { x: 0, y: 0, zoom: 1 }; App.render(); App.UI.syncZoom(); return; }
  const b = geom.unionBBox(els);
  const zx = (window.innerWidth - margin * 2) / b.w;
  const zy = (window.innerHeight - margin * 2) / b.h;
  const z = clamp(Math.min(zx, zy), 0.1, 2);
  App.S.view.zoom = z;
  App.S.view.x = window.innerWidth / 2 - (b.x + b.w / 2) * z;
  App.S.view.y = window.innerHeight / 2 - (b.y + b.h / 2) * z;
  App.render();
  App.UI.syncZoom();
};

App.scrollToElement = function scrollToElement(el, zoom = App.S.view.zoom) {
  const c = geom.center(el);
  App.S.view.zoom = zoom;
  App.S.view.x = window.innerWidth / 2 - c.x * zoom;
  App.S.view.y = window.innerHeight / 2 - c.y * zoom;
  App.render();
  App.UI.syncZoom();
};

/* ---------------- rough drawable cache ---------------- */
const cache = new Map();

function drawableFor(el) {
  const key = [
    el.type, el.seed, el.stroke, el.background, el.fillStyle, el.strokeWidth,
    el.strokeStyle, el.roughness, el.w, el.h, el.roundness ? 1 : 0,
    el.lineStyle || '',
    el.startBinding ? el.startBinding.elementId + ':' + JSON.stringify(el.startBinding.focus || 0) : '',
    el.endBinding ? el.endBinding.elementId + ':' + JSON.stringify(el.endBinding.focus || 0) : '',
    el.points ? el.points.length + ':' + el.points.map((p) => p[0] + ',' + p[1]).join(';') : '',
    el.naturalW, el.naturalH,
  ].join('|');
  const hit = cache.get(el.id);
  if (hit && hit.key === key) return hit.drawable;

  const gen = RG.generator();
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

  let drawable = null;
  if (el.type === 'rectangle') {
    const r = el.roundness ? Math.min(Math.min(el.w, el.h) / 4, 32) : 0;
    if (r > 0.5) drawable = gen.path(roundRectPath(0, 0, el.w, el.h, r), opts);
    else drawable = gen.rectangle(0, 0, el.w, el.h, opts);
  } else if (el.type === 'diamond') {
    drawable = gen.polygon([[el.w / 2, 0], [el.w, el.h / 2], [el.w / 2, el.h], [0, el.h / 2]], opts);
  } else if (el.type === 'ellipse') {
    /* rough.js draws the outline on the ellipse and its wobble can push a few
       px past it, so the sketch pokes out of its own selection frame. The
       overshoot depends on the seed, so instead of guessing an inset we
       measure the generated path and shrink it to fit the box exactly. */
    drawable = fitInsideBox(gen.ellipse(el.w / 2, el.h / 2, el.w, el.h, opts), el.w, el.h);
  } else if (el.type === 'line' || el.type === 'arrow') {
    /* draw the routed path (sharp / round / elbow), expressed in the
       element's local space like every other drawable */
    const pts = App.linePathPoints(el).map(([x, y]) => [x - el.x, y - el.y]);
    drawable = gen.linearPath(pts, opts);
  }
  cache.set(el.id, { key, drawable });
  return drawable;
}

function roundRectPath(x, y, w, h, r) {
  return `M${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} L${x + r},${y + h} Q${x},${y + h} ${x},${y + h - r} L${x},${y + r} Q${x},${y} ${x + r},${y} Z`;
}
App.roundRectPath = roundRectPath;

/* ---------- fit a rough drawable inside its nominal box ----------
   rough.js's outline wobble overhangs the ideal shape by a seed-dependent
   few px, which makes a sketch poke outside its own selection frame.
   Rather than guess an inset, measure the ops the generator produced and
   scale the whole path (plus a translate) so its real extent matches the box.
   The stroke half-width is accounted for so the stroke edge, not the path
   centre-line, is what ends up flush with the frame. */
function fitInsideBox(drawable, w, h, ox = 0, oy = 0) {
  if (!drawable || !drawable.sets) return drawable;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const visit = (op) => {
    for (let i = 0; i < op.data.length; i += 2) {
      const x = op.data[i], y = op.data[i + 1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  };
  /* bcurveTo control points bound the curve, so including them is a safe
     over-estimate of the real extent */
  for (const set of drawable.sets) (set.ops || []).forEach(visit);
  if (!isFinite(minX) || maxX <= minX || maxY <= minY) return drawable;

  const half = (drawable.options?.strokeWidth ?? 1) / 2;
  const gotW = maxX - minX, gotH = maxY - minY;
  const tx1 = ox + half, tx2 = ox + w - half, ty1 = oy + half, ty2 = oy + h - half;
  if (gotW <= 0 || gotH <= 0 || tx2 <= tx1 || ty2 <= ty1) return drawable;
  const sx = (tx2 - tx1) / gotW, sy = (ty2 - ty1) / gotH;

  const mapOp = (op) => {
    const d = new Array(op.data.length);
    for (let i = 0; i < op.data.length; i += 2) {
      d[i] = tx1 + (op.data[i] - minX) * sx;
      d[i + 1] = ty1 + (op.data[i + 1] - minY) * sy;
    }
    return { op: op.op, data: d };
  };
  drawable.sets = drawable.sets.map((set) => ({ ...set, ops: (set.ops || []).map(mapOp) }));
  return drawable;
}
App.fitDrawable = fitInsideBox;

/* ---------------- render ---------------- */
const rc = (cv) => RG.canvas(cv);
let roughCanvas = null;

function withTransform(el, fn) {
  const c = geom.center(el);
  ctx.save();
  if (el.angle) {
    ctx.translate(c.x, c.y);
    ctx.rotate(rad(el.angle));
    ctx.translate(-c.x, -c.y);
  }
  fn();
  ctx.restore();
}

function drawElement(el) {
  if (el.type === 'text') return drawText(el);
  if (el.type === 'image') return drawImage(el);
  if (el.type === 'draw') return drawFreedraw(el);

  const drawable = drawableFor(el);
  const alpha = (el.opacity ?? 100) / 100;
  if (alpha < 1) ctx.globalAlpha = alpha;
  withTransform(el, () => {
    ctx.translate(el.x, el.y);
    if (el.background !== 'transparent' && el.type !== 'line' && el.type !== 'arrow') {
      // rough fills the shape itself
    }
    if (drawable) roughCanvas.draw(drawable);
    if (el.type === 'arrow') drawArrowheads(el);
  });
  ctx.globalAlpha = 1;
}

function drawArrowheads(el) {
  const pts = App.linePathPoints(el).map(([x, y]) => [x - el.x, y - el.y]);
  if (pts.length < 2) return;
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  if (el.arrowheadEnd) arrowhead(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), el, el.arrowheadEnd);
  if (el.arrowheadStart) arrowhead(pts[0][0], pts[0][1], Math.atan2(pts[0][1] - pts[1][1], pts[0][0] - pts[1][0]), el, el.arrowheadStart);
}

/** hand-drawn arrowhead: a rough V, matching the shaft's wobble (Excalidraw draws these with rough.js too) */
function arrowhead(x, y, ang, el, style) {
  const len = Math.max(16, el.strokeWidth * 5.5 + 10);
  const spread = Math.PI / 6;
  const gen = RG.generator();
  const opts = {
    seed: (el.seed || 1) + 7,
    stroke: el.stroke,
    strokeWidth: el.strokeWidth,
    roughness: el.roughness === 0 ? 0 : el.roughness === 1 ? 1 : 2.2,
    preserveVertices: true,
  };
  if (el.strokeStyle === 'dashed') opts.strokeLineDash = [8, 8];
  if (el.strokeStyle === 'dotted') opts.strokeLineDash = [2, 6];

  const tip = [x, y];
  const p1 = [x - len * Math.cos(ang - spread), y - len * Math.sin(ang - spread)];
  const p2 = [x - len * Math.cos(ang + spread), y - len * Math.sin(ang + spread)];

  if (style === 'triangle') {
    const back = [x - len * 0.86 * Math.cos(ang), y - len * 0.86 * Math.sin(ang)];
    const notch = [x - len * 0.58 * Math.cos(ang), y - len * 0.58 * Math.sin(ang)];
    const poly = gen.polygon([tip, [back[0] - Math.sin(-ang) * len * 0.38, back[1] - Math.cos(-ang) * len * 0.38], notch, [back[0] + Math.sin(-ang) * len * 0.38, back[1] + Math.cos(-ang) * len * 0.38]], { ...opts, fill: el.stroke, fillStyle: 'solid' });
    roughCanvas.draw(poly);
    return;
  }
  if (style === 'bar') {
    const half = { x: len * 0.42 };
    roughCanvas.draw(gen.line(
      x - Math.sin(-ang) * half.x * 0.9 - Math.cos(ang) * len * 0.16,
      y - Math.cos(-ang) * half.x * 0.9 - Math.sin(ang) * len * 0.16,
      x + Math.sin(-ang) * half.x * 0.9 - Math.cos(ang) * len * 0.16,
      y + Math.cos(-ang) * half.x * 0.9 - Math.sin(ang) * len * 0.16,
      opts
    ));
    return;
  }
  if (style === 'dot') {
    roughCanvas.draw(gen.circle(x, y, el.strokeWidth * 1.3 + 1.5, { ...opts, fill: el.stroke, fillStyle: 'solid' }));
    return;
  }
  // default: hand-drawn V
  roughCanvas.draw(gen.linearPath([p1, tip, p2], opts));
}

function drawText(el) {
  const m = App.measureText(el);
  const container = el.containerId ? scene.byId(el.containerId) : null;
  ctx.save();
  if ((el.opacity ?? 100) < 100) ctx.globalAlpha = el.opacity / 100;
  withTransform(el, () => {
    ctx.font = fontFor(el);
    ctx.fillStyle = el.stroke;
    ctx.textBaseline = 'top';
    ctx.textAlign = el.textAlign === 'center' ? 'center' : el.textAlign === 'right' ? 'right' : 'left';
    const pad = container ? 10 : 0;
    let x = el.x + pad;
    if (container) {
      x = container.x + container.w / 2;
    } else if (el.textAlign === 'center') x = el.x + el.w / 2;
    else if (el.textAlign === 'right') x = el.x + el.w;
    const totalH = m.lines.length * m.lh;
    let y;
    if (container) {
      const cb = geom.localBBox(container);
      const va = el.verticalAlign || 'middle';
      y = va === 'middle' ? cb.y + (cb.h - totalH) / 2 : va === 'bottom' ? cb.y + cb.h - totalH - pad : cb.y + pad;
    } else y = el.y;
    m.lines.forEach((line, i) => ctx.fillText(line, x, y + i * m.lh));
  });
  ctx.restore();
}

const imageCache = new Map();
function drawImage(el) {
  if (!el.src) return;
  let img = imageCache.get(el.id + el.src.slice(-24));
  if (!img) {
    img = new Image();
    img.onload = () => { App.render(); };
    img.src = el.src;
    imageCache.set(el.id + el.src.slice(-24), img);
  }
  if (!img.complete) return;
  ctx.save();
  if ((el.opacity ?? 100) < 100) ctx.globalAlpha = el.opacity / 100;
  withTransform(el, () => {
    ctx.imageSmoothingEnabled = true;
    try { ctx.drawImage(img, el.x, el.y, el.w, el.h); } catch (e) { /* not ready */ }
  });
  ctx.restore();
}

function drawFreedraw(el) {
  const pts = el.points;
  if (pts.length < 2) {
    if (pts.length === 1) {
      ctx.save();
      ctx.translate(el.x + pts[0][0], el.y + pts[0][1]);
      ctx.beginPath();
      ctx.arc(0, 0, el.strokeWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = el.stroke;
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  ctx.save();
  withTransform(el, () => {
    ctx.translate(el.x, el.y);
    if ((el.opacity ?? 100) < 100) ctx.globalAlpha = el.opacity / 100;
    ctx.strokeStyle = el.stroke;
    ctx.fillStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
    if (el.strokeStyle === 'dashed') ctx.setLineDash([]);
  });
  ctx.restore();
}

/* ---------------- overlays ---------------- */
function drawSelectionOverlay() {
  const els = scene.selected();
  if (!els.length || App.S.editingId) return;

  /* the renderer and the hit-test share one handle layout (see geom.selectionHandles) */
  const { corners, handles } = geom.selectionHandles(els);

  if (!corners.length) {
    /* linear elements: endpoints + bend grips, all drawn as the same
       white-filled circle so the midpoint matches the two ends */
    if (els.every((e) => e.locked)) return;
    for (const h of handles) handle(h.pt.x, h.pt.y, true);
    return;
  }

  /* individual outlines for multi-select */
  if (els.length > 1) {
    for (const el of els) {
      const pts = geom.rotatedCorners(el).map(([x, y]) => App.worldToScreen(x, y));
      ctx.save();
      ctx.strokeStyle = '#6965db';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  if (els.every((e) => e.locked)) return;

  for (const h of handles) {
    if (h.kind === 'rotate') continue;
    handle(h.pt.x, h.pt.y, h.kind === 'text-scale');
  }

  const rot = handles.find((h) => h.kind === 'rotate');
  if (rot) {
    ctx.save();
    ctx.strokeStyle = '#6965db';
    ctx.lineWidth = 1;
    const top = corners[0];
    const mid = { x: (corners[0].x + corners[1].x) / 2, y: (corners[0].y + corners[1].y) / 2 };
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y);
    ctx.lineTo(rot.pt.x, rot.pt.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rot.pt.x, rot.pt.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#6965db';
    ctx.stroke();
    ctx.restore();
  }
}

function handle(x, y, round) {
  const s = 8;
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#6965db';
  ctx.lineWidth = 1;
  if (round) {
    ctx.beginPath();
    ctx.arc(x, y, s / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
    ctx.strokeRect(x - s / 2 + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
  }
  ctx.restore();
}

/** draw a set of elements into an offscreen canvas at a given scale, transparent background */
App.renderToCanvas = function renderToCanvas(cv, els, { scale = 2, pad = 16, bounds } = {}) {
  const b = bounds || geom.unionBBox(els);
  cv.width = Math.max(1, Math.ceil((b.w + pad * 2) * scale));
  cv.height = Math.max(1, Math.ceil((b.h + pad * 2) * scale));
  const c = cv.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.translate(-b.x + pad, -b.y + pad);
  const rough = RG.canvas(cv);

  const saved = { ctx, canvas, roughCanvas };
  ctx = c;
  canvas = cv;
  roughCanvas = rough;
  for (const el of els) {
    if (el.isDeleted) continue;
    try { drawElement(el); } catch (e) { console.error('export draw', el.type, e); }
  }
  ctx = saved.ctx;
  canvas = saved.canvas;
  roughCanvas = saved.roughCanvas;
  return cv;
};

App.render = function render() {
  if (!ctx) return;
  const view = App.S.view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = App.S.theme === 'dark' ? '#121212' : '#ffffff';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  ctx.save();
  ctx.translate(view.x, view.y);
  ctx.scale(view.zoom, view.zoom);
  if (!roughCanvas) roughCanvas = rc(canvas);

  for (const el of App.S.elements) {
    if (el.isDeleted) continue;
    if (el.id === App.S.editingId) continue;
    try { drawElement(el); } catch (e) { console.error('draw', el.type, e); }
  }

  // draft (being drawn)
  if (App.draft) {
    try { drawElement(App.draft); } catch (e) { /* ignore */ }
  }
  ctx.restore();

  drawSelectionOverlay();
  if (App.drawOverlay) App.drawOverlay();
};

/* ---------------- element mutation ---------------- */
App.touch = function (el) { el.version = (el.version || 0) + 1; };

App.updateStyleOfSelection = function updateStyleOfSelection(patch) {
  const els = scene.selected();
  for (const el of els) {
    Object.assign(el, patch);
    if (patch.strokeWidth && (el.type === 'text')) el.strokeWidth = patch.strokeWidth;
    if (el.type === 'text' && patch.fontSize) { /* re-measured on render */ }
    App.touch(el);
  }
  App.history.push();
  App.render();
  App.UI.sync();
};

App.deleteSelection = function deleteSelection() {
  const ids = App.S.selectedIds;
  if (!ids.size) return;
  App.S.elements = App.S.elements.filter((e) => !ids.has(e.id) || e.locked);
  for (const el of App.S.elements) {
    if (el.startBinding && ids.has(el.startBinding.elementId)) el.startBinding = null;
    if (el.endBinding && ids.has(el.endBinding.elementId)) el.endBinding = null;
    if (el.containerId && ids.has(el.containerId)) el.containerId = null;
  }
  App.S.selectedIds.clear();
  App.history.push();
  App.render();
  App.UI.sync();
};

App.duplicateSelection = function duplicateSelection(dx = 10, dy = 10) {
  const els = scene.selected();
  if (!els.length) return;
  const map = new Map();
  const copies = els.map((el) => {
    const c = JSON.parse(JSON.stringify(el));
    c.id = uid();
    c.x += dx;
    c.y += dy;
    if (c.containerId && map.has(c.containerId)) c.containerId = map.get(c.containerId);
    map.set(el.id, c.id);
    if (c.startBinding) c.startBinding = { ...c.startBinding, elementId: map.get(c.startBinding.elementId) || c.startBinding.elementId };
    if (c.endBinding) c.endBinding = { ...c.endBinding, elementId: map.get(c.endBinding.elementId) || c.endBinding.elementId };
    return c;
  });
  App.S.elements.push(...copies);
  App.S.selectedIds = new Set(copies.map((c) => c.id));
  App.history.push();
  App.render();
  App.UI.sync();
};

App.selectAll = function selectAll() {
  App.S.selectedIds = new Set(App.S.elements.filter((e) => !e.locked).map((e) => e.id));
  if (App.S.selectedIds.size) App.UI.hideWelcome();
  App.render();
  App.UI.sync();
};

App.clearSelection = function clearSelection() {
  App.S.selectedIds.clear();
  App.render();
  App.UI.sync();
};

App.groupSelection = function groupSelection() {
  const els = scene.selected();
  if (els.length < 2) return;
  const gid = uid();
  for (const el of els) el.groupIds = [...(el.groupIds || []), gid];
  App.history.push();
  App.render();
  App.UI.sync();
};

App.ungroupSelection = function ungroupSelection() {
  const els = scene.selected();
  if (!els.length) return;
  const gids = new Set(els.flatMap((e) => e.groupIds || []));
  for (const el of els) el.groupIds = (el.groupIds || []).filter((g) => !gids.has(g));
  App.history.push();
  App.render();
  App.UI.sync();
};

App.lockSelection = function lockSelection() {
  const els = scene.selected();
  if (!els.length) return;
  const lock = !els.every((e) => e.locked);
  for (const el of els) el.locked = lock;
  App.history.push();
  App.render();
  App.UI.sync();
};

App.alignSelection = function alignSelection(mode) {
  const els = scene.selected();
  if (els.length < 2) return;
  const b = geom.unionBBox(els);
  for (const el of els) {
    const eb = geom.worldBBox(el);
    if (mode === 'left') el.x += b.x - eb.x;
    if (mode === 'right') el.x += b.x + b.w - (eb.x + eb.w);
    if (mode === 'top') el.y += b.y - eb.y;
    if (mode === 'bottom') el.y += b.y + b.h - (eb.y + eb.h);
    if (mode === 'cx') el.x += b.x + b.w / 2 - (eb.x + eb.w / 2);
    if (mode === 'cy') el.y += b.y + b.h / 2 - (eb.y + eb.h / 2);
  }
  App.history.push();
  App.render();
};

App.zOrder = function zOrder(mode) {
  const els = scene.selected();
  if (!els.length) return;
  const list = App.S.elements;
  const selected = els.slice();
  const rest = list.filter((e) => !App.S.selectedIds.has(e.id));
  if (mode === 'front') App.S.elements = [...rest, ...selected];
  else if (mode === 'back') App.S.elements = [...selected, ...rest];
  else if (mode === 'forward') {
    for (let i = list.length - 2; i >= 0; i--) {
      if (App.S.selectedIds.has(list[i].id) && !App.S.selectedIds.has(list[i + 1].id)) {
        [list[i], list[i + 1]] = [list[i + 1], list[i]];
      }
    }
  } else if (mode === 'backward') {
    for (let i = 1; i < list.length; i++) {
      if (App.S.selectedIds.has(list[i].id) && !App.S.selectedIds.has(list[i - 1].id)) {
        [list[i], list[i - 1]] = [list[i - 1], list[i]];
      }
    }
  }
  App.history.push();
  App.render();
};

/**
 * Rebase the stored points of every bound arrow onto its bindings.
 * Rendering already resolves bindings on the fly, but hit-testing reads the
 * stored points, so after a bound shape moves they have to be written back.
 */
App.rebaseBoundArrows = function rebaseBoundArrows(ids) {
  for (const el of App.S.elements) {
    if (el.type !== 'arrow' && el.type !== 'line') continue;
    const touches = (b) => b && (!ids || ids.has(b.elementId));
    if (!touches(el.startBinding) && !touches(el.endBinding)) continue;
    const pts = App.linearPoints(el);
    const ox = pts[0][0], oy = pts[0][1];
    el.x = ox;
    el.y = oy;
    el.points = pts.map(([x, y]) => [x - ox, y - oy]);
    const b = geom.pointsBBox(el);
    el.w = b.w;
    el.h = b.h;
  }
};

/* ---------------- serialization ---------------- */
App.serialize = function serialize() {
  return {
    type: 'excalidraw',
    version: 2,
    source: 'https://excalidraw.com',
    elements: App.S.elements.map((e) => ({ ...e, version: e.version || 1, versionNonce: Math.floor(Math.random() * 1e6) })),
    appState: { viewBackgroundColor: '#ffffff', gridSize: null },
    files: {},
  };
};

App.loadScene = function loadScene(data, { fit = true } = {}) {
  try {
    const els = Array.isArray(data) ? data : data.elements || [];
    App.S.elements = els.map((e) => ({
      ...e,
      w: e.width ?? e.w ?? 100,
      h: e.height ?? e.h ?? 100,
      points: e.points ? e.points.map((p) => (Array.isArray(p) ? p : [p.x, p.y])) : undefined,
    })).filter((e) => e.type !== 'frame');
    if (fit) App.zoomToFit();
  } catch (err) {
    console.error(err);
    App.UI && App.UI.toast && App.UI.toast('Could not read that file');
    return false;
  }
  App.S.selectedIds.clear();
  App.history.reset();
  App.render();
  App.UI.sync();
  return true;
};
