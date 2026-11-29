/* Kerangka antarmuka: panel, dialog, toast, aksi, komponen (diadaptasi dari Juragan Kos) */
(function () {
  const { D, U, State: St } = CS;
  const UI = (CS.UI = { panels: {}, stack: [], tabs: {}, form: {}, actions: {} });
  const $ = (s) => document.querySelector(s);
  UI.$ = $;
  let lastHtml = '', pointerDown = false, dialogFns = [];
  const e = U.esc;

  const a = (act, arg) => `data-act="${act}"${arg !== undefined && arg !== null ? ` data-arg="${e(arg)}"` : ''}`;
  UI.a = a;
  UI.btn = (label, act, arg, cls = '', off = false) => `<button type="button" class="btn ${cls}" ${a(act, arg)}${off ? ' disabled' : ''}>${label}</button>`;
  UI.tone = (v, invert) => { const x = invert ? 100 - v : v; return x >= 65 ? 'good' : x >= 40 ? 'warn' : 'bad'; };
  UI.bar = (v, cls) => `<div class="bar ${cls != null ? cls : UI.tone(v)}" role="progressbar" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${U.clamp(v)}%"></i></div>`;
  UI.meter = (label, v, invert, text) => `<div class="meter"><span>${label} <b>${text != null ? text : Math.round(v)}</b></span>${UI.bar(v, UI.tone(v, invert))}</div>`;
  UI.stat = (val, label, cls = '', act, arg) => `<${act ? 'button type="button"' : 'div'} class="stat ${cls}" ${act ? a(act, arg) : ''}><span>${label}</span><b>${val}</b></${act ? 'button' : 'div'}>`;
  UI.stats = (arr, cols = 2) => `<div class="stats c${cols}">${arr.join('')}</div>`;
  UI.kv = (rows) => `<div class="kv">${rows.filter(Boolean).map(([k, v, cls]) => `<div><span>${k}</span><b class="${cls || ''}">${v}</b></div>`).join('')}</div>`;
  UI.card = (body, cls = '') => `<div class="card ${cls}">${body}</div>`;
  UI.item = ({ ico = '', title, sub = '', right = '', body = '', cls = '' }) => `<div class="card item ${cls}">${ico ? `<div class="ico">${ico}</div>` : ''}<div class="body"><div class="head"><div><h4>${title}</h4>${sub ? `<small>${sub}</small>` : ''}</div>${right ? `<div class="right">${right}</div>` : ''}</div>${body}</div></div>`;
  UI.sec = (title, extra = '') => `<div class="sec"><h3>${title}</h3>${extra}</div>`;
  UI.empty = (icon, text, button = '') => `<div class="empty"><div>${icon}</div><p>${text}</p>${button}</div>`;
  UI.badge = (text, cls = '') => `<span class="badge ${cls}">${text}</span>`;
  UI.row = (...x) => `<div class="row">${x.join('')}</div>`;
  UI.note = (t, cls = '') => `<p class="note ${cls}">${t}</p>`;
  UI.tab = (panel, def) => UI.tabs[panel] || def;
  UI.tabbar = (panel, list, cur) => `<div class="tabs" data-scroll="tabs-${panel}">${list.map(([k, label]) => `<button type="button" class="tab ${k === cur ? 'on' : ''}" ${a('tab', panel + '|' + k)}>${label}</button>`).join('')}</div>`;
  /** Pilihan tombol; nilai disimpan di UI.form[key] */
  UI.val = (key, def) => (UI.form[key] === undefined ? def : UI.form[key]);
  UI.chips = (key, list, def) => { const cur = UI.val(key, def); return `<div class="chips">${list.map(([k, label]) => `<button type="button" class="chip ${String(k) === String(cur) ? 'on' : ''}" aria-pressed="${String(k) === String(cur)}" ${a('set', key + '|' + k)}>${label}</button>`).join('')}</div>`; };
  UI.select = (key, options, def, label) => `<label class="field">${label}<select data-field="${key}">${options.map(([v, t]) => `<option value="${e(v)}"${String(v) === String(UI.val(key, def)) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  UI.range = (key, min, max, step, def, label, fmt = 'rp') => { const v = U.clamp(+UI.val(key, def), min, max); return `<label class="field">${label}<output data-out="${key}">${UI.fmt[fmt](v)}</output><input type="range" data-field="${key}" data-fmt="${fmt}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`; };
  UI.fmt = { rp: (v) => U.rpFull(v), num: (v) => U.num(v), pct: (v) => v + '%' };
  UI.input = (key, label, def, max = 32) => `<label class="field">${label}<input type="text" data-field="${key}" maxlength="${max}" value="${e(UI.val(key, def))}" autocomplete="off"></label>`;
  UI.chart = (cols, la, lb) => {
    if (!cols.length) return UI.note('Grafik muncul setelah hari pertama berakhir.');
    const max = Math.max(1, ...cols.map((c) => Math.max(c.a, c.b || 0)));
    return `<div class="chart"><div class="cols">${cols.map((c) => `<div class="col" title="${e(`${c.label}: ${U.rp(c.a)}${lb ? ' / ' + U.rp(c.b) : ''}`)}"><div class="pair"><i class="a" style="height:${(Math.max(0, c.a) / max) * 100}%"></i>${lb ? `<i class="b" style="height:${(Math.max(0, c.b) / max) * 100}%"></i>` : ''}</div><span>${c.label}</span></div>`).join('')}</div><div class="legend"><span><i class="a"></i>${la}</span>${lb ? `<span><i class="b"></i>${lb}</span>` : ''}<span>Tertinggi ${U.rp(max)}</span></div></div>`;
  };
  UI.face = (p, size = 52, expr) => `<img class="face${p.rare ? ' rare' : ''}" width="${size}" height="${size}" alt="" src="${CS.Chara.face(p.look, expr || (CS.S && p.status ? CS.People.expression(p) : 'senang'))}">`;
  UI.logo = (co, size = 44) => {
    const shape = { circle: '<circle cx="24" cy="24" r="22"/>', square: '<rect x="3" y="3" width="42" height="42" rx="10"/>', hex: '<path d="M24 2 43 13v22L24 46 5 35V13Z"/>', shield: '<path d="M24 2 43 9v15c0 12-8 19-19 22C13 43 5 36 5 24V9Z"/>', diamond: '<path d="M24 1 47 24 24 47 1 24Z"/>' }[co.shape] || '';
    const color = /^#[0-9a-f]{6}$/i.test(co.color) ? co.color : '#0f9d7a';
    return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 48 48" role="img" aria-label="Logo perusahaan"><g fill="${color}" stroke="#fff" stroke-width="2">${shape}</g><text x="24" y="32" font-size="21" text-anchor="middle" fill="#fff" font-weight="800">${e(co.icon)}</text></svg>`;
  };

  /* ---------- panel ---------- */
  UI.current = () => UI.stack[UI.stack.length - 1];
  const isOpen = () => !$('#sheet').hidden;
  UI.isOpen = isOpen;
  UI.open = function (name, arg, opts = {}) {
    if (!UI.panels[name]) return console.warn('Panel tidak ada:', name);
    if (opts.tab) UI.tabs[name] = opts.tab;
    if (opts.root || !isOpen()) UI.stack = [];
    const cur = UI.current();
    if (!cur || cur.name !== name || cur.arg !== arg) { UI.stack.push({ name, arg }); if (UI.panels[name].onOpen) UI.panels[name].onOpen(arg); }
    if (UI.stack.length > 12) UI.stack.shift();
    $('#sheet').hidden = false; $('#scrim').hidden = false;
    document.body.classList.add('panel-open');
    UI.render(true);
  };
  UI.nav = (name) => { if (isOpen() && UI.stack.length === 1 && UI.stack[0].name === name) return UI.close(); UI.open(name, undefined, { root: true }); };
  UI.close = () => { $('#sheet').hidden = true; $('#scrim').hidden = true; document.body.classList.remove('panel-open'); UI.stack = []; lastHtml = ''; document.querySelectorAll('#bottom button').forEach((b) => b.classList.remove('on')); if (CS.HUD && CS.S) CS.HUD.update(); };
  UI.back = () => { UI.stack.pop(); if (!UI.stack.length) return UI.close(); UI.render(true); };
  UI.render = function (reset) {
    const cur = UI.current();
    if (!cur || !isOpen() || !CS.S) return;
    const P = UI.panels[cur.name], body = $('#sheetBody');
    let html;
    try { html = P.render(cur.arg); } catch (err) { console.error(err); html = UI.empty('⚠️', 'Panel ini gagal dimuat.'); }
    if (html === null) return UI.back();
    $('#sheetTitle').textContent = typeof P.title === 'function' ? P.title(cur.arg) : P.title;
    $('#sheetBack').hidden = UI.stack.length < 2;
    document.querySelectorAll('#bottom button').forEach((b) => b.classList.toggle('on', b.dataset.arg === UI.stack[0].name));
    if (!reset && html === lastHtml) return;
    const scroll = reset ? 0 : body.scrollTop, sx = {};
    if (!reset) body.querySelectorAll('[data-scroll]').forEach((el) => { sx[el.dataset.scroll] = el.scrollLeft; });
    body.innerHTML = html; lastHtml = html;
    body.querySelectorAll('[data-scroll]').forEach((el) => { if (sx[el.dataset.scroll] != null) el.scrollLeft = sx[el.dataset.scroll]; else { const on = el.querySelector('.on'); if (on) el.scrollLeft = on.offsetLeft - el.offsetLeft - 20; } });
    body.scrollTop = scroll;
    UI.paintPreviews(performance.now() / 1000);
  };
  UI.refresh = () => {
    if (!isOpen() || pointerDown) return;
    const f = document.activeElement;
    if (f && f.matches('#sheetBody input, #sheetBody select, #sheetBody textarea')) return;
    UI.render(false);
  };

  /* pratinjau karakter beranimasi: <canvas data-preview="jenis:id"> */
  UI.previews = {};
  UI.preview = (key, cls = '') => `<canvas class="preview ${cls}" data-preview="${e(key)}" aria-label="Karakter"></canvas>`;
  UI.paintPreviews = (t) => {
    document.querySelectorAll('canvas[data-preview]').forEach((el) => {
      const [kind, id] = el.dataset.preview.split(':');
      const get = UI.previews[kind]; const o = get && get(id, t);
      if (o) CS.Chara.preview(el, o.look, { anim: o.anim, expr: o.expr, t, aura: o.aura });
    });
  };

  /* ---------- dialog & toast ---------- */
  UI.dialog = ({ icon, title, body = '', buttons }) => {
    const d = $('#dialog'), list = buttons || [{ label: 'Oke', cls: 'primary' }];
    dialogFns = list.map((b) => b.fn);
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${e(title)}">${icon ? `<div class="big">${icon}</div>` : ''}<h3>${e(title)}</h3><div class="dbody">${body}</div><div class="actions">${list.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-act="dialog" data-arg="${i}">${b.label}</button>`).join('')}</div></div>`;
    d.hidden = false;
  };
  UI.closeDialog = () => { $('#dialog').hidden = true; $('#dialog').innerHTML = ''; dialogFns = []; };
  UI.dialogOpen = () => !$('#dialog').hidden;
  UI.confirm = (title, body, fn, label = 'Ya, lanjutkan', cls = 'primary') => UI.dialog({ icon: '❓', title, body: `<p>${body}</p>`, buttons: [{ label: 'Batal' }, { label, cls, fn }] });
  UI.toast = (icon, text) => {
    const box = $('#toasts');
    while (box.children.length >= 2) box.firstChild.remove();
    const el = document.createElement('div'); el.className = 'toast';
    el.innerHTML = `<span>${icon}</span>`; el.appendChild(document.createTextNode(text)); box.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  };
  UI.result = (res) => {
    if (!res || typeof res.ok !== 'boolean') return;
    if (res.msg) UI.toast(res.ok ? '✅' : '⚠️', res.msg);
    if (res.ok && CS.S) { CS.Progress.check(); CS.Save.auto(); }
    UI.render(false);
    if (CS.HUD && CS.S) CS.HUD.update();
  };

  UI.act = (n, fn) => { UI.actions[n] = fn; };
  UI.act('open', (n, arg, tab) => UI.open(n, arg || undefined, { tab }));
  UI.act('nav', (n) => UI.nav(n));
  UI.act('tab', (panel, k) => { UI.tabs[panel] = k; UI.render(false); $('#sheetBody').scrollTop = 0; });
  UI.act('set', (k, v) => { UI.form[k] = v; UI.render(false); if (UI.onSet) UI.onSet(k); });
  UI.act('dialog', (i) => { const fn = dialogFns[+i]; UI.closeDialog(); if (fn) UI.result(fn()); });
  UI.act('goto', (...t) => UI.go(t.join(':')));
  /** Tujuan notifikasi: "panel", "panel:tab", atau "staff:id" */
  UI.go = (target) => {
    if (!target) return;
    const [k, x] = String(target).split(':');
    if (k === 'staff') return UI.open(St.person(x) ? 'staff' : 'tim', St.person(x) ? x : undefined, { root: true });
    if (k === 'rekrut') return UI.open('tim', undefined, { root: true, tab: 'pelamar' });
    if (UI.panels[k]) UI.open(k, undefined, { root: true, tab: x });
  };

  UI.init = function () {
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const name = el.dataset.act, fn = UI.actions[name];
      if (!fn) return console.warn('Aksi tidak dikenal:', name);
      const args = el.dataset.arg !== undefined ? el.dataset.arg.split('|') : [];
      try { const res = fn(...args); if (res && typeof res.ok === 'boolean') UI.result(res); else if (CS.HUD && CS.S) CS.HUD.update(); }
      catch (err) { console.error(err); UI.toast('⚠️', 'Terjadi kesalahan: ' + err.message); }
    });
    const onField = (ev) => {
      const el = ev.target.closest && ev.target.closest('[data-field]');
      if (!el) return;
      UI.form[el.dataset.field] = el.value;
      const out = document.querySelector(`[data-out="${el.dataset.field}"]`);
      if (out) out.textContent = UI.fmt[el.dataset.fmt || 'rp'](+el.value);
      if (ev.type === 'change' && el.tagName === 'SELECT') { el.blur(); UI.render(false); if (UI.onSet) UI.onSet(el.dataset.field); }
      if (ev.type === 'change' && el.type === 'range') { el.blur(); UI.render(false); }
    };
    document.addEventListener('input', onField);
    document.addEventListener('change', onField);
    $('#sheetClose').addEventListener('click', UI.close);
    $('#sheetBack').addEventListener('click', UI.back);
    $('#scrim').addEventListener('click', UI.close);
    window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !UI.dialogOpen()) UI.close(); });
    document.addEventListener('pointerdown', (ev) => { if (ev.target.closest('#sheet')) pointerDown = true; }, true);
    const release = () => setTimeout(() => { pointerDown = false; }, 150);
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
  };
})();
