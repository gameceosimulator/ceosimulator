/* Interior kantor per lantai: meja, fasilitas, lift, dan rutinitas karakter */
(function () {
  const { D, U, State: St, Iso: I } = CS;
  const V = (CS.Interior = { sky: '#cfd9e8' });
  const CW = 2.3, CH = 2.5, SIZE = 0.62, WALL = 74;
  const ZONES = {
    meeting: { name: 'Ruang meeting', floor: '#8aa2c8' }, pantry: { name: 'Pantry', floor: '#e3c9a1' }, lounge: { name: 'Ruang istirahat', floor: '#a8c9b4' },
    gym: { name: 'Gym', floor: '#7d8796' }, server: { name: 'Ruang server', floor: '#56647c' },
  };
  const agents = new Map();
  let L = null, assigned = '', strangers = [];

  const layout = () => {
    const S = CS.S, n = CS.Office.perFloor(), cowork = S.office.type === 'cowork';
    const total = n + (cowork ? 3 : 0);
    const cols = Math.max(2, Math.ceil(Math.sqrt(total * 1.35))), rows = Math.ceil(total / cols);
    const zones = S.view.floor === 0 ? Object.keys(ZONES).filter((k) => S.office.facilities[k]) : [];
    const perCol = zones.length > 2 ? Math.ceil(zones.length / 2) : Math.max(1, zones.length);
    const zx = 1.3 + cols * CW + 1.2;
    const zcols = Math.ceil(zones.length / perCol);
    const w = zones.length ? zx + zcols * 5 : zx + 1.4;
    const d = Math.max(2.4 + rows * CH + 0.5, zones.length ? perCol * 3.8 + 0.9 : 0, 7);
    const placed = zones.map((k, i) => ({ k, x: zx + Math.floor(i / perCol) * 5, y: 0.5 + (i % perCol) * 3.8, w: 4.5, d: 3.3 }));
    return { n, total, cols, rows, w, d, zones: placed, aisle: zx - 0.65, lift: { x: 1.7, y: 0.75 } };
  };
  const desk = (i) => ({ x: 1.3 + (i % L.cols) * CW, y: 2.1 + Math.floor(i / L.cols) * CH });
  const seatPos = (i) => { const d = desk(i); return { x: d.x + 0.95, y: d.y + 0.42 }; };

  /** Siapa yang hari ini hadir di kantor, dan duduk di lantai serta meja mana */
  function assign() {
    const S = CS.S, day = St.day(), per = Math.max(1, L.n), floors = S.office.floors;
    const key = `${S.createdAt}.${day}.${per}.${floors}.${S.staff.map((p) => p.id + p.status[0] + p.workMode[0]).join()}`;
    if (key === assigned) return;
    assigned = key;
    const here = [S.ceo, ...S.staff].filter((p) => p.status !== 'cuti' && p.status !== 'training' && (p.workMode === 'wfo' || (p.workMode === 'hybrid' && (day + (p.seat || 0)) % 2 === 0)));
    const ids = new Set(here.map((p) => p.id));
    agents.forEach((a, id) => { if (!ids.has(id)) agents.delete(id); });
    /* pertahankan meja lama agar karakter tidak berpindah-pindah */
    const taken = new Set(), pending = [];
    here.forEach((p) => { const a = agents.get(p.id); const slot = a ? a.slot : -1; if (a && slot < per * floors && !taken.has(slot)) { taken.add(slot); a.p = p; } else pending.push(p); });
    let next = 0;
    const had = agents.size > 0;
    pending.forEach((p) => {
      while (taken.has(next)) next++;
      const slot = Math.min(next, per * floors - 1); taken.add(next);
      const floor = Math.floor(slot / per), s = seatPos(slot % per);
      const fresh = had && S.stats.hired > 0 && p.joined === day;
      const a = { p, slot, floor, home: floor, desk: slot % per, x: s.x, y: s.y, path: [], state: 'desk', anim: 'type', timer: U.rand(1, 6), seed: Math.random(), flip: false, back: false };
      if (fresh) { a.x = L.lift.x; a.y = L.lift.y; goDesk(a); }
      agents.set(p.id, a);
    });
    agents.forEach((a) => { const home = Math.floor(a.slot / per); if (home !== a.home || a.desk !== a.slot % per) { a.home = a.floor = home; a.desk = a.slot % per; const s = seatPos(a.desk); a.x = s.x; a.y = s.y; a.path = []; a.state = 'desk'; } });
  }

  /* jalur: keluar ke lorong di depan meja, ke lorong samping, lalu ke tujuan */
  function route(a, tx, ty) {
    const lane = (y) => 2.1 + Math.max(0, Math.round((y - 2.1 - 1.9) / CH)) * CH + 1.9;
    const from = lane(a.y), to = ty < 1.5 ? 1.35 : lane(ty);
    const path = [[a.x, from]];
    if (Math.abs(from - to) > 0.1) path.push([L.aisle, from], [L.aisle, to]);
    path.push([tx, to], [tx, ty]);
    return path;
  }
  function goDesk(a) { const s = seatPos(a.desk); a.path = route(a, s.x, s.y); a.state = 'walk'; a.then = 'desk'; }
  const zoneSpot = (k) => {
    const S = CS.S, list = Object.keys(ZONES).filter((z) => S.office.facilities[z]);
    const i = list.indexOf(k); if (i < 0) return null;
    const perCol = list.length > 2 ? Math.ceil(list.length / 2) : Math.max(1, list.length);
    const cols = Math.max(2, Math.ceil(Math.sqrt(L.total * 1.35)));
    const x = 1.3 + cols * CW + 1.2 + Math.floor(i / perCol) * 5, y = 0.5 + (i % perCol) * 3.8;
    if (k === 'meeting') { const s = U.pick([[1.1, 0.75], [2.25, 0.75], [3.4, 0.75]]); return [x + s[0], y + s[1]]; }
    if (k === 'lounge') return [x + U.pick([1.1, 2.4, 3.3]), y + 1.05];
    return [x + U.rand(1, 3.6), y + U.rand(1.9, 2.7)];
  };

  function deskAnim(a) {
    const p = a.p;
    if (p.status === 'burnout') return 'sit';
    if (p.stamina < 32) return 'sleep';
    const t = p.isCEO ? 'mgr' : CS.People.typeOf(p);
    const base = { prod: ['type', 'type', 'type', 'work', 'think', 'coffee', 'sit'], sales: ['phone', 'phone', 'talk', 'type', 'work'], mkt: ['type', 'think', 'talk', 'phone', 'work'], mgr: ['work', 'talk', 'phone', 'think', 'type'], hr: ['talk', 'work', 'type', 'phone'], fin: ['type', 'work', 'work', 'think'], clean: ['idle', 'talk', 'sit'], sec: ['idle', 'sit', 'phone'], risk: ['type', 'think', 'work'] }[t] || ['type'];
    return U.pick(base);
  }
  function decide(a) {
    const p = a.p, f = CS.S.office.facilities, r = Math.random();
    let want = null;
    if (p.status === 'burnout' || p.stamina < 25) want = f.lounge ? 'lounge' : null;
    else if (r < 0.12 && f.pantry) want = 'pantry';
    else if (r < 0.2 && f.meeting) want = 'meeting';
    else if (r < 0.24 && f.lounge) want = 'lounge';
    else if (r < 0.27 && f.gym) want = 'gym';
    else if (r < 0.3 && f.server && CS.S.office.facilities.server) want = 'server';
    if (want) { a.want = want; if (a.floor !== 0) { a.path = route(a, L.lift.x, L.lift.y); a.then = 'liftDown'; } else { const s = zoneSpot(want); a.path = route(a, s[0], s[1]); a.then = 'zone'; } a.state = 'walk'; return; }
    if (r > 0.9 && L.n > 1) { const s = seatPos(U.int(0, L.n - 1)); a.path = route(a, s.x + 0.7, s.y + 1.45); a.state = 'walk'; a.then = 'chat'; return; }
    if (r > 0.86 && CS.S.office.floors > 1) { a.path = route(a, L.lift.x, L.lift.y); a.state = 'walk'; a.then = 'liftTrip'; return; }
    a.state = 'desk'; a.anim = deskAnim(a); a.timer = U.rand(4, 12);
  }
  function arrive(a) {
    const t = a.then; a.then = null; a.back = false;
    if (t === 'desk') { a.state = 'desk'; a.anim = deskAnim(a); a.timer = U.rand(5, 12); }
    else if (t === 'zone') { a.state = 'zone'; a.anim = { pantry: 'coffee', meeting: 'meeting', lounge: a.p.stamina < 40 ? 'sleep' : U.pick(['sit', 'phone', 'talk']), gym: 'celebrate', server: 'work' }[a.want]; if (a.want === 'server') a.anim = 'think'; a.timer = U.rand(4, 9); }
    else if (t === 'chat') { a.state = 'zone'; a.anim = 'talk'; a.timer = U.rand(2, 4); a.want = null; }
    else if (t === 'liftDown') { a.floor = 0; a.state = 'lift'; a.timer = 1; a.then = 'fromLift'; }
    else if (t === 'liftTrip') { a.state = 'lift'; a.timer = U.rand(2, 5); a.then = 'back'; }
    else if (t === 'liftUp') { a.floor = a.home; a.state = 'lift'; a.timer = 1; a.then = 'back'; }
    else goDesk(a);
  }

  V.update = function (dt) {
    L = layout(); assign();
    if (!dt) return;
    const slow = CS.S.office.type;
    agents.forEach((a) => {
      if (a.state === 'walk') {
        const run = a.p.emo && a.p.emo.until > CS.S.t && a.p.emo.a === 'run';
        let step = dt * (run ? 3.2 : a.p.stamina < 32 || slow === '' ? 0.8 : 1.6);
        while (step > 0 && a.path.length) {
          const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy);
          if (dist <= step) { a.x = tx; a.y = ty; step -= dist; a.path.shift(); }
          else { a.x += (dx / dist) * step; a.y += (dy / dist) * step; step = 0; a.flip = dx - dy < 0; a.back = dx + dy < -0.01; }
        }
        if (!a.path.length) arrive(a);
        return;
      }
      a.timer -= dt;
      if (a.timer > 0) return;
      if (a.state === 'desk') decide(a);
      else if (a.state === 'zone') { if (a.floor !== a.home) { a.path = route(a, L.lift.x, L.lift.y); a.state = 'walk'; a.then = 'liftUp'; } else goDesk(a); }
      else if (a.state === 'lift') {
        if (a.then === 'fromLift') { a.x = L.lift.x; a.y = L.lift.y; const s = zoneSpot(a.want); if (s) { a.path = route(a, s[0], s[1]); a.state = 'walk'; a.then = 'zone'; } else { a.floor = a.home; goDesk(a); } }
        else { a.x = L.lift.x; a.y = L.lift.y; goDesk(a); }
      }
    });
  };

  const iso = (x, y, z) => I.pt(x, y, z);
  V.fit = () => { L = L || layout(); L = layout(); return [-L.d * I.HW - 6, -WALL - 14, L.w * I.HW + 6, (L.w + L.d) * I.HH + 10]; };
  V.bounds = () => V.fit();

  function room(c, env) {
    const S = CS.S, o = S.office, color = S.company.color, gold = S.decor.gold;
    const floorColor = { cowork: '#d9b98c', ruko: '#cfae84', unit: '#aeb9cc', gedung: '#c5ccd8', hq: '#e4e2dc', tower: '#dfe3ea' }[o.type];
    I.box(c, 0, 0, -12, L.w, L.d, 12, '#5a6479', floorColor);
    for (let x = 0; x < L.w; x += 1) I.line(c, iso(x, 0), iso(x, L.d), 'rgba(40,50,70,.07)');
    for (let y = 0; y < L.d; y += 1) I.line(c, iso(0, y), iso(L.w, y), 'rgba(40,50,70,.07)');
    const wc = o.cond < 55 ? '#d3cfc3' : { cowork: '#f2ede2', ruko: '#eef0f4', unit: '#e9eef7', gedung: '#e6ecf5', hq: '#24365c', tower: '#1b2a4a' }[o.type];
    I.wallR(c, 0, 0, L.d, 0, WALL, I.shade(wc, 0.86));
    I.wallL(c, 0, L.w, 0, 0, WALL, I.shade(wc, 1.02));
    const sky = env.night > 0.5 ? '#243462' : env.night > 0.1 ? '#f1b47c' : '#a9d8f2';
    for (let y = 0.8; y + 1.5 < L.d; y += 2.4) { I.wallR(c, 0, y, y + 1.6, 24, 60, '#ffffff'); I.wallR(c, 0, y + 0.1, y + 1.5, 26, 58, sky); I.wallR(c, 0, y + 0.25, y + 0.55, 26, 36 + ((y * 7) % 14), 'rgba(40,60,100,.35)'); I.wallR(c, 0, y + 0.8, y + 1.15, 26, 33 + ((y * 11) % 17), 'rgba(40,60,100,.28)'); }
    for (let x = 7.4; x + 1.5 < L.w; x += 2.6) { I.wallL(c, x, x + 1.7, 0, 22, 60, '#ffffff'); I.wallL(c, x + 0.1, x + 1.6, 0, 24, 58, sky); I.wallL(c, x + 0.83, x + 0.88, 0, 24, 58, '#ffffff'); }
    I.wallL(c, 0, L.w, 0, WALL - 5, WALL, gold ? '#d9ad3c' : color);
    I.wallR(c, 0, 0, L.d, WALL - 5, WALL, I.shade(gold ? '#d9ad3c' : color, 0.8));
    I.wallL(c, 0, L.w, 0, 0, 4, '#59657c'); I.wallR(c, 0, 0, L.d, 0, 4, '#48536a');
    /* lift */
    I.wallL(c, 0.85, 2.55, 0, 0, 50, '#8b96aa'); I.wallL(c, 0.97, 1.68, 0, 0, 45, '#c9d2e0'); I.wallL(c, 1.72, 2.43, 0, 0, 45, '#bcc6d6');
    I.wallText(c, iso(1.0, 0, 55), iso(2.4, 0, 55), `▲▼ L${S.view.floor + 1}`, '#fff', 7, '#1b2a4a');
    env.hit([iso(0.85, 0, 50)[0] - 4, iso(0.85, 0, 50)[1], iso(2.55, 0, 0)[0], iso(2.55, 0, 0)[1]], { type: 'lift' });
    /* papan nama */
    const neon = S.decor.neonsign;
    I.wallText(c, iso(3, 0, 46), iso(7, 0, 46), `${S.company.icon} ${S.company.name}`, neon ? '#7ff7e6' : '#ffffff', 10, neon ? '#10172c' : color);
    I.wallText(c, iso(3, 0, 33), iso(7, 0, 33), S.company.slogan, o.type === 'hq' || o.type === 'tower' ? '#dbe6ff' : '#4a5a76', 6.5);
    if (o.cond < 70) for (let i = 0; i < Math.floor((70 - o.cond) / 6) + 1; i++) { const p = iso(2 + ((i * 3.7) % (L.w - 3)), 0, 8 + ((i * 17) % 40)); I.ellipse(c, p[0], p[1], 5, 3, 'rgba(100,80,50,.25)'); }
  }

  function deskItem(c, i, who, items, env) {
    const S = CS.S, lv = S.office.furniture, d = desk(i);
    const top = who && who.p.isCEO ? '#6a4326' : ['', '#c99a66', '#f1f3f7', '#7a5236'][lv];
    const chair = who && who.p.isCEO ? '#232a3d' : ['', '#8d7b68', '#3d4a66', '#2b2f3a'][lv];
    items.push({ x: d.x + 0.65, y: d.y + 0.02, w: 0.6, d: 0.2, draw: () => { I.box(c, d.x + 0.68, d.y + 0.04, 7, 0.52, 0.14, who && who.p.isCEO ? 26 : lv > 1 ? 21 : 17, chair); } });
    items.push({ x: d.x + 0.2, y: d.y + 0.75, w: 1.55, d: 0.66, draw: () => {
      [[0.25, 0.8], [1.62, 0.8], [0.25, 1.28], [1.62, 1.28]].forEach(([x, y]) => I.box(c, d.x + x, d.y + y, 0, 0.08, 0.08, 12, '#6b7488'));
      I.box(c, d.x + 0.2, d.y + 0.75, 12, 1.55, 0.66, 3, top);
      if (lv === 3 || (who && who.p.isCEO)) I.line(c, iso(d.x + 0.2, d.y + 1.41, 13), iso(d.x + 1.75, d.y + 1.41, 13), '#d9ad3c', 1.4);
      I.box(c, d.x + 0.3, d.y + 0.9, 15, 0.42, 0.34, 1, '#9aa5ba');
      I.box(c, d.x + 0.3, d.y + 1.2, 16, 0.42, 0.05, 9, '#2a3348');
      if (i % 3 === 0) { const p = iso(d.x + 1.55, d.y + 1.05, 15); I.ellipse(c, p[0], p[1] - 3, 2.4, 3, '#f4f4f2'); }
      else if (i % 3 === 1) { const p = iso(d.x + 1.55, d.y + 0.98, 15); I.ellipse(c, p[0], p[1] - 4, 3.6, 4.4, '#4f9a58'); I.ellipse(c, p[0], p[1], 2.4, 1.6, '#c8744a'); }
      if (who && who.p.isCEO) I.wallText(c, iso(d.x + 0.75, d.y + 1.41, 8), iso(d.x + 1.65, d.y + 1.41, 8), 'CEO', '#231800', 6.5, '#f2b93b');
    } });
    if (S.office.layout === 'kubikel') items.push({ x: d.x + 0.05, y: d.y - 0.2, w: 1.85, d: 0.12, draw: () => I.box(c, d.x + 0.05, d.y - 0.18, 0, 1.85, 0.08, 20, I.shade(S.company.color, 1.35)) });
    if (S.office.layout === 'hybrid' && i % 2 === 0) items.push({ x: d.x + 1.95, y: d.y + 0.2, w: 0.25, d: 0.25, draw: () => plant(c, d.x + 2.05, d.y + 0.3, 0.8) });
  }
  function plant(c, x, y, s = 1) { I.box(c, x - 0.14, y - 0.14, 0, 0.28, 0.28, 8 * s, '#c8744a'); const p = iso(x, y, 8 * s); I.ellipse(c, p[0], p[1] - 8 * s, 7 * s, 10 * s, '#4f9a58'); I.ellipse(c, p[0] - 3 * s, p[1] - 11 * s, 4 * s, 6 * s, '#6cbb72'); }

  function zone(c, z, items, env) {
    const def = ZONES[z.k];
    I.tile(c, z.x, z.y, z.w, z.d, def.floor);
    I.tile(c, z.x + 0.12, z.y + 0.12, z.w - 0.24, z.d - 0.24, I.shade(def.floor, 1.12));
    const add = (x, y, w, d, h, color, top, z0 = 0) => items.push({ x, y, w, d, draw: () => I.box(c, x, y, z0, w, d, h, color, top) });
    const { x, y } = z;
    if (z.k === 'meeting') {
      add(x + 0.6, y + 1.25, 3.3, 1.05, 13, '#7a5236', '#a9764d');
      [1.1, 2.25, 3.4].forEach((dx) => add(x + dx - 0.25, y + 2.5, 0.5, 0.4, 11, '#2f3a55'));
      add(x + 1.2, y + 0.08, 2.1, 0.08, 24, '#dfe7f2', '#fff', 20);
    } else if (z.k === 'pantry') {
      add(x + 0.2, y + 0.2, 3, 0.7, 17, '#f0ece4', '#6a7288'); add(x + 3.4, y + 0.2, 0.9, 0.8, 38, '#cfd8e6');
      add(x + 0.7, y + 0.35, 0.4, 0.35, 11, '#b3382c', '#d65347', 17);
      add(x + 0.5, y + 1.8, 0.5, 0.5, 11, '#e0a23c');
    } else if (z.k === 'lounge') {
      add(x + 0.4, y + 0.35, 3.6, 0.35, 20, '#2f7f6f'); add(x + 0.4, y + 0.7, 3.6, 0.75, 8, '#3d9c89');
      add(x + 1.5, y + 2.1, 1.4, 0.7, 7, '#8a6240', '#b58560');
      items.push({ x: x + 3.9, y: y + 2.4, w: 0.3, d: 0.3, draw: () => plant(c, x + 4.05, y + 2.55, 1.2) });
    } else if (z.k === 'gym') {
      add(x + 0.4, y + 0.4, 1.6, 0.7, 6, '#232a3d'); add(x + 1.8, y + 0.45, 0.15, 0.6, 24, '#e8554e');
      add(x + 3, y + 0.5, 1.1, 0.4, 11, '#3d4a66');
      items.push({ x: x + 3, y: y + 1.2, w: 1, d: 0.3, draw: () => { [3.1, 3.9].forEach((dx) => { const p = iso(x + dx, y + 1.35, 14); I.ellipse(c, p[0], p[1], 4, 6, '#20252f'); }); I.line(c, iso(x + 3.1, y + 1.35, 14), iso(x + 3.9, y + 1.35, 14), '#9aa5ba', 2); } });
    } else {
      [0.3, 1.5, 2.7].forEach((dx) => items.push({ x: x + dx, y: y + 0.3, w: 0.85, d: 0.8, draw: () => { I.box(c, x + dx, y + 0.3, 0, 0.85, 0.8, 42, '#222b40'); for (let k = 0; k < 5; k++) { const p = iso(x + dx + 0.25 + (k % 2) * 0.35, y + 1.1, 8 + k * 7); c.fillStyle = Math.sin(env.t * 5 + k * 3 + dx * 7) > 0 ? '#41f2a8' : '#2b6cd6'; c.fillRect(p[0], p[1], 3, 2); } } }));
    }
    const p = iso(z.x + z.w * 0.5, z.y + z.d, 0);
    env.label({ x: p[0], y: p[1] + 8, text: def.name, style: 'zone', pri: 2, action: { type: 'facility' } });
    const a = iso(z.x, z.y + z.d), b = iso(z.x + z.w, z.y), t = iso(z.x, z.y), u = iso(z.x + z.w, z.y + z.d);
    env.hit([a[0], t[1] - 20, b[0], u[1]], { type: 'facility' });
  }

  function personItem(c, env, a, items) {
    const p = a.p, S = CS.S;
    const walking = a.state === 'walk';
    let anim = walking ? 'walk' : a.anim;
    let expr = CS.People.expression(p);
    const emo = p.emo && p.emo.until > S.t ? p.emo : null;
    if (emo && emo.a) { if (emo.a === 'run') anim = walking ? 'run' : anim; else if (!walking) anim = emo.a; }
    if (walking && p.stamina < 25) expr = 'mengantuk';
    items.push({ x: a.x - 0.16, y: a.y - 0.16, w: 0.32, d: 0.32, draw: () => {
      const [sx, sy] = iso(a.x, a.y, 0);
      CS.Chara.draw(c, sx, sy, p.look, { size: SIZE, px: env.px * 1.6, anim, expr, t: env.t, seed: a.seed, flip: walking && a.flip, back: walking && a.back, aura: p.rare ? D.RARE[p.rare].aura : p.isCEO ? '242,185,59' : null });
      env.hit([sx - 12, sy - 48, sx + 12, sy + 2], { type: 'person', id: p.id });
      const few = L.n <= 8;
      if (S.settings.labels && (p.isCEO || few || env.zoom > 1.7 || p.rare)) env.label({ x: sx, y: sy - 52, text: p.isCEO ? 'CEO' : (p.status === 'burnout' ? '🔥 ' : '') + p.name.split(' ')[0], style: p.isCEO ? 'ceo' : 'name', pri: p.isCEO ? 7 : p.rare ? 5 : 1, action: { type: 'person', id: p.id } });
      else if (p.status === 'burnout') env.label({ x: sx, y: sy - 52, text: '🔥', style: 'rival', pri: 4, action: { type: 'person', id: p.id } });
    } });
  }

  V.draw = function (c, env) {
    const S = CS.S;
    if (S.view.floor >= S.office.floors) S.view.floor = 0;
    L = layout(); assign();
    room(c, env);
    const items = [];
    L.zones.forEach((z) => zone(c, z, items, env));
    const floor = S.view.floor;
    const seated = new Map();
    agents.forEach((a) => { if (a.home === floor) seated.set(a.desk, a); });
    for (let i = 0; i < L.total; i++) deskItem(c, i, seated.get(i), items, env);
    agents.forEach((a) => { if (a.floor === floor && a.state !== 'lift') personItem(c, env, a, items); });
    if (S.office.type === 'cowork') {
      if (strangers.length !== 3) strangers = [0, 1, 2].map((k) => CS.People.look(k % 2 ? 'P' : 'L', U.pick(['mkt', 'sales', 'fin'])));
      strangers.forEach((look, k) => { const s = seatPos(L.n + k); items.push({ x: s.x - 0.16, y: s.y - 0.16, w: 0.32, d: 0.32, draw: () => { const [sx, sy] = iso(s.x, s.y); c.globalAlpha = 0.85; CS.Chara.draw(c, sx, sy, look, { size: SIZE, px: env.px * 1.6, anim: ['type', 'phone', 'coffee'][k], expr: 'senang', t: env.t, seed: k * 0.31 }); c.globalAlpha = 1; env.hit([sx - 12, sy - 48, sx + 12, sy], { type: 'stranger' }); } }); });
    }
    items.push({ x: L.w - 0.55, y: L.d - 0.55, w: 0.3, d: 0.3, draw: () => plant(c, L.w - 0.4, L.d - 0.4, 1.4) });
    items.push({ x: 0.2, y: L.d - 0.55, w: 0.3, d: 0.3, draw: () => plant(c, 0.35, L.d - 0.4, 1.4) });
    if (S.decor.garden) [[0.15, 3.2], [0.15, 4.4], [0.15, 5.6]].forEach(([x, y], k) => { if (y < L.d - 1) items.push({ x, y, w: 0.4, d: 0.4, draw: () => plant(c, x + 0.25, y + 0.2, 1.1 + (k % 2) * 0.4) }); });
    I.paint(items);
  };
  V.agents = () => agents;
  V.reset = () => { agents.clear(); assigned = ''; strangers = []; };
})();
