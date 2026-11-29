/* Karyawan: pembuatan, produktivitas, rutinitas harian, perintah, dan rekrutmen */
(function () {
  const { D, U, State: St } = CS;
  const P = (CS.People = {});
  const jt = 1e6;

  P.market = (roleId, skill, edu = 2) => Math.round(D.ROLES[roleId].pay * (0.55 + skill * 0.009) * (0.94 + edu * 0.03) / 1e5) * 1e5;
  P.homeDept = (p) => D.TYPE_DEPT[D.ROLES[p.role].type];
  /** Fungsi yang sedang dijalankan; pindah departemen = setengah efektif */
  P.typeOf = (p) => { const home = D.ROLES[p.role].type; return p.dept === P.homeDept(p) ? home : D.DEPT_TYPE[p.dept]; };
  P.present = (p) => p.status === 'kerja';
  const rawEff = (p) => (P.present(p) ? (p.skill / 60) * (p.dept === P.homeDept(p) ? 1 : 0.5) * (p.stamina < 30 ? 0.6 : 1) : 0);
  P.support = (type) => U.sum(CS.S.staff.filter((p) => P.typeOf(p) === type), rawEff);

  P.look = (gender, role, rare) => {
    const f = gender === 'P';
    const hair = f ? U.pick([5, 6, 7, 8, 9, 9, 11, 3, 1]) : U.pick([0, 1, 2, 3, 4, 0, 1, 2, 11, 10]);
    const look = { skin: U.pick([0, 1, 1, 2, 2, 2, 3, 3, 4, 5]), face: U.int(0, 3), hair, hairColor: U.pick([0, 0, 0, 1, 1, 2, 3, 4, 5, 6]), eyes: U.int(0, 3), brows: U.int(0, 3), nose: U.int(0, 2), mouth: U.int(0, 2),
      glasses: U.chance(0.28) ? U.int(1, 3) : 0, beard: !f && U.chance(0.22) ? U.int(1, 3) : 0, body: U.int(0, 2), height: U.int(0, 2), shoes: U.int(0, 2), shoeColor: U.int(0, 2), hijab: U.int(0, 5), lash: f ? 1 : 0, tint: U.int(0, 4),
      outfit: D.ROLES[role].outfit, acc: U.pick(['none', 'none', 'idcard', 'watch', 'headset'].concat(f ? ['earring', 'earring'] : ['cap'])) };
    if (rare) { look.outfit = D.RARE[rare].outfit; look.acc = D.RARE[rare].acc; look.tint = 2; }
    return look;
  };

  P.generate = (roleId, { skillMean = 48, minExp = 0, edu = 0, rareChance = 0.02 } = {}) => {
    const role = D.ROLES[roleId];
    const gender = U.chance(0.5) ? 'P' : 'L';
    let rare = null;
    if (U.chance(rareChance)) {
      const options = Object.keys(D.RARE).filter((k) => D.RARE[k].types.includes(role.type) && (!D.RARE[k].ind || D.RARE[k].ind === CS.S.company.industry));
      if (options.length) rare = U.pick(options);
    }
    const skill = Math.round(U.clamp(skillMean + U.rand(-14, 14) + (rare ? 6 : 0), 15, 92));
    const educ = Math.min(4, Math.max(edu, U.pick([0, 1, 2, 2, 2, 2, 3]) - (U.chance(0.1) ? 1 : 0)));
    const exp = Math.max(0, minExp, Math.round(U.rand(0, 4) + (skill - 45) / 8));
    const age = Math.min(55, Math.round(19 + educ * 1.6 + exp + U.rand(0, 4)));
    const persona = U.pick(Object.keys(D.PERSONA));
    return { id: U.uid('p'), name: `${U.pick(gender === 'P' ? D.NAMES_F : D.NAMES_M)} ${U.pick(D.NAMES_L)}`, gender, age, edu: Math.max(0, educ), exp, role: roleId, dept: D.TYPE_DEPT[role.type], rank: exp >= 8 ? 2 : exp >= 3 ? 1 : 0, level: 1, xp: 0, skill,
      potential: Math.round(U.clamp(skill + U.rand(6, 34), 30, 99)), loyalty: Math.round(U.rand(45, 80) + (persona === 'setia' ? 12 : 0)), mood: Math.round(U.rand(62, 80)), stamina: Math.round(U.rand(78, 100)), stress: Math.round(U.rand(10, 45)), persona,
      asked: Math.round(P.market(roleId, skill, educ) * U.rand(0.92, 1.12) / 1e5) * 1e5, salary: 0, look: P.look(gender, roleId, rare), rare, status: 'kerja', statusDays: 0, tree: { spesialis: 0, kolaborator: 0, tangguh: 0 }, sp: 0, workMode: 'wfo', contract: 'tetap', contractEnd: 0, joined: 0, lastPromo: 0, lastRaise: -99, lastBonus: -99, rating: '-', seat: -1 };
  };

  /* ---------- produktivitas ---------- */
  P.context = () => {
    const S = CS.S, all = St.people();
    const heads = all.length;
    const mgrs = S.staff.filter((p) => P.typeOf(p) === 'mgr' && P.present(p));
    const cover = U.clamp((6 + U.sum(mgrs, rawEff) * 8) / heads, 0, 1);
    const leader = U.avg(mgrs.concat([S.ceo]), (p) => p.skill, 60);
    const collab = Math.min(0.12, U.sum(all, (p) => p.tree.kolaborator) * 0.02);
    const social = Math.min(0.05, all.filter((p) => p.persona === 'supel').length * 0.01);
    const remote = U.avg(all, (p) => (p.workMode === 'remote' ? 1 : p.workMode === 'hybrid' ? 0.5 : 0));
    const team = 1 + (U.avg(all, (p) => p.skill, 50) - 50) / 500 + collab + social + D.LAYOUTS[S.office.layout].team + (CS.Office.has('meeting') ? 0.05 : 0) - remote * 0.04;
    const cap = Math.max(0.5, S.last.capacity || 1);
    return { comfort: CS.Office.comfort(), cover, leader, team, load: S.backlog / cap, hr: Math.min(1, P.support('hr') * 15 / heads), net: CS.Office.has('internet') ? 1.04 : 1 };
  };
  P.productivity = (p, c = P.context()) => {
    const S = CS.S, h = S.ops.hours;
    const ratio = p.isCEO ? 1 : p.salary / P.market(p.role, p.skill, p.edu);
    const parts = [
      ['Skill', 0.6 + p.skill / 150], ['Pengalaman', 1 + Math.min(p.exp, 10) * 0.012],
      ['Fasilitas kantor', (p.workMode === 'remote' ? 0.98 : 0.85 + c.comfort / 400) * c.net],
      ['Manajemen', 0.9 + 0.12 * c.cover], ['Kepemimpinan', 1 + (c.leader - 60) / 600],
      ['Beban kerja', c.load > 5 ? 0.94 : c.load > 0.8 ? 1.03 : c.load < 0.15 ? 0.97 : 1],
      ['Jam kerja', { 7: 0.9, 8: 1, 9: 1.08, 10: 1.14 }[h] || 1], ['Gaji', ratio < 0.85 ? 0.88 : ratio < 0.95 ? 0.95 : ratio >= 1.15 ? 1.05 : 1],
      ['Kepuasan', 0.75 + p.mood / 250], ['Kesehatan', p.stamina < 30 ? 0.65 : 0.8 + p.stamina / 500], ['Kualitas tim', c.team],
    ];
    let v = parts.reduce((a, x) => a * x[1], 1);
    if (p.status === 'burnout') v *= 0.3;
    if (p.status === 'cuti' || p.status === 'training') v = 0;
    return { value: Math.round(v * 100), parts };
  };
  /** Poin pekerjaan per hari dari satu orang */
  P.output = (p, c) => {
    if (P.typeOf(p) !== 'prod') return 0;
    const persona = p.persona === 'kreatif' ? 1.05 : p.persona === 'santai' ? 0.95 : p.persona === 'teliti' ? 0.97 : 1;
    return (P.productivity(p, c).value / 100) * persona * (1 + p.tree.spesialis * 0.05) * (p.rare ? 1.04 : 1) * (p.dept === P.homeDept(p) ? 1 : 0.5) * (p.isCEO ? 0.9 : 1);
  };

  P.expression = (p) => {
    if (p.emo && p.emo.until > CS.S.t) return p.emo.e;
    if (p.status === 'burnout') return 'stres';
    if (p.stamina < 32) return 'mengantuk';
    if (p.stress > 68) return 'stres';
    if (p.mood < 32) return p.loyalty < 35 ? 'marah' : 'sedih';
    if (p.mood < 48) return 'kecewa';
    if (!p.isCEO && p.dept !== P.homeDept(p)) return 'bingung';
    if (p.skill >= 72) return 'percaya';
    return 'senang';
  };
  P.emote = (p, e, a, days = 1) => { p.emo = { e, a, until: CS.S.t + days }; };
  P.emoteAll = (e, a, days) => St.people().forEach((p) => { if (P.present(p)) P.emote(p, e, a, days * U.rand(0.6, 1.2)); });

  P.refreshDesks = () => { let i = 0; CS.S.staff.forEach((p) => { p.seat = p.workMode === 'remote' ? -1 : i++; }); CS.bus.emit('desks'); };
  P.remove = (id) => { CS.S.staff = CS.S.staff.filter((p) => p.id !== id); P.refreshDesks(); };

  /* ---------- harian ---------- */
  P.daily = () => {
    const S = CS.S, c = P.context(), h = S.ops.hours, day = St.day();
    const lounge = CS.Office.has('lounge'), pantry = CS.Office.has('pantry'), gym = CS.Office.has('gym');
    const leaving = [];
    St.people().forEach((p) => {
      if (p.status !== 'kerja') {
        p.statusDays--;
        if (p.status === 'cuti') { p.stamina = U.clamp(p.stamina + 18); p.stress = U.clamp(p.stress - 11); p.mood = U.clamp(p.mood + 3); }
        if (p.status === 'burnout') { const k = lounge ? 2 : 1; p.stamina = U.clamp(p.stamina + 4 * k); p.stress = U.clamp(p.stress - 3.5 * k); p.statusDays -= lounge ? 1 : 0; }
        if (p.statusDays <= 0) {
          if (p.status === 'training') { const g = Math.min(Math.max(0, p.potential - p.skill), U.int(4, 9)); p.skill = Math.min(99, p.skill + Math.max(1, g)); p.xp += 12; CS.Progress.notify('🎓', `${p.name} selesai pelatihan. Skill sekarang ${Math.round(p.skill)}.`, 'staff:' + p.id); P.emote(p, 'percaya', 'celebrate', 1); }
          p.status = 'kerja'; p.statusDays = 0;
        }
        return;
      }
      const rec = 7.6 + c.comfort / 40 + (pantry ? 0.8 : 0) + (gym ? 0.8 : 0) + (day % 7 === 0 ? 4 : 0);
      p.stamina = U.clamp(p.stamina + rec - h * 1.1 - Math.max(0, h - 8) * 0.4 - (c.load > 5 ? 0.6 : 0));
      let target = 24 + (h - 8) * 20 + Math.min(c.load, 6) * 4 - (c.comfort - 55) * 0.35 + D.LAYOUTS[S.office.layout].stress * 10 - (lounge ? 8 : 0) + (p.persona === 'kreatif' || p.persona === 'teliti' ? 7 : p.persona === 'santai' ? -9 : 0);
      target *= 1 - p.tree.tangguh * 0.15;
      p.stress = U.clamp(p.stress + (target - p.stress) * 0.08);
      if (p.isCEO) { p.mood = U.clamp(p.mood + ((S.cash < 0 ? 35 : 78 - Math.max(0, p.stress - 40) * 0.5) - p.mood) * 0.1); }
      else {
        const ratio = p.salary / P.market(p.role, p.skill, p.edu);
        const mood = 63 + (ratio - 1) * 60 + (p.workMode === 'wfo' ? (c.comfort - 55) * 0.35 : 4) + (pantry ? 4 : 0) + (gym ? 3 : 0) + c.hr * 8 - Math.max(0, p.stress - 40) * 0.5 - (S.cash < 0 ? 25 : 0) - Math.max(0, h - 8) * 5;
        p.mood = U.clamp(p.mood + (mood - p.mood) * 0.1);
        p.loyalty = U.clamp(p.loyalty + (p.mood - 58) * 0.012 + (p.persona === 'setia' ? 0.1 : p.persona === 'ambisius' ? -0.05 : 0) + c.hr * 0.05);
      }
      p.xp += p.persona === 'ambisius' ? 1.25 : 1;
      p.skill = Math.min(99, p.skill + Math.max(0, p.potential ? p.potential - p.skill : 90 - p.skill) * 0.0007);
      if (p.xp >= 15 + p.level * 10 && p.level < 10) {
        p.xp = 0; p.level++; p.sp++;
        p.skill = Math.min(99, p.skill + Math.max(0.5, Math.min(4, ((p.potential || 90) - p.skill) * 0.12)));
        if (p.isCEO || S.staff.length <= 12) CS.Progress.notify('⬆️', `${p.name} naik ke level ${p.level} (1 poin keahlian).`, p.isCEO ? 'staff:ceo' : 'staff:' + p.id);
        P.emote(p, 'tertawa', 'celebrate', 0.6);
      }
      if ((p.stress > 78 && p.stamina < 45) || p.stamina < 8) {
        p.status = 'burnout'; p.statusDays = 12; S.stats.burnouts++;
        CS.Progress.notify('🥵', `${p.name} mengalami burnout. Beri istirahat atau kurangi jam kerja.`, 'staff:' + p.id);
      }
      if (p.isCEO) return;
      if (p.loyalty < 30 && U.chance(0.02 * (1 - c.hr * 0.5))) leaving.push([p, 'mengundurkan diri karena tidak betah']);
      else if (S.fin.crisis > 7 && U.chance(0.03)) leaving.push([p, 'resign karena gaji tidak pasti']);
      if (p.contractEnd) {
        if (day === p.contractEnd - 10) CS.Progress.notify('📄', `Kontrak ${p.name} habis 10 hari lagi. Perpanjang atau angkat tetap.`, 'staff:' + p.id);
        else if (day >= p.contractEnd) leaving.push([p, 'selesai masa kontrak']);
      }
    });
    leaving.forEach(([p, why]) => { if (S.staff.includes(p)) { P.remove(p.id); S.stats.resigned++; CS.Progress.notify('🚪', `${p.name} ${why}.`, 'tim'); } });
    if (day % D.DAYS_PER_MONTH === 0) S.staff.forEach((p) => { const v = P.productivity(p, c).value; p.rating = v >= 110 ? 'A' : v >= 95 ? 'B' : v >= 80 ? 'C' : 'D'; });
    S.candidates = S.candidates.filter((x) => x.expires > day);
    S.vacancies = S.vacancies.filter((v) => { if (S.t >= v.due) { P.deliver(v); return false; } return true; });
  };

  /* ---------- perintah ---------- */
  const get = (id) => St.person(id);
  P.promoteInfo = (p) => {
    if (p.rank >= D.RANKS.length - 1) return 'Sudah di jabatan tertinggi.';
    if (p.level < p.rank * 2 + 2) return `Butuh level ${p.rank * 2 + 2}.`;
    if (St.day() - p.lastPromo < 30 && p.lastPromo) return 'Baru dipromosikan, tunggu 30 hari.';
    return '';
  };
  P.promote = (id) => {
    const p = get(id); if (!p || p.isCEO) return CS.fail('Karyawan tidak ditemukan.');
    const why = P.promoteInfo(p); if (why) return CS.fail(why);
    p.rank++; p.salary = Math.round(p.salary * 1.18 / 1e5) * 1e5; p.mood = U.clamp(p.mood + 18); p.loyalty = U.clamp(p.loyalty + 12); p.skill = Math.min(99, p.skill + 2); p.lastPromo = St.day();
    P.emote(p, 'tertawa', 'celebrate', 2);
    return CS.ok(`${p.name} kini ${St.title(p)}.`);
  };
  P.raise = (id, pct) => {
    const p = get(id); pct = Number(pct); if (!p || p.isCEO || !(pct > 0 && pct <= 0.3)) return CS.fail('Tidak valid.');
    if (St.day() - p.lastRaise < 30) return CS.fail('Gaji baru saja naik. Tunggu 30 hari.');
    p.salary = Math.round(p.salary * (1 + pct) / 1e5) * 1e5; p.mood = U.clamp(p.mood + pct * 100); p.loyalty = U.clamp(p.loyalty + pct * 80); p.lastRaise = St.day();
    P.emote(p, 'senang', 'celebrate', 1);
    return CS.ok(`Gaji ${p.name} menjadi ${U.rp(p.salary)}/bulan.`);
  };
  P.bonus = (id, mult) => {
    const p = get(id); mult = Number(mult); if (!p || p.isCEO || !(mult > 0 && mult <= 2)) return CS.fail('Tidak valid.');
    const cost = Math.round(p.salary * mult);
    if (CS.S.cash < cost) return CS.fail(`Kas tidak cukup untuk bonus ${U.rp(cost)}.`);
    const k = St.day() - p.lastBonus < 30 ? 0.35 : 1;
    CS.Fin.expense('bonus', cost, true); p.mood = U.clamp(p.mood + mult * 18 * k); p.loyalty = U.clamp(p.loyalty + mult * 9 * k); p.lastBonus = St.day();
    P.emote(p, 'tertawa', 'celebrate', 2);
    return CS.ok(`Bonus ${U.rp(cost)} untuk ${p.name}.${k < 1 ? ' Efeknya kecil karena baru saja diberi bonus.' : ''}`);
  };
  P.moveDept = (id, dept) => {
    const p = get(id); if (!p || p.isCEO || !D.DEPTS[dept] || p.dept === dept) return CS.fail('Pilih departemen lain.');
    p.dept = dept; const home = dept === P.homeDept(p); p.mood = U.clamp(p.mood + (home ? 3 : -4));
    P.emote(p, home ? 'senang' : 'bingung', 'think', 1.5);
    return CS.ok(`${p.name} pindah ke ${D.DEPTS[dept]}.${home ? '' : ' Di luar keahliannya, efektivitasnya setengah.'}`);
  };
  P.trainCost = (p) => Math.round(Math.max(1.5 * jt, (p.isCEO ? 12 * jt : p.salary) * 0.4) / 1e5) * 1e5;
  P.train = (id) => {
    const p = get(id); if (!p) return CS.fail('Tidak ditemukan.');
    if (p.status !== 'kerja') return CS.fail(`${p.name} sedang ${p.status}.`);
    if (p.skill >= (p.potential || 95) - 0.5) return CS.fail('Sudah mencapai potensi maksimal.');
    const cost = P.trainCost(p);
    if (CS.S.cash < cost) return CS.fail(`Kas tidak cukup, biaya ${U.rp(cost)}.`);
    CS.Fin.expense('training', cost, true); p.status = 'training'; p.statusDays = 5; CS.S.stats.trained++;
    return CS.ok(`${p.name} ikut pelatihan 5 hari.`);
  };
  P.rest = (id) => {
    const p = get(id); if (!p) return CS.fail('Tidak ditemukan.');
    if (p.status === 'cuti') return CS.fail('Sedang istirahat.');
    if (p.status === 'training') return CS.fail('Sedang pelatihan.');
    p.status = 'cuti'; p.statusDays = 5; p.mood = U.clamp(p.mood + 6);
    P.emote(p, 'mengantuk', 'sleep', 1);
    return CS.ok(`${p.name} istirahat 5 hari.`);
  };
  P.severance = (p) => Math.round(p.salary * (p.contract === 'tetap' ? 1 + Math.min(3, (St.day() - p.joined) / 180) : 0.5));
  P.fire = (id) => {
    const p = get(id); if (!p || p.isCEO) return CS.fail('Tidak ditemukan.');
    const cost = P.severance(p);
    CS.Fin.expense('gaji', cost, true); P.remove(id); CS.S.stats.fired++;
    CS.S.staff.forEach((x) => { x.mood = U.clamp(x.mood - 3); x.loyalty = U.clamp(x.loyalty - 2); if (U.chance(0.35)) P.emote(x, 'sedih', 'think', 0.8); });
    return CS.ok(`${p.name} diberhentikan. Pesangon ${U.rp(cost)}.`);
  };
  P.renew = (id, permanent) => {
    const p = get(id); if (!p || !p.contractEnd) return CS.fail('Tidak ada kontrak berjalan.');
    if (permanent === 'tetap') { p.contract = 'tetap'; p.contractEnd = 0; p.salary = Math.max(p.salary, Math.round(P.market(p.role, p.skill, p.edu) * 0.95 / 1e5) * 1e5); p.loyalty = U.clamp(p.loyalty + 14); p.mood = U.clamp(p.mood + 10); P.emote(p, 'tertawa', 'celebrate', 1); return CS.ok(`${p.name} diangkat karyawan tetap.`); }
    p.contractEnd = Math.max(p.contractEnd, St.day()) + (p.contract === 'magang' ? 90 : 180);
    return CS.ok(`Kontrak ${p.name} diperpanjang.`);
  };
  P.setMode = (id, mode) => {
    const p = get(id); if (!p || !D.WORKMODE[mode] || p.workMode === mode) return CS.fail('Pilih mode lain.');
    const w = (m) => (m === 'remote' ? 0 : m === 'hybrid' ? 0.5 : 1);
    if (CS.Office.used() - w(p.workMode) + w(mode) > CS.Office.capacity()) return CS.fail('Kursi kantor penuh.');
    p.workMode = mode; P.refreshDesks();
    return CS.ok(`${p.name}: ${D.WORKMODE[mode].toLowerCase()}.`);
  };
  P.skillUp = (id, node) => {
    const p = get(id); if (!p || !D.TREE[node]) return CS.fail('Tidak valid.');
    if (p.sp < 1) return CS.fail('Belum ada poin keahlian.');
    if (p.tree[node] >= 3) return CS.fail('Tingkat maksimal.');
    p.sp--; p.tree[node]++;
    return CS.ok(`${D.TREE[node].name} tingkat ${p.tree[node]}.`);
  };

  /* ---------- rekrutmen ---------- */
  P.postCost = (count, hunter) => count * 250000 * (hunter ? 4 : 1);
  P.openVacancy = (v) => {
    const S = CS.S;
    if (!St.industry().roleIds.includes(v.role)) return CS.fail('Pilih posisi.');
    if (S.vacancies.length >= 4) return CS.fail('Maksimal 4 lowongan sekaligus.');
    const count = U.clamp(Math.round(v.count) || 3, 1, 10);
    const cost = P.postCost(count, v.hunter);
    if (S.cash < cost) return CS.fail(`Kas tidak cukup, biaya ${U.rp(cost)}.`);
    if (!(v.offer >= 1e6)) return CS.fail('Isi tawaran gaji.');
    CS.Fin.expense('rekrutmen', cost, true);
    S.vacancies.push({ id: U.uid('v'), role: v.role, count, offer: Math.round(v.offer), minSkill: U.clamp(+v.minSkill || 0, 0, 75), minExp: U.clamp(+v.minExp || 0, 0, 10), edu: U.clamp(+v.edu || 0, 0, 3), mode: D.WORKMODE[v.mode] ? v.mode : 'wfo', contract: D.CONTRACT[v.contract] ? v.contract : 'tetap', hunter: !!v.hunter, due: S.t + (v.hunter ? 0.6 : 1.5) });
    return CS.ok(`Lowongan ${D.ROLES[v.role].name} dibuka. Pelamar datang ${v.hunter ? 'hari ini' : 'dalam 1–2 hari'}.`);
  };
  P.deliver = (v) => {
    const S = CS.S, district = CS.Office.district();
    const ref = P.market(v.role, 50);
    const ratio = v.offer / ref;
    const mean = 48 + (ratio - 1) * 45 + district.talent + Math.min(8, P.support('hr') * 4) + (v.hunter ? 8 : 0) + S.level * 0.8 + (S.rep - 50) * 0.1 + (v.contract === 'magang' ? -12 : 0) + (v.mode !== 'wfo' ? 2 : 0);
    const out = [];
    for (let i = 0; i < v.count * 4 && out.length < v.count; i++) {
      const c = P.generate(v.role, { skillMean: mean, rareChance: v.hunter ? 0.07 : 0.02 });
      if (c.skill < v.minSkill || c.exp < v.minExp || c.edu < v.edu) continue;
      if (c.asked > v.offer * (c.rare ? 1.5 : 1.25)) continue;
      if (v.contract === 'magang') c.asked = Math.round(c.asked * 0.55 / 1e5) * 1e5;
      Object.assign(c, { workMode: v.mode, contract: v.contract, expires: St.day() + 10, interviewed: false, offer: v.offer, refused: 0 });
      out.push(c);
    }
    S.candidates = out.concat(S.candidates).slice(0, 40);
    CS.Progress.notify(out.some((c) => c.rare) ? '🌟' : '📨', out.length ? `${out.length} pelamar untuk ${D.ROLES[v.role].name}${out.some((c) => c.rare) ? ', termasuk talenta langka' : ''}.` : `Tidak ada pelamar ${D.ROLES[v.role].name}. Naikkan tawaran gaji atau longgarkan syarat.`, 'rekrut');
  };
  P.interview = (id) => {
    const c = CS.S.candidates.find((x) => x.id === id); if (!c || c.interviewed) return CS.fail('Sudah diwawancarai.');
    if (CS.S.cash < 300000) return CS.fail('Kas tidak cukup untuk wawancara.');
    CS.Fin.expense('rekrutmen', 300000, true); c.interviewed = true; CS.S.stats.interviews++;
    return CS.ok(`Wawancara selesai. Kepribadian ${c.name}: ${D.PERSONA[c.persona].name}.`);
  };
  P.hire = (id, offer) => {
    const S = CS.S, c = S.candidates.find((x) => x.id === id); if (!c) return CS.fail('Kandidat sudah tidak tersedia.');
    offer = Math.round(offer || c.asked);
    if (!CS.Office.fits(c.workMode)) return CS.fail('Kursi kantor penuh. Tambah lantai, pindah kantor, atau cari posisi jarak jauh.');
    const r = offer / c.asked;
    if (r < 0.97 && !(r >= 0.9 && U.chance(0.5))) {
      c.refused++;
      if (c.refused >= 2) { S.candidates = S.candidates.filter((x) => x !== c); return CS.fail(`${c.name} mundur setelah dua tawaran rendah.`); }
      return CS.fail(`${c.name} menolak. Ia meminta ${U.rp(c.asked)}.`);
    }
    S.candidates = S.candidates.filter((x) => x !== c);
    c.salary = offer; c.joined = St.day(); c.contractEnd = c.contract === 'tetap' ? 0 : St.day() + (c.contract === 'magang' ? 90 : 180);
    if (c.contract !== 'tetap') c.loyalty = U.clamp(c.loyalty - 6);
    delete c.offer; delete c.refused; delete c.expires; delete c.interviewed;
    S.staff.push(c); S.stats.hired++; if (c.rare) S.stats.rare = (S.stats.rare || 0) + 1;
    P.refreshDesks(); P.emote(c, 'senang', 'celebrate', 1.5);
    return CS.ok(`${c.name} bergabung sebagai ${St.title(c)}.`);
  };
  P.reject = (id) => { CS.S.candidates = CS.S.candidates.filter((x) => x.id !== id); return CS.ok('Lamaran ditolak.'); };
})();
