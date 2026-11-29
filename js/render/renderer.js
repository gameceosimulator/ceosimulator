/* Kamera, urutan gambar isometrik, label, dan input (diadaptasi dari renderer Juragan Kos) */
(function () {
  const { U, Iso: I } = CS;
  const R = (CS.Render = {});
  let canvas, ctx, W = 0, H = 0, dpr = 1, clock = 0, hits = [], labelRects = [];
  const cams = { city: { x: 0, y: 0, zoom: 1, set: false }, office: { x: 0, y: 0, zoom: 1, set: false } };
  const name = () => (CS.S && CS.S.view.scene === 'city' ? 'city' : 'office');
  const scene = () => (name() === 'city' ? CS.CityView : CS.Interior);
  const cam = () => cams[name()];

  /** Gambar objek beralas persegi dari belakang ke depan */
  I.paint = function (items) {
    items.sort((a, b) => a.x + a.y + (a.w + a.d) / 2 - (b.x + b.y + (b.w + b.d) / 2));
    const n = items.length, e = 0.001;
    const behind = (a, b) => (a.x + a.w <= b.x + e && a.y < b.y + b.d - e) || (a.y + a.d <= b.y + e && a.x < b.x + b.w - e) || (a.x + a.w <= b.x + e && a.y + a.d <= b.y + e);
    const seen = new Uint8Array(n);
    const visit = (i) => {
      if (seen[i]) return;
      seen[i] = 1;
      for (let j = 0; j < n; j++) if (!seen[j] && behind(items[j], items[i])) visit(j);
      items[i].draw();
    };
    for (let i = 0; i < n; i++) visit(i);
  };
  /** Teks menempel pada dinding bidang y tetap (axis 'x') atau x tetap (axis 'y') */
  I.wallText = function (c, a, b, text, color, size, bg) {
    c.save();
    c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    c.transform(1, (b[1] - a[1]) / (b[0] - a[0] || 1), 0, 1, 0, 0);
    c.font = `800 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const max = Math.max(8, Math.abs(b[0] - a[0]) - 4);
    if (bg) { const tw = Math.min(max, c.measureText(text).width) + 10; c.fillStyle = bg; c.fillRect(-tw / 2, -size * 0.8, tw, size * 1.6); }
    c.fillStyle = color; c.fillText(text, 0, 0.5, max);
    c.restore();
  };

  const insets = () => ({ top: W >= 900 ? 120 : 168, bottom: 150 });
  const viewCY = () => { const i = insets(); return H < 560 ? H * 0.5 : (i.top + H - i.bottom) / 2; };
  const viewCX = () => (document.body.classList.contains('panel-open') && W >= 900 ? (W - 460) / 2 : W / 2);
  const toWorld = (sx, sy) => [(sx - viewCX()) / cam().zoom + cam().x, (sy - viewCY()) / cam().zoom + cam().y];
  const toScreen = (wx, wy) => [(wx - cam().x) * cam().zoom + viewCX(), (wy - cam().y) * cam().zoom + viewCY()];

  function clamp() {
    const k = cam(), b = scene().bounds();
    k.zoom = U.clamp(k.zoom, 0.25, 4); k.x = U.clamp(k.x, b[0], b[2]); k.y = U.clamp(k.y, b[1], b[3]);
  }
  R.fit = function () {
    if (!CS.S) return;
    const k = cam(), s = scene(), b = s.fit(), i = insets();
    const wide = W >= 900;
    const zw = (W - (wide ? 40 : 8)) / (b[2] - b[0]), zh = (H - i.top - i.bottom + 40) / (b[3] - b[1]);
    k.zoom = U.clamp(Math.min(zw, zh), name() === 'office' ? 0.55 : 0.5, 2.4);
    k.x = (b[0] + b[2]) / 2; k.y = (b[1] + b[3]) / 2; k.set = true; clamp();
  };
  R.reset = () => { cams.city.set = false; cams.office.set = false; };
  R.zoom = (dir) => { cam().zoom *= dir === 'in' ? 1.3 : 0.77; clamp(); };
  function zoomAt(sx, sy, f) {
    const [wx, wy] = toWorld(sx, sy), k = cam();
    k.zoom = U.clamp(k.zoom * f, 0.25, 4);
    k.x = wx - (sx - viewCX()) / k.zoom; k.y = wy - (sy - viewCY()) / k.zoom; clamp();
  }

  R.pick = function (sx, sy) {
    for (let i = labelRects.length - 1; i >= 0; i--) { const l = labelRects[i]; if (l.action && sx >= l.x - 3 && sx <= l.x + l.w + 3 && sy >= l.y - 3 && sy <= l.y + l.h + 3) return l.action; }
    const [x, y] = toWorld(sx, sy);
    for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.r[0] && x <= h.r[2] && y >= h.r[1] && y <= h.r[3]) return h.action; }
    return null;
  };
  /** Posisi layar semua objek yang bisa diketuk (untuk uji otomatis) */
  R.targets = () => hits.map((h) => { const [x, y] = toScreen((h.r[0] + h.r[2]) / 2, (h.r[1] + h.r[3]) / 2); return { x, y, action: h.action }; });

  const STYLE = { name: ['rgba(255,255,255,.95)', '#152238', '#b6c3d8'], ceo: ['#f2b93b', '#231800', '#8a6300'], sign: ['#1b2a4a', '#ffffff', '#35c7b6'], mine: ['#0b8f83', '#ffffff', '#ffffff'], rival: ['#ffffff', '#8c2a20', '#d3665b'], rent: ['#fdf1d3', '#5d3f00', '#d9a328'], lock: ['rgba(40,52,72,.88)', '#ffffff', '#1b2a4a'], zone: ['rgba(27,42,74,.82)', '#ffffff', '#35c7b6'] };
  function drawLabels(list) {
    const placed = [];
    const base = U.clamp(0.62 + cam().zoom * 0.25, 0.75, 1.15);
    list.sort((a, b) => b.pri - a.pri).forEach((l) => {
      const [sx, sy] = toScreen(l.x, l.y);
      if (sx < -80 || sx > W + 80 || sy < -20 || sy > H + 60) return;
      const size = (l.style === 'name' || l.style === 'ceo' ? 10 : 11) * base;
      ctx.font = `800 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
      let w = ctx.measureText(l.text).width, h = size * 1.6;
      if (l.sub) { ctx.font = `700 ${size * 0.85}px "Plus Jakarta Sans", system-ui, sans-serif`; w = Math.max(w, ctx.measureText(l.sub).width); h += size * 1.1; }
      w += size * 1.2;
      const r = { x: sx - w / 2, y: sy - h, w, h, action: l.action };
      if (l.pri < 8 && placed.some((p) => r.x < p.x + p.w - 2 && p.x < r.x + r.w - 2 && r.y < p.y + p.h - 2 && p.y < r.y + r.h - 2)) return;
      placed.push(r);
      const [bg, fg, line] = STYLE[l.style] || STYLE.name;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(r.x, r.y, w, h, 7); else ctx.rect(r.x, r.y, w, h);
      ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(l.text, sx, r.y + size * 0.84);
      if (l.sub) { ctx.font = `700 ${size * 0.85}px "Plus Jakarta Sans", system-ui, sans-serif`; ctx.fillText(l.sub, sx, r.y + size * 2); }
    });
    labelRects = placed.reverse();
  }

  R.draw = function (dt) {
    if (!CS.S) return;
    clock += dt;
    if (!cam().set) R.fit();
    const s = scene(), k = cam();
    const night = U.clamp((CS.State.hour() - 17) / 3.5, 0, 1) * (CS.S.speed >= 8 ? 0.35 : 1) * (CS.S.settings.effects ? 1 : 0);
    const [l, t] = toWorld(0, 0), [r, b] = toWorld(W, H);
    const labels = [], newHits = [];
    const env = { t: clock, zoom: k.zoom, px: k.zoom, night, visible: (x, y, m = 80) => x > l - m && x < r + m && y > t - m && y < b + m + 60, label: (o) => labels.push(o), hit: (rect, action) => newHits.push({ r: rect, action }) };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = s.sky; ctx.fillRect(0, 0, W, H);
    const z = k.zoom * dpr;
    ctx.setTransform(z, 0, 0, z, viewCX() * dpr - k.x * z, viewCY() * dpr - k.y * z);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    s.update(CS.S.speed > 0 ? dt * Math.min(2.2, 0.7 + CS.S.speed * 0.3) : 0, clock);
    s.draw(ctx, env);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (night > 0.01) { ctx.fillStyle = `rgba(14,24,64,${night * 0.24})`; ctx.fillRect(0, 0, W, H); }
    drawLabels(labels);
    hits = newHits;
  };

  R.init = function (el) {
    canvas = el; ctx = canvas.getContext('2d');
    const resize = () => { W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); R.reset(); };
    resize(); window.addEventListener('resize', resize);
    const pts = new Map();
    let moved = 0, start = 0, pinch = 0;
    canvas.addEventListener('pointerdown', (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer sintetis */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { moved = 0; start = performance.now(); }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; }
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p || !CS.S) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      const k = cam();
      if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); k.x -= dx / k.zoom; k.y -= dy / k.zoom; clamp(); }
      else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d; k.x -= dx / 2 / k.zoom; k.y -= dy / 2 / k.zoom; clamp(); }
    });
    const up = (e) => {
      const had = pts.delete(e.pointerId);
      if (had && e.type === 'pointerup' && !pts.size && moved < 10 && performance.now() - start < 700) { const act = R.pick(e.clientX, e.clientY); if (act) CS.bus.emit('maptap', act); }
      if (pts.size < 2) pinch = 0;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (CS.S) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0013)); }, { passive: false });
    CS.bus.on('moved', R.reset);
    CS.bus.on('mapchange', () => { cams.office.set = false; });
  };
})();
