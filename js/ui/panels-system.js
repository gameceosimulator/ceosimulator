/* Editor karakter CEO, identitas perusahaan, toko kosmetik, pengaturan, dan layar awal */
(function () {
  const { D, U, UI, State: St, Save } = CS;
  const e = U.esc;
  const clean = (v, fallback, max = 32) => String(v == null ? '' : v).replace(/[<>"`]/g, '').trim().slice(0, max) || fallback;
  CS.clean = clean;

  /* ---------- editor tampilan ---------- */
  const Ed = (CS.Editor = { draft: null, tab: 'wajah', anim: 'idle', expr: 'senang' });
  const list = (arr) => arr.map((n, i) => [i, n]);
  const FIELDS = {
    wajah: [['face', 'Jenis wajah', list(D.LOOK.face)], ['skin', 'Warna kulit', D.LOOK.skin, 'color'], ['eyes', 'Bentuk mata', list(D.LOOK.eyes)], ['brows', 'Alis', list(D.LOOK.brows)], ['nose', 'Hidung', list(D.LOOK.nose)], ['mouth', 'Mulut', list(D.LOOK.mouth)], ['glasses', 'Kacamata', list(D.LOOK.glasses)], ['beard', 'Kumis & janggut', list(D.LOOK.beard)]],
    rambut: [['hair', 'Model rambut', list(D.LOOK.hair)], ['hairColor', 'Warna rambut', D.LOOK.hairColor, 'color'], ['hijab', 'Warna hijab', D.LOOK.hijabColor, 'color']],
    badan: [['body', 'Bentuk tubuh', list(D.LOOK.body)], ['height', 'Tinggi', list(D.LOOK.height)], ['shoes', 'Sepatu', list(D.LOOK.shoes)], ['shoeColor', 'Warna sepatu', D.LOOK.shoeColor, 'color']],
    pakaian: [['outfit', 'Outfit CEO', null, 'outfit']], aksesori: [['acc', 'Aksesori', null, 'acc']],
  };
  const owned = (key) => !CS.Progress.itemInfo(key) || (CS.S && !!CS.S.items[key]);
  Ed.start = (look) => { Ed.draft = Object.assign(St.defaultLook(), look); };
  Ed.render = (inGame) => {
    const L = Ed.draft;
    const tabs = [['wajah', 'Wajah'], ['rambut', 'Rambut'], ['badan', 'Badan'], ['pakaian', 'Pakaian'], ['aksesori', 'Aksesori']];
    let h = `<div class="editor">${UI.preview('editor:1', 'big')}<div class="grid2"><label class="field">Animasi<select data-edit="anim">${Object.entries(D.ANIMS).map(([k, v]) => `<option value="${k}"${k === Ed.anim ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label class="field">Ekspresi<select data-edit="expr">${Object.entries(D.EXPR).map(([k, v]) => `<option value="${k}"${k === Ed.expr ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div></div>`;
    h += `<div class="tabs">${tabs.map(([k, n]) => `<button type="button" class="tab ${k === Ed.tab ? 'on' : ''}" ${UI.a('edTab', k)}>${n}</button>`).join('')}</div>`;
    FIELDS[Ed.tab].forEach(([key, label, options, kind]) => {
      if (kind === 'outfit' || kind === 'acc') {
        const keys = kind === 'outfit' ? D.CEO_OUTFITS.concat(D.PREMIUM_OUTFITS) : Object.keys(D.ACCESSORIES);
        h += `<h4>${label}</h4><div class="chips wrap">${keys.map((k) => { const info = kind === 'outfit' ? D.OUTFITS[k] : D.ACCESSORIES[k]; const locked = !owned(k); return `<button type="button" class="chip ${L[key] === k ? 'on' : ''}" ${UI.a('edSet', key + '|' + k)}>${info.name}${locked ? ` · 💎${info.gem}` : ''}</button>`; }).join('')}</div>`;
        if (!owned(L[key])) { const it = CS.Progress.itemInfo(L[key]); h += UI.card(`<b>${it.name}</b> sedang dipratinjau.` + (inGame ? UI.btn(`Beli · 💎 ${it.gem} (punya ${CS.S.gems})`, 'edBuy', L[key], 'gold wide') : UI.note('Item premium bisa dibeli dengan CEO Gems setelah perusahaan berdiri.')), 'alert'); }
      } else if (kind === 'color') h += `<h4>${label}</h4><div class="swatches">${options.map((c, i) => `<button type="button" class="swatch ${L[key] === i ? 'on' : ''}" style="background:${c}" aria-label="${label} ${i + 1}" aria-pressed="${L[key] === i}" ${UI.a('edSet', key + '|' + i)}></button>`).join('')}</div>`;
      else h += `<h4>${label}</h4><div class="chips wrap">${options.map(([i, n]) => `<button type="button" class="chip ${L[key] === i ? 'on' : ''}" ${UI.a('edSet', key + '|' + i)}>${n}</button>`).join('')}</div>`;
    });
    return h;
  };
  const rerender = () => { if (CS.Start.open) CS.Start.render(); else UI.render(false); };
  UI.previews.editor = () => Ed.draft && { look: Ed.draft, anim: Ed.anim, expr: Ed.expr };
  UI.act('edTab', (k) => { Ed.tab = k; rerender(); });
  UI.act('edSet', (key, v) => { Ed.draft[key] = key === 'outfit' || key === 'acc' ? v : +v; rerender(); });
  UI.act('edBuy', (k) => { const r = CS.Progress.buyItem(k); return r; });
  document.addEventListener('change', (ev) => { const el = ev.target.closest && ev.target.closest('[data-edit]'); if (el) { Ed[el.dataset.edit] = el.value; el.blur(); } });

  UI.panels.ceo = {
    title: 'Karakter CEO',
    onOpen() { Ed.start(CS.S.ceo.look); Ed.tab = 'wajah'; UI.form.ceoName = CS.S.ceo.name; },
    render() { return UI.input('ceoName', 'Nama CEO', CS.S.ceo.name, 24) + Ed.render(true) + `<div class="sticky">${UI.btn('Simpan penampilan', 'edSave', null, 'primary wide')}</div>`; },
  };
  UI.act('edSave', () => {
    const L = Object.assign({}, Ed.draft);
    if (!owned(L.outfit) || !owned(L.acc)) return CS.fail('Beli dulu item premium yang sedang dipratinjau, atau pilih yang lain.');
    L.lash = L.beard ? 0 : CS.S.ceo.gender === 'P' ? 1 : 0;
    CS.S.ceo.look = L; CS.S.ceo.name = clean(UI.form.ceoName, CS.S.ceo.name, 24); CS.Chara.stats(); CS.Interior.reset();
    return CS.ok('Penampilan CEO disimpan.');
  });

  /* ---------- identitas ---------- */
  const identity = (co) => UI.input('c_name', 'Nama perusahaan', co.name, 28) + UI.input('c_slogan', 'Slogan', co.slogan, 40)
    + `<div class="logorow">${UI.logo({ shape: UI.val('c_shape', co.shape), icon: UI.val('c_icon', co.icon), color: UI.val('c_color', co.color) }, 72)}<div><h4>Bentuk logo</h4>${UI.chips('c_shape', D.LOGO_SHAPES.map((s) => [s, UI.logo({ shape: s, icon: '', color: '#51607d' }, 22)]), co.shape)}</div></div><h4>Simbol</h4>${UI.chips('c_icon', D.LOGO_ICONS.map((i) => [i, i]), co.icon)}<h4>Warna brand</h4><div class="swatches">${D.COLORS.map((c) => `<button type="button" class="swatch ${c === UI.val('c_color', co.color) ? 'on' : ''}" style="background:${c}" aria-label="Warna ${c}" ${UI.a('set', 'c_color|' + c)}></button>`).join('')}</div>`;
  const readIdentity = (co) => ({ name: clean(UI.val('c_name', co.name), co.name, 28), slogan: clean(UI.val('c_slogan', co.slogan), co.slogan, 40), shape: D.LOGO_SHAPES.includes(UI.val('c_shape', co.shape)) ? UI.val('c_shape', co.shape) : co.shape, icon: D.LOGO_ICONS.includes(UI.val('c_icon', co.icon)) ? UI.val('c_icon', co.icon) : co.icon, color: D.COLORS.includes(UI.val('c_color', co.color)) ? UI.val('c_color', co.color) : co.color });
  const clearIdentity = () => ['c_name', 'c_slogan', 'c_shape', 'c_icon', 'c_color'].forEach((k) => delete UI.form[k]);
  UI.panels.identitas = { title: 'Identitas Perusahaan', onOpen: clearIdentity, render() { return identity(CS.S.company) + UI.btn('Simpan identitas', 'idSave', null, 'primary wide'); } };
  UI.act('idSave', () => { Object.assign(CS.S.company, readIdentity(CS.S.company)); clearIdentity(); return CS.ok('Identitas perusahaan diperbarui.'); });

  /* ---------- toko kosmetik ---------- */
  UI.previews.item = (key) => {
    const base = CS.S.ceo.look;
    return { look: Object.assign({}, base, D.OUTFITS[key] ? { outfit: key } : { acc: key }), anim: 'idle', expr: 'percaya' };
  };
  UI.panels.toko = {
    title: 'Toko CEO Gems',
    render() {
      const S = CS.S, tab = UI.tab('toko', 'avatar');
      let h = `<div class="gems">💎 <b>${U.num(S.gems)}</b> CEO Gems</div>` + UI.tabbar('toko', [['avatar', 'CEO Avatar'], ['acc', 'Aksesori'], ['kantor', 'Office Skin'], ['topup', 'Top up']], tab);
      const buy = (k) => { const it = CS.Progress.itemInfo(k), has = S.items[k], using = S.ceo.look.outfit === k || S.ceo.look.acc === k || S.decor[k]; return has ? UI.btn(using ? (D.DECOR[k] ? 'Terpasang · lepas' : 'Dipakai') : 'Pakai', 'use', k, 'wide', using && !D.DECOR[k]) : UI.btn(`Beli · 💎 ${it.gem}`, 'buy', k, 'gold wide', S.gems < it.gem); };
      if (tab === 'avatar' || tab === 'acc') {
        const keys = tab === 'avatar' ? D.PREMIUM_OUTFITS : Object.keys(D.ACCESSORIES).filter((k) => D.ACCESSORIES[k].gem);
        h += `<div class="shop">${keys.map((k) => `<div class="card">${UI.preview('item:' + k)}<h4>${(D.OUTFITS[k] || D.ACCESSORIES[k]).name}</h4>${buy(k)}</div>`).join('')}</div>`;
      } else if (tab === 'kantor') h += Object.entries(D.DECOR).map(([k, d]) => UI.item({ ico: { gold: '✨', garden: '🪴', neonsign: '💡' }[k], title: d.name, sub: { gold: 'Garis emas pada dinding dan fasad gedung', garden: 'Deretan tanaman di sisi kantor', neonsign: 'Papan nama bercahaya di kantor dan kota' }[k], body: buy(k) })).join('');
      else h += UI.card('<h4>Top up belum tersambung ke game ini</h4><p>Pembelian CEO Gems lewat QRIS dan kode voucher dijadwalkan pada tahap 3. Saat ini gem didapat dari bermain: naik level, pencapaian, dan liputan media.</p>');
      return h + UI.note('Semua item hanya mengubah tampilan, tidak menambah keuntungan bisnis. Pratinjau memakai karakter CEO Anda.');
    },
  };
  UI.act('buy', (k) => CS.Progress.buyItem(k));
  UI.act('use', (k) => {
    const S = CS.S; if (!S.items[k]) return CS.fail('Belum dimiliki.');
    if (D.DECOR[k]) { S.decor[k] = !S.decor[k]; return CS.ok(S.decor[k] ? 'Dekorasi dipasang.' : 'Dekorasi dilepas.'); }
    S.ceo.look[D.OUTFITS[k] ? 'outfit' : 'acc'] = k; return CS.ok('Dipakai CEO.');
  });

  /* ---------- simpan & pengaturan ---------- */
  const saveFile = async (name, text) => {
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data: text }); return UI.toast('✅', 'File save tersimpan.'); }
      if (window.claude && window.claude.use) return UI.toast('⚠️', 'Unduhan tidak tersedia di sini. Gunakan Salin.');
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      return UI.toast('✅', 'Mengunduh ' + name);
    } catch (err) { return UI.toast('⚠️', err && err.code === 'declined' ? 'Unduhan dibatalkan.' : 'File tidak bisa diunduh. Gunakan Salin.'); }
  };
  UI.panels.sistem = {
    title: 'Simpan & Pengaturan',
    render() {
      const S = CS.S;
      let h = UI.card(`<h4>Simpan otomatis</h4><p class="note ${Save.available ? '' : 'bad'}">${Save.available ? 'Progres tersimpan otomatis di browser ini.' : 'Browser menolak penyimpanan. Ekspor save agar progres tidak hilang.'}</p>`);
      h += UI.sec('Slot manual') + [1, 2, 3].map((n) => { const i = Save.slotInfo(n); return UI.item({ ico: '💾', title: 'Slot ' + n, sub: i ? `${e(i.company)} · Lv ${i.level} · hari ${i.day} · ${U.rp(i.cash)}` : 'Kosong', body: UI.row(UI.btn('Simpan', 'slotSave', n, 'primary'), UI.btn('Muat', 'slotLoad', n, '', !i), UI.btn('Hapus', 'slotDel', n, 'danger', !i)) }); }).join('');
      h += UI.sec('Cadangan') + UI.row(UI.btn('Unduh file save', 'exportFile', null, 'primary'), UI.btn('Salin save', 'exportCopy'));
      h += UI.card(`<label class="field">Impor: pilih file<input type="file" id="importFile" accept=".json,application/json,.txt"></label><label class="field">atau tempel isi save<textarea data-field="imp" rows="3">${e(UI.val('imp', ''))}</textarea></label>${UI.btn('Impor', 'importAsk', null, 'wide')}`);
      h += UI.sec('Pengaturan') + [['labels', '🏷️', 'Label nama karakter'], ['effects', '🌆', 'Pencahayaan senja'], ['autoPause', '⏸️', 'Jeda saat panel terbuka']].map(([k, i, t]) => `<button type="button" class="card item toggle" role="switch" aria-checked="${!!S.settings[k]}" ${UI.a('toggle', k)}><div class="ico">${i}</div><div class="body"><h4>${t}</h4></div><span class="sw ${S.settings[k] ? 'on' : ''}"></span></button>`).join('');
      h += UI.sec('Cara bermain') + UI.card('<ol class="howto"><li>Buka lowongan di <b>Tim</b>, wawancarai pelamar, lalu terima.</li><li>Beberapa industri wajib punya fasilitas (menu <b>Kantor</b>).</li><li>Pantau kas. Gaji, sewa, dan pajak dibayar tiap akhir bulan (30 hari).</li><li>Jaga stamina dan stres tim. Burnout memangkas produktivitas.</li><li>Pindah kantor, bangun fasilitas, dan naikkan level perusahaan.</li></ol>');
      h += UI.sec('Versi') + UI.card('<p><b>Tahap 1 (prototipe)</b>: kota, kantor, karyawan, keuangan, simpan/muat.</p><p class="note">Menyusul: tahap 2 klien, produk, divisi, pesaing lanjutan; tahap 3 top up, membership, season pass; tahap 4 holding, investor, IPO, prestige. Data tersimpan hanya di perangkat ini; belum ada akun atau server.</p>');
      return h + UI.btn('Mulai perusahaan baru', 'newAsk', null, 'danger wide');
    },
  };
  UI.act('slotSave', (n) => Save.toSlot(+n));
  UI.act('slotLoad', (n) => UI.confirm(`Muat slot ${n}?`, 'Progres yang belum disimpan ke slot akan diganti.', () => Save.fromSlot(+n), 'Muat'));
  UI.act('slotDel', (n) => UI.confirm(`Hapus slot ${n}?`, 'Isi slot tidak bisa dikembalikan.', () => Save.deleteSlot(+n), 'Hapus', 'danger'));
  UI.act('exportFile', () => { saveFile(Save.fileName(), Save.export()); });
  UI.act('exportCopy', () => {
    const text = Save.export();
    const fail = () => UI.dialog({ icon: '📋', title: 'Salin manual', body: `<textarea rows="6" readonly onfocus="this.select()">${e(text)}</textarea>` });
    try { navigator.clipboard.writeText(text).then(() => UI.toast('✅', 'Save disalin.'), fail); } catch (err) { fail(); }
  });
  UI.act('importAsk', async () => {
    const file = document.querySelector('#importFile') && document.querySelector('#importFile').files[0];
    const text = file ? await file.text() : UI.val('imp', '').trim();
    if (!text) return UI.toast('⚠️', 'Pilih file atau tempel isi save.');
    if (CS.Start.open) { const r = Save.import(text); UI.toast(r.ok ? '✅' : '⚠️', r.msg); delete UI.form.imp; return; }
    UI.confirm('Impor save?', 'Permainan yang sedang berjalan akan diganti.', () => { const r = Save.import(text); if (r.ok) delete UI.form.imp; return r; }, 'Impor');
  });
  UI.act('toggle', (k) => { CS.S.settings[k] = !CS.S.settings[k]; CS.Save.auto(); UI.render(false); });
  UI.act('newAsk', () => UI.confirm('Mulai dari awal?', 'Autosave diganti perusahaan baru setelah Anda menekan "Dirikan perusahaan". Slot manual tetap ada.', () => { UI.close(); CS.Start.show(true); }, 'Lanjut', 'danger'));

  /* ---------- layar awal ---------- */
  const Start = (CS.Start = { open: false, step: 0, cancel: false });
  const stars = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
  const co = () => ({ name: 'Nusantara Karya', slogan: 'Tumbuh bersama', shape: 'hex', icon: '▲', color: D.COLORS[0] });
  Start.show = (cancel) => {
    Start.open = true; Start.step = 0; Start.cancel = cancel; clearIdentity(); delete UI.form.s_ceo;
    Ed.start({ hair: 1, outfit: 'formal' }); Ed.tab = 'wajah';
    UI.form.s_ind = UI.form.s_ind || 'agency';
    document.querySelector('#start').hidden = false; Start.render();
  };
  Start.hide = () => { Start.open = false; document.querySelector('#start').hidden = true; };
  Start.render = () => {
    const box = document.querySelector('#start'), s = Start.step;
    const ind = D.IND[UI.val('s_ind', 'agency')];
    let h = `<div class="sheet-start"><p class="eyebrow">CEO SIMULATOR · BUSINESS EMPIRE</p><h1>${['Pilih industri', 'Identitas perusahaan', 'Karakter CEO'][s]}</h1><div class="steps">${[0, 1, 2].map((i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
    if (s === 0) {
      h += `<div class="inds">${D.INDUSTRIES.map((x) => `<button type="button" class="card ind ${x.id === ind.id ? 'on' : ''}" aria-pressed="${x.id === ind.id}" ${UI.a('sInd', x.id)}><span class="ico">${x.ico}</span><b>${x.name}</b><small>${x.services}</small><dl><div><dt>Modal awal</dt><dd>${U.rp(x.capital)}</dd></div><div><dt>Kesulitan</dt><dd>${stars(x.diff)}</dd></div><div><dt>Risiko</dt><dd>${stars(x.risk)}</dd></div><div><dt>Potensi laba</dt><dd>${stars(x.profit)}</dd></div></dl><small>Peluang pasar: ${x.demand >= 2.8 ? 'tinggi' : x.demand >= 2.4 ? 'sedang' : 'perlu dibangun'} · Profesi khas: ${x.roles.slice(0, 3).map((r) => r.name).join(', ')}${D.SITES[x.fac].required ? ` · Wajib ${D.SITES[x.fac].name}` : ''}</small></button>`).join('')}</div>`;
    } else if (s === 1) h += `<div class="card">${identity(co())}</div>`;
    else h += `<div class="card">${UI.input('s_ceo', 'Nama CEO', '', 24)}<h4>Panggilan</h4>${UI.chips('s_gender', [['L', 'Pak'], ['P', 'Bu']], 'L')}${Ed.render(false)}</div>`;
    h += `<div class="actions">${s ? UI.btn('Kembali', 'sBack') : Start.cancel ? UI.btn('Batal', 'sCancel') : UI.btn('Impor save', 'sImport')}${UI.btn(s < 2 ? 'Lanjut' : 'Dirikan perusahaan', 'sNext', null, 'primary')}</div></div>`;
    const scroll = box.dataset.step === String(s) ? box.scrollTop : 0;
    box.innerHTML = h; box.dataset.step = s; box.scrollTop = scroll;
    UI.paintPreviews(performance.now() / 1000);
  };
  const onSet = UI.onSet;
  UI.onSet = (k) => { if (Start.open) Start.render(); else if (onSet) onSet(k); };
  UI.act('sInd', (id) => { UI.form.s_ind = id; Start.render(); });
  UI.act('sBack', () => { Start.step--; Start.render(); });
  UI.act('sCancel', () => Start.hide());
  UI.act('sImport', () => UI.dialog({ icon: '📥', title: 'Impor save', body: `<label class="field">Pilih file<input type="file" id="importFile" accept=".json,application/json,.txt"></label><label class="field">atau tempel isi save<textarea data-field="imp" rows="3"></textarea></label><button type="button" class="btn primary wide" data-act="importNow">Impor</button>`, buttons: [{ label: 'Tutup' }] }));
  UI.act('importNow', async () => {
    const f = document.querySelector('#importFile').files[0];
    const text = f ? await f.text() : UI.val('imp', '').trim();
    const r = Save.import(text || ''); UI.toast(r.ok ? '✅' : '⚠️', r.msg); if (r.ok) { delete UI.form.imp; UI.closeDialog(); }
  });
  UI.act('sNext', () => {
    if (Start.step < 2) { Start.step++; Start.render(); document.querySelector('#start').scrollTop = 0; return; }
    if (!owned(Ed.draft.outfit) && CS.Progress.itemInfo(Ed.draft.outfit)) return UI.toast('⚠️', 'Item premium belum bisa dipakai. Pilih outfit lain.');
    if (CS.Progress.itemInfo(Ed.draft.outfit) || CS.Progress.itemInfo(Ed.draft.acc)) return UI.toast('⚠️', 'Item premium belum bisa dipakai. Pilih yang lain.');
    const c = readIdentity(co()), gender = UI.val('s_gender', 'L');
    const look = Object.assign({}, Ed.draft, { lash: gender === 'P' && !Ed.draft.beard ? 1 : 0 });
    CS.Interior.reset();
    St.create({ industry: UI.val('s_ind', 'agency'), ...c, ceoName: clean(UI.form.s_ceo, gender === 'P' ? 'Bu Direktur' : 'Pak Direktur', 24), look });
    CS.S.ceo.gender = gender;
    clearIdentity(); Start.hide(); CS.Main.enter(true);
  });
})();
