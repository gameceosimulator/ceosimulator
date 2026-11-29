/* Pasar, kejadian & keputusan, level, pencapaian, koleksi, dan jalannya waktu */
(function () {
  const { D, U, State: St } = CS;
  const M = (CS.Market = {});
  const G = (CS.Progress = {});

  M.cap = () => 6.5 * Math.pow(2.4, CS.S.level - 1) * (0.6 + CS.S.rep / 100);
  /** Rincian permintaan & kapasitas harian (dipakai simulasi dan dasbor) */
  M.estimate = () => {
    const S = CS.S, ind = St.industry(), P = CS.People, c = P.context();
    let producers = St.people().filter((p) => P.typeOf(p) === 'prod' && P.present(p));
    const outputs = producers.map((p) => P.output(p, c)).sort((a, b) => b - a);
    const site = S.site ? D.SITES[S.site.type] : null;
    const need = D.SITES[ind.fac];
    const slots = S.site ? D.SITE_LEVEL[S.site.level].cap : 0;
    const capacity = U.sum(outputs.map((v, i) => v * (need.required ? (i < slots ? 1 : 0.5) : site && i < slots ? 1 + site.bonus : 1)));
    const sales = P.support('sales') * 2.8;
    const mktEff = P.support('mkt');
    const marketing = Math.sqrt(S.ops.marketing / 30 / 100000) * 1.1 * (1 + Math.min(1, mktEff * 0.25)) + mktEff * 0.4;
    const rep = U.clamp(1 + (S.rep - 50) / 100 * 1.2 * ind.repPull, 0.3, 2);
    const price = D.PRICING[S.ops.price];
    const boost = S.market.boosts.reduce((a, b) => a * b.mult, 1);
    const raw = (ind.demand + sales + marketing) * rep * price.demand * CS.Office.district().demand * boost;
    const demand = M.cap() * (1 - Math.exp(-raw / M.cap()));
    return { c, producers, capacity, demand, parts: { dasar: ind.demand, sales, marketing, rep, price: price.demand, wilayah: CS.Office.district().demand, boost, batas: M.cap() }, slots, unit: ind.price * price.price * S.market.idx };
  };

  M.daily = () => {
    const S = CS.S, ind = St.industry();
    S.market.idx = U.clamp(S.market.idx + (1 - S.market.idx) * 0.03 + (Math.random() - 0.5) * ind.vol * 4, 0.75, 1.3);
    S.market.boosts = S.market.boosts.filter((b) => b.until > S.t);
    const e = M.estimate();
    S.backlog += e.demand;
    const done = Math.min(S.backlog, e.capacity);
    S.backlog -= done;
    const max = Math.max(3, e.capacity * 6, e.demand * 4);
    const lost = Math.max(0, S.backlog - max);
    S.backlog -= lost; S.stats.jobs += done; S.stats.lost += lost;
    const revenue = done * e.unit;
    if (revenue > 0) { CS.Fin.revenue(revenue); CS.Fin.expense('produksi', revenue * ind.cogs, true); }
    const srv = e.producers.length * ind.server / 30 * (CS.Office.has('server') ? 0.8 : 1) * (S.site && S.site.type === 'datacenter' ? 0.65 : 1);
    if (srv) CS.Fin.expense('server', srv, true);
    if (e.producers.length) {
      const q = U.clamp(U.avg(e.producers, (p) => p.skill + (p.persona === 'teliti' ? 8 : 0)) + (U.avg(e.producers, (p) => p.mood) - 60) * 0.3 + 6);
      let d = (q - S.rep) * 0.006 - Math.min(0.5, lost * 0.04);
      const need = D.PRICING[S.ops.price].need;
      if (S.ops.price === 'premium' && q < need) d -= 0.35;
      if (S.ops.price === 'hemat') d += 0.02;
      S.rep = U.clamp(S.rep + d);
    }
    S.competitors.forEach((k) => { k.rev = Math.max(1e6, k.rev * (1 + k.growth + (Math.random() - 0.5) * 0.03)); });
    S.last = { demand: e.demand, capacity: e.capacity, done, lost, revenue, day: St.day() };
  };
  M.share = () => {
    const mine = CS.Fin.period(30).pl.revenue;
    const others = U.sum(CS.S.competitors, (c) => c.rev);
    return (mine / (mine + others || 1)) * 100;
  };

  /* ---------- kejadian ---------- */
  const E = (CS.Events = {});
  const incidents = { agency: 'Konten klien memicu protes publik', tambang: 'Kecelakaan kerja di lokasi tambang', fintech: 'Serangan fraud menyasar akun pelanggan', logistik: 'Kecelakaan armada pengiriman', isp: 'Kabel fiber utama putus', social: 'Konten bermasalah lolos moderasi' };
  const decide = (type, title, body, options, data) => { CS.S.decisions.push({ id: U.uid('d'), type, title, body, options, data, until: St.day() + 5 }); CS.bus.emit('decision'); };
  E.daily = () => {
    const S = CS.S, ind = St.industry(), P = CS.People, day = St.day();
    S.decisions.filter((d) => d.until <= day).forEach((d) => E.resolve(d.id, d.options[d.options.length - 1][0]));
    if (day < 8 || S.decisions.length || !U.chance(0.035 + ind.risk * 0.012)) return;
    const month = CS.Fin.period(30).pl.revenue;
    const type = U.pick(['viral', 'rush', 'poach', 'outage', 'incident', 'incident', 'flu', 'theft', 'audit', 'praise']);
    if (type === 'viral' && S.rep > 40) { S.market.boosts.push({ mult: 1.5, until: S.t + 6, name: 'Viral' }); P.emoteAll('terkejut', 'celebrate', 0.7); G.notify('🔥', `${S.company.name} jadi perbincangan. Permintaan +50% selama 6 hari.`, 'dasbor'); }
    else if (type === 'rush' && S.last.capacity > 0.5) { const fee = Math.round(Math.max(8e6, S.last.capacity * ind.price * 1.5) / 1e6) * 1e6; decide('rush', 'Pesanan kilat dari klien besar', `Klien menawarkan <b>${U.rp(fee)}</b> di muka bila tim Anda sanggup lembur. Stres seluruh tim naik tajam.`, [['yes', 'Terima'], ['no', 'Tolak']], { fee }); }
    else if (type === 'poach') { const list = S.staff.filter((p) => p.loyalty < 78); if (list.length) { const p = U.pick(list); P.emote(p, 'bingung', 'phone', 2); decide('poach', 'Karyawan Anda dibajak', `Pesaing menawari <b>${p.name}</b> (${St.title(p)}) gaji lebih tinggi.`, [['raise', 'Naikkan gaji 15%'], ['let', 'Biarkan pergi']], { pid: p.id }); } }
    else if (type === 'outage') { const cost = Math.round(Math.max(3e6, month * 0.05) / 5e5) * 5e5; decide('outage', 'Peralatan penting rusak', `Perbaikan darurat <b>${U.rp(cost)}</b>. Tanpa itu pekerjaan tertunda dan reputasi turun.`, [['fix', 'Perbaiki sekarang'], ['wait', 'Tunda']], { cost }); }
    else if (type === 'incident') { const guard = P.support('risk'); if (U.chance(Math.max(0.15, 1 - guard * 0.35))) { const cost = Math.round((month * 0.06 + 3e6 * ind.risk) * (guard > 0 ? 0.5 : 1)); CS.Fin.expense('kejadian', cost, true); S.rep = U.clamp(S.rep - (guard > 0 ? 2 : 5)); P.emoteAll('terkejut', 'think', 0.6); G.notify('⚠️', `${incidents[ind.id]}. Biaya ${U.rp(cost)}${guard ? ' (diperkecil tim risiko)' : '. Tim Risiko & Kepatuhan dapat mencegahnya'}.`, 'tim'); } else G.notify('🛡️', `Tim risiko mencegah insiden: ${incidents[ind.id].toLowerCase()}.`, 'tim'); }
    else if (type === 'flu') { const list = U.sample(S.staff, Math.ceil(S.staff.length * 0.3)); if (list.length) { list.forEach((p) => { p.stamina = U.clamp(p.stamina - 22); }); G.notify('🤧', `Flu menyebar: stamina ${list.length} karyawan turun.`, 'tim'); } }
    else if (type === 'theft' && S.office.type !== 'cowork' && P.support('sec') < 0.5) { const cost = Math.round(2e6 + month * 0.01); CS.Fin.expense('kejadian', cost, true); G.notify('🕵️', `Peralatan kantor hilang (${U.rp(cost)}). Pertimbangkan Security.`, 'rekrut'); }
    else if (type === 'audit' && month > 2e8 && P.support('fin') < 0.5) { const cost = Math.round(month * 0.02); CS.Fin.expense('kejadian', cost, true); G.notify('🧾', `Pemeriksaan administrasi: denda ${U.rp(cost)} karena pembukuan tanpa staf keuangan.`, 'rekrut'); }
    else if (type === 'praise' && S.rep > 55) { S.rep = U.clamp(S.rep + 3); S.gems += 2; G.notify('🏅', 'Media bisnis memuji perusahaan Anda. Reputasi +3, 2 CEO Gem.', 'perusahaan'); }
  };
  E.resolve = (id, key) => {
    const S = CS.S, d = S.decisions.find((x) => x.id === id);
    if (!d) return CS.fail('Sudah lewat.');
    if (d.type === 'outage' && key === 'fix' && S.cash < d.data.cost) return CS.fail('Kas tidak cukup untuk perbaikan.');
    S.decisions = S.decisions.filter((x) => x !== d);
    if (d.type === 'rush') {
      if (key !== 'yes') return CS.ok('Pesanan ditolak.');
      CS.Fin.income(d.data.fee); St.people().forEach((p) => { p.stress = U.clamp(p.stress + 20); p.stamina = U.clamp(p.stamina - 15); CS.People.emote(p, 'stres', 'type', 2); });
      return CS.ok(`Pesanan diterima, ${U.rp(d.data.fee)} masuk.`);
    }
    if (d.type === 'poach') {
      const p = St.person(d.data.pid); if (!p) return CS.ok('Karyawan sudah tidak ada.');
      if (key === 'raise') { p.salary = Math.round(p.salary * 1.15 / 1e5) * 1e5; p.loyalty = U.clamp(p.loyalty + 12); p.mood = U.clamp(p.mood + 8); CS.People.emote(p, 'senang', 'celebrate', 1); return CS.ok(`${p.name} bertahan.`); }
      CS.People.remove(p.id); S.stats.resigned++; return CS.ok(`${p.name} pindah ke pesaing.`);
    }
    if (d.type === 'outage') {
      if (key === 'fix') { CS.Fin.expense('perawatan', d.data.cost, true); return CS.ok('Peralatan sudah pulih.'); }
      S.rep = U.clamp(S.rep - 6); S.backlog += (S.last.capacity || 1) * 2; S.market.boosts.push({ mult: 0.75, until: S.t + 5, name: 'Gangguan' }); return CS.ok('Ditunda. Reputasi dan permintaan turun.');
    }
    return CS.ok('Selesai.');
  };

  /* ---------- notifikasi, level, pencapaian ---------- */
  G.notify = (icon, text, target) => {
    const n = { id: U.uid('n'), icon, text, target, day: St.day(), read: false };
    CS.S.notifs.unshift(n); CS.S.notifs.length = Math.min(60, CS.S.notifs.length);
    CS.bus.emit('notify', n);
  };
  const A = (id, name, desc, gems, test) => ({ id, name, desc, gems, test });
  G.ACH = [
    A('hire1', 'Karyawan pertama', 'Rekrut 1 karyawan', 5, (S) => S.stats.hired >= 1), A('team5', 'Tim kecil', 'Punya 5 karyawan', 10, (S) => S.staff.length >= 5),
    A('profit', 'Bulan untung', 'Tutup bulan dengan laba', 15, (S) => S.stats.profitMonths >= 1), A('fac', 'Kantor nyaman', 'Bangun 2 fasilitas', 10, (S) => Object.keys(S.office.facilities).length >= 2),
    A('lvl3', 'Perusahaan bertumbuh', 'Capai level 3', 20, (S) => S.level >= 3), A('rare', 'Pemburu talenta', 'Rekrut talenta langka', 15, (S) => (S.stats.rare || 0) >= 1),
    A('own', 'Pemilik gedung', 'Beli gedung kantor', 30, (S) => S.office.owned), A('team15', 'Satu divisi penuh', 'Punya 15 karyawan', 20, (S) => S.staff.length >= 15),
    A('profit6', 'Konsisten', '6 bulan berlaba', 25, (S) => S.stats.profitMonths >= 6), A('rep80', 'Nama besar', 'Reputasi 80', 25, (S) => S.rep >= 80),
    A('val1m', 'Valuasi Rp1 miliar', 'Capai valuasi Rp1 miliar', 25, () => CS.Fin.valuation() >= 1e9), A('loan', 'Bebas cicilan', 'Lunasi satu pinjaman', 10, (S) => S.stats.loansPaid >= 1),
    A('lvl5', 'Pemain utama', 'Capai level 5', 40, (S) => S.level >= 5), A('team50', 'Lima puluh orang', 'Punya 50 karyawan', 50, (S) => S.staff.length >= 50),
    A('val100m', 'Valuasi Rp100 miliar', 'Capai valuasi Rp100 miliar', 80, () => CS.Fin.valuation() >= 1e11), A('tower', 'Menara sendiri', 'Berkantor di Business Tower', 80, (S) => S.office.type === 'tower'),
  ];
  G.nextLevel = () => (CS.S.level < D.LEVEL_REV.length - 1 ? D.LEVEL_REV[CS.S.level + 1] : null);
  G.check = () => {
    const S = CS.S;
    let next = G.nextLevel();
    while (next && S.totalRev >= next) {
      S.level++; S.gems += 10;
      const unlocks = D.OFFICES.filter((o) => o.level === S.level).map((o) => o.name).concat(Object.values(D.DISTRICTS).filter((d) => d.level === S.level).map((d) => d.name));
      G.notify('🏆', `Perusahaan naik ke level ${S.level}. +10 CEO Gem.`, 'perusahaan');
      CS.People.emoteAll('tertawa', 'celebrate', 1.2);
      CS.bus.emit('levelup', { level: S.level, unlocks });
      next = G.nextLevel();
    }
    G.ACH.forEach((a) => { if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = St.day(); S.gems += a.gems; G.notify('🎖️', `Pencapaian "${a.name}": +${a.gems} CEO Gem.`, 'perusahaan:pencapaian'); CS.People.emote(S.ceo, 'tertawa', 'celebrate', 1); } });
  };

  /* ---------- koleksi premium (kosmetik saja) ---------- */
  G.itemInfo = (key) => D.OUTFITS[key] && D.OUTFITS[key].gem ? { name: D.OUTFITS[key].name, gem: D.OUTFITS[key].gem, kind: 'outfit' } : D.ACCESSORIES[key] && D.ACCESSORIES[key].gem ? { name: D.ACCESSORIES[key].name, gem: D.ACCESSORIES[key].gem, kind: 'acc' } : D.DECOR[key] ? { name: D.DECOR[key].name, gem: D.DECOR[key].gem, kind: 'decor' } : null;
  G.buyItem = (key) => {
    const S = CS.S, it = G.itemInfo(key);
    if (!it) return CS.fail('Item tidak ada.');
    if (S.items[key]) return CS.fail('Sudah dimiliki.');
    if (S.gems < it.gem) return CS.fail(`CEO Gem kurang ${it.gem - S.gems}. Gem didapat dari pencapaian dan naik level.`);
    S.gems -= it.gem; S.items[key] = true;
    if (it.kind === 'decor') S.decor[key] = true; else S.ceo.look[it.kind] = key;
    CS.People.emote(S.ceo, 'tertawa', 'celebrate', 1); CS.bus.emit('mapchange');
    return CS.ok(`${it.name} dibeli dan dipakai.`);
  };

  /* ---------- waktu ---------- */
  const Sim = (CS.Sim = {});
  Sim.endDay = () => {
    const day = St.day();
    M.daily(); CS.People.daily(); CS.Office.daily(); E.daily(); CS.Fin.daily();
    if (day % D.DAYS_PER_MONTH === 0) CS.Fin.monthClose();
    CS.Fin.closeDay(day);
    CS.Fin.crisisDaily();
    G.check();
  };
  /** Majukan waktu `days` (pecahan hari) */
  Sim.advance = (days) => {
    const S = CS.S;
    while (days > 0 && !S.bankrupt) {
      const toEnd = Math.floor(S.t) + 1 - S.t;
      if (days < toEnd - 1e-9) { S.t += days; return; }
      Sim.endDay(); S.t = Math.floor(S.t) + 1; days -= toEnd;
    }
  };
})();
