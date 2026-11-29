/* Kantor, fasilitas industri, dan kapasitas */
(function () {
  const { D, U, State: St } = CS;
  const O = (CS.Office = {});
  const cur = () => D.OFFICE[CS.S.office.type];
  O.def = cur;
  O.district = (lot = CS.S.office.lot) => D.DISTRICTS[CS.City.LOT[lot].d];
  O.rentFor = (type, lot, floors = 1) => Math.round(D.OFFICE[type].rent * D.DISTRICTS[CS.City.LOT[lot].d].rent * (1 + (floors - 1) * 0.9));
  O.priceFor = (type, lot, floors = 1) => D.OFFICE[type].buy && Math.round(D.OFFICE[type].buy * D.DISTRICTS[CS.City.LOT[lot].d].rent * (1 + (floors - 1) * 0.35));
  O.perFloor = (type = CS.S.office.type, layout = CS.S.office.layout) => Math.floor(D.OFFICE[type].cap * D.LAYOUTS[layout].cap);
  O.capacity = () => Math.max(1, O.perFloor() * CS.S.office.floors);
  /** kursi terpakai: CEO + karyawan di kantor, hybrid setengah */
  O.used = (list = CS.S.staff) => 1 + list.reduce((a, p) => a + (p.workMode === 'remote' ? 0 : p.workMode === 'hybrid' ? 0.5 : 1), 0);
  O.fits = (mode) => O.used() + (mode === 'remote' ? 0 : mode === 'hybrid' ? 0.5 : 1) <= O.capacity();
  O.has = (k) => !!CS.S.office.facilities[k];

  O.comfortParts = () => {
    const o = CS.S.office, d = cur();
    const over = Math.max(0, O.used() - O.capacity());
    return [
      ['Gedung', d.comfort], ['Furnitur', D.FURNITURE[o.furniture].comfort], ['Tata ruang', D.LAYOUTS[o.layout].comfort],
      ['Fasilitas', Object.keys(o.facilities).length * 2], ['Dekorasi', Object.keys(CS.S.decor).filter((k) => CS.S.decor[k]).length * 1],
      ['Kondisi gedung', -Math.round((100 - o.cond) * 0.3)], ['Terlalu padat', -Math.round(over * 6)],
    ].filter((x) => x[1] !== 0);
  };
  O.comfort = () => U.clamp(U.sum(O.comfortParts(), (x) => x[1]));

  O.monthly = () => {
    const o = CS.S.office, d = cur();
    const dist = O.district();
    const rent = o.owned ? 0 : O.rentFor(o.type, o.lot, o.floors);
    const utilities = (d.elec + d.net) * o.floors * (0.9 + dist.rent * 0.1);
    let ops = d.ops * o.floors;
    Object.keys(o.facilities).forEach((k) => { ops += D.FACILITIES[k].upkeep * Math.max(1, Math.ceil(o.floors / 4)); });
    const site = CS.S.site ? D.SITES[CS.S.site.type] : null;
    const siteRent = site && !CS.S.site.owned ? site.rent * D.SITE_LEVEL[CS.S.site.level].mult : 0;
    const siteOps = site ? site.rent * 0.12 * D.SITE_LEVEL[CS.S.site.level].mult : 0;
    return { rent: rent + siteRent, utilities, ops: ops + siteOps };
  };

  const pay = (amount, label) => {
    if (CS.S.cash < amount) return CS.fail(`Kas tidak cukup. ${label} butuh ${U.rp(amount)}.`);
    CS.Fin.invest(amount);
    return null;
  };

  O.floorCost = () => { const o = CS.S.office; return o.owned ? Math.round(O.priceFor(o.type, o.lot) * 0.35) : O.rentFor(o.type, o.lot) * 3; };
  O.addFloor = () => {
    const o = CS.S.office, d = cur();
    if (o.floors >= d.floors) return CS.fail(`${d.name} maksimal ${d.floors} lantai. Pindah ke gedung lebih besar.`);
    const cost = O.floorCost() + o.floors * 0 + D.FURNITURE[o.furniture].cost * O.perFloor();
    const e = pay(cost, 'Tambah lantai'); if (e) return e;
    o.floors++; o.equip += cost - (o.owned ? O.floorCost() : 0); if (o.owned) o.book += O.floorCost();
    CS.bus.emit('mapchange');
    return CS.ok(`Lantai ${o.floors} siap. Kapasitas ${O.capacity()} kursi.`);
  };
  O.furnitureCost = (lv) => (D.FURNITURE[lv].cost - D.FURNITURE[CS.S.office.furniture].cost) * cur().cap * CS.S.office.floors;
  O.setFurniture = (lv) => {
    const o = CS.S.office;
    if (!D.FURNITURE[lv] || lv <= o.furniture) return CS.fail('Furnitur ini sudah dipakai.');
    const cost = O.furnitureCost(lv);
    const e = pay(cost, 'Furnitur baru'); if (e) return e;
    o.furniture = lv; o.equip += cost; CS.bus.emit('mapchange');
    return CS.ok(`Semua meja diganti: ${D.FURNITURE[lv].name}.`);
  };
  O.layoutCost = () => cur().cap * CS.S.office.floors * 250000;
  O.setLayout = (k) => {
    const o = CS.S.office;
    if (!D.LAYOUTS[k] || o.layout === k) return CS.fail('Tata ruang sudah dipakai.');
    const room = Math.floor(cur().cap * D.LAYOUTS[k].cap) * o.floors;
    if (O.used() > room) return CS.fail(`Tata ruang ini hanya ${room} kursi, sedangkan terpakai ${Math.ceil(O.used())}.`);
    const e = pay(O.layoutCost(), 'Ubah tata ruang'); if (e) return e;
    o.layout = k; CS.People.refreshDesks(); CS.bus.emit('mapchange');
    return CS.ok(`Tata ruang diubah ke ${D.LAYOUTS[k].name}.`);
  };
  O.facilityCost = (k) => Math.round(D.FACILITIES[k].cost * (1 + (CS.D.OFFICES.indexOf(cur())) * 0.25));
  O.build = (k) => {
    if (!D.FACILITIES[k] || O.has(k)) return CS.fail('Fasilitas sudah ada.');
    if (CS.S.office.type === 'cowork') return CS.fail('Coworking tidak boleh direnovasi. Pindah ke kantor sendiri dulu.');
    const cost = O.facilityCost(k);
    const e = pay(cost, D.FACILITIES[k].name); if (e) return e;
    CS.S.office.facilities[k] = true; CS.S.office.equip += cost; CS.bus.emit('mapchange');
    return CS.ok(`${D.FACILITIES[k].name} selesai dibangun.`);
  };
  O.repairCost = () => Math.round((100 - CS.S.office.cond) * cur().rent * CS.S.office.floors * 0.012);
  O.repair = () => {
    const cost = O.repairCost();
    if (CS.S.office.cond > 95) return CS.fail('Kondisi gedung masih sangat baik.');
    if (CS.S.cash < cost) return CS.fail(`Kas tidak cukup, perbaikan ${U.rp(cost)}.`);
    CS.Fin.expense('perawatan', cost, true);
    CS.S.office.cond = 100;
    return CS.ok('Gedung selesai diperbaiki.');
  };

  /** Nilai jual aset kantor yang sekarang dimiliki */
  O.resale = () => { const o = CS.S.office; return Math.round((o.owned ? o.book * 0.95 : 0) + o.equip * 0.4); };
  O.moveQuote = (type, lot, buy) => {
    const d = D.OFFICE[type];
    const upfront = buy ? O.priceFor(type, lot) : O.rentFor(type, lot) * 2;
    const fit = D.FURNITURE[CS.S.office.furniture].cost * d.cap;
    const moving = type === 'cowork' ? 1e6 : Math.round(d.rent * 0.5);
    return { upfront, fit, moving, proceeds: O.resale(), total: upfront + fit + moving };
  };
  O.move = (type, lot, buy) => {
    const d = D.OFFICE[type], l = CS.City.LOT[lot];
    if (!d || !l) return CS.fail('Pilihan tidak valid.');
    if (CS.S.level < Math.max(d.level, D.DISTRICTS[l.d].level)) return CS.fail(`Butuh level perusahaan ${Math.max(d.level, D.DISTRICTS[l.d].level)}.`);
    if (l.kind !== 'office' || (CS.S.site && CS.S.site.lot === lot)) return CS.fail('Kavling ini tidak bisa dipakai untuk kantor.');
    if (buy && !d.buy) return CS.fail('Tempat ini hanya bisa disewa.');
    const o = CS.S.office;
    if (o.type === type && o.lot === lot) return CS.fail('Anda sudah berkantor di sini.');
    const perFloor = Math.floor(d.cap * D.LAYOUTS[o.layout].cap);
    const floors = Math.min(d.floors, Math.max(1, Math.ceil(O.used() / perFloor)));
    if (perFloor * floors < O.used()) return CS.fail(`Kapasitas maksimal ${perFloor * d.floors} kursi, tim Anda butuh ${Math.ceil(O.used())}.`);
    const q = O.moveQuote(type, lot, buy);
    const extra = (floors - 1) * (buy ? Math.round(O.priceFor(type, lot) * 0.35) : O.rentFor(type, lot)) + (floors - 1) * D.FURNITURE[o.furniture].cost * d.cap;
    const total = q.total + extra;
    if (CS.S.cash + q.proceeds < total) return CS.fail(`Kas tidak cukup. Butuh ${U.rp(total - q.proceeds)} (setelah menjual aset lama).`);
    CS.Fin.sellOffice();
    CS.Fin.expense('operasional', q.moving, true);
    const equip = D.FURNITURE[o.furniture].cost * d.cap * floors;
    const book = buy ? O.priceFor(type, lot, floors) : 0;
    const deposit = total - q.moving - equip - book;
    if (buy) CS.Fin.invest(book + equip); else { CS.Fin.expense('sewa', deposit, true); CS.Fin.invest(equip); }
    CS.S.office = { type, lot, owned: !!buy, floors, furniture: o.furniture, layout: o.layout, facilities: {}, cond: 100, book, equip };
    CS.S.view.floor = 0;
    CS.People.refreshDesks(); CS.bus.emit('mapchange'); CS.bus.emit('moved');
    CS.People.emoteAll('tertawa', 'celebrate', 1.5);
    return CS.ok(`Pindah ke ${d.name} di ${D.DISTRICTS[l.d].name}.`);
  };
  O.buyCurrent = () => {
    const o = CS.S.office, price = O.priceFor(o.type, o.lot, o.floors);
    if (o.owned) return CS.fail('Gedung sudah milik Anda.');
    if (!price) return CS.fail('Tempat ini hanya bisa disewa.');
    const e = pay(price, 'Beli gedung'); if (e) return e;
    o.owned = true; o.book = price; CS.bus.emit('mapchange');
    return CS.ok('Gedung ini sekarang milik perusahaan. Sewa bulanan hilang.');
  };
  O.sellAndRent = () => {
    const o = CS.S.office;
    if (!o.owned) return CS.fail('Gedung ini disewa.');
    const value = Math.round(o.book * 0.92);
    CS.Fin.divest(value, o.book);
    o.owned = false; o.book = 0; CS.bus.emit('mapchange');
    return CS.ok(`Gedung dijual ${U.rp(value)} lalu disewa kembali.`);
  };

  /* ---------- fasilitas industri ---------- */
  O.siteType = () => St.industry().fac;
  O.siteQuote = (buy, level = 1) => { const s = D.SITES[O.siteType()]; const m = D.SITE_LEVEL[level].mult; return buy ? s.buy * m : s.rent * m * 2; };
  O.getSite = (buy) => {
    if (CS.S.site) return CS.fail('Fasilitas industri sudah ada.');
    const cost = O.siteQuote(buy);
    if (CS.S.cash < cost) return CS.fail(`Kas tidak cukup, butuh ${U.rp(cost)}.`);
    const lot = CS.City.LOTS.find((l) => l.kind === 'site');
    if (buy) CS.Fin.invest(cost); else CS.Fin.expense('sewa', cost, true);
    CS.S.site = { type: O.siteType(), lot: lot.id, level: 1, owned: !!buy, book: buy ? cost : 0 };
    CS.bus.emit('mapchange');
    return CS.ok(`${D.SITES[CS.S.site.type].name} siap beroperasi.`);
  };
  O.upgradeCost = () => { const s = CS.S.site; if (!s || s.level >= 3) return 0; const d = D.SITES[s.type]; const diff = D.SITE_LEVEL[s.level + 1].mult - D.SITE_LEVEL[s.level].mult; return Math.round(s.owned ? d.buy * diff : d.rent * diff * 3); };
  O.upgradeSite = () => {
    const s = CS.S.site;
    if (!s || s.level >= 3) return CS.fail('Sudah level tertinggi.');
    const cost = O.upgradeCost();
    if (CS.S.cash < cost) return CS.fail(`Kas tidak cukup, butuh ${U.rp(cost)}.`);
    CS.Fin.invest(cost); s.book += cost; s.level++; CS.bus.emit('mapchange');
    return CS.ok(`${D.SITES[s.type].name} naik ke level ${s.level}.`);
  };
  O.closeSite = () => {
    const s = CS.S.site;
    if (!s) return CS.fail('Tidak ada fasilitas industri.');
    const value = Math.round(s.book * (s.owned ? 0.85 : 0.2));
    CS.Fin.divest(value, s.book);
    CS.S.site = null; CS.bus.emit('mapchange');
    return CS.ok(value ? `Fasilitas dilepas, kas masuk ${U.rp(value)}.` : 'Sewa fasilitas dihentikan.');
  };

  O.daily = () => {
    const o = CS.S.office;
    const cleaners = CS.People.support('clean');
    const decay = Math.max(0.02, 0.22 - cleaners * Math.max(0.03, 2 / O.capacity()));
    o.cond = U.clamp(o.cond - decay);
    if (!o.owned && o.type === 'cowork') o.cond = Math.max(o.cond, 85);
  };
})();
