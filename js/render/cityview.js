/* Peta kota: jalan, gedung perusahaan, pesaing, fasilitas industri, warga, dan kendaraan */
(function () {
  const { D, U, State: St, Iso: I, City } = CS;
  const V = (CS.CityView = { sky: '#a8cf93' });
  const pt = I.pt, FH = 17;
  let walkers = [], cars = [];
  V.bounds = () => [pt(0, 36)[0] - 20, -120, pt(45, 0)[0] + 20, pt(45, 36)[1] + 10];
  /** fokus awal: sekitar kantor pemain */
  V.fit = () => { const l = City.LOT[CS.S.office.lot]; const [x, y] = pt(l.x + 3.5, l.y + 3.5); return [x - 230, y - 190, x + 230, y + 120]; };

  const spawn = () => {
    const r = U.seeded(7);
    walkers = Array.from({ length: 26 }, (_, i) => {
      const axis = i % 2 ? 'x' : 'y';
      return { axis, lane: axis === 'x' ? Math.floor(r() * 5) * 9 - (r() < 0.5 ? 1.8 : 0.2) : Math.floor(r() * 6) * 9 - (r() < 0.5 ? 1.8 : 0.2), pos: r() * (axis === 'x' ? 45 : 36), dir: r() < 0.5 ? -1 : 1, speed: 0.5 + r() * 0.5, look: CS.People.look(r() < 0.5 ? 'P' : 'L', ['sales', 'mkt', 'fin', 'clean', 'sec', 'hr'][i % 6]), seed: r() };
    });
    cars = Array.from({ length: 11 }, (_, i) => {
      const axis = i % 2 ? 'x' : 'y', dir = i % 4 < 2 ? 1 : -1;
      const road = axis === 'x' ? Math.floor(r() * 5) * 9 - 2 : Math.floor(r() * 6) * 9 - 2;
      return { axis, lane: road + (dir > 0 ? 0.62 : 1.38), pos: r() * 40, dir, speed: 2 + r() * 1.8, color: ['#e8554e', '#f2b93b', '#3d7fc9', '#f4f4f2', '#2f9e8f', '#7c5cc4', '#232a3d'][i % 7], kind: i % 5 === 0 ? 'truck' : 'car' };
    });
  };
  V.update = function (dt) {
    if (!walkers.length) spawn();
    walkers.concat(cars).forEach((a) => { a.pos += a.dir * a.speed * dt; const max = a.axis === 'x' ? 46 : 37; if (a.pos > max) a.pos = -2.5; if (a.pos < -2.5) a.pos = max; });
  };

  const windows = (c, x, y, w, d, z, h, floors, lit, glass) => {
    const fh = h / floors;
    for (let f = 0; f < floors; f++) {
      const a = z + f * fh + fh * 0.25, b = z + f * fh + fh * 0.82;
      const nx = Math.max(2, Math.round(w * 1.2)), ny = Math.max(2, Math.round(d * 1.2));
      for (let i = 0; i < nx; i++) I.wallL(c, x + (i + 0.15) * w / nx, x + (i + 0.85) * w / nx, y + d, a, b, lit && (i * 7 + f * 3) % 4 ? '#ffe08a' : glass);
      for (let i = 0; i < ny; i++) I.wallR(c, x + w, y + (i + 0.15) * d / ny, y + (i + 0.85) * d / ny, a, b, lit && (i * 5 + f) % 3 ? '#f4c95f' : I.shade('#9fc6dc', 0.92));
    }
  };
  const tower = (c, x, y, w, d, floors, color, lit, glass = '#c4e6f4', fh = FH) => { I.box(c, x, y, 0, w, d, floors * fh, color); windows(c, x, y, w, d, 0, floors * fh, floors, lit, glass); I.box(c, x + 0.15, y + 0.15, floors * fh, w - 0.3, d - 0.3, 3, I.shade(color, 0.85)); };
  const sign = (c, x, y, w, d, z, text, bg, fg = '#fff') => I.wallText(c, pt(x + 0.25, y + d, z), pt(x + w - 0.25, y + d, z), text, fg, 8.5, bg);

  function playerOffice(c, l, env) {
    const S = CS.S, o = S.office, lit = env.night > 0.4, color = S.company.color, gold = S.decor.gold;
    const x = l.x, y = l.y;
    let w = 4.4, d = 3.8, floors = o.floors, body = '#e9edf4', h;
    const cfg = { cowork: [4.6, 3.6, 2, '#e4d3b8'], ruko: [3.4, 3, 0, '#f0e6d4'], unit: [4.2, 3.4, 0, '#dfe5ee'], gedung: [4.4, 3.9, 0, '#7d9cc0'], hq: [5.4, 4.4, 0, '#33507f'], tower: [3.9, 3.9, 0, '#1f3158'] }[o.type];
    [w, d] = cfg; body = o.cond < 55 ? I.shade(cfg[3], 0.8) : cfg[3];
    const base = { cowork: 2, ruko: 1, unit: 2, gedung: 3, hq: 4, tower: 8 }[o.type];
    floors = o.type === 'cowork' ? 2 : o.floors + base;
    const bx = x + (7 - w) / 2, by = y + (6 - d) / 2;
    const fh = o.type === 'tower' ? 10 : o.type === 'hq' || o.type === 'gedung' ? 13 : FH;
    h = floors * fh;
    tower(c, bx, by, w, d, floors, body, lit, '#bfe6f6', fh);
    I.wallL(c, bx + w * 0.38, bx + w * 0.62, by + d, 0, 15, '#2a3348');
    I.wallL(c, bx, bx + w, by + d, 15, 19, gold ? '#d9ad3c' : color);
    I.wallR(c, bx + w, by, by + d, 15, 19, I.shade(gold ? '#d9ad3c' : color, 0.75));
    sign(c, bx, by, w, d, h - 6, `${S.company.icon} ${S.company.name}`, color);
    if (o.facilities.gym || o.facilities.lounge) { I.tile(c, bx + 0.4, by + 0.4, w * 0.45, d * 0.45, '#6cbb72', h + 3.2); I.tree(c, bx + 1, by + 1, 0); const p = pt(bx + 1.1, by + 1.1, h + 3); I.ellipse(c, p[0], p[1] - 5, 6, 6, '#4f9a58'); }
    if (o.facilities.server || o.facilities.internet) { I.line(c, pt(bx + w - 0.8, by + 0.8, h), pt(bx + w - 0.8, by + 0.8, h + 30), '#c9d2e0', 1.6); const p = pt(bx + w - 0.8, by + 0.8, h + 30); I.ellipse(c, p[0], p[1], 2.5, 2.5, Math.sin(env.t * 4) > 0 ? '#ff5a4f' : '#7a2b28'); }
    if (o.type === 'tower') { I.box(c, bx + 1.2, by + 1.2, h + 3, w - 2.4, d - 2.4, 18, gold ? '#d9ad3c' : color); I.line(c, pt(bx + w / 2, by + d / 2, h + 21), pt(bx + w / 2, by + d / 2, h + 48), '#e8edf4', 2); }
    if (S.decor.neonsign) { const p = pt(bx + w / 2, by + d / 2, h + 16); c.font = '900 16px system-ui'; c.textAlign = 'center'; c.fillStyle = `rgba(70,240,215,${0.7 + Math.sin(env.t * 5) * 0.3})`; c.fillText(S.company.icon, p[0], p[1]); }
    return h;
  }

  function site(c, l, env, type, level) {
    const x = l.x, y = l.y, lit = env.night > 0.4;
    I.tile(c, x + 0.1, y + 0.1, 6.8, 6.8, type === 'tambang' ? '#b99a6c' : '#b9bfc9');
    if (type === 'tambang') {
      [[0.5, '#a5845a'], [1.2, '#8f6f49'], [1.9, '#76593a']].forEach(([m, col]) => I.tile(c, x + m, y + m, 6.4 - m * 1.6, 5 - m * 1.4, col, -m * 2));
      for (let i = 0; i < level + 1; i++) { const gx = x + 0.8 + i * 1.5, gy = y + 5; I.box(c, gx, gy, 0, 1.1, 0.8, 6, '#2b2f38'); I.box(c, gx + 0.15, gy + 0.1, 6, 0.8, 0.6, 9, '#f2b21f'); const a = pt(gx + 0.5, gy + 0.4, 14), s = Math.sin(env.t * 2 + i) * 6; I.line(c, a, [a[0] - 14, a[1] - 12 + s], '#d99a14', 3); I.line(c, [a[0] - 14, a[1] - 12 + s], [a[0] - 20, a[1] + 2 + s], '#d99a14', 2.4); }
      I.box(c, x + 5.2, y + 0.4, 0, 1.4, 1.2, 14 + level * 4, '#d8dde5');
    } else if (type === 'gudang') {
      for (let i = 0; i < level; i++) { const gy = y + 0.4 + i * 1.9; I.box(c, x + 0.5, gy, 0, 4.2, 1.6, 18, '#d9dee6'); I.gable(c, x + 0.5, gy, 18, 4.2, 1.6, 9, '#3d6a9e', '#d9dee6'); I.wallR(c, x + 4.7, gy + 0.4, gy + 1.2, 0, 13, '#5a6479'); }
      for (let i = 0; i < level; i++) I.vehicle(c, x + 5.8, y + 1.4 + i * 1.9, 'x', 'truck', ['#e8554e', '#f2b93b', '#2f9e8f'][i]);
    } else if (type === 'noc') {
      I.box(c, x + 0.6, y + 3.4, 0, 3.2 + level * 0.5, 2.2, 22, '#dfe5ee'); windows(c, x + 0.6, y + 3.4, 3.2 + level * 0.5, 2.2, 0, 22, 1, lit, '#7fc8e8');
      for (let i = 0; i < level; i++) { const gx = x + 1.2 + i * 2.1, gy = y + 1.4, h = 78 + i * 14; [[-0.5, 0], [0.5, 0], [0, 0.5]].forEach(([dx, dy]) => I.line(c, pt(gx + dx, gy + dy), pt(gx, gy, h), '#c0453c', 1.8)); for (let k = 12; k < h; k += 14) I.line(c, pt(gx - 0.4 * (1 - k / h), gy, k), pt(gx + 0.4 * (1 - k / h), gy, k), '#f4f4f2', 1.4); const p = pt(gx, gy, h); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2; const q = (env.t * 0.7 + i * 0.3) % 1; [q, (q + 0.5) % 1].forEach((v) => { c.globalAlpha = 1 - v; c.beginPath(); c.arc(p[0], p[1], 4 + v * 18, -2.4, -0.7); c.stroke(); }); c.globalAlpha = 1; }
    } else if (type === 'datacenter') {
      for (let i = 0; i < level; i++) { const gy = y + 0.5 + i * 2; I.box(c, x + 0.6, gy, 0, 4.8, 1.6, 24, '#2b3752'); for (let k = 0; k < 9; k++) I.wallL(c, x + 0.9 + k * 0.5, x + 1.1 + k * 0.5, gy + 1.6, 7, 10, Math.sin(env.t * 4 + k + i) > 0 ? '#41f2a8' : '#2b6cd6'); I.box(c, x + 1, gy + 0.4, 24, 0.8, 0.7, 6, '#aeb8ca'); I.box(c, x + 2.6, gy + 0.4, 24, 0.8, 0.7, 6, '#aeb8ca'); }
    } else {
      I.box(c, x + 0.8, y + 0.8, 0, 3.6 + level * 0.6, 3, 24 + level * 7, '#2a2f45'); sign(c, x + 0.8, y + 0.8, 3.6 + level * 0.6, 3, 18, '● REC STUDIO', '#e8554e');
      [[1.2, 5.2], [3.4, 5.4]].forEach(([dx, dy], i) => { I.line(c, pt(x + dx, y + dy), pt(x + dx, y + dy, 20), '#454c63', 1.6); const p = pt(x + dx, y + dy, 22); I.ellipse(c, p[0], p[1], 4, 4, i ? '#fff3b0' : '#ffd0f0'); });
    }
  }

  function lotArt(c, l, env) {
    const S = CS.S, x = l.x, y = l.y, lit = env.night > 0.4, r = U.seeded(l.x * 31 + l.y * 7 + 3);
    const district = D.DISTRICTS[l.d], locked = S.level < district.level;
    if (l.id === S.office.lot) {
      const h = playerOffice(c, l, env);
      const p = pt(x + 3.5, y + 3, h + 30);
      env.label({ x: p[0], y: p[1], text: S.company.name, sub: `Kantor Anda · ${D.OFFICE[S.office.type].name}`, style: 'mine', pri: 10, action: { type: 'myoffice' } });
      return h;
    }
    if (l.kind === 'office') {
      const cbd = l.d === 'cbd', floors = cbd ? 6 + Math.floor(r() * 4) : l.d === 'pusat' ? 3 + Math.floor(r() * 2) : 2;
      tower(c, x + 1.3, y + 1.4, 4, 3.4, floors, ['#d9cbb6', '#c3cddd', '#b9c9c2', '#d6c2c2'][Math.floor(r() * 4)], lit && r() < 0.5, '#d3e8f2', cbd ? 13 : FH);
      const p = pt(x + 3.5, y + 3.2, floors * (cbd ? 13 : FH) + 16);
      env.label({ x: p[0], y: p[1], text: locked ? `🔒 Level ${district.level}` : 'Disewakan', sub: district.name, style: locked ? 'lock' : 'rent', pri: 4, action: { type: 'lot', id: l.id } });
      return floors * FH;
    }
    if (l.kind === 'rival') {
      const k = S.competitors[l.rival], size = U.clamp(Math.log10(k.rev) - 6, 1, 5);
      const floors = Math.round(3 + size * 2), col = ['#8c3f46', '#6a4a8c', '#9a6a2e'][l.rival];
      tower(c, x + 1.5, y + 1.5, 3.8, 3.4, floors, col, lit, '#f0d9d0', 13);
      sign(c, x + 1.5, y + 1.5, 3.8, 3.4, floors * 13 - 6, k.name, '#fff', col);
      const p = pt(x + 3.4, y + 3.2, floors * 13 + 16);
      env.label({ x: p[0], y: p[1], text: k.name, sub: 'Pesaing', style: 'rival', pri: 5, action: { type: 'rival', i: l.rival } });
      return floors * 13;
    }
    if (l.kind === 'site') {
      if (S.site) { site(c, l, env, S.site.type, S.site.level); const p = pt(x + 3.5, y + 3, 90); env.label({ x: p[0], y: p[1], text: D.SITES[S.site.type].name, sub: `Level ${S.site.level}`, style: 'mine', pri: 9, action: { type: 'site' } }); }
      else { I.tile(c, x + 0.4, y + 0.4, 6.2, 6.2, '#cdb98e'); for (let i = 0; i < 16; i++) { const p = pt(x + 1 + r() * 5, y + 1 + r() * 5); I.ellipse(c, p[0], p[1], 3 + r() * 4, 2 + r(), '#9fbd7a'); } const p = pt(x + 3.5, y + 3.5, 30); env.label({ x: p[0], y: p[1], text: `Lahan ${D.SITES[St.industry().fac].name}`, sub: 'Ketuk untuk menyiapkan', style: 'rent', pri: 9, action: { type: 'site' } }); }
      return 90;
    }
    if (l.kind === 'homes') { [[0.6, 0.8], [4, 0.6], [0.8, 4], [4.1, 4.1]].forEach(([dx, dy], i) => { const wall = ['#f3e3c8', '#e8eef5', '#f6d9d0', '#e3f0dc'][(i + l.c) % 4]; I.box(c, x + dx, y + dy, 0, 2.2, 1.9, 17, wall); I.wallL(c, x + dx + 0.4, x + dx + 0.9, y + dy + 1.9, 0, 11, '#8a6240'); I.wallL(c, x + dx + 1.3, x + dx + 1.9, y + dy + 1.9, 6, 12, lit ? '#ffe08a' : '#a9d8f2'); I.gable(c, x + dx, y + dy, 17, 2.2, 1.9, 11, ['#b4533f', '#3f6f8f', '#8a5a3a', '#5a7a4a'][i], wall); }); I.tree(c, x + 3.4, y + 3.4, 0.9, i0(l)); return 40; }
    if (l.kind === 'shops') { [0.5, 2.7, 4.9].forEach((dx, i) => { const col = ['#f2b93b', '#2f9e8f', '#e56a8d'][i]; I.box(c, x + dx, y + 2, 0, 1.8, 3, 24, '#f2ece0'); I.wallL(c, x + dx + 0.2, x + dx + 1.6, y + 5, 0, 12, '#9fd0e4'); I.wallL(c, x + dx, x + dx + 1.8, y + 5, 13, 18, col); I.wallText(c, pt(x + dx + 0.1, y + 5, 21), pt(x + dx + 1.7, y + 5, 21), ['KOPI', 'MART', 'RESTO'][i], '#152238', 6.5); }); return 40; }
    if (l.kind === 'park') { I.tile(c, x + 0.2, y + 0.2, 6.6, 6.6, '#8ec97f'); I.tile(c, x + 3, y + 0.2, 0.9, 6.6, '#e6dcc4'); const p = pt(x + 1.6, y + 4.6); I.ellipse(c, p[0], p[1], 30, 14, '#7cc4de'); [[1, 1], [2, 2], [5, 1.2], [5.6, 3.6], [4.8, 5.6], [1.2, 2.8]].forEach(([dx, dy], i) => I.tree(c, x + dx, y + dy, 1, i % 4, Math.sin(env.t + i) * 1.2)); return 40; }
    I.box(c, x + 0.8, y + 1.5, 0, 5, 3.6, 24, '#c9bfae'); for (let i = 0; i < 4; i++) I.gable(c, x + 0.8 + i * 1.25, y + 1.5, 24, 1.25, 3.6, 9, '#8d96a6', '#c9bfae');
    I.box(c, x + 1.2, y + 0.6, 0, 0.7, 0.7, 58, '#a8685a'); for (let i = 0; i < 4; i++) { const q = (env.t * 0.22 + i / 4) % 1, p = pt(x + 1.55, y + 0.95, 62 + q * 34); c.globalAlpha = 0.55 * (1 - q); I.ellipse(c, p[0] + q * 14, p[1], 5 + q * 9, 4 + q * 7, '#eef1f5'); c.globalAlpha = 1; }
    return 70;
  }
  const i0 = (l) => (l.c + l.r) % 4;

  V.draw = function (c, env) {
    if (!walkers.length) spawn();
    I.tile(c, -14, -14, 73, 64, '#9dc788');
    for (let r = 0; r <= 4; r++) { const y = r * 9 - 2; I.tile(c, -2, y, 47, 2, '#d9d5ca'); I.tile(c, -2, y + 0.35, 47, 1.3, '#4d566a'); }
    for (let k = 0; k <= 5; k++) { const x = k * 9 - 2; I.tile(c, x, -2, 2, 38, '#d9d5ca'); I.tile(c, x + 0.35, -2, 1.3, 38, '#4d566a'); }
    for (let r = 0; r <= 4; r++) for (let k = 0; k <= 5; k++) I.tile(c, k * 9 - 1.65, r * 9 - 1.65, 1.3, 1.3, '#4d566a');
    c.save(); c.setLineDash([7, 7]);
    for (let r = 0; r <= 4; r++) I.line(c, pt(-2, r * 9 - 1), pt(45, r * 9 - 1), 'rgba(255,232,150,.7)', 1);
    for (let k = 0; k <= 5; k++) I.line(c, pt(k * 9 - 1, -2), pt(k * 9 - 1, 36), 'rgba(255,232,150,.7)', 1);
    c.restore();
    City.LOTS.forEach((l) => I.tile(c, l.x + 0.05, l.y + 0.05, 6.9, 6.9, D.DISTRICTS[l.d].color));
    for (let i = 0; i < 90; i++) { const r = U.seeded(i + 91); const side = i % 4; const gx = side === 0 ? -5 - r() * 6 : side === 1 ? 48 + r() * 6 : r() * 50 - 4; const gy = side === 2 ? -5 - r() * 6 : side === 3 ? 39 + r() * 6 : r() * 40 - 3; const p = pt(gx, gy); if (env.visible(p[0], p[1], 40)) I.tree(c, gx, gy, 0.9 + r() * 0.4, i % 3); }
    const items = [];
    City.LOTS.forEach((l) => {
      const centre = pt(l.x + 3.5, l.y + 3.5);
      if (!env.visible(centre[0], centre[1] - 80, 260)) return;
      items.push({ x: l.x, y: l.y, w: 7, d: 7, draw: () => {
        const h = lotArt(c, l, env);
        const action = l.id === CS.S.office.lot ? { type: 'myoffice' } : l.kind === 'office' ? { type: 'lot', id: l.id } : l.kind === 'site' ? { type: 'site' } : l.kind === 'rival' ? { type: 'rival', i: l.rival } : { type: 'place', kind: l.kind };
        env.hit([centre[0] - 100, centre[1] - Math.max(30, h), centre[0] + 100, centre[1] + 50], action);
      } });
    });
    walkers.forEach((a) => {
      const x = a.axis === 'x' ? a.pos : a.lane, y = a.axis === 'x' ? a.lane : a.pos;
      const p = pt(x, y);
      if (env.visible(p[0], p[1], 40)) items.push({ x: x - 0.1, y: y - 0.1, w: 0.2, d: 0.2, draw: () => CS.Chara.draw(c, p[0], p[1], a.look, { size: 0.34, px: env.px * 1.6, anim: 'walk', expr: 'senang', t: env.t, seed: a.seed, flip: a.axis === 'x' ? a.dir < 0 : a.dir > 0, back: a.dir < 0 }) });
    });
    cars.forEach((a) => {
      const x = a.axis === 'x' ? a.pos : a.lane, y = a.axis === 'x' ? a.lane : a.pos;
      const p = pt(x, y);
      if (env.visible(p[0], p[1], 60)) items.push({ x: x - (a.axis === 'x' ? 0.6 : 0.35), y: y - (a.axis === 'x' ? 0.35 : 0.6), w: a.axis === 'x' ? 1.2 : 0.7, d: a.axis === 'x' ? 0.7 : 1.2, draw: () => I.vehicle(c, x, y, a.axis, a.kind, a.color) });
    });
    I.paint(items);
  };
})();
