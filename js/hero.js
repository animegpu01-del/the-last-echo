/* The Last Echo — hero art: the little white-hooded wanderer (official main character)
   Look (per reference sheet): round white hood with two pointed tufts, dark navy face opening
   with pale grey-blue visor eyes, small orange scarf (collar + hanging front tail + trailing
   ribbon), compact white poncho cloak, stubby dark legs/boots, and a short silver leaf-blade
   with an orange-wrapped hilt held forward.
   Animations: idle, walk, run, jump (rise / apex / fall), attack (wind-up / swing / impact /
   recovery, side / up / down), heavy, dash, Echo Pulse cast, charge, mend, hurt and death. */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TAU = Math.PI * 2, Art = TLE.Art;
  const S = TLE.Sprites;
  const rr = S.rr;

  const P = {
    out: '#0b1024',
    cloak: '#f8faff', cloakSh: '#cfd8ec', cloakDk: '#a3afcd', cloakDeep: '#7d89ab',
    face: '#1b2342', faceLt: '#2c3860', faceDk: '#111731',
    visor: '#8794b3', visorLt: '#c6d1e8', visorDk: '#5d6a8c', pupil: '#0d1329',
    orange: '#f68a1e', orangeLt: '#ffb347', orangeHi: '#ffd685', orangeDk: '#c05a10', orangeDeep: '#843a0a',
    leg: '#2a3354', legLt: '#4d5c88', legDk: '#141a33',
    blade: '#fdfeff', bladeMid: '#e2e9f7', bladeSh: '#aab7d4',
    steel: '#a7b1c6', steelLt: '#dde4f2', steelDk: '#5d687f',
    hilt: '#f28c24', hiltLt: '#ffc264', hiltDk: '#b4560f',
    cyan: '#7fdcff', cyanLt: '#dff6ff', blue: '#3f9cff',
    // legacy aliases kept harmless for shared helpers
    hair: '#f8faff', hairSh: '#cfd8ec', hairDk: '#a3afcd', hairDeep: '#7d89ab',
    eye: '#8794b3', eyeLt: '#c6d1e8', eyeHi: '#ffffff', eyeDk: '#5d6a8c',
    cloakOuter: '#f8faff', crimson: '#f68a1e', crimsonLt: '#ffb347', crimsonHi: '#ffd685', crimsonDk: '#c05a10',
    belt: '#f28c24', beltLt: '#ffc264', buckle: '#ffd36e', boot: '#141a33',
    grip: '#f28c24', gripLt: '#ffc264',
  };
  const OUT = P.out;
  const DASH_T = (TLE.PLAYER && TLE.PLAYER.DASH_DUR) || 0.17;
  const CAST_T = 0.34;
  const HEAD_Y = -26.6;

  // ---------------- small helpers ----------------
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
  function limb(c, pts, w, col) { line(c, pts, w + 2.4, OUT); line(c, pts, w, col); }
  function clamp01(k) { return U.clamp(k, 0, 1); }
  function sm(k) { k = clamp01(k); return k * k * (3 - 2 * k); }
  function eOut(k) { return 1 - Math.pow(1 - clamp01(k), 3); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function bez(a, b, d, k) { const u = 1 - k; return [u * u * a[0] + 2 * u * k * b[0] + k * k * d[0], u * u * a[1] + 2 * u * k * b[1] + k * k * d[1]]; }

  // 4-point sparkle
  function star4(c, x, y, r, col, alpha, thin) {
    if (alpha <= 0.01 || r <= 0.2) return;
    const t = thin || 0.24;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, alpha); c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x + r * t, y - r * t, x + r, y);
    c.quadraticCurveTo(x + r * t, y + r * t, x, y + r);
    c.quadraticCurveTo(x - r * t, y + r * t, x - r, y);
    c.quadraticCurveTo(x - r * t, y - r * t, x, y - r);
    c.fill(); c.restore();
  }
  // chunky plus-sparkle (hurt impact)
  function plusSpark(c, x, y, r, alpha) {
    if (alpha <= 0.01 || r <= 0.2) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    c.strokeStyle = '#bfe9ff'; c.lineWidth = Math.max(2.2, r * 0.95); c.globalAlpha = Math.min(1, alpha) * 0.32;
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    c.globalAlpha = Math.min(1, alpha); c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.1, r * 0.44);
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    c.restore();
  }

  // tapered luminous arc (thick toward a1, feathering out at a0)
  function arcCrescent(c, px, py, r, a0, a1, w, col, alpha, inner) {
    if (Math.abs(a1 - a0) < 0.04 || alpha <= 0.01) return;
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

  // ---------------- sword: long silver blade with a faint red magical glow ----------------
  // (x, y) is the middle of the grip, ang = direction the blade points
  function drawSword(c, x, y, ang, o) {
    o = o || {};
    const L = o.len || 15.5, glow = o.glow || 0, tip = 3.0 + L;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (glow > 0.02) Art.glow(c, 6, 0, 9 + 7 * glow, '#7fd4ff', 0.45 * Math.min(1.5, glow));
    // pommel
    ell(c, -4.4, 0, 1.9, 1.9, P.hiltLt, OUT, 1.3);
    // guard: small steel wings around an orange heart
    poly(c, [[1.3, -3.8], [3.0, -3.3], [3.4, 0], [3.0, 3.3], [1.3, 3.8], [2.0, 0]], '#dfe6f4', OUT, 1.3);
    // grip: orange wrap
    rr(c, -3.7, -1.4, 4.4, 2.8, 1.1); c.fillStyle = P.hilt; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.25; c.stroke();
    line(c, [[-2.7, -1.1], [-1.9, 1.1]], 1.0, P.hiltLt); line(c, [[-1.2, -1.1], [-0.4, 1.1]], 1.0, P.hiltDk); line(c, [[0.2, -1.1], [0.7, 0.3]], 1.0, P.hiltLt);
    // blade: short silver leaf-blade
    const bg = c.createLinearGradient(3, -5, tip, 5); bg.addColorStop(0, P.blade); bg.addColorStop(0.55, P.blade); bg.addColorStop(1, P.bladeSh);
    c.beginPath();
    c.moveTo(3.0, -1.8);
    c.quadraticCurveTo(3.0 + L * 0.42, -3.0, tip, -0.25);
    c.quadraticCurveTo(tip + 0.6, 0, tip, 0.3);
    c.quadraticCurveTo(3.0 + L * 0.44, 3.1, 3.0, 1.9);
    c.closePath();
    c.fillStyle = bg; c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    line(c, [[4.2, -0.95], [3.0 + L * 0.72, -0.8]], 0.95, '#ffffff');
    line(c, [[4.2, 0.85], [3.0 + L * 0.58, 1.1]], 0.85, P.bladeMid);
    if (glow > 0.02) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, glow);
      line(c, [[3.6, 0.1], [tip - 0.8, 0]], 2.2, '#8fdcff'); c.restore();
    }
    c.restore();
  }

  // ---------------- head: messy white hair over a shadow face with glowing red eyes ----------------
  function drawHead(c, hy, o) {
    o = o || {};
    const sw = o.sw || 0, expr = o.expr || 'open', dy = o.dy || 0, dx = o.dx || 0, rot = o.rot || 0;
    c.save(); c.translate(dx, hy + dy); c.rotate(rot);
    // two pointed hood tufts (sweep back when running / dashing / falling)
    poly(c, [[-5.8, -5.2], [-10.2 - sw * 2.6, -10.6 - sw * 0.5], [-6.6 + sw * 0.3, -6.8], [-4.2, -8.8]], P.cloak, OUT, 1.8);
    poly(c, [[4.6, -6.6], [8.8 - sw * 1.8, -11.4 - sw * 0.4], [8.4 + sw * 0.2, -6.2], [6.2, -9.0]], P.cloak, OUT, 1.8);
    poly(c, [[-6.4, -6.6], [-8.6 - sw * 1.8, -9.9], [-6.6, -7.4]], P.cloakSh);
    poly(c, [[6.6, -7.2], [8.1 - sw * 1.1, -10.0], [7.7, -6.9]], P.cloakSh);
    // round white hood
    ell(c, 0, 0, 9.9, 9.3, P.cloak, null);
    c.save(); c.beginPath(); c.ellipse(0, 0, 9.9, 9.3, 0, 0, TAU); c.clip();
    ell(c, -3.4, 6.2, 10.4, 6.2, P.cloakSh, null, 0, -0.42);
    ell(c, -6.6, -1.2, 5.0, 8.6, U.hexA(P.cloak, 0.8), null, 0, -0.15);
    c.restore();
    ell(c, 0, 0, 9.9, 9.3, null, OUT, 2.0);
    // soft white rim highlight (upper-left)
    c.save(); c.globalAlpha = 0.85; c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.lineCap = 'round';
    c.beginPath(); c.ellipse(0, 0, 7.8, 7.2, 0, Math.PI * 1.06, Math.PI * 1.5); c.stroke(); c.restore();
    // dark face opening
    ell(c, 2.7, 1.1, 6.5, 6.0, P.face, OUT, 1.6);
    const vg = c.createRadialGradient(5.4, -0.2, 0.6, 4.2, 1.4, 6.6);
    vg.addColorStop(0, P.faceLt); vg.addColorStop(0.6, P.face); vg.addColorStop(1, P.faceDk);
    c.save(); c.beginPath(); c.ellipse(2.7, 1.1, 5.5, 5.0, 0, 0, TAU); c.fillStyle = vg; c.fill(); c.restore();
    // pale grey-blue visor eyes
    if (expr === 'closed' || expr === 'dead') {
      line(c, [[-0.9, 2.2], [0.5, 2.9], [1.9, 2.2]], 1.35, P.visor);
      line(c, [[3.4, 2.4], [5.0, 3.1], [6.6, 2.3]], 1.45, P.visorLt);
    } else if (expr === 'hurt') {
      line(c, [[-1.2, 0.2], [0.9, 1.5], [-1.2, 2.8]], 1.4, P.visor);
      line(c, [[7.0, 0.1], [4.7, 1.5], [7.0, 2.9]], 1.55, P.visorLt);
    } else {
      const fierce = expr === 'fierce';
      const eyF = fierce ? 1.55 : 2.55, eyN = fierce ? 1.95 : 3.15;
      // far eye
      ell(c, 0.15, 1.25, 1.5, eyF, P.visor, '#0f152e', 0.85, 0.08);
      ell(c, 0.2, 1.45, 0.5, fierce ? 0.8 : 1.05, P.pupil); ell(c, 0.42, 0.3, 0.42, 0.55, '#ffffff');
      // near eye
      ell(c, 4.95, 1.3, 2.15, eyN, P.visorLt, '#0f152e', 0.9, 0.08);
      c.save(); c.beginPath(); c.ellipse(4.95, 1.3, 2.15, eyN, 0.08, 0, TAU); c.clip();
      ell(c, 5.3, 2.7, 1.7, 1.9, P.visor, null, 0, 0.1);
      c.restore();
      ell(c, 5.15, 1.55, 0.62, fierce ? 0.95 : 1.35, P.pupil); ell(c, 4.25, -0.25, 0.62, 1.0, '#ffffff');
      if (fierce) {
        line(c, [[1.4, -1.5], [7.3, 0.05]], 2.0, P.face, false);
        line(c, [[-1.7, -0.9], [1.6, 0.0]], 1.7, P.face, false);
      }
    }
    // hood brow shadow across the top of the face opening
    c.save(); c.beginPath(); c.ellipse(2.7, 1.1, 6.5, 6.0, 0, 0, TAU); c.clip();
    ell(c, 1.8, -5.8, 8.6, 2.6, U.hexA(OUT, 0.38), null, 0, -0.08);
    c.restore();
    c.restore();
  }

  // ---------------- cloak body: compact white poncho from neck to thighs ----------------
  function cloakPath(c, q) {
    const fl = q.flow || 0, lf = q.lift || 0, ff = (q.frontFlow || 0) * 0.45;
    c.beginPath();
    c.moveTo(-4.8, -20.2);
    c.quadraticCurveTo(-9.6 - fl * 1.25, -12.8 - lf * 0.55, -8.3 - fl, -6.4 - lf);
    c.quadraticCurveTo(-8.0 - fl, -4.6 - lf * 0.8, -5.2 - fl * 0.5, -5.0 - lf * 0.5);
    c.lineTo(5.6 + ff * 0.6, -5.3);
    c.quadraticCurveTo(8.3 + ff, -5.4, 8.3 + ff, -7.0);
    c.quadraticCurveTo(7.6 + ff * 0.4, -13.2, 4.8, -20.2);
    c.closePath();
  }
  function drawCloak(c, q, t) {
    const fl = q.flow || 0, lf = q.lift || 0, ff = (q.frontFlow || 0) * 0.45;
    cloakPath(c, q); c.fillStyle = P.cloak; c.fill();
    c.save(); cloakPath(c, q); c.clip();
    // lower hem shade band
    c.beginPath(); c.moveTo(-20, -2); c.lineTo(14, -2); c.lineTo(14, -7.6);
    c.quadraticCurveTo(1.5, -4.3, -20 - fl, -9.2 - lf * 0.45); c.closePath(); c.fillStyle = P.cloakSh; c.fill();
    // back edge shade
    c.beginPath(); c.moveTo(-5.4, -21);
    c.quadraticCurveTo(-11.2 - fl * 1.25, -13.2 - lf * 0.55, -10.4 - fl, -5.4 - lf);
    c.lineTo(-6.4 - fl * 0.7, -5.0 - lf * 0.6);
    c.quadraticCurveTo(-8.4 - fl * 0.8, -12.4 - lf * 0.5, -2.4, -21);
    c.closePath(); c.fillStyle = P.cloakDk; c.fill();
    // folds
    line(c, [[-3.6, -6.8], [-2.6, -9.6], [-1.8, -11.2]], 1.0, U.hexA(P.cloakDeep, 0.5));
    line(c, [[2.6, -11.4], [2.0, -8.6], [2.6, -6.6]], 1.0, U.hexA(P.cloakDeep, 0.42));
    // bright front edge
    line(c, [[7.8 + ff, -8.2], [6.6 + ff * 0.5, -13.0], [4.6, -18.6]], 1.1, '#ffffff');
    c.restore();
    cloakPath(c, q); c.strokeStyle = OUT; c.lineWidth = 2.0; c.lineJoin = 'round'; c.stroke();
  }

  // ---------------- orange scarf: neck collar + hanging front tail ----------------
  function drawScarfFront(c, q, t) {
    const swy = q.tailSway || 0, wind = q.tailWind || 0;
    const len = 9.4 + Math.abs(wind) * 0.5, sway = swy * 0.8 + Math.sin(t * 3.1) * 0.3;
    const ty = -17.6 + len;
    c.beginPath();
    c.moveTo(0.8, -18.4); c.lineTo(3.9, -18.2);
    c.quadraticCurveTo(4.4 + wind * 0.45 + sway * 0.35, -18.2 + len * 0.55, 3.6 + wind * 0.8 + sway - 0.4, ty);
    c.lineTo(1.4 + wind * 0.8 + sway - 0.4, ty - 1.1);
    c.quadraticCurveTo(0.7 + wind * 0.35 + sway * 0.3, -18.2 + len * 0.5, 0.8, -18.4);
    c.closePath(); c.fillStyle = P.orange; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.55; c.lineJoin = 'round'; c.stroke();
    line(c, [[3.1, -17.0], [3.2 + wind * 0.4 + sway * 0.4, -18.2 + len * 0.6], [3.0 + wind * 0.75 + sway, ty - 1.5]], 1.05, P.orangeLt);
    line(c, [[1.6, -17.2], [1.8 + wind * 0.3 + sway * 0.3, -18.2 + len * 0.55]], 0.9, P.orangeDk);
    // collar wrapped under the chin
    c.beginPath();
    c.moveTo(-5.4, -18.8); c.quadraticCurveTo(0.4, -15.6, 6.4, -18.3);
    c.quadraticCurveTo(6.9, -16.4, 5.8, -15.0); c.quadraticCurveTo(0.2, -13.4, -4.8, -16.2);
    c.closePath(); c.fillStyle = P.orange; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.65; c.lineJoin = 'round'; c.stroke();
    line(c, [[-3.4, -17.2], [0.4, -15.3], [4.6, -16.9]], 1.05, P.orangeLt);
    line(c, [[-3.6, -16.2], [0.1, -14.5], [2.8, -15.2]], 0.95, P.orangeDk);
  }

  // ---------------- torso: dark leather armor, high collar, belt with buckle ----------------
  function drawTorso(c, q, t) {
    // neck in shadow
    rr(c, -1.4, -24.6, 3.6, 3.4, 1.2); c.fillStyle = P.skin; c.fill();
    c.fillStyle = U.hexA(OUT, 0.45); c.fillRect(-1.4, -24.6, 3.6, 1.6);
    // chest / shoulders
    c.beginPath();
    c.moveTo(-5.2, -22.2); c.quadraticCurveTo(0, -24.4, 5.4, -22.2);
    c.lineTo(4.4, -11.6); c.quadraticCurveTo(0, -10.2, -4.4, -11.6);
    c.closePath();
    c.fillStyle = P.armor; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.9; c.lineJoin = 'round'; c.stroke();
    c.save();
    c.beginPath();
    c.moveTo(-5.2, -22.2); c.quadraticCurveTo(0, -24.4, 5.4, -22.2);
    c.lineTo(4.4, -11.6); c.quadraticCurveTo(0, -10.2, -4.4, -11.6);
    c.closePath(); c.clip();
    // diagonal chest strap + shading
    line(c, [[-5, -21.5], [3.5, -12.5]], 2.6, P.armorDk);
    line(c, [[-5, -21.5], [3.5, -12.5]], 1.1, P.armorLt);
    ell(c, -3.4, -15, 3.4, 6.5, U.hexA(OUT, 0.3), null, 0, 0.25);
    line(c, [[4.4, -20], [3.6, -13]], 1.1, '#ffffff');
    c.restore();
    // small strap buckle on the chest
    rr(c, 0.4, -17.6, 2.8, 2.2, 0.6); c.fillStyle = P.steelDk; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
    // belt with a gold buckle and red gem
    rr(c, -4.9, -12.6, 9.8, 3.1, 1.0); c.fillStyle = P.belt; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    line(c, [[-4.2, -11.9], [4.2, -11.9]], 0.9, P.beltLt);
    rr(c, 1.2, -12.4, 3.0, 2.7, 0.7); c.fillStyle = P.buckle; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.15; c.stroke();
    ell(c, 2.7, -11.05, 0.72, 0.72, P.eye);
    // high dark collar (the hood's remnant) with a crimson inner edge
    c.beginPath();
    c.moveTo(-5.0, -23.4); c.quadraticCurveTo(0, -25.6, 5.8, -23.2);
    c.quadraticCurveTo(6.4, -20.6, 5.2, -19.2); c.quadraticCurveTo(0, -20.8, -4.2, -19.6);
    c.quadraticCurveTo(-5.6, -21.2, -5.0, -23.4);
    c.closePath();
    c.fillStyle = P.cloak; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke();
    line(c, [[-3.4, -21.8], [0, -20.2], [4.4, -21.4]], 1.0, P.crimsonLt);
  }

  // ---------------- legs, boots & arms ----------------
  function drawLeg(c, hip, foot, front) {
    const col = front ? P.leg : P.legDk;
    limb(c, [hip, foot], 3.7, col);
    line(c, [[mix(hip[0], foot[0], 0.35) - 0.9, mix(hip[1], foot[1], 0.35)], [mix(hip[0], foot[0], 0.78) - 0.7, mix(hip[1], foot[1], 0.78) - 0.1]], 0.9, front ? P.legLt : U.hexA(P.legLt, 0.5));
    ell(c, foot[0] + 0.35, foot[1] + 0.35, 2.45, 1.75, col, OUT, 1.6, 0.08);
  }
  function drawArmBack(c, q) {
    // empty glove hanging at the left side
    limb(c, [[-4.4, -20.2], [-5.8, -15.6], [-5.4, -12.2]], 3.4, P.armorDk);
    ell(c, -5.4, -11.6, 1.9, 2.1, P.grip, OUT, 1.4);
  }
  function drawArmSword(c, q, t) {
    const sh = [3.2, -15.4];
    const ca = Math.cos(q.sa), sa = Math.sin(q.sa);
    const hand = [q.gx - ca * 0.6, q.gy - sa * 0.6];
    // white sleeve: shoulder -> slightly bent elbow -> hand
    limb(c, [sh, [mix(sh[0], hand[0], 0.55) + 0.9, mix(sh[1], hand[1], 0.55) + 0.9], hand], 3.8, P.cloak);
    // hand (white mitten)
    ell(c, hand[0], hand[1], 2.45, 2.45, P.cloakSh, OUT, 1.6);
    ell(c, hand[0] - 0.3, hand[1] - 0.4, 1.3, 1.2, P.cloak);
    drawSword(c, q.gx, q.gy, q.sa, { glow: q.saLume || 0 });
  }

  // ---------------- rig ----------------
  function drawRig(c, q, t) {
    drawLeg(c, q.hipB, q.footB, false);
    drawLeg(c, q.hipF, q.footF, true);
    c.save();
    c.translate(0, -9.5); c.rotate(q.tilt || 0); c.translate(0, 9.5 + (q.bob || 0));
    drawCloak(c, q, t);
    drawScarfFront(c, q, t);
    drawHead(c, HEAD_Y, { dx: 0.6 + (q.headDx || 0), dy: q.headDy || 0, rot: q.headRot || 0, sw: q.sw || 0, expr: q.expr || 'open' });
    drawArmSword(c, q, t);
    c.restore();
  }

  // ---------------- pose helpers ----------------
  function base() {
    return {
      bob: 0, tilt: 0, headDx: 0, headDy: 0, headRot: 0, sw: 0,
      flow: 1.1, lift: 0.3, frontFlow: 0, tailSway: 0, tailWind: 0,
      hipF: [2.4, -8.3], hipB: [-2.3, -8.3], footF: [2.6, -1.9], footB: [-2.5, -1.9],
      gx: 7.7, gy: -11.4, sa: 0.17, saLume: 0, expr: 'open', fx: null,
    };
  }
  function blend(a, b, k) {
    if (k <= 0.001) return a; if (k >= 0.999) return b;
    const o = {};
    for (const key in a) {
      const va = a[key], vb = b[key];
      if (typeof va === 'number' && typeof vb === 'number') o[key] = mix(va, vb, k);
      else if (Array.isArray(va) && Array.isArray(vb)) o[key] = va.map((v, i) => mix(v, vb[i], k));
      else o[key] = k < 0.5 ? va : vb;
    }
    for (const key in b) if (!(key in o)) o[key] = b[key];
    return o;
  }
  function clonePose(q) { const o = {}; for (const k in q) o[k] = Array.isArray(q[k]) ? q[k].slice() : q[k]; return o; }

  // 1. Idle — weight settled, cloak pooled behind, sword lowered, hair breathing in the still air
  function poseIdle(p, t) {
    const q = base(), b = Math.sin(t * 2.3);
    q.bob = 0.4 + b * 0.45;
    q.headDy = Math.sin(t * 2.3 - 0.55) * 0.3;
    q.flow = 1.1 + Math.sin(t * 1.9) * 0.5;
    q.lift = 0.35 + Math.sin(t * 1.9 + 0.6) * 0.15;
    q.tailSway = Math.sin(t * 2.1) * 0.9;
    q.sw = 0.12 + Math.sin(t * 1.7) * 0.08;
    q.gx = 7.7; q.gy = -11.4 + b * 0.5; q.sa = 0.17 + Math.sin(t * 2.3) * 0.04;
    if (p.charging) {
      // braces and raises the glowing blade while Bellbreaker charges
      const need = p.chargeNeed || 0.42, frac = U.clamp((p.chargeT || 0) / need, 0, 1), ready = frac >= 1;
      q.bob = 1.1; q.tilt = 0.05; q.gx = 8.6; q.gy = -14.2 - frac * 3.4; q.sa = -0.62 - frac * 0.42 + (ready ? Math.sin(t * 42) * 0.035 : 0);
      q.expr = ready ? 'fierce' : 'open'; q.saLume = 0.4 + frac * 0.9; q.flow = 1.8; q.tailWind = -0.5; q.sw = 0.3;
      q.footF = [3.5, -1.7]; q.footB = [-3.3, -1.7];
    }
    return q;
  }

  // 2. Walk — steady stride, cloak swaying at his back
  function poseWalk(p, t) {
    const q = base(), w = p.animT * 13, s = Math.sin(w), cs = Math.cos(w), b2 = Math.sin(w * 2);
    q.bob = 0.3 + b2 * 0.7;
    q.tilt = 0.05;
    q.footF = [1.1 + 4.3 * s, -1.7 - Math.max(0, cs) * 1.9];
    q.footB = [-1.1 - 4.3 * s, -1.7 - Math.max(0, -cs) * 1.9];
    q.flow = 1.6 + b2 * 0.6; q.lift = 0.6 + b2 * 0.4;
    q.tailSway = Math.sin(w * 2 - 0.6) * 1.2; q.tailWind = -0.5 + b2 * 0.25; q.sw = 0.25;
    q.gx = 7.8; q.gy = -11.5 + b2 * 0.55; q.sa = 0.14 + b2 * 0.05;
    q.headDy = b2 * 0.25; q.headRot = -0.015;
    return q;
  }

  // 3. Run — leaning sprint, cloak and hair streaming back, crimson lining flashing
  function poseRun(p, t) {
    const q = base(), w = p.animT * 19, s = Math.sin(w), cs = Math.cos(w), b2 = Math.sin(w * 2);
    q.bob = -0.3 + Math.abs(b2) * 0.9;
    q.tilt = 0.19 + b2 * 0.025;
    q.footF = [1.1 + 5.6 * s, -1.7 - Math.max(0, cs) * 3.2 - 0.2];
    q.footB = [-1.1 - 5.6 * s, -1.7 - Math.max(0, -cs) * 3.5 - 0.2];
    q.hipF = [2.0, -8.8]; q.hipB = [-2.6, -8.8];
    q.flow = 4.8 + b2 * 0.9; q.lift = 2.1 + Math.sin(w * 2 + 0.7) * 0.8;
    q.frontFlow = 0.7;
    q.tailSway = -0.4 + b2 * 0.5; q.tailWind = -1.6; q.sw = 0.85;
    q.gx = 8.5; q.gy = -12.1 + b2 * 0.75; q.sa = 0.05 + b2 * 0.05;
    q.headDy = -0.2 + b2 * 0.25; q.headDx = 0.5; q.headRot = -0.05; q.expr = 'fierce';
    return q;
  }

  // 4. Jump — crouched launch, tucked rise, hanging apex, landing fall (sheet frames 1-4)
  function jumpKey(kind) {
    const q = base();
    if (kind === 'rise') {
      q.tilt = -0.05; q.bob = -0.2; q.footF = [3.8, -5.2]; q.footB = [-2.8, -4.6];
      q.flow = 1.9; q.lift = 2.7; q.tailWind = -1.0; q.tailSway = 0.3; q.sw = 0.35;
      q.gx = 8.9; q.gy = -16.4; q.sa = -0.42; q.headRot = -0.06; q.headDy = -0.3;
    } else if (kind === 'apex') {
      q.tilt = 0.02; q.bob = 0.2; q.footF = [3.1, -4.9]; q.footB = [-3.4, -4.0];
      q.flow = 2.8; q.lift = 3.1; q.tailWind = -1.2; q.tailSway = 0.2; q.sw = 0.25;
      q.gx = 8.8; q.gy = -14.6; q.sa = 0.05; q.headRot = 0.0;
    } else {
      q.tilt = 0.09; q.bob = 0.35; q.footF = [2.9, -2.4]; q.footB = [-3.5, -2.1];
      q.flow = 3.6; q.lift = 4.1; q.tailWind = -0.9; q.tailSway = 0.7;
      q.gx = 8.6; q.gy = -12.6; q.sa = 0.34; q.sw = -0.4; q.headRot = 0.04;
    }
    return q;
  }
  function poseJump(p, t) {
    const vy = p.vy || 0;
    if (vy < 0) return blend(jumpKey('rise'), jumpKey('apex'), sm(clamp01(1 + vy / 380)));
    return blend(jumpKey('apex'), jumpKey('fall'), sm(clamp01(vy / 360)));
  }

  // 8. Dash — low forward lunge, sword thrust down-forward, crimson speed streaks
  function poseDash(p, t) {
    const k = clamp01(1 - (p.dashT || 0) / DASH_T), q = base();
    const pulse = Math.sin(Math.min(1, k * 1.15) * Math.PI);
    q.tilt = 0.36 + 0.08 * pulse; q.bob = -1.0 - 0.8 * pulse;
    q.hipF = [2.8, -8.8]; q.hipB = [-2.8, -8.8];
    q.footF = [5.2, -3.2 - pulse * 0.8]; q.footB = [-5.4, -3.6 - pulse * 0.6];
    q.flow = 6.0 + pulse * 1.6; q.lift = 3.2 + pulse * 0.8; q.frontFlow = 1.0;
    q.tailWind = -3.2; q.tailSway = -0.4; q.sw = 1.4;
    q.gx = 9.2; q.gy = -13.4 - pulse * 0.8; q.sa = -0.1 - pulse * 0.06; q.saLume = 0.5;
    q.headRot = -0.16; q.headDx = 0.9; q.headDy = 0.3; q.expr = 'fierce';
    q.fx = { dash: true, k: k };
    return q;
  }

  // 5. Attack — overhead wind-up into a great crimson crescent (plus the game's up / falling strikes)
  function poseAttack(p, t) {
    const heavy = p.attackKind === 'heavy', dir = p.attackDir || 'side';
    const dur = p.attackDur || 0.26, k = clamp01(1 - (p.attackT || 0) / dur);
    const w0 = heavy ? 0.26 : 0.2, s1 = heavy ? 0.6 : 0.55, h1 = heavy ? 0.84 : 0.8;
    const idle = base(); idle.expr = 'fierce';
    const W = base(); W.expr = 'fierce';
    const I = base(); I.expr = 'fierce';
    let ctl;
    if (dir === 'up') {
      W.tilt = 0.1; W.bob = -0.6; W.footF = [3.4, -1.7]; W.footB = [-3.4, -1.7]; W.flow = 1.0; W.lift = 0.4;
      W.gx = 3.8; W.gy = -12.2; W.sa = 0.95; W.headRot = 0.04; W.tailWind = 0.3;
      I.tilt = -0.15; I.bob = 0.6; I.footF = [3.2, -1.7]; I.footB = [-3.0, -1.7]; I.flow = 1.5; I.lift = 2.5; I.frontFlow = 0.8;
      I.gx = 6.6; I.gy = -37.5; I.sa = -1.95; I.headRot = -0.1; I.headDy = 0.3; I.tailWind = -1.2; I.sw = 0.4; I.saLume = heavy ? 1.15 : 0.4;
      ctl = [11.5, -19.5];
    } else if (dir === 'down') {
      W.tilt = -0.1; W.bob = -0.4; W.footF = [3.2, -4.4]; W.footB = [-2.8, -5.0]; W.flow = 2.6; W.lift = 2.9;
      W.gx = 5.8; W.gy = -31.5; W.sa = -1.28; W.headRot = -0.08; W.tailWind = -1.0; W.sw = 0.5; W.saLume = heavy ? 0.6 : 0.2;
      I.tilt = 0.2; I.bob = -0.2; I.footF = [3.4, -4.2]; I.footB = [-3.2, -4.8]; I.flow = 3.4; I.lift = 3.3;
      I.gx = 8.6; I.gy = -9.2; I.sa = 1.08; I.headRot = 0.06; I.tailWind = -0.6; I.sw = -0.4; I.saLume = heavy ? 1.15 : 0.4;
      ctl = [14.2, -23.5];
    } else {
      W.tilt = -0.08; W.bob = 0.4; W.footF = [3.6, -1.7]; W.footB = [-3.2, -1.7]; W.flow = 1.5; W.lift = 1.1;
      W.gx = 3.2; W.gy = -31.2; W.sa = heavy ? -2.35 : -2.15; W.headRot = -0.05; W.tailWind = -0.6; W.sw = 0.5; W.saLume = heavy ? 0.85 : 0.2;
      I.tilt = 0.18; I.bob = -0.5; I.footF = [5.6, -1.7]; I.footB = [-4.6, -1.7]; I.flow = 3.6; I.lift = 2.1; I.frontFlow = 0.6;
      I.gx = 8.8; I.gy = -11.2; I.sa = heavy ? 0.78 : 0.64; I.headRot = 0.04; I.tailWind = -1.5; I.sw = -0.5; I.saLume = heavy ? 1.15 : 0.42;
      ctl = [12.2, -31.5];
    }
    const fx = { attack: true, k: k, heavy: heavy, dir: dir, w0: w0, s1: s1, h1: h1 };
    let q;
    if (k < w0) {
      q = blend(clonePose(idle), W, sm(k / w0));
    } else if (k < s1) {
      const e = sm((k - w0) / (s1 - w0));
      q = blend(W, I, 0.2 + 0.8 * e);
      const gp = bez([W.gx, W.gy], ctl, [I.gx, I.gy], e);
      q.gx = gp[0]; q.gy = gp[1];
      q.sa = mix(W.sa, I.sa, sm(clamp01((e - 0.04) / 0.92)));
      q.saLume = Math.max(q.saLume, heavy ? 1.3 : 0.55);
    } else if (k < h1) {
      const O = clonePose(I); O.gx = I.gx - 0.5; O.gy = I.gy + 0.7; O.sa = I.sa + 0.06; O.flow = I.flow - 0.5; O.lift = I.lift - 0.4;
      q = blend(I, O, sm((k - s1) / (h1 - s1)));
    } else {
      q = blend(clonePose(I), idle, sm((k - h1) / (1 - h1)));
    }
    q.fx = fx;
    return q;
  }

  // Echo Pulse cast — blade raised, crimson orb gathering in front (the game's spell, kept)
  function poseCast(p, t) {
    const k = clamp01(1 - (p.castT || 0) / CAST_T), q = base();
    const push = Math.sin(Math.min(1, k * 1.6) * Math.PI);
    q.tilt = -0.05; q.bob = -0.2 + push * 0.6;
    q.footF = [3.9, -1.7]; q.footB = [-3.8, -1.7]; q.flow = 2.4 + push * 0.8; q.lift = 1.5 + push * 0.5;
    q.gx = 6.6; q.gy = -27.6 - push * 0.6; q.sa = -1.04 - 0.08 * push; q.saLume = 1.0;
    q.headRot = -0.06; q.headDy = 0.15; q.tailWind = -1.2; q.tailSway = 0.6; q.sw = 0.6; q.expr = 'fierce';
    q.fx = { cast: true, k: k };
    return q;
  }

  // 6. Hurt — flinching recoil, head thrown back, eyes squeezed shut
  function poseHurt(p, t) {
    const k = clamp01(1 - (p.hurtT || 0) / 0.28), q = base();
    const a = k < 0.3 ? sm(k / 0.3) : 1 - sm((k - 0.3) / 0.7);
    q.tilt = -0.24 * a; q.bob = -0.8 * a;
    q.footF = [3.8 + 1.2 * a, -1.7 - 2.2 * a]; q.footB = [-3.6 - 1.4 * a, -1.7 - 0.7 * a];
    q.flow = 2.0 + 3.0 * a; q.lift = 1.1 + 2.0 * a; q.tailWind = -2.2 * a; q.tailSway = 0.4; q.sw = 1.0 * a;
    q.headRot = -0.3 * a; q.headDx = -0.7 * a; q.headDy = -0.5 * a; q.expr = a > 0.15 ? 'hurt' : 'open';
    q.gx = 7.6 + 1.8 * a; q.gy = -11.3 - 3.4 * a; q.sa = 0.17 - 0.8 * a;
    q.fx = { hurt: true, k: k };
    return q;
  }

  // 7. Death — marker pose; the kneel-and-collapse itself is drawn by drawDeath
  function poseDead(p, t) { const q = base(); q.dead = true; q.deadT = p.deadT || 0; return q; }

  // ---------------- effects ----------------
  // Dash: crimson speed streaks streaming behind + dark-red afterimages
  function drawDashFx(c, q, t) {
    const k = q.fx.k;
    if (k < 0.34) Art.glow(c, 5, -18, 28, '#8fd8ff', 0.42 * (1 - k / 0.34));
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const seed = ((i * 37) % 11) / 11;
      const yy = -7.5 - i * 3.4 + Math.sin(i * 2.1) * 1.4;
      const ph = (k * 2.2 + seed) % 1;
      const len = 16 + ((i * 13) % 4) * 6 + (i > 4 ? 8 : 0);
      const x1 = -9 - ph * 12 - (i % 3) * 2 - seed * 5, x0 = x1 - len;
      const a = Math.sin(Math.min(1, ph * 1.15) * Math.PI) * (0.7 + 0.18 * ((i * 5) % 3)) * (1 - k * 0.3);
      c.strokeStyle = i % 3 === 0 ? '#e8f9ff' : (i % 3 === 1 ? '#7fd6ff' : '#49a9ff');
      c.globalAlpha = clamp01(a); c.lineWidth = i % 3 === 0 ? 1.9 : 2.8;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
    }
    c.restore();
    // trailing wisps of hair and cloak
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 2; i++) {
      const gx = -i * 9 - k * 6, a = (0.24 - i * 0.07) * Math.sin(Math.min(1, k * 1.3 + 0.15) * Math.PI);
      c.globalAlpha = Math.max(0, a); c.fillStyle = '#9fe2ff';
      c.beginPath(); c.ellipse(gx - 5, -27, 8.4, 6.0, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(gx - 1, -12, 6.2, 4.8, 0, 0, TAU); c.fill();
    }
    c.restore();
  }

  // Hurt: crimson-white impact sparks bursting beside the head
  function drawHurtFx(c, fx, t) {
    const k = fx.k;
    const env = Math.sin(Math.min(1, k * 1.05) * Math.PI), out = eOut(k);
    plusSpark(c, -10.5 - out * 3, -36 - out * 2.5, 3.2 * (0.7 + 0.5 * env), env * 0.95);
    plusSpark(c, 9.5 + out * 2.5, -40.5 - out * 2.5, 2.8 * (0.7 + 0.5 * env), env * 0.9);
    plusSpark(c, 13.5 + out * 2, -30.5 - out * 3.5, 1.9, env * 0.6 * (1 - k));
    star4(c, -12 - out * 4, -30 - out * 3, 6.5 * env, '#9fe2ff', env * 0.8, 0.18);
  }

  // Attack: the great crimson crescent from the sheet, with a white-hot cutting edge
  function drawAttackFx(c, fx, t) {
    const k = fx.k, heavy = fx.heavy, dir = fx.dir;
    const w0 = fx.w0, s1 = fx.s1;
    const pk = (k - w0) / (s1 - w0);
    if (pk <= 0 || k > s1 + 0.24) return;
    const ext = pk <= 1 ? sm(pk) : 1 + Math.min(0.3, (pk - 1) * 0.42);
    const env = clamp01(pk * 7) * clamp01(1 - (k - s1) / 0.24);
    if (env <= 0.01) return;
    let cx, cy, r, a0, a1, tail;
    if (dir === 'up') { cx = 1.8; cy = -26.0; r = heavy ? 28 : 23.5; a0 = 0.8; a1 = -2.3; tail = heavy ? 2.4 : 1.9; }
    else if (dir === 'down') { cx = 1.2; cy = -18.5; r = heavy ? 23.5 : 19.5; a0 = 0.45; a1 = 2.7; tail = heavy ? 2.35 : 1.85; }
    else { cx = 2.0; cy = -24.5; r = heavy ? 30 : 25; a0 = -2.5; a1 = 1.0; tail = heavy ? 2.3 : 1.85; }
    const sgn = Math.sign(a1 - a0);
    const ah = a0 + (a1 - a0) * clamp01(ext, 0, 1.12);
    const tl = tail * clamp01(ext * 1.4 + 0.1, 0.18, 1);
    const aTail = ah - sgn * tl, aMid = ah - sgn * tl * 0.82, aHot = ah - sgn * tl * 0.55;
    // deep crimson halo behind
    arcCrescent(c, cx, cy, r, aTail, ah, heavy ? 20 : 15, '#8fd4ff', 0.5 * env, heavy ? 5 : 3.4);
    // main white crescent
    arcCrescent(c, cx, cy, r, aMid, ah, heavy ? 14 : 10.5, '#ffffff', 0.98 * env, heavy ? 5.5 : 3.8);
    // hot core streak near the outer edge
    arcCrescent(c, cx, cy, r + (heavy ? 2.2 : 1.5), aHot, ah, heavy ? 5.2 : 3.6, '#e8f8ff', 0.92 * env, 0);
    if (heavy) {
      // lagging inner echoes
      arcCrescent(c, cx, cy, r - 7.5, ah - sgn * tl * 1.08, ah - sgn * tl * 0.34, 8, '#5fb8ff', 0.65 * env, 2.5);
      arcCrescent(c, cx, cy, r - 12.5, ah - sgn * tl * 0.8, ah - sgn * tl * 0.12, 4.2, '#bfeeff', 0.58 * env, 0);
    }
    // tip star + travelling embers
    const tx = cx + Math.cos(ah) * (r + 1), ty = cy + Math.sin(ah) * (r + 1);
    star4(c, tx, ty, heavy ? 12.5 : 9, '#9fe2ff', 0.65 * env, 0.2);
    star4(c, tx, ty, heavy ? 8.5 : 6.2, '#ffffff', 0.9 * env, 0.24);
    for (let i = 0; i < 4; i++) {
      const fk = (i + 1) / 5, a = ah - sgn * tail * fk * clamp01(ext * 1.4), rr2 = r - 2 - (i % 2) * 3.5 + Math.sin(i * 2.3) * 1.5;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * (0.85 - fk * 0.5); c.fillStyle = i % 2 ? '#ffffff' : '#a9e4ff';
      c.beginPath(); c.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, 1.9 - fk * 0.8, 0, TAU); c.fill(); c.restore();
    }
  }

  // Echo Pulse cast: crimson orb with vertical light flare, cross flare, rings and star
  function drawCastFx(c, fx, t) {
    const k = fx.k, env = clamp01(k * 9) * clamp01((1 - k) * 2.6);
    if (env <= 0.01) return;
    const arc = Math.sin(k * Math.PI);
    const ox = 16.2 + arc * 1.6, oy = -25.4 - arc * 1.2;
    Art.glow(c, ox, oy, 22 + 15 * env, '#3f9cff', 0.55 * env);
    c.save(); c.globalCompositeOperation = 'lighter';
    const bh = 30 + 22 * env, bw = 2.0 + 2.0 * env;
    let lg = c.createLinearGradient(ox - bw, oy, ox + bw, oy);
    lg.addColorStop(0, 'rgba(90,170,255,0)'); lg.addColorStop(0.5, `rgba(205,240,255,${0.85 * env})`); lg.addColorStop(1, 'rgba(90,170,255,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(ox, oy - bh); c.lineTo(ox + bw, oy); c.lineTo(ox, oy + bh * 0.75); c.lineTo(ox - bw, oy); c.closePath(); c.fill();
    const hw = 12 + 12 * env, hh = 1.3 + 1.6 * env;
    lg = c.createLinearGradient(ox - hw, oy, ox + hw, oy);
    lg.addColorStop(0, 'rgba(90,170,255,0)'); lg.addColorStop(0.5, `rgba(215,245,255,${0.8 * env})`); lg.addColorStop(1, 'rgba(90,170,255,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(ox - hw, oy); c.lineTo(ox, oy - hh); c.lineTo(ox + hw, oy); c.lineTo(ox, oy + hh); c.closePath(); c.fill();
    const kr = eOut(k);
    c.strokeStyle = `rgba(160,226,255,${(1 - k) * 0.9 * env})`; c.lineWidth = 1.8;
    c.beginPath(); c.arc(ox, oy, 6 + 24 * kr, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.8 * env})`; c.lineWidth = 1.2;
    c.beginPath(); c.arc(ox, oy, 4 + 16 * kr, 0, TAU); c.stroke();
    c.restore();
    star4(c, ox, oy, 18 + 10 * env, '#9fe2ff', 0.9 * env, 0.14);
    star4(c, ox, oy, 11 + 6 * env, '#ffffff', env, 0.3);
    const r = 4.2 + 1.0 * Math.sin(t * 24);
    const g = c.createRadialGradient(ox, oy - 0.8, 0.4, ox, oy, r + 1.5);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#c8f2ff'); g.addColorStop(1, 'rgba(63,156,255,0.12)');
    c.save(); c.globalAlpha = Math.min(1, env); c.fillStyle = g; c.beginPath(); c.arc(ox, oy, r + 0.8, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < 3; i++) {
      const a = t * 7 + i * 2.094;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * 0.85; c.fillStyle = '#c8f2ff';
      c.beginPath(); c.arc(ox + Math.cos(a) * (8 + 5 * env), oy + Math.sin(a) * (4.5 + 2 * env), 1.3, 0, TAU); c.fill(); c.restore();
    }
    plusSpark(c, ox - 12 - 3 * kr, oy - 15 - 3 * kr, 2.2, env * 0.8);
    plusSpark(c, ox + 10 + 3 * kr, oy + 13 + 2 * kr, 1.8, env * 0.65);
  }

  // ---------------- death: stagger -> kneel -> face-down collapse, sword fallen flat ----------------
  function drawHeap(c, t) {
    const sw = Math.sin(t * 1.7) * 0.25;
    // back hood tuft poking out of the cloak mound
    poly(c, [[-10.6, -6.6], [-15.4 + sw, -9.6], [-9.6, -8.8], [-6.8, -7.2]], P.cloak, OUT, 1.8);
    // cloak mound behind
    ell(c, -8.0, -5.0, 6.6, 4.9, P.cloak, null, 0, -0.12);
    c.save(); c.beginPath(); c.ellipse(-8.0, -5.0, 6.6, 4.9, -0.12, 0, TAU); c.clip();
    ell(c, -9.4, -1.6, 8.0, 3.0, P.cloakSh, null, 0, -0.1);
    c.restore();
    ell(c, -8.0, -5.0, 6.6, 4.9, null, OUT, 1.9, -0.12);
    // orange scarf slipping out from under the hood
    ell(c, -1.0, -1.5, 6.4, 2.2, P.orange, OUT, 1.6, -0.05);
    line(c, [[-4.4, -2.2], [0.2, -2.5], [3.2, -1.9]], 1.0, P.orangeLt);
    // hood resting on its side
    ell(c, 1.2, -7.9, 10.4, 7.7, P.cloak, null, 0, -0.06);
    c.save(); c.beginPath(); c.ellipse(1.2, -7.9, 10.4, 7.7, -0.06, 0, TAU); c.clip();
    ell(c, -2.4, -3.4, 9.4, 4.0, P.cloakSh, null, 0, -0.1);
    ell(c, -8.2, -11.6, 6.0, 6.2, P.cloak, null, 0, 0.2);
    c.restore();
    ell(c, 1.2, -7.9, 10.4, 7.7, null, OUT, 1.9, -0.06);
    // front tuft curling toward the ground
    poly(c, [[7.2, -12.0], [12.9 + sw, -12.4], [10.2, -8.6], [8.0, -9.4]], P.cloak, OUT, 1.8);
    // face turned sideways, eyes closed
    c.save(); c.translate(4.3, -6.4); c.rotate(0.55);
    ell(c, 0, 0, 5.9, 5.0, P.face, OUT, 1.6);
    ell(c, 0.7, 0.3, 2.3, 1.3, P.visorDk);
    line(c, [[-1.8, -0.5], [0.3, 0.25], [2.3, -0.5]], 1.35, P.visorLt);
    line(c, [[-4.1, -0.2], [-3.1, 0.45], [-2.0, -0.05]], 1.1, P.visor);
    c.restore();
    // shadow under the heap
    c.save(); c.globalAlpha = 0.22; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(0, -0.6, 18, 2.4, 0, 0, TAU); c.fill(); c.restore();
  }

  function drawDeath(c, p, t) {
    const k = p.deadT || 0;
    // 1) staggered stand, then sinking to his knees with head bowed (sheet frames 1-3)
    if (k < 0.42) {
      const a = clamp01(k / 0.08) * clamp01(1 - (k - 0.08) / 0.2);
      const sink = sm(clamp01((k - 0.1) / 0.24));
      const q = base();
      q.tilt = -0.22 * a + sink * 0.42; q.bob = -0.3 * a + sink * 3.2;
      q.footF = [3.8 + a * 1.0 - sink * 1.6, -1.7 - 1.4 * a]; q.footB = [-3.5 - 1.4 * a + sink * 0.6, -1.7 - 0.6 * a];
      q.flow = 2.2 + 2.4 * a + sink * 1.6; q.lift = 1.2 + 1.6 * a + sink * 0.8; q.tailWind = -1.6 * a; q.sw = 0.5 * a;
      q.headRot = -0.26 * a + sink * 0.5; q.headDx = -0.6 * a; q.headDy = sink * 1.6; q.expr = sink > 0.5 ? 'closed' : 'hurt';
      q.gx = 7.6 + 1.4 * a - sink * 2.5; q.gy = -11.4 - 2.6 * a + sink * 0.6; q.sa = 0.16 - 0.9 * a + sink * 0.8;
      c.save();
      c.globalAlpha *= 1 - sm(clamp01((k - 0.3) / 0.12));
      c.translate(0, sink * 2.6); c.rotate(sink * 0.22);
      c.translate(-2, 0); c.scale(1, 1 - sink * 0.22); c.translate(2, 0);
      drawRig(c, q, t);
      c.restore();
    }
    // 2) collapsed face-down in his cloak
    const hc = sm(clamp01((k - 0.2) / 0.28));
    if (hc > 0.01) {
      c.save();
      c.globalAlpha *= clamp01(hc * 1.7);
      const drop = (1 - hc) * 7;
      c.translate(-drop * 0.5, -drop); c.rotate((1 - hc) * 0.18);
      c.translate(-2, 0); c.scale(0.88 + 0.12 * hc, 0.66 + 0.34 * hc); c.translate(2, 0);
      drawHeap(c, t);
      c.restore();
    }
    // 3) the dropped sword clatters flat on the floor ahead of him (once the grip has opened)
    const sc = sm(clamp01((k - 0.3) / 0.26));
    if (sc > 0.01) {
      const sxp = mix(9.0, 15.5, sc), syp = mix(-11.5, -2.1, sc) - Math.sin(sc * Math.PI) * 3.0, sang = mix(0.25, -0.03, sc);
      drawSword(c, sxp, syp, sang + (sc >= 1 ? Math.sin(Math.min(1, (k - 0.56) * 6)) * Math.sin(t * 30) * 0.02 : 0), {});
    }
  }

  // ---------------- orange scarf tail: short ribbon trailing from the nape ----------------
  S.drawScarf = function (c, p, t) {
    const pts = p.scarf; if (!pts || pts.length < 2) return;
    const m = pts.length, L = [], Rt = [], N = [];
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const nx = -ty, ny = tx, k = i / (m - 1);
      const hw = (2.6 - 1.25 * k) * (1 + 0.08 * Math.sin(t * 9 + i * 1.3));
      N.push([nx, ny, tx, ty, hw]); L.push([pts[i].x + nx * hw, pts[i].y + ny * hw]); Rt.push([pts[i].x - nx * hw, pts[i].y - ny * hw]);
    }
    const e = pts[m - 1], nt = N[m - 1];
    c.save(); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < m; i++) c.lineTo(L[i][0], L[i][1]);
    // torn swallow-tail tip
    c.lineTo(e.x + nt[2] * 3.0 + nt[0] * nt[4] * 0.72, e.y + nt[3] * 3.0 + nt[1] * nt[4] * 0.72);
    c.lineTo(e.x + nt[2] * 0.7, e.y + nt[3] * 0.7);
    c.lineTo(e.x + nt[2] * 2.6 - nt[0] * nt[4] * 0.72, e.y + nt[3] * 2.6 - nt[1] * nt[4] * 0.72);
    for (let i = m - 1; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]);
    c.closePath();
    c.fillStyle = P.orange; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.35; c.stroke();
    // highlight + fold shade
    c.beginPath(); c.moveTo(L[1][0], L[1][1]); for (let i = 2; i < m; i++) c.lineTo(L[i][0], L[i][1]);
    c.strokeStyle = U.hexA(P.orangeLt, 0.9); c.lineWidth = 0.95; c.lineCap = 'round'; c.stroke();
    const mid = Math.floor(m * 0.55);
    c.beginPath(); c.moveTo((L[mid][0] + Rt[mid][0]) / 2, (L[mid][1] + Rt[mid][1]) / 2); c.lineTo(e.x + nt[2] * 1.5, e.y + nt[3] * 1.5);
    c.strokeStyle = U.hexA(P.orangeDeep, 0.5); c.lineWidth = 0.9; c.stroke();
    c.restore();
  };

  // ---------------- world-space auras (charge / mend) ----------------
  function drawAuras(c, p, t) {
    if (p.charging) {
      const need = p.chargeNeed || 0.42, frac = U.clamp((p.chargeT || 0) / need, 0, 1), ready = frac >= 1, fx = p.facing || 1;
      Art.glow(c, p.x + fx * (ready ? 12 : 9), p.y - (ready ? 30 : 22), ready ? 30 + Math.sin(t * 20) * 4 : 19 + frac * 9, ready ? '#6cc4ff' : '#4a9cf0', ready ? 0.5 + 0.1 * Math.sin(t * 20) : 0.22 + frac * 0.16);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      c.strokeStyle = ready ? `rgba(224,246,255,${0.8 + 0.2 * Math.sin(t * 26)})` : 'rgba(120,200,255,.85)'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(p.x, p.y - 20, 23, -Math.PI / 2, -Math.PI / 2 + TAU * frac); c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * (ready ? 7 : 3.2) + i * 1.57, rad = ready ? 15 : 21 - frac * 7;
        c.fillStyle = ready ? '#e2f8ff' : '#97d8ff'; c.globalAlpha = 0.5 + 0.4 * frac;
        c.beginPath(); c.arc(p.x + Math.cos(a) * rad, p.y - 20 + Math.sin(a) * rad * 0.85, 1.7, 0, TAU); c.fill();
      }
      c.restore();
      if (ready) star4(c, p.x + fx * 15, p.y - 31.5, 10 + Math.sin(t * 24) * 2.2, '#e6f8ff', 0.9, 0.18);
    }
    if (p.mendHold > 0) {
      const k = U.clamp(p.mendHold / p.mendTime, 0, 1);
      Art.glow(c, p.x, p.y - 17, 34 + k * 20, '#8ff0c0', 0.3 + k * 0.25);
      c.save(); c.strokeStyle = `rgba(150,255,210,${0.35 + k * 0.5})`; c.lineWidth = 2.4; c.beginPath(); c.arc(p.x, p.y - 16, 18 + k * 11, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore();
    }
  }

  // ---------------- main sprite entry ----------------
  S.wren = function (c, p, t) {
    const dead = !!p.dead, castT = p.castT || 0, dashT = p.dashT || 0, hurtT = p.hurtT || 0, attackT = p.attackT || 0;
    const spd = Math.abs(p.vx || 0), moving = spd > 26;
    const fade = dead ? (p.deadT > 0.72 ? U.clamp(1 - (p.deadT - 0.72) / 0.42, 0, 1) : 1) : 1;
    // soft ground shadow
    const shA = dead ? 0.32 * U.clamp(1 - (p.deadT || 0) / 1.15, 0, 1) : (p.onGround ? 0.34 : 0.2);
    const shW = dead ? 20 : (spd > 150 && p.onGround ? 13 : 10.5);
    if (shA > 0.005) { c.fillStyle = `rgba(0,0,0,${shA})`; c.beginPath(); c.ellipse(p.x, p.y + 1, shW, 3.2, 0, 0, TAU); c.fill(); }
    if (dead && p.deadT > 1.15) return;
    // trailing cloak ribbon (world space, before the body)
    if (!dead) S.drawScarf(c, p, t);
    else if (p.deadT < 0.4) { c.save(); c.globalAlpha = U.clamp(1 - (p.deadT - 0.16) / 0.24, 0, 1); S.drawScarf(c, p, t); c.restore(); }
    c.save(); c.translate(p.x, p.y);
    c.globalAlpha = fade;
    c.scale(p.facing || 1, 1);
    if (!dead && p.iframes > 0 && hurtT <= 0 && dashT <= 0 && Math.floor(t * 24) % 2 === 0) c.globalAlpha *= 0.55;
    if (dead) {
      drawDeath(c, p, t);
    } else {
      // pick the animation (sheet order: hurt > dash > attack > cast > jump > run > walk > idle)
      let q;
      if (hurtT > 0) q = poseHurt(p, t);
      else if (dashT > 0) q = poseDash(p, t);
      else if (attackT > 0) q = poseAttack(p, t);
      else if (castT > 0) q = poseCast(p, t);
      else if (!p.onGround) q = poseJump(p, t);
      else if (spd > 150) q = poseRun(p, t);
      else if (moving) q = poseWalk(p, t);
      else q = poseIdle(p, t);
      if (q.fx) { if (q.fx.dash) drawDashFx(c, q, t); else if (q.fx.hurt) drawHurtFx(c, q.fx, t); }
      drawRig(c, q, t);
      if (q.fx) { if (q.fx.attack) drawAttackFx(c, q.fx, t); else if (q.fx.cast) drawCastFx(c, q.fx, t); }
    }
    c.restore();
    if (!dead) drawAuras(c, p, t);
  };

  // ---------------- Echo Pulse projectile (the player's wave, crimson now) ----------------
  const origProjectile = S.projectile;
  function drawEchoWave(c, pr, t) {
    const x = pr.x, y = pr.y, dir = Math.sign(pr.vx) || 1;
    const lifeK = U.clamp((pr.life === undefined ? 0.5 : pr.life) / 0.8, 0, 1);
    const a = U.clamp((1 - lifeK) * 9, 0, 1) * U.clamp(lifeK * 7, 0, 1), cy = y - 26;
    c.save(); c.translate(x, cy); c.scale(dir, 1);
    Art.glow(c, 4, 0, 50, '#3f9cff', 0.55 * a);
    // trailing speed wisps
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const yy = -20 + i * 10 + Math.sin(t * 30 + i * 1.7) * 1.5, x0 = -16 - (i % 2) * 8, x1 = x0 - 28 - (i * 13) % 18;
      c.globalAlpha = a * (0.35 + 0.12 * (i % 3)); c.strokeStyle = i % 2 ? '#bfeeff' : '#6cc4ff'; c.lineWidth = i % 2 ? 1.6 : 2.2;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
    }
    c.restore();
    // crescent pulse: outer echo, crimson body, ember inner, white-hot edge
    arcCrescent(c, -26, 0, 50, -0.95, 0.95, 7, '#2f7fe8', a * 0.55, 0);
    arcCrescent(c, -26, 0, 45, -0.95, 0.95, 16, '#3f9cff', a * 0.95, 0);
    arcCrescent(c, -25, 0, 45, -0.78, 0.78, 9.5, '#a8e6ff', a, 0);
    arcCrescent(c, -24, 0, 45, -0.46, 0.46, 4.6, '#ffffff', a, 0);
    // core orb riding the crest
    const r = 8.0 + 1.4 * Math.sin(t * 22);
    Art.glow(c, 1, 0, 22, '#9fe2ff', 0.8 * a);
    const g = c.createRadialGradient(1, -1.5, 0.5, 2, 0, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#c8f2ff'); g.addColorStop(1, 'rgba(79,168,255,0.15)');
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(2, 0, r, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.restore();
    star4(c, x + dir * 9, cy, 17, '#9fe2ff', 0.85 * a, 0.15);
    star4(c, x + dir * 9, cy, 11, '#ffffff', 0.95 * a, 0.26);
  }
  S.projectile = function (c, pr, t) {
    if (pr.kind === 'wave' && pr.fromPlayer) { drawEchoWave(c, pr, t); return; }
    origProjectile(c, pr, t);
  };

  TLE.HeroArt = { P, poly, ell, line, limb, mix, star4, arcCrescent, plusSpark, drawSword, drawHead, drawRig, HEAD_Y, CAST_T, DASH_T, poses: { poseIdle, poseWalk, poseRun, poseJump, poseDash, poseAttack, poseCast, poseHurt, poseDead } };
})();
