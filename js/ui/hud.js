/* HUD: identitas, kas, indikator utama, waktu, dan navigasi */
(function () {
  const { D, U, UI, State: St, Fin: F } = CS;
  const H = (CS.HUD = {});
  const $ = UI.$;
  const set = (id, v) => { const el = $(id); if (el.innerHTML !== v) el.innerHTML = v; };
  const NAV = [['dasbor', '📊', 'Dasbor'], ['tim', '👥', 'Tim'], ['kantor', '🏢', 'Kantor'], ['keuangan', '💰', 'Keuangan'], ['perusahaan', '🏛️', 'Perusahaan']];
  H.init = () => { $('#bottom').innerHTML = NAV.map(([k, i, l]) => `<button type="button" data-act="nav" data-arg="${k}"><span class="i">${i}</span><span class="l">${l}</span><em class="count" id="count-${k}" hidden></em></button>`).join(''); };
  H.kpi = () => {
    const p = F.period(30).pl;
    return { value: F.valuation(), revenue: p.revenue, profit: p.net, staff: CS.S.staff.length + 1, share: CS.Market.share(), rep: CS.S.rep };
  };
  const count = (id, n) => { const el = $('#count-' + id); if (el) { el.hidden = !n; el.textContent = n; } };
  H.update = () => {
    const S = CS.S; if (!S) return;
    const co = S.company, next = CS.Progress.nextLevel(), prev = D.LEVEL_REV[S.level] || 0;
    set('#hLogo', UI.logo(co, 40));
    $('#hCompany').textContent = co.name;
    $('#hLevel').textContent = 'LV ' + S.level;
    $('#hExp').style.width = (next ? U.clamp(((S.totalRev - prev) / (next - prev)) * 100) : 100) + '%';
    $('#hDate').textContent = St.dateLabel();
    $('#hClock').textContent = U.clock(St.hour());
    set('#hCash', U.rp(S.cash)); $('#hCash').classList.toggle('neg', S.cash < 0);
    set('#hGems', U.num(S.gems));
    const k = H.kpi();
    set('#hValue', U.rp(k.value)); set('#hRev', U.rp(k.revenue)); set('#hProfit', U.rp(k.profit)); set('#hStaff', U.num(k.staff)); set('#hShare', k.share.toFixed(1).replace('.', ',') + '%'); set('#hRep', Math.round(k.rep) + '/100');
    $('#hProfit').className = k.profit < 0 ? 'neg' : 'pos';
    count('notif', S.notifs.filter((n) => !n.read).length + S.decisions.length);
    count('tim', S.candidates.length);
    document.querySelectorAll('[data-act="speed"]').forEach((b) => { const on = +b.dataset.arg === S.speed; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    set('#hScene', S.view.scene === 'city' ? '🏢 Kantor' : '🏙️ Kota');
    const floors = $('#floors'), show = S.view.scene === 'office' && S.office.floors > 1;
    floors.hidden = !show;
    if (show) set('#floors', '<span>Lantai</span>' + Array.from({ length: S.office.floors }, (_, i) => `<button type="button" class="${i === S.view.floor ? 'on' : ''}" data-act="floor" data-arg="${i}">${i + 1}</button>`).join(''));
    const banner = $('#banner');
    const d = S.decisions[0];
    const text = S.cash < 0 ? `🚨 <span>Kas minus ${S.fin.crisis} hari. Cari pinjaman, jual aset, atau hemat. Hari ke-30: restrukturisasi paksa.</span><small>Atasi</small>` : d ? `❗ <span>${U.esc(d.title)}</span><small>Putuskan</small>` : '';
    banner.hidden = !text; banner.dataset.act = 'goto'; banner.dataset.arg = S.cash < 0 ? 'keuangan:pinjaman' : 'notif';
    set('#banner', text);
    $('#hPaused').hidden = S.speed !== 0;
    document.documentElement.style.setProperty('--top-h', $('#top').offsetHeight + 'px');
  };
  UI.act('speed', (n) => { CS.S.speed = +n; });
  UI.act('scene', () => { CS.S.view.scene = CS.S.view.scene === 'city' ? 'office' : 'city'; });
  UI.act('floor', (i) => { CS.S.view.floor = +i; });
  UI.act('zoom', (d) => CS.Render.zoom(d));
  UI.act('fit', () => CS.Render.fit());
  UI.mapTap = (t) => {
    const S = CS.S, root = { root: true };
    if (UI.dialogOpen()) return;
    if (t.type === 'person') return St.person(t.id) && UI.open('staff', t.id, root);
    if (t.type === 'facility') return UI.open('kantor', undefined, { root: true, tab: 'fasilitas' });
    if (t.type === 'lift') { if (S.office.floors > 1) { S.view.floor = (S.view.floor + 1) % S.office.floors; H.update(); return UI.toast('🛗', `Lift ke lantai ${S.view.floor + 1}.`); } return UI.toast('🛗', 'Gedung ini baru satu lantai.'); }
    if (t.type === 'myoffice') { S.view.scene = 'office'; return H.update(); }
    if (t.type === 'lot') return UI.open('lot', t.id, root);
    if (t.type === 'site') return UI.open('kantor', undefined, { root: true, tab: 'industri' });
    if (t.type === 'rival') return UI.open('perusahaan', undefined, { root: true, tab: 'pesaing' });
    if (t.type === 'stranger') return UI.toast('☕', 'Penyewa lain di coworking ini.');
    UI.toast('📍', { homes: 'Permukiman warga.', shops: 'Deretan toko.', park: 'Taman kota.', factory: 'Pabrik milik perusahaan lain.' }[t.kind] || 'Sudut kota.');
  };
})();
