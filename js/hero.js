/* The Last Echo — hero art: the silver-haired echo-swordsman (rig, poses, scarf, slash & pulse effects)
   The hero: messy white-silver hair, crimson scarf, dark navy coat with a long tail, silver pauldron
   and gauntlets, and a luminous blue blade. Animations: idle, walk, run, jump/fall, attack, dash,
   cast (Echo Pulse), charge, mend, hurt, die. */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TAU = Math.PI * 2, Art = TLE.Art;
  const S = TLE.Sprites;
  const rr = S.rr;

  const P = {
    out: '#060a18',
    skin: '#f3dcc8', skinSh: '#d8b49e', skinDk: '#b18b79', skinHi: '#ffeede',
    hair: '#eef3fb', hairSh: '#bcc8e2', hairDk: '#8a98bd', hairHi: '#ffffff',
    scarf: '#dc2f3f', scarfHi: '#ff6d6d', scarfDk: '#a21c33', scarfDeep: '#6e1327',
    coat: '#1c2753', coatLt: '#32457f', coatDk: '#101938', coatDeep: '#0a1026', shirt: '#090e20',
    silver: '#ced8ea', silverSh: '#8b99b9', silverDk: '#5b688e', silverHi: '#ffffff',
    boot: '#0d1430', bootDk: '#080c1d', bootLt: '#2a3862',
    gold: '#e7ba5c', goldDk: '#9c7330',
    blade: '#f2fdff', bladeMid: '#8fe2ff', bladeEdge: '#2f86e8', glow: '#4fb0ff',
  };
  const OUT = P.out;
  const DASH_T = (TLE.PLAYER && TLE.PLAYER.DASH_DUR) || 0.17;
  const CAST_T = 0.34;

  // ---------------- tiny vector helpers ----------------
  function poly(c, pts, fill, ol, lw) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (ol) { c.strokeStyle = ol; c.lineWidth = lw || 1.5; c.lineJoin = 'round'; c.stroke(); }
  }
  function ell(c, x, y, rx, ry, fill, ol, lw, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (ol) { c.strokeStyle = ol; c.lineWidth = lw || 1.4; c.stroke(); }
  }
  function line(c, pts, w, col, closed) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (closed) c.closePath();
    c.stroke();
  }
  function limb(c, pts, w, col) { line(c, pts, w + 2.2, OUT); line(c, pts, w, col); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function mixPt(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
  function tp(hx, hy, ang, lx, ly) { const cs = Math.cos(ang), sn = Math.sin(ang); return [hx + lx * cs - ly * sn, hy + lx * sn + ly * cs]; }
  function seg(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }

  // 4-point sparkle
  function star4(c, x, y, r, col, alpha, thin) {
    if (alpha <= 0.01 || r <= 0.2) return;
    const t = thin || 0.24;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha; c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x + r * t, y - r * t, x + r, y);
    c.quadraticCurveTo(x + r * t, y + r * t, x, y + r);
    c.quadraticCurveTo(x - r * t, y + r * t, x - r, y);
    c.quadraticCurveTo(x - r * t, y - r * t, x, y - r);
    c.fill(); c.restore();
  }

  // tapered luminous arc (thick toward a1, feathering out at a0)
  function arcCrescent(c, px, py, r, a0, a1, w, col, alpha, inner) {
    if (a1 - a0 < 0.04 || alpha <= 0.01) return;
    const N = 20, ro = r + w * 0.12;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, alpha);
    c.beginPath();
    for (let i = 0; i <= N; i++) { const k = i / N, a = a0 + (a1 - a0) * k, rad = ro - (inner || 0) * k; const x = px + Math.cos(a) * rad, y = py + Math.sin(a) * rad; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    for (let i = N; i >= 0; i--) {
      const k = i / N, a = a0 + (a1 - a0) * k, th = w * Math.pow(k, 0.7) * (0.5 + 0.5 * Math.sin(Math.min(1, k * 1.15) * Math.PI));
      const rad = ro - th - (inner || 0) * k; c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad);
    }
    c.closePath();
    const g = c.createRadialGradient(px, py, Math.max(1, r - w * 1.2), px, py, r + w * 0.4);
    g.addColorStop(0, U.hexA(col, 0)); g.addColorStop(0.55, U.hexA(col, 0.35)); g.addColorStop(0.88, U.hexA(col, 0.95)); g.addColorStop(1, col);
    c.fillStyle = g; c.fill();
    c.restore();
  }

  // ---------------- head ----------------
  function drawHead(c, x, y, rot, o) {
    o = o || {};
    const sw = o.sw || 0, expr = o.expr || 'open', t = o.t || 0;
    c.save(); c.translate(x, y); c.rotate(rot);
    // ---- back hair mass with big spiky locks (sway/trail left with 'sw') ----
    const s1 = sw, s2 = sw * 1.5, s3 = sw * 1.85;
    const backHair = [
      [4.6, -6.2], [3.4, -10.2], [1.6, -8.2], [-0.4, -11.6], [-2.2, -8.6], [-4.6, -11.2 + s1 * 0.25], [-4.8, -7.6],
      [-9.8 + s2, -7.0 + Math.sin(t * 6.2) * 0.3], [-6.2, -4.2], [-11.6 + s2 * 1.15, -1.4 + Math.sin(t * 5.4 + 1) * 0.4], [-6.6, -0.6],
      [-9.8 + s3, 3.6 + Math.sin(t * 5 + 2) * 0.4], [-4.2, 1.6]
    ];
    poly(c, backHair, P.hair, OUT, 1.5);
    // shading inside the back locks
    poly(c, [[-8.6 + s2, -6.4], [-5.8, -4.6], [-9.6 + s2 * 1.1, -1.8], [-6.4, -1.4]], P.hairSh);
    poly(c, [[-8.6 + s3, 3.0], [-5.4, 0.8], [-4.6, 1.6]], P.hairSh);
    // ---- face ----
    c.beginPath();
    c.moveTo(-5.5, -4.0);
    c.quadraticCurveTo(-4.4, -8.0, 0.8, -8.2);
    c.quadraticCurveTo(6.2, -8.2, 7.4, -3.6);
    c.quadraticCurveTo(8.0, 0.4, 6.6, 3.0);
    c.quadraticCurveTo(5.3, 5.9, 2.2, 6.6);
    c.quadraticCurveTo(-1.2, 6.8, -3.8, 4.4);
    c.quadraticCurveTo(-5.8, 1.8, -5.5, -4.0);
    c.closePath(); c.fillStyle = P.skin; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    // jaw shade
    poly(c, [[-3.8, 4.4], [-1.2, 6.6], [2.2, 6.6], [5.0, 5.2], [2.0, 5.2], [-0.8, 4.6]], P.skinSh);
    // ear
    ell(c, -4.3, 1.0, 1.5, 2.1, P.skin, OUT, 1.2);
    line(c, [[-4.6, 0.4], [-4.0, 1.2]], 0.8, P.skinDk);
    // ---- eyes ----
    if (expr === 'closed' || expr === 'dead') {
      line(c, [[-2.6, 1.0], [-0.4, 1.5], [1.0, 1.1]], 1.2, '#232a48');
      line(c, [[2.8, 1.1], [4.2, 1.5], [6.0, 0.8]], 1.3, '#232a48');
      line(c, [[2.9, -0.6], [5.9, -1.2]], 0.8, P.skinDk);
    } else if (expr === 'hurt') {
      line(c, [[-2.6, -0.1], [-1.0, 1.1], [-2.6, 2.2]], 1.3, '#1c2442');
      line(c, [[5.8, -0.2], [4.1, 1.0], [5.8, 2.1]], 1.3, '#1c2442');
    } else {
      const fierce = expr === 'fierce', hh = fierce ? 2.1 : 2.55, ir = fierce ? 1.95 : 1.85;
      // far eye
      ell(c, -1.45, 0.8, 1.25, hh * 0.88, '#141d3b');
      ell(c, -1.25, 1.0, 0.85, ir * 0.78, '#3f9bff');
      ell(c, -1.1, 0.8, 0.42, 0.9, '#0c1630');
      ell(c, -1.6, 0.2, 0.38, 0.55, '#ffffff');
      // near eye
      ell(c, 3.9, 0.7, 1.7, hh, '#121b38');
      const ig = c.createLinearGradient(0, -1.6, 0, 2.8); ig.addColorStop(0, '#2e7fe8'); ig.addColorStop(0.55, '#56b8ff'); ig.addColorStop(1, '#b4efff');
      ell(c, 4.0, 1.0, 1.2, ir, ig);
      ell(c, 4.2, 0.9, 0.55, 1.25, '#0c1630');
      ell(c, 3.45, 0.0, 0.5, 0.8, '#ffffff');
      // upper lash line
      line(c, [[2.2, -1.2], [4.0, -1.7], [5.7, -1.2]], 1.1, '#0e1730');
    }
    // brows
    const bs = (expr === 'fierce' || expr === 'hurt') ? 0.5 : 0;
    line(c, [[-3.6, -2.4 - bs * 0.4], [-0.3, -2.0 + bs]], 1.15, P.hairDk);
    line(c, [[2.1, -2.1 + bs], [6.1, -3.2 - bs * 0.3]], 1.25, P.hairDk);
    // mouth
    if (expr === 'hurt') ell(c, 4.5, 4.4, 1.2, 1.0, '#7a3a40', null);
    else { line(c, [[3.4, 4.3], [5.0, 4.1]], 1.1, '#7a4a48'); if (expr === 'fierce') line(c, [[5.0, 4.1], [5.5, 3.6]], 0.9, '#7a4a48'); }
    // ---- front hair: crown cap + jagged bangs ----
    const front = [
      [-6.3, -1.4], [-6.7, -6.0], [-3.4, -9.4], [1.8, -9.9], [5.8, -7.6], [7.9, -3.4],
      [6.7, -4.1], [6.6, -1.5], [5.3, -4.4], [4.6, -2.2], [3.3, -5.0], [1.0, -2.5], [-0.7, -5.2],
      [-2.6, -2.2], [-3.6, -5.0], [-5.5, -1.1], [-6.1, -3.8]
    ];
    poly(c, front, P.hair, OUT, 1.45);
    // hair shadow tone on the lower cap
    poly(c, [[-3.6, -5.0], [-2.6, -2.2], [-1.8, -5.2], [-0.7, -5.2]], P.hairSh);
    poly(c, [[3.3, -5.0], [4.6, -2.2], [5.3, -4.4], [4.2, -5.6]], P.hairSh);
    // bright highlight band across the crown
    c.save(); c.globalAlpha = 0.85;
    poly(c, [[-3.6, -8.0], [-0.2, -8.9], [3.2, -7.9], [5.6, -5.8], [3.0, -6.9], [0.0, -7.3], [-2.4, -6.6]], P.hairHi);
    c.restore();
    line(c, [[-4.8, -7.0], [-2.2, -5.8], [-1.2, -6.8]], 0.95, P.hairSh);
    line(c, [[2.4, -8.0], [3.4, -6.2]], 0.95, P.hairSh);
    // top tuft / ahoge flicking up-back
    poly(c, [[0.6, -9.2], [-1.2, -12.6 + s1 * 0.15], [-1.0, -9.8], [-4.0, -11.0 + s1 * 0.2], [-2.6, -8.6]], P.hair, OUT, 1.35);
    c.restore();
  }

  // ---------------- scarf neck wrap ----------------
  function drawScarfWrap(c, hx, hy, rot) {
    c.save(); c.translate(hx, hy + 8.9); c.rotate(rot);
    ell(c, -5.9, 0.5, 3.1, 2.9, P.scarfDk, OUT, 1.3);          // knot at the nape
    ell(c, 0.4, 0.2, 7.3, 3.5, P.scarf, OUT, 1.4);            // thick wrap
    line(c, [[-4.4, -1.6], [0.4, -2.3], [4.8, -1.5]], 1.3, P.scarfHi);
    line(c, [[-3.2, 2.1], [1.2, 2.6], [5.0, 1.7]], 1.1, P.scarfDk);
    c.restore();
  }

  // ---------------- sword ----------------
  function drawSword(c, x, y, ang, len, o) {
    o = o || {};
    const gk = o.glow === undefined ? 1 : o.glow;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (gk > 0.02) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(0, 0, len + 4, 0);
      g.addColorStop(0, 'rgba(80,170,255,0)'); g.addColorStop(0.3, `rgba(80,180,255,${0.34 * gk})`); g.addColorStop(1, `rgba(160,235,255,${0.1 * gk})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(2, -9.5); c.lineTo(len + 10, 0); c.lineTo(2, 9.5); c.closePath(); c.fill();
      c.restore();
    }
    // grip + pommel
    limb(c, [[-8.6, 0], [1.0, 0]], 3.0, '#26325e');
    ell(c, -9.3, 0, 2.0, 2.0, P.silver, OUT, 1.2);
    ell(c, -9.3, 0, 0.9, 0.9, P.bladeMid);
    // winged crossguard
    poly(c, [[1.6, -6.6], [4.2, -2.4], [5.8, 0], [4.2, 2.4], [1.6, 6.6], [2.8, 2.0], [1.0, 0], [2.8, -2.0]], P.silver, OUT, 1.3);
    poly(c, [[2.1, -5.2], [3.7, -2.2], [2.4, -1.8]], P.silverHi);
    // blade
    const bx = 4.3, tipX = bx + len;
    const bg = c.createLinearGradient(0, -3.2, 0, 3.2);
    bg.addColorStop(0, P.blade); bg.addColorStop(0.42, '#c8f3ff'); bg.addColorStop(0.8, P.bladeMid); bg.addColorStop(1, P.bladeEdge);
    c.beginPath(); c.moveTo(bx, -3.0); c.lineTo(tipX - 7, -2.7); c.lineTo(tipX, 0); c.lineTo(tipX - 7, 2.7); c.lineTo(bx, 3.0); c.closePath();
    c.fillStyle = bg; c.fill(); c.strokeStyle = '#0b2a5e'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke();
    line(c, [[bx + 2, -0.2], [tipX - 6, -0.2]], 0.9, 'rgba(255,255,255,.9)');
    line(c, [[bx + 2, -2.1], [tipX - 8, -1.9]], 0.8, 'rgba(255,255,255,.65)');
    // core gem
    if (gk > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(170,235,255,${Math.min(1, 0.9 * gk)})`; c.beginPath(); c.arc(5.4, 0, 2.1, 0, TAU); c.fill(); c.restore(); }
    ell(c, 5.2, 0, 1.5, 1.5, P.blade, '#1c5fb8', 0.9);
    c.restore();
  }

  // light-streak copy of the blade (used for attack smear)
  function bladeGhost(c, x, y, ang, len, alpha, col) {
    if (alpha <= 0.01) return;
    c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha; c.fillStyle = col;
    c.beginPath(); c.moveTo(3, -3.6); c.lineTo(len, 0); c.lineTo(3, 3.6); c.closePath(); c.fill();
    c.restore();
  }

  // ---------------- limbs / armor / coat ----------------
  // two-bone IK: returns joint + clamped end point
  function ik2(a, b, l1, l2, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001;
    const dd = Math.min(d, l1 + l2 - 0.2), ux = dx / d, uy = dy / d;
    const x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const sgn = bend >= 0 ? 1 : -1;
    const end = [a[0] + ux * dd, a[1] + uy * dd], mid = [a[0] + ux * x - uy * h * sgn, a[1] + uy * x + ux * h * sgn];
    return { el: mid, ha: end };
  }
  function drawLeg(c, joint, knee, ankle, foot, front) {
    const toe = [foot[0] + 5.6, foot[1] - 2.7];
    limb(c, [joint, knee], 5.8, front ? P.coat : '#131b3d');
    limb(c, [knee, ankle], 5.2, front ? P.boot : P.bootDk);
    limb(c, [ankle, toe], 5.2, front ? P.boot : P.bootDk);
    if (front) { const a = mixPt(joint, knee, 0.2), b = mixPt(joint, knee, 0.78); line(c, [[a[0] + 1.2, a[1] + 0.6], [b[0] + 1.0, b[1] + 0.4]], 1.1, P.coatLt); }
    line(c, [[ankle[0] + 1.2, ankle[1] - 1.2], [toe[0] - 1.6, toe[1] - 1.0]], 1.1, front ? P.bootLt : '#1a2444');
    ell(c, knee[0], knee[1] - 0.2, 3.1, 2.8, front ? P.silver : P.silverSh, OUT, 1.3);
    if (front) ell(c, knee[0] - 0.7, knee[1] - 1.1, 1.1, 0.8, P.silverHi);
  }

  function drawArm(c, sh, el, ha, front) {
    limb(c, [sh, el], 4.4, front ? P.coat : P.coatDeep);
    limb(c, [el, ha], 4.0, front ? P.silver : P.silverSh);
    if (front) {
      const mx = el[0] * 0.45 + ha[0] * 0.55, my = el[1] * 0.45 + ha[1] * 0.55;
      line(c, [[mix(el[0], ha[0], 0.15) + 1.0, mix(el[1], ha[1], 0.15) + 0.9], [mx + 0.6, my + 1.0]], 1.0, P.silverSh);
    }
    ell(c, ha[0], ha[1], 2.5, 2.5, front ? P.skin : P.skinSh, OUT, 1.3);
    if (front) ell(c, ha[0] - 0.8, ha[1] - 0.8, 0.8, 0.8, P.skinHi);
  }

  function drawPauldron(c, sh, rot) {
    c.save(); c.translate(sh[0], sh[1]); c.rotate(rot || 0);
    ell(c, 0.7, -0.5, 5.0, 3.9, P.silver, OUT, 1.4);
    poly(c, [[-3.4, 0.7], [3.8, 0.1], [2.8, 2.5], [-2.2, 2.7]], P.silverSh, OUT, 1.1);
    line(c, [[-2.4, -2.2], [2.0, -3.0]], 1.1, P.silverHi);
    ell(c, 0.6, -0.6, 0.9, 0.9, P.bladeMid);
    c.restore();
  }

  function drawTorso(c, hipX, hipY, ang) {
    c.save(); c.translate(hipX, hipY); c.rotate(ang);
    // coat body
    poly(c, [[-6.2, -13.4], [-1.8, -14.8], [2.8, -15.0], [6.6, -13.2], [5.8, -9.0], [4.6, -5.4], [5.8, -1.2], [5.0, 2.2], [1.2, 2.8], [-3.8, 2.4], [-5.2, -1.8], [-5.2, -7.4]], P.coat, OUT, 1.5);
    // back shading
    poly(c, [[-5.2, -12.4], [-2.4, -13.6], [-2.0, -8.0], [-3.4, -1.0], [-5.0, -1.8], [-5.2, -7.4]], 'rgba(8,12,34,.55)');
    // front lapel highlight
    line(c, [[5.6, -12.6], [4.8, -8.8], [3.8, -5.4]], 1.3, P.coatLt);
    // dark inner shirt V
    poly(c, [[-0.8, -14.4], [3.4, -14.6], [4.0, -9.2], [2.2, -5.6], [0.6, -8.8]], P.shirt);
    line(c, [[-0.8, -14.4], [0.6, -8.8], [2.2, -5.6]], 1.2, P.coatLt);
    // diagonal chest strap
    line(c, [[-4.6, -12.7], [4.6, -3.6]], 2.3, '#38292f');
    line(c, [[-4.0, -12.1], [4.9, -3.3]], 0.8, '#6b5238');
    ell(c, 0.4, -8.2, 1.5, 1.5, P.silver, OUT, 0.9);
    // belt + silver buckle
    rr(c, -5.3, -4.4, 11.0, 3.1, 1.0); c.fillStyle = '#2f2538'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
    rr(c, 1.6, -4.9, 3.6, 3.9, 1.2); c.fillStyle = P.silver; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
    seg(c, 2.9, -3.9, 1.0, 1.9, P.coatDk);
    // hem trim & studs
    line(c, [[-4.4, 1.9], [1.0, 2.3], [4.8, 1.7]], 1.0, P.silverSh);
    ell(c, 3.5, -6.9, 0.9, 0.9, P.silver); ell(c, 2.6, -9.6, 0.8, 0.8, P.silver);
    c.restore();
  }

  // long coat tail streaming behind the hips
  function drawTail(c, hip, ang, flow, lift, fl) {
    const bx = hip[0] - 3.8, by = hip[1] - 0.6;
    const tipX = bx - 6.0 - flow * 10.5 - fl * 0.8, tipY = by + 16.5 - lift + fl * 0.5;
    poly(c, [
      [bx + 1.6, by - 1.0], [bx - 3.0 - flow * 2.6, by + 6.0 - lift * 0.35], [tipX, tipY],
      [tipX + 2.8 + flow * 2.2, tipY - 5.2 - flow * 2.0], [bx + 0.6, by + 8.0 - lift * 0.25], [bx + 3.8, by + 2.4]
    ], P.coat, OUT, 1.5);
    line(c, [[bx - 0.4 - flow * 1.2, by + 5.2 - lift * 0.3], [tipX + 3.6 + flow * 2.0, tipY - 6.4 - flow * 1.8]], 1.3, P.coatLt);
    line(c, [[tipX + 0.6, tipY - 1.8], [tipX + 2.6 + flow * 1.8, tipY - 5.4 - flow * 1.6]], 1.0, P.silverSh);
    line(c, [[bx - 2.0 - flow * 1.6, by + 4.4 - lift * 0.25], [tipX + 1.2, tipY - 3.0]], 1.0, 'rgba(8,12,34,.6)');
  }
  // short front coat flap
  function drawSkirt(c, hip, ang, flow, lift, fl) {
    const hx = hip[0] + 3.4, hy = hip[1] - 0.2;
    const tipX = hx - 1.2 - flow * 4.0 + fl * 0.4, tipY = hy + 10.5 - lift * 0.45;
    poly(c, [[hx - 2.6, hy - 1.0], [hx + 2.2, hy + 1.4], [hx + 1.0 - flow * 2.0, tipY - 2.0], [tipX, tipY], [hx - 2.4 - flow * 1.5, hy + 5.2]], P.coat, OUT, 1.4);
    line(c, [[hx - 0.6, hy + 3.0], [tipX + 0.8, tipY - 1.6]], 1.1, P.silverSh);
  }

  // ---------------- rig ----------------
  function drawRig(c, q, t) {
    const hip = q.hip, ang = q.ang || 0;
    const shF = tp(hip[0], hip[1], ang, 3.7, -11.9), shB = tp(hip[0], hip[1], ang, -3.7, -11.9);
    const flow = q.flow || 0, lift = q.lift || 0, fl = q.flutter || 0;
    drawTail(c, hip, ang, flow, lift, fl);
    // arms: solve from shoulder to a hand target with two-bone IK
    const aB = q.armB || {}, aF = q.armF || {};
    const rB = ik2(shB, aB.hand || tp(hip[0], hip[1], ang, -4.4, -2.6), 5.3, 5.5, aB.bend === undefined ? 1 : aB.bend);
    q._haB = rB.ha; q._haF = null;
    drawArm(c, shB, rB.el, rB.ha, false);
    // legs
    const jB = [hip[0] - 2.1, hip[1] + 0.5], jF = [hip[0] + 1.9, hip[1] + 0.5];
    if (q.legB) { const f = q.legB.foot, k = ik2(jB, [f[0] - 0.6, f[1] - 4.5], 7.4, 7.0, q.legB.bend === undefined ? -1 : q.legB.bend); drawLeg(c, jB, k.el, k.ha, f, false); }
    if (q.legF) { const f = q.legF.foot, k = ik2(jF, [f[0] - 0.6, f[1] - 4.5], 7.4, 7.0, q.legF.bend === undefined ? -1 : q.legF.bend); drawLeg(c, jF, k.el, k.ha, f, true); }
    drawSkirt(c, hip, ang, flow, lift, fl);
    drawTorso(c, hip[0], hip[1], ang);
    // head
    const hd = q.head || {};
    const hc = tp(hip[0], hip[1], ang, hd.lx === undefined ? 1.2 : hd.lx, hd.ly === undefined ? -19.7 : hd.ly);
    const hx = hc[0] + (hd.dx || 0), hy = hc[1] + (hd.dy || 0), hrot = ang + (hd.tilt || 0);
    drawHead(c, hx, hy, hrot, { sw: hd.hair || 0, expr: hd.expr || 'open', t });
    drawScarfWrap(c, hx, hy, hrot * 0.6);
    q._head = [hx, hy, hrot];
    // sword carried in the back hand
    if (q.sword && q.sword.behind) {
      if (q.sword.follow !== false) { q.sword.x = rB.ha[0]; q.sword.y = rB.ha[1]; }
      drawSword(c, q.sword.x, q.sword.y, q.sword.ang, q.sword.len, q.sword);
    }
    // front arm + pauldron
    const rF = ik2(shF, aF.hand || tp(hip[0], hip[1], ang, 6.2, -3.2), 5.3, 5.5, aF.bend === undefined ? 1 : aF.bend);
    q._haF = rF.ha;
    drawArm(c, shF, rF.el, rF.ha, true);
    drawPauldron(c, shF, ang * 0.7 + (aF.pa || 0));
    if (q.sword && !q.sword.behind) {
      if (q.sword.follow !== false) { q.sword.x = rF.ha[0]; q.sword.y = rF.ha[1]; }
      drawSword(c, q.sword.x, q.sword.y, q.sword.ang, q.sword.len, q.sword);
    }
    q._shF = shF; q._shB = shB;
  }

  // ---------------- poses ----------------
  const eOut = k => 1 - Math.pow(1 - U.clamp(k, 0, 1), 3);
  const sm = k => { k = U.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

  function poseIdle(p, t) {
    const br = Math.sin(t * 2.2), br2 = Math.sin(t * 2.2 - 0.6);
    return {
      hip: [0.2, -18 + br * 0.35], ang: 0.02 + br * 0.012, flow: 0.06 + br * 0.06, lift: 0, flutter: Math.sin(t * 3.1) * 0.4,
      legB: { foot: [-3.8, 0], bend: -1 }, legF: { foot: [3.4, 0], bend: -1 },
      armB: { hand: [-4.9, -20.7 + br * 0.4], bend: 1 },
      armF: { hand: [5.3, -19.9 + br2 * 0.4], bend: 1 },
      head: { tilt: 0.015 * br, hair: 0.25 + Math.sin(t * 1.6) * 0.18, expr: 'open' },
      sword: { ang: 0.5 + Math.sin(t * 1.5) * 0.035, len: 23, glow: 0.7 + 0.14 * Math.sin(t * 3) },
    };
  }

  function poseWalk(p, t) {
    const ph = p.animT * 12, s = Math.sin(ph), c2 = Math.cos(ph), absS = Math.abs(s);
    return {
      hip: [0.4, -17.9 - Math.abs(c2) * 0.5], ang: 0.07, flow: 0.28, lift: 0.3, flutter: Math.sin(t * 5) * 0.5,
      legB: { foot: [-3.4 - s * 6.6, -Math.max(0, -c2) * 3.4], bend: -1 },
      legF: { foot: [3.2 + s * 6.6, -Math.max(0, c2) * 3.4], bend: -1 },
      armB: { hand: [-5.0 - s * 3.0, -20.7 + absS * 0.5], bend: 1 },
      armF: { hand: [5.6 + s * 1.6, -20.0 - absS * 0.4], bend: 1 },
      head: { tilt: -0.01 + Math.sin(ph * 2) * 0.015, hair: 0.35 + s * 0.15, expr: 'open' },
      sword: { ang: 0.64 + s * 0.08, len: 23, glow: 0.75 },
    };
  }

  function poseRun(p, t) {
    const ph = p.animT * 16.5, s = Math.sin(ph), c2 = Math.cos(ph), absS = Math.abs(s);
    return {
      hip: [1.3, -17.2 - absS * 1.2], ang: 0.2, flow: 1.0, lift: 3.2, flutter: Math.sin(ph * 2) * 0.8,
      legB: { foot: [-3.0 - s * 8.6, -Math.max(0, -c2) * 5.6 - Math.max(0, -s) * 0.8], bend: -1 },
      legF: { foot: [3.0 + s * 8.6, -Math.max(0, c2) * 5.6 - Math.max(0, s) * 0.8], bend: -1 },
      armB: { hand: [-4.6 + s * 3.4, -20.8 + absS * 1.6], bend: 1 },
      armF: { hand: [4.9, -21.4 + absS * 0.7], bend: 1 },
      head: { tilt: -0.04 + Math.sin(ph) * 0.02, hair: -0.9 + s * 0.2, expr: 'fierce' },
      sword: { ang: 2.88 + s * 0.07, len: 23, glow: 1.0 },
    };
  }

  function poseJump(p, t) {
    const k = U.clamp((p.vy + 420) / 840, 0, 1), L = (a, b) => mix(a, b, k);
    return {
      hip: [L(0.5, 0.9), L(-18.7, -18.3)], ang: L(-0.02, 0.1), flow: L(0.5, 0.8), lift: L(1.5, 2.2), flutter: Math.sin(t * 12) * 0.8,
      legB: { foot: [L(-5.6, -5.2), L(-2.2, -4.6)], bend: -1 },
      legF: { foot: [L(6.6, 5.2), L(-8.2, -3.2)], bend: -1 },
      armB: { hand: [L(-7.2, -6.4), L(-23.0, -23.6)], bend: 1 },
      armF: { hand: [L(7.6, 8.6), L(-25.0, -24.6)], bend: 1 },
      head: { tilt: L(-0.08, 0.08), hair: L(-0.85, 0.85) + Math.sin(t * 9) * 0.12, expr: 'fierce' },
      sword: { ang: L(-0.55, -0.15), len: 23, glow: 0.95 },
    };
  }

  function poseDash(p, t) {
    return {
      hip: [1.6, -16.2 + Math.sin(t * 30) * 0.3], ang: 0.5, flow: 1.7, lift: 5.5, flutter: Math.sin(t * 38) * 1.1,
      legB: { foot: [-11.0, -1.8], bend: -1 },
      legF: { foot: [11.2, -3.4], bend: -1 },
      armB: { hand: [13.4, -24.2], bend: 1 },
      armF: { hand: [-5.0, -26.6], bend: 1 },
      head: { tilt: 0.12, hair: -1.35, expr: 'fierce' },
      sword: { ang: 3.06, len: 24, glow: 1.35 },
    };
  }

  function poseAttack(p, t) {
    const heavy = p.attackKind === 'heavy', dir = p.attackDir || 'side';
    const dur = p.attackDur || (heavy ? 0.42 : 0.26), k = U.clamp(1 - p.attackT / dur, 0, 1), e = eOut(Math.min(1, k * 1.35));
    const q = {
      hip: [0.6, -18], ang: 0.03, flow: 0.6 + 0.7 * e, lift: 0.8, flutter: Math.sin(t * 14) * 0.6,
      legB: { foot: [-4.0, 0], bend: -1 }, legF: { foot: [3.4, 0], bend: -1 },
      armB: { hand: [-5.0 - 4.2 * e, -21.0 - 2.6 * e], bend: 1 }, armF: { hand: [5, -20], bend: 1 },
      head: { tilt: 0.02 + 0.06 * e, hair: -0.35 - 0.55 * e, expr: 'fierce' }, sword: { ang: 0.5, len: heavy ? 25 : 23, glow: 1.45 },
    };
    let hd, a0;
    if (dir === 'up') {
      hd = 0.55 - 3.15 * e; a0 = heavy ? 2.0 : 1.55;
      q.ang = 0.02 - 0.14 * e; q.hip = [0.4, -18 + (p.onGround ? 0 : 0.6)];
      if (!p.onGround) { q.legF.foot = [4.6, -4.6]; q.legB.foot = [-4.2, -3.4]; q.hip[1] = -18.5; }
      q.head.tilt = -0.04 - 0.14 * e;
    } else if (dir === 'down') {
      hd = -0.35 + 3.05 * e; a0 = heavy ? 2.0 : 1.55;
      q.ang = 0.12 + 0.22 * e; q.hip = [0.6, -18.4];
      q.legF.foot = [5.0, -5.4]; q.legB.foot = [-5.0, -4.2];
      q.head.tilt = 0.1 + 0.14 * e;
      if (p.onGround) { q.legF.foot = [5.4 + 1.2 * e, 0]; q.legB.foot = [-4.4, 0]; q.hip = [1.0 + 1.4 * e, -17.6]; q.ang = 0.05 + 0.25 * e; }
      a0 = heavy ? 2.3 : 2.1;
    } else {
      hd = -1.92 + 2.74 * e; a0 = heavy ? 1.9 : 1.45;
      q.hip = [0.7 + 2.0 * e, -18 + 0.9 * Math.sin(e * Math.PI)]; q.ang = 0.03 + 0.22 * e;
      q.legF.foot = [3.6 + 2.8 * e, 0]; q.legB.foot = [-3.9 - 1.8 * e, 0];
      q.head.tilt = 0.04 + 0.08 * e;
      if (!p.onGround) { q.legF.foot = [4.6 + 2.0 * e, -2.8]; q.legB.foot = [-4.4 - 1.2 * e, -1.4]; q.hip[1] -= 0.4; }
    }
    // the sword hand rides the leading edge of the arc (always inside arm reach)
    const shF = tp(q.hip[0], q.hip[1], q.ang, 3.7, -11.9);
    q.armF.hand = [shF[0] + Math.cos(hd) * 10.3, shF[1] + Math.sin(hd) * 10.3];
    q.sword.ang = hd + 0.05;
    q.fx = { attack: true, heavy, dir, k, e, hd, px: shF[0], py: shF[1], R: 37.6, a0 };
    return q;
  }

  function poseCast(p, t) {
    const k = U.clamp(1 - (p.castT || 0) / CAST_T, 0, 1), th = eOut(Math.min(1, k * 3.6));
    const hip = [0.6 + 1.6 * th, -17.9 - 0.2 * th], ang = 0.03 + 0.1 * th;
    const shF = tp(hip[0], hip[1], ang, 3.7, -11.9), shB = tp(hip[0], hip[1], ang, -3.7, -11.9);
    const q = {
      hip, ang, flow: 0.35 + 0.75 * th, lift: 0.4 + 1.2 * th, flutter: Math.sin(t * 16) * 0.6,
      legB: { foot: [-3.8 - 2.0 * th, 0], bend: -1 }, legF: { foot: [3.4 + 3.4 * th, 0], bend: -1 },
      armB: { hand: [mix(shB[0] - 1.5, shB[0] - 7.4, th), mix(shB[1] + 8.6, shB[1] + 2.2, th)], bend: 1 },
      armF: { hand: [mix(shF[0] + 2.0, shF[0] + 10.3, th), mix(shF[1] + 8.6, shF[1] - 0.8, th)], bend: 1 },
      head: { tilt: -0.03 - 0.05 * th, hair: -0.25 - 0.5 * th, expr: 'fierce' },
      sword: { ang: mix(0.5, -1.05, th), len: 24, glow: 1.25 + 0.5 * th },
      fx: { cast: true, k, env: U.clamp(k * 9, 0, 1) * U.clamp((1 - k) * 4.2, 0, 1), th, ox: shF[0] + 10.3 * th + 13.0, oy: shF[1] - 0.8 * th - 2.2 },
    };
    return q;
  }

  function poseHurt(p, t) {
    const r = U.clamp(p.hurtT / 0.28, 0, 1), s = Math.sin(Math.min(1, r * 1.25) * Math.PI);
    const hip = [-1.2 * s, -18 + 0.5 * s], ang = -0.3 * s;
    const shF = tp(hip[0], hip[1], ang, 3.7, -11.9), shB = tp(hip[0], hip[1], ang, -3.7, -11.9);
    return {
      hip, ang, flow: -0.25 * s + 0.15, lift: 1.2 * s, flutter: Math.sin(t * 22) * 0.8,
      legB: { foot: [-4.2 - 2.4 * s, -Math.max(0, s - 0.55) * 3.0], bend: -1 },
      legF: { foot: [4.2 + 1.4 * s, -Math.max(0, s - 0.35) * 2.2], bend: -1 },
      armB: { hand: [shB[0] - 6.6 * s, shB[1] + 7.8 - 1.5 * s], bend: 1 },
      armF: { hand: [shF[0] + 2.0 + 5.2 * s, shF[1] + 8.6 - 5.6 * s], bend: 1 },
      head: { tilt: -0.24 * s, hair: 0.7 * s, expr: 'hurt' },
      sword: { ang: 0.5 + 0.75 * s, len: 23, glow: 0.6 - 0.3 * s },
      fx: { hurt: true, s },
    };
  }

  function poseDead(p, t) {
    const k = sm(Math.min(1, p.deadT / 0.34));
    const hip = [mix(0.2, -2.5, k), mix(-18, -6.2, k)], ang = mix(0.02, 1.22, k);
    const shF = tp(hip[0], hip[1], ang, 3.7, -11.9), shB = tp(hip[0], hip[1], ang, -3.7, -11.9);
    return {
      hip, ang, flow: -0.3, lift: -3.5, flutter: 0,
      legB: { foot: [mix(-3.8, 4.2, k), mix(0, -1.0, k)], bend: -1 },
      legF: { foot: [mix(3.4, 10.2, k), mix(0, -1.6, k)], bend: -1 },
      armB: { hand: [shB[0] + mix(-1.2, 4.5, k), mix(shB[1] + 8.6, -2.2, k)], bend: 1 },
      armF: { hand: [mix(shF[0] + 2.0, shF[0] + 4.6, k), mix(shF[1] + 8.6, -1.4, k)], bend: 1 },
      head: { tilt: mix(0, -0.98, k), hair: -0.55 * k, expr: k > 0.45 ? 'closed' : 'hurt' },
      sword: { ang: mix(0.5, 0.16, k), len: 23, glow: 0.55 * (1 - 0.55 * k), follow: false, x: mix(shF[0] + 2.3, 17.5, k), y: mix(shF[1] + 8.7, -2.2, k) },
      fx: { dead: true, k },
    };
  }

  // ---------------- effects ----------------
  function drawDashFx(c, q, t) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const yy = -42 + i * 5.8 + Math.sin(t * 40 + i) * 1.2, len = 36 + ((i * 37) % 28), x0 = -14 - ((i * 53) % 14) - len * 0.25, x1 = x0 - len;
      c.globalAlpha = 0.46 + 0.22 * ((i * 7) % 3) / 2;
      c.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,.9)' : 'rgba(120,205,255,.9)'; c.lineWidth = i % 3 === 0 ? 1.6 : 2.3;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy - 0.8); c.stroke();
    }
    c.restore();
  }

  function drawHurtFx(c, fx, t) {
    const s = fx.s; if (s <= 0.02) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const bx = -3, by = -25;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i - 2) * 0.42, r0 = 9 + (i % 2) * 4, r1 = r0 + 10 + (i % 3) * 4;
      c.globalAlpha = 0.85 * s; c.strokeStyle = i % 2 ? '#bfeeff' : '#ffffff'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0); c.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1); c.stroke();
    }
    c.restore();
    star4(c, bx - 2, by, 13 * s, '#dff7ff', 0.9 * s, 0.2);
  }

  function drawBackFx(c, q, t) {
    const fx = q.fx; if (!fx) return;
    if (fx.attack) { const { k, hd, px, py, R } = fx, al = U.clamp(k * 12, 0, 1) * U.clamp(1 - (k - 0.42) / 0.58, 0, 1); if (al > 0.01) Art.glow(c, px + Math.cos(hd - 0.5) * R * 0.7, py + Math.sin(hd - 0.5) * R * 0.7, fx.heavy ? 36 : 24, '#3f9cff', 0.28 * al); }
    else if (fx.cast) Art.glow(c, fx.ox - 6, fx.oy, 30 + 16 * fx.env, '#2f7fe8', 0.4 * fx.env);
  }

  function drawAttackFx(c, fx, t) {
    const heavy = fx.heavy, k = fx.k, hd = fx.hd, px = fx.px, py = fx.py, R = fx.R, a0 = fx.a0;
    const al = U.clamp(k * 12, 0, 1) * U.clamp(1 - (k - 0.42) / 0.58, 0, 1);
    if (al <= 0.01) return;
    const tx = px + Math.cos(hd) * R, ty = py + Math.sin(hd) * R;
    Art.glow(c, tx, ty, heavy ? 40 : 27, '#5cb8ff', (heavy ? 0.55 : 0.38) * al);
    // outer echo halo, main blue crescent, inner cyan body, white-hot leading edge
    arcCrescent(c, px, py, R + 5, hd - a0 * 0.95, hd, heavy ? 8 : 5, '#2f7fe8', al * 0.6, 0);
    arcCrescent(c, px, py, R + 1, hd - a0, hd, heavy ? 23 : 14.5, '#3f9cff', al * 0.95, 0);
    arcCrescent(c, px, py, R + 1, hd - a0 * 0.82, hd, heavy ? 13 : 8.5, '#9fe2ff', al, 0);
    arcCrescent(c, px, py, R + 1.5, hd - a0 * 0.42, hd, heavy ? 6.5 : 4.2, '#ffffff', al, 0);
    if (heavy) arcCrescent(c, px, py, R - 2, hd - a0 * 1.25 - 0.25, hd - a0 * 0.5, 10, '#6fc8ff', al * 0.45, 0);
    star4(c, tx, ty, heavy ? 17 : 9.5, '#dff7ff', al * 0.95, 0.22);
    for (let i = 0; i < 4; i++) { const a = hd - 0.15 - i * 0.16, rr2 = R - 3 - (i % 2) * 5; star4(c, px + Math.cos(a) * rr2, py + Math.sin(a) * rr2, 4.5 - i * 0.6, '#bfeeff', al * (0.8 - i * 0.15), 0.3); }
    if (heavy) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = '#9fe6ff'; c.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) { const a = hd - 0.25 - i * 0.3, rr2 = R - 10 - (i % 3) * 4, x0 = px + Math.cos(a) * rr2, y0 = py + Math.sin(a) * rr2; c.globalAlpha = al * 0.7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * 7, y0 + Math.sin(a) * 7); c.stroke(); }
      c.restore();
    }
  }

  function drawCastFx(c, fx, t) {
    const k = fx.k, env = fx.env, ox = fx.ox, oy = fx.oy;
    if (env <= 0.01) return;
    const kr = eOut(Math.min(1, k * 1.2));
    Art.glow(c, ox, oy, 26 + 16 * env, '#3f9cff', 0.55 * env);
    c.save(); c.globalCompositeOperation = 'lighter';
    // vertical light flare
    const beamH = 46 + 30 * env, bw = 2.6 + 3.0 * env;
    let g = c.createLinearGradient(ox, oy - beamH, ox, oy + beamH * 0.62);
    g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(0.36, `rgba(110,200,255,${0.5 * env})`); g.addColorStop(0.5, `rgba(240,252,255,${0.95 * env})`); g.addColorStop(0.64, `rgba(110,200,255,${0.5 * env})`); g.addColorStop(1, 'rgba(120,210,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(ox, oy - beamH); c.lineTo(ox + bw, oy); c.lineTo(ox, oy + beamH * 0.62); c.lineTo(ox - bw, oy); c.closePath(); c.fill();
    // horizontal flare
    const hw = 16 + 16 * env;
    g = c.createLinearGradient(ox - hw, oy, ox + hw, oy);
    g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(0.5, `rgba(235,250,255,${0.9 * env})`); g.addColorStop(1, 'rgba(120,210,255,0)');
    c.fillStyle = g; c.fillRect(ox - hw, oy - 1.7, hw * 2, 3.4);
    // expanding shock rings
    c.globalAlpha = env * 0.9; c.strokeStyle = '#8fe2ff'; c.lineWidth = 3.2 * (1 - kr * 0.55);
    c.beginPath(); c.arc(ox, oy, 8 + 34 * kr, 0, TAU); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.arc(ox, oy, 5 + 24 * kr, 0, TAU); c.stroke();
    c.restore();
    // star flare
    star4(c, ox, oy, 22 + 12 * env, '#8fe2ff', 0.9 * env, 0.14);
    star4(c, ox, oy, 13 + 7 * env, '#ffffff', env, 0.3);
    // orb core
    const r = 6.5 + 3.2 * env;
    const og = c.createRadialGradient(ox - r * 0.25, oy - r * 0.25, r * 0.1, ox, oy, r);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#bfeeff'); og.addColorStop(0.8, '#4fa8ff'); og.addColorStop(1, 'rgba(60,130,255,0.25)');
    c.save(); c.globalAlpha = Math.min(1, env * 1.2); c.fillStyle = og; c.beginPath(); c.arc(ox, oy, r, 0, TAU); c.fill(); c.restore();
    // orbiting motes
    for (let i = 0; i < 4; i++) { const a = t * 9 + i * Math.PI / 2, rr2 = 13 + 10 * kr; star4(c, ox + Math.cos(a) * rr2, oy + Math.sin(a) * rr2 * 0.8, 4.2, '#dff7ff', 0.85 * env, 0.3); }
  }

  function drawFrontFx(c, q, t) {
    const fx = q.fx; if (!fx) return;
    if (fx.attack) drawAttackFx(c, fx, t);
    else if (fx.cast) drawCastFx(c, fx, t);
  }

  // ---------------- scarf: two crimson swallow-tail ribbons ----------------
  S.drawScarf = function (c, p, t) {
    const pts = p.scarf; if (!pts || !pts.length) return;
    const n = pts.length;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    for (let r = 1; r >= 0; r--) {
      const use = [];
      for (let i = 0; i < n - r; i++) {
        const pt = pts[i];
        use.push(r === 0 ? [pt.x, pt.y] : [pt.x, pt.y + 1.2 + Math.sin(t * 6.5 + i * 0.9) * 0.9]);
      }
      const m = use.length; if (m < 3) continue;
      const L = [], Rt = [], N = [];
      for (let i = 0; i < m; i++) {
        const a = use[Math.max(0, i - 1)], b = use[Math.min(m - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
        const nx = -ty, ny = tx, k = i / (m - 1);
        const hw = (r === 0 ? 3.9 : 3.1) * (1 - k * 0.6) * (1 + 0.1 * Math.sin(t * 8 + i * 1.2 + r * 2));
        N.push([nx, ny, tx, ty, hw]);
        L.push([use[i][0] + nx * hw, use[i][1] + ny * hw]); Rt.push([use[i][0] - nx * hw, use[i][1] - ny * hw]);
      }
      const e = use[m - 1], nt = N[m - 1];
      c.beginPath(); c.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i < m; i++) c.lineTo(L[i][0], L[i][1]);
      // swallow-tail fork
      c.lineTo(e[0] + nt[2] * 6.0 + nt[0] * nt[4] * 0.75, e[1] + nt[3] * 6.0 + nt[1] * nt[4] * 0.75);
      c.lineTo(e[0] - nt[2] * 0.8, e[1] - nt[3] * 0.8);
      c.lineTo(e[0] + nt[2] * 5.2 - nt[0] * nt[4] * 0.75, e[1] + nt[3] * 5.2 - nt[1] * nt[4] * 0.75);
      for (let i = m - 1; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]);
      c.closePath();
      c.fillStyle = r === 0 ? P.scarf : P.scarfDk; c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      // highlight along the upper edge + fold shade
      c.beginPath(); c.moveTo(L[1][0], L[1][1]); for (let i = 2; i < m - 1; i++) c.lineTo(L[i][0], L[i][1]);
      c.strokeStyle = r === 0 ? U.hexA(P.scarfHi, 0.85) : U.hexA('#d24a58', 0.6); c.lineWidth = r === 0 ? 1.25 : 0.9; c.stroke();
      const mid = Math.floor(m * 0.6);
      c.beginPath(); c.moveTo(use[mid][0], use[mid][1]); c.lineTo(e[0] + nt[2] * 3, e[1] + nt[3] * 3);
      c.strokeStyle = U.hexA(P.scarfDeep, r === 0 ? 0.55 : 0.4); c.lineWidth = 1.0; c.stroke();
    }
    c.restore();
  };

  // ---------------- world-space auras (charge / mend) ----------------
  function drawAuras(c, p, t) {
    if (p.charging) {
      const need = p.chargeNeed || 0.42, frac = U.clamp((p.chargeT || 0) / need, 0, 1), ready = frac >= 1;
      const fx = p.facing || 1, gx = p.x + fx * 9, gy = p.y - 25;
      Art.glow(c, gx, gy, ready ? 36 + Math.sin(t * 20) * 4 : 22 + frac * 10, ready ? '#59b7ff' : '#3f8fe8', ready ? 0.5 + 0.1 * Math.sin(t * 20) : 0.22 + frac * 0.16);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      c.strokeStyle = ready ? `rgba(214,246,255,${0.8 + 0.2 * Math.sin(t * 26)})` : 'rgba(108,196,255,.85)'; c.lineWidth = 2.4;
      c.beginPath(); c.arc(p.x, p.y - 21, 27, -Math.PI / 2, -Math.PI / 2 + TAU * frac); c.stroke();
      // little motes drawn toward the blade
      for (let i = 0; i < 4; i++) { const a = t * (ready ? 7 : 3.2) + i * 1.57, rr2 = ready ? 17 : 24 - frac * 8; c.fillStyle = ready ? '#dff7ff' : '#8fd4ff'; c.globalAlpha = 0.5 + 0.4 * frac; c.beginPath(); c.arc(p.x + Math.cos(a) * rr2, p.y - 21 + Math.sin(a) * rr2 * 0.85, 1.8, 0, TAU); c.fill(); }
      c.restore();
      if (ready) star4(c, gx + fx * 7, gy - 2, 12 + Math.sin(t * 24) * 2.5, '#dff7ff', 0.9, 0.18);
    }
    if (p.mendHold > 0) {
      const k = U.clamp(p.mendHold / p.mendTime, 0, 1);
      Art.glow(c, p.x, p.y - 18, 40 + k * 24, '#8ff0c0', 0.3 + k * 0.25);
      c.save(); c.strokeStyle = `rgba(150,255,210,${0.35 + k * 0.5})`; c.lineWidth = 2.6; c.beginPath(); c.arc(p.x, p.y - 16, 20 + k * 12, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore();
    }
  }

  // ---------------- main sprite entry ----------------
  S.wren = function (c, p, t) {
    const dead = !!p.dead, castT = p.castT || 0, dashT = p.dashT || 0, hurtT = p.hurtT || 0, attackT = p.attackT || 0;
    const spd = Math.abs(p.vx || 0), moving = spd > 26;
    // soft ground shadow
    const shA = dead ? 0.3 * U.clamp(1 - p.deadT / 1.15, 0, 1) : (p.onGround ? 0.34 : 0.2);
    const shW = dead ? 21 : (spd > 150 && p.onGround ? 14 : 12);
    c.fillStyle = `rgba(0,0,0,${shA})`; c.beginPath(); c.ellipse(p.x, p.y + 1, shW, 3.4, 0, 0, TAU); c.fill();
    S.drawScarf(c, p, t);
    if (dead && p.deadT > 1.15) return;
    // pick the animation
    let q;
    if (dead) q = poseDead(p, t);
    else if (hurtT > 0) q = poseHurt(p, t);
    else if (dashT > 0) q = poseDash(p, t);
    else if (attackT > 0) q = poseAttack(p, t);
    else if (castT > 0) q = poseCast(p, t);
    else if (!p.onGround) q = poseJump(p, t);
    else if (spd > 150) q = poseRun(p, t);
    else if (moving) q = poseWalk(p, t);
    else q = poseIdle(p, t);
    c.save(); c.translate(p.x, p.y);
    if (dead) c.globalAlpha = p.deadT > 0.72 ? U.clamp(1 - (p.deadT - 0.72) / 0.42, 0, 1) : 1;
    c.scale(p.facing || 1, 1);
    if (!dead && p.iframes > 0 && hurtT <= 0 && dashT <= 0 && Math.floor(t * 24) % 2 === 0) c.globalAlpha *= 0.55;
    if (q.fx) {
      if (dashT > 0 && !dead && hurtT <= 0) drawDashFx(c, q, t);
      else if (q.fx.hurt) drawHurtFx(c, q.fx, t);
      drawBackFx(c, q, t);
    }
    drawRig(c, q, t);
    drawFrontFx(c, q, t);
    c.restore();
    drawAuras(c, p, t);
  };

  // ---------------- Echo Pulse projectile (player's Resonant Wave) ----------------
  const origProjectile = S.projectile;
  function drawEchoWave(c, pr, t) {
    const x = pr.x, y = pr.y, dir = Math.sign(pr.vx) || 1;
    const lifeK = U.clamp((pr.life === undefined ? 0.5 : pr.life) / 0.8, 0, 1);
    const a = U.clamp((1 - lifeK) * 9, 0, 1) * U.clamp(lifeK * 7, 0, 1), cy = y - 27;
    c.save(); c.translate(x, cy); c.scale(dir, 1);
    Art.glow(c, 4, 0, 52, '#3f9cff', 0.55 * a);
    // trailing speed wisps
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const yy = -20 + i * 10 + Math.sin(t * 30 + i * 1.7) * 1.5, x0 = -16 - (i % 2) * 8, x1 = x0 - 28 - (i * 13) % 18;
      c.globalAlpha = a * (0.35 + 0.12 * (i % 3)); c.strokeStyle = i % 2 ? '#bfeeff' : '#6cc4ff'; c.lineWidth = i % 2 ? 1.6 : 2.2;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
    }
    c.restore();
    // crescent pulse: outer echo, blue body, cyan inner, white-hot edge
    arcCrescent(c, -26, 0, 50, -0.95, 0.95, 7, '#2f7fe8', a * 0.55, 0);
    arcCrescent(c, -26, 0, 45, -0.95, 0.95, 16, '#3f9cff', a * 0.95, 0);
    arcCrescent(c, -25, 0, 45, -0.78, 0.78, 9.5, '#a8e6ff', a, 0);
    arcCrescent(c, -24, 0, 45, -0.46, 0.46, 4.6, '#ffffff', a, 0);
    // core orb riding the crest
    const r = 8.0 + 1.4 * Math.sin(t * 22);
    Art.glow(c, 1, 0, 22, '#8fe2ff', 0.8 * a);
    const g = c.createRadialGradient(1, -1.5, 0.5, 2, 0, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#c8f2ff'); g.addColorStop(1, 'rgba(79,168,255,0.15)');
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(2, 0, r, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.restore();
    star4(c, x + dir * 9, cy, 17, '#8fe2ff', 0.85 * a, 0.15);
    star4(c, x + dir * 9, cy, 11, '#ffffff', 0.95 * a, 0.26);
  }
  S.projectile = function (c, pr, t) {
    if (pr.kind === 'wave' && pr.fromPlayer) { drawEchoWave(c, pr, t); return; }
    origProjectile(c, pr, t);
  };

  TLE.HeroArt = { P, poly, ell, line, limb, mix, mixPt, tp, star4, arcCrescent, bladeGhost, drawSword, drawHead, drawRig, CAST_T, DASH_T, poses: { poseIdle, poseWalk, poseRun, poseJump, poseDash, poseAttack, poseCast, poseHurt, poseDead } };
})();
