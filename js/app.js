/* ============================================================
   Fexcalidraw — boot
   ============================================================ */
'use strict';

(function () {
  const S = App.S;

  /* ---------- boot ---------- */
  App.initCanvas(document.getElementById('canvas'));
  App.UI.init();
  App.history.reset();

  /* theme — Excalidraw opens in light mode by default */
  App.UI.setTheme('light');

  /* ---------- demo scene (Excalidraw's own empty state is blank) ---------- */
  function seedScene() {
    S.elements = [];
    S.selectedIds.clear();
    App.render();
    App.UI.sync();
  }

  /* a nice starter scene, reachable from the menu */
  App.demoScene = function demoScene() {
    /* the demo should look right regardless of whatever style the user had
       left selected, so restore the defaults first */
    S.style.opacity = 100;
    S.style.strokeStyle = 'solid';
    S.style.background = 'transparent';
    S.style.strokeWidth = 2;
    S.style.roughness = 1;
    S.elements = [];
    const mk = (type, x, y, w, h, extra = {}) => {
      const el = App.createShape(type, x, y, w, h);
      Object.assign(el, extra);
      S.elements.push(el);
      return el;
    };
    const box = mk('rectangle', 360, 240, 260, 140, { background: '#a5d8ff', strokeWidth: 2 });
    box.roundness = { type: 3 };
    const t1 = App.createShape('text', box.x, box.y);
    t1.containerId = box.id;
    t1.text = 'Draw anything';
    t1.textAlign = 'center';
    t1.verticalAlign = 'middle';
    t1.fontFamily = 'hand';
    t1.fontSize = 24;
    S.elements.push(t1);
    box.boundTextId = t1.id;

    const circle = mk('ellipse', 760, 250, 180, 180, { background: '#ffec99', stroke: '#1e1e1e' });
    t1.h = 40;

    const arrow = mk('arrow', 630, 310, 120, 6, { stroke: '#1e1e1e' });
    arrow.points = [[0, 0], [120, 0]];
    arrow.startBinding = { elementId: box.id, focus: 0, gap: 0 };
    arrow.endBinding = { elementId: circle.id, focus: 0, gap: 0 };

    const label = App.createShape('text', 360, 430);
    label.text = 'Everything is hand-drawn';
    label.fontFamily = 'hand';
    label.fontSize = 22;
    label.stroke = '#1e1e1e';
    const m = App.measureText(label);
    label.w = m.w;
    label.h = m.h;
    S.elements.push(label);

    const dia = mk('diamond', 430, 520, 140, 120, { background: '#b2f2bb', strokeWidth: 2 });
    const t2 = App.createShape('text', dia.x, dia.y);
    t2.containerId = dia.id;
    t2.text = 'Yep';
    t2.textAlign = 'center';
    t2.verticalAlign = 'middle';
    t2.fontFamily = 'hand';
    t2.fontSize = 20;
    S.elements.push(t2);

    S.elements.sort((a, b) => a.y - b.y);
    App.history.push();
    App.zoomToFit(120);
    App.render();
    App.UI.sync();
    App.UI.hideWelcome();
  };

  seedScene();

  /* ---------- first-run welcome ---------- */
  const hasSaved = false; // no persistence in this clone (matches Excalidraw's "storage can be cleared")
  if (!hasSaved) App.UI.showWelcome();

  /* ---------- draw on window resize keep view ---------- */
  window.addEventListener('resize', () => App.render());

  /* ---------- expose for automation / debugging ---------- */
  window.__excalidraw = window.__fexcalidraw = {
    state: S,
    scene: App.scene,
    geom: App.geom,
    render: App.render,
    ui: App.UI,
    setTool: App.UI.setTool,
    demo: App.demoScene,
    serialize: App.serialize,
    load: App.loadScene,
    zoomToFit: App.zoomToFit,
    setZoom: App.setZoom,
    toast: App.UI.toast,
  };
})();
