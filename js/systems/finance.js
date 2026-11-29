/* Keuangan: pencatatan akrual & arus kas, laporan, pajak, pinjaman, valuasi, krisis */
(function () {
  const { D, U, State: St } = CS;
  const F = (CS.Fin = {});
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  const move = (kind, v) => { CS.S.cash += v; add(CS.S.fin.flow, kind, v); };
  const book = (k, v) => add(CS.S.fin.today, k, v);

  /** Pendapatan jasa: separuh dibayar sekarang, separuh menjadi piutang */
  F.collectDays = () => Math.round(14 - Math.min(7, CS.People.support('fin') * 2));
  F.revenue = (amount) => {
    book('jasa', amount); CS.S.totalRev += amount;
    move('op', amount * 0.5);
    CS.S.fin.recv.push({ due: St.day() + F.collectDays(), amt: amount * 0.5 });
  };
  F.income = (amount) => { book('lain', amount); move('op', amount); };
  /** cashNow=false: dicatat sekarang, dibayar saat tutup bulan */
  F.expense = (cat, amount, cashNow) => {
    if (!amount) return;
    book(cat, amount);
    if (cashNow) move('op', -amount); else add(CS.S.fin.pay, cat, amount);
  };
  F.invest = (amount) => move('inv', -amount);
  F.divest = (value, bookValue) => { move('inv', value); book('aset', value - bookValue); };
  F.sellOffice = () => {
    const o = CS.S.office;
    F.divest(CS.Office.resale(), (o.owned ? o.book : 0) + o.equip);
    o.book = 0; o.equip = 0; o.owned = false;
  };

  const taxSaving = () => Math.min(0.15, CS.People.support('fin') * 0.05);
  F.daily = () => {
    const S = CS.S, m = CS.Office.monthly(), n = D.DAYS_PER_MONTH;
    const payroll = U.sum(S.staff, (p) => p.salary);
    F.expense('gaji', payroll / n, false);
    F.expense('sewa', m.rent / n, false);
    F.expense('utilitas', m.utilities / n, false);
    F.expense('operasional', m.ops / n, false);
    if (S.ops.marketing > 0 && S.cash > 0) F.expense('marketing', S.ops.marketing / n, true);
    /* penyusutan: gedung 20 tahun, peralatan 4 tahun */
    const o = S.office;
    let dep = o.equip / (48 * n) + (o.owned ? o.book / (240 * n) : 0);
    o.equip -= o.equip / (48 * n); if (o.owned) o.book -= o.book / (240 * n);
    if (S.site && S.site.book) { const d = S.site.book / (96 * n); S.site.book -= d; dep += d; }
    if (dep) book('penyusutan', dep);
    /* tagih piutang jatuh tempo */
    const day = St.day();
    S.fin.recv = S.fin.recv.filter((r) => { if (r.due <= day) { move('op', r.amt); return false; } return true; });
  };

  F.monthClose = () => {
    const S = CS.S;
    Object.values(S.fin.pay).forEach((v) => move('op', -v));
    S.fin.pay = {};
    const days = S.fin.days.slice(-(D.DAYS_PER_MONTH - 1));
    const agg = F.sum(days.map((d) => d.p).concat([S.fin.today]));
    const pl = F.pl(agg);
    const yearly = pl.revenue * 12;
    const small = yearly < 4.8e9;
    const tax = (small ? pl.revenue * 0.005 : Math.max(0, pl.pretax) * 0.22) * (1 - taxSaving());
    if (tax > 0) F.expense('pajak', Math.round(tax), true);
    S.fin.loans.forEach((l) => {
      const interest = l.balance * (l.rate / 12) * (1 - taxSaving() * 0.5);
      const principal = l.left <= 1 ? l.balance : Math.min(l.balance, Math.max(0, l.installment - l.balance * (l.rate / 12)));
      F.expense('bunga', Math.round(interest), true);
      move('fin', -principal);
      l.balance -= principal; l.left--;
    });
    const paid = S.fin.loans.filter((l) => l.balance < 1000);
    if (paid.length) { S.stats.loansPaid += paid.length; paid.forEach((l) => CS.Progress.notify('🎉', `${l.name} lunas.`, 'keuangan')); }
    S.fin.loans = S.fin.loans.filter((l) => l.balance >= 1000);
    const final = F.pl(F.sum(days.map((d) => d.p).concat([S.fin.today])));
    if (final.net > 0) S.stats.profitMonths++;
    CS.Progress.notify(final.net >= 0 ? '📈' : '📉', `Tutup bulan ${St.month()}: ${final.net >= 0 ? 'laba' : 'rugi'} bersih ${U.rp(Math.abs(final.net))}. Gaji dan tagihan dibayar.`, 'keuangan');
  };

  F.closeDay = (day) => {
    const S = CS.S;
    const round = (o) => { Object.keys(o).forEach((k) => { o[k] = Math.round(o[k]); }); return o; };
    S.fin.days.push({ d: day, p: round(S.fin.today), f: round(S.fin.flow), cash: Math.round(S.cash) });
    if (S.fin.days.length > 400) S.fin.days.shift();
    S.fin.cum = (S.fin.cum || 0) + F.pl(S.fin.days[S.fin.days.length - 1].p).net;
    S.fin.today = {}; S.fin.flow = {};
  };

  F.sum = (list) => list.reduce((a, o) => { Object.keys(o).forEach((k) => add(a, k, o[k])); return a; }, {});
  F.OPEX = ['gaji', 'bonus', 'sewa', 'utilitas', 'operasional', 'marketing', 'rekrutmen', 'training', 'perawatan', 'kejadian'];
  F.pl = (a) => {
    const g = (k) => a[k] || 0;
    const revenue = g('jasa') + g('lain');
    const cogs = g('produksi') + g('server');
    const gross = revenue - cogs;
    const opex = U.sum(F.OPEX, g);
    const ebitda = gross - opex;
    const pretax = ebitda - g('penyusutan') - g('bunga') + g('aset');
    return { revenue, cogs, gross, opex, ebitda, depr: g('penyusutan'), interest: g('bunga'), asset: g('aset'), pretax, tax: g('pajak'), net: pretax - g('pajak') };
  };
  /** Ringkasan `len` hari yang berakhir `back` periode lalu */
  F.period = (len, back = 0) => {
    const all = CS.S.fin.days;
    const end = all.length - back * len;
    const part = all.slice(Math.max(0, end - len), Math.max(0, end));
    return { days: part.length, from: part.length ? part[0].d : 0, to: part.length ? part[part.length - 1].d : 0, pl: F.pl(F.sum(part.map((d) => d.p))), p: F.sum(part.map((d) => d.p)), f: F.sum(part.map((d) => d.f)), cash: part.length ? part[part.length - 1].cash : CS.S.cash };
  };

  F.debt = () => U.sum(CS.S.fin.loans, (l) => l.balance);
  F.balance = () => {
    const S = CS.S;
    const assets = { Kas: S.cash, Piutang: U.sum(S.fin.recv, (r) => r.amt), 'Gedung milik': S.office.owned ? S.office.book : 0, 'Peralatan kantor': S.office.equip, 'Fasilitas industri': S.site ? S.site.book : 0 };
    const liab = { 'Gaji & tagihan terutang': U.sum(Object.values(S.fin.pay)), 'Pinjaman bank': F.debt() };
    const ta = U.sum(Object.values(assets)), tl = U.sum(Object.values(liab));
    return { assets, liab, totalAssets: ta, totalLiab: tl, equity: ta - tl };
  };
  F.annual = () => {
    const n = Math.min(90, CS.S.fin.days.length);
    if (!n) return { revenue: 0, profit: 0 };
    const p = F.pl(F.sum(CS.S.fin.days.slice(-n).map((d) => d.p)));
    const k = 360 / Math.max(30, n);
    return { revenue: p.revenue * k, profit: p.net * k };
  };
  F.valuation = () => {
    const a = F.annual(), eq = F.balance().equity;
    return Math.max(0, eq + Math.max(0, a.profit) * St.industry().multiple * (0.5 + CS.S.rep / 100) + a.revenue * 0.3);
  };
  F.roi = () => (CS.S.fin.cum || 0) / CS.S.capitalIn * 100;
  F.burn = () => {
    const n = Math.min(90, CS.S.fin.days.length);
    if (n < 10) return { burn: 0, runway: Infinity, flow: 0 };
    const flow = U.sum(CS.S.fin.days.slice(-n), (d) => (d.f.op || 0)) / n * 30;
    return { flow, burn: Math.max(0, -flow), runway: flow < 0 ? Math.max(0, CS.S.cash) / -flow : Infinity };
  };

  F.loanLimit = (def) => Math.max(0, Math.min(def.max(F.valuation()), Math.max(250e6, F.valuation() * 0.6) - F.debt()));
  F.installment = (amount, rate, months) => { const r = rate / 12; return Math.round(amount * r / (1 - Math.pow(1 + r, -months))); };
  F.borrow = (id, amount) => {
    const def = D.LOANS.find((x) => x.id === id);
    amount = Math.round(amount);
    if (!def) return CS.fail('Jenis pinjaman tidak ada.');
    if (CS.S.fin.loans.some((l) => l.type === id)) return CS.fail(`Lunasi ${def.name} yang berjalan dulu.`);
    const limit = F.loanLimit(def);
    if (amount < 10e6 || amount > limit) return CS.fail(limit < 10e6 ? 'Bank menolak: batas utang Anda sudah penuh.' : `Isi antara Rp10 juta dan ${U.rp(limit)}.`);
    CS.S.fin.loans.push({ uid: U.uid('l'), type: id, name: def.name, balance: amount, rate: def.rate, months: def.months, left: def.months, installment: F.installment(amount, def.rate, def.months), restructured: false });
    move('fin', amount);
    return CS.ok(`${def.name} ${U.rp(amount)} cair.`);
  };
  F.payoff = (uid) => {
    const l = CS.S.fin.loans.find((x) => x.uid === uid);
    if (!l) return CS.fail('Pinjaman tidak ditemukan.');
    const fee = Math.round(l.balance * 0.01);
    if (CS.S.cash < l.balance + fee) return CS.fail(`Butuh ${U.rp(l.balance + fee)} termasuk penalti 1%.`);
    move('fin', -l.balance); F.expense('bunga', fee, true);
    CS.S.fin.loans = CS.S.fin.loans.filter((x) => x !== l); CS.S.stats.loansPaid++;
    return CS.ok(`${l.name} dilunasi.`);
  };
  F.restructure = (uid, silent) => {
    const l = CS.S.fin.loans.find((x) => x.uid === uid);
    if (!l || l.restructured) return CS.fail('Pinjaman ini sudah pernah direstrukturisasi.');
    l.left = Math.max(2, l.left * 2); l.rate += 0.02; l.installment = F.installment(l.balance, l.rate, l.left); l.restructured = true;
    if (!silent) CS.S.rep = U.clamp(CS.S.rep - 3);
    return CS.ok(`Cicilan turun menjadi ${U.rp(l.installment)}/bulan. Bunga naik 2% dan reputasi turun sedikit.`);
  };

  /** Restrukturisasi paksa setelah 30 hari kas minus */
  F.forced = () => {
    const S = CS.S;
    const income = F.period(30).pl.revenue;
    const list = S.staff.slice().sort((a, b) => b.salary - a.salary);
    let cut = 0;
    while (list.length > 1 && (U.sum(list, (p) => p.salary) > income * 0.45 || cut < S.staff.length * 0.3)) { const p = list.shift(); CS.People.remove(p.id); cut++; }
    if (S.office.owned) CS.Office.sellAndRent();
    if (S.office.type !== 'cowork' && S.staff.length <= 3) CS.Office.move('cowork', 'P1', false);
    if (S.site) CS.Office.closeSite();
    S.fin.loans.forEach((l) => F.restructure(l.uid, true));
    S.ops.marketing = 0; S.rep = U.clamp(S.rep - 20); S.fin.restructured = (S.fin.restructured || 0) + 1;
    CS.Progress.notify('🚨', `Restrukturisasi paksa: ${cut} karyawan dilepas, aset dijual, cicilan diperpanjang.`, 'keuangan');
    CS.bus.emit('crisis', { type: 'forced', cut });
  };
  F.crisisDaily = () => {
    const S = CS.S;
    if (S.cash >= 0) { S.fin.crisis = 0; return; }
    S.fin.crisis++;
    if (S.fin.crisis === 1) CS.bus.emit('crisis', { type: 'start' });
    if (S.fin.crisis === 30) F.forced();
    if (S.fin.crisis >= 60) { S.bankrupt = true; CS.bus.emit('crisis', { type: 'bankrupt' }); }
  };
})();
