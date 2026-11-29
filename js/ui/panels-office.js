/* Panel kantor: gedung, pindah, interior, fasilitas, dan fasilitas industri */
(function () {
  const { D, U, UI, State: St, Office: O, City } = CS;
  const e = U.esc;
  const lotName = (id) => `${D.DISTRICTS[City.LOT[id].d].name} (${id})`;
  const officeLots = () => City.LOTS.filter((l) => l.kind === 'office' && !(CS.S.site && CS.S.site.lot === l.id));

  const offer = (def, lot) => {
    const S = CS.S, need = Math.max(def.level, D.DISTRICTS[City.LOT[lot].d].level), here = S.office.type === def.id && S.office.lot === lot;
    const rent = O.rentFor(def.id, lot), price = O.priceFor(def.id, lot), q = O.moveQuote(def.id, lot, false);
    return UI.item({ ico: { cowork: '☕', ruko: '🏪', unit: '🏬', gedung: '🏢', hq: '🏛️', tower: '🌆' }[def.id], title: def.name, sub: `${def.cap} kursi/lantai · maks. ${def.floors} lantai · kenyamanan ${def.comfort}`, right: here ? UI.badge('Dipakai', 'good') : S.level < need ? UI.badge('🔒 Lv ' + need) : '',
      body: UI.kv([['Sewa per lantai', U.rp(rent) + '/bln'], price && ['Harga beli', U.rp(price)], ['Listrik + internet', U.rp(def.elec + def.net) + '/lantai'], ['Operasional', U.rp(def.ops) + '/lantai']])
        + (here || S.level < need ? '' : UI.row(UI.btn(`Sewa · mulai ${U.rp(q.total)}`, 'moveAsk', `${def.id}|${lot}|0`, 'primary'), price ? UI.btn('Beli', 'moveAsk', `${def.id}|${lot}|1`) : '')) });
  };
  UI.act('moveAsk', (type, lot, buy) => {
    const d = D.OFFICE[type], b = buy === '1', q = O.moveQuote(type, lot, b);
    UI.confirm(`${b ? 'Beli' : 'Sewa'} ${d.name}?`, `Lokasi: ${lotName(lot)}.<br>Biaya awal sekitar <b>${U.rp(q.total)}</b>, ditambah lantai ekstra bila tim tidak muat di satu lantai. Aset kantor lama terjual <b>${U.rp(q.proceeds)}</b>. Fasilitas lama harus dibangun ulang.`,
      () => { const r = O.move(type, lot, b); if (r.ok) { CS.S.view.scene = 'office'; UI.close(); } return r; });
  });

  UI.panels.lot = {
    title: (id) => 'Kavling ' + id,
    render(id) {
      const l = City.LOT[id]; if (!l) return null;
      const d = D.DISTRICTS[l.d];
      return UI.card(UI.kv([['Wilayah', d.name], ['Tarif sewa', U.pct(d.rent * 100)], ['Permintaan pasar', U.pct(d.demand * 100)], ['Kualitas pelamar', (d.talent >= 0 ? '+' : '') + d.talent], ['Level minimal', d.level]])) + UI.sec('Pilih jenis kantor di sini') + D.OFFICES.map((o) => offer(o, id)).join('');
    },
  };

  UI.panels.kantor = {
    title: 'Kantor & Gedung',
    render() {
      const S = CS.S, o = S.office, def = D.OFFICE[o.type], tab = UI.tab('kantor', 'gedung');
      let h = UI.tabbar('kantor', [['gedung', 'Gedung'], ['pindah', 'Pindah'], ['interior', 'Interior'], ['fasilitas', 'Fasilitas'], ['industri', D.SITES[O.siteType()].name]], tab);
      if (tab === 'gedung') {
        const m = O.monthly();
        h += UI.stats([UI.stat(`${Math.ceil(O.used())}/${O.capacity()}`, 'Kursi'), UI.stat(O.comfort(), 'Kenyamanan'), UI.stat(`${o.floors}/${def.floors}`, 'Lantai'), UI.stat(Math.round(o.cond) + '%', 'Kondisi')]);
        h += UI.card(UI.kv([['Gedung', def.name], ['Lokasi', lotName(o.lot)], ['Status', o.owned ? 'Milik sendiri' : 'Sewa'], ['Sewa (termasuk fasilitas industri)', U.rp(m.rent) + '/bln'], ['Listrik & internet', U.rp(m.utilities) + '/bln'], ['Operasional', U.rp(m.ops) + '/bln'], o.owned && ['Nilai buku gedung', U.rp(o.book)]]));
        h += UI.card('<h4>Kenyamanan</h4>' + UI.kv(O.comfortParts().map(([k, v]) => [k, (v > 0 ? '+' : '') + v, v < 0 ? 'neg' : 'pos'])));
        h += UI.btn(`➕ Tambah lantai · ${U.rp(O.floorCost() + D.FURNITURE[o.furniture].cost * O.perFloor())}`, 'floorAdd', null, 'primary wide', o.floors >= def.floors);
        if (o.floors >= def.floors) h += UI.note('Jumlah lantai sudah maksimal untuk gedung ini.');
        h += UI.btn(`🔧 Perbaiki gedung · ${U.rp(O.repairCost())}`, 'repair', null, 'wide', o.cond > 95);
        if (o.owned) h += UI.btn(`Jual lalu sewa kembali · +${U.rp(o.book * 0.92)}`, 'sellAsk', null, 'wide');
        else if (def.buy) h += UI.btn(`Beli gedung ini · ${U.rp(O.priceFor(o.type, o.lot, o.floors))}`, 'buyOffice', null, 'wide');
      } else if (tab === 'pindah') {
        const lots = officeLots();
        const def0 = lots.some((l) => l.id === o.lot) ? o.lot : lots[0].id;
        h += UI.select('o_lot', lots.map((l) => [l.id, lotName(l.id)]), def0, 'Lokasi') + UI.note('Anda juga bisa mengetuk gedung berlabel “Disewakan” di peta kota.');
        h += D.OFFICES.map((x) => offer(x, UI.val('o_lot', def0))).join('');
      } else if (tab === 'interior') {
        h += UI.sec('Furnitur') + D.FURNITURE.slice(1).map((f, i) => UI.item({ ico: ['🪑', '💺', '👑'][i], title: f.name, sub: `Kenyamanan +${f.comfort}`, right: o.furniture === i + 1 ? UI.badge('Dipakai', 'good') : o.furniture > i + 1 ? '' : UI.btn(U.rp(O.furnitureCost(i + 1)), 'furniture', i + 1, 'small primary') })).join('');
        h += UI.sec('Tata ruang') + Object.entries(D.LAYOUTS).map(([k, l]) => UI.item({ ico: '📐', title: l.name, sub: l.note, right: o.layout === k ? UI.badge('Dipakai', 'good') : UI.btn(U.rp(O.layoutCost()), 'layout', k, 'small primary') })).join('');
        h += UI.sec('Dekorasi premium') + UI.btn('💎 Buka toko kosmetik', 'open', 'toko', 'wide');
      } else if (tab === 'fasilitas') {
        if (o.type === 'cowork') h += UI.note('Coworking tidak boleh direnovasi. Pindah ke kantor sendiri untuk membangun fasilitas.', 'bad');
        h += Object.entries(D.FACILITIES).map(([k, f]) => UI.item({ ico: f.ico, title: f.name, sub: f.note, right: O.has(k) ? UI.badge('Ada', 'good') : UI.btn(U.rp(O.facilityCost(k)), 'build', k, 'small primary', o.type === 'cowork'), body: `<small class="muted">Perawatan ${U.rp(f.upkeep)}/bln</small>` })).join('');
      } else {
        const type = O.siteType(), s = D.SITES[type], site = S.site, ind = St.industry();
        const est = CS.Market.estimate();
        h += UI.card(`<h4>${s.ico} ${s.name}</h4><p class="note">${s.required ? `Wajib untuk ${ind.name}. Tanpa ini, produksi karyawan hanya 50%.` : `Opsional: output karyawan di dalam kapasitas +${Math.round(s.bonus * 100)}%.`}</p>`
          + (site ? UI.kv([['Level', site.level + '/3'], ['Kapasitas pekerja', D.SITE_LEVEL[site.level].cap], ['Terisi', Math.min(est.producers.length, D.SITE_LEVEL[site.level].cap)], ['Status', site.owned ? 'Milik sendiri' : 'Sewa'], !site.owned && ['Sewa', U.rp(s.rent * D.SITE_LEVEL[site.level].mult) + '/bln']]) : ''));
        if (!site) h += UI.btn(`Sewa · ${U.rp(O.siteQuote(false))}`, 'getSite', '0', 'primary wide') + UI.btn(`Bangun & miliki · ${U.rp(O.siteQuote(true))}`, 'getSite', '1', 'wide');
        else h += UI.btn(site.level >= 3 ? 'Level tertinggi' : `Naikkan ke level ${site.level + 1} · ${U.rp(O.upgradeCost())}`, 'upSite', null, 'primary wide', site.level >= 3) + UI.btn(site.owned ? 'Jual fasilitas' : 'Hentikan sewa', 'closeSiteAsk', null, 'danger wide');
      }
      return h;
    },
  };
  UI.act('floorAdd', () => O.addFloor());
  UI.act('repair', () => O.repair());
  UI.act('buyOffice', () => O.buyCurrent());
  UI.act('sellAsk', () => UI.confirm('Jual gedung?', 'Gedung dijual lalu disewa kembali. Anda mendapat kas, tetapi membayar sewa tiap bulan.', () => O.sellAndRent(), 'Jual'));
  UI.act('furniture', (lv) => O.setFurniture(+lv));
  UI.act('layout', (k) => O.setLayout(k));
  UI.act('build', (k) => O.build(k));
  UI.act('getSite', (b) => O.getSite(b === '1'));
  UI.act('upSite', () => O.upgradeSite());
  UI.act('closeSiteAsk', () => UI.confirm('Lepas fasilitas industri?', 'Produksi akan turun bila fasilitas ini wajib.', () => O.closeSite(), 'Lepas', 'danger'));
})();
