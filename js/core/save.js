/* Simpan otomatis, slot manual, ekspor & impor (localStorage; dipakai ulang dari Juragan Kos) */
(function () {
  const { U } = CS;
  const Save = (CS.Save = {});
  const AUTO = 'ceosim.auto';
  const slotKey = (n) => `ceosim.slot${n}`;
  Save.available = true;
  Save.lastSaved = 0;
  const memory = {};

  function write(key, val) {
    try { localStorage.setItem(key, val); return true; } catch (e) { Save.available = false; memory[key] = val; return false; }
  }
  function read(key) {
    try { return localStorage.getItem(key) || memory[key] || null; } catch (e) { Save.available = false; return memory[key] || null; }
  }
  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch (e) { /* diabaikan */ }
  }

  const pack = () => JSON.stringify({ game: 'ceo-simulator', v: 1, savedAt: Date.now(), state: CS.S });

  // Buang karakter berbahaya dari semua teks pada save impor
  function sanitize(v, depth = 0) {
    if (depth > 12) return null;
    if (typeof v === 'string') return v.replace(/[<>"`]/g, '').slice(0, 600);
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (Array.isArray(v)) return v.slice(0, 2000).map((x) => sanitize(x, depth + 1));
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach((k) => { if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = sanitize(v[k], depth + 1); });
      return o;
    }
    return v;
  }

  function validate(s) {
    if (!s || typeof s !== 'object') return false;
    if (!['staff', 'candidates', 'vacancies', 'competitors', 'decisions', 'notifs'].every((k) => Array.isArray(s[k]))) return false;
    if (!['t', 'cash', 'level', 'rep', 'gems', 'backlog', 'capitalIn', 'totalRev'].every((k) => typeof s[k] === 'number')) return false;
    if (!s.company || !CS.D.IND[s.company.industry]) return false;
    if (!/^#[0-9a-f]{6}$/i.test(s.company.color)) return false;
    if (!s.office || !CS.D.OFFICE[s.office.type] || !CS.City.LOT[s.office.lot] || !CS.D.FURNITURE[s.office.furniture] || !CS.D.LAYOUTS[s.office.layout]) return false;
    if (s.site && (!CS.D.SITES[s.site.type] || !CS.City.LOT[s.site.lot] || !CS.D.SITE_LEVEL[s.site.level])) return false;
    if (!s.fin || !Array.isArray(s.fin.days) || !Array.isArray(s.fin.months) || !Array.isArray(s.fin.loans) || !Array.isArray(s.fin.recv)) return false;
    const person = (p) => p && p.look && CS.D.ROLES[p.role] && CS.D.DEPTS[p.dept] && p.tree && typeof p.skill === 'number' && CS.D.OUTFITS[p.look.outfit] && CS.D.LOOK.skin[p.look.skin] && CS.D.LOOK.hairColor[p.look.hairColor];
    return person(s.ceo) && s.staff.every(person) && s.candidates.every(person) && !!s.ops && !!CS.D.PRICING[s.ops.price] && !!s.stats && !!s.settings && !!s.view && !!s.last && !!s.market;
  }

  function parse(text) {
    const data = JSON.parse(text);
    if (!data || data.game !== 'ceo-simulator') throw new Error('bukan save CEO Simulator');
    const s = sanitize(data.state);
    if (!validate(s)) throw new Error('data save tidak lengkap');
    return { s, savedAt: data.savedAt };
  }

  Save.auto = function () {
    if (!CS.S) return false;
    const ok = write(AUTO, pack());
    if (ok) Save.lastSaved = Date.now();
    return ok;
  };
  Save.loadAuto = function () {
    const raw = read(AUTO);
    if (!raw) return false;
    try { CS.S = parse(raw).s; return true; } catch (e) {
      console.warn('Autosave rusak:', e.message);
      write(AUTO + '.rusak', raw);
      return false;
    }
  };
  Save.toSlot = (n) => (write(slotKey(n), pack()) ? CS.ok(`Tersimpan di slot ${n}.`) : CS.fail('Browser menolak penyimpanan. Gunakan Ekspor save.'));
  Save.slotInfo = (n) => {
    const raw = read(slotKey(n));
    if (!raw) return null;
    try {
      const { s, savedAt } = parse(raw);
      return { company: s.company.name, level: s.level, cash: s.cash, day: Math.floor(s.t) + 1, savedAt };
    } catch (e) { return null; }
  };
  Save.fromSlot = (n) => {
    const raw = read(slotKey(n));
    if (!raw) return CS.fail('Slot kosong.');
    return Save.import(raw, `Slot ${n} dimuat.`);
  };
  Save.deleteSlot = (n) => { remove(slotKey(n)); return CS.ok(`Slot ${n} dihapus.`); };
  Save.export = () => pack();
  Save.import = (text, msg) => {
    try {
      CS.S = parse(String(text).trim()).s;
      Save.auto();
      CS.bus.emit('loaded');
      return CS.ok(msg || 'Save berhasil diimpor.');
    } catch (e) {
      const why = e instanceof SyntaxError ? 'teks bukan save yang utuh' : e.message;
      return CS.fail('Gagal memuat: ' + why + '.');
    }
  };
  Save.reset = () => { remove(AUTO); };
  Save.fileName = () => `ceo-simulator-${CS.S.company.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-hari${CS.State.day()}.json`;
})();
