/* The Last Echo — sprite art for Wren, enemies, NPCs, pickups and props (all procedural, original designs) */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TAU = Math.PI * 2, Art = TLE.Art;
  const S = (TLE.Sprites = {});
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  function shadow(c, x, y, rx, ry, a) { c.fillStyle = `rgba(0,0,0,${a === undefined ? 0.3 : a})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function crescent(c, px, py, r, a0, a1, w, c1, alpha) {
    if (a1 <= a0) return;
    const steps = Math.max(4, Math.ceil((a1 - a0) / 0.16));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha;
    c.beginPath();
    for (let i = 0; i <= steps; i++) { const k = i / steps, a = a0 + (a1 - a0) * k, rad = r - w * 0.55 * Math.pow(k, 1.5); const x = px + Math.cos(a) * rad, y = py + Math.sin(a) * rad; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    for (let i = steps; i >= 0; i--) { const k = i / steps, a = a0 + (a1 - a0) * k, rad = r - w * Math.pow(k, 0.75); c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad); }
    c.closePath();
    const g = c.createRadialGradient(px, py, r * 0.3, px, py, r + 6); g.addColorStop(0, U.hexA(c1, 0)); g.addColorStop(0.7, U.hexA(c1, 0.5)); g.addColorStop(0.95, c1);
    c.fillStyle = g; c.fill(); c.restore();
  }
  S.crescent = crescent; S.rr = rr;

  // ================= WREN =================
  S.drawScarf = function (c, p, t) {
    const pts = p.scarf; if (!pts || !pts.length) return;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < pts.length - 1; i++) {
        const k = i / (pts.length - 1), w = (7.5 - k * 5.2) * (pass === 0 ? 1 : 0.55);
        c.strokeStyle = pass === 0 ? U.mixHex('#8f1d36', '#e0464f', k) : U.hexA('#ff8a8a', 0.5);
        c.lineWidth = Math.max(1, w); c.beginPath(); c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[i + 1].x, pts[i + 1].y); c.stroke();
      }
    }
    c.restore();
  };

  S.wren = function (c, p, t) {
    const moving = Math.abs(p.vx) > 26, run = p.onGround && moving;
    const bob = run ? Math.abs(Math.sin(p.animT * 12)) * 1.6 : Math.sin(t * 2.3) * 0.9;
    shadow(c, p.x, p.y + 1, run ? 12 : 11, 3.4, p.dead ? 0.15 * Math.max(0, 1 - p.deadT) : 0.32);
    S.drawScarf(c, p, t);
    if (p.dead) { if (p.deadT > 1.1) return; }
    c.save(); c.translate(p.x, p.y);
    if (p.dead) { c.globalAlpha = Math.max(0, 1 - p.deadT / 1.1); c.rotate(p.facing * Math.min(1.2, p.deadT * 2.4)); }
    c.scale(p.facing, 1);
    if (p.iframes > 0 && p.hurtT <= 0 && p.dashT <= 0 && !p.dead && Math.floor(t * 24) % 2 === 0) c.globalAlpha *= 0.5;
    const ph = p.animT * 12;
    // legs
    const sw = run ? Math.sin(ph) * 5 : 0, sw2 = run ? Math.max(0, Math.cos(ph)) * 2.5 : 0;
    const air = !p.onGround && !p.dead;
    c.fillStyle = '#131a2e';
    rr(c, -5 + sw * 0.6 + (air ? -1 : 0), -9 - (air ? 2 : 0), 6, 9, 2.4); c.fill();
    rr(c, 1 + sw * 0.8, -9 + (air ? 1 : 0), 6, 9, 2.4); c.fill();
    c.fillStyle = '#2c3a66'; rr(c, -4 + sw * 0.6, -10, 5, 4, 1.5); c.fill(); rr(c, 2 + sw * 0.8, -10, 5, 4, 1.5); c.fill();
    c.fillStyle = '#e8c46a'; c.fillRect(2 + sw * 0.8, -8, 5, 1.2);
    // cloak
    const sway = U.clamp(-p.vx * 0.02 * p.facing, -4, 4) + Math.sin(t * 3.1) * 0.8;
    const cg = c.createLinearGradient(0, -28, 0, -4); cg.addColorStop(0, '#3a4a88'); cg.addColorStop(0.6, '#27356b'); cg.addColorStop(1, '#1a2450');
    c.fillStyle = cg; c.beginPath(); c.moveTo(-6, -27); c.quadraticCurveTo(-11, -17, -11 + sway, -5);
    c.quadraticCurveTo(-3, -2.5, 0, -5.5); c.quadraticCurveTo(5, -2.5, 11 + sway, -5.5); c.quadraticCurveTo(10, -17, 6, -27); c.closePath(); c.fill();
    c.strokeStyle = U.hexA('#f2c66d', 0.85); c.lineWidth = 1.3; c.beginPath(); c.moveTo(-10.6 + sway, -6.4); c.quadraticCurveTo(-3, -4, 0, -7); c.quadraticCurveTo(5, -4, 10.6 + sway, -6.4); c.stroke();
    // satchel + lantern
    c.fillStyle = '#6b4a32'; rr(c, -9.5 + sway * 0.5, -15, 6, 6.5, 2); c.fill(); c.strokeStyle = '#d9a35a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8 + sway * 0.4, -15); c.lineTo(-1, -22); c.stroke();
    Art.glow(c, 7.5, -13, 11, '#ffd27a', 0.55 + 0.15 * Math.sin(t * 4)); c.fillStyle = '#ffe6a8'; c.beginPath(); c.arc(7.5, -13, 2.3, 0, TAU); c.fill(); c.strokeStyle = '#c9973f'; c.lineWidth = 1; c.beginPath(); c.arc(7.5, -13, 3.4, 0, TAU); c.stroke();
    // sheathed blade on back
    if (!(p.attackT > 0)) {
      c.strokeStyle = '#10162a'; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-11, -27); c.lineTo(5, -12); c.stroke();
      c.strokeStyle = '#e8b85a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-12.5, -28.5); c.lineTo(-9.5, -25.5); c.stroke();
    }
    // scarf collar
    c.fillStyle = '#d93a45'; c.beginPath(); c.ellipse(0.5, -27, 8, 4.2, -0.12, 0, TAU); c.fill();
    c.fillStyle = '#f0626a'; c.beginPath(); c.ellipse(-1, -28.4, 5, 1.6, -0.15, 0, TAU); c.fill();
    // head
    const hx = 1.8, hy = -32.2 + (run ? Math.sin(ph * 2) * 0.4 : 0);
    c.fillStyle = '#f6e0ca'; c.beginPath(); c.arc(hx, hy, 7.2, 0, TAU); c.fill();
    // hair (silver, swept back)
    c.fillStyle = '#edf2fb'; c.beginPath(); c.moveTo(hx - 7.6, hy + 1.5); c.quadraticCurveTo(hx - 9.5, hy - 8.5, hx - 1, hy - 8.6);
    c.quadraticCurveTo(hx + 6.5, hy - 8.8, hx + 8, hy - 3.2); c.quadraticCurveTo(hx + 3, hy - 5.6, hx - 0.5, hy - 4.2);
    c.quadraticCurveTo(hx - 3.4, hy - 1.6, hx - 3.8, hy + 3.2); c.closePath(); c.fill();
    c.fillStyle = '#c7d2e8'; c.beginPath(); c.moveTo(hx - 5.5, hy - 4.5); c.quadraticCurveTo(hx - 12, hy - 2.5, hx - 13 - Math.min(3, Math.abs(p.vx) * 0.01) + Math.sin(t * 5) * 1, hy + 2.5 + Math.sin(t * 4) * 1); c.quadraticCurveTo(hx - 9, hy + 1.5, hx - 5.5, hy - 1); c.closePath(); c.fill();
    c.fillStyle = '#edf2fb'; c.beginPath(); c.moveTo(hx - 2, hy - 8); c.quadraticCurveTo(hx - 8, hy - 12, hx - 11, hy - 9 + Math.sin(t * 4.6) * 1.2); c.quadraticCurveTo(hx - 6, hy - 7.4, hx - 2, hy - 6); c.fill();
    // eye
    Art.glow(c, hx + 3.4, hy + 0.6, 6, '#ffd36e', 0.6); c.fillStyle = '#ffd978'; c.beginPath(); c.ellipse(hx + 3.4, hy + 0.6, 1.9, 2.6, 0, 0, TAU); c.fill(); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(hx + 3.9, hy - 0.3, 0.9, 0, TAU); c.fill();
    // front arm
    c.strokeStyle = '#2d3b74'; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, -24); c.lineTo(p.attackT > 0 ? 8.5 : 6.5, p.attackT > 0 ? -21 : -17.5); c.stroke();
    c.fillStyle = '#f6e0ca'; c.beginPath(); c.arc(p.attackT > 0 ? 9.4 : 7.2, p.attackT > 0 ? -21 : -17, 1.9, 0, TAU); c.fill();
    // attacks
    if (p.attackT > 0) {
      const dur = p.attackDur || 0.26, k = U.clamp(1 - p.attackT / dur, 0, 1), e = U.easeOut(Math.min(1, k * 1.35)), heavy = p.attackKind === 'heavy';
      const R = heavy ? 52 : 37, col = heavy ? '#ffb347' : '#ffe3a1', al = heavy ? Math.min(1, (1 - k) * 2.2) : Math.min(1, (1 - k) * 2.4 + 0.15);
      if (heavy) Art.glow(c, 0, -20, 64, '#ff9a3c', 0.45 * (1 - k * 0.5));
      let hd, px, py, r = R;
      if (p.attackDir === 'up') { px = 0; py = -28; hd = 0.55 - 3.2 * e; }
      else if (p.attackDir === 'down') { px = 0; py = -8; hd = -0.3 + 3.0 * e; }
      else { px = 5; py = -20; hd = -1.75 + 2.85 * e; }
      crescent(c, px, py, r, hd - (heavy ? 1.55 : 1.2), hd, heavy ? 20 : 13, col, al);
      const bx = px + Math.cos(hd) * (r - 12), by = py + Math.sin(hd) * (r - 12);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = heavy ? '#fff0c0' : '#fff6dc'; c.lineWidth = heavy ? 3.6 : 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(px + Math.cos(hd - 0.35) * (r - 22), py + Math.sin(hd - 0.35) * (r - 22)); c.lineTo(bx, by); c.stroke(); c.restore();
    }
    if (p.dashT > 0) Art.glow(c, 0, -18, 30, '#8fe6ff', 0.35);
    c.restore();
    // charge glow (unflipped)
    if (p.chargeT >= (p.chargeNeed || 0.42) && p.attackKind !== 'heavy' && p.breaker) {
      Art.glow(c, p.x, p.y - 18, 34 + Math.sin(t * 20) * 4, '#ffb347', 0.5);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,214,130,${0.5 + 0.3 * Math.sin(t * 26)})`; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y - 18, 25, 0, TAU); c.stroke(); c.restore();
    }
    // mend channel
    if (p.mendHold > 0) {
      const k = U.clamp(p.mendHold / p.mendTime, 0, 1);
      Art.glow(c, p.x, p.y - 18, 40 + k * 24, '#8ff0c0', 0.3 + k * 0.25);
      c.save(); c.strokeStyle = `rgba(150,255,210,${0.35 + k * 0.5})`; c.lineWidth = 2.6; c.beginPath(); c.arc(p.x, p.y - 16, 20 + k * 12, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore();
    }
  };

  // ================= ENEMIES =================
  S.enemy = function (c, e, t) {
    c.save(); c.translate(e.x, e.y);
    const f = e.hitFlash > 0;
    const zone = e.zone || 'vault';
    const ZP = {
      vault:  { a: '#2c5a5e', b: '#1c3b44', acc: '#7cf5e3', eye: '#ffd978', dk: '#0d1a20', glow: '#7cf5e3' },
      grove:  { a: '#2f7a3a', b: '#173d22', acc: '#a6ff7a', eye: '#d8ffb0', dk: '#0a2412', glow: '#7dff9a' },
      tarn:   { a: '#2a6aa8', b: '#123a63', acc: '#7fe3ff', eye: '#bfeaff', dk: '#081e33', glow: '#6fd8ff' },
      forge:  { a: '#8c3a20', b: '#4a1c10', acc: '#ff9a3c', eye: '#ffd27a', dk: '#1a0b06', glow: '#ff9a3c' },
      belfry: { a: '#4a3566', b: '#241640', acc: '#c09cff', eye: '#e6d6ff', dk: '#0d0819', glow: '#b58cff' },
    }[zone] || { a: '#2c5a5e', b: '#1c3b44', acc: '#7cf5e3', eye: '#ffd978', dk: '#0d1a20', glow: '#7cf5e3' };
    function E(x, y, rx, ry, col, rot) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
    function eye2(x, y, r) { Art.glow(c, x, y, r * 3.2, ZP.eye, 0.8); c.fillStyle = ZP.eye; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

    if (e.kind === 'crawler') {
      // Ground walker — Echo Crawler (vault) / Thorn Beast (grove) / Abyssal Fish (tarn) / Lava Hound (forge) / Shadow Stalker (belfry)
      shadow(c, 0, e.h / 2 + 1, 16, 4, 0.3);
      c.scale(e.dir, 1);
      c.strokeStyle = ZP.dk; c.lineWidth = 2.2; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const ph = Math.sin(e.t * 15 + i * 2.1) * 3 * (Math.abs(e.vx) > 8 ? 1 : 0.3); c.beginPath(); c.moveTo(-9 + i * 7, 5); c.lineTo(-11 + i * 7 + ph, 11); c.stroke(); }
      // body shell with segment shading
      E(0, 1, 15, 9.5, ZP.b); E(-2, -2, 12, 6.5, ZP.a);
      c.strokeStyle = U.hexA(ZP.dk, 0.55); c.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-9 + i * 6, -6); c.quadraticCurveTo(-7 + i * 6, 0, -9 + i * 6, 7); c.stroke(); }
      if (zone === 'vault') {
        // crystal cluster on the shell
        const cols = ['#a6fff0', '#7cf5e3', '#d6c4ff'];
        [[-8, -6, 9, 6], [-2, -9, 12, 7], [4, -8, 10, 6], [9, -5, 7, 5]].forEach((s, i) => { c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(s[0] - s[3] * 0.5, s[1] + 4); c.lineTo(s[0] - s[3] * 0.15, s[1] - s[2]); c.lineTo(s[0] + s[3] * 0.45, s[1] - s[2] * 0.3); c.lineTo(s[0] + s[3] * 0.5, s[1] + 4); c.fill(); });
      } else if (zone === 'grove') {
        // thorn spikes + moss
        c.fillStyle = '#57c84a';
        [[-10, -5], [-4, -9], [3, -9], [9, -6]].forEach((s) => { c.beginPath(); c.moveTo(s[0] - 3, s[1] + 4); c.lineTo(s[0] + 1, s[1] - 6); c.lineTo(s[0] + 4, s[1] + 4); c.closePath(); c.fill(); });
        c.fillStyle = '#a6ff7a'; c.beginPath(); c.arc(-6, -4, 2.4, 0, TAU); c.fill();
      } else if (zone === 'tarn') {
        // dorsal fin + angler lure
        c.fillStyle = ZP.acc; c.beginPath(); c.moveTo(-8, -6); c.quadraticCurveTo(-2, -15, 6, -8); c.quadraticCurveTo(0, -6, -8, -6); c.fill();
        c.strokeStyle = ZP.dk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(11, -4); c.quadraticCurveTo(16, -12, 19, -12); c.stroke();
        Art.glow(c, 19, -12, 9, '#7fe3ff', 0.85); c.fillStyle = '#dff6ff'; c.beginPath(); c.arc(19, -12, 2.2, 0, TAU); c.fill();
        // tail fin at the back
        c.fillStyle = ZP.a; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-21, -6); c.lineTo(-20, 6); c.closePath(); c.fill();
      } else if (zone === 'forge') {
        // glowing lava cracks + ember ears
        c.strokeStyle = '#ff9a3c'; c.lineWidth = 1.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-8, 2); c.lineTo(-3, -3); c.lineTo(2, 1); c.moveTo(4, -4); c.lineTo(7, 0); c.stroke();
        c.fillStyle = '#ff8a30'; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-7, -14); c.lineTo(-1, -10); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(6, -8); c.lineTo(4, -14); c.lineTo(9, -10); c.closePath(); c.fill();
      } else {
        // belfry: violet crystal spines + second eye glimmer
        c.fillStyle = '#8d6ae0';
        [[-8, -6], [-1, -9], [6, -7]].forEach((s) => { c.beginPath(); c.moveTo(s[0] - 3, s[1] + 4); c.lineTo(s[0] + 1, s[1] - 7); c.lineTo(s[0] + 4, s[1] + 4); c.closePath(); c.fill(); });
      }
      // head
      E(12, 2, 5.5, 5, ZP.dk); eye2(14.5, 1, 1.7);
      if (zone === 'belfry') eye2(11, -1, 1.1);
      c.strokeStyle = ZP.dk; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(16, 4); c.lineTo(20, 7); c.moveTo(16, 0); c.lineTo(21, -1); c.stroke();
      if (zone === 'forge') { c.fillStyle = '#fff3c4'; c.beginPath(); c.moveTo(17, 2); c.lineTo(20, 4); c.lineTo(17, 6); c.closePath(); c.fill(); }
    } else if (e.kind === 'drimmer') {
      // Floater/shooter — Sanctum Slime / Forest Wisps / Water Wraith / Flame Imp / Phantom
      const bob = Math.sin(e.t * 2.6 + e.seed) * 4;
      Art.glow(c, 0, bob, 24, ZP.glow, 0.3);
      const g = c.createRadialGradient(-3, bob - 5, 1, 0, bob, 15);
      g.addColorStop(0, ZP.acc); g.addColorStop(0.55, ZP.a); g.addColorStop(1, ZP.b);
      if (zone === 'vault') {
        // slime dome with inner bubbles
        c.fillStyle = g; c.beginPath(); c.moveTo(-13, bob + 8); c.quadraticCurveTo(-14, bob - 12, 0, bob - 14); c.quadraticCurveTo(14, bob - 12, 13, bob + 8); c.quadraticCurveTo(0, bob + 12, -13, bob + 8); c.fill();
        c.fillStyle = 'rgba(255,255,255,.5)';
        [[-6, -4], [3, -8], [7, 0], [-2, 3]].forEach((b2) => { c.beginPath(); c.arc(b2[0], bob + b2[1], 1.8, 0, TAU); c.fill(); });
        c.fillStyle = '#0a2a33'; c.beginPath(); c.ellipse(-4.5, bob - 1, 2.2, 2.8, 0.1, 0, TAU); c.fill(); c.beginPath(); c.ellipse(4.5, bob - 1, 2.2, 2.8, -0.1, 0, TAU); c.fill();
      } else if (zone === 'grove') {
        // forest wisp flame with leaf wings
        c.fillStyle = g; c.beginPath(); c.moveTo(0, bob - 16); c.quadraticCurveTo(12, bob - 4, 9, bob + 8); c.quadraticCurveTo(5, bob + 15, 0, bob + 10); c.quadraticCurveTo(-5, bob + 15, -9, bob + 8); c.quadraticCurveTo(-12, bob - 4, 0, bob - 16); c.fill();
        c.fillStyle = '#57c84a';
        for (const s of [-1, 1]) { c.save(); c.translate(s * 8, bob - 2); c.rotate(s * (0.5 + Math.sin(e.t * 9) * 0.25)); c.beginPath(); c.ellipse(s * 7, 0, 8, 3.4, s * 0.4, 0, TAU); c.fill(); c.restore(); }
        eye2(-3.6, bob - 2, 1.9); eye2(3.6, bob - 2, 1.9);
      } else if (zone === 'tarn') {
        // jellyfish wraith with trailing tentacles
        c.strokeStyle = U.hexA(ZP.acc, 0.8); c.lineWidth = 2; c.lineCap = 'round';
        for (let i = 0; i < 5; i++) { const bx = -9 + i * 4.6; c.beginPath(); c.moveTo(bx, bob + 6); c.quadraticCurveTo(bx + Math.sin(e.t * 4 + i + e.seed) * 5, bob + 15, bx + Math.sin(e.t * 3 + i * 2) * 4, bob + 24); c.stroke(); }
        c.fillStyle = g; c.beginPath(); c.moveTo(-13, bob + 4); c.quadraticCurveTo(-14, bob - 13, 0, bob - 15); c.quadraticCurveTo(14, bob - 13, 13, bob + 4); c.quadraticCurveTo(6, bob + 9, 0, bob + 6); c.quadraticCurveTo(-6, bob + 9, -13, bob + 4); c.fill();
        eye2(-4.5, bob - 2, 2.1); eye2(4.5, bob - 2, 2.1);
      } else if (zone === 'forge') {
        // flame imp: horned head in a fire tuft
        c.fillStyle = g; c.beginPath(); c.moveTo(0, bob - 15); c.quadraticCurveTo(11, bob - 6, 9, bob + 7); c.quadraticCurveTo(5, bob + 14, 0, bob + 9); c.quadraticCurveTo(-5, bob + 14, -9, bob + 7); c.quadraticCurveTo(-11, bob - 6, 0, bob - 15); c.fill();
        c.fillStyle = '#ffd27a';
        c.beginPath(); c.moveTo(-8, bob - 8); c.lineTo(-13, bob - 15); c.lineTo(-5, bob - 12); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(8, bob - 8); c.lineTo(13, bob - 15); c.lineTo(5, bob - 12); c.closePath(); c.fill();
        eye2(-3.8, bob - 1, 2); eye2(3.8, bob - 1, 2);
        c.fillStyle = '#fff3c4'; c.beginPath(); c.moveTo(-2, bob + 4); c.lineTo(2, bob + 4); c.lineTo(0, bob + 7); c.closePath(); c.fill();
      } else {
        // phantom: hooded ghost with wavy tail
        c.strokeStyle = U.hexA(ZP.acc, 0.75); c.lineWidth = 2;
        for (let i = 0; i < 3; i++) { const bx = -6 + i * 6; c.beginPath(); c.moveTo(bx, bob + 8); c.quadraticCurveTo(bx + Math.sin(e.t * 3.4 + i * 2) * 4, bob + 16, bx, bob + 24); c.stroke(); }
        c.fillStyle = g; c.beginPath(); c.moveTo(-12, bob + 9); c.quadraticCurveTo(-13, bob - 13, 0, bob - 15); c.quadraticCurveTo(13, bob - 13, 12, bob + 9);
        c.quadraticCurveTo(7, bob + 5, 3, bob + 10); c.quadraticCurveTo(0, bob + 5, -3, bob + 10); c.quadraticCurveTo(-7, bob + 5, -12, bob + 9); c.fill();
        c.fillStyle = '#12081f'; c.beginPath(); c.ellipse(0, bob - 4, 7, 6.4, 0, 0, TAU); c.fill();
        eye2(-3, bob - 4, 1.7); eye2(3, bob - 4, 1.7);
      }
    } else if (e.kind === 'flyer') {
      // Diver — Shadow Bat / Pixie / Deep Horror / Steam Machine / Soul Reaper
      const dive = e.state === 'dive', flap = Math.sin(e.t * 17 + e.seed) * 0.75;
      c.scale(e.dir, 1);
      Art.glow(c, 0, 0, 16, ZP.glow, 0.25);
      if (zone === 'tarn') {
        // octopus horror: dome head + trailing tentacles (no wings)
        const g = c.createRadialGradient(-3, -6, 1, 0, 0, 14); g.addColorStop(0, ZP.acc); g.addColorStop(0.6, ZP.a); g.addColorStop(1, ZP.b);
        c.strokeStyle = ZP.a; c.lineWidth = 3.4; c.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const bx = -8 + i * 5.4; c.beginPath(); c.moveTo(bx, 3); c.quadraticCurveTo(bx + Math.sin(e.t * 6 + i * 2) * 4, 9, bx + Math.sin(e.t * 4 + i) * 5, 14); c.stroke(); }
        c.fillStyle = g; c.beginPath(); c.moveTo(-11, 3); c.quadraticCurveTo(-12, -11, 0, -13); c.quadraticCurveTo(12, -11, 11, 3); c.quadraticCurveTo(0, 7, -11, 3); c.fill();
        eye2(-3.6, -2, 2); eye2(3.6, -2, 2);
        c.fillStyle = '#dff6ff'; c.beginPath(); c.arc(6, 0, 1.6, 0, TAU); c.fill();
      } else if (zone === 'forge') {
        // steam drone: riveted orb body, rotor blur, vents
        c.save(); c.translate(0, -7); c.rotate(0);
        c.strokeStyle = 'rgba(220,228,240,.7)'; c.lineWidth = 2;
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 16, -2); c.stroke(); }
        c.restore();
        const g = c.createRadialGradient(-3, -4, 1, 0, 0, 12); g.addColorStop(0, '#c9a189'); g.addColorStop(0.6, '#7a4a38'); g.addColorStop(1, '#3c241c');
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, TAU); c.fill();
        c.strokeStyle = '#ffd27a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, -3); c.lineTo(8, -3); c.stroke();
        Art.glow(c, 5, -1, 9, '#ff9a3c', 0.8); c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(5, -1, 2, 0, TAU); c.fill();
        c.fillStyle = 'rgba(230,238,248,.5)';
        for (let i = 0; i < 3; i++) { const sy = -((e.t * 22 + i * 9) % 16); c.beginPath(); c.arc(-8 - i * 2, -6 + sy, 2.4 - i * 0.4, 0, TAU); c.fill(); }
        c.fillStyle = '#e9e2d0'; c.beginPath(); c.moveTo(9, -2); c.lineTo(20, 1); c.lineTo(9, 3); c.closePath(); c.fill();
      } else if (zone === 'belfry') {
        // soul reaper: tattered wings, hooded head, scythe
        c.fillStyle = 'rgba(60,36,96,.9)';
        for (const s of [-1, 1]) { c.save(); c.translate(-2, -3); c.scale(1, s); c.rotate(-0.25 + flap * s * 0.55); c.beginPath(); c.moveTo(0, 0); c.lineTo(-17, -13); c.lineTo(-9, -4); c.lineTo(-18, -6); c.lineTo(-10, 0); c.lineTo(-15, 4); c.lineTo(-4, 3); c.closePath(); c.fill(); c.restore(); }
        c.fillStyle = '#1c1233'; c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(-12, -10, 0, -13); c.quadraticCurveTo(12, -10, 10, 6); c.quadraticCurveTo(4, 3, 0, 7); c.quadraticCurveTo(-4, 3, -10, 6); c.fill();
        c.fillStyle = '#07040f'; c.beginPath(); c.ellipse(3, -5, 5.4, 4.6, 0, 0, TAU); c.fill();
        eye2(4.6, -5, 1.6);
        c.strokeStyle = '#c9d6e8'; c.lineWidth = 2; c.beginPath(); c.moveTo(9, -8); c.quadraticCurveTo(17, -16, 21, -8); c.stroke();
        c.strokeStyle = '#6b4a2e'; c.lineWidth = 2; c.beginPath(); c.moveTo(9, -8); c.lineTo(13, 4); c.stroke();
      } else if (zone === 'grove') {
        // pixie: tiny translucent wings, leaf skirt, sparkle trail
        c.fillStyle = 'rgba(190,255,220,.7)';
        for (const s of [-1, 1]) { c.save(); c.translate(-2, -3); c.scale(1, s); c.rotate(-0.3 + flap * s * 0.8); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -10, -15, -2); c.quadraticCurveTo(-8, 2, 0, 2); c.closePath(); c.fill(); c.restore(); }
        E(0, 0, 7.5, 5.4, '#57c84a'); E(-1, -3, 5, 3, '#a6ff7a');
        E(3.4, -4.4, 3.6, 3.6, '#e8c9a8');
        eye2(4.4, -4.6, 1.1);
        c.fillStyle = '#ff9fd0'; c.beginPath(); c.moveTo(3, -8); c.lineTo(5.4, -12); c.lineTo(7, -8); c.closePath(); c.fill();
        c.fillStyle = '#d8ffb0'; c.beginPath(); c.arc(-10, 4 + Math.sin(e.t * 8) * 2, 1.5, 0, TAU); c.fill();
      } else {
        // vault shadow bat: scalloped violet-dark wings
        c.fillStyle = 'rgba(48,36,84,.92)';
        for (const s of [-1, 1]) { c.save(); c.translate(-2, -3); c.scale(1, s); c.rotate(-0.25 + (dive ? -0.9 : flap * s * 0.6)); c.beginPath(); c.moveTo(0, 0); c.lineTo(-16, -12); c.lineTo(-9, -3); c.lineTo(-17, -5); c.lineTo(-11, 1); c.lineTo(-15, 4); c.lineTo(-4, 2); c.closePath(); c.fill(); c.restore(); }
        E(0, 0, 11, 6, '#241a3e', dive ? 0.25 : 0); E(-2, -2, 8, 3.2, '#3d2c63');
        // pointed ears
        c.fillStyle = '#241a3e'; c.beginPath(); c.moveTo(5, -6); c.lineTo(8, -11); c.lineTo(9, -5); c.closePath(); c.fill();
        eye2(6, -1.5, 1.8);
        c.fillStyle = '#e9e2d0'; c.beginPath(); c.moveTo(9, -2); c.lineTo(21, 0.5); c.lineTo(9, 2.5); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(13, 1.6); c.lineTo(15.5, 1.6); c.lineTo(14.2, 3.6); c.closePath(); c.fill();
      }
    } else if (e.kind === 'warden') {
      // Knight guardian — Hollow Knight / Spirit Warden / Sea Guardian / Blaze Knight / Void Knight
      shadow(c, 0, e.h / 2 + 1, 19, 4.5, 0.34);
      c.scale(e.dir, 1);
      const gd = e.state !== 'windup' && e.state !== 'thrust', bob = Math.sin(e.t * 5) * 1.2;
      const armA = zone === 'forge' ? '#8c4a34' : zone === 'tarn' ? '#2a6aa8' : zone === 'grove' ? '#3a6b4a' : zone === 'belfry' ? '#33244d' : '#5c4334';
      c.fillStyle = '#14161f'; rr(c, -10, 10, 8, 14, 2); c.fill(); rr(c, 3, 10, 8, 14, 2); c.fill();
      const g = c.createLinearGradient(0, -22, 0, 16); g.addColorStop(0, armA); g.addColorStop(1, ZP.b);
      c.fillStyle = g; c.beginPath(); c.moveTo(-12, -18 + bob); c.quadraticCurveTo(-19, 2 + bob, -17, 13); c.lineTo(17, 13); c.quadraticCurveTo(19, 2 + bob, 12, -18 + bob); c.closePath(); c.fill();
      c.strokeStyle = ZP.acc; c.lineWidth = 2; c.beginPath(); c.moveTo(-17, 9); c.lineTo(17, 9); c.stroke();
      // helm variants
      if (zone === 'vault') {
        // hollow skull helm
        c.fillStyle = '#e8e2d2'; c.beginPath(); c.arc(0, -21 + bob, 9.5, Math.PI, 0); c.lineTo(9.5, -14 + bob); c.lineTo(-9.5, -14 + bob); c.closePath(); c.fill();
        c.fillStyle = '#0d0a08'; c.beginPath(); c.ellipse(-3.4, -19 + bob, 2.2, 2.8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3.4, -19 + bob, 2.2, 2.8, 0, 0, TAU); c.fill();
        Art.glow(c, -3.4, -19 + bob, 6, '#ffd978', 0.7); Art.glow(c, 3.4, -19 + bob, 6, '#ffd978', 0.7);
      } else if (zone === 'grove') {
        // antler helm
        c.fillStyle = '#6e5a44'; c.beginPath(); c.arc(0, -20 + bob, 10, Math.PI, 0); c.lineTo(10, -15 + bob); c.lineTo(-10, -15 + bob); c.closePath(); c.fill();
        c.strokeStyle = '#d8c9a8'; c.lineWidth = 2.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-7, -27 + bob); c.quadraticCurveTo(-14, -34 + bob, -17, -31 + bob); c.moveTo(-5, -29 + bob); c.lineTo(-8, -36 + bob); c.moveTo(7, -27 + bob); c.quadraticCurveTo(14, -34 + bob, 17, -31 + bob); c.moveTo(5, -29 + bob); c.lineTo(8, -36 + bob); c.stroke();
        eye2(3, -20 + bob, 1.7);
      } else if (zone === 'tarn') {
        c.fillStyle = '#7fa8c9'; c.beginPath(); c.arc(0, -21 + bob, 10, Math.PI, 0); c.lineTo(10, -15 + bob); c.lineTo(-10, -15 + bob); c.closePath(); c.fill();
        c.fillStyle = '#7fe3ff'; c.beginPath(); c.moveTo(-3, -30 + bob); c.lineTo(0, -38 + bob); c.lineTo(3, -30 + bob); c.closePath(); c.fill();
        eye2(3, -20 + bob, 1.7);
      } else if (zone === 'forge') {
        c.fillStyle = '#a85a34'; c.beginPath(); c.arc(0, -21 + bob, 10, Math.PI, 0); c.lineTo(10, -15 + bob); c.lineTo(-10, -15 + bob); c.closePath(); c.fill();
        c.fillStyle = '#ff9a3c'; c.beginPath(); c.moveTo(-2, -29 + bob); c.quadraticCurveTo(2, -40 + bob, 6, -31 + bob); c.quadraticCurveTo(2, -28 + bob, -2, -29 + bob); c.fill();
        eye2(3, -20 + bob, 1.7);
      } else {
        // void knight: horned black helm, violet eye slit
        c.fillStyle = '#1c1233'; c.beginPath(); c.arc(0, -20 + bob, 10.5, Math.PI, 0); c.lineTo(10.5, -14 + bob); c.lineTo(-10.5, -14 + bob); c.closePath(); c.fill();
        c.fillStyle = '#12081f'; c.beginPath(); c.moveTo(-8, -26 + bob); c.lineTo(-16, -12 + bob); c.lineTo(-6, -18 + bob); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(8, -26 + bob); c.lineTo(16, -12 + bob); c.lineTo(6, -18 + bob); c.closePath(); c.fill();
        Art.glow(c, 2, -20 + bob, 12, '#b58cff', 0.85); c.fillStyle = '#e6d6ff'; c.fillRect(-3, -21.4 + bob, 10, 2.4);
        c.strokeStyle = '#8d6ae0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-8, 0); c.lineTo(4, -6); c.stroke();
      }
      c.fillStyle = '#0d0a08'; c.fillRect(-11, -16 + bob, 22, 2.6);
      // back weapon: spear (vault) / trident (tarn) / axe-torch (forge) / antler staff (grove) / void blade (belfry)
      c.strokeStyle = '#c9b28a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6, -28 + bob); c.lineTo(-12, 24); c.stroke();
      c.strokeStyle = e.state === 'windup' ? '#ffffff' : '#e9edf5'; c.lineWidth = 2;
      const tipY = -40 + bob;
      if (zone === 'tarn') { c.beginPath(); c.moveTo(-8.5, -30 + bob); c.lineTo(-16, tipY); c.moveTo(-6, -30 + bob); c.lineTo(-6, tipY - 3); c.moveTo(-3.5, -30 + bob); c.lineTo(4, tipY); c.stroke(); }
      else if (zone === 'forge') { c.fillStyle = '#ff9a3c'; c.beginPath(); c.moveTo(-20, tipY + 8); c.quadraticCurveTo(-14, tipY - 4, -9, tipY + 8); c.closePath(); c.fill(); }
      else if (zone === 'belfry') { c.strokeStyle = '#c09cff'; c.beginPath(); c.moveTo(-8, -30 + bob); c.lineTo(-16, tipY); c.stroke(); Art.glow(c, -14, tipY + 4, 12, '#b58cff', 0.7); }
      else { c.beginPath(); c.moveTo(-8, -30 + bob); c.lineTo(-14, tipY); c.moveTo(-5, -30 + bob); c.lineTo(-8, tipY - 2); c.moveTo(-10, -30 + bob); c.lineTo(-20, tipY + 2); c.stroke(); }
      // shield (front)
      const sx = gd ? 15 : 10, sy = gd ? -2 : 8, ang = gd ? 0 : 0.5;
      c.save(); c.translate(sx, sy + bob); c.rotate(ang);
      const sg = c.createLinearGradient(-4, -20, 6, 20); sg.addColorStop(0, ZP.a); sg.addColorStop(1, ZP.b);
      c.fillStyle = sg; c.beginPath(); c.moveTo(-3, -21); c.quadraticCurveTo(10, -16, 8, 0); c.quadraticCurveTo(10, 16, -3, 21); c.closePath(); c.fill();
      c.strokeStyle = ZP.acc; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = ZP.acc; c.beginPath(); c.arc(2.5, 0, 3.5, Math.PI, 0); c.lineTo(5.5, 4); c.lineTo(-0.5, 4); c.closePath(); c.fill(); c.beginPath(); c.arc(2.5, 5, 1.2, 0, TAU); c.fill();
      c.restore();
      if (e.state === 'windup') Art.glow(c, -14, -38, 16, ZP.glow, 0.6);
      if (e.state === 'stagger') { c.save(); c.rotate(-0.14); c.restore(); }
    } else if (e.kind === 'turret') {
      // Stationary guardian — Ruin Golem / Mushroom Golem / Coral Horror / Iron Sentinel / Black Warden
      shadow(c, 0, e.h / 2 + 1, 20, 4.5, 0.34);
      const ch = e.state === 'charge' ? 1 : 0.55 + 0.15 * Math.sin(e.t * 6);
      if (zone === 'grove') {
        // mushroom golem: stalk body, spotted cap
        c.fillStyle = '#c9b8a0'; rr(c, -12, -8, 24, 20, 8); c.fill();
        c.fillStyle = '#8d4a7a'; c.beginPath(); c.ellipse(0, -10, 19, 10, 0, Math.PI, 0); c.lineTo(19, -6); c.lineTo(-19, -6); c.closePath(); c.fill();
        c.fillStyle = '#f3d9ec'; [[-10, -14], [-2, -18], [8, -13]].forEach((s) => { c.beginPath(); c.arc(s[0], s[1], 2.6, 0, TAU); c.fill(); });
        eye2(-4, -2, 1.9); eye2(4, -2, 1.9);
      } else if (zone === 'tarn') {
        // coral horror: branching coral with eyes among the polyps
        c.strokeStyle = ZP.a; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -8); c.moveTo(0, -2); c.quadraticCurveTo(-12, -8, -14, -16); c.moveTo(0, -4); c.quadraticCurveTo(12, -9, 14, -18); c.stroke();
        c.strokeStyle = '#ff9fd0'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-8, 6); c.quadraticCurveTo(-14, 0, -11, -8); c.moveTo(8, 6); c.quadraticCurveTo(14, 0, 12, -9); c.stroke();
        c.fillStyle = ZP.acc; [[-14, -17], [14, -19], [0, -10], [-11, -9], [12, -10]].forEach((s) => { c.beginPath(); c.arc(s[0], s[1], 3, 0, TAU); c.fill(); });
        eye2(0, 1, 2.2);
      } else if (zone === 'forge') {
        // iron sentinel furnace
        c.fillStyle = '#4a3230'; rr(c, -17, 4, 34, 11, 4); c.fill();
        c.fillStyle = '#6e4638'; rr(c, -14, -12, 28, 22, 8); c.fill();
        c.fillStyle = '#1a0e0c'; rr(c, -9, -8, 18, 13, 4); c.fill();
        const fg = c.createRadialGradient(0, -2, 1, 0, -2, 11); fg.addColorStop(0, '#fff0b0'); fg.addColorStop(0.5, '#ff8a30'); fg.addColorStop(1, 'rgba(120,30,10,0)');
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = ch; c.fillStyle = fg; c.fillRect(-12, -12, 24, 20); c.restore();
        c.fillStyle = '#1a0e0c'; c.fillRect(-6, -6, 12, 2.4); c.fillRect(-6, 0, 12, 2.4);
        c.fillStyle = '#8a5a44'; c.fillRect(9, -20, 5, 9);
        eye2(-4.5, -9.5, 1.5); eye2(4.5, -9.5, 1.5);
      } else if (zone === 'belfry') {
        // black warden: crystal statue
        c.fillStyle = '#1c1233'; c.beginPath(); c.moveTo(-15, 14); c.lineTo(-11, -10); c.lineTo(-4, -18); c.lineTo(5, -17); c.lineTo(12, -9); c.lineTo(15, 14); c.closePath(); c.fill();
        c.strokeStyle = '#8d6ae0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-8, 6); c.lineTo(-2, -10); c.lineTo(6, 2); c.stroke();
        Art.glow(c, 0, -4, 22 * ch, '#b58cff', 0.25 + ch * 0.4);
        c.fillStyle = '#c09cff'; c.beginPath(); c.moveTo(0, -12); c.lineTo(5, -3); c.lineTo(0, 4); c.lineTo(-5, -3); c.closePath(); c.fill();
        eye2(-4, -13, 1.5); eye2(4, -13, 1.5);
      } else {
        // vault ruin golem: cracked stone with a rune core
        c.fillStyle = '#3a4258'; rr(c, -17, 4, 34, 11, 4); c.fill();
        c.fillStyle = '#565f78'; rr(c, -14, -10, 28, 20, 9); c.fill();
        c.fillStyle = '#2c3348'; rr(c, -11, -8, 22, 14, 6); c.fill();
        c.strokeStyle = '#141a2a'; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(-8, -9); c.lineTo(-4, -2); c.lineTo(-7, 6); c.moveTo(9, -8); c.lineTo(5, 0); c.lineTo(9, 8); c.stroke();
        const g = c.createRadialGradient(0, 0, 1, 0, 0, 14); g.addColorStop(0, '#eafffb'); g.addColorStop(0.45, '#7cf5e3'); g.addColorStop(1, 'rgba(20,90,90,0)');
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = ch; c.fillStyle = g; c.fillRect(-16, -14, 32, 28); c.restore();
        c.fillStyle = '#101826'; c.fillRect(-8, -3, 16, 3); c.fillRect(-8, 3, 16, 3);
        eye2(-4.5, -6, 1.5); eye2(4.5, -6, 1.5);
      }
      Art.glow(c, 0, -2, 24, ZP.glow, 0.2 + (e.state === 'charge' ? 0.35 : 0));
    } else if (e.kind === 'wisp') {
      // Teleport dasher — Ritual Cultist / Dryad Sprite / Tide Serpent / Gear Construct / Dark Mage
      const bob = Math.sin(e.t * 3 + e.seed) * 3, al = e.state === 'fade' ? Math.max(0.15, 1 - e.stateT * 2.5) : (e.state === 'appear' ? Math.min(1, e.stateT * 4) : 1);
      c.globalAlpha = al; Art.glow(c, 0, bob, 30, ZP.glow, 0.45 + 0.15 * Math.sin(e.t * 6));
      const g = c.createRadialGradient(-3, bob - 5, 1, 0, bob, 16); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, ZP.acc); g.addColorStop(1, ZP.b);
      if (zone === 'vault') {
        // hooded cultist robe with a violet orb
        c.fillStyle = g; c.beginPath(); c.moveTo(0, bob - 15); c.quadraticCurveTo(12, bob - 6, 10, bob + 12); c.quadraticCurveTo(0, bob + 16, -10, bob + 12); c.quadraticCurveTo(-12, bob - 6, 0, bob - 15); c.fill();
        c.fillStyle = '#12081f'; c.beginPath(); c.ellipse(0, bob - 6, 5.6, 5, 0, 0, TAU); c.fill();
        eye2(-2, bob - 6, 1.3); eye2(2.4, bob - 6, 1.3);
        Art.glow(c, 11, bob + 2, 11, '#c09cff', 0.8); c.fillStyle = '#e6d6ff'; c.beginPath(); c.arc(11, bob + 2, 2.6, 0, TAU); c.fill();
      } else if (zone === 'grove') {
        // dryad sprite: deer head, antlers, leaf skirt
        c.strokeStyle = ZP.a; c.lineWidth = 3; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const bx = -6 + i * 6; c.beginPath(); c.moveTo(bx, bob + 8); c.quadraticCurveTo(bx + Math.sin(e.t * 3 + i) * 3, bob + 14, bx, bob + 18); c.stroke(); }
        E(0, bob + 2, 9, 8, ZP.b); E(0, bob - 4, 7, 6.4, '#c9a87a');
        c.strokeStyle = '#d8c9a8'; c.lineWidth = 1.9;
        c.beginPath(); c.moveTo(-4, bob - 9); c.quadraticCurveTo(-10, bob - 16, -12, bob - 13); c.moveTo(-3, bob - 10); c.lineTo(-6, bob - 17); c.moveTo(4, bob - 9); c.quadraticCurveTo(10, bob - 16, 12, bob - 13); c.moveTo(3, bob - 10); c.lineTo(6, bob - 17); c.stroke();
        eye2(-2.6, bob - 4, 1.5); eye2(2.8, bob - 4, 1.5);
        c.fillStyle = '#57c84a'; c.beginPath(); c.moveTo(-8, bob + 6); c.lineTo(0, bob + 15); c.lineTo(8, bob + 6); c.closePath(); c.fill();
      } else if (zone === 'tarn') {
        // tide serpent: S-curve body, finned head
        c.strokeStyle = ZP.a; c.lineWidth = 6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-13, bob + 12); c.quadraticCurveTo(-4, bob + 2, -2, bob + 6); c.quadraticCurveTo(1, bob + 12, 6, bob + 2); c.stroke();
        c.strokeStyle = ZP.acc; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(-13, bob + 12); c.quadraticCurveTo(-4, bob + 2, -2, bob + 6); c.stroke();
        E(7, bob - 3, 6.4, 5, ZP.b); E(9, bob - 4, 4, 3.2, ZP.a);
        c.fillStyle = ZP.acc; c.beginPath(); c.moveTo(3, bob - 8); c.lineTo(8, bob - 15); c.lineTo(11, bob - 6); c.closePath(); c.fill();
        eye2(9, bob - 4, 1.7);
        c.fillStyle = '#dff6ff'; c.beginPath(); c.moveTo(12, bob - 1); c.lineTo(16, bob + 1); c.lineTo(12, bob + 3); c.closePath(); c.fill();
      } else if (zone === 'forge') {
        // gear construct: rotating toothed wheel with a furnace core
        const rot = e.t * 2.2;
        c.save(); c.translate(0, bob); c.rotate(rot);
        c.fillStyle = ZP.b;
        for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillRect(9, -3, 6, 6); c.restore(); }
        c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
        c.restore();
        const fg = c.createRadialGradient(0, bob, 1, 0, bob, 10); fg.addColorStop(0, '#fff0b0'); fg.addColorStop(0.55, '#ff8a30'); fg.addColorStop(1, 'rgba(120,30,10,0)');
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = fg; c.beginPath(); c.arc(0, bob, 9, 0, TAU); c.fill(); c.restore();
        eye2(-3, bob - 9, 1.5); eye2(3, bob - 9, 1.5);
      } else {
        // dark mage: pointed hood, violet orb staff
        c.fillStyle = g; c.beginPath(); c.moveTo(0, bob - 16); c.quadraticCurveTo(11, bob - 4, 9, bob + 12); c.quadraticCurveTo(0, bob + 16, -9, bob + 12); c.quadraticCurveTo(-11, bob - 4, 0, bob - 16); c.fill();
        c.fillStyle = '#0d0618'; c.beginPath(); c.moveTo(-6, bob - 4); c.quadraticCurveTo(-2, bob - 12, 3, bob - 13); c.lineTo(7, bob - 2); c.quadraticCurveTo(0, bob + 2, -6, bob - 4); c.fill();
        eye2(1.5, bob - 5, 1.6);
        c.strokeStyle = '#6b4a2e'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(10, bob + 12); c.lineTo(13, bob - 10); c.stroke();
        Art.glow(c, 13, bob - 12, 10, '#c09cff', 0.85); c.fillStyle = '#e6d6ff'; c.beginPath(); c.arc(13, bob - 12, 2.4, 0, TAU); c.fill();
      }
    }
    if (f) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(0.75, e.hitFlash * 5); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, (e.w || 26) * 0.62, (e.h || 26) * 0.56, 0, 0, TAU); c.fill(); }
    c.restore();
  };

  // ================= THE WISE ELDER (one sage, five regional forms) =================
  const ELDER_PAL = {
    vault:  { robe: '#2b4476', robeDk: '#16264a', trim: '#e8c15a', crys: '#57c8ff', aura: '#57c8ff', trim2: '#57c8ff' },
    grove:  { robe: '#1e6b34', robeDk: '#0f3d1f', trim: '#f0cf7a', crys: '#7dff9a', aura: '#7dff9a', trim2: '#7dff9a' },
    tarn:   { robe: '#14507e', robeDk: '#0a2e4a', trim: '#cfe3f2', crys: '#6fd8ff', aura: '#6fd8ff', trim2: '#9fe8ff', wings: true },
    forge:  { robe: '#7a1626', robeDk: '#3d0a12', trim: '#f0cf7a', crys: '#ff9a3c', aura: '#ff9a3c', trim2: '#ffb347' },
    belfry: { robe: '#2c2145', robeDk: '#130c26', trim: '#b58cff', crys: '#c09cff', aura: '#c09cff', trim2: '#c09cff' },
  };
  function drawElder(c, o, t) {
    const P = ELDER_PAL[o.zone] || ELDER_PAL.vault;
    const anim = o.anim || 'idle';
    const at = Math.max(0, t - (o.animStart || 0));
    const seed = o.seed || 0;
    const breathe = Math.sin(t * 1.9 + seed) * 0.9;
    const walkBob = anim === 'walk' ? Math.abs(Math.sin(at * 9)) * 2.4 : 0;
    const talkBob = anim === 'talk' ? Math.sin(at * 9) * 1.1 : 0;
    const bow = anim === 'sad' ? 0.3 : anim === 'think' ? 0.14 : 0;
    const lean = anim === 'surprise' ? -0.1 * Math.min(1, at * 3) : anim === 'sad' ? 0.08 : 0;
    let alpha = 1, pScale = 1;
    if (anim === 'portal') {
      const aIn = Math.min(1, at / 0.45), aOut = Math.min(1, Math.max(0, (1.5 - at) / 0.4));
      alpha = Math.min(aIn, aOut); pScale = 0.82 + 0.18 * Math.min(1, at / 0.9);
    }
    c.save(); c.globalAlpha = alpha; c.scale(pScale, pScale); c.rotate(lean);
    // magical aura
    Art.glow(c, -3, -34, 54 + Math.sin(t * 2.2 + seed) * 4, P.aura, anim === 'cast' ? 0.42 : 0.2);
    // portal swirl
    if (anim === 'portal') {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = U.hexA(P.crys, 0.5 - i * 0.12); c.lineWidth = 2.2;
        c.beginPath(); c.arc(0, -32, 20 + i * 9 + Math.sin(at * 6) * 2, at * 4 + i * 2.1, at * 4 + i * 2.1 + 2.4); c.stroke();
      }
      Art.glow(c, 0, -32, 60, P.crys, 0.35 * Math.min(1, at * 2));
      c.restore();
    }
    // translucent wings (Drowned Kingdom form)
    if (P.wings) {
      const flap = Math.sin(t * 5.2 + seed) * 0.16;
      for (const s of [-1, 1]) {
        c.save(); c.translate(-4, -36); c.scale(s, 1); c.rotate(-0.5 + flap * s);
        const wg = c.createLinearGradient(0, 0, -46, -12);
        wg.addColorStop(0, 'rgba(190,230,255,.75)'); wg.addColorStop(1, 'rgba(110,180,230,.12)');
        c.fillStyle = wg; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, -22, -46, -16 - Math.sin(t * 5.2) * 3);
        c.quadraticCurveTo(-32, -2, -40, 4); c.quadraticCurveTo(-20, 8, 0, 6); c.closePath(); c.fill(); c.restore();
      }
    }
    c.translate(0, breathe * 0.4 + walkBob + talkBob + bow * 5);
    // robe (long, jagged hem)
    const sway = Math.sin(t * 1.7 + seed) * 1.2 + (anim === 'walk' ? Math.sin(at * 9) * 2.4 : 0);
    const rg = c.createLinearGradient(0, -46, 0, 0); rg.addColorStop(0, P.robe); rg.addColorStop(1, P.robeDk);
    c.beginPath();
    c.moveTo(-11, -44);
    c.quadraticCurveTo(-17, -22, -15 + sway * 0.4, -4);
    c.lineTo(-9 + sway * 0.3, -1.5); c.lineTo(-4, -4.5); c.lineTo(1, -1.2); c.lineTo(6, -4.5); c.lineTo(11, -1.5); c.lineTo(15 + sway * 0.4, -4);
    c.quadraticCurveTo(17, -24, 11, -44);
    c.quadraticCurveTo(0, -49, -11, -44);
    c.closePath(); c.fillStyle = rg; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    // robe shading + gold trim down the front and hem
    c.fillStyle = U.hexA('#000000', 0.22); c.beginPath(); c.moveTo(-11, -44); c.quadraticCurveTo(-17, -22, -15 + sway * 0.4, -4); c.lineTo(-8, -4); c.quadraticCurveTo(-10, -24, -6, -45); c.closePath(); c.fill();
    c.strokeStyle = P.trim; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4, -42); c.quadraticCurveTo(6, -26, 5, -13); c.stroke();
    c.beginPath(); c.moveTo(-13 + sway * 0.4, -5); c.quadraticCurveTo(0, -2.5, 13 + sway * 0.4, -5); c.stroke();
    // belt with gold buckle + gem
    rr(c, -12, -17, 24, 5.5, 2); c.fillStyle = '#241a12'; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.4; c.stroke();
    rr(c, 0, -17.4, 8, 6.2, 1.5); c.fillStyle = P.trim; c.fill(); c.stroke();
    c.fillStyle = P.crys; c.beginPath(); c.arc(4, -14.3, 1.8, 0, TAU); c.fill();
    // free arm (left): wave / think / gift
    c.strokeStyle = P.robeDk; c.lineWidth = 6; c.lineCap = 'round';
    if (anim === 'wave') {
      const wa = Math.sin(at * 10) * 0.5;
      c.save(); c.translate(-10, -38); c.rotate(-2.4 + wa);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3, -12, 1, -20); c.stroke();
      c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(1, -22, 3.4, 0, TAU); c.fill(); c.restore();
    } else if (anim === 'think') {
      c.beginPath(); c.moveTo(-10, -38); c.quadraticCurveTo(-16, -28, -6, -24); c.stroke();
      c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(-5, -24, 3.2, 0, TAU); c.fill();
    } else if (anim === 'gift') {
      c.beginPath(); c.moveTo(-10, -38); c.quadraticCurveTo(-4, -30, 8, -28); c.stroke();
    } else {
      c.beginPath(); c.moveTo(-10, -38); c.quadraticCurveTo(-16, -26, -13, -16); c.stroke();
      c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(-13, -15, 3.2, 0, TAU); c.fill();
    }
    // staff arm + staff (raised for point / cast)
    const staffRot = anim === 'cast' ? -1.15 + Math.sin(at * 3) * 0.08 : anim === 'point' ? -0.55 : anim === 'gift' ? -0.25 : 0;
    c.strokeStyle = P.robeDk; c.lineWidth = 6.4;
    c.beginPath(); c.moveTo(10, -38); c.quadraticCurveTo(16, -32, 15, -26); c.stroke();
    c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(15, -25, 3.4, 0, TAU); c.fill();
    c.save(); c.translate(15, -25); c.rotate(staffRot);
    c.strokeStyle = '#6b4a2e'; c.lineWidth = 3.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 26); c.quadraticCurveTo(2, -12, 1, -34); c.stroke();
    // claw curl holding the crystal
    c.strokeStyle = '#8a6238'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(1, -34); c.quadraticCurveTo(10, -40, 7, -46); c.moveTo(1, -34); c.quadraticCurveTo(-6, -40, -4, -45); c.stroke();
    const orbPulse = anim === 'cast' ? 1.5 + 0.4 * Math.sin(at * 12) : anim === 'point' ? 1.25 : 1;
    Art.glow(c, 1, -42, 20 * orbPulse, P.crys, anim === 'cast' || anim === 'point' ? 0.75 : 0.45);
    const og = c.createRadialGradient(1, -44, 1, 1, -42, 6.5 * orbPulse);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, P.crys); og.addColorStop(1, U.hexA(P.crys, 0.25));
    c.fillStyle = og; c.beginPath(); c.arc(1, -42, 5.4 * orbPulse, 0, TAU); c.fill();
    c.restore();
    if (anim === 'cast') {
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = U.hexA(P.crys, 0.7); c.lineWidth = 2;
      c.beginPath(); c.arc(15, -66, 12 + at * 22 % 14, 0, TAU); c.stroke();
      for (let i = 0; i < 5; i++) { const a = at * 7 + i * 1.26; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(15 + Math.cos(a) * 22, -66 + Math.sin(a) * 12, 1.7, 0, TAU); c.fill(); }
      c.restore();
    }
    if (anim === 'gift') {
      Art.glow(c, 12, -28, 16, P.crys, 0.6);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(12, -28, 3, 0, TAU); c.fill();
    }
    // head: elderly face, long white beard, pointed hat
    c.save(); c.translate(1, -47); c.rotate(bow + (anim === 'think' ? 0.16 : 0) + (anim === 'surprise' ? -0.12 : 0));
    // beard (long, with a lively tip when talking)
    const beardTip = anim === 'talk' ? Math.sin(at * 11) * 2.2 : Math.sin(t * 1.8 + seed) * 0.8;
    c.beginPath();
    c.moveTo(-7, -4); c.quadraticCurveTo(-8, 12, 1 + beardTip, 26 + Math.abs(beardTip));
    c.quadraticCurveTo(8, 12, 7, -4); c.quadraticCurveTo(0, -1, -7, -4); c.closePath();
    c.fillStyle = '#eef2f8'; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = 'rgba(150,165,190,.7)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-3, 4); c.quadraticCurveTo(-2, 14, 0, 20); c.moveTo(4, 4); c.quadraticCurveTo(4, 13, 4 + beardTip * 0.6, 19); c.stroke();
    // face
    c.fillStyle = '#e8c9a8'; c.beginPath(); c.ellipse(0, -6, 8, 8.6, 0, 0, TAU); c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.6; c.stroke();
    // white hair at the sides + brows
    c.fillStyle = '#eef2f8';
    c.beginPath(); c.ellipse(-7, -5, 3, 7, 0.2, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(7.4, -5, 2.8, 6.4, -0.2, 0, TAU); c.fill();
    c.strokeStyle = '#f4f7fc'; c.lineWidth = 1.8; c.lineCap = 'round';
    if (anim === 'sad') { c.beginPath(); c.moveTo(-5, -10); c.lineTo(-1, -8.4); c.moveTo(5, -10); c.lineTo(1, -8.4); c.stroke(); }
    else if (anim === 'surprise') { c.beginPath(); c.moveTo(-5, -11); c.lineTo(-1, -11); c.moveTo(5, -11); c.lineTo(1, -11); c.stroke(); }
    else { c.beginPath(); c.moveTo(-5, -9.6); c.lineTo(-1, -9); c.moveTo(5, -9.6); c.lineTo(1, -9); c.stroke(); }
    // eyes (glinting with the regional crystal color)
    Art.glow(c, 2.6, -6, 6, P.crys, 0.55);
    c.fillStyle = '#241a12';
    if (anim === 'sad') { c.beginPath(); c.moveTo(-3.4, -6.6); c.lineTo(-0.6, -5.4); c.moveTo(5.6, -6.6); c.lineTo(2.8, -5.4); c.strokeStyle = '#241a12'; c.lineWidth = 1.4; c.stroke(); }
    else if (anim === 'surprise') { c.fillStyle = '#fff'; c.beginPath(); c.arc(-2, -6, 1.9, 0, TAU); c.fill(); c.beginPath(); c.arc(3.4, -6, 1.9, 0, TAU); c.fill(); c.fillStyle = '#241a12'; c.beginPath(); c.arc(-1.6, -6, 0.9, 0, TAU); c.fill(); c.beginPath(); c.arc(3.8, -6, 0.9, 0, TAU); c.fill(); }
    else { c.beginPath(); c.arc(-2, -6, 1.3, 0, TAU); c.fill(); c.beginPath(); c.arc(3.4, -6, 1.3, 0, TAU); c.fill(); }
    // nose + mouth under the beard
    c.strokeStyle = 'rgba(120,80,50,.8)'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(2.8, -5); c.quadraticCurveTo(4.4, -2, 2.8, -1); c.stroke();
    if (anim === 'sad') { c.beginPath(); c.moveTo(0, 1.6); c.quadraticCurveTo(2.6, 0.4, 5, 1.6); c.stroke(); }
    else if (anim === 'surprise') { c.fillStyle = '#5a3320'; c.beginPath(); c.ellipse(2.6, 1.2, 1.5, 1.9, 0, 0, TAU); c.fill(); }
    else if (anim === 'talk') { c.beginPath(); c.moveTo(0.4, 1); c.quadraticCurveTo(2.6, 1 + Math.sin(at * 11) * 0.9, 4.8, 1); c.stroke(); }
    // pointed hat with a bent tip, gold band + buckle
    const tipFlop = Math.sin(t * 1.6 + seed) * 2.2;
    c.beginPath();
    c.moveTo(-9, -12); c.quadraticCurveTo(-7, -26, -2 + tipFlop * 0.4, -34);
    c.quadraticCurveTo(4 + tipFlop, -37, 6 + tipFlop * 1.4, -33);
    c.quadraticCurveTo(8, -24, 10, -12); c.closePath();
    const hg = c.createLinearGradient(0, -36, 0, -10); hg.addColorStop(0, P.robe); hg.addColorStop(1, P.robeDk);
    c.fillStyle = hg; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.9; c.stroke();
    c.beginPath(); c.ellipse(0, -11, 17, 4.6, -0.04, 0, TAU); c.fillStyle = P.robeDk; c.fill(); c.stroke();
    c.strokeStyle = P.trim; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-9.6, -13.4); c.quadraticCurveTo(0, -10.6, 10, -13.2); c.stroke();
    rr(c, 3.4, -16.4, 5.4, 4.6, 1.2); c.fillStyle = P.trim; c.fill(); c.strokeStyle = '#0a0d1c'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = P.crys; c.beginPath(); c.arc(6.1, -14.1, 1.4, 0, TAU); c.fill();
    c.restore(); // head
    c.restore(); // elder root
    // regional ambient particles around his feet
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.35 + i / 6 + seed) % 1;
      const px = Math.sin((i * 2.4 + seed) * 7) * 20 + Math.sin(t * 1.4 + i) * 3;
      const py = -ph * 44;
      c.globalAlpha = 0.55 * (1 - ph);
      if (o.zone === 'grove') {
        c.fillStyle = '#7dff9a'; c.save(); c.translate(px, py); c.rotate(t * 2 + i); c.beginPath(); c.ellipse(0, 0, 3.4, 1.8, 0, 0, TAU); c.fill(); c.restore();
      } else if (o.zone === 'tarn') {
        c.strokeStyle = '#bfeaff'; c.lineWidth = 1.4; c.beginPath(); c.arc(px, py, 2 + ph * 2, 0, TAU); c.stroke();
      } else if (o.zone === 'forge') {
        c.fillStyle = '#ffb347'; c.beginPath(); c.arc(px, py, 1.6, 0, TAU); c.fill();
      } else {
        c.fillStyle = P.crys; c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill();
      }
    }
    c.restore();
    // thought / surprise glyphs
    if (anim === 'think' && at > 0.5) { c.fillStyle = 'rgba(255,244,214,.9)'; c.font = 'bold 17px Georgia, serif'; c.textAlign = 'center'; c.fillText('…', 16, -74 + Math.sin(t * 3) * 2); }
    if (anim === 'surprise' && at < 1.1) { c.fillStyle = '#ffe9a8'; c.font = 'bold 24px Georgia, serif'; c.textAlign = 'center'; c.fillText('!', 14, -76); }
  }
  // ================= NPCS =================
  S.npc = function (c, o, t) {
    const x = o.x, y = o.y, bob = Math.sin(t * 1.8 + (o.seed || 0)) * 1.2;
    shadow(c, x, y + 1, 20, 4.5, 0.3);
    c.save(); c.translate(x, y + bob); const face = o.facing || 1; c.scale(face, 1);
    if (o.id === 'elder') {
      drawElder(c, o, t);
    } else if (o.id === 'tamsin') {
      Art.glow(c, 20, -34, 60, '#ffcf7a', 0.38 + 0.06 * Math.sin(t * 2.5));
      // staff + lantern
      c.strokeStyle = '#4a3524'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 2); c.quadraticCurveTo(23, -26, 17, -44); c.stroke();
      c.strokeStyle = '#4a3524'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(17, -44); c.lineTo(25, -46); c.stroke();
      c.strokeStyle = '#2a1f16'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(25, -46); c.lineTo(25, -39); c.stroke();
      c.fillStyle = '#ffdf9a'; c.beginPath(); c.moveTo(20, -39); c.lineTo(30, -39); c.lineTo(28.5, -27); c.lineTo(21.5, -27); c.closePath(); c.fill();
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#fff7dc'; c.beginPath(); c.arc(25, -33, 3, 0, TAU); c.fill();
      // robe
      const g = c.createLinearGradient(0, -36, 0, 2); g.addColorStop(0, '#6d7a4e'); g.addColorStop(1, '#333b27');
      c.fillStyle = g; c.beginPath(); c.moveTo(-9, -35); c.quadraticCurveTo(-22, -14, -18, 2); c.lineTo(16, 2); c.quadraticCurveTo(16, -16, 8, -35); c.closePath(); c.fill();
      c.strokeStyle = '#d9b56a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-17, -1); c.lineTo(15, -1); c.stroke();
      // shawl
      c.fillStyle = '#8f5a3c'; c.beginPath(); c.moveTo(-11, -33); c.quadraticCurveTo(0, -24, 11, -33); c.quadraticCurveTo(4, -28, 0, -22); c.quadraticCurveTo(-5, -28, -11, -33); c.fill();
      // head + hat
      c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(2, -40, 8.5, 0, TAU); c.fill();
      c.fillStyle = '#cfd6c2'; c.beginPath(); c.ellipse(-4, -37, 5, 6, 0.2, 0, TAU); c.fill();
      Art.glow(c, 5, -40, 7, '#ffd27a', 0.7); c.fillStyle = '#ffd978'; c.beginPath(); c.arc(5, -40.5, 1.5, 0, TAU); c.fill();
      c.fillStyle = '#4f5c3a'; c.beginPath(); c.ellipse(1, -47, 22, 5.5, -0.08, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-9, -47); c.quadraticCurveTo(-2, -62, 8, -64); c.quadraticCurveTo(9, -54, 12, -47); c.closePath(); c.fill();
      c.fillStyle = '#d9b56a'; c.beginPath(); c.ellipse(1, -47, 22, 5.5, -0.08, 0.1, Math.PI - 0.1); c.lineTo(13, -48.5); c.quadraticCurveTo(0, -42, -18, -43.5); c.fill();
    } else if (o.id === 'lirra') {
      // moth cartographer: wings, fluffy collar, round glasses, scroll
      for (const s of [-1, 1]) { c.save(); c.translate(-8, -26); c.rotate(s * (0.35 + Math.sin(t * 2 + s) * 0.06)); const wg = c.createLinearGradient(-30, -20, 0, 10); wg.addColorStop(0, 'rgba(255,190,225,.75)'); wg.addColorStop(0.5, 'rgba(200,240,220,.6)'); wg.addColorStop(1, 'rgba(120,170,160,.15)'); c.fillStyle = wg; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, -34 * s - 6, -38, -10 * s - 4); c.quadraticCurveTo(-28, 8 * s, -6, 8); c.closePath(); c.fill(); c.restore(); }
      const g = c.createLinearGradient(0, -32, 0, 2); g.addColorStop(0, '#c9b38a'); g.addColorStop(1, '#6e5a44');
      c.fillStyle = g; c.beginPath(); c.moveTo(-8, -30); c.quadraticCurveTo(-15, -8, -13, 2); c.lineTo(12, 2); c.quadraticCurveTo(13, -10, 8, -30); c.closePath(); c.fill();
      c.fillStyle = '#f3ede0'; c.beginPath(); c.ellipse(0, -28, 13, 6.5, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(-6, -29, 5.5, 0, TAU); c.fill(); c.beginPath(); c.arc(6, -29, 5.5, 0, TAU); c.fill();
      c.fillStyle = '#e9e0c8'; c.beginPath(); c.arc(2, -38, 9, 0, TAU); c.fill();
      // antennae
      c.strokeStyle = '#bfa77a'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(-4, -58, -10 + Math.sin(t * 3) * 2, -60); c.moveTo(5, -46); c.quadraticCurveTo(8, -58, 15 + Math.sin(t * 3 + 1) * 2, -59); c.stroke();
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(-10 + Math.sin(t * 3) * 2, -60, 2.2, 0, TAU); c.fill(); c.beginPath(); c.arc(15 + Math.sin(t * 3 + 1) * 2, -59, 2.2, 0, TAU); c.fill();
      // glasses
      Art.glow(c, 2, -38, 16, '#ffe3a1', 0.35); c.strokeStyle = '#d9a35a'; c.lineWidth = 2; c.beginPath(); c.arc(-2.5, -38, 5, 0, TAU); c.stroke(); c.beginPath(); c.arc(7.5, -38, 5, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(2.5, -38); c.lineTo(3, -38); c.stroke();
      c.fillStyle = 'rgba(255,236,190,.35)'; c.beginPath(); c.arc(-2.5, -38, 4.4, 0, TAU); c.fill(); c.beginPath(); c.arc(7.5, -38, 4.4, 0, TAU); c.fill();
      c.fillStyle = '#2a2018'; c.beginPath(); c.arc(-1.5, -38, 1.5, 0, TAU); c.fill(); c.beginPath(); c.arc(8.2, -38, 1.5, 0, TAU); c.fill();
      // scroll
      c.save(); c.translate(10, -16); c.rotate(-0.2); c.fillStyle = '#f5e9c8'; rr(c, -2, -14, 12, 22, 2); c.fill(); c.strokeStyle = '#9a7a4a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(1, -9); c.lineTo(8, -9); c.moveTo(1, -5); c.lineTo(8, -5); c.moveTo(1, -1); c.lineTo(6, -1); c.stroke(); c.restore();
    } else if (o.id === 'brann') {
      Art.glow(c, 0, -16, 70, '#ff8a30', 0.32 + 0.06 * Math.sin(t * 4));
      // legs
      c.fillStyle = '#221a1c'; rr(c, -18, -10, 15, 12, 3); c.fill(); rr(c, 4, -10, 15, 12, 3); c.fill();
      // torso
      const g = c.createLinearGradient(0, -46, 0, -6); g.addColorStop(0, '#5a4038'); g.addColorStop(1, '#2c1e1e');
      c.fillStyle = g; c.beginPath(); c.moveTo(-22, -44); c.quadraticCurveTo(-30, -24, -22, -6); c.lineTo(22, -6); c.quadraticCurveTo(30, -24, 22, -44); c.closePath(); c.fill();
      // apron
      c.fillStyle = '#3c2a24'; c.beginPath(); c.moveTo(-10, -40); c.lineTo(10, -40); c.lineTo(13, -2); c.lineTo(-13, -2); c.closePath(); c.fill();
      // furnace belly grate
      c.fillStyle = '#1a0e0c'; rr(c, -10, -30, 20, 14, 4); c.fill();
      const fg = c.createRadialGradient(0, -23, 1, 0, -23, 12); fg.addColorStop(0, '#fff0b0'); fg.addColorStop(0.5, '#ff8a30'); fg.addColorStop(1, 'rgba(120,30,10,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = fg; c.fillRect(-14, -37, 28, 28); c.restore();
      c.fillStyle = '#1a0e0c'; for (let i = -1; i <= 1; i++) { c.fillRect(i * 6 - 1.2, -30, 2.4, 14); } c.fillRect(-10, -24, 20, 2);
      // arms
      c.strokeStyle = '#4a3630'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, -38); c.lineTo(30, -22); c.stroke();
      c.beginPath(); c.moveTo(-20, -38); c.lineTo(-27, -22); c.stroke();
      c.fillStyle = '#e2b98f'; c.beginPath(); c.arc(31, -20, 5.5, 0, TAU); c.fill(); c.beginPath(); c.arc(-28, -20, 5.5, 0, TAU); c.fill();
      // hammer over shoulder
      c.strokeStyle = '#6e4a2e'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-28, -20); c.lineTo(-36, -64); c.stroke();
      c.fillStyle = '#8a8f9c'; rr(c, -50, -76, 28, 16, 4); c.fill(); c.fillStyle = '#c9ced8'; c.fillRect(-46, -73, 20, 3); c.fillStyle = '#5a5f6c'; c.fillRect(-24, -76, 4, 16);
      // head
      c.fillStyle = '#e2b98f'; c.beginPath(); c.arc(0, -52, 11, 0, TAU); c.fill();
      c.fillStyle = '#7a4a30'; c.beginPath(); c.arc(0, -55, 11.4, Math.PI, 0); c.fill();
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(0, -60, 4.5, 0, TAU); c.fill();
      // goggles on forehead
      c.fillStyle = '#2a2018'; rr(c, -9, -61, 18, 6, 3); c.fill(); c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(-4, -58, 2.4, 0, TAU); c.fill(); c.beginPath(); c.arc(4, -58, 2.4, 0, TAU); c.fill();
      // beard
      c.fillStyle = '#4a3a34'; c.beginPath(); c.moveTo(-9, -49); c.quadraticCurveTo(0, -34, 9, -49); c.quadraticCurveTo(0, -45, -9, -49); c.fill();
      Art.glow(c, 3, -52, 5, '#ffe3a1', 0.6); c.fillStyle = '#2a1e18'; c.beginPath(); c.arc(3.5, -52, 1.6, 0, TAU); c.fill();
    } else if (o.id === 'sable') {
      Art.glow(c, 0, -26, 54, '#8fe6ff', 0.26 + 0.06 * Math.sin(t * 2));
      const fl = Math.sin(t * 1.6) * 2;
      // robe, lower half fading into water
      const g = c.createLinearGradient(0, -44, 0, 4); g.addColorStop(0, '#5a6ab0'); g.addColorStop(0.55, '#2c3a78'); g.addColorStop(1, 'rgba(40,70,150,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(-8, -42); c.quadraticCurveTo(-18, -14, -15, 4 + fl); c.quadraticCurveTo(0, 9 + fl, 15, 4 + fl); c.quadraticCurveTo(18, -14, 8, -42); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(160,220,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, -38); c.quadraticCurveTo(0, -30, 6, -38); c.stroke();
      // wide hat
      c.fillStyle = '#1c2450'; c.beginPath(); c.ellipse(0, -48, 27, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-11, -48); c.lineTo(-4, -58); c.lineTo(4, -58); c.lineTo(11, -48); c.closePath(); c.fill();
      c.strokeStyle = '#8fe6ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-24, -48.5); c.quadraticCurveTo(0, -45, 24, -48.5); c.stroke();
      // head
      c.fillStyle = '#cfe3f2'; c.beginPath(); c.arc(0, -41, 7.5, 0, TAU); c.fill();
      Art.glow(c, 0, -41, 12, '#8fe6ff', 0.7); c.fillStyle = '#e8fbff'; c.beginPath(); c.ellipse(-3, -41, 1.6, 2.2, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3, -41, 1.6, 2.2, 0, 0, TAU); c.fill();
      // ink brush staff
      c.strokeStyle = '#c9d6e8'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(17, 4); c.lineTo(21, -52); c.stroke();
      c.fillStyle = '#b58cff'; c.beginPath(); c.moveTo(21, -52); c.quadraticCurveTo(28, -60, 24, -68); c.quadraticCurveTo(17, -61, 21, -52); c.fill();
      for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; Art.glow(c, Math.cos(a) * 20, -24 + Math.sin(a * 1.3) * 14, 5, '#8fe6ff', 0.6); }
    } else { // generic wanderer
      c.fillStyle = '#5a6484'; c.beginPath(); c.arc(0, -20, 18, Math.PI, 0); c.lineTo(16, 0); c.lineTo(-16, 0); c.fill();
      c.fillStyle = '#f6e0ca'; c.beginPath(); c.arc(0, -26, 8, 0, TAU); c.fill();
    }
    c.restore();
    // ambient speech glyph
    if (o.marker) { const py = y - 64 + Math.sin(t * 3 + (o.seed || 0)) * 3; Art.glow(c, x, py, 16, '#ffe3a1', 0.4); c.fillStyle = '#fff1c9'; c.font = 'bold 20px Georgia, serif'; c.textAlign = 'center'; c.fillText(o.marker, x, py + 6); }
  };

  // ================= PICKUPS & PROPS =================
  S.pickup = function (c, it, t) {
    const x = it.x, y = it.y + Math.sin(t * 2.6 + (it.seed || 0)) * 4;
    if (it.collected) return;
    if (it.kind === 'lumen') { Art.glow(c, x, y, 18, '#ffe08a', 0.55 + 0.2 * Math.sin(t * 5 + x)); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); c.fillStyle = '#ffd36e'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; return; }
    const meta = it.kind === 'ability' ? TLE.ABILITIES[it.id] : it.kind === 'charm' ? TLE.CHARMS[it.id] : it.kind === 'relic' ? { color: '#ff8fa8', name: 'Resonance Relic' } : { color: '#ffd36e', name: 'Keepsake' };
    const col = meta ? meta.color : '#ffd36e';
    // light pillar
    const pg = c.createLinearGradient(0, y - 150, 0, y + 20); pg.addColorStop(0, U.hexA(col, 0)); pg.addColorStop(0.7, U.hexA(col, 0.16 + 0.05 * Math.sin(t * 3))); pg.addColorStop(1, U.hexA(col, 0));
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = pg; c.fillRect(x - 16, y - 150, 32, 170); c.restore();
    Art.glow(c, x, y, 44 + 6 * Math.sin(t * 3.2), col, 0.6);
    c.save(); c.translate(x, y);
    if (it.kind === 'ability') {
      c.rotate(Math.sin(t * 1.4) * 0.15);
      c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke(); c.strokeStyle = U.hexA(col, 0.4); c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 22, t, t + 4.2); c.stroke();
      c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.lineCap = 'round';
      if (it.id === 'dash') { c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(2, -6); c.lineTo(8, 0); c.lineTo(2, 6); c.moveTo(-2, -6); c.lineTo(4, 0); c.lineTo(-2, 6); c.stroke(); }
      else if (it.id === 'wave') { c.beginPath(); c.arc(-4, 0, 5, -1, 1); c.arc(-4, 0, 10, -1, 1); c.stroke(); }
      else if (it.id === 'breaker') { c.beginPath(); c.moveTo(-7, 6); c.lineTo(6, -7); c.moveTo(2, -7); c.lineTo(7, -2); c.stroke(); }
      else if (it.id === 'djump') { c.beginPath(); c.moveTo(-7, 3); c.lineTo(0, -5); c.lineTo(7, 3); c.moveTo(-7, 9); c.lineTo(0, 1); c.lineTo(7, 9); c.stroke(); }
    } else if (it.kind === 'relic') {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(10, -18, 16, -4, 0, 10); c.bezierCurveTo(-16, -4, -10, -18, 0, -12); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-4, -6, 3, 2, -0.6, 0, TAU); c.fill();
      c.strokeStyle = '#ffe3ea'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(10, -18, 16, -4, 0, 10); c.stroke();
    } else if (it.kind === 'charm') {
      c.rotate(Math.sin(t * 1.7) * 0.25);
      c.strokeStyle = '#f2c66d'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -8, 6, 0, TAU); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -3); c.lineTo(9, 4); c.lineTo(0, 13); c.lineTo(-9, 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, -3); c.lineTo(9, 4); c.lineTo(0, 4); c.closePath(); c.fill();
    } else { // keepsake
      c.rotate(Math.sin(t * 1.5) * 0.2);
      if (it.id === 'keep_lirra') { c.fillStyle = '#f5e9c8'; rr(c, -11, -9, 22, 18, 3); c.fill(); c.strokeStyle = '#c9a24a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#b58cff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-7, 3); c.lineTo(-2, -3); c.lineTo(2, 1); c.lineTo(6, -4); c.stroke(); c.fillStyle = '#ffd36e'; c.beginPath(); c.arc(6, -4, 1.8, 0, TAU); c.fill(); }
      else if (it.id === 'keep_brann') { c.fillStyle = col; c.beginPath(); c.moveTo(-5, -10); c.quadraticCurveTo(-6, 2, -11, 7); c.lineTo(11, 7); c.quadraticCurveTo(6, 2, 5, -10); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 9, 2.6, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-3, -7, 2, 10); }
      else { c.fillStyle = '#2a2f52'; rr(c, -10, -8, 20, 13, 3); c.fill(); c.fillStyle = '#8fe6ff'; c.beginPath(); c.ellipse(0, -1, 5, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#b58cff'; c.beginPath(); c.moveTo(3, -10); c.quadraticCurveTo(12, -17, 9, -3); c.fill(); }
    }
    c.restore();
  };

  S.bench = function (c, b, t, active) {
    const x = b.x, y = b.y;
    shadow(c, x, y + 1, 36, 6, 0.3);
    Art.glow(c, x, y - 44, active ? 110 : 76, '#ffcf7a', active ? 0.5 : 0.3 + 0.06 * Math.sin(t * 2.2));
    // stone arch frame
    c.fillStyle = '#2a3246'; rr(c, x - 34, y - 8, 9, 10, 2); c.fill(); rr(c, x + 25, y - 8, 9, 10, 2); c.fill();
    c.fillStyle = '#3a4460'; c.beginPath(); c.moveTo(x - 36, y - 8); c.quadraticCurveTo(x - 38, y - 62, x - 22, y - 66); c.lineTo(x - 14, y - 62); c.quadraticCurveTo(x - 28, y - 56, x - 27, y - 8); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + 36, y - 8); c.quadraticCurveTo(x + 38, y - 62, x + 22, y - 66); c.lineTo(x + 14, y - 62); c.quadraticCurveTo(x + 28, y - 56, x + 27, y - 8); c.closePath(); c.fill();
    // seat
    c.fillStyle = '#3c2a22'; rr(c, x - 26, y - 9, 52, 10, 4); c.fill(); c.fillStyle = '#6e4a3a'; rr(c, x - 27, y - 15, 54, 8, 4); c.fill(); c.fillStyle = '#9a6a50'; rr(c, x - 25, y - 15, 50, 3, 2); c.fill();
    // bell
    const sway = Math.sin(t * 1.6) * 0.06, by = y - 60;
    c.save(); c.translate(x, y - 64); c.rotate(sway);
    c.strokeStyle = '#c9a24a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 0); c.stroke();
    const bg = c.createLinearGradient(-18, 0, 18, 0); bg.addColorStop(0, '#8a6a2a'); bg.addColorStop(0.4, '#ffe6a3'); bg.addColorStop(0.7, '#d9a84a'); bg.addColorStop(1, '#6e4e1e');
    c.fillStyle = bg; c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(-8, 16, -17, 23); c.lineTo(-20, 28); c.lineTo(20, 28); c.lineTo(17, 23); c.quadraticCurveTo(8, 16, 7, 0); c.closePath(); c.fill();
    c.beginPath(); c.arc(0, 31, 4.5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,250,220,.55)'; c.beginPath(); c.ellipse(-7, 10, 2, 7, 0.1, 0, TAU); c.fill();
    c.restore();
  };

  S.tablet = function (c, o, t, near) {
    const x = o.x, y = o.y;
    shadow(c, x, y + 1, 20, 4.5, 0.3);
    c.fillStyle = '#2a3148'; c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x - 13, y - 42); c.lineTo(x, y - 48); c.lineTo(x + 13, y - 42); c.lineTo(x + 16, y); c.closePath(); c.fill();
    c.fillStyle = '#3d4766'; c.beginPath(); c.moveTo(x - 13, y - 2); c.lineTo(x - 10.5, y - 40); c.lineTo(x, y - 45); c.lineTo(x + 2, y - 2); c.closePath(); c.fill();
    const pulse = 0.55 + 0.35 * Math.sin(t * 2.4 + x * 0.01) + (near ? 0.25 : 0);
    Art.glow(c, x, y - 26, 26, '#ffd98a', 0.22 * pulse);
    c.strokeStyle = `rgba(255,222,150,${Math.min(1, pulse)})`; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 6, y - 34); c.lineTo(x + 5, y - 34); c.moveTo(x - 6, y - 28); c.lineTo(x + 6, y - 28); c.moveTo(x - 4, y - 22); c.lineTo(x + 3, y - 22); c.moveTo(x - 2, y - 16); c.lineTo(x + 4, y - 16); c.stroke();
    c.beginPath(); c.arc(x, y - 8, 3.2, 0, TAU); c.stroke();
    if (near) { const py = y - 62 + Math.sin(t * 3) * 3; Art.glow(c, x, py, 16, '#ffe3a1', 0.4); c.fillStyle = '#fff1c9'; c.font = 'bold 20px Georgia, serif'; c.textAlign = 'center'; c.fillText('E', x, py + 6); }
  };

  // ================= PROJECTILES =================
  S.projectile = function (c, pr, t) {
    const x = pr.x, y = pr.y, col = pr.color || '#ffb347', r = pr.r || 8;
    if (pr.kind === 'wave') { // ground shockwave fin
      const dir = Math.sign(pr.vx) || 1, h = pr.h || 34, w = pr.w || 30, a = pr.alpha === undefined ? 1 : pr.alpha;
      c.save(); c.globalAlpha = a; Art.glow(c, x, y - h * 0.4, 44, col, 0.5);
      const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, '#fff3d0'); g.addColorStop(0.4, col); g.addColorStop(1, U.hexA(col, 0.1));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - dir * w * 0.7, y); c.quadraticCurveTo(x - dir * w * 0.2, y - h * 0.35, x + dir * w * 0.35, y - h); c.quadraticCurveTo(x + dir * w * 0.2, y - h * 0.4, x + dir * w * 0.8, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,240,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - dir * w * 0.5, y - 3); c.quadraticCurveTo(x, y - h * 0.3, x + dir * w * 0.3, y - h + 3); c.stroke(); c.restore();
    } else if (pr.kind === 'waveTall') { // drowning tide wall (dash through it!)
      const h = pr.h || 150, w = pr.w || 64, a = pr.alpha === undefined ? 1 : pr.alpha, dir = Math.sign(pr.vx) || 1;
      c.save(); c.globalAlpha = a;
      const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(220,246,255,.92)'); g.addColorStop(0.3, 'rgba(120,200,255,.8)'); g.addColorStop(1, 'rgba(30,70,170,.75)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - dir * w * 0.7, y);
      c.quadraticCurveTo(x - dir * w * 0.55, y - h * 0.55, x + dir * w * 0.05, y - h);
      c.quadraticCurveTo(x + dir * w * 0.35, y - h * 0.98, x + dir * w * 0.42, y - h * 0.8);
      c.quadraticCurveTo(x + dir * w * 0.2, y - h * 0.74, x + dir * w * 0.5, y - h * 0.55);
      c.quadraticCurveTo(x + dir * w * 0.35, y - h * 0.3, x + dir * w * 0.72, y); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - dir * w * 0.5, y - 4); c.quadraticCurveTo(x - dir * w * 0.3, y - h * 0.62, x + dir * w * 0.05, y - h + 4); c.stroke();
      for (let i = 0; i < 3; i++) { const px = x + Math.sin(t * 5 + i * 2) * 18, py = y - h * (0.55 + i * 0.14) - (t * 60 + i * 23) % 26; c.fillStyle = 'rgba(230,248,255,.8)'; c.beginPath(); c.arc(px, py, 3.4 - i * 0.5, 0, TAU); c.fill(); }
      Art.glow(c, x, y - h * 0.5, w * 0.9, '#7fd4ff', 0.35); c.restore();
    } else if (pr.kind === 'spike') { // warning marker then eruption
      const k = pr.t / pr.delay; if (!pr.active) {
        const a = 0.35 + 0.5 * Math.abs(Math.sin(pr.t * 14));
        c.save(); Art.glow(c, x, y, 26, '#ff8a30', 0.3 * a + 0.2); c.strokeStyle = `rgba(255,170,90,${a})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y, pr.w * 0.42, 7, 0, 0, TAU); c.stroke();
        c.fillStyle = `rgba(255,190,110,${a * 0.5})`; c.beginPath(); c.moveTo(x + pr.w * 0.2, y - 2); c.lineTo(x, y - 30 - 16 * k); c.lineTo(x - pr.w * 0.2, y - 2); c.fill(); c.restore();
      } else {
        const kk = Math.min(1, pr.activeT / 0.08), h = (pr.h || 54) * kk, a = Math.max(0, 1 - Math.max(0, pr.activeT - (pr.dur || 0.6)) / 0.2); c.save(); c.globalAlpha = a;
        Art.glow(c, x, y - h * 0.5, 40, col, 0.5);
        const g = c.createLinearGradient(x - pr.w * 0.4, 0, x + pr.w * 0.4, 0); g.addColorStop(0, '#5a1c2c'); g.addColorStop(0.5, col); g.addColorStop(1, '#2a0c18');
        c.fillStyle = g; c.beginPath(); c.moveTo(x - pr.w * 0.45, y); c.lineTo(x - pr.w * 0.12, y - h * 0.8); c.lineTo(x, y - h); c.lineTo(x + pr.w * 0.14, y - h * 0.78); c.lineTo(x + pr.w * 0.45, y); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,240,220,.5)'; c.beginPath(); c.moveTo(x - 2, y - h * 0.9); c.lineTo(x + pr.w * 0.14, y - h * 0.78); c.lineTo(x + 4, y - 4); c.closePath(); c.fill(); c.restore();
      }
    } else if (pr.kind === 'waterwall') {
      // handled as waveTall
    } else if (pr.kind === 'clone') {
      // spectral echo clone dashing
      c.save(); c.globalAlpha = 0.82; const dir = pr.vx >= 0 ? 1 : -1; c.translate(x, y); c.scale(dir, 1);
      Art.glow(c, 0, -20, 46, '#b58cff', 0.5);
      c.fillStyle = 'rgba(190,150,255,.6)'; c.beginPath(); c.moveTo(-24, -38); c.quadraticCurveTo(-10, -46, 10, -42); c.lineTo(24, -20); c.lineTo(14, -4); c.lineTo(-16, -4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,235,255,.9)'; c.beginPath(); c.arc(6, -34, 6, 0, TAU); c.fill(); c.fillRect(10, -28, 30, 3); c.restore();
    } else if (pr.kind === 'orb' || pr.kind === 'ember' || pr.kind === 'drop' || pr.kind === 'bolt' || pr.kind === 'shard') {
      Art.glow(c, x, y, r * 3.2, col, 0.65);
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.5, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(1, U.hexA(col, 0.2));
      c.fillStyle = g;
      if (pr.kind === 'shard') { c.save(); c.translate(x, y); c.rotate(pr.rot || t * 5); c.beginPath(); c.moveTo(0, -r * 1.5); c.lineTo(r, 0); c.lineTo(0, r * 1.5); c.lineTo(-r, 0); c.closePath(); c.fill(); c.restore(); }
      else if (pr.kind === 'drop' || pr.kind === 'bolt') { c.save(); c.translate(x, y); c.rotate(Math.atan2(pr.vy || 1, pr.vx || 0) + Math.PI / 2); c.beginPath(); c.moveTo(0, -r * 2.2); c.quadraticCurveTo(r * 1.1, r * 0.3, 0, r * 1.2); c.quadraticCurveTo(-r * 1.1, r * 0.3, 0, -r * 2.2); c.fill(); c.restore(); }
      else { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (pr.kind === 'ember') { c.fillStyle = 'rgba(255,220,140,.6)'; c.beginPath(); c.arc(x - (pr.vx || 0) * 0.03, y - (pr.vy || 0) * 0.03, r * 0.8, 0, TAU); c.fill(); } }
    } else if (pr.kind === 'ring') {
      c.save(); c.globalCompositeOperation = 'lighter'; Art.glow(c, x, y, r * 3, col, 0.6 * (pr.alpha === undefined ? 1 : pr.alpha)); c.strokeStyle = col; c.globalAlpha = (pr.alpha === undefined ? 1 : pr.alpha) * 0.9; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore();
    }
  };
})();
