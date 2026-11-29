/* Util umum & namespace global (dipakai ulang dari Juragan Kos) */
(function () {
  const CS = (window.CS = window.CS || {});
  const U = (CS.U = {});

  U.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  U.int = (a, b) => Math.floor(U.rand(a, b + 1));
  U.chance = (p) => Math.random() < p;
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  U.sample = (arr, n) => U.shuffle(arr).slice(0, n);
  U.clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.sum = (arr, f) => arr.reduce((s, v) => s + (f ? f(v) : v), 0);
  U.avg = (arr, f, d = 0) => (arr.length ? U.sum(arr, f) / arr.length : d);
  U.round = (v, step = 1000) => Math.round(v / step) * step;

  let seq = 0;
  U.uid = (p = 'x') => p + Date.now().toString(36).slice(-5) + (seq++).toString(36) + Math.floor(Math.random() * 1296).toString(36);

  // RNG deterministik untuk dekorasi peta
  U.seeded = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const trim = (n, d) => n.toFixed(d).replace('.', ',').replace(/,0+$/, '');
  /** Format ringkas: Rp 29,2jt */
  U.rp = (n) => {
    const s = n < 0 ? '−' : '';
    const a = Math.abs(n);
    if (a >= 1e12) return `${s}Rp ${trim(a / 1e12, 2)}T`;
    if (a >= 1e9) return `${s}Rp ${trim(a / 1e9, 2)}M`;
    if (a >= 1e6) return `${s}Rp ${trim(a / 1e6, a >= 1e8 ? 0 : 1)}jt`;
    if (a >= 1e3) return `${s}Rp ${trim(a / 1e3, a >= 1e5 ? 0 : 1)}rb`;
    return `${s}Rp ${Math.round(a)}`;
  };
  U.rpFull = (n) => (n < 0 ? '−' : '') + 'Rp ' + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  U.num = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  U.pct = (v) => Math.round(v) + '%';
  U.dec = (v, n = 1) => v.toFixed(n).replace('.', ',');
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.clock = (h) => {
    const hh = Math.floor(h) % 24;
    const mm = Math.floor((h % 1) * 6) * 10;
    return String(hh).padStart(2, '0') + '.' + String(mm).padStart(2, '0');
  };
  U.dur = (hours) => (hours >= 24 ? `${Math.floor(hours / 24)}h ${Math.ceil(hours % 24)}j` : `${Math.ceil(hours)} jam`);

  // Event bus sederhana
  const subs = {};
  CS.bus = {
    on(ev, fn) { (subs[ev] = subs[ev] || []).push(fn); },
    emit(ev, data) { (subs[ev] || []).forEach((fn) => fn(data)); },
  };

  // Hasil aksi
  CS.ok = (msg, extra) => Object.assign({ ok: true, msg }, extra);
  CS.fail = (msg) => ({ ok: false, msg });
})();
