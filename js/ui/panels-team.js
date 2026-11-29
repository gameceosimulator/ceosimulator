/* Panel tim: daftar karyawan, profil & perintah, rekrutmen, pelamar, wawancara */
(function () {
  const { D, U, UI, State: St, People: P } = CS;
  const e = U.esc;
  const STATUS = { kerja: 'Bekerja', cuti: 'Istirahat', training: 'Pelatihan', burnout: 'Burnout' };
  const statusBadge = (p) => UI.badge(STATUS[p.status] + (p.statusDays > 0 ? ` ${Math.ceil(p.statusDays)} hr` : ''), p.status === 'burnout' ? 'bad' : p.status === 'kerja' ? 'good' : 'warn');
  const rare = (p) => (p.rare ? UI.badge('★ ' + D.RARE[p.rare].name, 'gold') : '');

  const personCard = (p, c) => {
    const prod = P.productivity(p, c).value;
    return `<button type="button" class="card item person" ${UI.a('open', 'staff|' + p.id)}>${UI.face(p)}<div class="body"><div class="head"><div><h4>${e(p.name)}</h4><small>${e(St.title(p))}</small></div><div class="right">${statusBadge(p)}</div></div>
      <div class="mini"><span>Produktivitas <b>${prod}%</b></span><span>Mood <b class="${UI.tone(p.mood)}">${Math.round(p.mood)}</b></span><span>Stamina <b class="${UI.tone(p.stamina)}">${Math.round(p.stamina)}</b></span>${p.isCEO ? '' : `<span>${U.rp(p.salary)}/bln</span>`}</div>${rare(p)}</div></button>`;
  };

  UI.panels.tim = {
    title: 'Tim & Rekrutmen',
    render() {
      const S = CS.S, tab = UI.tab('tim', 'karyawan'), c = P.context();
      let h = UI.tabbar('tim', [['karyawan', `Karyawan (${S.staff.length})`], ['rekrut', 'Buka lowongan'], ['pelamar', `Pelamar (${S.candidates.length})`]], tab);
      if (tab === 'karyawan') {
        const all = St.people();
        h += UI.stats([UI.stat(`${Math.ceil(CS.Office.used())}/${CS.Office.capacity()}`, 'Kursi terpakai'), UI.stat(U.rp(U.sum(S.staff, (p) => p.salary)), 'Gaji per bulan'), UI.stat(Math.round(U.avg(all, (p) => p.mood)), 'Mood rata-rata'), UI.stat(Math.round(U.avg(all, (p) => p.stress)), 'Stres rata-rata')]);
        const used = Object.keys(D.DEPTS).filter((d) => S.staff.some((p) => p.dept === d));
        if (used.length > 1) h += UI.chips('dept', [['semua', 'Semua'], ...used.map((d) => [d, D.DEPTS[d]])], 'semua');
        const f = UI.val('dept', 'semua');
        const list = S.staff.filter((p) => f === 'semua' || p.dept === f);
        const page = +UI.val('page', 0), per = 30, pages = Math.max(1, Math.ceil(list.length / per)), at = Math.min(page, pages - 1);
        h += (f === 'semua' && at === 0 ? personCard(S.ceo, c) : '') + list.slice(at * per, at * per + per).map((p) => personCard(p, c)).join('');
        if (pages > 1) h += UI.row(UI.btn('‹ Sebelumnya', 'set', 'page|' + (at - 1), '', at === 0), `<span class="note">Hal. ${at + 1}/${pages}</span>`, UI.btn('Berikutnya ›', 'set', 'page|' + (at + 1), '', at >= pages - 1));
        if (!S.staff.length) h += UI.empty('👥', 'Belum ada karyawan. Buka lowongan untuk mengundang pelamar.', UI.btn('Buka lowongan', 'tab', 'tim|rekrut', 'primary'));
      } else if (tab === 'rekrut') {
        const ind = St.industry();
        const role = UI.val('r_role', ind.roleIds[0]);
        const ref = P.market(role, 50);
        if (UI.form.r_for !== role) { UI.form.r_for = role; delete UI.form.r_offer; }
        h += UI.card(UI.select('r_role', ind.roleIds.map((id) => [id, D.ROLES[id].name]), ind.roleIds[0], 'Posisi')
          + UI.note(`${D.TYPE_INFO[D.ROLES[role].type]}. Gaji pasar skill rata-rata: <b>${U.rp(ref)}</b>/bulan.`)
          + UI.range('r_offer', Math.round(ref * 0.7 / 1e5) * 1e5, Math.round(ref * 1.8 / 1e5) * 1e5, 1e5, ref, 'Tawaran gaji per bulan')
          + `<div class="grid2">${UI.select('r_count', [1, 2, 3, 5, 8, 10].map((n) => [n, n + ' kandidat']), 3, 'Jumlah kandidat')}${UI.select('r_skill', [[0, 'Bebas'], [40, 'Skill 40+'], [55, 'Skill 55+'], [65, 'Skill 65+']], 0, 'Syarat skill')}
          ${UI.select('r_exp', [[0, 'Bebas'], [1, '1 tahun+'], [3, '3 tahun+'], [5, '5 tahun+']], 0, 'Pengalaman')}${UI.select('r_edu', D.EDU.slice(0, 4).map((x, i) => [i, i ? x + ' ke atas' : 'Bebas']), 0, 'Pendidikan')}
          ${UI.select('r_mode', Object.entries(D.WORKMODE), 'wfo', 'Lokasi kerja')}${UI.select('r_contract', Object.entries(D.CONTRACT), 'tetap', 'Jenis kontrak')}</div>`
          + UI.chips('r_hunter', [['0', 'Iklan biasa'], ['1', 'Headhunter (4× biaya, talenta lebih baik)']], '0')
          + UI.btn(`Buka lowongan · ${U.rp(P.postCost(+UI.val('r_count', 3), UI.val('r_hunter', '0') === '1'))}`, 'vacancy', null, 'primary wide'));
        h += UI.sec('Lowongan berjalan') + (S.vacancies.map((v) => UI.item({ ico: '📢', title: e(D.ROLES[v.role].name), sub: `${v.count} kandidat · ${U.rp(v.offer)} · pelamar tiba ${U.dur(Math.max(0.05, v.due - S.t) * 24)} (waktu game)` })).join('') || UI.note('Tidak ada.'));
      } else {
        h += S.candidates.map((c2) => `<button type="button" class="card item person" ${UI.a('open', 'kandidat|' + c2.id)}>${UI.face(c2, 52, 'senang')}<div class="body"><div class="head"><div><h4>${e(c2.name)}</h4><small>${e(D.ROLES[c2.role].name)}</small></div><div class="right">${c2.interviewed ? UI.badge('Diwawancarai', 'good') : ''}</div></div><div class="mini"><span>Skill <b>${c2.skill}</b></span><span>${c2.exp} th</span><span>${D.EDU[c2.edu]}</span><span>Minta <b>${U.rp(c2.asked)}</b></span></div>${rare(c2)}</div></button>`).join('')
          || UI.empty('📨', S.vacancies.length ? 'Pelamar sedang dalam perjalanan. Jalankan waktu.' : 'Belum ada pelamar.', UI.btn('Buka lowongan', 'tab', 'tim|rekrut', 'primary'));
      }
      return h;
    },
  };
  UI.act('vacancy', () => {
    const role = UI.val('r_role', St.industry().roleIds[0]);
    return P.openVacancy({ role, offer: +UI.val('r_offer', P.market(role, 50)), count: +UI.val('r_count', 3), minSkill: +UI.val('r_skill', 0), minExp: +UI.val('r_exp', 0), edu: +UI.val('r_edu', 0), mode: UI.val('r_mode', 'wfo'), contract: UI.val('r_contract', 'tetap'), hunter: UI.val('r_hunter', '0') === '1' });
  });

  const answers = (c) => {
    const amb = { ambisius: 'Saya ingin memimpin tim dalam dua tahun.', setia: 'Saya mencari tempat untuk berkarya jangka panjang.', kreatif: 'Saya paling hidup saat boleh mencoba ide baru.', teliti: 'Saya lebih suka memeriksa dua kali daripada memperbaiki belakangan.', santai: 'Saya bekerja paling baik kalau ritmenya wajar.', supel: 'Saya senang menyatukan orang dan saling bantu.' }[c.persona];
    return [['Apa yang Anda cari di sini?', amb], ['Bagaimana menghadapi tenggat ketat?', c.stress > 35 ? 'Jujur, akhir-akhir ini saya cukup tertekan, tetapi akan saya usahakan.' : 'Saya susun prioritas dan tetap tenang.'], ['Ke mana Anda ingin berkembang?', c.potential - c.skill > 20 ? 'Masih banyak yang ingin saya kuasai, saya cepat belajar.' : 'Saya ingin mematangkan keahlian yang sudah ada.']];
  };
  UI.previews.cand = (id) => { const c = CS.S.candidates.find((x) => x.id === id); return c && { look: c.look, anim: c.interviewed ? 'talk' : 'idle', expr: 'senang', aura: c.rare ? D.RARE[c.rare].aura : null }; };
  UI.panels.kandidat = {
    title: 'Profil Pelamar',
    render(id) {
      const S = CS.S, c = S.candidates.find((x) => x.id === id);
      if (!c) return null;
      const q = (v) => (c.interviewed ? v : '<i class="muted">wawancara dulu</i>');
      let h = `<div class="hero">${UI.preview('cand:' + c.id)}<div><h2>${e(c.name)}</h2><p>${e(D.ROLES[c.role].name)}</p>${rare(c)}<p class="note">${D.CONTRACT[c.contract]} · ${D.WORKMODE[c.workMode]}<br>Lamaran berlaku ${Math.max(0, c.expires - St.day())} hari lagi</p></div></div>`;
      h += UI.kv([['Usia', c.age + ' tahun'], ['Pendidikan', D.EDU[c.edu]], ['Pengalaman', c.exp + ' tahun'], ['Skill', c.skill], ['Gaji diminta', U.rp(c.asked) + '/bln'], ['Gaji pasar', U.rp(P.market(c.role, c.skill, c.edu))],
        ['Kepribadian', q(`${D.PERSONA[c.persona].name} · ${D.PERSONA[c.persona].note}`)], ['Potensi', q(c.potential)], ['Produktivitas perkiraan', q(P.productivity(c, P.context()).value + '%')], ['Loyalitas', q(c.loyalty)], ['Tingkat stres', q(c.stress)]]);
      if (c.interviewed) h += UI.sec('Catatan wawancara') + answers(c).map(([k, v]) => `<div class="qa"><b>${k}</b><p>“${v}”</p></div>`).join('');
      else h += UI.btn('Wawancara · Rp 300rb', 'interview', c.id, 'wide');
      const o = (f) => Math.round(c.asked * f / 1e5) * 1e5;
      h += UI.sec('Tawaran kerja') + (CS.Office.fits(c.workMode) ? '' : UI.note('Kursi kantor penuh. Tambah lantai atau pindah kantor dulu.', 'bad'))
        + UI.btn(`Terima sesuai permintaan · ${U.rp(c.asked)}`, 'hire', c.id + '|' + c.asked, 'primary wide', !CS.Office.fits(c.workMode))
        + UI.row(UI.btn(`Tawar ${U.rp(o(0.93))}`, 'hire', c.id + '|' + o(0.93), '', !CS.Office.fits(c.workMode)), UI.btn(`Beri lebih ${U.rp(o(1.1))}`, 'hire', c.id + '|' + o(1.1), '', !CS.Office.fits(c.workMode)))
        + UI.note('Tawaran di bawah permintaan bisa ditolak. Dua kali ditolak, pelamar mundur. Gaji di atas permintaan menaikkan kepuasan.') + UI.btn('Tolak lamaran', 'reject', c.id, 'danger wide');
      return h;
    },
  };
  UI.act('interview', (id) => P.interview(id));
  UI.act('hire', (id, offer) => { const c = CS.S.candidates.find((x) => x.id === id); const r = P.hire(id, +offer); if (r.ok && c && +offer > c.asked) { c.mood = U.clamp(c.mood + 10); c.loyalty = U.clamp(c.loyalty + 6); } return r; });
  UI.act('reject', (id) => P.reject(id));

  const nowAnim = (p) => {
    if (p.status === 'burnout') return 'sit';
    if (p.status === 'cuti') return 'coffee';
    if (p.status === 'training') return 'work';
    if (p.emo && p.emo.until > CS.S.t && p.emo.a) return p.emo.a;
    const a = CS.Interior.agents().get(p.id);
    return a ? (a.state === 'walk' ? 'walk' : a.anim) : 'idle';
  };
  UI.previews.staff = (id) => { const p = St.person(id); return p && { look: p.look, anim: nowAnim(p), expr: P.expression(p), aura: p.rare ? D.RARE[p.rare].aura : p.isCEO ? '242,185,59' : null }; };
  UI.panels.staff = {
    title: (id) => (id === 'ceo' ? 'Profil CEO' : 'Profil Karyawan'),
    render(id) {
      const S = CS.S, p = St.person(id);
      if (!p) return null;
      const prod = P.productivity(p), busy = p.status !== 'kerja';
      let h = `<div class="hero">${UI.preview('staff:' + p.id)}<div><h2>${e(p.name)}</h2><p>${e(St.title(p))}</p><p>${statusBadge(p)} ${rare(p)}</p><p class="note">Ekspresi: <b>${D.EXPR[P.expression(p)]}</b><br>Sedang: ${D.ANIMS[nowAnim(p)]}</p></div></div>`;
      h += UI.kv([['Departemen', D.DEPTS[p.dept]], !p.isCEO && ['Gaji', `${U.rpFull(p.salary)}/bln`], !p.isCEO && ['Gaji pasar', U.rp(P.market(p.role, p.skill, p.edu))], ['Skill', Math.floor(p.skill) + (p.potential ? ` / potensi ${p.potential}` : '')], ['Level', `${p.level} (XP ${Math.floor(p.xp)}/${15 + p.level * 10})`],
        !p.isCEO && ['Pengalaman · Pendidikan', `${p.exp} th · ${D.EDU[p.edu]}`], !p.isCEO && ['Kontrak', D.CONTRACT[p.contract] + (p.contractEnd ? ` · sisa ${p.contractEnd - St.day()} hr` : '')], !p.isCEO && ['Kepribadian', D.PERSONA[p.persona].name], !p.isCEO && ['Nilai kinerja', p.rating], !p.isCEO && ['Lokasi kerja', D.WORKMODE[p.workMode]]]);
      h += UI.card(UI.meter('Produktivitas', Math.min(100, prod.value), false, prod.value + '%') + UI.meter('Mood', p.mood) + UI.meter('Stamina', p.stamina) + UI.meter('Stres', p.stress, true) + (p.isCEO ? '' : UI.meter('Loyalitas', p.loyalty))
        + `<details><summary>Rincian produktivitas</summary>${UI.kv(prod.parts.map(([k, v]) => [k, '×' + v.toFixed(2).replace('.', ','), v >= 1 ? 'pos' : v < 0.95 ? 'neg' : '']))}</details>`);
      h += UI.sec(`Keahlian · ${p.sp} poin`) + Object.entries(D.TREE).map(([k, t]) => UI.item({ title: `${t.name} <span class="dots">${'●'.repeat(p.tree[k])}${'○'.repeat(3 - p.tree[k])}</span>`, sub: t.note, right: UI.btn('+', 'skillup', p.id + '|' + k, 'small', p.sp < 1 || p.tree[k] >= 3) })).join('');
      h += UI.sec('Perintah');
      if (p.isCEO) return h + UI.row(UI.btn(`Training · ${U.rp(P.trainCost(p))}`, 'train', p.id, '', busy), UI.btn('Istirahat 5 hari', 'rest', p.id, '', p.status === 'cuti' || p.status === 'training')) + UI.btn('🎨 Ubah penampilan CEO', 'open', 'ceo', 'primary wide');
      const why = P.promoteInfo(p);
      h += UI.btn('⬆️ Promosikan (gaji +18%)', 'promote', p.id, 'primary wide', !!why) + (why ? UI.note(why) : '');
      h += `<div class="grid3">${[0.05, 0.1, 0.15].map((x) => UI.btn(`Gaji +${x * 100}%`, 'raise', p.id + '|' + x)).join('')}${[0.5, 1].map((m) => UI.btn(`Bonus ${U.rp(p.salary * m)}`, 'bonus', p.id + '|' + m)).join('')}${UI.btn(`Training ${U.rp(P.trainCost(p))}`, 'train', p.id, '', busy)}${UI.btn('Istirahat', 'rest', p.id, '', p.status === 'cuti' || p.status === 'training')}</div>`;
      if (p.contractEnd) h += UI.row(UI.btn('Perpanjang kontrak', 'renew', p.id + '|lanjut'), UI.btn('Angkat tetap', 'renew', p.id + '|tetap', 'primary'));
      const dk = 'dept_' + p.id, mk = 'mode_' + p.id;
      h += UI.card(UI.select(dk, Object.entries(D.DEPTS), p.dept, 'Pindah departemen') + UI.btn('Pindahkan', 'movedept', p.id, 'wide', UI.val(dk, p.dept) === p.dept)
        + UI.select(mk, Object.entries(D.WORKMODE), p.workMode, 'Lokasi kerja') + UI.btn('Terapkan', 'workmode', p.id, 'wide', UI.val(mk, p.workMode) === p.workMode));
      h += UI.btn('Berhentikan', 'fireAsk', p.id, 'danger wide');
      return h;
    },
  };
  UI.act('skillup', (id, k) => P.skillUp(id, k));
  UI.act('promote', (id) => P.promote(id));
  UI.act('raise', (id, x) => P.raise(id, +x));
  UI.act('bonus', (id, m) => P.bonus(id, +m));
  UI.act('train', (id) => P.train(id));
  UI.act('rest', (id) => P.rest(id));
  UI.act('renew', (id, k) => P.renew(id, k));
  UI.act('movedept', (id) => { const r = P.moveDept(id, UI.val('dept_' + id, '')); delete UI.form['dept_' + id]; return r; });
  UI.act('workmode', (id) => { const r = P.setMode(id, UI.val('mode_' + id, '')); delete UI.form['mode_' + id]; return r; });
  UI.act('fireAsk', (id) => { const p = St.person(id); UI.confirm(`Berhentikan ${p.name}?`, `Pesangon ${U.rp(P.severance(p))}. Mood tim akan turun.`, () => { const r = P.fire(id); if (r.ok) UI.open('tim', undefined, { root: true }); return r; }, 'Berhentikan', 'danger'); });
})();
