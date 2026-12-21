/* The Last Echo — hero art: the dark wanderer (rig, poses, cloak tail, slash, dash & pulse effects)
   Look: messy white hair over a shadow-black face with glowing red eyes, a long black hooded cloak
   lined with crimson that streams behind him, dark leather armor with belt and buckle, heavy boots,
   gloves, and a long silver sword with a faint red magical glow.
   Animations (per reference sheet): 1 Idle, 2 Walk, 3 Run, 4 Jump, 5 Attack (red crescent),
   6 Hurt (flinch), 7 Death (kneel -> collapse), 8 Dash (red speed streaks) — plus the game's
   upward / falling strikes, Bellbreaker charge, Mend and Echo Pulse cast. */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TAU = Math.PI * 2, Art = TLE.Art;
  const S = TLE.Sprites;
  const rr = S.rr;

  const P = {
    out: '#06070e',
    hair: '#f5f7ff', hairSh: '#c3cbdf', hairDk: '#8e99b5', hairDeep: '#5d6782',
    face: '#0a0b13', faceLt: '#22242f', faceDk: '#030408',
    eye: '#ff2438', eyeLt: '#ff7a5c', eyeHi: '#ffd9cf', eyeDk: '#7a0d18',
    cloak: '#262836', cloakOuter: '#1a1c26', cloakSh: '#14151f', cloakDk: '#0d0e15',
    crimson: '#b31226', crimsonLt: '#e0263a', crimsonHi: '#ff6a4d', crimsonDk: '#5f0813',
    armor: '#3a2c30', armorLt: '#5d484f', armorDk: '#1d1518',
    pants: '#242738', pantsLt: '#3d435e', pantsDk: '#131522',
    boot: '#14151f', belt: '#4a3226', beltLt: '#6b4a34', buckle: '#c9a45c',
    skin: '#7d5f4e',
    blade: '#f2f5fc', bladeMid: '#c9d2e6', bladeSh: '#8d99b5',
    steel: '#a7b1c6', steelLt: '#dde4f2', steelDk: '#5d687f',
    grip: '#33261e', gripLt: '#63452e',
    red: '#ff2438', redLt: '#ff7a5c', redDk: '#8f0d1d',
  };
  const OUT = P.out;
  const DASH_T = (TLE.PLAYER && TLE.PLAYER.DASH_DUR) || 0.17;
  const CAST_T = 0.34;
  const HEAD_Y = -28.5;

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
    c.strokeStyle = '#ff5a4d'; c.lineWidth = Math.max(2.2, r * 0.95); c.globalAlpha = Math.min(1, alpha) * 0.35;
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
    const L = o.len || 21, glow = o.glow || 0, tip = 3.2 + L;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (glow > 0.02) Art.glow(c, 8, 0, 11 + 8 * glow, '#ff3b46', 0.3 * Math.min(1.5, glow));
    // pommel with a red gem
    ell(c, -5.2, 0, 2.1, 2.1, P.steelLt, OUT, 1.3);
    ell(c, -5.2, 0, 0.95, 0.95, P.eye);
    // guard: swept steel wings
    poly(c, [[1.2, -4.6], [2.9, -3.9], [3.4, 0], [2.9, 3.9], [1.2, 4.6], [2.0, 0]], P.steel, OUT, 1.3);
    // grip: dark wrap
    rr(c, -4.3, -1.5, 4.8, 3.0, 1.1); c.fillStyle = P.grip; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.25; c.stroke();
    line(c, [[-3.2, -1.2], [-2.4, 1.2]], 1.0, P.gripLt); line(c, [[-1.6, -1.2], [-0.8, 1.2]], 1.0, P.gripLt); line(c, [[0.0, -1.2], [0.6, 0.4]], 1.0, P.belt);
    // blade: straight double-edged, faint red runes along the fuller
    const bg = c.createLinearGradient(3, -4, tip, 4); bg.addColorStop(0, P.blade); bg.addColorStop(0.55, P.bladeMid); bg.addColorStop(1, P.bladeSh);
    c.beginPath();
    c.moveTo(3.2, -1.45);
    c.lineTo(3.2 + L * 0.82, -1.15);
    c.quadraticCurveTo(tip + 0.9, -0.3, tip + 1.0, 0);
    c.quadraticCurveTo(tip + 0.9, 0.35, 3.2 + L * 0.82, 1.2);
    c.lineTo(3.2, 1.5);
    c.closePath();
    c.fillStyle = bg; c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    line(c, [[4.4, -0.65], [3.2 + L * 0.8, -0.3]], 0.95, '#ffffff');
    line(c, [[4.4, 0.7], [3.2 + L * 0.66, 0.55]], 0.85, P.bladeMid);
    // subtle magical glow in the fuller (always faintly lit, stronger when charged)
    const gl = 0.34 + Math.min(1, glow) * 0.75;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = gl;
    line(c, [[4.2, 0.05], [3.2 + L * 0.72, 0.08]], 1.25, '#ff3b46'); c.restore();
    c.restore();
  }

  // ---------------- head: messy white hair over a shadow face with glowing red eyes ----------------
  function drawHead(c, hy, o) {
    o = o || {};
    const sw = o.sw || 0, expr = o.expr || 'open', dy = o.dy || 0, dx = o.dx || 0, rot = o.rot || 0;
    c.save(); c.translate(dx, hy + dy); c.rotate(rot);
    const bx = -sw * 1.6; // hair streams back with speed
    // back hair mass: a crown of messy spikes
    const spikes = [
      [-8.6 + bx, 3.4], [-10.6 + bx, -2.6], [-7.4 + bx, -3.4], [-8.2 + bx, -8.6], [-4.2 + bx, -6.4],
      [-3.4 + bx, -11.2], [0.2 + bx, -8.2], [2.6 + bx, -11.6], [4.8 + bx, -7.6], [8.2 + bx, -10.2],
      [8.6 + bx, -5.6], [10.4 + bx, -6.8], [9.8 + bx, -1.8], [7.6 + bx, -0.6],
    ];
    c.beginPath();
    c.moveTo(-8.6 + bx, 5.2);
    for (let i = 0; i < spikes.length; i++) c.lineTo(spikes[i][0], spikes[i][1]);
    c.lineTo(7.6 + bx, 4.2);
    c.quadraticCurveTo(0, 7.4, -8.6 + bx, 5.2);
    c.closePath();
    c.fillStyle = P.hair; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.8; c.lineJoin = 'round'; c.stroke();
    // shaded under-layer on the right / lower hair
    poly(c, [[5.2 + bx, -6.8], [9.8 + bx, -1.8], [7.6 + bx, 4.2], [3.4 + bx, -1.4], [3.8 + bx, -4.6]], P.hairSh);
    poly(c, [[-7.4 + bx, -3.4], [-10.6 + bx, -2.6], [-8.6 + bx, 5.2], [-5.0 + bx, 2.4]], P.hairSh);
    // strand shading
    line(c, [[-3.2 + bx, -9.6], [-2.2 + bx, -6.2], [-2.8 + bx, -3.4]], 1.0, P.hairDk);
    line(c, [[3.4 + bx, -9.8], [2.8 + bx, -5.6], [3.8 + bx, -2.8]], 1.0, P.hairDk);
    line(c, [[6.8 + bx, -7.4], [6.2 + bx, -3.6]], 0.9, P.hairDeep);
    line(c, [[-6.2 + bx, -6.4], [-6.8 + bx, -2.6]], 0.9, P.hairDk);
    // shadowed face
    ell(c, 2.3, 2.2, 6.5, 6.1, P.face, OUT, 1.6);
    const vg = c.createRadialGradient(5.2, 0.4, 0.6, 4.0, 2.6, 6.8);
    vg.addColorStop(0, P.faceLt); vg.addColorStop(0.6, P.face); vg.addColorStop(1, P.faceDk);
    c.save(); c.beginPath(); c.ellipse(2.3, 2.2, 5.5, 5.1, 0, 0, TAU); c.fillStyle = vg; c.fill(); c.restore();
    // fringe: white spikes hanging over the forehead
    poly(c, [[-3.4 + bx, -3.8], [-1.6 + bx, -0.4], [-0.4 + bx, -4.2]], P.hair, OUT, 1.2);
    poly(c, [[0.6 + bx, -4.6], [2.6 + bx, -0.8], [4.0 + bx, -4.4]], P.hair, OUT, 1.2);
    poly(c, [[4.8 + bx, -4.2], [6.8 + bx, -0.6], [7.6 + bx, -3.4]], P.hair, OUT, 1.2);
    // glowing red eyes
    if (expr === 'closed' || expr === 'dead') {
      line(c, [[-0.9, 2.6], [0.6, 3.2], [2.0, 2.5]], 1.3, P.eyeDk);
      line(c, [[3.3, 2.8], [5.0, 3.4], [6.7, 2.6]], 1.4, P.eyeDk);
    } else if (expr === 'hurt') {
      line(c, [[-1.2, 0.8], [1.2, 2.2], [-1.2, 3.6]], 1.5, P.eye);
      line(c, [[7.2, 0.7], [4.8, 2.2], [7.2, 3.7]], 1.6, P.eyeLt);
    } else {
      const fierce = expr === 'fierce';
      const eyF = fierce ? 0.85 : 1.05, eyN = fierce ? 1.05 : 1.3;
      Art.glow(c, 0.3, 2.3, 5.5, '#ff2438', 0.34);
      Art.glow(c, 5.0, 2.4, 7.0, '#ff2438', 0.42);
      ell(c, 0.3, 2.3, 1.55, eyF, P.eye, '#2a050b', 0.7, fierce ? -0.22 : -0.08);
      ell(c, 0.25, 2.35, 0.7, eyF * 0.45, P.eyeHi);
      ell(c, 5.0, 2.4, 2.2, eyN, P.eye, '#2a050b', 0.7, fierce ? -0.22 : -0.08);
      ell(c, 5.1, 2.45, 1.25, eyN * 0.5, P.eyeLt);
      ell(c, 4.55, 1.6, 0.55, 0.4, '#ffffff');
    }
    // side locks framing the face (flutter back with speed)
    poly(c, [[-5.6 + bx, -2.2], [-7.2 + bx - sw * 1.2, 3.4], [-4.6 + bx, 4.6]], P.hair, OUT, 1.3);
    poly(c, [[7.8 + bx, -1.6], [8.6 + bx - sw * 0.8, 3.8], [6.6 + bx, 2.6]], P.hairSh, OUT, 1.3);
    c.restore();
  }

  // ---------------- cloak: long black hooded cloak, crimson lining streaming behind ----------------
  function cloakBackPath(c, q) {
    const fl = q.flow || 0, lf = q.lift || 0;
    c.beginPath();
    c.moveTo(-4.6, -22.6);
    c.quadraticCurveTo(-8.6 - fl * 1.5, -16 - lf * 0.7, -9.4 - fl * 1.7, -6.2 - lf);
    // torn jagged hem
    c.lineTo(-11.8 - fl * 1.9, -2.6 - lf * 0.9);
    c.lineTo(-9.2 - fl * 1.4, -3.2 - lf * 0.6);
    c.lineTo(-7.6 - fl * 1.1, -1.2 - lf * 0.35);
    c.lineTo(-5.4 - fl * 0.8, -3.4 - lf * 0.5);
    c.lineTo(-3.4 - fl * 0.5, -1.8 - lf * 0.3);
    c.quadraticCurveTo(-2.2, -6, -2.8, -12);
    c.quadraticCurveTo(-3.4, -18, -4.6, -22.6);
    c.closePath();
  }
  function drawCloak(c, q, t) {
    const fl = q.flow || 0, lf = q.lift || 0, ff = q.frontFlow || 0;
    // back panel (outer darkness)
    cloakBackPath(c, q); c.fillStyle = P.cloakOuter; c.fill();
    c.save(); cloakBackPath(c, q); c.clip();
    // crimson lining: a band along the back edge and under the hem
    c.beginPath();
    c.moveTo(-3.4, -23);
    c.quadraticCurveTo(-9.4 - fl * 1.5, -16 - lf * 0.7, -9.8 - fl * 1.7, -6.4 - lf);
    c.lineTo(-11.8 - fl * 1.9, -2.6 - lf * 0.9);
    c.lineTo(-7.0 - fl * 1.0, -3.6 - lf * 0.55);
    c.quadraticCurveTo(-8.0 - fl * 1.2, -12, -5.0 - fl * 0.7, -16);
    c.quadraticCurveTo(-3.8, -20, -3.4, -23);
    c.closePath(); c.fillStyle = P.crimsonDk; c.fill();
    c.beginPath();
    c.moveTo(-2.2, -14); c.lineTo(-14 - fl * 1.9, -3.4 - lf * 0.7); c.lineTo(-13 - fl * 1.9, -1.2 - lf * 0.8);
    c.lineTo(-5.4 - fl * 0.8, -3.4 - lf * 0.5); c.lineTo(-3.4 - fl * 0.5, -1.8 - lf * 0.3);
    c.quadraticCurveTo(-2.4, -6, -2.2, -14);
    c.closePath(); c.fillStyle = P.crimson; c.fill();
    // folds in the dark cloth
    line(c, [[-4.6, -19], [-6.4 - fl * 0.9, -12], [-6.0 - fl * 0.8, -6]], 1.1, P.cloakSh);
    line(c, [[-3.4, -10], [-3.8 - fl * 0.5, -6.4]], 1.0, U.hexA(P.crimsonHi, 0.55));
    c.restore();
    cloakBackPath(c, q); c.strokeStyle = OUT; c.lineWidth = 1.9; c.lineJoin = 'round'; c.stroke();
    // front flap: crimson lining spilling over the right thigh
    const fx1 = 3.4 + ff * 0.5, fx2 = 7.6 + ff * 1.6;
    c.beginPath();
    c.moveTo(1.8, -21.6);
    c.quadraticCurveTo(fx2, -17, fx2 - 0.6, -10.5 - lf * 0.3 + ff * 0.4);
    c.lineTo(fx2 - 2.2, -8.2 - lf * 0.3);
    c.lineTo(fx1 + 0.6, -9.8 - lf * 0.2);
    c.lineTo(fx1, -17.5);
    c.closePath();
    c.fillStyle = P.crimson; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke();
    line(c, [[fx2 - 1.1, -16.5], [fx2 - 1.5, -11]], 1.0, P.crimsonHi);
    line(c, [[fx1 + 1.2, -18], [fx1 + 1.0, -12]], 1.0, P.crimsonDk);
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
    const col = front ? P.pants : P.pantsDk;
    limb(c, [hip, foot], 4.0, col);
    line(c, [[mix(hip[0], foot[0], 0.3) - 1.1, mix(hip[1], foot[1], 0.3)], [mix(hip[0], foot[0], 0.72) - 0.8, mix(hip[1], foot[1], 0.72) - 0.2]], 0.95, front ? P.pantsLt : U.hexA(P.pantsLt, 0.45));
    // torn strap above the boot
    const bx = foot[0], by = foot[1];
    line(c, [[bx - 2.1, by + 2.6], [bx + 1.4, by + 2.2]], 1.5, front ? P.crimson : P.crimsonDk);
    // heavy boot with a forward toe
    poly(c, [[bx - 2.2, by + 3.1], [bx + 1.6, by + 3.0], [bx + 3.1, by + 1.5], [bx + 3.2, by + 0.2], [bx - 2.2, by + 0.4]], P.boot, OUT, 1.5);
    line(c, [[bx - 1.2, by + 1.2], [bx + 2.2, by + 1.0]], 0.9, P.steelDk);
  }
  function drawArmBack(c, q) {
    // empty glove hanging at the left side
    limb(c, [[-4.4, -20.2], [-5.8, -15.6], [-5.4, -12.2]], 3.4, P.armorDk);
    ell(c, -5.4, -11.6, 1.9, 2.1, P.grip, OUT, 1.4);
  }
  function drawArmSword(c, q, t) {
    const sh = [4.3, -20.6];
    const ca = Math.cos(q.sa), sa = Math.sin(q.sa);
    const hand = [q.gx - ca * 0.8, q.gy - sa * 0.8];
    // steel pauldron
    ell(c, sh[0], sh[1], 3.5, 3.0, P.steelDk, OUT, 1.5, -0.3);
    ell(c, sh[0] - 0.6, sh[1] - 0.8, 1.7, 1.3, P.steel, null, 0, -0.3);
    // armoured sleeve to the glove
    limb(c, [sh, [mix(sh[0], hand[0], 0.55) + 0.8, mix(sh[1], hand[1], 0.55) + 1.0], hand], 3.6, P.armor);
    line(c, [[mix(sh[0], hand[0], 0.3), mix(sh[1], hand[1], 0.3) + 1.4], [mix(sh[0], hand[0], 0.62) + 0.6, mix(sh[1], hand[1], 0.62) + 1.8]], 0.9, P.crimsonDk);
    // glove
    ell(c, hand[0], hand[1], 2.3, 2.3, P.belt, OUT, 1.5);
    ell(c, hand[0] - 0.3, hand[1] - 0.4, 1.15, 1.1, P.beltLt);
    drawSword(c, q.gx, q.gy, q.sa, { glow: q.saLume || 0 });
  }

  // ---------------- rig ----------------
  function drawRig(c, q, t) {
    drawLeg(c, q.hipB, q.footB, false);
    drawLeg(c, q.hipF, q.footF, true);
    c.save();
    c.translate(0, -10.5); c.rotate(q.tilt || 0); c.translate(0, 10.5 + (q.bob || 0));
    drawCloak(c, q, t);
    drawArmBack(c, q);
    drawTorso(c, q, t);
    drawHead(c, HEAD_Y, { dx: 0.6 + (q.headDx || 0), dy: q.headDy || 0, rot: q.headRot || 0, sw: q.sw || 0, expr: q.expr || 'open' });
    drawArmSword(c, q, t);
    c.restore();
  }

  // ---------------- pose helpers ----------------
  function base() {
    return {
      bob: 0, tilt: 0, headDx: 0, headDy: 0, headRot: 0, sw: 0,
      flow: 1.1, lift: 0.3, frontFlow: 0, tailSway: 0, tailWind: 0,
      hipF: [2.4, -8.8], hipB: [-2.3, -8.8], footF: [2.9, -1.7], footB: [-2.7, -1.7],
      gx: 8.5, gy: -12.9, sa: 0.42, saLume: 0, expr: 'open', fx: null,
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
    q.gx = 8.5; q.gy = -12.9 + b * 0.4; q.sa = 0.42 + Math.sin(t * 2.3) * 0.04;
    if (p.charging) {
      // braces and raises the glowing blade while Bellbreaker charges
      const need = p.chargeNeed || 0.42, frac = U.clamp((p.chargeT || 0) / need, 0, 1), ready = frac >= 1;
      q.bob = 1.0; q.tilt = 0.06; q.gx = 9.0; q.gy = -15.5 - frac * 4.0; q.sa = -0.5 - frac * 0.45 + (ready ? Math.sin(t * 42) * 0.035 : 0);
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
    q.gx = 8.6; q.gy = -13.0 + b2 * 0.5; q.sa = 0.4 + b2 * 0.05;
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
    q.gx = 9.0; q.gy = -13.2 + b2 * 0.7; q.sa = 0.2 + b2 * 0.05;
    q.headDy = -0.2 + b2 * 0.25; q.headDx = 0.5; q.headRot = -0.05; q.expr = 'fierce';
    return q;
  }

  // 4. Jump — crouched launch, tucked rise, hanging apex, landing fall (sheet frames 1-4)
  function jumpKey(kind) {
    const q = base();
    if (kind === 'rise') {
      q.tilt = -0.05; q.bob = -0.2; q.footF = [3.8, -5.2]; q.footB = [-2.8, -4.6];
      q.flow = 1.9; q.lift = 2.7; q.tailWind = -1.0; q.tailSway = 0.3; q.sw = 0.35;
      q.gx = 9.2; q.gy = -17.2; q.sa = -0.25; q.headRot = -0.06; q.headDy = -0.3;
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
    q.gx = 9.6; q.gy = -12.2 - pulse * 0.8; q.sa = 0.55 - pulse * 0.05; q.saLume = 0.65;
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
    q.gx = 7.0; q.gy = -28.5 - push * 0.6; q.sa = -1.04 - 0.08 * push; q.saLume = 1.0;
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
    q.gx = 8.2 + 1.8 * a; q.gy = -12.5 - 3.4 * a; q.sa = 0.4 - 0.9 * a;
    q.fx = { hurt: true, k: k };
    return q;
  }

  // 7. Death — marker pose; the kneel-and-collapse itself is drawn by drawDeath
  function poseDead(p, t) { const q = base(); q.dead = true; q.deadT = p.deadT || 0; return q; }

  // ---------------- effects ----------------
  // Dash: crimson speed streaks streaming behind + dark-red afterimages
  function drawDashFx(c, q, t) {
    const k = q.fx.k;
    if (k < 0.34) Art.glow(c, 5, -18, 28, '#ff3b46', 0.4 * (1 - k / 0.34));
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const seed = ((i * 37) % 11) / 11;
      const yy = -7.5 - i * 3.4 + Math.sin(i * 2.1) * 1.4;
      const ph = (k * 2.2 + seed) % 1;
      const len = 16 + ((i * 13) % 4) * 6 + (i > 4 ? 8 : 0);
      const x1 = -9 - ph * 12 - (i % 3) * 2 - seed * 5, x0 = x1 - len;
      const a = Math.sin(Math.min(1, ph * 1.15) * Math.PI) * (0.7 + 0.18 * ((i * 5) % 3)) * (1 - k * 0.3);
      c.strokeStyle = i % 3 === 0 ? '#ffb0a0' : (i % 3 === 1 ? '#ff3b46' : '#c11222');
      c.globalAlpha = clamp01(a); c.lineWidth = i % 3 === 0 ? 1.9 : 2.8;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
    }
    c.restore();
    // trailing wisps of hair and cloak
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 2; i++) {
      const gx = -i * 9 - k * 6, a = (0.24 - i * 0.07) * Math.sin(Math.min(1, k * 1.3 + 0.15) * Math.PI);
      c.globalAlpha = Math.max(0, a); c.fillStyle = '#ff5a4d';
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
    star4(c, -12 - out * 4, -30 - out * 3, 6.5 * env, '#ff5a4d', env * 0.8, 0.18);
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
    arcCrescent(c, cx, cy, r, aTail, ah, heavy ? 20 : 15, '#a11222', 0.62 * env, heavy ? 5 : 3.4);
    // main crimson crescent
    arcCrescent(c, cx, cy, r, aMid, ah, heavy ? 14 : 10.5, '#e01a2e', 1.0 * env, heavy ? 5.5 : 3.8);
    // white-hot cutting edge
    arcCrescent(c, cx, cy, r + (heavy ? 2.2 : 1.5), aHot, ah, heavy ? 5.2 : 3.6, '#ffe2da', 0.95 * env, 0);
    if (heavy) {
      // lagging inner echoes
      arcCrescent(c, cx, cy, r - 7.5, ah - sgn * tl * 1.08, ah - sgn * tl * 0.34, 8, '#c11222', 0.68 * env, 2.5);
      arcCrescent(c, cx, cy, r - 12.5, ah - sgn * tl * 0.8, ah - sgn * tl * 0.12, 4.2, '#ff8a70', 0.6 * env, 0);
    }
    // tip star + travelling embers
    const tx = cx + Math.cos(ah) * (r + 1), ty = cy + Math.sin(ah) * (r + 1);
    star4(c, tx, ty, heavy ? 12.5 : 9, '#ff5a4d', 0.65 * env, 0.2);
    star4(c, tx, ty, heavy ? 8.5 : 6.2, '#ffffff', 0.9 * env, 0.24);
    for (let i = 0; i < 4; i++) {
      const fk = (i + 1) / 5, a = ah - sgn * tail * fk * clamp01(ext * 1.4), rr2 = r - 2 - (i % 2) * 3.5 + Math.sin(i * 2.3) * 1.5;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * (0.85 - fk * 0.5); c.fillStyle = i % 2 ? '#ffffff' : '#ff8a70';
      c.beginPath(); c.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, 1.9 - fk * 0.8, 0, TAU); c.fill(); c.restore();
    }
  }

  // Echo Pulse cast: crimson orb with vertical light flare, cross flare, rings and star
  function drawCastFx(c, fx, t) {
    const k = fx.k, env = clamp01(k * 9) * clamp01((1 - k) * 2.6);
    if (env <= 0.01) return;
    const arc = Math.sin(k * Math.PI);
    const ox = 16.2 + arc * 1.6, oy = -25.4 - arc * 1.2;
    Art.glow(c, ox, oy, 22 + 15 * env, '#ff2438', 0.5 * env);
    c.save(); c.globalCompositeOperation = 'lighter';
    const bh = 30 + 22 * env, bw = 2.0 + 2.0 * env;
    let lg = c.createLinearGradient(ox - bw, oy, ox + bw, oy);
    lg.addColorStop(0, 'rgba(255,80,70,0)'); lg.addColorStop(0.5, `rgba(255,205,195,${0.85 * env})`); lg.addColorStop(1, 'rgba(255,80,70,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(ox, oy - bh); c.lineTo(ox + bw, oy); c.lineTo(ox, oy + bh * 0.75); c.lineTo(ox - bw, oy); c.closePath(); c.fill();
    const hw = 12 + 12 * env, hh = 1.3 + 1.6 * env;
    lg = c.createLinearGradient(ox - hw, oy, ox + hw, oy);
    lg.addColorStop(0, 'rgba(255,80,70,0)'); lg.addColorStop(0.5, `rgba(255,220,210,${0.8 * env})`); lg.addColorStop(1, 'rgba(255,80,70,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(ox - hw, oy); c.lineTo(ox, oy - hh); c.lineTo(ox + hw, oy); c.lineTo(ox, oy + hh); c.closePath(); c.fill();
    const kr = eOut(k);
    c.strokeStyle = `rgba(255,150,135,${(1 - k) * 0.9 * env})`; c.lineWidth = 1.8;
    c.beginPath(); c.arc(ox, oy, 6 + 24 * kr, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.8 * env})`; c.lineWidth = 1.2;
    c.beginPath(); c.arc(ox, oy, 4 + 16 * kr, 0, TAU); c.stroke();
    c.restore();
    star4(c, ox, oy, 18 + 10 * env, '#ff5a4d', 0.9 * env, 0.14);
    star4(c, ox, oy, 11 + 6 * env, '#ffffff', env, 0.3);
    const r = 4.2 + 1.0 * Math.sin(t * 24);
    const g = c.createRadialGradient(ox, oy - 0.8, 0.4, ox, oy, r + 1.5);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffd9d2'); g.addColorStop(1, 'rgba(255,36,56,0.12)');
    c.save(); c.globalAlpha = Math.min(1, env); c.fillStyle = g; c.beginPath(); c.arc(ox, oy, r + 0.8, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < 3; i++) {
      const a = t * 7 + i * 2.094;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = env * 0.85; c.fillStyle = '#ffd9d2';
      c.beginPath(); c.arc(ox + Math.cos(a) * (8 + 5 * env), oy + Math.sin(a) * (4.5 + 2 * env), 1.3, 0, TAU); c.fill(); c.restore();
    }
    plusSpark(c, ox - 12 - 3 * kr, oy - 15 - 3 * kr, 2.2, env * 0.8);
    plusSpark(c, ox + 10 + 3 * kr, oy + 13 + 2 * kr, 1.8, env * 0.65);
  }

  // ---------------- death: stagger -> kneel -> face-down collapse, sword fallen flat ----------------
  function drawHeap(c, t) {
    // crumpled cloak spread on the floor (dark over crimson)
    ell(c, -8.5, -3.2, 10.5, 4.3, P.cloakOuter, null, 0, -0.06);
    c.save(); c.beginPath(); c.ellipse(-8.5, -3.2, 10.5, 4.3, -0.06, 0, TAU); c.clip();
    ell(c, -11, -1.2, 12, 2.6, P.crimsonDk, null, 0, -0.05);
    ell(c, -6, -5.6, 9, 2.6, P.cloakSh, null, 0, -0.1);
    c.restore();
    ell(c, -8.5, -3.2, 10.5, 4.3, null, OUT, 1.9, -0.06);
    // torn crimson hem fringe poking out behind
    poly(c, [[-17, -2.6], [-20.5, -4.6], [-16.4, -5.4]], P.crimson, OUT, 1.4);
    poly(c, [[-14.5, -1.6], [-17.5, -2.2], [-14.8, -3.6]], P.crimsonLt, OUT, 1.2);
    // white hair splayed on the ground where the head fell
    const hx = 3.2, hy = -4.6;
    c.save(); c.translate(hx, hy); c.scale(1.22, 1.22); c.translate(-hx, -hy);
    c.beginPath();
    c.moveTo(hx - 8.2, hy + 1.8);
    c.lineTo(hx - 9.4, hy - 1.6); c.lineTo(hx - 6.2, hy - 1.8); c.lineTo(hx - 6.8, hy - 4.6);
    c.lineTo(hx - 3.2, hy - 3.2); c.lineTo(hx - 2.2, hy - 5.6); c.lineTo(hx + 0.6, hy - 3.4);
    c.lineTo(hx + 3.4, hy - 5.2); c.lineTo(hx + 4.8, hy - 2.6); c.lineTo(hx + 8.0, hy - 3.4);
    c.lineTo(hx + 7.4, hy + 0.4); c.lineTo(hx + 8.6, hy + 1.6);
    c.quadraticCurveTo(hx, hy + 3.6, hx - 8.2, hy + 1.8);
    c.closePath();
    c.fillStyle = P.hair; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.8; c.lineJoin = 'round'; c.stroke();
    poly(c, [[hx + 2.5, hy - 3.0], [hx + 7.4, hy + 0.4], [hx + 3.5, hy + 1.6]], P.hairSh);
    line(c, [[hx - 3.4, hy - 3.6], [hx - 2.6, hy - 0.6]], 0.9, P.hairDk);
    line(c, [[hx + 1.2, hy - 3.4], [hx + 1.8, hy - 0.8]], 0.9, P.hairDk);
    c.restore();
    // shadowed face sliver under the hair, one dim eye
    ell(c, hx + 4.6, hy + 1.8, 4.4, 2.3, P.face, OUT, 1.3, -0.18);
    line(c, [[hx + 3.4, hy + 1.9], [hx + 5.6, hy + 1.5]], 1.3, P.eyeDk);
    // glove resting by the hair
    ell(c, hx - 6.8, hy + 2.6, 2.0, 1.6, P.belt, OUT, 1.3, 0.3);
    // shadow under the heap
    c.save(); c.globalAlpha = 0.22; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(-2, -0.6, 19, 2.4, 0, 0, TAU); c.fill(); c.restore();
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
      q.gx = 8.4 + 1.4 * a - sink * 0.5; q.gy = -12.9 - 2.4 * a + sink * 2.2; q.sa = 0.4 - 0.9 * a + sink * 0.35;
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

  // ---------------- trailing cloak ribbon: torn dark tail with crimson lining ----------------
  S.drawScarf = function (c, p, t) {
    const pts = p.scarf; if (!pts || pts.length < 2) return;
    const m = pts.length, L = [], Rt = [], N = [];
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const nx = -ty, ny = tx, k = i / (m - 1);
      const hw = (3.1 - 1.5 * k) * (1 + 0.08 * Math.sin(t * 9 + i * 1.3));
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
    c.fillStyle = P.cloakOuter; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.35; c.stroke();
    // crimson lining strip along the lower edge + dark fold shade
    c.beginPath(); c.moveTo(Rt[1][0], Rt[1][1]); for (let i = 2; i < m; i++) c.lineTo(Rt[i][0], Rt[i][1]);
    c.strokeStyle = P.crimson; c.lineWidth = 1.5; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.moveTo(L[1][0], L[1][1]); for (let i = 2; i < m; i++) c.lineTo(L[i][0], L[i][1]);
    c.strokeStyle = U.hexA(P.cloak, 0.9); c.lineWidth = 0.95; c.stroke();
    const mid = Math.floor(m * 0.55);
    c.beginPath(); c.moveTo((L[mid][0] + Rt[mid][0]) / 2, (L[mid][1] + Rt[mid][1]) / 2); c.lineTo(e.x + nt[2] * 1.5, e.y + nt[3] * 1.5);
    c.strokeStyle = U.hexA(P.crimsonDk, 0.6); c.lineWidth = 0.9; c.stroke();
    c.restore();
  };

  // ---------------- world-space auras (charge / mend) ----------------
  function drawAuras(c, p, t) {
    if (p.charging) {
      const need = p.chargeNeed || 0.42, frac = U.clamp((p.chargeT || 0) / need, 0, 1), ready = frac >= 1, fx = p.facing || 1;
      Art.glow(c, p.x + fx * (ready ? 12 : 9), p.y - (ready ? 30 : 22), ready ? 30 + Math.sin(t * 20) * 4 : 19 + frac * 9, ready ? '#ff4a4d' : '#c11222', ready ? 0.5 + 0.1 * Math.sin(t * 20) : 0.22 + frac * 0.16);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      c.strokeStyle = ready ? `rgba(255,230,220,${0.8 + 0.2 * Math.sin(t * 26)})` : 'rgba(255,110,95,.85)'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(p.x, p.y - 20, 23, -Math.PI / 2, -Math.PI / 2 + TAU * frac); c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * (ready ? 7 : 3.2) + i * 1.57, rad = ready ? 15 : 21 - frac * 7;
        c.fillStyle = ready ? '#ffe2da' : '#ff8a70'; c.globalAlpha = 0.5 + 0.4 * frac;
        c.beginPath(); c.arc(p.x + Math.cos(a) * rad, p.y - 20 + Math.sin(a) * rad * 0.85, 1.7, 0, TAU); c.fill();
      }
      c.restore();
      if (ready) star4(c, p.x + fx * 15, p.y - 33, 10 + Math.sin(t * 24) * 2.2, '#ffe2da', 0.9, 0.18);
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
    Art.glow(c, 4, 0, 50, '#e01a2e', 0.55 * a);
    // trailing speed wisps
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const yy = -20 + i * 10 + Math.sin(t * 30 + i * 1.7) * 1.5, x0 = -16 - (i % 2) * 8, x1 = x0 - 28 - (i * 13) % 18;
      c.globalAlpha = a * (0.35 + 0.12 * (i % 3)); c.strokeStyle = i % 2 ? '#ffb0a0' : '#e01a2e'; c.lineWidth = i % 2 ? 1.6 : 2.2;
      c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
    }
    c.restore();
    // crescent pulse: outer echo, crimson body, ember inner, white-hot edge
    arcCrescent(c, -26, 0, 50, -0.95, 0.95, 7, '#7a0a18', a * 0.6, 0);
    arcCrescent(c, -26, 0, 45, -0.95, 0.95, 16, '#c11222', a * 0.95, 0);
    arcCrescent(c, -25, 0, 45, -0.78, 0.78, 9.5, '#ff7a5c', a, 0);
    arcCrescent(c, -24, 0, 45, -0.46, 0.46, 4.6, '#ffffff', a, 0);
    // core orb riding the crest
    const r = 8.0 + 1.4 * Math.sin(t * 22);
    Art.glow(c, 1, 0, 22, '#ff5a4d', 0.8 * a);
    const g = c.createRadialGradient(1, -1.5, 0.5, 2, 0, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffd9d2'); g.addColorStop(1, 'rgba(224,26,46,0.15)');
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(2, 0, r, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.restore();
    star4(c, x + dir * 9, cy, 17, '#ff5a4d', 0.85 * a, 0.15);
    star4(c, x + dir * 9, cy, 11, '#ffffff', 0.95 * a, 0.26);
  }
  S.projectile = function (c, pr, t) {
    if (pr.kind === 'wave' && pr.fromPlayer) { drawEchoWave(c, pr, t); return; }
    origProjectile(c, pr, t);
  };

  TLE.HeroArt = { P, poly, ell, line, limb, mix, star4, arcCrescent, plusSpark, drawSword, drawHead, drawRig, HEAD_Y, CAST_T, DASH_T, poses: { poseIdle, poseWalk, poseRun, poseJump, poseDash, poseAttack, poseCast, poseHurt, poseDead } };
})();
