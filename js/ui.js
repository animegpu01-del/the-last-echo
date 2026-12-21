/* The Last Echo — UI core: HUD, dialogue, title, saves, pause, settings, controls */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, I = TLE.Input, TAU = Math.PI * 2;
  const GOLD = '#f2c66d', PALE = '#e9e2d0', DIM = '#8d99b5', CYAN = '#8fe6ff', RED = '#ff7a7a';

  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  function font(c, size, weight, italic) { c.font = (italic ? 'italic ' : '') + (weight || '600') + ' ' + size + 'px Georgia, "Palatino Linotype", serif'; }
  function label(c, s, x, y, size, color, align, weight, alpha, italic) {
    font(c, size, weight, italic); c.textAlign = align || 'left'; c.textBaseline = 'alphabetic';
    c.globalAlpha = alpha === undefined ? 1 : alpha; c.fillStyle = color; c.fillText(s, x, y); c.globalAlpha = 1;
  }
  function glowText(c, s, x, y, size, color, glow, align, weight, alpha) {
    c.save(); font(c, size, weight); c.textAlign = align || 'center'; c.textBaseline = 'alphabetic';
    c.globalAlpha = alpha === undefined ? 1 : alpha; c.shadowColor = glow || color; c.shadowBlur = 22; c.fillStyle = color; c.fillText(s, x, y);
    c.shadowBlur = 8; c.fillText(s, x, y); c.restore();
  }
  function wrap(c, str, maxW, size, weight, italic) {
    font(c, size, weight, italic); const out = []; let line = '';
    for (const w of str.split(' ')) { const test = line ? line + ' ' + w : w; if (c.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; }
    if (line) out.push(line); return out;
  }
  function panel(c, x, y, w, h, a, border) {
    c.save(); rr(c, x, y, w, h, 14); c.fillStyle = `rgba(8,12,24,${a === undefined ? 0.84 : a})`; c.fill();
    c.strokeStyle = border || 'rgba(242,198,109,.34)'; c.lineWidth = 1.6; c.stroke();
    rr(c, x + 4, y + 4, w - 8, h - 8, 10); c.strokeStyle = 'rgba(255,255,255,.045)'; c.lineWidth = 1; c.stroke(); c.restore();
  }
  function bgDim(c, a) { const g = c.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, `rgba(4,7,16,${a || 0.78})`); g.addColorStop(1, `rgba(2,4,10,${Math.min(0.96, (a || 0.78) + 0.1)})`); c.fillStyle = g; c.fillRect(0, 0, 960, 540); }
  function caret(c, x, y, s, col) { c.save(); c.fillStyle = col || GOLD; c.beginPath(); c.moveTo(x, y - s * 0.5); c.lineTo(x + s, y); c.lineTo(x, y + s * 0.5); c.closePath(); c.fill(); c.restore(); }
  const UI = (TLE.UI = { helpers: { rr, font, label, glowText, wrap, panel, bgDim, caret, GOLD, PALE, DIM, CYAN, RED } });

  TLE.UI = class UIClass {
    constructor(game) {
      this.game = game; this.t = 0; this.toasts = []; this.banner = null; this.dialogue = null; this.area = null;
      this.hot = []; this.hover = -1; this.hpShown = 0; this.hpLag = 0;
      this.titleSel = 0; this.titleButtons = []; this.titleT = 0;
      this.saves = { mode: 'load', sel: 0, slots: [], confirmDel: -1, pending: -1 };
      this.pauseSel = 0; this.setSel = 0; this.ctrlReturn = 'title'; this.setReturn = 'title';
      this.invSel = 0; this.invMsg = ''; this.invMsgT = 0;
      this.shopSel = 0; this.shopItems = [];
      this.endingT = 0; this.creditsY = 0; this.mapT = 0;
      this.areaT = 0; this.areaKey = '';
      this.motes = []; for (let i = 0; i < 46; i++) this.motes.push({ x: Math.random() * 960, y: Math.random() * 540, r: 1 + Math.random() * 2.6, s: 6 + Math.random() * 20, p: Math.random() * 6.28, c: Math.random() < 0.3 ? CYAN : GOLD });
      this.lastTouch = false;
    }
    addHot(x, y, w, h, fn, id) { this.hot.push({ x, y, w, h, fn, id }); return this.hot.length - 1; }
    clickHot() {
      const m = I.mouse; if (!m.clicked) return false;
      for (let i = this.hot.length - 1; i >= 0; i--) { const h = this.hot[i]; if (m.x >= h.x && m.x <= h.x + h.w && m.y >= h.y && m.y <= h.y + h.h) { TLE.Audio.unlock(); h.fn(); return true; } }
      return false;
    }
    hoverHot() { const m = I.mouse; for (let i = this.hot.length - 1; i >= 0; i--) { const h = this.hot[i]; if (m.x >= h.x && m.x <= h.x + h.w && m.y >= h.y && m.y <= h.y + h.h) return h.id !== undefined ? h.id : i; } return -1; }

    // ---------- transient messages ----------
    toast(text, color) { this.toasts.push({ text, color: color || PALE, t: 0, life: 2.2 }); if (this.toasts.length > 5) this.toasts.shift(); }
    showBanner(title, sub, color, dur) { this.banner = { title, sub: sub || '', color: color || GOLD, t: 0, dur: dur || 3.1 }; TLE.Audio.sfx('secret', { vol: 0.7 }); }
    areaTitle(room) {
      if (this.areaKey === room.id) return; this.areaKey = room.id; this.area = { name: room.name, zone: TLE.ZONES[room.zone].name, t: 0, zoneColor: TLE.ZONES[room.zone].pal.accent };
    }
    say(speaker, lines, onDone) { this.dialogue = { speaker: speaker || '', lines: lines.slice(), idx: 0, chars: 0, done: false, onDone: onDone || null, t: 0 }; if (this.dialogue.lines.length === 0) { const cb = this.dialogue.onDone; this.dialogue = null; if (cb) cb(); } }
    get dialogueActive() { return !!this.dialogue; }

    update(dt) {
      this.t += dt;
      for (let i = this.toasts.length - 1; i >= 0; i--) { const to = this.toasts[i]; to.t += dt; if (to.t > to.life) this.toasts.splice(i, 1); }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
      if (this.area) { this.area.t += dt; if (this.area.t > 4.2) this.area = null; }
      if (this.invMsgT > 0) this.invMsgT -= dt;
      const g = this.game, st = g.state;
      if (st === 'playing') { if (this.dialogue) this.updateDialogue(dt); return; }
      switch (st) {
        case 'device': this.updateDevice(); break;
        case 'cinematic': if (TLE.Cinematic) TLE.Cinematic.update(dt); break;
        case 'title': this.updateTitle(); break;
        case 'saves': this.updateSaves(); break;
        case 'pause': this.updatePause(); break;
        case 'settings': this.updateSettings(); break;
        case 'controls': this.updateControls(); break;
        case 'inventory': this.updateInventory(dt); break;
        case 'map': if (I.pressed('confirm') || I.pressed('cancel') || I.pressed('pause') || I.pressed('map') || this.clickHot()) { TLE.Audio.sfx('uiBack'); g.state = 'playing'; } break;
        case 'shop': this.updateShop(); break;
        case 'ending': this.updateEnding(); break;
        case 'credits': this.updateCredits(dt); break;
      }
    }

    // ---------- dialogue ----------
    updateDialogue(dt) {
      const d = this.dialogue, line = d.lines[d.idx] || '';
      d.t += dt;
      if (!d.done) { d.chars += dt * 62; if (d.chars >= line.length) { d.chars = line.length; d.done = true; } }
      if (d.t < 0.12) return;
      if (I.pressed('confirm') || I.pressed('interact') || I.pressed('attack') || I.mouse.clicked) {
        if (!d.done) { d.chars = line.length; d.done = true; }
        else if (d.idx < d.lines.length - 1) { d.idx++; d.chars = 0; d.done = false; d.t = 0; TLE.Audio.sfx('uiMove'); }
        else { const cb = d.onDone; this.dialogue = null; TLE.Audio.sfx('uiBack', { vol: 0.6 }); if (cb) cb(); }
      }
    }

    // ---------- device selection (first screen; remembered, switchable any time) ----------
    openDeviceSelect() {
      const g = this.game; g.state = 'device'; this.deviceSel = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 1 : 0; this.hot = [];
      TLE.Audio.setMusic('title');
      if (document.body.classList) document.body.classList.remove('play');
      g.applyTouchMode();
    }
    chooseDevice(dev) {
      const s = TLE.settings; s.device = dev; s.touch = dev === 'mobile' ? 'on' : 'off';
      TLE.saveSettings(); TLE.Audio.sfx('uiConfirm');
      this.game.applyTouchMode(); this.openTitle();
      this.toast(dev === 'mobile' ? 'Touch controls ready — switch any time in Settings' : 'Keyboard controls ready — switch any time in Settings', '#ffe3a1');
    }
    updateDevice() {
      if (this.clickHot()) return;
      const hv = this.hoverHot();
      if (hv === 0 || hv === 1) { if (this.deviceSel !== hv) { this.deviceSel = hv; TLE.Audio.sfx('uiMove', { vol: 0.5 }); } this.hover = hv; }
      if (I.pressed('left') || I.pressed('right')) { this.deviceSel = this.deviceSel ? 0 : 1; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('confirm')) this.chooseDevice(this.deviceSel ? 'mobile' : 'pc');
    }
    drawDevice(c) {
      const g = this.game, t = this.t; this.hot = [];
      this.drawTitleBg(c, t, 0.55); bgDim(c, 0.35);
      glowText(c, 'WHERE DO YOU WANT TO PLAY?', 480, 108, 40, '#fff1c9', 'rgba(255,190,90,.5)', 'center', '700');
      label(c, 'Choose your controls — you can switch between PC and Mobile at any time in Settings.', 480, 138, 15, DIM, 'center', 'italic', 1, true);
      const cards = [
        { x: 150, title: 'PC', sub: 'Keyboard · mouse menus · gamepad', lines: ['A / D move · Space jump · Shift dash', 'J strike · K Echo Pulse · E interact', 'Remappable keys · Esc pause'] },
        { x: 510, title: 'MOBILE', sub: 'Touch joystick + large buttons', lines: ['Virtual stick to move & aim', 'Jump · Strike · Dash · Pulse · Mend', 'Multi-touch · resizable controls'] },
      ];
      cards.forEach((cd, i) => {
        const sel = i === this.deviceSel, y = 190, w = 300, h = 210;
        this.addHot(cd.x, y, w, h, () => { if (this.deviceSel === i) this.chooseDevice(i ? 'mobile' : 'pc'); else { this.deviceSel = i; TLE.Audio.sfx('uiMove'); } }, i);
        c.save(); rr(c, cd.x, y, w, h, 16); c.fillStyle = sel ? 'rgba(28,42,78,.94)' : 'rgba(10,15,30,.85)'; c.fill();
        c.strokeStyle = sel ? GOLD : 'rgba(160,175,210,.3)'; c.lineWidth = sel ? 2.6 : 1.4; c.stroke();
        if (sel) { c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, cd.x + w / 2, y + 58, 130, '#ffd98a', 0.22); c.globalCompositeOperation = 'source-over'; }
        // icon: keyboard for PC, touch circles for mobile
        c.strokeStyle = sel ? '#ffe9b0' : '#9fb0cc'; c.lineWidth = 2.4;
        if (i === 0) { rr(c, cd.x + 88, y + 34, 124, 52, 8); c.stroke(); c.fillStyle = sel ? GOLD : '#9fb0cc'; for (let r2 = 0; r2 < 3; r2++) for (let k2 = 0; k2 < 6; k2++) { c.beginPath(); c.arc(cd.x + 104 + k2 * 18, y + 48 + r2 * 14, 2.6, 0, TAU); c.fill(); } }
        else { c.beginPath(); c.arc(cd.x + 118, y + 60, 26, 0, TAU); c.stroke(); c.beginPath(); c.arc(cd.x + 182, y + 74, 15, 0, TAU); c.stroke(); c.beginPath(); c.arc(cd.x + 150, y + 44, 8, 0, TAU); c.stroke(); }
        c.restore();
        glowText(c, cd.title, cd.x + w / 2, y + 118, 34, sel ? '#fff1c9' : '#b9c2d6', 'rgba(255,190,90,.35)', 'center', '700');
        label(c, cd.sub, cd.x + w / 2, y + 142, 14, sel ? '#ffe9b0' : DIM, 'center', 'italic', 1, true);
        cd.lines.forEach((ln, li) => label(c, ln, cd.x + w / 2, y + 168 + li * 17, 12.5, '#a9b6d2', 'center'));
      });
      label(c, '← →  choose    ·    Enter / tap  confirm', 480, 448, 14, 'rgba(180,192,218,.75)', 'center');
      label(c, 'Your choice is remembered on this device.', 480, 474, 12, DIM, 'center', 'italic', 1, true);
    }

    // ---------- title ----------
    openTitle() {
      const g = this.game; g.state = 'title'; this.titleSel = 0; this.hot = [];
      TLE.Audio.setMusic('title');
      if (document.body.classList) document.body.classList.remove('play');
    }
    titleMenu() {
      const g = this.game, last = this.lastSlot();
      return [
        { label: 'New Journey', enabled: true, fn: () => { this.openSaves('new'); } },
        { label: 'Continue', enabled: last !== null, fn: () => { if (last !== null) g.loadSlot(last); } },
        { label: 'Load Journey', enabled: this.anySlot(), fn: () => { this.openSaves('load'); } },
        { label: 'Settings', enabled: true, fn: () => { this.setReturn = 'title'; g.state = 'settings'; this.setSel = 0; } },
        { label: 'Controls', enabled: true, fn: () => { this.ctrlReturn = 'title'; g.state = 'controls'; this.ctrlSel = 0; this.rebindAction = null; } },
        { label: 'Credits', enabled: true, fn: () => { g.state = 'credits'; this.creditsT = 0; this.creditsY = 0; } },
      ];
    }
    lastSlot() { const l = TLE.Storage.get('lastSlot', null); if (l !== null && l !== undefined && TLE.Storage.get('slot' + l, null)) return l; for (let i = 0; i < 3; i++) if (TLE.Storage.get('slot' + i, null)) return i; return null; }
    anySlot() { return this.lastSlot() !== null; }
    updateTitle() {
      const items = this.titleMenu(); if (this.titleSel >= items.length) this.titleSel = 0;
      if (this.clickHot()) { this.hover = this.titleSel; return; }
      const hv = this.hoverHot();
      if (hv !== -1 && hv !== this.hover && items[hv] && items[hv].enabled) { this.titleSel = hv; this.hover = hv; TLE.Audio.sfx('uiMove', { vol: 0.5 }); }
      else if (hv === -1) this.hover = -1;
      if (I.pressed('down')) { let n = 0; do { this.titleSel = (this.titleSel + 1) % items.length; n++; } while (!items[this.titleSel].enabled && n < 8); TLE.Audio.sfx('uiMove'); }
      if (I.pressed('up')) { let n = 0; do { this.titleSel = (this.titleSel + items.length - 1) % items.length; n++; } while (!items[this.titleSel].enabled && n < 8); TLE.Audio.sfx('uiMove'); }
      if (I.pressed('confirm')) { const it = items[this.titleSel]; if (!it.enabled) { TLE.Audio.sfx('deny'); return; } TLE.Audio.sfx('uiConfirm'); it.fn(); }
    }
    drawTitleBg(c, t, dim) {
      TLE.Art.drawBackground(c, 'vault', { x: 200 + Math.sin(t * 0.07) * 120, y: 140 }, t);
      // big glowing bell-moon emblem
      const cx = 480, cy = 186;
      c.save(); c.globalCompositeOperation = 'lighter';
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.9);
      TLE.Art.glow(c, cx, cy, 250 + pulse * 20, '#ffd98a', 0.2);
      // halo rings
      c.strokeStyle = 'rgba(255,214,130,.22)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 118 + pulse * 6, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(143,230,255,.16)'; c.lineWidth = 1.5; c.setLineDash([4, 14]); c.beginPath(); c.arc(cx, cy, 142 + pulse * 4, t * 0.12, t * 0.12 + TAU); c.stroke(); c.setLineDash([]);
      c.restore();
      // bell silhouette
      c.save(); c.translate(cx, cy - 6); c.rotate(Math.sin(t * 0.7) * 0.045);
      c.strokeStyle = 'rgba(242,198,109,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -120); c.lineTo(0, -66); c.stroke();
      const bg = c.createLinearGradient(-60, -60, 60, 50); bg.addColorStop(0, 'rgba(255,236,180,.92)'); bg.addColorStop(0.45, 'rgba(226,168,74,.9)'); bg.addColorStop(1, 'rgba(110,76,26,.88)');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-18, -62); c.quadraticCurveTo(-22, -10, -54, 20); c.lineTo(-64, 34); c.lineTo(64, 34); c.lineTo(54, 20); c.quadraticCurveTo(22, -10, 18, -62); c.closePath(); c.fill();
      c.fillStyle = '#d9a84a'; c.beginPath(); c.arc(0, 44, 13, 0, TAU); c.fill(); c.fillStyle = '#2a1c0c'; c.beginPath(); c.arc(0, 44, 6, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,250,230,.5)'; c.beginPath(); c.ellipse(-24, -14, 7, 26, 0.08, 0, TAU); c.fill();
      // crack of light
      c.strokeStyle = 'rgba(143,230,255,.9)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, -22); c.lineTo(-4, -2); c.lineTo(10, 8); c.lineTo(-3, 26); c.stroke();
      c.restore();
      // drifting motes
      for (const m of this.motes) { const y = U.wrap(m.y - t * m.s * (0.4 + m.s * 0.03), 560) - 10, x = m.x + Math.sin(t * 0.5 + m.p) * 26; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.4 + m.p); c.fillStyle = m.c; c.beginPath(); c.arc(x, y, m.r, 0, TAU); c.fill(); c.restore(); }
      // vignette
      const vg = c.createRadialGradient(480, 250, 180, 480, 270, 640); vg.addColorStop(0, 'rgba(3,5,12,0)'); vg.addColorStop(0.7, `rgba(3,5,12,${dim === undefined ? 0.5 : dim})`); vg.addColorStop(1, 'rgba(2,3,8,.92)'); c.fillStyle = vg; c.fillRect(0, 0, 960, 540);
    }
    drawTitle(c) {
      const g = this.game, t = this.t; this.hot = [];
      this.drawTitleBg(c, t, 0.4);
      // title lettering
      const ty = 76 + Math.sin(t * 1.1) * 2;
      c.save(); font(c, 74, '700'); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const tg = c.createLinearGradient(0, ty - 58, 0, ty + 8); tg.addColorStop(0, '#fff6da'); tg.addColorStop(0.5, '#f4cd7a'); tg.addColorStop(1, '#b98232');
      c.shadowColor = 'rgba(255,190,90,.65)'; c.shadowBlur = 34; c.fillStyle = tg; c.fillText('THE LAST ECHO', 480, ty);
      c.shadowBlur = 0; c.lineWidth = 1.2; c.strokeStyle = 'rgba(30,18,6,.6)'; c.strokeText('THE LAST ECHO', 480, ty); c.restore();
      label(c, 'A  S O N G  F O R  T H E  U N H E A R D', 480, ty + 26, 15, 'rgba(233,226,208,.72)', 'center', 'italic', 1, true);
      // ornaments
      c.save(); c.strokeStyle = 'rgba(242,198,109,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(300, ty + 44); c.lineTo(430, ty + 44); c.moveTo(530, ty + 44); c.lineTo(660, ty + 44); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.moveTo(480, ty + 38); c.lineTo(487, ty + 44); c.lineTo(480, ty + 50); c.lineTo(473, ty + 44); c.closePath(); c.fill(); c.restore();
      // menu
      const items = this.titleMenu(), y0 = 284;
      for (let i = 0; i < items.length; i++) {
        const it = items[i], y = y0 + i * 38, sel = i === this.titleSel && it.enabled;
        const idx = this.addHot(350, y - 26, 260, 40, () => { if (!it.enabled) { TLE.Audio.sfx('deny'); return; } if (this.titleSel === i) { TLE.Audio.sfx('uiConfirm'); it.fn(); } else { this.titleSel = i; TLE.Audio.sfx('uiMove'); } }, i);
        if (sel) { const pul = 0.5 + 0.5 * Math.sin(t * 4); c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 480, y - 7, 120, '#ffd98a', 0.2 + 0.08 * pul); c.restore(); }
        label(c, it.label, 480, y, sel ? 26 : 23, !it.enabled ? 'rgba(130,140,165,.42)' : sel ? '#fff1c9' : '#b9c2d6', 'center', sel ? '700' : '600');
        if (sel) { caret(c, 392, y - 8, 9, GOLD); c.save(); c.translate(568, y - 8); c.rotate(Math.PI); caret(c, 0, 0, 9, GOLD); c.restore(); }
      }
      label(c, '↑ ↓  choose    ·    Enter  confirm    ·    ESC  back', 480, 522, 12, 'rgba(170,182,208,.62)', 'center');
      label(c, 'An original hand-drawn metroidvania — headphones recommended', 480, 504, 12, 'rgba(170,182,208,.44)', 'center', 'italic', 1, true);
    }

    // ---------- save slots ----------
    openSaves(mode) { const g = this.game; g.state = 'saves'; this.saves.mode = mode; this.saves.sel = 0; this.saves.pending = -1; this.saves.confirmDel = -1; this.hot = []; this.refreshSlots(); TLE.Audio.sfx('uiConfirm'); }
    refreshSlots() {
      this.saves.slots = [];
      for (let i = 0; i < 3; i++) {
        const s = TLE.Storage.get('slot' + i, null);
        let info = null;
        if (s) { let rn = ''; try { rn = (TLE.ROOM_DEFS[s.room] && TLE.ROOM_DEFS[s.room].name) || s.room; } catch (e) { rn = s.room || '?'; } info = { roomName: rn, zone: (TLE.ZONES[(TLE.ROOM_DEFS[s.room] || {}).zone] || {}).name || '', playtime: s.playtime || 0, hp: s.hp, maxHp: s.maxHp, lumens: s.lumens || 0, completed: !!s.completed, relics: (s.relics || []).length, saves: s.stats ? (s.stats.deaths || 0) : 0 }; }
        this.saves.slots.push(info);
      }
    }
    confirmSlot() {
      const g = this.game, sv = this.saves, idx = sv.sel, info = sv.slots[idx];
      if (sv.mode === 'new') {
        if (info && sv.pending !== idx) { sv.pending = idx; TLE.Audio.sfx('warn'); return; }
        TLE.Audio.sfx('uiConfirm'); g.startNewGame(idx);
      } else {
        if (!info) { TLE.Audio.sfx('deny'); return; }
        TLE.Audio.sfx('uiConfirm'); g.loadSlot(idx);
      }
    }
    updateSaves() {
      const sv = this.saves; if (this.clickHot()) return;
      if (I.pressed('up')) { sv.sel = (sv.sel + 2) % 3; sv.pending = -1; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('down')) { sv.sel = (sv.sel + 1) % 3; sv.pending = -1; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('confirm')) this.confirmSlot();
      if (I.pressed('cancel') || I.pressed('pause')) { TLE.Audio.sfx('uiBack'); this.openTitle(); }
      if (TLE.Input.keys['Delete'] || TLE.Input.keys['KeyR']) { if (!this._delHeld) { this._delHeld = true; if (sv.slots[sv.sel]) { const i = sv.sel; if (sv.confirmDel === i) { TLE.Storage.del('slot' + i); sv.confirmDel = -1; sv.pending = -1; this.refreshSlots(); TLE.Audio.sfx('deny'); this.toast('Journey erased', RED); } else { sv.confirmDel = i; } } } } else this._delHeld = false;
    }
    drawSaves(c) {
      const g = this.game, t = this.t, sv = this.saves; this.hot = [];
      this.drawTitleBg(c, t, 0.72); bgDim(c, 0.42);
      glowText(c, sv.mode === 'new' ? 'Choose a Vessel' : 'Recall a Journey', 480, 96, 36, '#fff1c9', 'rgba(255,190,90,.5)', 'center', '700');
      label(c, sv.mode === 'new' ? 'Begin a new tale in an empty slot — or overwrite an old one.' : 'Return to a journey already begun.', 480, 126, 14, DIM, 'center', 'italic', 1, true);
      for (let i = 0; i < 3; i++) {
        const info = sv.slots[i], x = 190, y = 152 + i * 104, w = 580, h = 88, sel = i === sv.sel;
        this.addHot(x, y, w, h, () => { if (sv.sel === i) this.confirmSlot(); else { sv.sel = i; sv.pending = -1; TLE.Audio.sfx('uiMove'); } }, i);
        c.save(); rr(c, x, y, w, h, 12); c.fillStyle = sel ? 'rgba(24,32,58,.92)' : 'rgba(10,14,28,.78)'; c.fill();
        c.strokeStyle = sel ? GOLD : 'rgba(160,175,210,.22)'; c.lineWidth = sel ? 2.2 : 1.3; c.stroke();
        if (sel) { c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, x + 40, y + h / 2, 90, '#ffd98a', 0.14); }
        c.restore();
        // slot medallion
        c.save(); c.translate(x + 46, y + h / 2); c.fillStyle = sel ? GOLD : 'rgba(160,175,210,.4)'; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.fill(); c.fillStyle = '#0a0e1c'; font(c, 22, '700'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 0, 1); c.restore();
        if (info) {
          label(c, info.roomName, x + 86, y + 36, 22, sel ? '#fff1c9' : PALE, 'left', '700');
          label(c, (info.zone ? info.zone + '   ·   ' : '') + 'Pips ' + info.hp + '/' + info.maxHp + '   ·   Lumens ' + info.lumens + '   ·   Relics ' + info.relics + '/3', x + 86, y + 60, 13, '#aab6d2');
          label(c, U.fmtTime(info.playtime), x + w - 22, y + 35, 14, sel ? GOLD : DIM, 'right');
          if (info.completed) label(c, '✦ Journey complete', x + w - 22, y + 60, 13, CYAN, 'right', '700');
        } else {
          label(c, sv.mode === 'new' ? 'An unwritten page' : '— Empty —', x + 86, y + 38, 20, sel ? '#cfd8ea' : 'rgba(160,175,210,.55)', 'left', 'italic', 1, true);
          label(c, 'No journey recorded here yet.', x + 86, y + 60, 13, 'rgba(140,152,180,.55)');
        }
        if (sv.pending === i) { c.save(); c.strokeStyle = `rgba(255,170,90,${0.6 + 0.3 * Math.sin(t * 7)})`; c.lineWidth = 3; rr(c, x - 3, y - 3, w + 6, h + 6, 14); c.stroke(); c.restore(); label(c, 'Press confirm again to overwrite this journey', x + w - 20, y + 80, 12, '#ffc58a', 'right'); }
      }
      const hint = sv.mode === 'new' ? (sv.pending >= 0 ? 'Enter — overwrite   ·   ESC — cancel' : '↑ ↓  select   ·   Enter  begin   ·   R/Delete  erase   ·   ESC  back') : '↑ ↓  select   ·   Enter  load   ·   R/Delete  erase   ·   ESC  back';
      label(c, hint, 480, 496, 13, 'rgba(180,192,218,.7)', 'center');
      label(c, '← Title', 52, 40, 15, '#aab6d2');
      this.addHot(20, 14, 130, 40, () => { TLE.Audio.sfx('uiBack'); this.openTitle(); }, 'back');
    }

    // ---------- pause ----------
    openPause() { const g = this.game; if (g.state !== 'playing') return; g.state = 'pause'; this.pauseSel = 0; this.hot = []; TLE.Audio.sfx('uiConfirm', { vol: 0.6 }); if (document.body.classList) document.body.classList.remove('play'); }
    pauseItems() {
      const g = this.game;
      return [
        { label: 'Resume', fn: () => { g.resumeFromMenu(); } },
        { label: 'Satchel & Charms', fn: () => { g.state = 'inventory'; this.invSel = 0; this.invMsg = ''; } },
        { label: 'Map of Solmere', fn: () => { g.state = 'map'; this.mapT = 0; } },
        { label: 'Settings', fn: () => { this.setReturn = 'pause'; g.state = 'settings'; this.setSel = 0; } },
        { label: 'Controls', fn: () => { this.ctrlReturn = 'pause'; g.state = 'controls'; this.ctrlSel = 0; this.rebindAction = null; } },
        { label: 'Control Scheme: ' + (TLE.settings.device === 'mobile' ? 'Mobile' : TLE.settings.device === 'pc' ? 'PC' : 'Auto'), fn: () => { const s = TLE.settings; s.device = s.device === 'mobile' ? 'pc' : 'mobile'; s.touch = s.device === 'mobile' ? 'on' : 'off'; TLE.saveSettings(); g.applyTouchMode(); TLE.Audio.sfx('uiConfirm'); this.toast('Controls: ' + (s.device === 'mobile' ? 'Mobile touch' : 'PC keyboard'), '#ffe3a1'); } },
        { label: 'Save & Return to Title', fn: () => { g.saveGame(); this.openTitle(); } },
      ];
    }
    updatePause() {
      const items = this.pauseItems();
      if (this.clickHot()) return;
      if (I.pressed('down')) { this.pauseSel = (this.pauseSel + 1) % items.length; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('up')) { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('confirm')) { TLE.Audio.sfx('uiConfirm'); items[this.pauseSel].fn(); }
      if (I.pressed('pause') || I.pressed('cancel')) { TLE.Audio.sfx('uiBack'); this.game.resumeFromMenu(); }
    }
    drawPause(c) {
      const g = this.game, t = this.t, items = this.pauseItems(); bgDim(c, 0.72);
      panel(c, 300, 86, 360, 388, 0.88);
      glowText(c, 'Paused', 480, 134, 30, '#fff1c9', 'rgba(255,190,90,.45)', 'center', '700');
      label(c, (TLE.ZONE && '') || this.roomLabel(g), 480, 158, 13, DIM, 'center', 'italic', 1, true);
      for (let i = 0; i < items.length; i++) {
        const y = 196 + i * 42, sel = i === this.pauseSel;
        this.addHot(330, y - 25, 300, 36, () => { if (this.pauseSel === i) { TLE.Audio.sfx('uiConfirm'); items[i].fn(); } else { this.pauseSel = i; TLE.Audio.sfx('uiMove'); } }, i);
        if (sel) { c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 480, y - 7, 110, '#ffd98a', 0.18); c.restore(); caret(c, 356, y - 7, 8, GOLD); }
        label(c, items[i].label, 480, y, sel ? 21 : 19, sel ? '#fff1c9' : '#b9c2d6', 'center', sel ? '700' : '600');
      }
      label(c, U.fmtTime(g.save.playtime) + '  ·  ' + g.save.lumens + ' lumens  ·  ' + this.pipText(g), 480, 500, 13, 'rgba(170,182,208,.65)', 'center');
    }
    roomLabel(g) { const r = g.room; return r ? r.name + ' — ' + TLE.ZONES[r.zone].name : ''; }
    pipText(g) { return 'Pips ' + g.save.hp + '/' + g.maxHp(); }

    // ---------- settings ----------
    settingRows() {
      const s = TLE.settings;
      return [
        { id: 'device', label: 'Control scheme', kind: 'choice', val: s.device === 'mobile' ? 'mobile' : s.device === 'pc' ? 'pc' : 'auto', choices: ['pc', 'mobile', 'auto'], names: ['PC', 'Mobile', 'Auto-detect'] },
        { id: 'fullscreen', label: 'Fullscreen', kind: 'action', val: null, actionLabel: 'Enter fullscreen' },
        { id: 'music', label: 'Music volume', kind: 'slider', val: s.music },
        { id: 'sfx', label: 'Sound volume', kind: 'slider', val: s.sfx },
        { id: 'touchSize', label: 'Touch button size', kind: 'choice', val: s.touchSize || 'm', choices: ['s', 'm', 'l'], names: ['Small', 'Medium', 'Large'] },
        { id: 'touchOpacity', label: 'Touch opacity', kind: 'slider', val: s.touchOpacity === undefined ? 0.9 : s.touchOpacity },
        { id: 'shake', label: 'Screen shake', kind: 'toggle', val: s.shake !== false },
        { id: 'flash', label: 'Bright flashes', kind: 'toggle', val: s.flash !== false },
      ];
    }
    adjustSetting(row, dir) {
      const s = TLE.settings;
      if (row.kind === 'slider') { s[row.id] = U.clamp(Math.round((s[row.id] + dir * 0.1) * 10) / 10, 0, 1); if (row.id === 'music' || row.id === 'sfx') TLE.Audio.setVolumes(s.music, s.sfx); if (row.id === 'sfx') TLE.Audio.sfx('uiMove'); if (row.id === 'touchOpacity') this.game.applyTouchMode(); }
      else if (row.kind === 'toggle') { s[row.id] = !row.val; TLE.Audio.sfx('uiMove'); }
      else if (row.kind === 'choice') { const i = row.choices.indexOf(row.val), nv = row.choices[(i + dir + row.choices.length) % row.choices.length]; if (row.id === 'device') { s.device = nv === 'auto' ? null : nv; s.touch = nv === 'mobile' ? 'on' : nv === 'pc' ? 'off' : 'auto'; } else s[row.id] = nv; this.game.applyTouchMode(); }
      else if (row.kind === 'action') { if (row.id === 'fullscreen') TLE.toggleFullscreen(); }
      TLE.saveSettings();
    }
    updateSettings() {
      const rows = this.settingRows(); if (this.setSel >= rows.length) this.setSel = 0;
      if (this.clickHot()) return;
      if (I.pressed('down')) { this.setSel = (this.setSel + 1) % (rows.length + 1); TLE.Audio.sfx('uiMove'); }
      if (I.pressed('up')) { this.setSel = (this.setSel + rows.length) % (rows.length + 1); TLE.Audio.sfx('uiMove'); }
      if (this.setSel < rows.length) {
        const row = rows[this.setSel];
        if (I.pressed('left')) this.adjustSetting(row, -1);
        if (I.pressed('right')) this.adjustSetting(row, 1);
        if (I.pressed('confirm')) this.adjustSetting(row, 1);
      } else if (I.pressed('confirm')) { TLE.Audio.sfx('uiBack'); this.game.state = this.setReturn; }
      if (I.pressed('cancel') || I.pressed('pause')) { TLE.Audio.sfx('uiBack'); TLE.saveSettings(); this.game.state = this.setReturn; }
    }
    drawSettings(c) {
      const rows = this.settingRows(), t = this.t; this.hot = [];
      if (this.setReturn === 'title') this.drawTitleBg(c, t, 0.74); else bgDim(c, 0.74);
      bgDim(c, 0.38);
      panel(c, 210, 52, 540, 448, 0.88);
      glowText(c, 'Settings', 480, 100, 32, '#fff1c9', 'rgba(255,190,90,.45)', 'center', '700');
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], y = 146 + i * 40, sel = i === this.setSel;
        this.addHot(250, y - 28, 460, 42, () => { if (this.setSel === i) { this.adjustSetting(r, r.kind === 'slider' ? (I.mouse.x > 480 ? 1 : -1) : 1); } else { this.setSel = i; TLE.Audio.sfx('uiMove'); } }, 'r' + i);
        if (sel) { c.save(); rr(c, 246, y - 28, 468, 42, 9); c.fillStyle = 'rgba(255,215,130,.08)'; c.fill(); c.strokeStyle = 'rgba(242,198,109,.45)'; c.lineWidth = 1.4; c.stroke(); c.restore(); }
        label(c, r.label, 286, y, 19, sel ? '#fff1c9' : '#c3cce0', 'left', sel ? '700' : '600');
        if (r.kind === 'slider') {
          const bx = 590, bw = 160, by = y - 11;
          c.save(); rr(c, bx, by, bw, 10, 5); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill(); rr(c, bx, by, Math.max(4, bw * r.val), 10, 5); const gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, CYAN); gr.addColorStop(1, GOLD); c.fillStyle = gr; c.fill(); c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(bx + bw * r.val, by + 5, 7.5, 0, TAU); c.fill(); c.restore();
          label(c, Math.round(r.val * 100) + '%', 840, y, 16, sel ? GOLD : DIM, 'right');
          this.addHot(566, y - 24, 30, 34, () => { this.setSel = i; this.adjustSetting(r, -1); }, 'l' + i);
          this.addHot(742, y - 24, 30, 34, () => { this.setSel = i; this.adjustSetting(r, 1); }, 'rr' + i);
        } else {
          const txt = r.kind === 'toggle' ? (r.val ? 'On' : 'Off') : r.kind === 'action' ? r.actionLabel : r.names[r.choices.indexOf(r.val)];
          label(c, '◀  ' + txt + '  ▶', 806, y, 17, sel ? GOLD : '#9fabc8', 'right');
        }
      }
      const by = 146 + rows.length * 40 + 8, selB = this.setSel === rows.length;
      this.addHot(360, by - 28, 240, 40, () => { TLE.Audio.sfx('uiBack'); this.game.state = this.setReturn; }, 'back');
      label(c, '← Back', 480, by, selB ? 21 : 19, selB ? '#fff1c9' : '#b9c2d6', 'center', selB ? '700' : '600');
      label(c, '↑ ↓  select   ·   ← →  adjust   ·   ESC  back', 480, 516, 13, 'rgba(170,182,208,.65)', 'center');
    }

    // ---------- controls (view + remapping) ----------
    controlRows() {
      const I2 = TLE.Input;
      const k = (a) => I2.keyLabel((I2.map[a] || [])[0]);
      return [
        { act: null, label: 'Move', desc: 'A / D   or   ← / →' },
        { act: null, label: 'Look up / down', desc: 'W / S   or   ↑ / ↓' },
        { act: 'jump', label: 'Jump · Tidecall', desc: 'press again in mid-air for a second leap' },
        { act: 'attack', label: 'Strike', desc: 'hold for Bellbreaker, release to shatter' },
        { act: 'dash', label: 'Echo Step (dash)', desc: 'passes Gloam Veils & most attacks' },
        { act: 'spell', label: 'Echo Pulse', desc: 'costs 25 Echo' },
        { act: 'mend', label: 'Mend / Interact', desc: 'hold to mend (Echo) · F interact only' },
        { act: null, label: 'Aim strikes', desc: 'hold ↑ or ↓ (in air) while striking' },
        { act: 'pause', label: 'Pause', desc: 'also P' },
        { act: 'map', label: 'Map', desc: 'also M' },
      ].map((r) => ({ act: r.act, label: r.label, desc: r.desc, key: r.act ? k(r.act) : null }));
    }
    updateControls() {
      const g = this.game, rows = this.controlRows();
      if (this.ctrlSel === undefined) this.ctrlSel = 0;
      // waiting for a key press to bind
      if (this.rebindAction) {
        if (TLE.Input.capturedCode) {
          const code = TLE.Input.capturedCode; TLE.Input.capturedCode = null;
          if (code !== 'Escape') { TLE.Input.rebind(this.rebindAction, code); TLE.Audio.sfx('uiConfirm'); this.toast('Bound ' + this.rebindAction + ' → ' + TLE.Input.keyLabel(code), '#ffe3a1'); }
          this.rebindAction = null; TLE.Input.captureAction = null;
        }
        return;
      }
      if (this.clickHot()) return;
      const hv = this.hoverHot();
      if (hv !== -1 && typeof hv === 'number') { if (this.ctrlSel !== hv) { this.ctrlSel = hv; TLE.Audio.sfx('uiMove', { vol: 0.5 }); } this.hover = hv; }
      if (I.pressed('down')) { this.ctrlSel = (this.ctrlSel + 1) % rows.length; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('up')) { this.ctrlSel = (this.ctrlSel + rows.length - 1) % rows.length; TLE.Audio.sfx('uiMove'); }
      if (I.pressed('confirm')) {
        const r = rows[this.ctrlSel];
        if (r && r.act) { this.rebindAction = r.act; TLE.Input.captureAction = r.act; TLE.Audio.sfx('uiMove'); }
      }
      if (I.pressed('cancel') || I.pressed('pause')) { TLE.Audio.sfx('uiBack'); g.state = this.ctrlReturn; }
    }
    drawControls(c) {
      const t = this.t; this.hot = [];
      bgDim(c, 0.82);
      panel(c, 110, 48, 740, 452, 0.88);
      glowText(c, 'Controls', 480, 96, 32, '#fff1c9', 'rgba(255,255,255,.35)', 'center', '700');
      const dev = TLE.settings.device === 'mobile' ? 'Mobile' : TLE.settings.device === 'pc' ? 'PC' : 'Auto-detect';
      label(c, 'Scheme: ' + dev + ' — switch in Settings or the pause menu', 480, 120, 13, CYAN, 'center', 'italic', 1, true);
      const rows = this.controlRows();
      if (this.ctrlSel === undefined) this.ctrlSel = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], y = 146 + i * 27, sel = i === this.ctrlSel;
        if (r.act) this.addHot(140, y - 18, 680, 24, () => { if (this.ctrlSel === i) { this.rebindAction = r.act; TLE.Input.captureAction = r.act; TLE.Audio.sfx('uiMove'); } else { this.ctrlSel = i; TLE.Audio.sfx('uiMove'); } }, i);
        if (sel) { c.save(); rr(c, 138, y - 18, 684, 24, 7); c.fillStyle = 'rgba(255,215,130,.09)'; c.fill(); c.strokeStyle = 'rgba(242,198,109,.5)'; c.lineWidth = 1.2; c.stroke(); c.restore(); }
        label(c, r.label, 160, y + 1, 15, GOLD, 'left', '700');
        label(c, r.desc, 360, y + 1, 14, '#c3cce0');
        if (r.key) label(c, this.rebindAction === r.act ? 'press a key…' : '[' + r.key + ']', 812, y + 1, 15, sel ? '#ffe9b0' : CYAN, 'right', '700');
      }
      label(c, 'Select a highlighted action and press a key to rebind it. Touch: stick + Strike/Jump/Step/Pulse/Mend buttons.', 480, 466, 12, DIM, 'center', 'italic', 1, true);
      this.addHot(380, 474, 200, 32, () => { if (this.rebindAction) { this.rebindAction = null; TLE.Input.captureAction = null; } else { TLE.Audio.sfx('uiBack'); this.game.state = this.ctrlReturn; } }, 'back');
      label(c, this.rebindAction ? 'Esc — cancel…' : '← Back', 480, 496, 16, '#e8dcc0', 'center');
    }

    // ---------- HUD ----------
    drawHUD(c) {
      const g = this.game, S = g.save, t = this.t, maxHp = g.maxHp();
      if (this.hpShown === 0 && S.hp > 0) this.hpShown = S.hp;
      // HP pips
      const pipY = 34, n = maxHp, low = S.hp <= 1;
      for (let i = 0; i < n; i++) {
        const x = 34 + i * 24, filled = i < S.hp, pulse = low ? 0.6 + 0.4 * Math.sin(t * 9) : 1;
        c.save(); c.translate(x, pipY);
        if (filled) { c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, 0, 0, 18 * pulse, low ? '#ff5a5a' : '#ffcf6a', 0.5); c.restore(); }
        c.beginPath(); // flame-drop pip
        c.moveTo(0, -11); c.bezierCurveTo(8, -6, 9, 3, 0, 9); c.bezierCurveTo(-9, 3, -8, -6, 0, -11); c.closePath();
        if (filled) { const gr = c.createLinearGradient(0, -11, 0, 9); gr.addColorStop(0, low ? '#ffe0e0' : '#fff3c8'); gr.addColorStop(0.55, low ? '#ff6a6a' : '#ffb84a'); gr.addColorStop(1, low ? '#a01c2c' : '#c96a1e'); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(255,248,220,.65)'; c.lineWidth = 1.2; c.stroke(); }
        else { c.fillStyle = 'rgba(8,12,24,.55)'; c.fill(); c.strokeStyle = 'rgba(210,220,245,.28)'; c.lineWidth = 1.4; c.stroke(); }
        c.restore();
      }
      // Echo meter
      const ex = 28, ey = 54, ew = 150, eh = 9, k = U.clamp(S.echo / (S.maxEcho || 100), 0, 1);
      c.save(); rr(c, ex, ey, ew, eh, 5); c.fillStyle = 'rgba(6,10,22,.72)'; c.fill(); c.strokeStyle = 'rgba(150,215,255,.35)'; c.lineWidth = 1.3; c.stroke();
      if (k > 0.01) { rr(c, ex + 1.5, ey + 1.5, Math.max(3, (ew - 3) * k), eh - 3, 4); const gr = c.createLinearGradient(ex, 0, ex + ew, 0); gr.addColorStop(0, '#3fa8ff'); gr.addColorStop(1, '#bff4ff'); c.fillStyle = gr; c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.fillStyle = '#8fe6ff'; c.fill(); c.restore(); }
      // mend threshold tick
      const cost = (S.equip || []).indexOf('moss') >= 0 ? 25 : 33, tk = ex + ew * (cost / (S.maxEcho || 100));
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tk, ey - 2); c.lineTo(tk, ey + eh + 2); c.stroke();
      c.fillStyle = '#bff4ff'; c.beginPath(); c.moveTo(ex - 12, ey + 4.5); c.lineTo(ex - 6, ey - 1); c.lineTo(ex, ey + 4.5); c.lineTo(ex - 6, ey + 10); c.closePath(); c.fill(); c.restore();
      label(c, 'ECHO', ex + ew + 10, ey + 9, 11, 'rgba(160,215,245,.75)', 'left', '700');
      // Lumens top-right
      const lx = 928, ly = 34;
      c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, lx - 62, ly, 22, '#ffe08a', 0.35); c.restore();
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(lx - 62, ly, 5.5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,220,130,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(lx - 62, ly, 9.5, 0, TAU); c.stroke();
      label(c, String(S.lumens || 0), lx, ly + 6, 20, '#fff1c9', 'right', '700');
      // equipped charm mini-icons
      const eq = S.equip || [];
      for (let i = 0; i < eq.length; i++) { const ch = TLE.CHARMS[eq[i]]; if (!ch) continue; const cxp = 34 + i * 22, cyp = 78; c.save(); c.translate(cxp, cyp); c.fillStyle = ch.color; c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 0); c.lineTo(0, 7); c.lineTo(-6, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke(); c.restore(); }
      // area title
      if (this.area) {
        const a = this.area, k2 = a.t / 4.2, al = a.t < 0.6 ? a.t / 0.6 : a.t > 3.3 ? Math.max(0, (4.2 - a.t) / 0.9) : 1;
        if (al > 0.01) {
          label(c, a.name, 480, 104, 34, '#fff3d6', 'center', '700', al);
          c.save(); c.strokeStyle = `rgba(242,198,109,${0.5 * al})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(480 - 150 * Math.min(1, a.t * 2), 116); c.lineTo(480 + 150 * Math.min(1, a.t * 2), 116); c.stroke(); c.restore();
          label(c, a.zone.toUpperCase().split('').join(' '), 480, 134, 12, U.hexA(a.zoneColor, 0.85 * al), 'center', '700', al);
        }
      }
      // boss bar
      const b = g.boss;
      if (b && g.fightActive && (!b.dead || b.deadT < 1.2)) {
        const bw = 560, bx = 200, by = 496, ph = b.phase === 2;
        const frac = U.clamp(b.hp / b.maxHp, 0, 1);
        this.bossLag = this.bossLag === undefined ? frac : (this.bossLag > frac ? Math.max(frac, this.bossLag - 0.004) : frac);
        const al = b.dead ? Math.max(0, 1 - b.deadT / 1.2) : 1;
        c.save(); c.globalAlpha = al;
        label(c, b.name, 480, by - 10, 23, ph ? '#f0dcff' : '#fff1c9', 'center', '700');
        if (b.title) label(c, b.title, 480, by + 34, 13, ph ? 'rgba(214,180,255,.8)' : 'rgba(220,200,160,.7)', 'center', 'italic', 1, true);
        rr(c, bx, by, bw, 12, 6); c.fillStyle = 'rgba(6,8,18,.82)'; c.fill(); c.strokeStyle = ph ? 'rgba(214,170,255,.55)' : 'rgba(242,198,109,.5)'; c.lineWidth = 1.6; c.stroke();
        // lag bar
        if (this.bossLag > frac) { rr(c, bx + 2, by + 2, Math.max(2, (bw - 4) * this.bossLag), 8, 4); c.fillStyle = 'rgba(255,250,235,.75)'; c.fill(); }
        if (frac > 0.004) { rr(c, bx + 2, by + 2, Math.max(3, (bw - 4) * frac), 8, 4); const gr = c.createLinearGradient(bx, 0, bx + bw, 0); if (ph) { gr.addColorStop(0, '#7a4ae0'); gr.addColorStop(1, '#ff7ad8'); } else { gr.addColorStop(0, '#ff7a30'); gr.addColorStop(1, '#ffd36e'); } c.fillStyle = gr; c.fill(); }
        // phase notch
        const nx = bx + bw * b.phase2At; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(nx, by - 2); c.lineTo(nx, by + 14); c.stroke();
        if (ph) { c.save(); c.globalCompositeOperation = 'lighter'; TLE.Art.glow(c, bx + (bw - 4) * frac + 2, by + 6, 24, '#ff7ad8', 0.5 + 0.2 * Math.sin(t * 8)); c.restore(); }
        c.restore();
      }
      // toasts (word-wrapped so long hints never run off-screen)
      let ty = 164;
      for (let i = 0; i < this.toasts.length; i++) {
        const to = this.toasts[i], k2 = to.t / to.life, al = k2 < 0.12 ? k2 / 0.12 : k2 > 0.7 ? Math.max(0, (1 - k2) / 0.3) : 1;
        const lines = wrap(c, to.text, 820, 17, '700');
        for (const ln of lines) { label(c, ln, 480, ty - k2 * 10, 17, to.color, 'center', '700', al); ty += 23; }
        ty += 4;
      }
      // banner
      if (this.banner) {
        const b = this.banner, k2 = b.t / b.dur, aIn = Math.min(1, b.t / 0.45), aOut = Math.min(1, Math.max(0, (b.dur - b.t) / 0.5)), al = Math.min(aIn, aOut);
        const y = 196 - (1 - U.easeOut(aIn)) * 14;
        c.save(); c.globalAlpha = al;
        const gr = c.createLinearGradient(140, 0, 820, 0); gr.addColorStop(0, 'rgba(4,6,14,0)'); gr.addColorStop(0.5, 'rgba(4,6,14,.78)'); gr.addColorStop(1, 'rgba(4,6,14,0)');
        c.fillStyle = gr; c.fillRect(120, y - 44, 720, 88);
        c.strokeStyle = U.hexA(b.color, 0.7); c.lineWidth = 1.4; c.beginPath(); c.moveTo(260, y + 30); c.lineTo(700, y + 30); c.stroke();
        glowText(c, b.title, 480, y + 2, 34, '#fff6dd', U.hexA(b.color, 0.9), 'center', '700');
        label(c, b.sub, 480, y + 22, 13, U.hexA(b.color, 0.95), 'center', '700');
        c.restore();
      }
      this.drawDialogue(c);
    }
    drawDialogue(c) {
      const d = this.dialogue; if (!d) return;
      const t = this.t, line = d.lines[d.idx] || '', x = 120, y = 396, w = 720, h = 124;
      c.save(); c.globalAlpha = Math.min(1, d.t * 6 + 0.2);
      panel(c, x, y, w, h, 0.9, 'rgba(242,198,109,.5)');
      // speaker tab
      if (d.speaker) { rr(c, x + 26, y - 16, Math.max(120, d.speaker.length * 11 + 36), 30, 9); c.fillStyle = 'rgba(16,22,42,.96)'; c.fill(); c.strokeStyle = 'rgba(242,198,109,.6)'; c.lineWidth = 1.4; c.stroke(); label(c, d.speaker, x + 44, y + 5, 17, GOLD, 'left', '700'); }
      const shown = line.slice(0, Math.floor(d.chars)), lines = wrap(c, shown, w - 76, 19, '500');
      for (let i = 0; i < lines.length && i < 3; i++) label(c, lines[i], x + 38, y + 44 + i * 27, 19, '#efe8d8', 'left', '500');
      if (d.done) { const bx = x + w - 40, by = y + h - 24 + Math.sin(t * 5) * 2.5; caret(c, bx, by, 9, GOLD); }
      label(c, (d.idx + 1) + ' / ' + d.lines.length, x + w - 38, y + 24, 11, 'rgba(170,182,208,.55)', 'right');
      c.restore();
    }
    // ---------- shared overlay (drawn above everything by game) ----------
    drawFade(c, a) { if (a > 0.003) { c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = '#03050b'; c.fillRect(0, 0, 960, 540); c.restore(); } }
  };
  TLE.UIH = { rr, font, label, glowText, wrap, panel, bgDim, caret, GOLD, PALE, DIM, CYAN, RED };
})();
