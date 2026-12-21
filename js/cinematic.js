/* The Last Echo — opening cinematic: "The Kingdom That Forgot Its Name"
   Nine animated silhouette scenes (~74s, skippable): Elyndra in glory, Arden training his child,
   the Black Knight's approach, the confrontation, the gift of sword and orange cloth, the collapse,
   the awakening, and the title. All drawn procedurally; music/sfx reuse the game's synth audio. */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TAU = Math.PI * 2;
  const clamp01 = (k) => U.clamp(k, 0, 1);
  const sm = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };

  // [duration, subtitle lines shown in sequence]
  const SCENES = [
    [10, ['Long ago, beneath the surface of the world, there existed a magnificent kingdom — Elyndra.', 'Its people lived by the First Echo: a power that preserved every memory, every soul, every name.']],
    [9, ['Arden, last guardian of the Echo Heart, trained his young child in the sanctuary court.', '"Again," he would say. "A blade is only a memory of courage."']],
    [8, ['But one who had loved and lost came to the sanctuary gates — the Black Knight.', 'He had found a way to unmake death itself… and called it mercy.']],
    [11, ['"Give me the Echo Heart," he demanded, "and the dead shall walk again."', 'Arden refused. The sanctuary rang with steel — and then with silence.']],
    [9, ['With his final strength, Arden pressed a small sword and his orange cloak-cloth into his child\'s hands.', '"My child… never let the darkness steal your memories."', '"Even when the world forgets you… remember who you are."']],
    [8, ['The Echo Heart broke. Its light swallowed the kingdom whole.', 'And Elyndra forgot its own name.']],
    [8, ['Years later, in a drowned and silent ruin, cold stone stirred.', 'A small hooded wanderer opened their eyes — remembering almost nothing.']],
    [5, ['Almost nothing. But in one hand: a small sword. At their throat: a scrap of orange cloth.', 'And in the dark, a voice: "The last echo has awakened…"']],
    [6, ['']],
  ];
  const TOTAL = SCENES.reduce((a, s) => a + s[0], 0);

  // ---------- tiny silhouette figures ----------
  function child(c, x, y, s, o) {
    o = o || {};
    const kneel = o.kneel || 0, bow = o.bow || 0, walk = o.walk || 0, lie = o.lie || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.face || 1), s * (1 - kneel * 0.3));
    if (lie > 0.5) { c.rotate(1.35 * lie); c.translate(0, -6 * lie); }
    // legs
    const sw = walk ? Math.sin(o.t * 7) * 4 : 0;
    c.strokeStyle = '#10121e'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-1, -9); c.lineTo(-2 + sw, -0.5); c.moveTo(1.5, -9); c.lineTo(2.5 - sw, -0.5); c.stroke();
    // white cloak body
    c.beginPath(); c.moveTo(-4.5, -20); c.quadraticCurveTo(-6.5, -12, -5.5 - Math.abs(walk) * 2, -7);
    c.lineTo(5.5, -7); c.quadraticCurveTo(6.5, -13, 4.5, -20); c.closePath();
    c.fillStyle = '#e8edf8'; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.6; c.stroke();
    // orange scarf
    c.beginPath(); c.moveTo(-3.4, -19.4); c.quadraticCurveTo(0, -17.4, 3.6, -19.2); c.lineTo(3.2, -16.6);
    c.quadraticCurveTo(0, -15.6, -3, -16.8); c.closePath(); c.fillStyle = '#f68a1e'; c.fill();
    c.beginPath(); c.moveTo(1.4, -17.5); c.lineTo(3.4, -17.3); c.lineTo(2.8, -11.5); c.lineTo(1.2, -12.4); c.closePath(); c.fillStyle = '#f68a1e'; c.fill();
    // hood + dark face
    c.beginPath(); c.ellipse(0.5, -24.5 + bow * 2, 6.8, 6.4, 0, 0, TAU); c.fillStyle = '#f8faff'; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.7; c.stroke();
    c.beginPath(); c.moveTo(-4.2, -28.5); c.lineTo(-7.6, -31.5); c.lineTo(-4.8, -27.4); c.closePath(); c.fillStyle = '#f8faff'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4.6, -29); c.lineTo(7.8, -31.8); c.lineTo(6.6, -27); c.closePath(); c.fillStyle = '#f8faff'; c.fill(); c.stroke();
    c.beginPath(); c.ellipse(2.2, -23.8 + bow * 2, 4.4, 4.1, 0, 0, TAU); c.fillStyle = '#1b2342'; c.fill();
    c.fillStyle = '#9aa6c2';
    c.beginPath(); c.ellipse(1.2, -23.4 + bow * 2, 0.95, 1.5, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(3.9, -23.3 + bow * 2, 1.25, 1.85, 0, 0, TAU); c.fill();
    // little sword
    if (!o.noSword) {
      const a = o.arm !== undefined ? o.arm : 0.5;
      c.save(); c.translate(4.2, -15.5); c.rotate(a);
      c.strokeStyle = '#dfe6f4'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(1.5, 0); c.lineTo(10.5, 0); c.stroke();
      c.strokeStyle = '#f68a1e'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-3, 0); c.lineTo(1.5, 0); c.stroke();
      c.restore();
    }
    c.restore();
  }
  function guardian(c, x, y, s, o) {
    // tall swordsman silhouette (Arden): dark blue cloak, pale hood-shadow, long blade
    o = o || {};
    const kneel = o.kneel || 0, swing = o.swing || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.face || 1), s * (1 - kneel * 0.42)); c.rotate(kneel * 0.16);
    c.strokeStyle = '#141824'; c.lineWidth = 4.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, -13); c.lineTo(-3.4, -0.5); c.moveTo(2.5, -13); c.lineTo(4.2, -0.5); c.stroke();
    // flowing cloak
    const fl = Math.sin((o.t || 0) * 2.2) * 1.6;
    c.beginPath(); c.moveTo(-5.5, -30); c.quadraticCurveTo(-11 - Math.abs(fl), -16, -9.5 - fl, -2.5);
    c.lineTo(-4, -5); c.lineTo(1, -2.8); c.lineTo(5.5, -5); c.quadraticCurveTo(8, -16, 5.5, -30); c.closePath();
    c.fillStyle = '#232a44'; c.fill(); c.strokeStyle = '#080b16'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(-9.5 - fl, -2.5); c.quadraticCurveTo(-4, -6.4, 1, -2.8); c.lineTo(-2, -30); c.quadraticCurveTo(-7, -16, -9.5 - fl, -2.5); c.closePath();
    c.fillStyle = '#5d1020'; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1;
    // head in shadow with a pale brow of hair
    c.beginPath(); c.ellipse(1, -34.5, 6.4, 6.8, 0, 0, TAU); c.fillStyle = '#12141f'; c.fill(); c.strokeStyle = '#080b16'; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.ellipse(0.6, -37.4, 5.6, 3.4, 0, Math.PI, TAU); c.fillStyle = '#b9c2d8'; c.fill();
    c.fillStyle = '#8fe6ff'; c.beginPath(); c.ellipse(2.8, -33.8, 1.5, 0.8, -0.2, 0, TAU); c.fill();
    // sword arm follows the swing angle
    const a = -0.9 + swing * 1.7;
    c.save(); c.translate(5, -24); c.rotate(a);
    c.strokeStyle = '#232a44'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 0); c.stroke();
    c.strokeStyle = '#e8eefc'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(10, 0); c.lineTo(27, 0); c.stroke();
    c.strokeStyle = '#c9a45c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(8.4, -2.6); c.lineTo(8.4, 2.6); c.stroke();
    c.restore();
    c.restore();
  }
  function blackKnight(c, x, y, s, o) {
    o = o || {};
    const step = o.step || 0, raise = o.raise || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.face || 1), s);
    c.strokeStyle = '#0a0a12'; c.lineWidth = 5.4; c.lineCap = 'round';
    const sw = Math.sin((o.t || 0) * 3.2 + (o.seed || 0)) * 3 * step;
    c.beginPath(); c.moveTo(-2.4, -15); c.lineTo(-3.6 + sw, -0.5); c.moveTo(2.8, -15); c.lineTo(4 + sw, -0.5); c.stroke();
    // crimson cape
    const fl = Math.sin((o.t || 0) * 2.6) * 2;
    c.beginPath(); c.moveTo(-6, -33); c.quadraticCurveTo(-13 - fl, -18, -11 - fl, -3); c.lineTo(-3, -6.5); c.lineTo(2, -3.4);
    c.quadraticCurveTo(8, -18, 6.5, -33); c.closePath(); c.fillStyle = '#3d0a16'; c.fill(); c.strokeStyle = '#05050a'; c.lineWidth = 2; c.stroke();
    // armored torso
    c.beginPath(); c.moveTo(-5.5, -32); c.lineTo(6, -32); c.lineTo(5, -14); c.lineTo(-4.5, -14); c.closePath();
    c.fillStyle = '#15151f'; c.fill(); c.stroke();
    c.strokeStyle = '#3d4356'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-4, -27); c.lineTo(4.5, -27); c.stroke();
    // horned helm, burning eyes
    c.beginPath(); c.moveTo(-6.4, -39); c.lineTo(-10.5, -47); c.lineTo(-3.8, -43.4); c.lineTo(0, -46.4); c.lineTo(4, -43.4); c.lineTo(10.5, -47); c.lineTo(6.4, -39);
    c.quadraticCurveTo(0, -35.6, -6.4, -39); c.closePath(); c.fillStyle = '#101018'; c.fill(); c.strokeStyle = '#05050a'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#ff2438'; c.beginPath(); c.ellipse(2.6, -39.6, 1.9, 0.9, -0.15, 0, TAU); c.fill();
    // greatsword, lowered or raised
    const a = 0.85 - raise * 1.5;
    c.save(); c.translate(5.5, -26); c.rotate(a);
    c.strokeStyle = '#1a1a26'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.stroke();
    c.strokeStyle = '#cdd6ea'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(11, 0); c.lineTo(30, 0); c.stroke();
    c.strokeStyle = '#ff2438'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(13, 0); c.lineTo(27, 0); c.stroke();
    c.restore();
    c.restore();
  }

  // ---------- scene painters (t = seconds inside the scene) ----------
  function sky(c, top, mid, bot) {
    const g = c.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, bot);
    c.fillStyle = g; c.fillRect(0, 0, 960, 540);
  }
  function motes(c, t, n, col, y0, y1) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const seed = i * 2.39996, x = (seed * 137.5 + t * (6 + (i % 5) * 2.4)) % 980 - 10;
      const y = y0 + ((seed * 89) % (y1 - y0)) + Math.sin(t * 1.3 + seed) * 5;
      c.globalAlpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2 + seed * 3));
      c.fillStyle = col; c.beginPath(); c.arc(x, y, 1 + (i % 3), 0, TAU); c.fill();
    }
    c.restore();
  }
  function bellTower(c, x, baseY, s, dark) {
    c.save(); c.translate(x, baseY); c.scale(s, s);
    c.fillStyle = dark || '#101a33';
    c.beginPath(); c.moveTo(-26, 0); c.lineTo(-20, -120); c.lineTo(20, -120); c.lineTo(26, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-30, -118); c.lineTo(0, -152); c.lineTo(30, -118); c.closePath(); c.fill();
    c.fillStyle = '#ffd98a'; c.beginPath(); c.moveTo(-9, -98); c.quadraticCurveTo(-12, -78, -17, -68); c.lineTo(17, -68); c.quadraticCurveTo(12, -78, 9, -98); c.closePath(); c.fill();
    c.fillStyle = 'rgba(143,230,255,.85)';
    [[-14, -46], [10, -34], [-6, -18]].forEach((p) => c.fillRect(p[0], p[1], 5, 8));
    c.restore();
  }
  function ground(c, y, col) { c.fillStyle = col || '#0a1122'; c.fillRect(0, y, 960, 540 - y); c.fillStyle = 'rgba(160,190,255,.25)'; c.fillRect(0, y, 960, 2); }

  const painters = [
    // 1 — Elyndra before its fall
    function (c, t) {
      sky(c, '#16294f', '#243c66', '#3a5a8c');
      c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 480, 150, 240, '#ffe9a8', 0.35); c.restore();
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(480, 132, 30, 0, TAU); c.fill();
      // distant towers + waterfalls
      bellTower(c, 180, 412, 1.15); bellTower(c, 790, 424, 0.95); bellTower(c, 620, 436, 0.7);
      c.fillStyle = '#0d1730';
      c.fillRect(40, 300, 42, 140); c.beginPath(); c.moveTo(34, 300); c.lineTo(61, 258); c.lineTo(88, 300); c.closePath(); c.fill();
      c.fillRect(880, 322, 36, 118); c.beginPath(); c.moveTo(875, 322); c.lineTo(898, 284); c.lineTo(921, 322); c.closePath(); c.fill();
      c.fillRect(300, 356, 360, 84);
      c.fillStyle = 'rgba(150,220,255,.5)'; c.fillRect(352, 356, 13, 84); c.fillRect(596, 356, 13, 84);
      c.fillStyle = '#ffdf9a';
      for (let i = 0; i < 26; i++) { const x = 120 + i * 30 + Math.sin(i * 7.3) * 6; c.fillRect(x, 392 + (i % 3) * 12, 5, 7); }
      // the Echo Heart: a great crystal over the city
      c.save(); c.translate(480, 238 + Math.sin(t * 0.8) * 5);
      c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 0, 0, 120, '#8fe6ff', 0.5 + 0.12 * Math.sin(t * 2));
      c.fillStyle = '#bfeaff'; c.beginPath(); c.moveTo(0, -44); c.lineTo(20, -8); c.lineTo(9, 34); c.lineTo(-10, 34); c.lineTo(-20, -8); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -44); c.lineTo(20, -8); c.lineTo(0, 2); c.closePath(); c.fill();
      c.restore();
      ground(c, 440, '#0a1428');
      motes(c, t, 26, '#ffe9a8', 260, 430);
    },
    // 2 — training in the sanctuary court
    function (c, t) {
      sky(c, '#1c2c50', '#2c4470', '#4a6a9c');
      bellTower(c, 120, 430, 0.85, '#13203c'); bellTower(c, 856, 436, 0.75, '#13203c');
      ground(c, 432, '#0c1626');
      // courtyard pillars
      c.fillStyle = '#16263f'; [286, 640].forEach((x) => { c.fillRect(x, 196, 26, 236); c.fillRect(x - 7, 184, 40, 16); c.fillRect(x - 7, 420, 40, 14); });
      const swing = 0.5 + 0.5 * Math.sin(t * 2.1);
      guardian(c, 430, 436, 2.5, { t, swing, face: 1 });
      child(c, 520 + Math.sin(t * 2.1 - 0.7) * 3, 438, 1.9, { t, arm: 0.35 + swing * 0.55, face: -1, walk: 0.3 });
      motes(c, t, 16, '#bfeaff', 240, 420);
    },
    // 3 — the Black Knight approaches the sanctuary gate
    function (c, t) {
      sky(c, '#181226', '#2c1c34', '#3d2438');
      const x = 240 + Math.min(1, t / 7) * 330;
      c.fillStyle = '#0d0d18';
      // sanctuary gate silhouette right
      c.fillRect(700, 180, 30, 260); c.fillRect(856, 180, 30, 260); c.fillRect(694, 162, 198, 26);
      c.fillStyle = '#ff2438'; c.fillRect(776, 120, 34, 44);
      c.fillStyle = '#1c1424'; c.beginPath(); c.arc(793, 142, 9, 0, TAU); c.fill();
      ground(c, 440, '#0a0812');
      blackKnight(c, x, 442, 2.4, { t, step: 1, raise: 0.12 });
      // embers drifting from the knight
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) { const a = t * 1.4 + i * 2.4, r = 14 + (i % 5) * 9; c.globalAlpha = 0.4; c.fillStyle = '#ff5a4d'; c.beginPath(); c.arc(x + Math.cos(a) * r, 380 + Math.sin(a) * r * 0.5, 1.6, 0, TAU); c.fill(); }
      c.restore();
    },
    // 4 — confrontation: non-graphic silhouettes, sparks, the fall of Arden
    function (c, t) {
      sky(c, '#141126', '#241a36', '#33223e');
      ground(c, 442, '#0a0812');
      const clash = Math.max(0, Math.sin(t * 5.2));
      const kneel = sm(clamp01((t - 6.4) / 2.2));
      const kx = 560 + Math.max(0, t - 5.4) * 6;
      guardian(c, 448, 442, 2.5, { t, swing: clash * (1 - kneel), kneel, face: 1 });
      blackKnight(c, kx, 442, 2.45, { t, raise: 0.55 + 0.45 * Math.sin(t * 4.4) * (1 - kneel * 0.7), face: -1 });
      if (t > 1 && t < 6.4) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 10; i++) { const a = i * 0.63 + Math.floor(t * 5) * 0.7, r = 10 + (i % 4) * 11 + clash * 8; c.globalAlpha = 0.8 * clash; c.strokeStyle = i % 2 ? '#ffe9a8' : '#8fe6ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(500, 330); c.lineTo(500 + Math.cos(a) * r, 330 + Math.sin(a) * r); c.stroke(); }
        c.restore();
      }
      // the child, hidden behind the pillar
      child(c, 336, 444, 1.85, { t, face: 1, noSword: true, bow: kneel * 0.6 });
      c.fillStyle = '#120e20'; c.fillRect(300, 196, 26, 248);
      if (kneel > 0.4) { c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 700, 400, 90 * kneel, '#ff2438', 0.3 * kneel); c.restore(); }
    },
    // 5 — the gift: sword and orange cloth
    function (c, t) {
      sky(c, '#101426', '#1c2440', '#2c3658');
      ground(c, 446, '#0a0f1e');
      const give = sm(clamp01(t / 2.4));
      guardian(c, 430, 448, 2.5, { t, swing: 0.12, kneel: 0.85, face: 1 });
      child(c, 500, 450, 1.95, { t, face: -1, arm: 0.9 - give * 0.5, bow: 0.25 * give });
      // the offered sword, gleaming between them
      const gx = 462 + give * 6, gy = 378 - give * 8;
      c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, gx, gy, 60, '#ffd98a', 0.5 * give + 0.1 * Math.sin(t * 3)); c.restore();
      c.save(); c.translate(gx, gy); c.rotate(0.5);
      c.strokeStyle = '#eef2fa'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(2, 0); c.lineTo(30, 0); c.stroke();
      c.strokeStyle = '#f68a1e'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-9, 0); c.lineTo(2, 0); c.stroke();
      c.strokeStyle = '#c9a45c'; c.lineWidth = 3; c.beginPath(); c.moveTo(1, -5); c.lineTo(1, 5); c.stroke();
      c.restore();
      // orange cloth glow on the child's chest
      c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 500, 404, 34, '#ff9a3c', 0.35 * give); c.restore();
      motes(c, t, 20, '#ffd9a0', 300, 440);
    },
    // 6 — the collapse
    function (c, t) {
      const dark = sm(clamp01(t / 5));
      sky(c, '#0a0e22', '#141a30', '#1a2038');
      bellTower(c, 200, 452, 1.2, '#0a0f1e'); bellTower(c, 790, 458, 1.0, '#0a0f1e');
      // cracks of light widen as the tower breaks
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(160,230,255,${0.25 + dark * 0.5})`; c.lineWidth = 2;
      c.beginPath(); c.moveTo(196, 452 - 120); c.lineTo(204 - dark * 60, 452 - 70 - dark * 30); c.lineTo(196 + dark * 40, 452 - 20); c.stroke(); c.restore();
      ground(c, 452, '#070b16');
      // explosion ring + falling embers of light
      const ex = clamp01((t - 1.2) / 4.5);
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = `rgba(190,240,255,${(1 - ex) * 0.9})`; c.lineWidth = 4;
      c.beginPath(); c.arc(480, 400, 20 + ex * 420, 0, TAU); c.stroke();
      c.strokeStyle = `rgba(255,220,160,${(1 - ex) * 0.6})`; c.lineWidth = 8;
      c.beginPath(); c.arc(480, 400, 10 + ex * 300, 0, TAU); c.stroke();
      for (let i = 0; i < 22; i++) { const a = i * 2.4, yy = 180 + ((t * (40 + (i % 5) * 16) + i * 53) % 260); c.globalAlpha = 0.5 * (1 - dark * 0.4); c.fillStyle = i % 2 ? '#bfeaff' : '#ffe9a8'; c.beginPath(); c.arc(480 + Math.cos(a) * (60 + (i % 7) * 46), yy, 1.7, 0, TAU); c.fill(); }
      TLE.Art.glow(c, 480, 400, 200 * (1 - ex * 0.6), '#9fe2ff', 0.3 * (1 - ex));
      c.restore();
    },
    // 7 — awakening in the ruin
    function (c, t) {
      sky(c, '#05070f', '#0a101f', '#0d1626');
      c.fillStyle = '#0a1220'; c.fillRect(0, 430, 960, 110);
      c.fillStyle = 'rgba(140,180,230,.16)'; c.fillRect(0, 430, 960, 2);
      // broken pillars
      c.fillStyle = '#0d1626'; c.fillRect(150, 250, 30, 182); c.fillRect(760, 300, 30, 132); c.fillRect(640, 340, 24, 92);
      c.fillStyle = 'rgba(150,200,255,.35)'; c.fillRect(150, 250, 30, 3);
      // a shaft of pale light
      c.save(); c.globalAlpha = 0.1 + 0.03 * Math.sin(t * 0.7); c.fillStyle = '#cfe6ff';
      c.beginPath(); c.moveTo(430, 0); c.lineTo(540, 0); c.lineTo(600, 430); c.lineTo(400, 430); c.closePath(); c.fill(); c.restore();
      const rise = sm(clamp01((t - 2.2) / 3));
      const cx = 495, cy = 442 - rise * 4;
      child(c, cx, cy, 2.1, { t, lie: 1 - rise, walk: 0, bow: 0.4 * (1 - rise), noSword: true });
      if (rise > 0.6) { c.save(); c.globalAlpha = (rise - 0.6) * 2; c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, cx + 8, cy - 46, 30, '#8fe6ff', 0.3); c.restore(); }
      motes(c, t, 18, '#9fb6d8', 200, 430);
    },
    // 8 — picking up the sword
    function (c, t) {
      sky(c, '#05070f', '#0a101f', '#0d1626');
      ground(c, 442, '#0a1220');
      c.fillStyle = '#0d1626'; c.fillRect(150, 250, 30, 192); c.fillRect(778, 310, 30, 132);
      const bend = 1 - sm(clamp01(t / 2.2));
      const cx = 470, cy = 444;
      child(c, cx, cy, 2.1, { t, bow: bend * 0.85, arm: 0.9 - bend * 0.2 });
      // sword on the ground, lifted as the child stands
      const lift = sm(clamp01((t - 2.0) / 1.6));
      c.save(); c.translate(cx + 34, cy - 8 - lift * 22); c.rotate(0.5 - lift * 0.55);
      c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 12, 0, 34, '#ffd98a', 0.4 * lift);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#e8eefc'; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 0); c.lineTo(26, 0); c.stroke();
      c.strokeStyle = '#f68a1e'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-8, 0); c.lineTo(2, 0); c.stroke();
      c.restore();
      motes(c, t, 14, '#ffd9a0', 260, 430);
    },
    // 9 — title
    function (c, t) {
      sky(c, '#04060d', '#070d1c', '#0a1322');
      const a = sm(clamp01(t / 1.6));
      c.save(); c.globalAlpha = a;
      c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 480, 250, 260, '#ffd98a', 0.16 + 0.05 * Math.sin(t * 1.4)); c.globalCompositeOperation = 'source-over';
      const tg = c.createLinearGradient(0, 190, 0, 258); tg.addColorStop(0, '#fff6da'); tg.addColorStop(0.55, '#f4cd7a'); tg.addColorStop(1, '#b98232');
      c.font = '700 72px Georgia, "Palatino Linotype", serif'; c.textAlign = 'center';
      c.shadowColor = 'rgba(255,190,90,.6)'; c.shadowBlur = 30; c.fillStyle = tg;
      c.fillText('THE LAST ECHO', 480, 256); c.shadowBlur = 0;
      c.font = 'italic 21px Georgia, serif'; c.fillStyle = 'rgba(233,226,208,.9)';
      c.fillText('"Even when everything is forgotten, an echo remains."', 480, 300);
      c.font = '600 13px Georgia, serif'; c.fillStyle = 'rgba(157,176,204,.75)';
      c.fillText('A forgotten world. A father\'s final sacrifice. A warrior searching for the truth.', 480, 336);
      if (t > 3.4) { c.globalAlpha = a * (0.55 + 0.45 * Math.sin(t * 2.4)); c.fillText('— press Enter to begin —', 480, 392); }
      c.restore();
      motes(c, t, 22, '#ffe9a8', 140, 460);
    },
  ];

  const Cine = (TLE.Cinematic = {
    t: 0, idx: 0, sceneT: 0, game: null, onDone: null, finished: false, _ui: null,
    start(game, onDone) {
      this.game = game; this.onDone = onDone; this.t = 0; this.idx = 0; this.sceneT = 0; this.finished = false;
      TLE.Audio.setMusic('title');
    },
    skip() { if (!this.finished) this.finish(); },
    finish() {
      if (this.finished) return; this.finished = true;
      const cb = this.onDone; this.onDone = null;
      TLE.Audio.sfx('bell', { vol: 0.5, f: 220 });
      TLE.Audio.setMusic('vault');
      if (cb) cb();
    },
    update(dt) {
      if (this.finished) return;
      this.t += dt; this.sceneT += dt;
      const dur = SCENES[this.idx][0];
      if (this.sceneT >= dur) {
        this.idx++; this.sceneT = 0;
        if (this.idx >= SCENES.length) { this.finish(); return; }
        if (this.idx === 8) TLE.Audio.sfx('bell', { vol: 0.6, f: 196 });
        if (this.idx === 3) TLE.Audio.sfx('warn', { vol: 0.5 });
        if (this.idx === 5) { TLE.Audio.sfx('roar', { vol: 0.7 }); if (this.game) this.game.cam.addShake(10, 0.8); }
      }
      const I = TLE.Input;
      if (this.t > 1.2 && (I.pressed('cancel') || I.pressed('pause'))) { this.skip(); return; }
      if (this.idx === SCENES.length - 1 && this.sceneT > 3.2 && I.pressed('confirm')) { this.finish(); }
    },
    draw(c, ui) {
      if (this._ui !== ui) { this._ui = ui; }
      painters[this.idx](c, this.sceneT);
      // letterbox bars
      c.fillStyle = '#000'; c.fillRect(0, 0, 960, 34); c.fillRect(0, 506, 960, 34);
      // fade between scenes
      const dur = SCENES[this.idx][0];
      const fIn = sm(clamp01(this.sceneT / 0.9)), fOut = sm(clamp01((dur - this.sceneT) / 0.9));
      const fa = Math.min(fIn, fOut);
      if (fa < 1) { c.fillStyle = `rgba(0,0,0,${1 - fa})`; c.fillRect(0, 0, 960, 540); }
      // subtitles
      const lines = SCENES[this.idx][1];
      if (lines && lines.length) {
        const per = dur / lines.length;
        const li = Math.min(lines.length - 1, Math.floor(this.sceneT / per));
        const la = sm(clamp01((this.sceneT - li * per) / 0.7)) * sm(clamp01(((li + 1) * per - this.sceneT) / 0.5));
        c.save(); c.globalAlpha = clamp01(la);
        c.fillStyle = 'rgba(2,4,10,.55)'; c.fillRect(150, 462, 660, 34);
        c.font = 'italic 17px Georgia, serif'; c.textAlign = 'center';
        c.fillStyle = '#f2ead6'; c.fillText(lines[li], 480, 485);
        c.restore();
      }
      // skip control
      if (ui && this.idx < SCENES.length - 1) {
        ui.addHot(826, 500, 118, 32, () => { this.skip(); }, 'cineskip');
        c.save(); c.font = '600 14px Georgia, serif'; c.textAlign = 'center';
        c.fillStyle = 'rgba(233,226,208,.85)'; c.fillText('Skip ▸▸', 885, 522); c.restore();
      }
    },
  });
})();
