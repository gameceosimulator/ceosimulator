/* Primitif gambar isometrik (dipakai ulang dari Juragan Kos) */
(function () {
  const I = (CS.Iso = {});
  const HW = 24, HH = 12;
  I.HW = HW; I.HH = HH;
  I.x = (gx, gy) => (gx - gy) * HW;
  I.y = (gx, gy, z = 0) => (gx + gy) * HH - z;
  I.pt = (gx, gy, z = 0) => [(gx - gy) * HW, (gx + gy) * HH - z];

  const cache = new Map();
  /** Terangkan (f>1) atau gelapkan (f<1) warna hex */
  I.shade = function (hex, f) {
    const key = hex + f;
    let v = cache.get(key);
    if (v) return v;
    const n = parseInt(hex.slice(1), 16);
    const ch = (s) => {
      const c = (n >> s) & 255;
      return Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1));
    };
    v = `rgb(${ch(16)},${ch(8)},${ch(0)})`;
    cache.set(key, v);
    return v;
  };

  I.poly = function (c, pts, fill, stroke, lw) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  };
  I.line = function (c, a, b, color, lw = 1) {
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
    c.strokeStyle = color; c.lineWidth = lw; c.stroke();
  };
  /** Bidang datar pada ketinggian z */
  I.tile = (c, x, y, w, d, fill, z = 0, stroke) => I.poly(c, [I.pt(x, y, z), I.pt(x + w, y, z), I.pt(x + w, y + d, z), I.pt(x, y + d, z)], fill, stroke);
  /** Dinding pada bidang y tetap (menghadap kiri-bawah) */
  I.wallL = (c, x0, x1, y, z0, z1, fill) => I.poly(c, [I.pt(x0, y, z0), I.pt(x1, y, z0), I.pt(x1, y, z1), I.pt(x0, y, z1)], fill);
  /** Dinding pada bidang x tetap (menghadap kanan-bawah) */
  I.wallR = (c, x, y0, y1, z0, z1, fill) => I.poly(c, [I.pt(x, y0, z0), I.pt(x, y1, z0), I.pt(x, y1, z1), I.pt(x, y0, z1)], fill);

  I.box = function (c, x, y, z, w, d, h, color, top) {
    I.wallL(c, x, x + w, y + d, z, z + h, I.shade(color, 0.9));
    I.wallR(c, x + w, y, y + d, z, z + h, I.shade(color, 0.74));
    I.tile(c, x, y, w, d, top || I.shade(color, 1.12), z + h);
  };
  /** Atap pelana (bubungan sejajar sumbu x) */
  I.gable = function (c, x, y, z, w, d, h, color, wall) {
    const o = 0.18;
    const a = I.pt(x - o, y - o, z), b = I.pt(x + w + o, y - o, z), cc = I.pt(x + w + o, y + d + o, z), dd = I.pt(x - o, y + d + o, z);
    const r1 = I.pt(x - o, y + d / 2, z + h), r2 = I.pt(x + w + o, y + d / 2, z + h);
    I.poly(c, [a, b, r2, r1], I.shade(color, 0.78));
    I.poly(c, [I.pt(x + w, y, z), I.pt(x + w, y + d, z), I.pt(x + w, y + d / 2, z + h - 2)], I.shade(wall || color, 0.7));
    I.poly(c, [dd, cc, r2, r1], color);
    I.line(c, r1, r2, I.shade(color, 1.25), 1.4);
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      I.line(c, [dd[0] + (r1[0] - dd[0]) * t, dd[1] + (r1[1] - dd[1]) * t], [cc[0] + (r2[0] - cc[0]) * t, cc[1] + (r2[1] - cc[1]) * t], I.shade(color, 0.88), 0.7);
    }
  };

  I.ellipse = function (c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill; c.fill();
  };
  I.shadow = (c, gx, gy, r = 8) => { const p = I.pt(gx, gy); I.ellipse(c, p[0], p[1], r, r * 0.45, 'rgba(20,45,30,.18)'); };

  I.tree = function (c, gx, gy, s = 1, v = 0, sway = 0) {
    const [x, y] = I.pt(gx, gy);
    I.ellipse(c, x, y, 9 * s, 4.5 * s, 'rgba(20,45,30,.2)');
    if (v === 2) { // palem
      c.strokeStyle = '#9a7448'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4 * s, y - 14 * s, x + 2 * s + sway, y - 30 * s); c.stroke();
      const tx = x + 2 * s + sway, ty = y - 30 * s;
      [[-14, 3], [-9, -8], [3, -10], [13, -3], [10, 7]].forEach(([dx, dy], i) => I.poly(c, [[tx, ty], [tx + dx * s * 0.5, ty + dy * s * 0.5 - 4 * s], [tx + dx * s, ty + dy * s], [tx + dx * s * 0.45, ty + dy * s * 0.45 + 2 * s]], i % 2 ? '#4f9a58' : '#5fb064'));
      return;
    }
    c.fillStyle = '#8c6a45'; c.fillRect(x - 1.5 * s, y - 10 * s, 3 * s, 10 * s);
    if (v === 1) { // cemara
      for (let i = 0; i < 3; i++) {
        const w = (11 - i * 2.6) * s, by = y - (7 + i * 7) * s;
        I.poly(c, [[x - w, by], [x, by + 3 * s], [x + sway * 0.3 * i, by - 12 * s]], '#4c8a5e');
        I.poly(c, [[x, by + 3 * s], [x + w, by], [x + sway * 0.3 * i, by - 12 * s]], '#3b714c');
      }
      return;
    }
    const cx = x + sway, cy = y - 18 * s, r = 10.5 * s;
    I.poly(c, [[cx - r, cy], [cx - r * 0.55, cy - r * 0.8], [cx + r * 0.3, cy - r], [cx + r, cy - r * 0.2], [cx + r * 0.7, cy + r * 0.65], [cx - r * 0.35, cy + r * 0.8]], v === 3 ? '#e58aa0' : '#72b567');
    I.poly(c, [[cx + r * 0.3, cy - r], [cx + r, cy - r * 0.2], [cx + r * 0.7, cy + r * 0.65], [cx - r * 0.35, cy + r * 0.8], [cx + r * 0.05, cy]], v === 3 ? '#cf6c86' : '#589c54');
    I.poly(c, [[cx - r * 0.55, cy - r * 0.8], [cx + r * 0.3, cy - r], [cx + r * 0.05, cy - r * 0.15], [cx - r * 0.6, cy - r * 0.1]], v === 3 ? '#f3a9ba' : '#8cc878');
  };

  I.bush = function (c, gx, gy, color = '#5fa85c', r = 5) {
    const [x, y] = I.pt(gx, gy);
    I.ellipse(c, x, y - r * 0.5, r, r * 0.75, color);
    I.ellipse(c, x - r * 0.35, y - r * 0.75, r * 0.5, r * 0.4, I.shade('#8ccb7c', 1));
  };

  I.bubble = function (c, x, y, text) {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill();
    I.poly(c, [[x - 3, y + 5], [x + 1, y + 6.5], [x - 2.5, y + 10]], '#fff');
    c.font = '8.5px system-ui, "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#222';
    c.fillText(text, x, y + 0.5);
  };

  /** Kendaraan searah sumbu x atau y */
  I.vehicle = function (c, gx, gy, axis, kind, color) {
    const along = axis === 'x';
    const dims = kind === 'truck' ? [1.7, 0.74, 13] : [1.15, 0.64, 8];
    const w = along ? dims[0] : dims[1], d = along ? dims[1] : dims[0];
    const x = gx - w / 2, y = gy - d / 2;
    I.tile(c, x - 0.05, y + 0.03, w + 0.14, d + 0.1, 'rgba(10,20,40,.22)');
    const wheel = (u, v) => { const p = I.pt(x + w * u, y + d * v, 2.5); I.ellipse(c, p[0], p[1], 2.8, 3, '#1d2127'); };
    I.box(c, x, y, 2.5, w, d, dims[2], color);
    const cx = x + (along ? w * 0.2 : w * 0.06), cy = y + (along ? d * 0.06 : d * 0.2), cw = along ? w * 0.56 : w * 0.88, cd = along ? d * 0.88 : d * 0.56;
    I.box(c, cx, cy, 2.5 + dims[2], cw, cd, 6, '#bfe3ef', I.shade(color, 1.08));
    if (along) { wheel(0.2, 1); wheel(0.8, 1); wheel(1, 0.8); } else { wheel(1, 0.2); wheel(1, 0.8); wheel(0.8, 1); }
  };
})();
