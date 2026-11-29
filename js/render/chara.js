/* Karakter kartun bergaya 3D: digambar di canvas, bayangan lembut, 13 animasi, 10 ekspresi.
   Sprite disimpan di cache (pool) dan detail dikurangi untuk karakter kecil (LOD). */
(function () {
  const { D } = CS;
  const Ch = (CS.Chara = {});
  const TAU = Math.PI * 2;
  const sh = (hex, f) => CS.Iso.shade(hex, f);
  const HEIGHT = [0.9, 1, 1.09], WIDTH = [0.86, 1, 1.18];

  const ell = (c, x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.fillStyle = fill; c.fill(); };
  const path = (c, fn, fill, stroke, lw) => { c.beginPath(); fn(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } };
  const seg = (c, pts, color, w) => path(c, () => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); }, null, color, w);
  const rr = (c, x, y, w, h, r, fill) => path(c, () => { if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }, fill);
  const ball = (c, x, y, r, color) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15); g.addColorStop(0, sh(color, 1.22)); g.addColorStop(0.55, color); g.addColorStop(1, sh(color, 0.78)); return g; };
  const soft = (c, x0, x1, color) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, sh(color, 1.14)); g.addColorStop(0.5, color); g.addColorStop(1, sh(color, 0.72)); return g; };

  /** Sikap tubuh untuk tiap animasi; p = fase 0..1 */
  function pose(anim, p) {
    const s = Math.sin(p * TAU), c = Math.cos(p * TAU);
    const o = { bob: Math.sin(p * TAU) * 0.6, lean: 0, tilt: 0, hx: 0, hy: 0, legL: 0, legR: 0, seated: false, handL: [-10, -17], handR: [10, -17], prop: null, fx: null };
    switch (anim) {
      case 'walk': o.bob = -Math.abs(s) * 1.8; o.legL = s * 5; o.legR = -s * 5; o.handL = [-10 - s * 3, -18 + c]; o.handR = [10 - s * 3, -18 - c]; break;
      case 'run': o.bob = -Math.abs(s) * 4; o.lean = 0.14; o.legL = s * 8; o.legR = -s * 8; o.handL = [-9 - s * 7, -23]; o.handR = [9 - s * 7, -23]; o.fx = 'dust'; break;
      case 'sit': o.seated = true; o.handL = [-6, -15]; o.handR = [6, -15]; o.tilt = s * 0.03; break;
      case 'type': o.seated = true; o.bob = Math.abs(s) * 0.5; o.handL = [-6, -18 + (s > 0 ? 2 : -0.5)]; o.handR = [7, -18 + (c > 0 ? 2 : -0.5)]; o.hy = 0.8; break;
      case 'work': o.seated = true; o.handL = [-6, -18]; o.handR = [8 + s * 2.5, -22 + c * 1.5]; o.prop = 'paper'; o.tilt = 0.05 + s * 0.03; break;
      case 'talk': o.handR = [14 + s * 2, -27 + c * 4]; o.handL = [-10, -19]; o.tilt = s * 0.07; o.fx = 'talk'; break;
      case 'coffee': { const up = Math.max(0, s); o.handR = [9 - up * 5, -20 - up * 13]; o.prop = 'cup'; o.tilt = -up * 0.06; o.fx = 'steam'; break; }
      case 'phone': o.handR = [10, -34]; o.prop = 'phone'; o.tilt = 0.1 + s * 0.03; o.handL = [-10, -18]; break;
      case 'meeting': o.seated = true; o.handL = [-7, -17]; o.handR = [11, -24 - Math.max(0, s) * 9]; o.tilt = c * 0.05; o.fx = p < 0.5 ? 'talk' : null; break;
      case 'celebrate': o.bob = -Math.abs(s) * 8; o.handL = [-15, -44 - c * 3]; o.handR = [15, -44 + c * 3]; o.legL = -2.5; o.legR = 2.5; o.fx = 'confetti'; break;
      case 'sleep': o.seated = true; o.tilt = 0.32; o.hx = 3; o.hy = 6 + s * 0.8; o.handL = [-3, -17]; o.handR = [8, -17]; o.fx = 'zzz'; break;
      case 'think': o.handR = [4, -31 + s * 0.5]; o.handL = [4, -21]; o.tilt = -0.09; o.fx = 'dots'; break;
      default: break;
    }
    return o;
  }

  function legs(c, look, o, w, pose_) {
    const shoe = D.LOOK.shoeColor[look.shoeColor] || '#23272e';
    const foot = (x, y) => {
      if (look.shoes === 2) { rr(c, x - 3.6, y - 5.5, 7.6, 6, 2, shoe); rr(c, x - 3.8, y - 1, 9, 2.2, 1, sh(shoe, 0.6)); }
      else if (look.shoes === 1) { ell(c, x + 0.8, y - 1.6, 4.8, 3, ball(c, x, y - 2, 5, shoe)); rr(c, x - 3.8, y - 0.6, 9.2, 1.7, 0.8, '#f2f2ee'); }
      else ell(c, x + 1, y - 1.4, 5, 2.7, ball(c, x, y - 2, 5, shoe));
    };
    if (pose_.seated) {
      [-4.6, 4.6].forEach((x) => { seg(c, [[x * w, -14], [x * w + 1.5, -9]], o.pants, 6.4); seg(c, [[x * w + 1.5, -9], [x * w + 1.5, -3]], sh(o.pants, 0.85), 5.4); foot(x * w + 1.5, -0.5); });
      return;
    }
    [[-4.2, pose_.legL, 0.82], [4.2, pose_.legR, 1]].forEach(([x, swing, f]) => {
      const lift = Math.max(0, swing) * 0.35;
      seg(c, [[x * w, -15], [x * w + swing * 0.8, -3.5 - lift]], sh(o.pants, f), 6.2);
      foot(x * w + swing * 0.8, -lift);
    });
  }

  function arm(c, look, o, w, side, hand, front) {
    const sx = side * 8.2 * w, sy = -28;
    const sleeve = o.style === 'waist' ? o.top : o.style === 'vest' ? o.top : o.top;
    const ex = (sx + hand[0]) / 2 + side * 2.4, ey = (sy + hand[1]) / 2 + 2;
    path(c, () => { c.moveTo(sx, sy); c.quadraticCurveTo(ex, ey, hand[0], hand[1]); }, null, sh(sleeve, front ? 0.96 : 0.74), 5.4);
    if (o.style === 'tee') path(c, () => { c.moveTo(ex * 0.9 + hand[0] * 0.1, ey * 0.9 + hand[1] * 0.1); c.lineTo(hand[0], hand[1]); }, null, D.LOOK.skin[look.skin], 4);
    if (o.style === 'suit' || o.style === 'shirt') ell(c, hand[0] - (hand[0] - ex) * 0.18, hand[1] - (hand[1] - ey) * 0.18, 2.7, 2.7, '#ffffff');
    ell(c, hand[0], hand[1], 3, 3, ball(c, hand[0], hand[1], 3, D.LOOK.skin[look.skin]));
  }

  function torso(c, look, o, w, back) {
    const bw = 10.2 * w, hip = 8.6 * w * (look.body === 2 ? 1.12 : 1);
    const body = () => { c.moveTo(-bw * 0.62, -33); c.quadraticCurveTo(-bw - 1, -31, -bw, -23); c.lineTo(-hip, -13); c.quadraticCurveTo(0, -9.5, hip, -13); c.lineTo(bw, -23); c.quadraticCurveTo(bw + 1, -31, bw * 0.62, -33); c.quadraticCurveTo(0, -35.5, -bw * 0.62, -33); };
    path(c, body, soft(c, -bw, bw, o.top));
    c.save(); c.beginPath(); body(); c.clip();
    if (o.style === 'batik') { c.fillStyle = o.inner; for (let y = -33; y < -10; y += 6) for (let x = -12 + ((y / 6) & 1) * 3; x < 13; x += 6) path(c, () => { c.moveTo(x, y - 2.2); c.lineTo(x + 2.2, y); c.lineTo(x, y + 2.2); c.lineTo(x - 2.2, y); }, o.inner); }
    if (!back) {
      const x = 1.2;
      if (o.style === 'suit') { path(c, () => { c.moveTo(x - 5.5, -36); c.lineTo(x + 5.5, -36); c.lineTo(x, -21); }, o.inner); seg(c, [[x - 6, -35], [x - 1, -22], [x - 5, -26]], sh(o.top, 1.35), 1); seg(c, [[x + 6, -35], [x + 1, -22], [x + 5, -26]], sh(o.top, 1.35), 1); ell(c, x, -17.5, 1.1, 1.1, sh(o.top, 1.7)); }
      if (o.style === 'jacket' || o.style === 'hoodie') { path(c, () => { c.moveTo(x - 5, -36); c.lineTo(x + 5, -36); c.lineTo(x + 3, -10); c.lineTo(x - 3, -10); }, o.inner); seg(c, [[x - 4, -34], [x - 3, -11]], sh(o.top, 1.4), 1.2); seg(c, [[x + 4, -34], [x + 3, -11]], sh(o.top, 0.7), 1.2); }
      if (o.style === 'hoodie') { seg(c, [[x - 3, -31], [x - 3.4, -23]], '#f4f4f2', 0.9); seg(c, [[x + 3, -31], [x + 3.4, -24]], '#f4f4f2', 0.9); }
      if (o.style === 'tee') path(c, () => { c.moveTo(x - 4.5, -35); c.quadraticCurveTo(x, -27, x + 4.5, -35); }, D.LOOK.skin[look.skin]);
      if (o.style === 'shirt' || o.style === 'batik') { path(c, () => { c.moveTo(x - 5, -35); c.lineTo(x, -29); c.lineTo(x - 5, -29); }, sh(o.top, 1.35)); path(c, () => { c.moveTo(x + 5, -35); c.lineTo(x, -29); c.lineTo(x + 5, -29); }, sh(o.top, 1.35)); for (let y = -26; y < -12; y += 4) ell(c, x, y, 0.8, 0.8, o.inner); }
      if (o.style === 'turtle') rr(c, x - 5.5, -36, 11, 4.4, 2, sh(o.inner, 1.25));
      if (o.style === 'waist') { path(c, () => { c.moveTo(-bw, -27); c.lineTo(x - 5, -33); c.lineTo(x, -22); c.lineTo(x + 5, -33); c.lineTo(bw, -27); c.lineTo(bw, -9); c.lineTo(-bw, -9); }, soft(c, -bw, bw, o.vest)); [-19, -15].forEach((y) => ell(c, x, y, 0.9, 0.9, '#e8d9a0')); }
      if (o.tie) path(c, () => { c.moveTo(x - 1.5, -33); c.lineTo(x + 1.5, -33); c.lineTo(x + 2.2, -23); c.lineTo(x, -20); c.lineTo(x - 2.2, -23); }, o.tie);
      if (o.pocket) rr(c, x - 8, -27, 4.6, 4.5, 1, sh(o.top, 0.82));
    }
    if (o.style === 'vest') { path(c, () => { c.moveTo(-bw - 1, -34); c.lineTo(-3.5, -34); c.lineTo(back ? 0 : -2, -14); c.lineTo(-2, -9); c.lineTo(-bw - 1, -9); }, soft(c, -bw, bw, o.vest)); path(c, () => { c.moveTo(bw + 1, -34); c.lineTo(3.5, -34); c.lineTo(back ? 0 : 2, -14); c.lineTo(2, -9); c.lineTo(bw + 1, -9); }, soft(c, -bw, bw, o.vest)); if (back) rr(c, -3, -34, 6, 25, 0, o.vest); rr(c, -bw - 1, -21, bw * 2 + 2, 2.4, 0, '#e9f3f0'); }
    if (o.apron && !back) rr(c, -6.5, -24, 13, 16, 3, o.apron);
    if (o.belt) { rr(c, -bw, -16.5, bw * 2, 3, 0, '#2a241c'); rr(c, 3, -16.5, 4.5, 6, 1, '#8a5a2e'); }
    if (o.trim) seg(c, [[-hip + 1, -13.5], [0, -11.5], [hip - 1, -13.5]], o.trim, 1.8);
    if (o.shine) { c.globalAlpha = 0.35; seg(c, [[-bw * 0.7, -33], [-bw * 0.2, -10]], '#fff8d0', 2.5); c.globalAlpha = 1; }
    c.restore();
    if (o.pin && !back) ell(c, -4.8, -27, 1.5, 1.5, o.pin);
  }

  function headPath(c, face, x, y) {
    c.beginPath();
    if (face === 2) { if (c.roundRect) c.roundRect(x - 14, y - 14.5, 28, 28.5, 10); else c.rect(x - 14, y - 14.5, 28, 28.5); }
    else if (face === 3) { c.moveTo(x, y + 15); c.bezierCurveTo(x - 9, y + 13, x - 15.5, y + 5, x - 15, y - 3); c.bezierCurveTo(x - 14.5, y - 19, x + 14.5, y - 19, x + 15, y - 3); c.bezierCurveTo(x + 15.5, y + 5, x + 9, y + 13, x, y + 15); }
    else c.ellipse(x, y, face === 1 ? 13.5 : 15, face === 1 ? 15.5 : 14.4, 0, 0, TAU);
  }

  function hairBack(c, look, x, y, col) {
    const h = look.hair;
    if (h === 6) path(c, () => { c.moveTo(x - 15, y - 5); c.quadraticCurveTo(x - 21, y + 18, x - 11, y + 21); c.lineTo(x + 11, y + 21); c.quadraticCurveTo(x + 21, y + 18, x + 15, y - 5); }, soft(c, x - 18, x + 18, col));
    if (h === 5) rr(c, x - 17, y - 8, 34, 20, 9, soft(c, x - 17, x + 17, col));
    if (h === 7) { ell(c, x - 15, y + 5, 6, 11, ball(c, x - 15, y + 3, 10, col)); ell(c, x - 13, y - 6, 3.5, 3.5, '#e8554e'); }
    if (h === 11) [[-13, 2], [-14, 10], [13, 2], [14, 10]].forEach(([dx, dy]) => ell(c, x + dx, y + dy, 6.5, 6.5, ball(c, x + dx, y + dy, 7, col)));
    if (h === 9) { const hc = D.LOOK.hijabColor[look.hijab] || '#2f6f62'; path(c, () => { c.moveTo(x, y - 19); c.bezierCurveTo(x - 24, y - 19, x - 18, y + 10, x - 17, y + 22); c.quadraticCurveTo(x, y + 30, x + 17, y + 22); c.bezierCurveTo(x + 18, y + 10, x + 24, y - 19, x, y - 19); }, soft(c, x - 18, x + 18, hc)); }
  }
  function hairFront(c, look, x, y, col, back, hat) {
    const h = look.hair;
    if (h === 9) {
      if (back) { ell(c, x, y - 1, 17, 17.5, ball(c, x, y - 4, 18, D.LOOK.hijabColor[look.hijab] || '#2f6f62')); return; }
      const hc = D.LOOK.hijabColor[look.hijab] || '#2f6f62';
      path(c, () => { c.ellipse(x, y - 1.5, 17.2, 17.8, 0, 0, TAU); c.moveTo(x + 2 + 11.5, y + 2); c.ellipse(x + 2, y + 2, 11.5, 12.5, 0, 0, TAU, true); }, ball(c, x, y - 6, 20, hc));
      seg(c, [[x - 9, y - 9], [x + 2, y - 12], [x + 12, y - 8]], sh(hc, 1.3), 1.6);
      return;
    }
    if (h === 10) { if (!back) ell(c, x - 5, y - 9, 4, 2.4, 'rgba(255,255,255,.45)'); return; }
    const fill = ball(c, x, y - 8, 18, col);
    if (back) {
      ell(c, x, y - (h === 4 ? 3 : 2), h === 4 ? 14 : 15.8, h === 4 ? 13.5 : 15.4, fill);
      if (h === 8) ell(c, x, y - 17, 7, 6, ball(c, x, y - 18, 7, col));
      if (h === 7) ell(c, x, y + 9, 6, 12, ball(c, x, y + 7, 10, col));
      if (h === 6) rr(c, x - 15, y - 2, 30, 24, 10, soft(c, x - 15, x + 15, col));
      if (h === 3) for (let a = 0; a < 9; a++) ell(c, x + Math.cos(a * 0.7) * 13, y - 3 + Math.sin(a * 0.7) * 12, 6, 6, fill);
      return;
    }
    const cap = (dip, side) => path(c, () => { c.moveTo(x - 15.6, y + side); c.bezierCurveTo(x - 18, y - 22, x + 18, y - 22, x + 15.6, y + side); c.quadraticCurveTo(x + 13, y - 7, x + 7, y - dip); c.quadraticCurveTo(x - 1, y - dip - 4, x - 12, y - 5); c.quadraticCurveTo(x - 14.5, y - 2, x - 15.6, y + side); }, fill);
    if (h === 3) { for (let a = 0; a < 8; a++) { const an = Math.PI * (0.97 + a * 0.152); ell(c, x + Math.cos(an) * 13.5, y - 2 + Math.sin(an) * 13, 6.3, 6.3, ball(c, x + Math.cos(an) * 13.5, y - 3 + Math.sin(an) * 13, 6.5, col)); } ell(c, x, y - 12, 9, 6, fill); return; }
    if (h === 4) { c.globalAlpha = 0.85; cap(10, -3); c.globalAlpha = 1; return; }
    if (h === 0) cap(8, 1);
    else if (h === 1) { cap(5, 2); seg(c, [[x - 6, y - 16], [x - 9, y - 7]], sh(col, 1.55), 1.2); }
    else if (h === 2) { cap(9, 0); if (!hat) path(c, () => { c.moveTo(x - 9, y - 12); c.bezierCurveTo(x - 6, y - 27, x + 16, y - 26, x + 13, y - 10); c.quadraticCurveTo(x + 5, y - 17, x - 9, y - 12); }, ball(c, x + 3, y - 19, 11, col)); }
    else if (h === 5 || h === 6) { cap(6, 7); path(c, () => { c.moveTo(x - 14, y - 6); c.quadraticCurveTo(x + 1, y - 2, x + 9, y - 11); c.quadraticCurveTo(x - 3, y - 17, x - 14, y - 6); }, fill); }
    else if (h === 7) cap(7, 1);
    else if (h === 8) { cap(8, 1); if (!hat) ell(c, x - 1, y - 18, 7.2, 6, ball(c, x - 1, y - 19, 7, col)); }
    else if (h === 11) { cap(5, 5); ell(c, x + 8, y - 10, 6, 4.5, fill); }
  }

  function face(c, look, x, y, expr, lod, p) {
    const fx = x + 2.2, ey = y + 2, ink = '#241a18';
    const eyeX = [fx - 5.8, fx + 5.8];
    if (lod) { eyeX.forEach((ex) => ell(c, ex, ey, 1.9, 2.3, ink)); seg(c, [[fx - 3, y + 9], [fx + 3, y + 9]], '#8a3f35', 1.4); return; }
    const closedHappy = expr === 'tertawa', half = expr === 'mengantuk' || expr === 'kecewa', wide = expr === 'terkejut';
    const blink = p > 0.9 && !closedHappy && !wide;
    eyeX.forEach((ex, i) => {
      if (closedHappy) return path(c, () => c.arc(ex, ey + 1.4, 3.1, Math.PI * 1.1, Math.PI * 1.9), null, ink, 1.8);
      if (blink || (expr === 'mengantuk' && p > 0.5)) return path(c, () => c.arc(ex, ey - 0.6, 3, Math.PI * 0.15, Math.PI * 0.85), null, ink, 1.6);
      const t = look.eyes;
      const rx = t === 2 ? 3.3 : t === 1 ? 3.1 : t === 3 ? 2.9 : 2.7, ry = t === 2 ? 4 : t === 1 ? 2.5 : t === 3 ? 1.7 : 3.2;
      if (t === 1 || t === 2 || wide) ell(c, ex, ey, rx + (wide ? 1.1 : 0.7), ry + (wide ? 1.4 : 0.5), '#ffffff');
      const pr = wide ? 0.62 : t === 1 || t === 2 ? 0.82 : 1;
      ell(c, ex + 0.35, ey + 0.15, rx * pr, ry * pr, ball(c, ex, ey + 1.5, ry + 1, t === 2 ? '#4a2c1c' : ink));
      ell(c, ex - 0.7, ey - ry * 0.4, Math.max(0.7, rx * 0.34), Math.max(0.6, ry * 0.28), '#ffffff');
      if (t === 2) ell(c, ex + 1.3, ey + ry * 0.42, 0.6, 0.6, '#ffffff');
      if (look.lash) seg(c, [[ex + (i ? 1.6 : -1.6), ey - ry + 0.3], [ex + (i ? 4.3 : -4.3), ey - ry - 1]], ink, 1);
      if (half) { path(c, () => c.rect(ex - rx - 1.6, ey - ry - 2.2, rx * 2 + 3.2, ry + 1.8), sh(D.LOOK.skin[look.skin], 0.96)); seg(c, [[ex - rx - 0.8, ey - 0.4], [ex + rx + 0.8, ey - 0.4]], ink, 1.2); }
    });
    /* alis */
    const bw = [1.5, 2.4, 0.9, 1.9][look.brows] || 1.5, by = ey - 6.8;
    const brow = { marah: [[-2, 2.2]], sedih: [[1.6, -1.4]], stres: [[1.2, -1.2]], kecewa: [[0.8, -0.5]], terkejut: [[-2.2, -2.2]], bingung: null, percaya: null }[expr];
    eyeX.forEach((ex, i) => {
      let outer = look.brows === 3 ? -0.8 : 0, inner = look.brows === 3 ? 0.6 : 0;
      if (brow) { outer = brow[0][0]; inner = brow[0][1]; }
      if (expr === 'bingung') { outer = i ? -2.4 : 0.6; inner = i ? -1.4 : 0.4; }
      if (expr === 'percaya') { outer = i ? -1.6 : 0; inner = i ? 0 : 0.4; }
      const out = i ? ex + 3.4 : ex - 3.4, inn = i ? ex - 2.8 : ex + 2.8;
      path(c, () => { c.moveTo(out, by + outer); c.quadraticCurveTo((out + inn) / 2, by + (outer + inner) / 2 - 1, inn, by + inner); }, null, sh(D.LOOK.hairColor[look.hairColor], 0.75), bw);
    });
    /* hidung */
    const nc = sh(D.LOOK.skin[look.skin], 0.74);
    if (look.nose === 0) ell(c, fx + 0.8, y + 6, 1.1, 0.8, nc);
    else if (look.nose === 1) path(c, () => c.arc(fx + 0.8, y + 5.6, 1.9, 0.1, Math.PI - 0.1), null, nc, 1.2);
    else seg(c, [[fx + 0.6, y + 3], [fx + 2.4, y + 6.4], [fx + 0.4, y + 6.8]], nc, 1.1);
    /* rona pipi */
    ell(c, fx - 10, y + 6.5, 3, 1.8, 'rgba(235,100,100,.28)'); ell(c, fx + 9.5, y + 6.5, 2.6, 1.8, 'rgba(235,100,100,.28)');
    /* janggut */
    const beard = D.LOOK.hairColor[look.hairColor];
    if (look.beard === 2 || look.beard === 3) { c.globalAlpha = look.beard === 2 ? 0.45 : 0.92; path(c, () => { c.moveTo(fx - 11, y + 5); c.quadraticCurveTo(fx - 9, y + 17, fx, y + 17); c.quadraticCurveTo(fx + 9, y + 17, fx + 10.5, y + 5); c.quadraticCurveTo(fx + 5, y + 10, fx, y + 7.6); c.quadraticCurveTo(fx - 5, y + 10, fx - 11, y + 5); }, beard); c.globalAlpha = 1; }
    /* mulut */
    const mw = [1, 1.3, 0.75][look.mouth] || 1, my = y + 9.6, lip = '#8a3028';
    const arc = (r, y0, a0, a1, w) => path(c, () => c.ellipse(fx + 0.4, y0, r * mw, r * 0.75, 0, a0, a1), null, lip, w || 1.5);
    if (expr === 'tertawa') { path(c, () => { c.moveTo(fx - 4.6 * mw, my - 1.6); c.quadraticCurveTo(fx + 0.4, my + 8, fx + 5.4 * mw, my - 1.6); c.closePath(); }, '#6d1f22'); ell(c, fx + 0.5, my + 1.6, 2.4 * mw, 1.2, '#e8797a'); seg(c, [[fx - 3.4 * mw, my - 0.9], [fx + 4.2 * mw, my - 0.9]], '#ffffff', 1.3); }
    else if (expr === 'senang') arc(3.6, my - 1.4, 0.2, Math.PI - 0.2);
    else if (expr === 'percaya') path(c, () => { c.moveTo(fx - 3.4 * mw, my); c.quadraticCurveTo(fx + 1, my + 2.8, fx + 4.4 * mw, my - 1.8); }, null, lip, 1.5);
    else if (expr === 'terkejut') ell(c, fx + 0.4, my + 0.8, 2.4 * mw, 3.1, '#6d1f22');
    else if (expr === 'mengantuk') ell(c, fx + 0.4, my + 0.5, 1.7 * mw, p > 0.5 ? 2.6 : 1.1, '#6d1f22');
    else if (expr === 'sedih' || expr === 'marah') arc(expr === 'marah' ? 3 : 3.4, my + 2.4, Math.PI * 1.15, Math.PI * 1.85, expr === 'marah' ? 2 : 1.5);
    else if (expr === 'kecewa') seg(c, [[fx - 3 * mw, my + 1], [fx + 3.4 * mw, my + 0.2]], lip, 1.5);
    else if (expr === 'stres') seg(c, [[fx - 4 * mw, my + 1], [fx - 2, my - 0.6], [fx, my + 1.2], [fx + 2, my - 0.6], [fx + 4.4 * mw, my + 1]], lip, 1.3);
    else path(c, () => { c.moveTo(fx - 2.6 * mw, my + 0.8); c.quadraticCurveTo(fx - 0.6, my - 1.2, fx + 0.8, my + 0.6); c.quadraticCurveTo(fx + 2, my + 2, fx + 3.4 * mw, my); }, null, lip, 1.4);
    if (look.beard === 1 || look.beard === 3) path(c, () => { c.moveTo(fx + 0.4, y + 7.2); c.quadraticCurveTo(fx - 5, y + 6.4, fx - 6.4, y + 9.6); c.quadraticCurveTo(fx - 2, y + 9, fx + 0.4, y + 8.2); c.quadraticCurveTo(fx + 3, y + 9, fx + 7.2, y + 9.6); c.quadraticCurveTo(fx + 5.8, y + 6.4, fx + 0.4, y + 7.2); }, beard);
    /* kacamata */
    const shades = look.acc === 'shades';
    if (look.glasses || shades) {
      const g = shades ? 3 : look.glasses, frame = shades ? '#d4a62a' : '#222831';
      eyeX.forEach((ex) => {
        if (g === 1) path(c, () => c.arc(ex, ey, 4.9, 0, TAU), 'rgba(190,225,255,.18)', frame, 1.1);
        else { rr(c, ex - 5, ey - 3.9, 10, 7.8, 2.2, g === 3 ? 'rgba(18,22,30,.9)' : 'rgba(190,225,255,.18)'); path(c, () => { if (c.roundRect) c.roundRect(ex - 5, ey - 3.9, 10, 7.8, 2.2); else c.rect(ex - 5, ey - 3.9, 10, 7.8); }, null, frame, 1.2); if (g === 3) seg(c, [[ex - 3, ey - 2], [ex - 0.5, ey - 2.4]], 'rgba(255,255,255,.55)', 1); }
      });
      seg(c, [[eyeX[0] + 4.8, ey - 0.8], [eyeX[1] - 4.8, ey - 0.8]], frame, 1.1);
    }
    /* tanda emosi */
    if (expr === 'sedih') { path(c, () => { c.moveTo(eyeX[0] - 2, ey + 3.5); c.quadraticCurveTo(eyeX[0] - 5, ey + 9, eyeX[0] - 2, ey + 9.4); c.quadraticCurveTo(eyeX[0] + 0.6, ey + 8.6, eyeX[0] - 2, ey + 3.5); }, '#7cc4f2'); }
    if (expr === 'stres') { path(c, () => { c.moveTo(x - 13, y - 12); c.quadraticCurveTo(x - 17, y - 5, x - 13.5, y - 4.5); c.quadraticCurveTo(x - 10.5, y - 5.5, x - 13, y - 12); }, '#8fd0f5'); [0, 3.4].forEach((d) => seg(c, [[x + 8 + d, y - 9], [x + 7 + d, y - 4]], 'rgba(90,60,140,.65)', 1.1)); }
  }

  function headwear(c, look, o, x, y, back) {
    if (o.helmet) { path(c, () => { c.moveTo(x - 16.5, y - 7); c.bezierCurveTo(x - 17, y - 27, x + 17, y - 27, x + 16.5, y - 7); }, ball(c, x, y - 17, 18, o.helmet)); rr(c, x - 19, y - 9.4, 38, 4, 2, sh(o.helmet, 0.85)); rr(c, x - 2.5, y - 22.5, 5, 14, 2.5, sh(o.helmet, 1.2)); }
    else if (o.cap || look.acc === 'cap') { const col = o.cap || '#2d4a7c'; path(c, () => { c.moveTo(x - 15.5, y - 7); c.bezierCurveTo(x - 15, y - 23, x + 15, y - 23, x + 15.5, y - 7); }, ball(c, x, y - 16, 17, col)); rr(c, back ? x - 14 : x - 8, y - 9.5, back ? 28 : 28, 3.8, 1.9, sh(col, 0.75)); if (o.pin && !back) ell(c, x + 3, y - 13.5, 2, 2, o.pin); }
    const acc = look.acc;
    if (acc === 'headset' || acc === 'goldphones') { const col = acc === 'goldphones' ? '#e0b13a' : '#2c323c'; path(c, () => c.arc(x, y - 1, 17, Math.PI * 1.08, Math.PI * 1.92), null, col, 2.6); [-15.8, 15.8].forEach((dx) => { rr(c, x + dx - 3, y - 5, 6, 11, 3, ball(c, x + dx, y, 6, col)); }); if (acc === 'headset' && !back) { seg(c, [[x + 15, y + 5], [x + 9, y + 11]], col, 1.4); ell(c, x + 9, y + 11, 1.8, 1.8, col); } }
    if (acc === 'earring' && !back) [-13.8, 15].forEach((dx) => ell(c, x + dx, y + 9, 1.6, 2.2, '#ffd35a'));
    if (acc === 'crown') { path(c, () => { c.moveTo(x - 7, y - 16); c.lineTo(x - 9, y - 27); c.lineTo(x - 3.5, y - 21.5); c.lineTo(x, y - 29); c.lineTo(x + 3.5, y - 21.5); c.lineTo(x + 9, y - 27); c.lineTo(x + 7, y - 16); c.closePath(); }, ball(c, x, y - 22, 10, '#f2c230'), '#a97b0c', 0.8); ell(c, x, y - 19, 1.6, 1.6, '#e2456a'); }
  }

  function props(c, look, o, ps, p) {
    const [hx, hy] = ps.handR;
    if (ps.prop === 'cup') { rr(c, hx - 2.6, hy - 6, 6.6, 7.4, 1.6, soft(c, hx - 3, hx + 4, '#f7f7f4')); path(c, () => c.arc(hx + 4.6, hy - 2.4, 2, -1.3, 1.3), null, '#d9d9d4', 1.2); rr(c, hx - 2.6, hy - 3.6, 6.6, 2, 0, '#0f9d7a'); }
    if (ps.prop === 'phone') { rr(c, hx - 2, hy - 6, 5, 9, 1.4, '#1c2230'); rr(c, hx - 1.2, hy - 5, 3.4, 6.6, 0.6, '#7fd8ff'); }
    if (ps.prop === 'paper') { path(c, () => { c.moveTo(hx - 6, hy + 1); c.lineTo(hx + 3, hy - 2); c.lineTo(hx + 6, hy + 4); c.lineTo(hx - 3, hy + 7); }, '#fdfdf8', '#b8c2cf', 0.7); seg(c, [[hx, hy + 1], [hx + 3, hy - 5]], '#1d4ed8', 1.4); }
  }
  function effects(c, ps, p) {
    const txt = (t, x, y, size, color) => { c.font = `800 ${size}px system-ui, sans-serif`; c.fillStyle = color; c.textAlign = 'center'; c.fillText(t, x, y); };
    if (ps.fx === 'zzz') [0, 0.33, 0.66].forEach((d, i) => { const q = (p + d) % 1; c.globalAlpha = 1 - q; txt('z', 16 + q * 12 + i, -48 - q * 22, 7 + q * 6, '#5b7ddb'); }); 
    if (ps.fx === 'confetti') { const cols = ['#f2b93b', '#0f9d7a', '#e8554e', '#4aa8ff', '#c06bff']; for (let i = 0; i < 12; i++) { const q = (p + i / 12) % 1; const x = Math.sin(i * 2.4) * (12 + q * 20); const y = -62 - Math.sin(q * Math.PI) * 14 + q * 22; c.save(); c.translate(x, y); c.rotate(q * 6 + i); c.fillStyle = cols[i % 5]; c.fillRect(-1.6, -1, 3.2, 2); c.restore(); } }
    if (ps.fx === 'dots') { rr(c, 8, -80, 26, 12, 6, '#ffffff'); ell(c, 11, -66, 2, 2, '#ffffff'); [0, 1, 2].forEach((i) => ell(c, 14 + i * 7, -74, 2, 2, (p * 3 | 0) === i ? '#152238' : '#b7c2d4')); }
    if (ps.fx === 'talk') { rr(c, 12, -78, 22, 13, 6.5, '#ffffff'); path(c, () => { c.moveTo(16, -66); c.lineTo(14, -61); c.lineTo(21, -66); }, '#ffffff'); seg(c, [[17, -74], [29, -74]], '#7b8aa3', 1.5); seg(c, [[17, -70], [25, -70]], '#7b8aa3', 1.5); }
    if (ps.fx === 'steam') { c.globalAlpha = 0.6; [0, 3].forEach((d) => path(c, () => { const y = ps.handR[1] - 9 - ((p * 6 + d) % 6); c.moveTo(ps.handR[0] + d, y + 3); c.quadraticCurveTo(ps.handR[0] + d - 3, y, ps.handR[0] + d, y - 3); }, null, '#ffffff', 1.2)); }
    if (ps.fx === 'dust') { c.globalAlpha = 0.45; [0, 1, 2].forEach((i) => ell(c, -15 - i * 5, -3 - ((p * 3 + i) % 1) * 5, 3 - i * 0.6, 2.4 - i * 0.5, '#cfd6df')); }
    c.globalAlpha = 1;
  }

  /** Gambar langsung (satuan karakter; kaki di titik 0,0) */
  Ch.paint = function (c, look, { anim = 'idle', phase = 0, expr = 'senang', back = false, lod = false, mark = true } = {}) {
    const o = D.OUTFITS[look.outfit] || D.OUTFITS.office;
    const top = !D.OUTFITS[look.outfit] || o.gem || look.outfit.startsWith('r_') ? o.top : [o.top, CS.Iso.shade(o.top, 1.16), CS.Iso.shade(o.top, 0.82), o.top, CS.Iso.shade(o.top, 1.08)][look.tint || 0];
    const fit = Object.assign({}, o, { top: toHex(top, o.top) });
    const ps = pose(anim, phase);
    const w = WIDTH[look.body] || 1, hs = HEIGHT[look.height] || 1;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.save(); c.scale(hs, hs);
    legs(c, look, fit, w, ps);
    const sit = ps.seated ? 3 : 0;
    c.translate(0, ps.bob + sit);
    if (ps.lean) c.rotate(ps.lean);
    const hx = ps.hx, hy = -47 + ps.hy;
    const skin = D.LOOK.skin[look.skin] || D.LOOK.skin[1], hair = D.LOOK.hairColor[look.hairColor] || '#1d1512';
    c.save(); c.translate(hx, hy + 13); c.rotate(ps.tilt); c.translate(-hx, -(hy + 13)); if (!back) hairBack(c, look, hx, hy, hair); c.restore();
    arm(c, look, fit, w, -1, ps.handL, false);
    rr(c, -3.5, -37, 7, 7, 2, sh(skin, 0.82));
    torso(c, look, fit, w, back);
    if (!back && look.acc === 'idcard') { seg(c, [[-3.5, -33], [4.5, -22], [5, -33]], '#e8554e', 1); rr(c, 2, -23, 6.5, 8, 1.2, '#ffffff'); rr(c, 3.3, -21.4, 3.8, 3, 0.5, '#4aa8ff'); }
    c.save(); c.translate(hx, hy + 13); c.rotate(ps.tilt); c.translate(-hx, -(hy + 13));
    if (!back && look.hair !== 9) { ell(c, hx - 14, hy + 3, 3.2, 3.8, sh(skin, 0.92)); if (look.hair !== 5 && look.hair !== 6) ell(c, hx + 14.5, hy + 3, 2.6, 3.4, sh(skin, 0.86)); }
    headPath(c, look.face, hx, hy); c.fillStyle = ball(c, hx, hy, 17, skin); c.fill();
    if (!back) face(c, look, hx, hy, expr, lod, phase);
    hairFront(c, look, hx, hy, hair, back, !!(fit.helmet || fit.cap || look.acc === 'cap'));
    headwear(c, look, fit, hx, hy, back);
    c.restore();
    arm(c, look, fit, w, 1, ps.handR, true);
    if (look.acc === 'watch' || look.acc === 'goldwatch') { const gx = ps.handR[0] - 1.4, gy = ps.handR[1] - 3.4; ell(c, gx, gy, 2.4, 1.9, look.acc === 'goldwatch' ? '#f2c230' : '#222831'); ell(c, gx, gy, 1, 0.8, '#eaf6ff'); }
    props(c, look, fit, ps, phase);
    c.restore();
    if (!lod) { effects(c, ps, phase); if (mark) { if (expr === 'bingung') txtMark(c, '?', '#1d4ed8'); if (expr === 'marah') anger(c); if (expr === 'terkejut') txtMark(c, '!', '#e07b00'); } }
    c.restore();
  };
  const toHex = (v, fallback) => { if (v[0] === '#') return v; const m = v.match(/\d+/g); return m ? '#' + m.slice(0, 3).map((n) => Math.max(0, Math.min(255, +n)).toString(16).padStart(2, '0')).join('') : fallback; };
  const txtMark = (c, t, color) => { c.font = '900 17px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.strokeText(t, -19, -58); c.fillStyle = color; c.fillText(t, -19, -58); };
  const anger = (c) => { [[0, 0, 1, 1], [8, 0, -1, 1], [0, 8, 1, -1], [8, 8, -1, -1]].forEach(([x, y, dx, dy]) => path(c, () => { c.moveTo(-23 + x, -66 + y + dy * 3.5); c.quadraticCurveTo(-23 + x + dx * 3.5, -66 + y + dy * 3.5, -23 + x + dx * 3.5, -66 + y); }, null, '#d9362b', 2)); };

  /* ---------- cache sprite ---------- */
  const BOX = { w: 84, h: 100, ox: 42, oy: 90 };
  const cache = new Map();
  let pixels = 0;
  const LIMIT = 9e6;
  Ch.stats = () => ({ sprites: cache.size, pixels });
  const lookKey = (l) => `${l.skin}.${l.face}.${l.hair}.${l.hairColor}.${l.eyes}.${l.brows}.${l.nose}.${l.mouth}.${l.glasses}.${l.beard}.${l.body}.${l.height}.${l.shoes}.${l.shoeColor}.${l.hijab}.${l.lash || 0}.${l.tint || 0}.${l.outfit}.${l.acc}`;
  const SPEED = { idle: 0.5, walk: 1.5, run: 2.4, sit: 0.35, type: 2.2, work: 0.8, talk: 0.9, coffee: 0.4, phone: 0.5, meeting: 0.55, celebrate: 1.4, sleep: 0.4, think: 0.5 };
  /** Gambar di kanvas dunia. size = satuan dunia per satuan karakter; px = piksel layar per satuan dunia */
  Ch.draw = function (c, x, y, look, o = {}) {
    const size = o.size || 0.62, px = size * (o.px || 1);
    const lod = px < 0.55;
    const frames = lod ? 4 : 10;
    const anim = o.anim || 'idle';
    const frame = Math.floor((((o.t || 0) * (SPEED[anim] || 1) + (o.seed || 0)) % 1) * frames);
    const res = lod ? 0.6 : px < 1.15 ? 1.2 : px < 1.9 ? 2 : 2.8;
    const key = `${lookKey(look)}|${anim}|${frame}|${o.expr}|${o.back ? 1 : 0}|${res}`;
    let s = cache.get(key);
    if (s) { cache.delete(key); cache.set(key, s); }
    else {
      s = document.createElement('canvas'); s.width = Math.ceil(BOX.w * res); s.height = Math.ceil(BOX.h * res);
      const k = s.getContext('2d'); k.scale(res, res); k.translate(BOX.ox, BOX.oy);
      Ch.paint(k, look, { anim, phase: frame / frames, expr: o.expr, back: o.back, lod });
      cache.set(key, s); pixels += s.width * s.height;
      while (pixels > LIMIT && cache.size > 1) { const [k0, v0] = cache.entries().next().value; pixels -= v0.width * v0.height; cache.delete(k0); }
    }
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 15 * size);
    g.addColorStop(0, 'rgba(8,18,35,.34)'); g.addColorStop(1, 'rgba(8,18,35,0)');
    c.save(); c.scale(1, 0.45); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 15 * size, 0, TAU); c.fill(); c.restore();
    if (o.aura) { const q = 0.75 + Math.sin((o.t || 0) * 3) * 0.25; c.strokeStyle = `rgba(${o.aura},${0.9 * q})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, 17 * size * (0.95 + q * 0.15), 7.5 * size * (0.95 + q * 0.15), 0, 0, TAU); c.stroke(); }
    if (o.flip) c.scale(-1, 1);
    c.drawImage(s, -BOX.ox * size, -BOX.oy * size, BOX.w * size, BOX.h * size);
    c.restore();
  };

  /* ---------- pratinjau untuk antarmuka ---------- */
  const heads = new Map();
  /** Potret kepala-bahu sebagai data URL (untuk daftar) */
  Ch.face = (look, expr = 'senang') => {
    const key = lookKey(look) + expr;
    let url = heads.get(key);
    if (!url) {
      const s = document.createElement('canvas'); s.width = 112; s.height = 112;
      const k = s.getContext('2d'); k.scale(2.3, 2.3); k.translate(24, 69);
      Ch.paint(k, look, { anim: 'idle', expr, mark: false });
      url = s.toDataURL(); heads.set(key, url);
      if (heads.size > 400) heads.delete(heads.keys().next().value);
    }
    return url;
  };
  /** Gambar penuh ke elemen canvas (dipakai profil & editor) */
  Ch.preview = (canvas, look, { anim = 'idle', expr = 'senang', t = 0, aura } = {}) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 160, h = canvas.clientHeight || 180;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const k = canvas.getContext('2d');
    k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, w, h);
    const s = Math.min(w / 80, h / 96);
    k.translate(w / 2, h - 10 * s);
    const g = k.createRadialGradient(0, 0, 1, 0, 0, 24 * s); g.addColorStop(0, aura ? `rgba(${aura},.6)` : 'rgba(8,18,35,.28)'); g.addColorStop(1, 'rgba(8,18,35,0)');
    k.save(); k.scale(1, 0.35); k.fillStyle = g; k.beginPath(); k.arc(0, 0, 26 * s, 0, TAU); k.fill(); k.restore();
    k.scale(s, s);
    Ch.paint(k, look, { anim, phase: (t * (SPEED[anim] || 1)) % 1, expr });
  };
})();
