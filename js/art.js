/* The Last Echo — world art: parallax backdrops, terrain builder, dynamic tiles, lighting */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TS = 32, TAU = Math.PI * 2;
  const A = (TLE.Art = {});
  const zoneCache = {}, terrainCache = new Map(), MAX_CACHE = 4;
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  A.glow = function (ctx, x, y, r, color, a, squash) {
    a = a === undefined ? 1 : a; if (a <= 0.004 || r <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (squash && squash !== 1) { ctx.translate(x, y); ctx.scale(1, squash); ctx.translate(-x, -y); }
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, U.hexA(color, Math.min(1, 0.75 * a))); g.addColorStop(0.38, U.hexA(color, 0.28 * a)); g.addColorStop(1, U.hexA(color, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  };

  function gearPath(c, x, y, r, teeth, hole) {
    c.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * TAU, a1 = ((i + 1) / (teeth * 2)) * TAU, rr = i % 2 === 0 ? r : r * 0.84;
      if (i === 0) c.moveTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr); else c.lineTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
      c.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr);
    }
    c.closePath();
    c.moveTo(x + hole, y); c.arc(x, y, hole, 0, TAU, true);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, hx = x + Math.cos(a) * hole * 0.55, hy = y + Math.sin(a) * hole * 0.55, hr = hole * 0.3; c.moveTo(hx + hr, hy); c.arc(hx, hy, hr, 0, TAU, true); }
    c.fill('evenodd');
  }
  function bellPath(c, x, y, w, h) {
    c.beginPath(); c.moveTo(x - w * 0.16, y);
    c.quadraticCurveTo(x - w * 0.18, y + h * 0.55, x - w * 0.5, y + h * 0.82);
    c.lineTo(x - w * 0.58, y + h * 0.92); c.lineTo(x + w * 0.58, y + h * 0.92); c.lineTo(x + w * 0.5, y + h * 0.82);
    c.quadraticCurveTo(x + w * 0.18, y + h * 0.55, x + w * 0.16, y); c.closePath(); c.fill();
    c.beginPath(); c.arc(x, y + h * 0.99, w * 0.1, 0, TAU); c.fill();
    c.beginPath(); c.arc(x, y - h * 0.04, w * 0.09, 0, TAU); c.fill();
  }
  function shroomSil(c, x, baseY, h, cw, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x - cw * 0.07, baseY); c.quadraticCurveTo(x - cw * 0.04, baseY - h * 0.5, x - cw * 0.05, baseY - h); c.lineTo(x + cw * 0.05, baseY - h); c.quadraticCurveTo(x + cw * 0.04, baseY - h * 0.5, x + cw * 0.07, baseY); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(x, baseY - h, cw * 0.5, cw * 0.26, 0, Math.PI, 0); c.quadraticCurveTo(x + cw * 0.3, baseY - h + cw * 0.1, x, baseY - h + cw * 0.08); c.quadraticCurveTo(x - cw * 0.3, baseY - h + cw * 0.1, x - cw * 0.5, baseY - h); c.closePath(); c.fill();
  }

  function buildZone(id) {
    const P = TLE.ZONES[id].pal, R = TLE.rng(id.charCodeAt(0) * 733 + id.charCodeAt(1) * 97 + 11);
    const far = mk(960, 540), f = far.getContext('2d'), mid = mk(960, 540), m = mid.getContext('2d');
    const at = (c, x, fn) => { for (const ox of [-960, 0, 960]) { c.save(); c.translate(x + ox, 0); fn(); c.restore(); } };
    if (id === 'vault') {
      // far: grand arches, distant spires, hanging lanterns
      for (let i = 0; i < 4; i++) at(f, 70 + i * 265, () => {
        f.fillStyle = P.far; f.fillRect(0, 150, 50, 390); f.fillRect(-12, 136, 74, 22);
        f.strokeStyle = P.far; f.lineWidth = 22; f.beginPath(); f.arc(182, 190, 132, Math.PI, 0); f.stroke();
      });
      for (let i = 0; i < 8; i++) { const x = R() * 960, w = 40 + R() * 60, h = 110 + R() * 190; f.fillStyle = P.far; f.beginPath(); f.moveTo(x - w / 2, 540); f.lineTo(x - w / 5, 540 - h); f.lineTo(x, 540 - h - 55); f.lineTo(x + w / 5, 540 - h); f.lineTo(x + w / 2, 540); f.fill(); }
      for (let i = 0; i < 9; i++) { const x = R() * 960, len = 50 + R() * 140; f.strokeStyle = P.far; f.lineWidth = 2; f.beginPath(); f.moveTo(x, 0); f.lineTo(x, len); f.stroke(); const gy = len + 8; const g = f.createRadialGradient(x, gy, 0, x, gy, 38); g.addColorStop(0, U.hexA(P.accent, 0.42)); g.addColorStop(1, U.hexA(P.accent, 0)); f.fillStyle = g; f.fillRect(x - 40, gy - 40, 80, 80); f.fillStyle = P.far; f.beginPath(); f.arc(x, gy, 6, 0, TAU); f.fill(); }
      // mid: broken columns and chains
      for (let i = 0; i < 5; i++) at(m, 90 + i * 200 + R() * 40, () => {
        const h = 200 + R() * 150, w = 34 + R() * 16; m.fillStyle = P.mid; m.fillRect(-w / 2, 540 - h, w, h); m.fillRect(-w * 0.72, 540 - h - 14, w * 1.44, 16);
        m.fillStyle = U.hexA(P.rockLt, 0.1); for (let k = 0; k < 5; k++) m.fillRect(-w / 2, 540 - h + 24 + k * 34, w, 2);
        m.fillStyle = P.mid; m.beginPath(); m.moveTo(-w / 2, 540 - h - 14); m.lineTo(-w * 0.2, 540 - h - 34); m.lineTo(0, 540 - h - 16); m.lineTo(w * 0.25, 540 - h - 30); m.lineTo(w / 2, 540 - h - 14); m.fill();
      });
      for (let i = 0; i < 7; i++) { const x = 60 + i * 130 + R() * 40, len = 80 + R() * 200; m.strokeStyle = U.hexA(P.mid, 0.9); m.lineWidth = 3; m.beginPath(); m.moveTo(x, -10); m.lineTo(x, len); m.stroke(); if (i % 2 === 0) { const g = m.createRadialGradient(x, len, 0, x, len, 46); g.addColorStop(0, U.hexA(P.glow, 0.3)); g.addColorStop(1, U.hexA(P.glow, 0)); m.fillStyle = g; m.fillRect(x - 48, len - 48, 96, 96); m.fillStyle = P.mid; m.beginPath(); m.arc(x, len, 9, 0, TAU); m.fill(); m.beginPath(); m.arc(x, len + 16, 4, 0, TAU); m.fill(); } }
    } else if (id === 'grove') {
      for (let i = 0; i < 8; i++) { const x = i * 120 + R() * 70, h = 140 + R() * 220, cw = 110 + R() * 110; at(f, x, () => { shroomSil(f, 0, 540, h, cw, P.far); for (let k = 0; k < 4; k++) { const gx = (R() - 0.5) * cw * 0.7, gy = 540 - h + cw * 0.1 + R() * 10; const g = f.createRadialGradient(gx, gy, 0, gx, gy, 20); g.addColorStop(0, U.hexA(P.glow, 0.25)); g.addColorStop(1, U.hexA(P.glow, 0)); f.fillStyle = g; f.fillRect(gx - 22, gy - 22, 44, 44); } }); }
      for (let i = 0; i < 10; i++) { const x = R() * 960, len = 60 + R() * 180; f.strokeStyle = U.hexA(P.far, 0.9); f.lineWidth = 2 + R() * 2; f.beginPath(); f.moveTo(x, 0); f.quadraticCurveTo(x + 20, len * 0.6, x - 12, len); f.stroke(); }
      for (let i = 0; i < 6; i++) { const x = 60 + i * 165 + R() * 40, h = 150 + R() * 140, cw = 150 + R() * 110; at(m, x, () => { shroomSil(m, 0, 560, h, cw, P.mid); const g = m.createRadialGradient(0, 560 - h + 18, 0, 0, 560 - h + 18, cw * 0.5); g.addColorStop(0, U.hexA(P.top, 0.22)); g.addColorStop(1, U.hexA(P.top, 0)); m.fillStyle = g; m.beginPath(); m.ellipse(0, 560 - h + 16, cw * 0.44, 22, 0, 0, TAU); m.fill(); }); }
      for (let i = 0; i < 8; i++) { const x = 40 + i * 128 + R() * 40, dir = i % 2 ? 1 : -1; m.strokeStyle = P.mid; m.lineWidth = 7; m.lineCap = 'round'; for (let k = 0; k < 3; k++) { m.beginPath(); m.moveTo(x, 545); m.quadraticCurveTo(x + dir * 40, 470 - k * 20, x + dir * (70 + k * 28), 390 - k * 40); m.stroke(); } }
      for (let i = 0; i < 22; i++) { const x = R() * 960, y = 80 + R() * 380, r = 12 + R() * 16; const g = m.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, U.hexA(P.glow, 0.32)); g.addColorStop(1, U.hexA(P.glow, 0)); m.fillStyle = g; m.fillRect(x - r, y - r, r * 2, r * 2); }
    } else if (id === 'forge') {
      for (let i = 0; i < 6; i++) { const x = i * 165 + R() * 60, w = 46 + R() * 34, h = 170 + R() * 190; f.fillStyle = P.far; f.fillRect(x - w / 2, 540 - h, w, h); f.fillRect(x - w * 0.62, 540 - h - 12, w * 1.24, 14); const g = f.createRadialGradient(x, 540 - h - 26, 0, x, 540 - h - 26, 48); g.addColorStop(0, U.hexA(P.accent, 0.4)); g.addColorStop(1, U.hexA(P.accent, 0)); f.fillStyle = g; f.fillRect(x - 50, 540 - h - 76, 100, 100); }
      f.fillStyle = P.far; f.fillRect(0, 176, 960, 16); f.fillRect(0, 232, 960, 10);
      for (let i = 0; i < 5; i++) { const x = R() * 960, y = 150 + R() * 250, r = 50 + R() * 70; f.fillStyle = P.far; gearPath(f, x, y, r, 12, r * 0.3); }
      for (let i = 0; i < 3; i++) { const x = 130 + i * 330, r = 88 + R() * 54; at(m, x, () => { m.fillStyle = P.mid; gearPath(m, 0, 330 + R() * 60, r, 14, r * 0.32); m.strokeStyle = U.hexA(P.rockLt, 0.16); m.lineWidth = 4; m.beginPath(); m.arc(0, 330, r * 0.62, 0, TAU); m.stroke(); }); }
      m.fillStyle = P.mid; m.fillRect(0, 120, 960, 26); m.fillStyle = U.hexA(P.rockLt, 0.12); m.fillRect(0, 122, 960, 3); for (let i = 0; i < 16; i++) { m.fillStyle = P.mid; m.fillRect(i * 64 - 6, 110, 12, 44); }
      const g = m.createLinearGradient(0, 500, 0, 540); g.addColorStop(0, U.hexA(P.accent, 0)); g.addColorStop(1, U.hexA(P.accent, 0.4)); m.fillStyle = g; m.fillRect(0, 470, 960, 70);
    } else if (id === 'tarn') {
      const g0 = f.createRadialGradient(480, 420, 20, 480, 420, 520); g0.addColorStop(0, U.hexA(P.glow, 0.18)); g0.addColorStop(1, U.hexA(P.glow, 0)); f.fillStyle = g0; f.fillRect(0, 0, 960, 540);
      for (let i = 0; i < 11; i++) { const x = i * 90 + R() * 50, h = 110 + R() * 230, w = 26 + R() * 44; at(f, x, () => { f.fillStyle = P.far; f.beginPath(); f.moveTo(0, 540); f.lineTo(-w * 0.5, 540 - h * 0.3); f.lineTo(-w * 0.16, 540 - h); f.lineTo(w * 0.28, 540 - h * 0.86); f.lineTo(w * 0.5, 540 - h * 0.1); f.lineTo(w * 0.36, 540); f.fill(); f.fillStyle = U.hexA(P.rockLt, 0.14); f.beginPath(); f.moveTo(0, 540); f.lineTo(-w * 0.16, 540 - h); f.lineTo(w * 0.28, 540 - h * 0.86); f.lineTo(w * 0.1, 540); f.fill(); const gg = f.createRadialGradient(w * 0.05, 540 - h, 0, w * 0.05, 540 - h, 42); gg.addColorStop(0, U.hexA(P.glow, 0.3)); gg.addColorStop(1, U.hexA(P.glow, 0)); f.fillStyle = gg; f.fillRect(-40, 540 - h - 42, 90, 90); }); }
      for (let i = 0; i < 16; i++) { const x = R() * 960, h = 30 + R() * 100, w = 10 + R() * 22; f.fillStyle = P.far; f.beginPath(); f.moveTo(x - w / 2, 0); f.lineTo(x, h); f.lineTo(x + w / 2, 0); f.fill(); }
      for (let i = 0; i < 6; i++) { const x = 70 + i * 165 + R() * 40; at(m, x, () => { for (let k = 0; k < 4; k++) { const h = 90 + R() * 150, w = 26 + R() * 26, tilt = (R() - 0.5) * 40; m.fillStyle = P.mid; m.beginPath(); m.moveTo(k * 26 - 40, 540); m.lineTo(k * 26 - 40 + tilt * 0.3, 540 - h * 0.6); m.lineTo(k * 26 - 40 + tilt, 540 - h); m.lineTo(k * 26 - 40 + tilt + w * 0.7, 540 - h * 0.55); m.lineTo(k * 26 - 40 + w, 540); m.fill(); m.strokeStyle = U.hexA(P.top, 0.2); m.lineWidth = 2; m.beginPath(); m.moveTo(k * 26 - 40 + tilt, 540 - h); m.lineTo(k * 26 - 40 + tilt + w * 0.7, 540 - h * 0.55); m.stroke(); } }); }
      for (let i = 0; i < 16; i++) { const x = R() * 960, y = 60 + R() * 360, r = 10 + R() * 14; const g = m.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, U.hexA(P.glow, 0.3)); g.addColorStop(1, U.hexA(P.glow, 0)); m.fillStyle = g; m.fillRect(x - r, y - r, r * 2, r * 2); }
    } else {
      // belfry: luminous windows, bells, pillars
      for (let i = 0; i < 4; i++) at(f, 90 + i * 250, () => {
        const w = 84, h = 250, x = 0, y = 96;
        f.fillStyle = U.hexA(P.glow, 0.1); f.beginPath(); f.moveTo(x - w / 2, y + h); f.lineTo(x - w / 2, y + w / 2); f.quadraticCurveTo(x, y - w * 0.3, x + w / 2, y + w / 2); f.lineTo(x + w / 2, y + h); f.closePath(); f.fill();
        f.strokeStyle = P.far; f.lineWidth = 8; f.stroke();
        f.strokeStyle = U.hexA(P.far, 0.9); f.lineWidth = 3; f.beginPath(); f.moveTo(x, y + 10); f.lineTo(x, y + h); f.moveTo(x - w / 2, y + h * 0.55); f.lineTo(x + w / 2, y + h * 0.55); f.stroke();
        f.beginPath(); f.arc(x, y + 58, 24, 0, TAU); f.stroke();
        const beam = f.createLinearGradient(0, y + h, 0, 540); beam.addColorStop(0, U.hexA(P.glow, 0.12)); beam.addColorStop(1, U.hexA(P.glow, 0)); f.fillStyle = beam; f.beginPath(); f.moveTo(x - w / 2, y + h); f.lineTo(x + w / 2, y + h); f.lineTo(x + 120, 540); f.lineTo(x - 120, 540); f.fill();
      });
      for (let i = 0; i < 5; i++) { const x = 60 + i * 200 + R() * 50, len = 40 + R() * 110, w = 54 + R() * 40, h = w * 1.05; f.strokeStyle = P.far; f.lineWidth = 3; f.beginPath(); f.moveTo(x, 0); f.lineTo(x, len); f.stroke(); f.fillStyle = P.far; bellPath(f, x, len, w, h); const g = f.createRadialGradient(x, len + h * 0.5, 0, x, len + h * 0.5, w * 1.4); g.addColorStop(0, U.hexA(P.accent, 0.16)); g.addColorStop(1, U.hexA(P.accent, 0)); f.fillStyle = g; f.fillRect(x - w * 1.5, len - 20, w * 3, w * 2.6); }
      for (let i = 0; i < 4; i++) at(m, 60 + i * 280, () => { m.fillStyle = P.mid; m.fillRect(-26, 60, 52, 480); m.beginPath(); m.moveTo(-40, 60); m.lineTo(0, 8); m.lineTo(40, 60); m.fill(); m.fillRect(-36, 300, 72, 14); m.fillStyle = U.hexA(P.rockLt, 0.1); m.fillRect(-26, 70, 5, 470); });
      for (let i = 0; i < 2; i++) { const x = 190 + i * 470, len = 40, w = 96, h = 108; m.strokeStyle = P.mid; m.lineWidth = 5; m.beginPath(); m.moveTo(x, 0); m.lineTo(x, len); m.stroke(); m.fillStyle = P.mid; bellPath(m, x, len, w, h); }
    }
    return { far, mid };
  }

  A.getZone = function (id) { return zoneCache[id] || (zoneCache[id] = buildZone(id)); };

  A.drawBackground = function (ctx, zoneId, cam, t) {
    const z = A.getZone(zoneId), P = TLE.ZONES[zoneId].pal;
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, P.skyTop); g.addColorStop(0.55, P.skyBot); g.addColorStop(1, U.mixHex(P.skyBot, P.fog, 0.55));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    A.glow(ctx, 480 - (cam.x - 400) * 0.05, 310 - cam.y * 0.06, 430, P.glow, 0.1);
    const fx = -U.wrap(cam.x * 0.14, 960), fy = -cam.y * 0.05;
    ctx.drawImage(z.far, fx, fy); ctx.drawImage(z.far, fx + 960, fy); if (fx > 0.5) ctx.drawImage(z.far, fx - 960, fy);
    const mx = -U.wrap(cam.x * 0.32, 960), my = -cam.y * 0.11 - 8;
    ctx.drawImage(z.mid, mx, my); ctx.drawImage(z.mid, mx + 960, my); if (mx > 0.5) ctx.drawImage(z.mid, mx - 960, my);
    // drifting light shafts
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const x = 180 + i * 300 + Math.sin(t * 0.13 + i * 2) * 60 - cam.x * 0.08, w = 70 + i * 22;
      const lg = ctx.createLinearGradient(0, 0, 0, 520); lg.addColorStop(0, U.hexA(P.glow, 0.075)); lg.addColorStop(1, U.hexA(P.glow, 0));
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w - 150, 540); ctx.lineTo(x - 150, 540); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // ---- kingdom flourishes (parallax screen-space dressing; layouts unchanged) ----
    ctx.save();
    if (zoneId === 'vault') {
      // glowing rune circles drifting on the far wall
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const rx = U.wrap(i * 300 - cam.x * 0.22 + 120, 1080) - 60, ry = 150 + (i % 2) * 130 + Math.sin(t * 0.4 + i * 2) * 6;
        const a = 0.16 + 0.1 * Math.sin(t * 1.6 + i * 1.7);
        ctx.strokeStyle = U.hexA('#8fe6ff', a); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rx, ry, 26 + (i % 3) * 6, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, ry, 17, 0, TAU); ctx.stroke();
        for (let k = 0; k < 6; k++) { const aa = k * TAU / 6 + t * 0.2 + i; ctx.beginPath(); ctx.moveTo(rx + Math.cos(aa) * 17, ry + Math.sin(aa) * 17); ctx.lineTo(rx + Math.cos(aa) * 26, ry + Math.sin(aa) * 26); ctx.stroke(); }
      }
    } else if (zoneId === 'grove') {
      // falling leaves + drifting spores
      for (let i = 0; i < 20; i++) {
        const yy = ((i * 67 + t * (26 + (i % 4) * 7)) % 560) - 10;
        const xx = (i * 149 + Math.sin(t * 1.4 + i * 2.2) * 26 + t * 9) % 1000 - 20;
        ctx.globalAlpha = 0.5; ctx.fillStyle = i % 3 ? '#7dff9a' : '#d8ffb0';
        ctx.save(); ctx.translate(xx, yy); ctx.rotate(t * 2 + i); ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 2.1, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (zoneId === 'tarn') {
      // waterfall streaks + rising bubble sparkle
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const wx = U.wrap(i * 230 - cam.x * 0.3 + 60, 1050) - 45;
        const grd = ctx.createLinearGradient(0, 0, 0, 540);
        grd.addColorStop(0, 'rgba(150,220,255,0)'); grd.addColorStop(0.3, `rgba(150,220,255,${0.10 + 0.04 * Math.sin(t * 2 + i)})`); grd.addColorStop(1, 'rgba(150,220,255,0.12)');
        ctx.fillStyle = grd; ctx.fillRect(wx, 0, 15 + (i % 3) * 6, 540);
        ctx.fillStyle = 'rgba(220,248,255,.5)';
        for (let k = 0; k < 3; k++) { const yy = (t * 160 + i * 90 + k * 170) % 540; ctx.beginPath(); ctx.arc(wx + 8 + Math.sin(t * 3 + k + i) * 3, yy, 1.6, 0, TAU); ctx.fill(); }
      }
    } else if (zoneId === 'forge') {
      // heat glow breathing from below + rising embers
      const hg = ctx.createLinearGradient(0, 380, 0, 540);
      hg.addColorStop(0, 'rgba(255,110,40,0)'); hg.addColorStop(1, `rgba(255,110,40,${0.14 + 0.05 * Math.sin(t * 1.7)})`);
      ctx.fillStyle = hg; ctx.fillRect(0, 380, 960, 160);
      for (let i = 0; i < 16; i++) {
        const yy = 540 - ((t * (34 + (i % 5) * 9) + i * 83) % 300);
        const xx = (i * 173 + Math.sin(t * 2 + i * 3) * 14) % 980 - 10;
        ctx.globalAlpha = 0.5 * (yy / 540); ctx.fillStyle = i % 2 ? '#ffb347' : '#ff7a30';
        ctx.beginPath(); ctx.arc(xx, yy, 1.5 + (i % 3) * 0.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (zoneId === 'belfry') {
      // black crystal clusters + violet motes
      ctx.fillStyle = 'rgba(16,10,30,.85)';
      for (let i = 0; i < 6; i++) {
        const bx = U.wrap(i * 210 - cam.x * 0.38 + 40, 1120) - 80;
        const bh = 60 + (i % 3) * 34;
        ctx.beginPath(); ctx.moveTo(bx, 540); ctx.lineTo(bx + 12, 540 - bh); ctx.lineTo(bx + 26, 540 - bh * 0.4); ctx.lineTo(bx + 38, 540); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(181,140,255,${0.25 + 0.15 * Math.sin(t * 2 + i * 2)})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(bx + 12, 540 - bh); ctx.lineTo(bx + 18, 540 - bh * 0.45); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const xx = (i * 211 + t * 7) % 980 - 10, yy = 140 + (i * 71) % 330 + Math.sin(t * 1.2 + i * 2) * 8;
        ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 2.4 + i * 3); ctx.fillStyle = '#c09cff';
        ctx.beginPath(); ctx.arc(xx, yy, 1.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  A.drawForeground = function (ctx, zoneId, cam, t, dark) {
    const P = TLE.ZONES[zoneId].pal;
    const dr = dark === undefined ? TLE.ZONES[zoneId].dark : dark;
    const g = ctx.createRadialGradient(480, 280, 150, 480, 280, 620);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.62, `rgba(3,5,12,${dr * 0.42})`); g.addColorStop(1, `rgba(2,3,8,${0.55 + dr * 0.6})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    const fg = ctx.createLinearGradient(0, 430, 0, 540);
    fg.addColorStop(0, U.hexA(P.fog, 0)); fg.addColorStop(1, U.hexA(P.fog, 0.55));
    ctx.fillStyle = fg; ctx.fillRect(0, 430, 960, 110);
  };

  // ---------------- Terrain prerender ----------------
  function isSolidTile(room, tx, ty) { const t = TLE.roomTile(room, tx, ty); return t === 1 || t === 7; }

  function drawBlock(g, room, tx, ty, P, deco, R) {
    const x = tx * TS, y = ty * TS, T = TLE.roomTile;
    const up = isSolidTile(room, tx, ty - 1), left = isSolidTile(room, tx - 1, ty), right = isSolidTile(room, tx + 1, ty), down = isSolidTile(room, tx, ty + 1);
    const gr = g.createLinearGradient(0, y, 0, y + TS);
    gr.addColorStop(0, up ? P.rock : U.mixHex(P.rock, P.rockLt, 0.28)); gr.addColorStop(1, P.rockDk);
    g.fillStyle = gr; g.fillRect(x, y, TS, TS);
    // texture
    if (R() < 0.62) { g.fillStyle = U.hexA(P.rockLt, 0.13); g.fillRect(x + R() * 22 + 3, y + R() * 22 + 3, 3 + R() * 8, 2 + R() * 3); }
    if (R() < 0.4) { g.fillStyle = U.hexA(P.edge, 0.28); g.fillRect(x + 2, y + 6 + R() * 18, TS - 4, 1.5); }
    if (deco === 'gear' || deco === 'bell') { // masonry seams
      g.strokeStyle = U.hexA(P.edge, 0.35); g.lineWidth = 1;
      if (!left) { g.beginPath(); g.moveTo(x + 0.5, y); g.lineTo(x + 0.5, y + TS); g.stroke(); }
      g.beginPath(); g.moveTo(x, y + (tx % 2 ? 16 : 8) + 0.5); g.lineTo(x + TS, y + (tx % 2 ? 16 : 8) + 0.5); g.stroke();
    }
    if (!left) { g.fillStyle = P.edge; g.fillRect(x, y, 2.5, TS); g.fillStyle = U.hexA(P.rockLt, 0.22); g.fillRect(x + 2.5, y, 1.5, TS); }
    if (!right) { g.fillStyle = P.edge; g.fillRect(x + TS - 2.5, y, 2.5, TS); g.fillStyle = U.hexA(P.rockLt, 0.18); g.fillRect(x + TS - 4, y, 1.5, TS); }
    if (!up) {
      const tg = g.createLinearGradient(0, y - 6, 0, y + 12);
      tg.addColorStop(0, P.topLt); tg.addColorStop(0.28, P.top); tg.addColorStop(1, U.hexA(P.top, 0));
      g.fillStyle = tg; g.fillRect(x + (left ? 0 : 2), y - 3, TS - (left ? 0 : 2) - (right ? 0 : 2), 15);
      g.fillStyle = U.hexA(P.topLt, 0.85); g.fillRect(x, y, TS, 2);
      // soft bumps
      for (let k = 0; k < 3; k++) { g.fillStyle = U.hexA(P.top, 0.55); g.beginPath(); g.arc(x + 5 + R() * 22, y + 1, 2 + R() * 2.5, Math.PI, 0); g.fill(); }
      const h = R();
      const cx = x + 8 + R() * 16, cy = y;
      if (deco === 'mushroom') {
        if (h < 0.26) {
          const n = 1 + ((R() * 2) | 0);
          for (let k = 0; k < n; k++) {
            const mx = cx + (k - (n - 1) / 2) * 9, mh = 6 + R() * 8, mw = 7 + R() * 7, col = k % 2 ? P.topLt : (R() < 0.3 ? '#ff9fd0' : P.top);
            g.fillStyle = '#d8efe6'; g.fillRect(mx - 1.2, cy - mh, 2.4, mh);
            g.fillStyle = col; g.beginPath(); g.ellipse(mx, cy - mh, mw, mw * 0.62, 0, Math.PI, 0); g.fill();
            g.fillStyle = U.hexA('#ffffff', 0.45); g.beginPath(); g.arc(mx - mw * 0.3, cy - mh - mw * 0.35, 1.4, 0, TAU); g.fill();
          }
        }
      } else if (deco === 'crystal') {
        if (h < 0.3) {
          const n = 1 + ((R() * 3) | 0);
          for (let k = 0; k < n; k++) {
            const mx = cx + (k - (n - 1) / 2) * 7, mh = 8 + R() * 12, mw = 3 + R() * 3;
            g.fillStyle = k % 2 ? P.top : P.accent; g.beginPath(); g.moveTo(mx - mw, cy + 1); g.lineTo(mx - mw * 0.3, cy - mh * 0.6); g.lineTo(mx, cy - mh); g.lineTo(mx + mw * 0.4, cy - mh * 0.55); g.lineTo(mx + mw, cy + 1); g.fill();
            g.fillStyle = U.hexA('#ffffff', 0.45); g.beginPath(); g.moveTo(mx - mw * 0.3, cy - mh * 0.6); g.lineTo(mx, cy - mh); g.lineTo(mx, cy + 1); g.lineTo(mx - mw * 0.2, cy + 1); g.fill();
          }
        }
      } else if (deco === 'lantern') {
        if (h < 0.16) {
          g.fillStyle = '#141a2a'; g.fillRect(cx - 1.5, cy - 22, 3, 22); g.fillRect(cx - 5, cy - 4, 10, 4);
          g.fillStyle = P.accent; g.beginPath(); g.moveTo(cx - 5, cy - 22); g.lineTo(cx + 5, cy - 22); g.lineTo(cx + 3.5, cy - 31); g.lineTo(cx - 3.5, cy - 31); g.fill();
          g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(cx, cy - 26, 2.6, 0, TAU); g.fill();
          g.fillStyle = '#141a2a'; g.fillRect(cx - 5, cy - 33, 10, 2.5);
        }
      } else if (deco === 'gear') {
        if (h < 0.3) { g.fillStyle = U.hexA(P.edge, 0.55); for (let k = 0; k < 3; k++) g.fillRect(x + 6 + k * 9, y + 3, 3, 3); }
        if (h > 0.72) { g.strokeStyle = U.hexA(P.accent, 0.5); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 6, y + 8); g.lineTo(x + 12, y + 15); g.lineTo(x + 9, y + 22); g.stroke(); }
      } else if (deco === 'bell') {
        if (h < 0.2) { g.fillStyle = P.top; g.beginPath(); g.moveTo(cx - 4, cy); g.lineTo(cx, cy - 10); g.lineTo(cx + 4, cy); g.fill(); g.fillStyle = P.topLt; g.beginPath(); g.arc(cx, cy - 10, 2, 0, TAU); g.fill(); }
      }
    }
    if (!down) {
      const h = R(), bx = x + 6 + R() * 20;
      g.fillStyle = P.edge; g.fillRect(x + (left ? 0 : 2), y + TS - 2.5, TS, 2.5);
      if (deco === 'mushroom' && h < 0.25) { g.strokeStyle = U.hexA(P.top, 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(bx, y + TS); g.quadraticCurveTo(bx + 5, y + TS + 12, bx - 2, y + TS + 16 + R() * 14); g.stroke(); }
      else if (deco === 'crystal' && h < 0.28) { const l = 8 + R() * 14; g.fillStyle = P.top; g.beginPath(); g.moveTo(bx - 4, y + TS); g.lineTo(bx, y + TS + l); g.lineTo(bx + 4, y + TS); g.fill(); }
      else if (deco === 'lantern' && h < 0.16) { g.strokeStyle = '#141a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(bx, y + TS); g.lineTo(bx, y + TS + 12 + R() * 14); g.stroke(); }
      else if (deco === 'bell' && h < 0.3) { const l = 12 + R() * 22; g.strokeStyle = U.hexA(P.mid, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(bx, y + TS); g.lineTo(bx, y + TS + l); g.stroke(); g.fillStyle = P.top; bellPath(g, bx, y + TS + l, 12, 13); }
      else if (deco === 'gear' && h < 0.2) { g.fillStyle = U.hexA(P.rockLt, 0.4); g.fillRect(x + 3, y + TS - 7, TS - 6, 4); }
    }
  }

  A.buildTerrain = function (room) {
    if (terrainCache.has(room.id)) return terrainCache.get(room.id);
    const P = TLE.ZONES[room.zone].pal, deco = P.deco, W = room.w * TS, H = room.h * TS;
    const c = mk(W, H), g = c.getContext('2d');
    const R = TLE.rng(room.w * 7919 + room.h * 104729 + room.id.charCodeAt(0) * 31 + room.id.length * 17);
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) if (room.tiles[ty][tx] === 1) drawBlock(g, room, tx, ty, P, deco, R);
    // one-way platforms
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      if (room.tiles[ty][tx] !== 2) continue;
      const x = tx * TS, y = ty * TS, l = TLE.roomTile(room, tx - 1, ty) === 2, r = TLE.roomTile(room, tx + 1, ty) === 2;
      g.fillStyle = P.edge; g.beginPath(); g.moveTo(x + (l ? 0 : 3), y); g.lineTo(x + TS, y); g.lineTo(x + TS, y + 11); g.lineTo(x + (l ? 0 : 5), y + 11); g.closePath(); g.fill();
      g.fillStyle = U.mixHex(P.rock, P.rockDk, 0.3); g.fillRect(x + (l ? 0 : 3), y + 2.5, TS - (l ? 0 : 3) - (r ? 0 : 0), 6.5);
      g.fillStyle = P.top; g.fillRect(x + (l ? 0 : 3), y, TS - (l ? 0 : 3) - (r ? 0 : 3), 3);
      g.fillStyle = P.topLt; g.fillRect(x + (l ? 0 : 4), y, TS - (l ? 0 : 4) - (r ? 0 : 4), 1.2);
      if (!l) { g.fillStyle = P.top; g.beginPath(); g.arc(x + 4, y + 3, 3.5, 0, TAU); g.fill(); }
      if (!r) { g.fillStyle = P.top; g.beginPath(); g.arc(x + TS - 4, y + 3, 3.5, 0, TAU); g.fill(); }
      if (R() < 0.35) { g.strokeStyle = U.hexA(P.top, 0.6); g.lineWidth = 2; const vx = x + 8 + R() * 16; g.beginPath(); g.moveTo(vx, y + 11); g.quadraticCurveTo(vx + 4, y + 22, vx - 2, y + 26 + R() * 10); g.stroke(); }
    }
    terrainCache.set(room.id, c);
    if (terrainCache.size > MAX_CACHE) { const k = terrainCache.keys().next().value; terrainCache.delete(k); }
    return c;
  };

  // ---------------- Dynamic tiles ----------------
  A.drawTiles = function (ctx, room, t, broken, view) {
    const P = TLE.ZONES[room.zone].pal;
    const tx0 = Math.max(0, Math.floor(view.x0 / TS)), tx1 = Math.min(room.w - 1, Math.ceil(view.x1 / TS));
    const ty0 = Math.max(0, Math.floor(view.y0 / TS)), ty1 = Math.min(room.h - 1, Math.ceil(view.y1 / TS));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const c = room.tiles[ty][tx]; if (c < 2) continue;
      const x = tx * TS, y = ty * TS;
      if (c === 5) { // water
        const top = TLE.roomTile(room, tx, ty - 1) !== 5;
        const gr = ctx.createLinearGradient(0, y, 0, y + TS); gr.addColorStop(0, U.hexA(P.waterLt, 0.5)); gr.addColorStop(1, U.hexA(P.water, 0.85));
        ctx.fillStyle = gr; ctx.fillRect(x, y, TS, TS);
        if (top) {
          ctx.strokeStyle = U.hexA(P.waterLt, 0.85); ctx.lineWidth = 2; ctx.beginPath();
          for (let k = 0; k <= TS; k += 4) { const yy = y + 2 + Math.sin(t * 2.2 + (x + k) * 0.07) * 2.2; if (k === 0) ctx.moveTo(x + k, yy); else ctx.lineTo(x + k, yy); }
          ctx.stroke(); ctx.fillStyle = U.hexA('#ffffff', 0.22 + 0.12 * Math.sin(t * 2 + x)); ctx.fillRect(x + 6 + (tx % 3) * 5, y + 8, 10, 2);
        }
      } else if (c === 4) { // lava
        const gr = ctx.createLinearGradient(0, y, 0, y + TS); gr.addColorStop(0, '#ffe07a'); gr.addColorStop(0.35, '#ff7a20'); gr.addColorStop(1, '#7a1a0a');
        ctx.fillStyle = gr; ctx.fillRect(x, y, TS, TS);
        ctx.strokeStyle = 'rgba(255,240,180,.8)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let k = 0; k <= TS; k += 4) { const yy = y + 3 + Math.sin(t * 2.6 + (x + k) * 0.09) * 2; if (k === 0) ctx.moveTo(x + k, yy); else ctx.lineTo(x + k, yy); }
        ctx.stroke();
        const bp = (t * 0.7 + TLE.hash(tx, ty, 3)) % 1; ctx.fillStyle = 'rgba(255,230,150,.8)'; ctx.beginPath(); ctx.arc(x + 8 + TLE.hash(tx, ty, 5) * 16, y + 18 - bp * 10, 1.5 + bp * 2.5, 0, TAU); ctx.fill();
        A.glow(ctx, x + 16, y + 6, 56, '#ff8a30', 0.32 + 0.08 * Math.sin(t * 3 + tx));
      } else if (c === 3) { // spikes
        ctx.fillStyle = '#1a1e2c'; ctx.fillRect(x, y + TS - 5, TS, 5);
        for (let k = 0; k < 4; k++) {
          const sx = x + k * 8 + 4, tip = 3 + (k % 2) * 3;
          const sg = ctx.createLinearGradient(sx - 4, 0, sx + 4, 0); sg.addColorStop(0, '#9fb2cc'); sg.addColorStop(0.5, '#e9f3ff'); sg.addColorStop(1, '#3c4a66');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(sx - 4, y + TS - 4); ctx.lineTo(sx, y + tip); ctx.lineTo(sx + 4, y + TS - 4); ctx.closePath(); ctx.fill();
        }
      } else if (c === 6) { // veil
        const gr = ctx.createLinearGradient(x, y, x + TS, y + TS); gr.addColorStop(0, U.hexA('#1a0a3a', 0.88)); gr.addColorStop(0.5, U.hexA('#4a1c86', 0.6 + 0.1 * Math.sin(t * 2 + ty))); gr.addColorStop(1, U.hexA('#12061f', 0.9));
        ctx.fillStyle = gr; ctx.fillRect(x - 2, y, TS + 4, TS);
        ctx.strokeStyle = U.hexA('#d59bff', 0.4); ctx.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let yy = 0; yy <= TS; yy += 4) { const xx = x + 6 + k * 10 + Math.sin((y + yy) * 0.08 + t * 2.4 + k * 2 + ty) * 4; if (yy === 0) ctx.moveTo(xx, y + yy); else ctx.lineTo(xx, y + yy); } ctx.stroke(); }
        A.glow(ctx, x + 16, y + 16, 40, '#a45cff', 0.16 + 0.06 * Math.sin(t * 3 + tx));
      } else if (c === 7) { // cracked wall
        const key = room.id + ':' + tx + ',' + ty; if (broken && broken[key]) continue;
        const gr = ctx.createLinearGradient(0, y, 0, y + TS); gr.addColorStop(0, U.mixHex(P.rock, P.rockLt, 0.35)); gr.addColorStop(1, P.rockDk);
        ctx.fillStyle = gr; ctx.fillRect(x, y, TS, TS);
        ctx.strokeStyle = P.edge; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x + 21, y); ctx.lineTo(x + 13, y + 11); ctx.lineTo(x + 19, y + 19); ctx.lineTo(x + 9, y + 32); ctx.moveTo(x + 13, y + 11); ctx.lineTo(x + 3, y + 15); ctx.moveTo(x + 19, y + 19); ctx.lineTo(x + 30, y + 23); ctx.stroke();
        ctx.strokeStyle = U.hexA(P.glow, 0.45 + 0.25 * Math.sin(t * 3 + tx + ty)); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x + 21, y); ctx.lineTo(x + 13, y + 11); ctx.lineTo(x + 19, y + 19); ctx.lineTo(x + 9, y + 32); ctx.stroke();
      }
    }
  };

  A.drawExits = function (ctx, room, t) {
    const exits = room.exits || [];
    for (let i = 0; i < exits.length; i++) {
      const e = exits[i], cx = (e.x + e.w / 2) * TS, cy = (e.y + e.h / 2) * TS, pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.7);
      const g = ctx.createLinearGradient(0, cy - 52, 0, cy + 40);
      g.addColorStop(0, 'rgba(255,236,190,0)'); g.addColorStop(0.5, `rgba(255,236,190,${0.07 + 0.05 * pulse})`); g.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(cx - e.w * 14, cy - 52, e.w * 28, 94);
      A.glow(ctx, cx, cy, 20 + pulse * 8, '#ffe3a0', 0.22 + 0.12 * pulse);
      ctx.fillStyle = `rgba(255,238,200,${0.5 + 0.3 * pulse})`;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy - 4); ctx.lineTo(cx, cy + 2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  };
})();
