/* State permainan (seluruhnya JSON) dan pencarian dasar */
(function () {
  const { D, U } = CS;
  const St = (CS.State = {});
  CS.S = null;
  St.VERSION = 1;

  St.defaultLook = () => ({ skin: 1, face: 0, hair: 1, hairColor: 0, eyes: 0, brows: 0, nose: 0, mouth: 0, glasses: 0, beard: 0, body: 1, height: 1, shoes: 0, shoeColor: 0, outfit: 'formal', acc: 'watch', hijab: 0 });

  St.create = function (o = {}) {
    const ind = D.IND[o.industry] || D.IND.agency;
    const S = (CS.S = {
      v: St.VERSION, createdAt: Date.now(), t: 0, speed: 1, tutorial: false,
      company: { name: o.name || 'Nusantara Karya', slogan: o.slogan || 'Tumbuh bersama', industry: ind.id, color: o.color || D.COLORS[0], shape: o.shape || 'hex', icon: o.icon || '▲', founded: 2026 },
      ceo: { id: 'ceo', isCEO: true, name: o.ceoName || 'CEO', gender: 'L', look: Object.assign(St.defaultLook(), o.look), skill: 60, exp: 3, level: 1, xp: 0, mood: 80, stamina: 100, stress: 15, loyalty: 100, salary: 0, status: 'kerja', statusDays: 0, role: ind.roleIds[0], dept: 'produksi', persona: 'ambisius', tree: { spesialis: 0, kolaborator: 0, tangguh: 0 }, sp: 0, workMode: 'wfo', rare: null },
      cash: ind.capital, capitalIn: ind.capital, gems: 20, level: 1, rep: 45, totalRev: 0,
      office: { type: 'cowork', lot: 'P1', owned: false, floors: 1, furniture: 1, layout: 'open', facilities: {}, cond: 92, book: 0, equip: 0 },
      site: null,
      staff: [], candidates: [], vacancies: [],
      ops: { price: 'standar', hours: 8, marketing: 0 },
      backlog: 1, market: { idx: 1, boosts: [], hist: [] },
      fin: { today: {}, flow: {}, days: [], months: [], recv: [], pay: {}, loans: [], crisis: 0, month: {}, monthFlow: {} },
      competitors: D.COMPETITORS[ind.id].map((n, i) => ({ name: n, rev: Math.round(ind.price * 30 * (4 + i * 7)), rep: 55 + i * 9, growth: 0.002 + i * 0.0006 })),
      decisions: [], notifs: [], ach: {}, items: {}, decor: {},
      stats: { hired: 0, fired: 0, resigned: 0, trained: 0, burnouts: 0, interviews: 0, loansPaid: 0, jobs: 0, lost: 0, profitMonths: 0 },
      settings: { labels: true, effects: true, autoPause: false },
      view: { scene: 'office', floor: 0 }, last: { demand: 0, capacity: 0, done: 0, revenue: 0, profit: 0 },
    });
    CS.People.refreshDesks();
    CS.Progress.notify('👋', `${S.company.name} resmi berdiri. Rekrut karyawan pertama Anda di menu Tim.`, 'tim');
    return S;
  };

  St.day = () => Math.floor(CS.S.t) + 1;
  St.dom = (day = St.day()) => ((day - 1) % D.DAYS_PER_MONTH) + 1;
  St.month = (day = St.day()) => Math.floor((day - 1) / D.DAYS_PER_MONTH) + 1;
  St.dateLabel = (day = St.day()) => { const m = St.month(day) - 1; return `Th ${Math.floor(m / 12) + 1} · Bln ${(m % 12) + 1} · Hr ${St.dom(day)}`; };
  /** jam kerja visual: satu hari permainan memetakan 07.00–21.00 */
  St.hour = () => 7 + (CS.S.t % 1) * 14;
  St.industry = () => D.IND[CS.S.company.industry];
  St.person = (id) => (id === 'ceo' ? CS.S.ceo : CS.S.staff.find((p) => p.id === id));
  St.people = () => [CS.S.ceo, ...CS.S.staff];
  St.role = (p) => D.ROLES[p.role];
  St.title = (p) => (p.isCEO ? 'Chief Executive Officer' : `${D.RANKS[p.rank]} ${D.ROLES[p.role].name}`);
})();
