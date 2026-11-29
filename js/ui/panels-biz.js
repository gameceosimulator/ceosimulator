/* Panel dasbor, keuangan, perusahaan, dan notifikasi */
(function () {
  const { D, U, UI, State: St, Fin: F, Market: M, People: P, Office: O } = CS;
  const e = U.esc;
  const money = (v) => `<span class="${v < 0 ? 'neg' : ''}">${U.rp(v)}</span>`;
  const notif = (n) => `<button type="button" class="card item" ${UI.a('goto', n.target || '')}><div class="ico">${n.icon}</div><div class="body"><p>${e(n.text)}</p><small class="muted">${St.dateLabel(n.day)}</small></div></button>`;
  const decision = (d) => UI.card(`<h4>❗ ${e(d.title)}</h4><p>${d.body}</p><p class="note">Batas ${Math.max(0, d.until - St.day())} hari. Lewat batas dianggap pilihan terakhir.</p>` + UI.row(...d.options.map(([k, label], i) => UI.btn(label, 'decide', d.id + '|' + k, i ? '' : 'primary'))), 'alert');
  UI.act('decide', (id, k) => CS.Events.resolve(id, k));

  function advice() {
    const S = CS.S, est = M.estimate(), out = [], site = D.SITES[St.industry().fac];
    if (S.cash < 0) out.push(['🚨', 'Kas minus. Ambil pinjaman atau pangkas biaya.', 'keuangan:pinjaman']);
    if (site.required && !S.site) out.push(['🏗️', `Siapkan ${site.name}. Tanpa itu produksi hanya setengah.`, 'kantor:industri']);
    if (!S.staff.length) out.push(['👥', 'Rekrut karyawan pertama agar pekerjaan bertambah cepat selesai.', 'tim:rekrut']);
    else if (est.demand > est.capacity * 1.15) out.push(['⚙️', 'Pekerjaan masuk melebihi kemampuan tim. Tambah staf inti atau naikkan harga.', 'tim:rekrut']);
    else if (est.capacity > est.demand * 1.3 && S.backlog < est.capacity) out.push(['📣', 'Tim menganggur. Tambah Sales, anggaran pemasaran, atau turunkan harga.', 'keuangan:operasi']);
    if (O.used() >= O.capacity() - 0.4) out.push(['🏢', 'Kantor penuh. Tambah lantai atau pindah.', 'kantor:pindah']);
    if (St.people().some((p) => p.stress > 70 || p.stamina < 35)) out.push(['🥱', 'Ada yang kelelahan. Beri istirahat, kurangi jam kerja, atau bangun ruang istirahat.', 'tim']);
    const mgr = S.staff.filter((p) => P.typeOf(p) === 'mgr').length;
    if (S.staff.length >= 8 && mgr < Math.floor(S.staff.length / 10)) out.push(['🧭', 'Tim membesar. Rekrut Team Leader agar produktivitas terjaga.', 'tim:rekrut']);
    return out.slice(0, 3);
  }

  UI.panels.dasbor = {
    title: 'Dasbor CEO',
    onOpen() {},
    render() {
      const S = CS.S, k = CS.HUD.kpi(), est = M.estimate(), all = St.people(), c = P.context();
      let h = S.decisions.map(decision).join('');
      h += UI.stats([UI.stat(U.rp(k.value), 'Nilai perusahaan', 'wide', 'open', 'keuangan||neraca'), UI.stat(U.rp(k.revenue), 'Pendapatan 30 hari', '', 'open', 'keuangan||laporan'), UI.stat(money(k.profit), 'Laba bersih 30 hari', '', 'open', 'keuangan||laporan'),
        UI.stat(k.staff, 'Karyawan + CEO', '', 'open', 'tim'), UI.stat(k.share.toFixed(1).replace('.', ',') + '%', 'Pangsa pasar', '', 'open', 'perusahaan||pesaing'), UI.stat('LV ' + S.level, 'Level perusahaan', '', 'open', 'perusahaan'), UI.stat('💎 ' + U.num(S.gems), 'CEO Gems', '', 'open', 'toko')]);
      const hints = advice();
      if (hints.length) h += UI.sec('Saran') + hints.map(([i, t, to]) => `<button type="button" class="card item" ${UI.a('goto', to)}><div class="ico">${i}</div><div class="body"><p>${t}</p></div><span>›</span></button>`).join('');
      h += UI.sec('Performa bisnis') + UI.card(UI.chart(S.fin.days.slice(-14).map((d) => { const p = F.pl(d.p); return { label: d.d, a: p.revenue, b: p.revenue - p.net }; }), 'Pendapatan', 'Biaya')
        + UI.kv([['Pekerjaan masuk / hari', U.dec(est.demand, 1)], ['Kemampuan tim / hari', U.dec(est.capacity, 1)], ['Antrean pekerjaan', U.dec(S.backlog, 1)], ['Nilai per pekerjaan', U.rp(est.unit)]])
        + UI.meter('Reputasi', S.rep) + UI.meter('Kenyamanan kantor', c.comfort) + UI.meter('Mood tim', U.avg(all, (p) => p.mood)) + UI.meter('Stamina tim', U.avg(all, (p) => p.stamina)) + UI.meter('Stres tim', U.avg(all, (p) => p.stress), true));
      h += UI.sec('Notifikasi', UI.btn('Semua', 'open', 'notif', 'small')) + (S.notifs.slice(0, 4).map(notif).join('') || UI.note('Belum ada kabar.'));
      return h;
    },
  };

  UI.panels.notif = {
    title: 'Notifikasi',
    onOpen() { setTimeout(() => { if (CS.S) CS.S.notifs.forEach((n) => { n.read = true; }); }, 600); },
    render() { const S = CS.S; return S.decisions.map(decision).join('') + (S.notifs.map(notif).join('') || UI.empty('🔔', 'Belum ada kabar.')); },
  };

  UI.panels.keuangan = {
    title: 'Keuangan',
    render() {
      const S = CS.S, tab = UI.tab('keuangan', 'laporan');
      let h = UI.tabbar('keuangan', [['laporan', 'Laba rugi'], ['neraca', 'Neraca & valuasi'], ['pinjaman', 'Pinjaman'], ['operasi', 'Operasi']], tab);
      if (tab === 'laporan') {
        h += UI.chips('f_len', [[1, 'Harian'], [7, 'Mingguan'], [30, 'Bulanan'], [360, 'Tahunan']], 30);
        const len = +UI.val('f_len', 30), a = F.period(len), b = F.period(len, 1);
        if (!a.days) return h + UI.empty('📒', 'Laporan muncul setelah hari pertama berakhir.');
        const row = (label, x, y, cls = '') => `<tr class="${cls}"><th>${label}</th><td>${money(x)}</td><td class="muted">${b.days ? money(y) : '–'}</td></tr>`;
        const g = (o, k) => o[k] || 0;
        const names = { gaji: 'Gaji', bonus: 'Bonus', sewa: 'Sewa', utilitas: 'Listrik & internet', operasional: 'Operasional kantor', marketing: 'Marketing', rekrutmen: 'Rekrutmen', training: 'Training', perawatan: 'Perawatan', kejadian: 'Kejadian tak terduga' };
        h += UI.note(`Hari ${a.from}–${a.to}${a.days < len ? ` (baru ${a.days} dari ${len} hari)` : ''}. Gaji dan sewa dicatat harian, dibayar saat tutup bulan.`);
        h += `<table class="report"><thead><tr><th></th><td>Periode ini</td><td>Sebelumnya</td></tr></thead><tbody>${row('Revenue (pendapatan)', a.pl.revenue, b.pl.revenue, 'strong')}${row('Biaya produksi', -g(a.p, 'produksi'), -g(b.p, 'produksi'))}${row('Biaya server', -g(a.p, 'server'), -g(b.p, 'server'))}${row('Gross profit (laba kotor)', a.pl.gross, b.pl.gross, 'strong')}
          ${F.OPEX.filter((k) => a.p[k] || b.p[k]).map((k) => row(names[k], -g(a.p, k), -g(b.p, k))).join('')}${row('EBITDA', a.pl.ebitda, b.pl.ebitda, 'strong')}${row('Penyusutan', -a.pl.depr, -b.pl.depr)}${row('Bunga', -a.pl.interest, -b.pl.interest)}${row('Untung/rugi jual aset', a.pl.asset, b.pl.asset)}${row('Pajak', -a.pl.tax, -b.pl.tax)}${row('Net profit (laba bersih)', a.pl.net, b.pl.net, 'total')}</tbody></table>`;
        const flow = (p) => g(p.f, 'op') + g(p.f, 'inv') + g(p.f, 'fin');
        h += UI.sec('Arus kas') + `<table class="report"><tbody>${row('Operasi', g(a.f, 'op'), g(b.f, 'op'))}${row('Investasi', g(a.f, 'inv'), g(b.f, 'inv'))}${row('Pendanaan (pinjaman)', g(a.f, 'fin'), g(b.f, 'fin'))}${row('Perubahan kas', flow(a), flow(b), 'total')}</tbody></table>`;
        const bars = [];
        for (let i = 7; i >= 0; i--) { const q = F.period(len, i); if (q.days) bars.push({ label: q.to, a: q.pl.revenue, b: q.pl.revenue - q.pl.net }); }
        h += UI.sec('Tren') + UI.card(UI.chart(bars, 'Pendapatan', 'Biaya'));
      } else if (tab === 'neraca') {
        const b = F.balance(), burn = F.burn(), p = F.period(30).pl;
        h += UI.stats([UI.stat(U.rp(F.valuation()), 'Valuasi', 'wide'), UI.stat(F.roi().toFixed(0) + '%', 'ROI atas modal awal'), UI.stat(burn.burn ? U.rp(burn.burn) : 'Tidak ada', 'Burn rate / bulan'), UI.stat(burn.runway === Infinity ? 'Aman' : U.dec(burn.runway, 1) + ' bln', 'Runway kas'), UI.stat(p.revenue ? U.pct(p.net / p.revenue * 100) : '–', 'Margin bersih 30 hr')]);
        h += UI.card('<h4>Aset</h4>' + UI.kv(Object.entries(b.assets).map(([k, v]) => [k, U.rp(v), v < 0 ? 'neg' : '']).concat([['Total aset', U.rp(b.totalAssets), 'strong']])));
        h += UI.card('<h4>Liabilitas</h4>' + UI.kv(Object.entries(b.liab).map(([k, v]) => [k, U.rp(v)]).concat([['Total liabilitas', U.rp(b.totalLiab), 'strong']])));
        h += UI.card(UI.kv([['Ekuitas (aset − liabilitas)', U.rp(b.equity), b.equity < 0 ? 'neg' : 'pos'], ['Modal awal', U.rp(S.capitalIn)], ['Laba bersih kumulatif', U.rp(S.fin.cum || 0)]]));
        h += UI.note('Valuasi = ekuitas + laba setahun × pengali industri (disesuaikan reputasi) + 30% pendapatan setahun.');
      } else if (tab === 'pinjaman') {
        h += S.fin.loans.map((l) => UI.item({ ico: '🏦', title: l.name, sub: `Bunga ${U.pct(l.rate * 100)}/tahun · sisa ${l.left} bulan`, body: UI.kv([['Sisa pokok', U.rp(l.balance)], ['Cicilan', U.rp(l.installment) + '/bln']]) + UI.row(UI.btn('Lunasi (penalti 1%)', 'payoff', l.uid), UI.btn('Restrukturisasi', 'restructure', l.uid, '', l.restructured)) })).join('') || UI.note('Tidak ada pinjaman berjalan.');
        h += UI.sec('Ajukan pinjaman') + D.LOANS.map((d) => { const lim = Math.floor(F.loanLimit(d) / 5e6) * 5e6, used = S.fin.loans.some((l) => l.type === d.id), key = 'loan_' + d.id; const amt = U.clamp(+UI.val(key, lim / 2), 10e6, Math.max(10e6, lim));
          return UI.item({ title: d.name, sub: `Bunga ${U.pct(d.rate * 100)}/tahun · ${d.months} bulan`, body: used ? UI.note('Masih berjalan.') : lim < 10e6 ? UI.note('Batas utang penuh.', 'bad') : UI.range(key, 10e6, lim, 5e6, Math.max(10e6, Math.round(lim / 10e6) * 5e6), 'Jumlah') + UI.note(`Cicilan sekitar ${U.rp(F.installment(amt, d.rate, d.months))}/bulan`) + UI.btn('Ajukan', 'borrow', d.id, 'primary wide') }); }).join('');
        h += UI.sec('Jika kas habis') + UI.note('Anda bisa meminjam, menjual gedung atau fasilitas (menu Kantor), atau memberhentikan staf. Setelah 30 hari minus terjadi restrukturisasi paksa; 60 hari berarti bangkrut. Investor dan saham hadir di tahap 4.');
      } else {
        const est = M.estimate(), p = est.parts;
        h += UI.sec('Strategi harga') + UI.chips('price', Object.entries(D.PRICING).map(([k, v]) => [k, `${v.name} ${U.pct(v.price * 100)}`]), S.ops.price) + UI.note(S.ops.price === 'premium' ? 'Premium butuh kualitas tim tinggi, kalau tidak reputasi turun.' : S.ops.price === 'hemat' ? 'Harga hemat menarik lebih banyak pekerjaan.' : 'Seimbang antara harga dan permintaan.');
        h += UI.sec('Jam kerja per hari') + UI.chips('hours', [[7, '7 jam'], [8, '8 jam'], [9, '9 jam'], [10, '10 jam']], S.ops.hours) + UI.note('Lembur menaikkan output, tetapi menguras stamina dan memicu burnout.');
        const max = Math.max(100e6, Math.round(F.period(30).pl.revenue * 0.3 / 1e6) * 1e6);
        h += UI.sec('Anggaran pemasaran') + UI.range('mk', 0, max, 1e6, S.ops.marketing, 'Per bulan') + UI.btn('Terapkan anggaran', 'marketing', null, 'primary wide');
        h += UI.sec('Dari mana pekerjaan datang') + UI.card(UI.kv([['Dasar industri', U.dec(p.dasar, 1)], ['Dari tim Sales', '+' + U.dec(p.sales, 1)], ['Dari pemasaran', '+' + U.dec(p.marketing, 1)], ['Faktor reputasi', '×' + U.dec(p.rep, 2)], ['Faktor harga', '×' + U.dec(p.price, 2)], ['Faktor wilayah', '×' + U.dec(p.wilayah, 2)], p.boost !== 1 && ['Kejadian pasar', '×' + U.dec(p.boost, 2)], ['Indeks harga pasar', '×' + U.dec(S.market.idx, 2)], ['Batas pasar level ini', p.batas.toFixed(0)], ['Hasil per hari', U.dec(est.demand, 1), 'strong']]));
      }
      return h;
    },
  };
  UI.onSet = (k) => {
    const S = CS.S; if (!S) return;
    if (k === 'price' && D.PRICING[UI.form.price]) { S.ops.price = UI.form.price; delete UI.form.price; UI.render(false); CS.Save.auto(); }
    if (k === 'hours') { S.ops.hours = U.clamp(+UI.form.hours, 7, 10); delete UI.form.hours; UI.render(false); CS.Save.auto(); }
  };
  UI.act('marketing', () => { CS.S.ops.marketing = Math.max(0, +UI.val('mk', CS.S.ops.marketing)); delete UI.form.mk; return CS.ok(`Anggaran pemasaran ${U.rp(CS.S.ops.marketing)}/bulan.`); });
  UI.act('borrow', (id) => { const d = D.LOANS.find((x) => x.id === id), lim = Math.floor(F.loanLimit(d) / 5e6) * 5e6; const r = F.borrow(id, U.clamp(+UI.val('loan_' + id, Math.max(10e6, Math.round(lim / 10e6) * 5e6)), 10e6, lim)); delete UI.form['loan_' + id]; return r; });
  UI.act('payoff', (id) => F.payoff(id));
  UI.act('restructure', (id) => F.restructure(id));

  UI.panels.perusahaan = {
    title: 'Perusahaan',
    render() {
      const S = CS.S, co = S.company, ind = St.industry(), tab = UI.tab('perusahaan', 'profil');
      let h = UI.tabbar('perusahaan', [['profil', 'Profil'], ['pesaing', 'Pesaing'], ['pencapaian', 'Pencapaian']], tab);
      if (tab === 'profil') {
        const b = F.balance(), p = F.period(30).pl, next = CS.Progress.nextLevel();
        h += `<div class="profile" style="--co:${co.color}">${UI.logo(co, 72)}<div><h2>${e(co.name)}</h2><p>“${e(co.slogan)}”</p><small>${ind.ico} ${ind.name} · berdiri ${co.founded}</small></div></div>`;
        h += UI.card((next ? UI.meter(`Menuju level ${S.level + 1}`, (S.totalRev - (D.LEVEL_REV[S.level] || 0)) / (next - (D.LEVEL_REV[S.level] || 0)) * 100, false, `${U.rp(S.totalRev)} / ${U.rp(next)}`) : UI.note('Level tertinggi tercapai.')) + UI.meter('Reputasi', S.rep));
        h += UI.card(UI.kv([['Nilai perusahaan', U.rp(F.valuation())], ['Modal (kas)', U.rp(S.cash)], ['Pendapatan 30 hari', U.rp(p.revenue)], ['Laba bersih 30 hari', U.rp(p.net), p.net < 0 ? 'neg' : 'pos'], ['Jumlah karyawan', S.staff.length], ['Cabang & fasilitas', 1 + (S.site ? 1 : 0)], ['Pekerjaan pelanggan selesai', U.num(S.stats.jobs)], ['Total aset', U.rp(b.totalAssets)], ['Total utang', U.rp(b.totalLiab)], ['Hari berjalan', St.day()]]));
        h += UI.card(`<h4>Layanan</h4><p class="note">${ind.services}</p>`);
        h += UI.btn('✏️ Ubah identitas perusahaan', 'open', 'identitas', 'primary wide') + UI.btn('🧑‍💼 Karakter CEO', 'open', 'ceo', 'wide') + UI.btn('💎 Toko kosmetik', 'open', 'toko', 'wide') + UI.btn('⚙️ Simpan, muat & pengaturan', 'open', 'sistem', 'wide');
      } else if (tab === 'pesaing') {
        const mine = F.period(30).pl.revenue;
        const list = S.competitors.map((c) => ({ name: c.name, rev: c.rev, rep: c.rep })).concat([{ name: co.name, rev: mine, rep: S.rep, me: true }]).sort((a, b) => b.rev - a.rev);
        const total = U.sum(list, (x) => x.rev) || 1;
        h += list.map((c, i) => UI.item({ ico: `#${i + 1}`, title: e(c.name) + (c.me ? ' (Anda)' : ''), sub: `Pendapatan ${U.rp(c.rev)}/bln · reputasi ${Math.round(c.rep)}`, right: `<b>${U.pct(c.rev / total * 100)}</b>`, body: UI.bar(c.rev / total * 100, c.me ? 'good' : 'warn'), cls: c.me ? 'mine' : '' })).join('') + UI.note('Perilaku pesaing (cabang, produk, rebutan kontrak, akuisisi) diperdalam pada tahap 2 dan 4.');
      } else h += CS.Progress.ACH.map((a) => UI.item({ ico: S.ach[a.id] ? '🎖️' : '🔒', title: a.name, sub: a.desc, right: S.ach[a.id] ? UI.badge('Tercapai', 'good') : UI.badge('💎 ' + a.gems), cls: S.ach[a.id] ? '' : 'dim' })).join('');
      return h;
    },
  };
})();
