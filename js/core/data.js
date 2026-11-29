/* Data statis: industri, profesi, kantor, wilayah, tampilan karakter, ekonomi */
(function () {
  const D = (CS.D = {});
  const jt = 1e6, M = 1e9;
  D.DAYS_PER_MONTH = 30;
  D.SECONDS_PER_DAY = 16;

  /* role: [id, nama, tipe, gaji dasar (skill 50), seragam] */
  const R = (id, name, type, pay, outfit) => ({ id, name, type, pay: pay * jt, outfit });
  D.ROLES = {};
  const common = [
    R('sales', 'Sales Executive', 'sales', 5.5, 'office'), R('mkt', 'Digital Marketer', 'mkt', 6, 'marketing'),
    R('hr', 'HR Officer', 'hr', 6, 'office'), R('fin', 'Finance Staff', 'fin', 6.5, 'office'),
    R('mgr', 'Team Leader', 'mgr', 11, 'director'), R('clean', 'Office Boy / Girl', 'clean', 3, 'cleaner'),
    R('sec', 'Security', 'sec', 3.5, 'security'),
  ];
  const IND = [
    { id: 'agency', name: 'Agency Digital & Kreatif', ico: '🎬', capital: 150 * jt, diff: 1, risk: 1, profit: 2, price: 640000, cogs: 0.1, server: 0, demand: 2.2, repPull: 1, vol: 0.004, multiple: 4, work: 'proyek klien', fac: 'studio',
      services: 'Produksi konten AI, pemasaran digital, video, media sosial, influencer, performance marketing, konsultasi brand, live streaming.',
      roles: [R('prompt', 'AI Prompt Engineer', 'prod', 7, 'casualmod'), R('creator', 'Short-form Content Creator', 'prod', 5.5, 'marketing'), R('editor', 'Video Editor', 'prod', 5.5, 'casualmod'), R('live', 'Live Stream Producer', 'prod', 6, 'marketing'), R('kol', 'KOL / Influencer Specialist', 'prod', 6, 'marketing'), R('perf', 'Performance Marketing Specialist', 'prod', 7, 'casualmod'), R('ae', 'Account Executive', 'sales', 6.5, 'office')] },
    { id: 'tambang', name: 'Pertambangan', ico: '⛏️', capital: 800 * jt, diff: 3, risk: 3, profit: 3, price: 1350000, cogs: 0.32, server: 0, demand: 3, repPull: 0.8, vol: 0.016, multiple: 5, work: 'pesanan mineral', fac: 'tambang',
      services: 'Eksplorasi, survei geologi, perizinan, alat berat, pengolahan dan penjualan mineral, lingkungan dan keselamatan kerja.',
      roles: [R('metal', 'Insinyur Metalurgi', 'prod', 12, 'miner'), R('planner', 'Mine Planner', 'prod', 11, 'miner'), R('geo', 'Geologist', 'prod', 11, 'miner'), R('esg', 'ESG Specialist', 'risk', 10, 'engineer'), R('hse', 'HSE Officer', 'risk', 9, 'miner')] },
    { id: 'fintech', name: 'Fintech', ico: '💳', capital: 550 * jt, diff: 3, risk: 3, profit: 3, price: 1000000, cogs: 0.1, server: 1.4 * jt, demand: 2.4, repPull: 1.25, vol: 0.008, multiple: 8, work: 'transaksi dan layanan', fac: 'datacenter',
      services: 'Pembayaran digital, credit scoring, analisis risiko, deteksi fraud, keamanan siber, pinjaman digital, verifikasi pelanggan.',
      roles: [R('dev', 'Software Developer', 'prod', 11, 'casualmod'), R('credit', 'Credit Scoring Risk Analyst', 'prod', 11, 'office'), R('cyber', 'Cyber Security Analyst', 'risk', 12, 'casualmod'), R('fraud', 'Fraud Analytics Specialist', 'risk', 11, 'office'), R('pm', 'Product Manager', 'mgr', 15, 'casualmod')] },
    { id: 'logistik', name: 'Logistik', ico: '🚚', capital: 450 * jt, diff: 2, risk: 2, profit: 2, price: 880000, cogs: 0.28, server: 0, demand: 2.8, repPull: 0.9, vol: 0.007, multiple: 5, work: 'order pengiriman', fac: 'gudang',
      services: 'Gudang, armada, pengiriman, rute, rantai pasok, otomasi gudang.',
      roles: [R('ldata', 'Logistics Data Analyst', 'prod', 8, 'office'), R('route', 'Route Optimizer', 'prod', 7, 'casualmod'), R('auto', 'Warehouse Automation Engineer', 'prod', 9, 'engineer'), R('supply', 'Supply Chain Planner', 'prod', 7.5, 'engineer'), R('fleet', 'Fleet Manager', 'mgr', 11, 'engineer')] },
    { id: 'isp', name: 'Internet Service Provider', ico: '📡', capital: 600 * jt, diff: 2, risk: 2, profit: 2, price: 920000, cogs: 0.2, server: 0.4 * jt, demand: 2.8, repPull: 1, vol: 0.003, multiple: 6, work: 'pemasangan dan layanan pelanggan', fac: 'noc',
      services: 'Jaringan fiber optik, menara, paket internet, backbone, network operation center.',
      roles: [R('neteng', 'Network Engineer', 'prod', 8.5, 'technician'), R('netarch', 'Network Architect', 'prod', 12, 'casualmod'), R('fiber', 'Fiber Optic Technician', 'prod', 6, 'technician'), R('noc', 'NOC Engineer', 'prod', 8, 'technician'), R('rf', 'Radio Frequency Engineer', 'prod', 9, 'technician')] },
    { id: 'social', name: 'Aplikasi Media Sosial', ico: '📱', capital: 400 * jt, diff: 3, risk: 2, profit: 3, price: 940000, cogs: 0.08, server: 2 * jt, demand: 2, repPull: 1.5, vol: 0.012, multiple: 10, work: 'pengguna dan iklan', fac: 'datacenter',
      services: 'Pengembangan aplikasi, rekomendasi, moderasi konten, iklan, ekosistem kreator, server, akuisisi pengguna.',
      roles: [R('algo', 'Algorithm / Recommendation Engineer', 'prod', 13, 'casualmod'), R('uiux', 'UI/UX Designer', 'prod', 8.5, 'marketing'), R('ds', 'Data Scientist', 'prod', 12, 'casualmod'), R('modpol', 'Content Moderation Policy Manager', 'risk', 10, 'office'), R('devops', 'DevOps Engineer', 'prod', 11, 'casualmod')] },
  ];
  D.INDUSTRIES = IND;
  D.IND = {};
  IND.forEach((x) => { D.IND[x.id] = x; x.roles.concat(common).forEach((r) => { D.ROLES[r.id] = r; }); x.roleIds = x.roles.concat(common).map((r) => r.id); });

  D.DEPTS = { produksi: 'Operasional Inti', penjualan: 'Penjualan', pemasaran: 'Pemasaran', sdm: 'SDM', keuangan: 'Keuangan', manajemen: 'Manajemen', kepatuhan: 'Risiko & Kepatuhan', umum: 'Umum' };
  D.TYPE_DEPT = { prod: 'produksi', sales: 'penjualan', mkt: 'pemasaran', hr: 'sdm', fin: 'keuangan', mgr: 'manajemen', risk: 'kepatuhan', clean: 'umum', sec: 'umum' };
  D.DEPT_TYPE = { produksi: 'prod', penjualan: 'sales', pemasaran: 'mkt', sdm: 'hr', keuangan: 'fin', manajemen: 'mgr', kepatuhan: 'risk', umum: 'clean' };
  D.TYPE_INFO = { prod: 'Mengerjakan pekerjaan yang menghasilkan pendapatan', sales: 'Menambah pekerjaan masuk', mkt: 'Membuat anggaran pemasaran lebih efektif', hr: 'Menjaga mood, loyalitas, dan kualitas pelamar', fin: 'Menghemat pajak dan bunga, mempercepat penagihan', mgr: 'Menaikkan produktivitas tim (1 per 8 orang)', risk: 'Mencegah kejadian buruk', clean: 'Menjaga kondisi dan kenyamanan kantor', sec: 'Mencegah pencurian dan insiden' };
  D.RANKS = ['Junior', 'Staff', 'Senior', 'Lead', 'Manager', 'Director'];
  D.EDU = ['SMA/SMK', 'D3', 'S1', 'S2', 'S3'];
  D.CONTRACT = { tetap: 'Karyawan tetap', kontrak: 'Kontrak 6 bulan', magang: 'Magang 3 bulan' };
  D.WORKMODE = { wfo: 'Di kantor', hybrid: 'Hybrid', remote: 'Jarak jauh' };
  D.PERSONA = { ambisius: { name: 'Ambisius', note: 'Cepat berkembang, mudah pindah' }, setia: { name: 'Setia', note: 'Loyalitas stabil' }, kreatif: { name: 'Kreatif', note: 'Output +5%, mudah stres' }, teliti: { name: 'Teliti', note: 'Mutu tinggi, sedikit lambat' }, santai: { name: 'Santai', note: 'Tahan stres, output -5%' }, supel: { name: 'Supel', note: 'Menaikkan kekompakan tim' } };
  D.TREE = { spesialis: { name: 'Spesialis', note: '+5% output per tingkat' }, kolaborator: { name: 'Kolaborator', note: '+2% produktivitas seluruh tim per tingkat (maks. 12%)' }, tangguh: { name: 'Tangguh', note: '−15% stres per tingkat' } };
  D.NAMES_M = ['Andi', 'Budi', 'Rizky', 'Dimas', 'Fajar', 'Bagus', 'Yoga', 'Hendra', 'Arif', 'Made', 'Rudi', 'Ilham', 'Reza', 'Galih', 'Tono', 'Kevin', 'Samuel', 'Daniel', 'Ahmad', 'Wayan', 'Yohanes', 'Raka', 'Aldi', 'Farhan'];
  D.NAMES_F = ['Sari', 'Dewi', 'Putri', 'Ayu', 'Nadia', 'Rina', 'Maya', 'Intan', 'Lestari', 'Citra', 'Anisa', 'Fitri', 'Grace', 'Ketut', 'Tiara', 'Wulan', 'Salsa', 'Melati', 'Clara', 'Nur', 'Dian', 'Vania', 'Kirana', 'Yuni'];
  D.NAMES_L = ['Pratama', 'Saputra', 'Wijaya', 'Santoso', 'Hidayat', 'Lestari', 'Siregar', 'Nasution', 'Kusuma', 'Halim', 'Permana', 'Maharani', 'Simanjuntak', 'Anggraini', 'Firmansyah', 'Tanjung', 'Wibowo', 'Hartono', 'Sitompul', 'Ramadhan'];

  /* kantor: kapasitas per lantai, sewa & harga per lantai */
  const O = (id, name, cap, floors, rent, buy, elec, net, ops, comfort, level) => ({ id, name, cap, floors, rent: rent * jt, buy: buy && buy * jt, elec: elec * jt, net: net * jt, ops: ops * jt, comfort, level });
  D.OFFICES = [
    O('cowork', 'Coworking Space', 4, 1, 3.5, null, 0, 0, 0.3, 52, 1),
    O('ruko', 'Kantor Kecil (Ruko)', 8, 3, 7, 600, 1.1, 0.6, 0.8, 55, 2),
    O('unit', 'Office Unit', 14, 4, 18, 1700, 2.5, 1.2, 1.8, 62, 3),
    O('gedung', 'Gedung Perkantoran', 20, 8, 38, 4200, 5, 2.2, 4, 68, 4),
    O('hq', 'Corporate Headquarters', 40, 12, 90, 11000, 11, 4.5, 9, 75, 6),
    O('tower', 'Business Tower', 60, 24, 170, 22000, 18, 7, 15, 82, 8),
  ];
  D.OFFICE = Object.fromEntries(D.OFFICES.map((o) => [o.id, o]));
  D.FURNITURE = [null, { name: 'Meja dasar', cost: 0, comfort: 0 }, { name: 'Ergonomis', cost: 2.5 * jt, comfort: 9 }, { name: 'Eksekutif', cost: 6 * jt, comfort: 18 }];
  D.LAYOUTS = { open: { name: 'Open space', cap: 1, comfort: -3, team: 0.03, stress: 0.2, note: 'Muat penuh, kompak, agak bising' }, kubikel: { name: 'Kubikel', cap: 0.9, comfort: 4, team: -0.01, stress: -0.3, note: 'Kapasitas 90%, lebih tenang' }, hybrid: { name: 'Zona fleksibel', cap: 0.8, comfort: 10, team: 0.01, stress: -0.5, note: 'Kapasitas 80%, paling nyaman' } };
  D.FACILITIES = {
    pantry: { name: 'Pantry & kopi', ico: '☕', cost: 12 * jt, upkeep: 0.8 * jt, note: 'Mood +4, stamina pulih lebih cepat' },
    meeting: { name: 'Ruang meeting', ico: '🗓️', cost: 20 * jt, upkeep: 0.4 * jt, note: 'Kekompakan tim +5%' },
    lounge: { name: 'Ruang istirahat', ico: '🛋️', cost: 28 * jt, upkeep: 0.7 * jt, note: 'Stres turun, pemulihan burnout 2× lebih cepat' },
    internet: { name: 'Internet dedicated', ico: '📶', cost: 15 * jt, upkeep: 1.5 * jt, note: 'Produktivitas +4%' },
    gym: { name: 'Gym kantor', ico: '🏋️', cost: 60 * jt, upkeep: 2 * jt, note: 'Stamina dan mood naik' },
    server: { name: 'Ruang server', ico: '🖥️', cost: 80 * jt, upkeep: 1.5 * jt, note: 'Biaya server −20%' },
  };
  /* fasilitas industri: wajib = tanpa gedung ini produksi hanya 50% */
  D.SITES = {
    studio: { name: 'Studio Konten', ico: '🎥', required: false, bonus: 0.12, rent: 7, buy: 380, art: 'studio' },
    tambang: { name: 'Lokasi Tambang', ico: '⛰️', required: true, bonus: 0, rent: 22, buy: 1400, art: 'mine' },
    gudang: { name: 'Gudang Distribusi', ico: '🏭', required: true, bonus: 0, rent: 12, buy: 700, art: 'warehouse' },
    noc: { name: 'Menara & NOC', ico: '🗼', required: true, bonus: 0, rent: 14, buy: 850, art: 'tower' },
    datacenter: { name: 'Data Center', ico: '🗄️', required: false, bonus: 0.1, rent: 16, buy: 1100, art: 'datacenter' },
  };
  Object.values(D.SITES).forEach((s) => { s.rent *= jt; s.buy *= jt; });
  D.SITE_LEVEL = [null, { cap: 8, mult: 1 }, { cap: 25, mult: 2.4 }, { cap: 90, mult: 6 }];

  D.DISTRICTS = {
    pinggiran: { name: 'Pinggiran Kota', rent: 0.75, demand: 0.92, talent: -4, level: 1, color: '#9bc98a' },
    pusat: { name: 'Pusat Kota', rent: 1, demand: 1, talent: 0, level: 1, color: '#b9c3cf' },
    industri: { name: 'Kawasan Industri', rent: 0.85, demand: 1, talent: -2, level: 1, color: '#cbbd9c' },
    cbd: { name: 'Distrik Bisnis (CBD)', rent: 1.6, demand: 1.18, talent: 6, level: 4, color: '#a9b6d4' },
  };
  D.PRICING = { hemat: { name: 'Hemat', price: 0.85, demand: 1.3, need: 0 }, standar: { name: 'Standar', price: 1, demand: 1, need: 45 }, premium: { name: 'Premium', price: 1.25, demand: 0.7, need: 68 } };
  D.LEVEL_REV = [0, 0, 100 * jt, 350 * jt, 1.2 * M, 4 * M, 12 * M, 35 * M, 100 * M, 300 * M];
  D.LOANS = [
    { id: 'kur', name: 'Kredit Usaha Mikro', rate: 0.07, months: 12, max: () => 100 * jt },
    { id: 'modal', name: 'Kredit Modal Kerja', rate: 0.13, months: 24, max: (v) => Math.max(200 * jt, v * 0.35) },
    { id: 'cepat', name: 'Dana Talangan Cepat', rate: 0.26, months: 6, max: (v) => Math.max(75 * jt, v * 0.1) },
  ];
  D.COMPETITORS = { agency: ['Kreasi Nusa', 'Pixel Rimba', 'Gema Media'], tambang: ['Bumi Perkasa', 'Mineral Timur', 'Karst Resources'], fintech: ['DanaKilat', 'Sakupay', 'Arta Digital'], logistik: ['Kirim Cepat', 'Samudra Cargo', 'Roda Lintas'], isp: ['NetNusa', 'SinyalKita', 'Fiber Jaya'], social: ['Ngobrol.id', 'Kawanku', 'Cerita App'] };

  /* ---------- tampilan karakter ---------- */
  D.LOOK = {
    skin: ['#ffe0c7', '#f6c7a0', '#e5a878', '#c98a5c', '#a56b45', '#70462f'],
    hairColor: ['#1d1512', '#3b2517', '#6b4023', '#a5682c', '#d9a441', '#8e2f2a', '#5a5f6b', '#2c5f8a'],
    face: ['Bulat', 'Oval', 'Kotak', 'Hati'], hair: ['Pendek rapi', 'Belah samping', 'Jambul', 'Keriting', 'Cepak', 'Bob', 'Panjang', 'Kuncir', 'Sanggul', 'Hijab', 'Plontos', 'Gelombang'],
    eyes: ['Bulat', 'Almond', 'Besar', 'Sipit'], brows: ['Natural', 'Tebal', 'Tipis', 'Tegas'], nose: ['Mungil', 'Bulat', 'Mancung'], mouth: ['Biasa', 'Lebar', 'Mungil'],
    glasses: ['Tanpa', 'Bulat', 'Kotak', 'Hitam'], beard: ['Tanpa', 'Kumis', 'Janggut tipis', 'Brewok'], body: ['Ramping', 'Sedang', 'Berisi'], height: ['Mungil', 'Sedang', 'Tinggi'],
    shoes: ['Pantofel', 'Sneakers', 'Boot'], shoeColor: ['#23272e', '#f4f4f2', '#8a5a2e'],
    hijabColor: ['#2f6f62', '#7b3f61', '#27406b', '#b5833a', '#4a4f5c', '#c86b6b'],
  };
  /* outfit: jaket/atasan, dalaman, celana, gaya */
  const F = (name, top, inner, pants, style, extra) => Object.assign({ name, top, inner, pants, style }, extra);
  D.OUTFITS = {
    casual: F('Casual CEO', '#3d7fc9', '#ffffff', '#3a4654', 'tee'), formal: F('Formal Business Suit', '#1f2a44', '#ffffff', '#1f2a44', 'suit', { tie: '#c9a227' }),
    startup: F('Startup Founder', '#5b6577', '#f2c14e', '#2f3d55', 'hoodie'), street: F('Streetwear CEO', '#17191d', '#e8554e', '#55606e', 'jacket'),
    luxury: F('Luxury Executive', '#5a1f35', '#f6e7c8', '#2a1620', 'suit', { tie: '#e0b84a', pin: '#ffd76a' }), tech: F('Tech Founder', '#14161a', '#14161a', '#3c4a63', 'turtle'),
    miningx: F('Mining Executive', '#41607a', '#dfe7ee', '#394453', 'vest', { vest: '#e9892b', helmet: '#f3f4f6' }), director: F('Corporate Director', '#e9eef5', '#ffffff', '#27324a', 'waist', { vest: '#33415e', tie: '#8b2d3a' }),
    office: F('Kemeja kantor', '#8db8e8', '#ffffff', '#34405a', 'shirt'), casualmod: F('Casual modern', '#2f9e8f', '#f4f4f2', '#46505f', 'hoodie'),
    marketing: F('Kreatif', '#e56a8d', '#ffe27a', '#3d4b78', 'jacket'), engineer: F('Seragam teknik', '#2f5f8f', '#d9e6f2', '#2b394d', 'shirt', { pocket: true }),
    security: F('Seragam keamanan', '#232f4a', '#cfd8e8', '#1a2236', 'shirt', { cap: '#1a2236', pin: '#ffd76a' }), miner: F('APD tambang', '#35506b', '#dfe7ee', '#3b4048', 'vest', { vest: '#f28c28', helmet: '#f6c32c' }),
    technician: F('Teknisi jaringan', '#3b3f46', '#e8eef5', '#2d333d', 'vest', { vest: '#25a37a', cap: '#25a37a', belt: true }), cleaner: F('Seragam kebersihan', '#2aa39a', '#ffffff', '#2f5c63', 'shirt', { apron: '#e8f6f3' }),
    /* premium (CEO Gems) */
    batik: F('Batik Nusantara', '#6a3b1c', '#e7c07a', '#2c241e', 'batik', { gem: 40 }), goldsuit: F('Golden Boardroom', '#c79a2e', '#1b1b1b', '#26221a', 'suit', { tie: '#1b1b1b', pin: '#fff3b0', gem: 120, shine: true }),
    neon: F('Neon Streetwear', '#171a2b', '#4ef0d0', '#262a44', 'jacket', { trim: '#ff4fb0', gem: 60 }), space: F('Space Founder', '#e8edf4', '#4aa8ff', '#c4ced9', 'turtle', { trim: '#ff8a3d', gem: 90 }),
    /* karakter langka */
    r_legend: F('Legendary CEO', '#111522', '#f4d675', '#111522', 'suit', { tie: '#f4d675', pin: '#fff' , trim: '#f4d675'}), r_genius: F('Corporate Genius', '#27465f', '#fff', '#1d2f40', 'waist', { vest: '#7fd0e8', tie: '#1d2f40' }),
    r_vision: F('Tech Visionary', '#2a1d4d', '#9d7bff', '#1c1633', 'turtle', { trim: '#9d7bff' }), r_shark: F('Business Shark', '#4a5568', '#fff', '#2d3748', 'suit', { tie: '#c53030' }),
    r_miner: F('Mining Expert', '#5a4632', '#e8dcc8', '#3d3226', 'vest', { vest: '#d9a21b', helmet: '#d9a21b' }), r_fin: F('Financial Master', '#0f3d33', '#f2efe2', '#0b2a23', 'suit', { tie: '#d4b24c', pin: '#d4b24c' }),
    r_founder: F('Startup Founder Langka', '#ff6b4a', '#fff1c9', '#2d3550', 'hoodie', { trim: '#ffd76a' }),
  };
  D.CEO_OUTFITS = ['casual', 'formal', 'startup', 'street', 'luxury', 'tech', 'miningx', 'director'];
  D.PREMIUM_OUTFITS = ['batik', 'goldsuit', 'neon', 'space'];
  D.ACCESSORIES = { none: { name: 'Tanpa' }, watch: { name: 'Jam tangan' }, idcard: { name: 'Kartu identitas' }, headset: { name: 'Headset' }, cap: { name: 'Topi' }, earring: { name: 'Anting' }, goldwatch: { name: 'Jam emas', gem: 25 }, goldphones: { name: 'Headphone emas', gem: 35 }, crown: { name: 'Mahkota mini', gem: 50 }, shades: { name: 'Kacamata hitam emas', gem: 30 } };
  D.RARE = {
    legend: { name: 'Legendary CEO', outfit: 'r_legend', acc: 'goldwatch', aura: '244,214,117', types: ['mgr'] },
    genius: { name: 'Corporate Genius', outfit: 'r_genius', acc: 'idcard', aura: '127,208,232', types: ['hr', 'mgr', 'fin'] },
    vision: { name: 'Tech Visionary', outfit: 'r_vision', acc: 'goldphones', aura: '157,123,255', types: ['prod'] },
    shark: { name: 'Business Shark', outfit: 'r_shark', acc: 'watch', aura: '230,90,90', types: ['sales', 'mkt'] },
    miner: { name: 'Mining Expert', outfit: 'r_miner', acc: 'none', aura: '240,180,40', types: ['prod', 'risk'], ind: 'tambang' },
    finance: { name: 'Financial Master', outfit: 'r_fin', acc: 'goldwatch', aura: '212,178,76', types: ['fin'] },
    founder: { name: 'Startup Founder', outfit: 'r_founder', acc: 'headset', aura: '255,130,90', types: ['prod', 'sales', 'mkt'] },
  };
  D.EXPR = { senang: 'Senang', sedih: 'Sedih', marah: 'Marah', bingung: 'Bingung', terkejut: 'Terkejut', mengantuk: 'Mengantuk', stres: 'Stres', percaya: 'Percaya diri', tertawa: 'Tertawa', kecewa: 'Kecewa' };
  D.ANIMS = { idle: 'Santai', walk: 'Berjalan', run: 'Berlari', sit: 'Duduk', type: 'Mengetik', work: 'Bekerja', talk: 'Mengobrol', coffee: 'Minum kopi', phone: 'Memakai ponsel', meeting: 'Rapat', celebrate: 'Merayakan', sleep: 'Tidur', think: 'Berpikir' };
  D.DECOR = { gold: { name: 'Aksen emas kantor', gem: 60 }, garden: { name: 'Sudut taman dalam ruang', gem: 40 }, neonsign: { name: 'Papan neon logo', gem: 45 } };
  D.LOGO_SHAPES = ['circle', 'square', 'hex', 'shield', 'diamond'];
  D.LOGO_ICONS = ['▲', '★', '◆', '⚡', '∞', '✦', '●', '♛'];
  D.COLORS = ['#0f9d7a', '#1d4ed8', '#c9a227', '#b3382c', '#7c3aed', '#0e7490', '#db2777', '#334155'];
})();

