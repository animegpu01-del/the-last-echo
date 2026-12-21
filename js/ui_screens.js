/* The Last Echo — UI screens: satchel/charms, map, shop, ending, credits, master draw */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, I = TLE.Input, TAU = Math.PI * 2, H = TLE.UIH;
  const rr = H.rr, font = H.font, label = H.label, glowText = H.glowText, wrap = H.wrap, panel = H.panel, bgDim = H.bgDim, caret = H.caret, GOLD = H.GOLD, PALE = H.PALE, DIM = H.DIM, CYAN = H.CYAN, RED = H.RED;
  const P = TLE.UI.prototype;

  function closeToPlay(g) { g.state = 'playing'; TLE.Audio.sfx('uiBack'); g.applyTouchMode(); }

  // ================= INVENTORY / SATCHEL =================
  P.updateInventory = function (dt) {
    const g = this.game, S = g.save, charms = S.charms || [];
    if (this.clickHot()) return;
    const cols = 2, n = charms.length;
    if (!this.invSel && this.invSel !== 0) this.invSel = 0;
    if (this.invSel >= n) this.invSel = Math.max(0, n - 1);
    if (I.pressed('right')) { if (this.invSel + 1 < n) { this.invSel++; TLE.Audio.sfx('uiMove'); } }
    if (I.pressed('left')) { if (this.invSel - 1 >= 0) { this.invSel--; TLE.Audio.sfx('uiMove'); } }
    if (I.pressed('down')) { if (this.invSel + cols < n) { this.invSel += cols; TLE.Audio.sfx('uiMove'); } }
    if (I.pressed('up')) { if (this.invSel - cols >= 0) { this.invSel -= cols; TLE.Audio.sfx('uiMove'); } }
    if (I.pressed('confirm')) this.toggleCharm(this.invSel);
    if (I.pressed('cancel') || I.pressed('pause')) closeToPlay(g);
  };
  P.toggleCharm = function (idx) {
    const g = this.game, S = g.save, id = (S.charms || [])[idx]; if (!id) return;
    const eq = S.equip || (S.equip = []);
    const at = eq.indexOf(id), ch = TLE.CHARMS[id];
    if (at >= 0) { eq.splice(at, 1); this.invMsg = ch.name + ' set aside.'; TLE.Audio.sfx('uiBack', { vol: 0.6 }); }
    else if (eq.length >= 2) { this.invMsg = 'Only two charms may be worn. Set one aside first.'; TLE.Audio.sfx('deny'); this.invMsgT = 2.4; return; }
    else { eq.push(id); this.invMsg = ch.name + ' resonates with you.'; TLE.Audio.sfx('uiConfirm', { vol: 0.7 }); }
    this.invMsgT = 2.4; g.applyCharms(); g.saveGame();
  };
  P.drawInventory = function (c) {
    const g = this.game, S = g.save, t = this.t, charms = S.charms || [], eq = S.equip || [];
    this.hot = [];
    panel(c, 96, 42, 768, 456, 0.9);
    glowText(c, 'Wren’s Satchel', 132, 90, 28, '#fff1c9', 'rgba(255,190,90,.4)', 'left', '700');
    // ---- left column: stats ----
    let y = 122;
    const stat = (k, v) => { label(c, k, 132, y, 14, DIM); label(c, v, 368, y, 14, PALE, 'right', '700'); y += 22; };
    stat('Resonance pips', S.hp + ' / ' + g.maxHp()); stat('Echo', Math.floor(S.echo) + ' / ' + S.maxEcho); stat('Lumens', String(S.lumens || 0));
    stat('Relics', (S.relics || []).length + ' / ' + TLE.RELICS.length); stat('Charms found', charms.length + ' / ' + Object.keys(TLE.CHARMS).length);
    stat('Bosses felled', (S.stats.bosses || 0) + ' / 4');
    c.strokeStyle = 'rgba(242,198,109,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(132, y - 4); c.lineTo(368, y - 4); c.stroke(); y += 14;
    label(c, 'ABILITIES', 132, y, 12, GOLD, 'left', '700'); y += 20;
    for (const id of ['dash', 'breaker', 'wave', 'djump']) {
      const ab = TLE.ABILITIES[id], has = !!S.abilities[id];
      c.save(); c.globalAlpha = has ? 1 : 0.32; c.fillStyle = has ? ab.color : '#5a6480'; c.beginPath(); c.arc(142, y - 4, 5, 0, TAU); c.fill(); c.restore();
      label(c, has ? ab.name : '· · ·', 157, y, 13.5, has ? '#dfe6f5' : 'rgba(140,152,180,.5)', 'left', '700');
      if (has) label(c, ab.short || ab.desc.split('.')[0], 157, y + 13, 10.5, 'rgba(160,172,200,.82)', 'left', '500', 1, true);
      y += 31;
    }
    y += 1; label(c, 'KEEPSAKES', 132, y, 12, GOLD, 'left', '700'); y += 19;
    for (const kk of TLE.KEEPSAKES) { const has = (S.keepsakes || []).indexOf(kk.id) >= 0; label(c, (has ? '◆ ' : '◇ ') + (has ? kk.name : '— — —'), 136, y, 13, has ? '#e8dcc0' : 'rgba(130,142,170,.45)'); y += 18; }
    // ---- right column: charms ----
    const rx = 398, rw = 438;
    label(c, 'CHARMS  —  wear at most two', rx, 124, 12, GOLD, 'left', '700');
    // equip slots
    for (let i = 0; i < 2; i++) {
      const sx = rx + i * 218, sy = 136, id = eq[i], ch = id ? TLE.CHARMS[id] : null;
      c.save(); rr(c, sx, sy, 208, 38, 9); c.fillStyle = ch ? U.hexA(ch.color, 0.14) : 'rgba(255,255,255,.03)'; c.fill(); c.strokeStyle = ch ? U.hexA(ch.color, 0.7) : 'rgba(160,175,210,.22)'; c.lineWidth = 1.4; c.setLineDash(ch ? [] : [4, 4]); c.stroke(); c.restore();
      if (ch) { c.save(); c.translate(sx + 22, sy + 19); c.fillStyle = ch.color; c.beginPath(); c.moveTo(0, -8); c.lineTo(7, 0); c.lineTo(0, 8); c.lineTo(-7, 0); c.closePath(); c.fill(); c.restore(); label(c, ch.name, sx + 40, sy + 25, 13.5, '#f2ecdc', 'left', '700'); label(c, '✦', sx + 196, sy + 25, 13, ch.color, 'right'); }
      else label(c, 'empty charm slot', sx + 18, sy + 24, 13, 'rgba(150,162,190,.5)', 'italic', '500', 1, true);
    }
    const gy = 192, cw = 212, chh = 56;
    if (!charms.length) label(c, 'No charms yet. Seek out hidden knots and Brann’s forge.', rx, gy + 30, 15, 'rgba(160,172,200,.65)', 'italic', '500', 1, true);
    for (let i = 0; i < charms.length; i++) {
      const id = charms[i], ch = TLE.CHARMS[id], col = i % 2, row = (i / 2) | 0, x = rx + col * (cw + 8), yy = gy + row * (chh + 8), sel = i === this.invSel, on = eq.indexOf(id) >= 0;
      this.addHot(x, yy, cw, chh, () => { if (this.invSel === i) this.toggleCharm(i); else { this.invSel = i; TLE.Audio.sfx('uiMove'); } }, 'c' + i);
      c.save(); rr(c, x, yy, cw, chh, 10); c.fillStyle = sel ? 'rgba(40,50,84,.9)' : 'rgba(18,24,44,.78)'; c.fill(); c.strokeStyle = sel ? GOLD : on ? U.hexA(ch.color, 0.6) : 'rgba(150,165,200,.2)'; c.lineWidth = sel ? 2 : 1.3; c.stroke(); c.restore();
      c.save(); c.translate(x + 26, yy + chh / 2); c.fillStyle = ch.color; c.beginPath(); c.moveTo(0, -10); c.lineTo(9, 0); c.lineTo(0, 10); c.lineTo(-9, 0); c.closePath(); c.fill(); if (on) { TLE.Art.glow(c, 0, 0, 20, ch.color, 0.6); } c.restore();
      label(c, ch.name, x + 46, yy + 24, 14.5, sel || on ? '#fff3d9' : '#cfd7ea', 'left', '700');
      label(c, on ? '✦ worn' : (sel ? 'Enter — wear' : ''), x + 46, yy + 43, 11.5, on ? ch.color : 'rgba(170,182,208,.55)');
    }
    // description box
    const dy = 396, selId = charms[this.invSel], selCh = selId ? TLE.CHARMS[selId] : null;
    c.save(); rr(c, rx, dy, rw, 78, 10); c.fillStyle = 'rgba(6,10,22,.72)'; c.fill(); c.strokeStyle = 'rgba(150,165,200,.22)'; c.lineWidth = 1.2; c.stroke(); c.restore();
    if (selCh) { label(c, selCh.name, rx + 16, dy + 24, 15, selCh.color, 'left', '700'); const ls = wrap(c, selCh.desc, rw - 32, 14, '500'); for (let i = 0; i < ls.length && i < 2; i++) label(c, ls[i], rx + 16, dy + 45 + i * 19, 14, '#d7dfef', 'left', '500'); }
    if (this.invMsgT > 0) label(c, this.invMsg, rx + rw / 2, 486, 13.5, CYAN, 'center', '600', Math.min(1, this.invMsgT * 2));
    label(c, '← → ↑ ↓  select   ·   Enter  wear / set aside   ·   ESC  close', 480, 522, 12.5, 'rgba(170,182,208,.65)', 'center');
    this.addHot(806, 50, 52, 36, () => closeToPlay(g), 'close');
    label(c, '✕', 832, 74, 18, 'rgba(220,226,240,.6)', 'center');
  };

  // ================= MAP =================
  P.drawMap = function (c) {
    const g = this.game, S = g.save, t = this.t, visited = S.visited || {};
    this.hot = [];
    panel(c, 78, 34, 804, 472, 0.92);
    glowText(c, 'Map of Solmere', 118, 82, 28, '#fff1c9', 'rgba(255,190,90,.4)', 'left', '700');
    label(c, 'Rooms remembered: ' + Object.keys(visited).length + ' / ' + Object.keys(TLE.ROOM_DEFS).length, 842, 80, 13.5, DIM, 'right');
    // bounds
    let minX = 99, maxX = -99, minY = 99, maxY = -99, list = [];
    for (const id in TLE.ROOM_DEFS) { const d = TLE.ROOM_DEFS[id]; if (!visited[id]) continue; const mp = d.mapPos || [0, 0]; list.push({ id, d, mp }); minX = Math.min(minX, mp[0]); maxX = Math.max(maxX, mp[0]); minY = Math.min(minY, mp[1]); maxY = Math.max(maxY, mp[1]); }
    const gw = Math.max(1, maxX - minX + 1), gh = Math.max(1, maxY - minY + 1);
    const areaX = 118, areaY = 116, areaW = 724, areaH = 330;
    const cw = Math.min(98, (areaW - (gw - 1) * 10) / gw), ch = Math.min(64, (areaH - (gh - 1) * 10) / gh);
    const offX = areaX + (areaW - (gw * cw + (gw - 1) * 10)) / 2, offY = areaY + (areaH - (gh * ch + (gh - 1) * 10)) / 2;
    for (let i = 0; i < list.length; i++) {
      const r = list[i], z = TLE.ZONES[r.d.zone], pal = z.pal, col = r.mp[0] - minX, row = r.mp[1] - minY;
      const x = offX + col * (cw + 10), y = offY + row * (ch + 10), cur = r.id === g.room.id;
      c.save(); rr(c, x, y, cw, ch, 8); const gr = c.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, U.mixHex(pal.rock, pal.rockLt, 0.3)); gr.addColorStop(1, U.mixHex(pal.rockDk, pal.rock, 0.3)); c.fillStyle = gr; c.fill();
      c.strokeStyle = cur ? `rgba(255,225,150,${0.65 + 0.35 * Math.sin(t * 4)})` : U.hexA(pal.top, 0.45); c.lineWidth = cur ? 2.6 : 1.3; c.stroke();
      if (cur) { c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, x + cw / 2, y + ch / 2, cw * 0.8, '#ffd98a', 0.22); c.globalCompositeOperation = 'source-over'; }
      c.restore();
      const nm = r.d.name || r.id, fs = Math.min(11.5, cw / 8.2), ls = wrap(c, nm, cw - 10, fs, '700'); for (let k = 0; k < ls.length && k < 3; k++) label(c, ls[k], x + cw / 2, y + ch / 2 - (Math.min(ls.length, 3) - 1) * 6.5 + k * 13 + 4, fs, cur ? '#fff6dd' : 'rgba(232,238,250,.86)', 'center', cur ? '700' : '600');
      if (cur) { const bob = Math.sin(t * 4) * 2; c.save(); c.fillStyle = GOLD; c.beginPath(); c.moveTo(x + cw / 2, y - 8 + bob); c.lineTo(x + cw / 2 + 6, y - 1 + bob); c.lineTo(x + cw / 2, y + 6 + bob); c.lineTo(x + cw / 2 - 6, y - 1 + bob); c.closePath(); c.fill(); c.restore(); }
      if (r.d.boss && (S.flags || {})['boss_' + r.d.boss]) { c.save(); c.fillStyle = CYAN; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, rad = k % 2 ? 2.2 : 5.5; c.lineTo(x + cw - 11 + Math.cos(a) * rad, y + 11 + Math.sin(a) * rad); } c.closePath(); c.fill(); c.restore(); }
    }
    // legend
    let ly = 472; const lx0 = 120;
    label(c, '◆  You are here', lx0, ly, 12.5, GOLD); label(c, '✦  Boss felled', lx0 + 132, ly, 12.5, CYAN); label(c, 'Zones: Waking Vault · Glimmergrove · Cinderworks · Mirror Tarn · Silent Belfry', lx0 + 254, ly, 11.5, 'rgba(160,172,200,.72)');
    label(c, 'Hidden rooms do not appear until you find them.', 400, 495, 11.5, 'rgba(150,162,190,.62)', 'center', 'italic', 1, true);
    label(c, 'ESC / Tab — close', 842, 495, 12, 'rgba(176,188,214,.75)', 'right');
    this.addHot(792, 42, 56, 36, () => { TLE.Audio.sfx('uiBack'); g.state = 'playing'; g.applyTouchMode(); }, 'close');
    label(c, '✕', 820, 66, 18, 'rgba(220,226,240,.6)', 'center');
  };

  // ================= SHOP =================
  P.openShop = function (items) { const g = this.game; g.state = 'shop'; this.shopItems = items; this.shopSel = 0; this.hot = []; if (document.body.classList) document.body.classList.remove('play'); };
  P.updateShop = function () {
    const g = this.game, items = this.shopItems, n = items.length;
    if (this.clickHot()) return;
    if (I.pressed('down')) { this.shopSel = (this.shopSel + 1) % n; TLE.Audio.sfx('uiMove'); }
    if (I.pressed('up')) { this.shopSel = (this.shopSel + n - 1) % n; TLE.Audio.sfx('uiMove'); }
    if (I.pressed('confirm')) { const it = items[this.shopSel]; if (!it) return; g.buyShopItem(it); this.hot = []; }
    if (I.pressed('cancel') || I.pressed('pause')) { g.resumeFromMenu(); }
  };
  P.drawShop = function (c) {
    const g = this.game, S = g.save, t = this.t, items = this.shopItems; bgDim(c, 0.76); this.hot = [];
    panel(c, 150, 52, 660, 440, 0.92);
    glowText(c, 'Brann’s Forge', 186, 100, 30, '#ffe0b0', 'rgba(255,140,60,.55)', 'left', '700');
    label(c, '“Pick something that rings true, echo.”', 188, 124, 14, DIM, 'left', 'italic', 1, true);
    // lumens
    c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 706, 92, 22, '#ffe08a', 0.4); c.restore();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(708, 92, 5.5, 0, TAU); c.fill();
    label(c, String(S.lumens || 0), 772, 99, 21, '#fff1c9', 'right', '700');
    for (let i = 0; i < items.length; i++) {
      const it = items[i], y = 150 + i * 60, sel = i === this.shopSel;
      this.addHot(180, y, 600, 52, () => { if (this.shopSel === i) { g.buyShopItem(it); this.hot = []; } else { this.shopSel = i; TLE.Audio.sfx('uiMove'); } }, 's' + i);
      c.save(); rr(c, 180, y, 600, 52, 10); c.fillStyle = sel ? 'rgba(60,40,30,.78)' : 'rgba(16,14,22,.72)'; c.fill(); c.strokeStyle = sel ? 'rgba(255,180,100,.8)' : 'rgba(200,170,130,.18)'; c.lineWidth = sel ? 2 : 1.2; c.stroke(); c.restore();
      c.save(); c.translate(210, y + 26); c.fillStyle = it.color || GOLD; c.beginPath(); c.moveTo(0, -10); c.lineTo(9, 0); c.lineTo(0, 10); c.lineTo(-9, 0); c.closePath(); c.fill(); if (sel) TLE.Art.glow(c, 0, 0, 20, it.color || GOLD, 0.5); c.restore();
      label(c, it.name, 234, y + 23, 17, sel ? '#fff1d6' : '#e6dcc6', 'left', '700');
      label(c, it.desc, 234, y + 43, 12.5, 'rgba(180,190,214,.82)', 'left', '500');
      if (it.owned) label(c, 'OWNED', 760, y + 32, 14, 'rgba(140,220,190,.8)', 'right', '700');
      else if (it.maxed) label(c, 'MASTERED', 760, y + 32, 14, 'rgba(200,170,120,.7)', 'right', '700');
      else { const can = (S.lumens || 0) >= it.price; label(c, String(it.price), 762, y + 28, 19, can ? GOLD : RED, 'right', '700'); label(c, 'lumens', 762, y + 43, 10.5, 'rgba(170,182,208,.6)', 'right'); }
    }
    label(c, '↑ ↓  choose   ·   Enter  purchase   ·   ESC  leave', 480, 478, 13, 'rgba(170,182,208,.7)', 'center');
    this.addHot(704, 58, 48, 32, () => g.resumeFromMenu(), 'close'); label(c, '✕', 728, 80, 18, 'rgba(220,226,240,.6)', 'center');
  };

  // ================= ENDING =================
  P.openEnding = function () { const g = this.game; g.state = 'ending'; this.endingT = 0; this.hot = []; TLE.Audio.setMusic('ending'); if (document.body.classList) document.body.classList.remove('play'); };
  P.updateEnding = function () {
    this.endingT += 1 / 60;
    if (this.endingT > 1.8 && (I.pressed('confirm') || I.pressed('cancel') || I.mouse.clicked)) { TLE.Audio.sfx('uiConfirm'); this.openCredits(); }
  };
  P.openCredits = function () { const g = this.game; g.state = 'credits'; this.creditsY = 0; this.creditsT = 0; this.hot = []; };
  P.updateCredits = function (dt) { this.creditsT += dt; this.creditsY += dt * 44; if (this.creditsT > 1 && (I.pressed('confirm') || I.pressed('cancel') || I.mouse.clicked)) { TLE.Audio.sfx('uiBack'); this.openTitle(); } };
  P.drawEnding = function (c) {
    const S = this.game.save, e = this.endingT, t = this.t;
    const g = c.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#070512'); g.addColorStop(0.55, '#151034'); g.addColorStop(1, '#2a1c48'); c.fillStyle = g; c.fillRect(0, 0, 960, 540);
    // rising motes & dawn glow
    for (const m of this.motes) { const y = U.wrap(m.y - t * m.s * 0.5, 560) - 10, x = m.x + Math.sin(t * 0.4 + m.p) * 30; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + 0.3 * Math.sin(t * 1.2 + m.p); c.fillStyle = m.c; c.beginPath(); c.arc(x, y, m.r, 0, TAU); c.fill(); c.restore(); }
    const pul = 0.5 + 0.5 * Math.sin(t * 1.3);
    c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 480, 116, 200 + pul * 26, '#ffe0a0', 0.34 * Math.min(1, e)); c.restore();
    // whole bell drawn bright
    c.save(); c.translate(480, 92); c.rotate(Math.sin(t * 0.9) * 0.05);
    const bg = c.createLinearGradient(-44, -50, 44, 44); bg.addColorStop(0, '#fff6da'); bg.addColorStop(0.5, '#f0c268'); bg.addColorStop(1, '#a8782a');
    c.fillStyle = bg; c.beginPath(); c.moveTo(-13, -48); c.quadraticCurveTo(-16, -8, -42, 16); c.lineTo(-50, 26); c.lineTo(50, 26); c.lineTo(42, 16); c.quadraticCurveTo(16, -8, 13, -48); c.closePath(); c.fill();
    c.fillStyle = '#e2b055'; c.beginPath(); c.arc(0, 34, 10, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-30, 8); c.quadraticCurveTo(0, 24, 30, 8); c.stroke();
    c.fillStyle = 'rgba(255,252,236,.6)'; c.beginPath(); c.ellipse(-18, -12, 5, 20, 0.08, 0, TAU); c.fill();
    c.restore();
    // lines
    const seq = [
      { at: 0.4, text: 'The half-note rings whole.', size: 36, col: '#fff3d6', y: 184, weight: '700' },
      { at: 2.2, text: 'The Black Knight’s long silence breaks like ice in spring — and beneath it, faintly, then all at once, Elyndra remembers its song.', size: 18, col: '#e4e8f6', y: 226, wrap: 640 },
      { at: 4.6, text: 'Lirra’s maps fill with roads that were never lost. Brann’s forge glows for those who come after. Somewhere in the belfry, a new Lull Bell answers the old.', size: 17, col: '#cfd6ea', y: 268, wrap: 680 },
    ];
    for (const s of seq) {
      if (e < s.at) continue; const a = Math.min(1, (e - s.at) / 0.8);
      if (s.wrap) { const ls = wrap(c, s.text, s.wrap, s.size, '500', true); for (let i = 0; i < ls.length; i++) label(c, ls[i], 480, s.y + i * 25, s.size, s.col, 'center', '500', a, true); }
      else glowText(c, s.text, 480, s.y, s.size, s.col, 'rgba(255,200,120,.6)', 'center', s.weight, a);
    }
    if (e > 7.0) {
      const a = Math.min(1, (e - 7.0) / 0.8), x0 = 250, y0 = 352;
      c.save(); c.globalAlpha = a; rr(c, x0, y0, 460, 128, 14); c.fillStyle = 'rgba(8,8,22,.62)'; c.fill(); c.strokeStyle = 'rgba(242,198,109,.4)'; c.lineWidth = 1.4; c.stroke();
      font(c, 16, '600'); c.textAlign = 'left'; c.fillStyle = '#f2c66d'; c.fillText('THE ECHO REMEMBERED', x0 + 30, y0 + 32);
      const rows = [['Journey time', U.fmtTime(S.playtime || 0)], ['Foes felled', String(S.stats.kills || 0)], ['Falls & returns', String(S.stats.deaths || 0)], ['Relics · Charms', (S.relics || []).length + '/3  ·  ' + (S.charms || []).length + '/5']];
      for (let i = 0; i < rows.length; i++) { const ry = y0 + 58 + i * 19; c.fillStyle = '#aab6d2'; c.fillText(rows[i][0], x0 + 30, ry); c.textAlign = 'right'; c.fillStyle = '#f4ecdc'; c.fillText(rows[i][1], x0 + 430, ry); c.textAlign = 'left'; }
      c.restore();
    }
    if (e > 9.0) { const a = Math.min(1, (e - 9.0) / 1); label(c, 'The Last Echo  —  thank you for listening.', 480, 496, 17, 'rgba(255,236,200,.9)', 'center', 'italic', a, true); }
    if (e > 2.2) label(c, 'Enter — continue', 480, 526, 12.5, `rgba(214,222,244,${0.5 + 0.28 * Math.sin(t * 3)})`, 'center');
  };
  P.drawCredits = function (c) {
    const t = this.t, y0 = 560 - this.creditsY;
    const g = c.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#06040f'); g.addColorStop(1, '#141030'); c.fillStyle = g; c.fillRect(0, 0, 960, 540);
    const rows = [
      [0, 'THE LAST ECHO', 44, '#fff1c9', '700', 70], [86, 'A Song for the Unheard', 18, DIM, 'italic', 44], [160, '—  A N   O R I G I N A L   T A L E  —', 14, GOLD, '700', 56],
      [236, 'Wren', 30, '#fff1c9', '700', 40], [268, 'the last echo of Solmere, who woke gently', 15, DIM, 'italic', 62],
      [348, 'Tamsin', 26, '#ffe0b0', '700', 34], [374, 'lamplighter of Hearthglow', 14, DIM, 'italic', 58],
      [432, 'Lirra', 26, '#ffd0e8', '700', 34], [458, 'moth mapkeeper of Glimmergrove', 14, DIM, 'italic', 58],
      [516, 'Brann', 26, '#ffb480', '700', 34], [542, 'bell-smith of the Cinderworks', 14, DIM, 'italic', 58],
      [600, 'Sable', 26, '#a8e8ff', '700', 34], [626, 'scribe of Mirror Tarn', 14, DIM, 'italic', 62],
      [700, '—  T H E   U N S U N G  —', 15, '#d6b0ff', '700', 48],
      [748, 'The Corrupted Guardian  ·  Gloamroot  ·  The Bellwright  ·  Morrow  ·  The Black Knight', 18, '#e6dcf0', '600', 64],
      [850, 'World, story, characters, art, sound & music', 15, DIM, 'italic', 30], [876, 'created originally for this adventure', 15, DIM, 'italic', 64],
      [956, 'Every bell, blade and glimmer drawn in code.', 15, DIM, 'italic', 30], [982, 'Every note synthesized as you play.', 15, DIM, 'italic', 70],
      [1080, 'Thank you for listening to the echo.', 24, '#fff1c9', 'italic', 40], [1124, '✦', 22, GOLD, '700', 60],
    ];
    for (const r of rows) { const y = y0 + r[0]; if (y < -40 || y > 580) continue; label(c, r[1], 480, y, r[2], r[3], 'center', r[4], 1, r[4] === 'italic'); }
    if (this.creditsY > 1180) label(c, 'Press any key to return to the title', 480, 520, 13, `rgba(200,208,230,${0.4 + 0.3 * Math.sin(t * 3)})`, 'center');
    else label(c, 'Esc / click — skip', 940, 524, 11.5, 'rgba(170,182,208,.5)', 'right');
  };

  // ================= MASTER DRAW =================
  P.draw = function (c) {
    const g = this.game, st = g.state;
    switch (st) {
      case 'device': this.hot = []; this.drawDevice(c); break;
      case 'cinematic': this.hot = []; if (TLE.Cinematic) TLE.Cinematic.draw(c, this); break;
      case 'title': this.hot = []; this.drawTitle(c); break;
      case 'saves': this.drawSaves(c); break;
      case 'playing': this.hot = []; this.drawHUD(c); break;
      case 'pause': this.hot = []; this.drawPause(c); break;
      case 'inventory': bgDim(c, 0.78); this.drawInventory(c); break;
      case 'map': bgDim(c, 0.8); this.drawMap(c); break;
      case 'settings': this.hot = []; this.drawSettings(c); break;
      case 'controls': this.hot = []; this.drawControls(c); break;
      case 'shop': this.drawShop(c); break;
      case 'ending': this.hot = []; this.drawEnding(c); break;
      case 'credits': this.hot = []; this.drawCredits(c); break;
      case 'dying': this.hot = []; break;
    }
  };
})();
