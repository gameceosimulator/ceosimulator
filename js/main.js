/* Titik masuk: muat save, loop utama, simpan otomatis, dan kejadian penting */
(function () {
  const { D, U, UI, HUD, Save, State: St, Sim, Render: R } = CS;
  const M = (CS.Main = {});
  let last = 0, hudAt = 0, uiAt = 0, saveAt = 0, prevAt = 0, errors = 0;

  M.enter = (fresh) => {
    UI.close(); UI.form = {}; UI.tabs = {};
    CS.Interior.reset(); R.reset(); HUD.update(); Save.auto();
    if (fresh) {
      const S = CS.S, site = D.SITES[St.industry().fac];
      UI.dialog({ icon: '🏢', title: `Selamat datang, ${S.ceo.name}!`, body: `<p><b>${U.esc(S.company.name)}</b> mulai dari coworking space dengan modal <b>${U.rp(S.cash)}</b>.</p><ul class="howto"><li>Rekrut karyawan di menu <b>Tim</b>.</li>${site.required ? `<li>Siapkan <b>${site.name}</b> di menu Kantor agar produksi penuh.</li>` : ''}<li>Jaga kas: gaji dan sewa dibayar tiap 30 hari.</li><li>Ketuk karakter untuk membuka profilnya.</li></ul>`, buttons: [{ label: 'Nanti saja' }, { label: 'Buka lowongan', cls: 'primary', fn: () => { UI.open('tim', undefined, { root: true, tab: 'rekrut' }); } }] });
    }
  };

  function bankrupt() {
    const info = [1, 2, 3].map((n) => ({ n, i: Save.slotInfo(n) })).filter((x) => x.i);
    UI.dialog({ icon: '🏚️', title: 'Perusahaan bangkrut', body: `<p>Kas minus selama 60 hari. ${info.length ? 'Anda bisa memuat slot simpanan atau memulai lagi.' : 'Mulai perusahaan baru dan coba strategi lain.'}</p>`,
      buttons: info.slice(0, 2).map((x) => ({ label: `Muat slot ${x.n}`, fn: () => Save.fromSlot(x.n) })).concat([{ label: 'Perusahaan baru', cls: 'primary', fn: () => { Save.reset(); CS.Start.show(false); } }]) });
  }

  M.step = (now) => {
    const dt = last ? U.clamp((now - last) / 1000, 0, 0.25) : 0;
    last = now;
    const S = CS.S;
    if (S && !CS.Start.open) {
      const paused = S.speed === 0 || UI.dialogOpen() || S.bankrupt || (S.settings.autoPause && UI.isOpen());
      if (!paused) Sim.advance((dt * S.speed) / D.SECONDS_PER_DAY);
      if (S.bankrupt && !UI.dialogOpen()) bankrupt();
      const covered = UI.isOpen() && window.innerWidth < 700;
      if (!covered) R.draw(paused ? 0 : dt);
      if (now - hudAt > 300) { hudAt = now; HUD.update(); }
      if (now - uiAt > 1200) { uiAt = now; UI.refresh(); }
      if (now - saveAt > 8000) { saveAt = now; Save.auto(); }
    }
    if (now - prevAt > 60) { prevAt = now; UI.paintPreviews(now / 1000); }
  };
  function loop(now) {
    requestAnimationFrame(loop);
    try { M.step(now); } catch (e) { console.error(e); if (errors++ === 0) UI.toast('⚠️', 'Terjadi kesalahan: ' + e.message); }
  }

  function boot() {
    UI.init(); HUD.init(); R.init(document.getElementById('map'));
    const loaded = Save.loadAuto();
    CS.bus.on('maptap', (t) => UI.mapTap(t));
    CS.bus.on('loaded', () => { CS.Start.hide(); UI.closeDialog(); M.enter(false); });
    CS.bus.on('notify', (n) => { if (!UI.dialogOpen() && CS.S && CS.S.speed < 8) UI.toast(n.icon, n.text); });
    CS.bus.on('levelup', ({ level, unlocks }) => { if (!UI.dialogOpen()) UI.dialog({ icon: '🎉', title: `Level ${level}!`, body: unlocks.length ? `<p>Terbuka sekarang:</p>${UI.kv(unlocks.map((u) => [u, '✓', 'pos']))}` : '<p>Perusahaan Anda makin diperhitungkan.</p>', buttons: [{ label: 'Lanjut', cls: 'primary' }] }); });
    CS.bus.on('crisis', ({ type, cut }) => {
      if (type === 'start') UI.dialog({ icon: '🚨', title: 'Kas perusahaan habis', body: '<p>Cari pinjaman, jual aset, atau hemat biaya. Setelah 30 hari minus, restrukturisasi dilakukan paksa.</p>', buttons: [{ label: 'Nanti' }, { label: 'Lihat pinjaman', cls: 'primary', fn: () => { UI.open('keuangan', undefined, { root: true, tab: 'pinjaman' }); } }] });
      if (type === 'forced') UI.dialog({ icon: '⚖️', title: 'Restrukturisasi paksa', body: `<p>${cut} karyawan dilepas, aset dijual, dan cicilan diperpanjang. Anda punya 30 hari untuk membalikkan keadaan.</p>` });
    });
    const persist = () => { if (CS.S && !CS.Start.open) Save.auto(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); else last = 0; });
    window.addEventListener('pagehide', persist);
    if (loaded) { M.enter(false); UI.toast('👋', `Selamat datang kembali, ${CS.S.ceo.name}!`); }
    else CS.Start.show(false);
    requestAnimationFrame((now) => { document.getElementById('boot').hidden = true; loop(now); });
  }
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => { if (CS.S && !CS.Start.open) Save.auto(); return {}; });
  try { boot(); } catch (e) { console.error(e); const el = document.querySelector('#boot p'); if (el) el.textContent = 'Gagal memulai permainan: ' + e.message; }
})();