/* Kavling kota: grid 5×4 blok */
(function () {
  const City = (CS.City = CS.City || {});
  const L = (id, c, r, d, kind, extra) => Object.assign({ id, c, r, d, kind, x: c * 9, y: r * 9, w: 7, h: 7 }, extra);
  City.LOTS = [
    L('P1', 0, 0, 'pinggiran', 'office'), L('N1', 1, 0, 'pinggiran', 'homes'), L('U1', 2, 0, 'pusat', 'office'), L('C1', 3, 0, 'cbd', 'office'), L('K1', 4, 0, 'cbd', 'rival', { rival: 0 }),
    L('N2', 0, 1, 'pinggiran', 'homes'), L('P2', 1, 1, 'pinggiran', 'office'), L('U2', 2, 1, 'pusat', 'office'), L('K2', 3, 1, 'cbd', 'rival', { rival: 1 }), L('C2', 4, 1, 'cbd', 'office'),
    L('P3', 0, 2, 'pinggiran', 'office'), L('N3', 1, 2, 'pusat', 'shops'), L('T1', 2, 2, 'pusat', 'park'), L('U3', 3, 2, 'pusat', 'office'), L('K3', 4, 2, 'pusat', 'rival', { rival: 2 }),
    L('I1', 0, 3, 'industri', 'office'), L('S1', 1, 3, 'industri', 'site'), L('I2', 2, 3, 'industri', 'office'), L('N4', 3, 3, 'industri', 'factory'), L('N5', 4, 3, 'industri', 'factory'),
  ];
  City.LOT = Object.fromEntries(City.LOTS.map((l) => [l.id, l]));
})();
