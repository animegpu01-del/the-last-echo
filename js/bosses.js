/* The Last Echo — bosses, part A: base class, Gloamroot (Glimmergrove), The Bellwright (Cinderworks) */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TS = 32, TAU = Math.PI * 2;
  const Art = TLE.Art;
  TLE.BossClasses = TLE.BossClasses || {};

  class BossBase {
    constructor(game, key, def) {
      this.key = key; this.game = game; this.name = def.name; this.title = def.title || '';
      this.maxHp = def.hp; this.hp = def.hp; this.w = def.w; this.h = def.h; this.touchDmg = def.touch || 1; this.baseTouch = this.touchDmg;
      this.phase = 1; this.phase2At = def.phase2At || 0.5; this.dead = false; this.deadT = 0; this.dying = 0;
      this.state = 'intro'; this.stateT = 0; this.t = 0; this.hitFlash = 0; this.invuln = 0; this.introT = def.introT || 0.9;
      const room = game.room, sp = room.bossSpawn || [20, 8];
      const br = room.bossRect || [4, 4, room.w - 8, room.h - 8];
      this.ax = br[0] * TS; this.ay = br[1] * TS; this.aw = br[2] * TS; this.ah = br[3] * TS;
      this.floorY = (br[1] + br[3]) * TS; this.right = this.ax + this.aw;
      this.x = U.clamp((sp[0] + 0.5) * TS, this.ax + this.w / 2 + 8, this.right - this.w / 2 - 8);
      this.y = (sp[1] + 1) * TS;
      this.vx = 0; this.vy = 0; this.dir = -1;
    }
    rect() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
    cx() { return this.x; } cy() { return this.y - this.h / 2; }
    setState(s) { this.state = s; this.stateT = 0; this.onState(s); }
    onState() {}
    onPhase2() {}
    start(game) { this.setState('idle'); this.stateT = -0.55; }

    tickCommon(dt, game) {
      this.t += dt; this.stateT += dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.invuln > 0) this.invuln -= dt;
    }
    facePlayer(game) { const p = game.player; this.dir = p.x >= this.x ? 1 : -1; }
    inArenaX(x, pad) { pad = pad === undefined ? 0 : pad; return U.clamp(x, this.ax + this.w / 2 + pad, this.right - this.w / 2 - pad); }

    takeHit(dmg, opts, hx, hy, game) {
      if (this.dead || this.hp <= 0) return { hit: false };
      opts = opts || {};
      if (this.invuln > 0 || this.state === 'intro' || this.state === 'shift') {
        game.particles.burst(hx, hy, 4, { color: ['#ffffff', '#bcd0ff'], spMin: 30, spMax: 110, lifeMin: 0.1, lifeMax: 0.25, type: 'spark', sizeMin: 1.5, sizeMax: 2.5 });
        if (this.invuln > 0) TLE.Audio.sfx('clang', { vol: 0.35 });
        return { hit: false, blocked: true };
      }
      this.hp = Math.max(0, this.hp - dmg); this.hitFlash = 0.16;
      TLE.Audio.sfx(opts.heavy ? 'hitHeavy' : 'hit', { vol: 0.9 });
      game.particles.burst(hx, hy, opts.heavy ? 16 : 9, { color: [opts.heavy ? '#ffd27a' : '#fff3d0', '#ffffff', '#ffb347'], spMin: 60, spMax: opts.heavy ? 320 : 210, lifeMin: 0.15, lifeMax: 0.42, type: 'spark', sizeMin: 2, sizeMax: 3.8 });
      game.particles.add({ x: this.x + U.rand(-14, 14), y: this.y - this.h - 4, vx: U.rand(-14, 14), vy: -52, life: 0.6, size: 1, color: opts.heavy ? '#ffd27a' : '#fff3d0', type: 'text', text: String(Math.round(dmg)), font: (opts.heavy ? 'bold 22px' : 'bold 16px') + ' Georgia, serif', add: false });
      if (this.phase === 1 && this.hp > 0 && this.hp <= this.maxHp * this.phase2At) {
        this.phase = 2; this.enterPhase2(game);
      }
      if (this.hp <= 0) { this.die(game); return { hit: true, killed: true }; }
      return { hit: true };
    }
    enterPhase2(game) {
      this.setState('shift'); this.invuln = 1.35;
      TLE.Audio.sfx('roar'); game.cam.addShake(13, 0.7); if (TLE.settings.flash !== false) game.flash = Math.max(game.flash || 0, 0.45);
      game.particles.ring(this.x, this.y - this.h / 2, 220, '#ffd36e', { life: 0.7, lw: 5 });
      game.particles.burst(this.x, this.y - this.h / 2, 34, { color: ['#ffd36e', '#ffffff', '#ff8a4a', '#b58cff'], spMin: 80, spMax: 420, lifeMin: 0.4, lifeMax: 0.9, sizeMin: 2, sizeMax: 5, type: 'spark', drag: 1.4 });
      this.onPhase2(game);
    }
    die(game) {
      if (this.dead) return;
      this.dead = true; this.deadT = 0; this.burstT = 0;
      TLE.Audio.sfx('bossDie'); game.cam.addShake(14, 0.9); if (TLE.settings.flash !== false) game.flash = Math.max(game.flash || 0, 0.55);
      game.particles.ring(this.x, this.y - this.h / 2, 260, '#fff3d0', { life: 0.8, lw: 6 });
      game.particles.burst(this.x, this.y - this.h / 2, 46, { color: ['#ffd36e', '#ffffff', '#ff8a4a', '#8fe6ff'], spMin: 60, spMax: 460, lifeMin: 0.5, lifeMax: 1.3, sizeMin: 2, sizeMax: 6, type: 'dot', drag: 1.1, grav: 100 });
      if (game.onBossDefeated) game.onBossDefeated(this);
    }
    // lingering death animation, called by game while dead
    updateDead(dt, game) { this.deadT += dt; this.burstT -= dt; if (this.burstT <= 0 && this.deadT < 1.8) { this.burstT = 0.12; const c = this.ghostColor || '#ffd36e'; game.particles.burst(this.x + U.rand(-this.w / 2, this.w / 2), this.y - U.rand(10, this.h), 8, { color: [c, '#ffffff', '#ffb347'], spMin: 40, spMax: 240, lifeMin: 0.3, lifeMax: 0.8, sizeMin: 2, sizeMax: 5, type: 'dot', drag: 1, grav: -60 }); } }
    drawBarrier(ctx) { }
    draw() {}
  }
  TLE.BossBase = BossBase;

  // ============================================================
  // GLOAMROOT — the Root That Dreams (grove_arena), HP 240
  // ============================================================
  class Gloamroot extends BossBase {
    constructor(game) {
      super(game, 'gloamroot', { name: 'Gloamroot', title: 'The Root That Dreams', hp: 240, w: 76, h: 96, touch: 1, introT: 1.1 });
      this.y = this.floorY; this.rise = 0; this.bob = 0; this.fired = 0; this.wave2 = false; this.mouth = 0; this.ghostColor = '#b6ff7a';
      this.eyes = [{ x: 0, y: -56, r: 15 }, { x: -22, y: -74, r: 0 }, { x: 22, y: -74, r: 0 }];
    }
    onState(s) { if (s === 'volley' || s === 'erupt' || s === 'lash') { this.fired = 0; this.wave2 = false; } }
    onPhase2() {
      game_ring(this);
      const g = this.game;
      // awaken extra eyes
      this.eyes[1].r = 8; this.eyes[2].r = 8;
      // summon two gloamlings (crawlers) once
      for (const ox of [-110, 110]) {
        const ex = U.clamp(this.x + ox, this.ax + 40, this.right - 40);
        const e = TLE.createEnemy('crawler', ex, this.floorY - 10); e.active = true; e.dir = ox < 0 ? -1 : 1; e.tint = '#b58cff';
        g.enemies.push(e);
        g.particles.burst(ex, this.floorY - 12, 16, { color: ['#b58cff', '#7dffd0', '#ffffff'], spMin: 40, spMax: 180, lifeMin: 0.3, lifeMax: 0.7, sizeMin: 2, sizeMax: 4, type: 'dot' });
      }
    }
    update(dt, game) {
      if (this.dead) { this.updateDead(dt, game); return; }
      this.tickCommon(dt, game);
      const p = game.player;
      this.rise = U.approach(this.rise, 1, dt * 1.6);
      this.mouth = Math.max(0, this.mouth - dt * 2.5);
      const sp = this.stateT;
      switch (this.state) {
        case 'intro':
          if (sp > this.introT) this.start(game);
          break;
        case 'shift':
          game.cam.addShake(2.5, 0.1);
          if (sp > 1.35) { this.setState('idle'); this.stateT = -0.3; }
          break;
        case 'idle':
          if (sp > (this.phase === 2 ? 0.55 : 0.85)) {
            const r = Math.random();
            if (this.phase === 2 && r < 0.3) this.setState('lash');
            else if (r < 0.55) this.setState('erupt'); else this.setState('volley');
          }
          break;
        case 'volley': {
          const bursts = this.phase === 2 ? 3 : 2, t0 = 0.48, gap = 0.27;
          if (this.fired < bursts && sp > t0 + this.fired * gap) {
            this.fired++; this.mouth = 1;
            const bx = this.x, by = this.y - 62, a0 = Math.atan2((p.y - 18) - by, p.x - bx);
            const n = this.phase === 2 ? 6 : 5, spread = 0.2;
            for (let i = 0; i < n; i++) {
              const a = a0 + (i - (n - 1) / 2) * spread + U.rand(-0.04, 0.04), v = this.phase === 2 ? 215 : 190;
              game.spawnProjectile({ kind: 'orb', x: bx + Math.cos(a) * 26, y: by + Math.sin(a) * 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8, life: 3.2, dmg: 1, color: this.phase === 2 ? '#c79bff' : '#a8ff9a', hitSet: new Set() });
            }
            TLE.Audio.sfx('shoot', { vol: 0.7, f: 300 });
            game.particles.burst(bx, by, 8, { color: ['#a8ff9a', '#ffffff'], spMin: 50, spMax: 190, lifeMin: 0.2, lifeMax: 0.45, type: 'dot', sizeMin: 2, sizeMax: 4 });
            game.cam.addShake(2, 0.1);
          }
          if (sp > t0 + bursts * gap + 0.35) this.setState('idle');
          break;
        }
        case 'erupt': {
          const first = 0.46, second = this.phase === 2 ? 1.0 : 99;
          if (this.fired === 0 && sp > first) {
            this.fired = 1; this.spawnSpikes(game, p, this.phase === 2 ? 5 : 3);
          }
          if (this.fired === 1 && sp > second) { this.fired = 2; this.spawnSpikes(game, p, 4); }
          if (sp > second + 0.55) this.setState('idle');
          break;
        }
        case 'lash': {
          // phase 2: ring of eruptions converging on the player plus orb volley
          if (this.fired === 0 && sp > 0.36) { this.fired = 1; this.spawnSpikes(game, p, 7, 0.62); this.mouth = 1; }
          if (this.fired === 1 && sp > 0.7) {
            this.fired = 2; const bx = this.x, by = this.y - 62, a0 = Math.atan2((p.y - 18) - by, p.x - bx);
            for (let i = 0; i < 8; i++) { const a = a0 + (i - 3.5) * 0.17; game.spawnProjectile({ kind: 'orb', x: bx, y: by, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, r: 8, life: 3.0, dmg: 1, color: '#c79bff', hitSet: new Set() }); }
            TLE.Audio.sfx('shoot', { vol: 0.7, f: 320 });
          }
          if (sp > 1.55) this.setState('idle');
          break;
        }
      }
      this.bob = Math.sin(this.t * 1.7) * 3;
    }
    spawnSpikes(game, p, count, delay) {
      const d = delay || 0.64, xs = [];
      for (let i = 0; i < count; i++) { const off = (i - (count - 1) / 2) * 58; xs.push(U.clamp(p.x + off + U.rand(-10, 10), this.ax + 24, this.right - 24)); }
      for (const x of xs) game.spawnProjectile({ kind: 'spike', x, y: this.floorY, delay: d + U.rand(0, 0.08), dur: 0.55, w: 44, h: 66, dmg: 1, color: this.phase === 2 ? '#c79bff' : '#a8ff9a', hitSet: new Set() });
      TLE.Audio.sfx('warn', { vol: 0.5 }); game.cam.addShake(2, 0.1);
    }
    draw(ctx, game) {
      const t = this.t, x = this.x, fy = this.floorY, rise = U.easeOut(Math.min(1, this.rise)), p2 = this.phase === 2;
      const hf = this.hitFlash > 0 ? this.hitFlash / 0.16 : 0, dy = (1 - rise) * 90 + (this.dead ? Math.min(60, this.deadT * 90) : 0);
      const bob = this.bob * rise;
      ctx.save(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, fy + 2, 78, 11, 0, 0, TAU); ctx.fill();
      ctx.translate(x, fy);
      // rising earth chunks
      // root mound
      ctx.fillStyle = '#0c2426';
      ctx.beginPath(); ctx.moveTo(-84, 0); ctx.quadraticCurveTo(-70, -22, -46, -14); ctx.quadraticCurveTo(-34, -40, -14, -26 + bob * 0.2); ctx.lineTo(14, -26 + bob * 0.2); ctx.quadraticCurveTo(34, -40, 46, -14); ctx.quadraticCurveTo(70, -22, 84, 0); ctx.closePath(); ctx.fill();
      // sprawling roots
      ctx.strokeStyle = '#123436'; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3, bx = s * (22 + k * 16), ex = s * (52 + k * 20), ey = 2 - k * 3, cy = -16 - k * 4 + Math.sin(t * 1.3 + i) * 3; ctx.lineWidth = 9 - k * 2; ctx.beginPath(); ctx.moveTo(bx, -14 + k * 3); ctx.quadraticCurveTo(bx + s * 18, cy, ex, ey); ctx.stroke(); ctx.fillStyle = '#1c4c48'; ctx.beginPath(); ctx.arc(ex, ey, 4 - k * 0.6, 0, TAU); ctx.fill(); }
      ctx.translate(0, -dy);
      // light aura
      Art.glow(ctx, 0, -56 + bob, 120, p2 ? '#b58cff' : '#7dffd0', 0.22 + 0.06 * Math.sin(t * 2.2) + (this.mouth > 0 ? 0.15 * this.mouth : 0));
      // stem
      const sg = ctx.createLinearGradient(-20, 0, 20, 0); sg.addColorStop(0, '#0a2224'); sg.addColorStop(0.5, '#1f5450'); sg.addColorStop(1, '#0a2224');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-30, -6); ctx.quadraticCurveTo(-20, -36, -14, -48 + bob); ctx.lineTo(14, -48 + bob); ctx.quadraticCurveTo(20, -36, 30, -6); ctx.closePath(); ctx.fill();
      // back petals (3)
      const open = 0.72 + 0.08 * Math.sin(t * 1.4) + (p2 ? 0.18 : 0) + (this.state === 'volley' && this.stateT > 0.3 ? 0.12 : 0);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.62 - (p2 ? 0 : 0.05), r = 66 + (p2 ? 6 : 0);
        ctx.save(); ctx.translate(0, -60 + bob); ctx.rotate(a + Math.PI / 2 - 0.95 * open); ctx.scale(-1, 1);
        ctx.rotate(-1.25); // petal sweeps outward
        const pg = ctx.createLinearGradient(0, 0, r, 0); pg.addColorStop(0, '#0d2e30'); pg.addColorStop(0.6, p2 ? '#3a2a66' : '#1f5a52'); pg.addColorStop(1, p2 ? '#7a52c8' : '#3fa382');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(r * 0.45, -26, r, -4); ctx.quadraticCurveTo(r * 0.55, 24, 10, 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = U.hexA(p2 ? '#d3b3ff' : '#8dffdc', 0.55 + 0.2 * Math.sin(t * 2 + i)); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 2); ctx.quadraticCurveTo(r * 0.5, -4, r - 6, -2); ctx.stroke();
        ctx.fillStyle = U.hexA(p2 ? '#d3b3ff' : '#a6fff0', 0.85); for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(r * (0.3 + k * 0.18), -8 + k * 3.4, 2.2, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      // bulb body
      const bg = ctx.createRadialGradient(-12, -70 + bob, 6, 0, -58 + bob, 48); bg.addColorStop(0, p2 ? '#3b2f6a' : '#236058'); bg.addColorStop(0.55, p2 ? '#231a48' : '#123c3a'); bg.addColorStop(1, '#071a1c');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -110 + bob); ctx.bezierCurveTo(36, -98 + bob, 46, -62 + bob, 34, -36 + bob); ctx.bezierCurveTo(22, -22 + bob, -22, -22 + bob, -34, -36 + bob); ctx.bezierCurveTo(-46, -62 + bob, -36, -98 + bob, 0, -110 + bob); ctx.fill();
      // bark ridges
      ctx.strokeStyle = 'rgba(4,14,16,.6)'; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 16, -102 + bob); ctx.quadraticCurveTo(i * 26, -66 + bob, i * 14, -34 + bob); ctx.stroke(); }
      // thorn crown
      ctx.fillStyle = p2 ? '#6a4ab0' : '#1c5a50';
      for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, -84 + bob + Math.sin(a) * 26); ctx.lineTo(Math.cos(a) * 54, -84 + bob + Math.sin(a) * 52); ctx.lineTo(Math.cos(a + 0.16) * 30, -84 + bob + Math.sin(a + 0.16) * 26); ctx.closePath(); ctx.fill(); }
      // eyes
      for (let i = 0; i < 3; i++) {
        const e = this.eyes[i]; if (e.r <= 0) continue;
        const ex = e.x * (1 + 0.06 * Math.sin(t * 2)), ey = e.y + bob, blink = Math.sin(t * 0.9 + i) > 0.96 ? 0.15 : 1;
        const lookX = U.clamp((game.player.x - this.x) * 0.03, -5, 5), lookY = U.clamp((game.player.y - 30 - (fy + ey)) * 0.02, -3, 3);
        Art.glow(ctx, ex, ey, e.r * 2.6, p2 ? '#c79bff' : '#ffb347', 0.65);
        ctx.fillStyle = '#160c08'; ctx.beginPath(); ctx.ellipse(ex, ey, e.r + 3, (e.r + 3) * blink, 0, 0, TAU); ctx.fill();
        const eg = ctx.createRadialGradient(ex + lookX, ey + lookY, 1, ex, ey, e.r); eg.addColorStop(0, '#fff6d0'); eg.addColorStop(0.45, p2 ? '#d6a4ff' : '#ffcf5a'); eg.addColorStop(1, p2 ? '#6a2ad0' : '#b0520e');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, e.r, e.r * blink, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1a0d06'; ctx.beginPath(); ctx.ellipse(ex + lookX, ey + lookY, e.r * 0.2, e.r * 0.72 * blink, 0.12, 0, TAU); ctx.fill();
      }
      // mouth
      const mo = 0.35 + 0.5 * Math.max(this.mouth, this.state === 'volley' && this.stateT > 0.25 ? 0.7 : 0);
      ctx.fillStyle = '#0b0406'; ctx.beginPath(); ctx.ellipse(0, -38 + bob, 17, 6 + mo * 8, 0, 0, TAU); ctx.fill();
      if (this.mouth > 0.05) { Art.glow(ctx, 0, -38 + bob, 30 + 20 * this.mouth, p2 ? '#c79bff' : '#a8ff9a', 0.75 * this.mouth); }
      for (let i = 0; i < 5; i++) { const tx = -14 + i * 7; ctx.fillStyle = '#e8f5d8'; ctx.beginPath(); ctx.moveTo(tx - 2.4, -42 + bob); ctx.lineTo(tx, -34 + bob + (i % 2) * 2); ctx.lineTo(tx + 2.4, -42 + bob); ctx.fill(); }
      // drooping vines
      ctx.strokeStyle = 'rgba(120,230,190,.35)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) { const vx = -30 + i * 20, sw = Math.sin(t * 1.5 + i) * 5; ctx.beginPath(); ctx.moveTo(vx, -34 + bob); ctx.quadraticCurveTo(vx + sw, -18, vx + sw * 1.6, -4 + Math.sin(t * 2 + i) * 2); ctx.stroke(); }
      if (this.state === 'erupt' || this.state === 'lash') Art.glow(ctx, 0, -50 + bob, 80, p2 ? '#c79bff' : '#a8ff9a', 0.25 + 0.1 * Math.sin(t * 14));
      if (hf > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.7, hf); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -62 + bob, 44, 52, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      if (this.dead) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - this.deadT / 2.0); /* fade handled by caller usually */ ctx.restore(); }
    }
  }
  function game_ring(b) { const g = b.game; g.particles.ring(b.x, b.floorY - 50, 160, '#b58cff', { life: 0.6, lw: 5 }); }
  TLE.BossClasses.gloamroot = Gloamroot;

  // ============================================================
  // THE BELLWRIGHT — Keeper of the Last Furnace (forge_boss), HP 380
  // ============================================================
  class Bellwright extends BossBase {
    constructor(game) {
      super(game, 'bellwright', { name: 'The Bellwright', title: 'Keeper of the Last Furnace', hp: 380, w: 62, h: 96, touch: 1, introT: 1.2 });
      this.y = this.floorY; this.onGround = true; this.vx = 0; this.vy = 0; this.hammerA = -0.55; this.leapHit = false; this.slamDone = 0; this.stunHits = 0; this.burstWaves = 0; this.ghostColor = '#ff9a3c'; this.steamT = 0;
      this.b = { x: this.x, y: this.y, w: this.w, h: this.h, vx: 0, vy: 0 };
    }
    onState(s) {
      if (s === 'slam') { this.slamDone = 0; }
      if (s === 'bells') { this.fired = 0; }
      if (s === 'leap' ) { this.leapHit = true; }
      if (s === 'stun') { TLE.Audio.sfx('clang'); this.game.cam.addShake(10, 0.4); this.stunHits = 0; }
    }
    update(dt, game) {
      if (this.dead) { this.updateDead(dt, game); return; }
      this.tickCommon(dt, game);
      const p = game.player, sp = this.stateT, p2 = this.phase === 2, room = game.room, brk = game.save.cracked;
      const dx = p.x - this.x, adx = Math.abs(dx), dy = p.y - this.y;
      this.touchDmg = this.baseTouch;
      let targetHammer = -0.55, gravOn = 1900;

      if (this.state === 'intro') {
        this.facePlayer(game);
        if (sp > this.introT) { this.setState('idle'); this.stateT = -0.4; }
      } else if (this.state === 'shift') {
        game.cam.addShake(2.5, 0.1);
        if (sp > 1.35) { this.setState('idle'); this.stateT = -0.2; }
      } else {
        // horizontal control by state
        if (this.state === 'idle') {
          this.facePlayer(game);
          const want = adx > 92 ? this.dir * (p2 ? 105 : 74) : 0;
          this.vx = U.approach(this.vx, want, 900 * dt);
          if (sp > (p2 ? 0.32 : 0.46)) {
            const r = Math.random();
            if (p2 && adx > 190 && r < 0.34) this.setState('chargeWind');
            else if (adx < 118) this.setState('slamWind');
            else if (r < 0.42) this.setState('leapWind');
            else if (adx > 150) this.setState('bellsWind');
            else this.setState('slamWind');
          }
        } else if (this.state === 'slamWind') {
          targetHammer = -2.1; this.vx = U.approach(this.vx, 0, 1600 * dt);
          if (sp > (p2 ? 0.5 : 0.64)) this.setState('slam');
        } else if (this.state === 'slam') {
          targetHammer = 1.05; this.vx = U.approach(this.vx, 0, 2400 * dt);
          if (this.slamDone === 0 && sp > 0.07) {
            this.slamDone = 1; TLE.Audio.sfx('shockwave'); game.cam.addShake(10, 0.35);
            game.particles.burst(this.x + this.dir * 72, this.floorY - 4, 22, { color: ['#ffb347', '#ff7a30', '#ffe6a3', '#7a2a1a'], spMin: 80, spMax: 380, ang: -Math.PI / 2, spread: 2.2, lifeMin: 0.3, lifeMax: 0.8, sizeMin: 2, sizeMax: 5, type: 'shard', grav: 800 });
            this.slamSpikes(game, p);
          }
          if (this.slamDone === 1 && p2 && sp > 0.24) {
            this.slamDone = 2;
            game.spawnProjectile({ kind: 'wave', x: this.x + this.dir * 70, y: this.floorY, vx: this.dir * 380, dir: this.dir, w: 36, h: 46, life: 1.6, dmg: 1, color: '#ff9a3c', hitSet: new Set() });
          }
          if (sp > (p2 ? 0.3 : 0.24)) { this.setState('recover'); this.recoverT = p2 ? 0.5 : 0.74; }
        } else if (this.state === 'recover') {
          targetHammer = 0.55; this.vx = U.approach(this.vx, 0, 1600 * dt);
          if (sp > (this.recoverT || 0.7)) this.setState('idle');
        } else if (this.state === 'leapWind') {
          targetHammer = -1.5; this.vx = U.approach(this.vx, 0, 2400 * dt); this.facePlayer(game);
          if (sp > (p2 ? 0.32 : 0.44)) {
            this.setState('leap'); this.launched = true; this.leapHit = true;
            const flightT = 2 * (p2 ? 800 : 760) / 1900;
            this.vy = -(p2 ? 800 : 760); this.vx = U.clamp((p.x - this.x) / flightT, -360, 360);
            TLE.Audio.sfx('jump', { vol: 0.8 }); TLE.Audio.sfx('roar', { vol: 0.35 });
            game.particles.burst(this.x, this.floorY, 14, { color: ['#ffb347', '#8a5a3a', '#ffe6a3'], spMin: 60, spMax: 240, ang: -Math.PI / 2, spread: 2.4, lifeMin: 0.2, lifeMax: 0.5, type: 'smoke', sizeMin: 3, sizeMax: 7, add: false, alpha: 0.6 });
          }
        } else if (this.state === 'leap') {
          targetHammer = -2.3; this.touchDmg = 1;
          const prevVy = this.vy;
          if (this.justLanded) {
            this.justLanded = false; this.setState('leapLand'); this.landDone = false;
            TLE.Audio.sfx('shockwave'); game.cam.addShake(12, 0.45);
            game.particles.ring(this.x, this.floorY - 4, 130, '#ffb347', { life: 0.45, lw: 5 });
            game.particles.burst(this.x, this.floorY - 4, 26, { color: ['#ffb347', '#ff7a30', '#ffe6a3', '#7a2a1a'], spMin: 90, spMax: 420, ang: -Math.PI / 2, spread: 2.8, lifeMin: 0.3, lifeMax: 0.8, sizeMin: 2, sizeMax: 5, type: 'shard', grav: 800 });
          }
        } else if (this.state === 'leapLand') {
          targetHammer = 1.05;
          if (sp > 0.08 && !this.landDone) {
            this.landDone = true;
            for (const d of [-1, 1]) game.spawnProjectile({ kind: 'wave', x: this.x + d * 50, y: this.floorY, vx: d * 350, dir: d, w: 36, h: 44, life: 1.8, dmg: 1, color: '#ff9a3c', hitSet: new Set() });
            this.slamSpikes(game, p, 0.5);
          }
          if (sp > 0.3) { this.setState('recover'); this.recoverT = p2 ? 0.42 : 0.62; }
        } else if (this.state === 'bellsWind') {
          targetHammer = -1.9; this.vx = U.approach(this.vx, 0, 1800 * dt); this.facePlayer(game);
          if (sp > (p2 ? 0.38 : 0.5)) { this.setState('bells'); }
        } else if (this.state === 'bells') {
          targetHammer = -1.2;
          const times = p2 ? [0.06, 0.36] : [0.06];
          if ((this.fired || 0) < times.length && sp > times[this.fired || 0]) {
            this.fired = (this.fired || 0) + 1; this.facePlayer(game);
            const bx = this.x + this.dir * 22, by = this.y - 78, a0 = Math.atan2((p.y - 20) - by, p.x - bx);
            const n = p2 ? 5 : 3;
            for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.26; game.spawnProjectile({ kind: 'shard', x: bx, y: by, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 9, life: 3.2, dmg: 1, color: '#ff9a3c', hitSet: new Set(), vr: 7, rot: Math.random() * 6 }); }
            TLE.Audio.sfx('bell', { vol: 0.6, f: 280 }); game.cam.addShake(3, 0.15);
            game.particles.ring(bx, by, 34, '#ffb347', { life: 0.35, lw: 3 });
          }
          if (sp > times[times.length - 1] + 0.34) { this.setState('recover'); this.recoverT = 0.38; }
        } else if (this.state === 'chargeWind') {
          targetHammer = 0.45; this.vx = U.approach(this.vx, 0, 2200 * dt); this.facePlayer(game);
          if (this.animT === undefined) this.animT = 0; this.animT += dt;
          if (this.animT % 0.12 < dt) game.particles.burst(this.x + this.dir * 40, this.y - 40 + U.rand(-24, 24), 4, { color: ['#ffb347', '#ff5a1f', '#ffffff'], spMin: 60, spMax: 200, ang: this.dir > 0 ? 0.4 : Math.PI - 0.4, spread: 1.4, lifeMin: 0.15, lifeMax: 0.35, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
          if (sp > 0.56) { this.setState('charge'); TLE.Audio.sfx('roar', { vol: 0.5 }); game.cam.addShake(5, 0.2); }
        } else if (this.state === 'charge') {
          targetHammer = 0.9; this.vx = this.dir * 560; this.touchDmg = 2;
          if (this.animT === undefined) this.animT = 0; this.animT += dt;
          if (this.animT % 0.05 < dt) game.particles.add({ x: this.x - this.dir * 10, y: this.y - U.rand(20, 80), vx: -this.dir * U.rand(30, 120), vy: U.rand(-50, 10), life: U.rand(0.2, 0.45), size: U.rand(2.5, 5), color: U.choice(['#ffb347', '#ff5a1f', '#ffe6a3']), type: 'dot', add: true });
          if (this.hitWall || sp > 1.1 || this.x <= this.ax + this.w / 2 + 2 || this.x >= this.right - this.w / 2 - 2) { this.vx = 0; this.setState('stun'); this.touchDmg = this.baseTouch; }
        } else if (this.state === 'stun') {
          targetHammer = 0.35; this.vx = U.approach(this.vx, 0, 2600 * dt);
          if (this.animT === undefined) this.animT = 0; this.animT += dt;
          if (this.animT % 0.3 < dt) { const a = Math.random() * TAU; game.particles.add({ x: this.x + Math.cos(a) * 22, y: this.y - 104 + Math.sin(a) * 8, vx: Math.cos(a) * 30, vy: -20, life: 0.5, size: 2.2, color: '#ffe6a3', type: 'dot', add: true }); }
          if (sp > 1.05) { this.setState('recover'); this.recoverT = 0.35; }
        }
      }
      // physics
      this.hammerA = U.damp(this.hammerA, targetHammer, 18, dt);
      const wasOn = this.onGround;
      const b = this.b; b.x = this.x; b.y = this.y; b.vx = this.vx; b.vy = this.vy;
      TLE.moveBody(room, b, dt, brk, { grav: gravOn, maxFall: 1100, keepVx: true });
      this.x = U.clamp(b.x, this.ax + this.w / 2 + 8, this.right - this.w / 2 - 8);
      this.y = Math.min(b.y, this.floorY);
      if (this.y >= this.floorY - 0.01) { this.y = this.floorY; if (this.vy > 0) this.vy = 0; this.onGround = true; } else this.onGround = b.onGround;
      this.vx = b.vx; this.vy = b.vy; this.hitWall = b.hitWall;
      if (this.state === 'leap' && !wasOn && this.onGround) this.justLanded = true;
      if (this.onGround && this.state !== 'leap') this.vy = Math.max(0, this.vy);
      // steam chimney
      this.steamT -= dt;
      if (this.steamT <= 0 && !this.dead) { this.steamT = p2 ? 0.07 : 0.14; game.particles.add({ x: this.x - this.dir * 14 + U.rand(-4, 4), y: this.y - 94, vx: U.rand(-12, 12) - this.vx * 0.1, vy: U.rand(-46, -22), life: U.rand(0.6, 1.1), size: U.rand(3, 6) + (p2 ? 2 : 0), color: p2 ? '#ff9a5a' : '#7a6a66', type: 'smoke', add: false, alpha: 0.45 }); if (p2 && Math.random() < 0.5) game.particles.add({ x: this.x - this.dir * 14, y: this.y - 96, vx: U.rand(-20, 20), vy: U.rand(-90, -40), life: U.rand(0.3, 0.6), size: U.rand(1.5, 3), color: '#ffb347', type: 'dot', add: true }); }
    }
    slamSpikes(game, p, delay) {
      const p2 = this.phase === 2, n = p2 ? 4 : 3, d = delay || 0.52;
      const dirSign = p.x >= this.x ? 1 : -1;
      // melee sweep
      const box = { x: dirSign > 0 ? this.x + 4 : this.x - 4 - 124, y: this.y - 104, w: 124, h: 108 };
      if (U.overlap(box.x, box.y, box.w, box.h, p.x - 9, p.y - 36, 18, 36)) p.hurt(2, this.x, game);
      // floor waves both sides
      for (const d2 of [-1, 1]) game.spawnProjectile({ kind: 'wave', x: U.clamp(this.x + d2 * 56, this.ax + 20, this.right - 20), y: this.floorY, vx: d2 * 360, dir: d2, w: 36, h: 46, life: 1.9, dmg: 1, color: '#ff9a3c', hitSet: new Set() });
      // tracked eruptions near player
      for (let i = 0; i < n; i++) { const x = U.clamp(p.x + (i - (n - 1) / 2) * 56, this.ax + 24, this.right - 24); game.spawnProjectile({ kind: 'spike', x, y: this.floorY, delay: d + i * 0.05, dur: 0.5, w: 44, h: 60, dmg: 1, color: '#ff9a3c', hitSet: new Set() }); }
      TLE.Audio.sfx('warn', { vol: 0.45 });
    }
    draw(ctx, game) {
      const t = this.t, x = this.x, y = this.y, d = this.dir, p2 = this.phase === 2, hf = this.hitFlash > 0 ? this.hitFlash / 0.16 : 0;
      const walk = this.onGround && Math.abs(this.vx) > 30 ? Math.sin(t * 11) : 0;
      const bob = this.onGround ? Math.abs(walk) * 2.5 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.36)'; ctx.beginPath(); ctx.ellipse(x, (this.onGround ? y : this.floorY) + 2, 32, 7, 0, 0, TAU); ctx.fill();
      Art.glow(ctx, x, y - 50, 96, p2 ? '#ff5a1f' : '#ff8a30', 0.32 + 0.08 * Math.sin(t * 5));
      ctx.save(); ctx.translate(x, y - bob); ctx.scale(d, 1);
      // legs
      ctx.fillStyle = '#241a1c';
      rr2(ctx, -20 + walk * 5, -30, 17, 30, 4); ctx.fill();
      rr2(ctx, 3 - walk * 5, -30, 17, 30, 4); ctx.fill();
      ctx.fillStyle = '#4a3a38'; rr2(ctx, -22 + walk * 5, -34, 21, 8, 3); ctx.fill(); rr2(ctx, 1 - walk * 5, -34, 21, 8, 3); ctx.fill();
      ctx.fillStyle = p2 ? '#ff8a30' : '#8a7a6a'; rr2(ctx, -20 + walk * 5, -8, 17, 6, 2); ctx.fill(); rr2(ctx, 3 - walk * 5, -8, 17, 6, 2); ctx.fill();
      // back cloak/apron tail
      ctx.fillStyle = '#1c1216'; ctx.beginPath(); ctx.moveTo(-20, -78); ctx.quadraticCurveTo(-44, -50, -36 - Math.abs(this.vx) * 0.03, -16); ctx.quadraticCurveTo(-22, -24, -14, -24); ctx.closePath(); ctx.fill();
      // torso bell armor
      const g = ctx.createLinearGradient(-30, -84, 30, -24); g.addColorStop(0, '#7a5744'); g.addColorStop(0.5, '#553a32'); g.addColorStop(1, '#2c1d1c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-26, -86); ctx.quadraticCurveTo(-40, -56, -34, -24); ctx.lineTo(34, -24); ctx.quadraticCurveTo(40, -56, 26, -86); ctx.closePath(); ctx.fill();
      // hoops
      ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-35, -34); ctx.lineTo(35, -34); ctx.moveTo(-30, -70); ctx.lineTo(30, -70); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-32, -46); ctx.lineTo(33, -46); ctx.moveTo(-28, -78); ctx.lineTo(29, -78); ctx.stroke();
      // furnace grate belly
      ctx.fillStyle = '#170b0a'; rr2(ctx, -15, -60, 30, 22, 7); ctx.fill();
      const fg = ctx.createRadialGradient(0, -49, 1, 0, -49, 18); fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.45, p2 ? '#ff6a20' : '#ff9a3c'); fg.addColorStop(1, 'rgba(120,30,10,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = fg; ctx.fillRect(-20, -69, 40, 42); ctx.restore();
      ctx.fillStyle = '#170b0a'; ctx.fillRect(-3, -60, 3, 22); ctx.fillRect(5, -60, 3, 22); ctx.fillRect(-15, -50, 30, 2.6);
      // phase2 cracks
      if (p2) { ctx.strokeStyle = U.hexA('#ffb347', 0.7 + 0.3 * Math.sin(t * 8)); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-22, -76); ctx.lineTo(-14, -66); ctx.lineTo(-20, -58); ctx.moveTo(24, -84); ctx.lineTo(18, -74); ctx.lineTo(26, -64); ctx.stroke(); }
      // back shoulder
      ctx.fillStyle = '#3f2c28'; ctx.beginPath(); ctx.arc(-27, -80, 13, 0, TAU); ctx.fill();
      // chimney on back
      ctx.fillStyle = '#2a1d1c'; rr2(ctx, -34, -98, 11, 24, 3); ctx.fill(); ctx.fillStyle = p2 ? '#ff7a30' : '#5a4038'; rr2(ctx, -36, -102, 15, 6, 2); ctx.fill();
      // head: bell-helm
      ctx.fillStyle = '#6e4e3c'; ctx.beginPath(); ctx.moveTo(-10, -104); ctx.quadraticCurveTo(-13, -92, -19, -86); ctx.lineTo(19, -86); ctx.quadraticCurveTo(13, -92, 10, -104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c98a4a'; ctx.beginPath(); ctx.arc(0, -106, 5, 0, TAU); ctx.fill();
      // horns (bell handles)
      ctx.strokeStyle = '#c9b28a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, -96); ctx.quadraticCurveTo(-26, -112, -8, -118); ctx.moveTo(12, -96); ctx.quadraticCurveTo(26, -112, 8, -118); ctx.stroke();
      // eye slit
      Art.glow(ctx, 5, -93, 14, p2 ? '#ff5a1f' : '#ffb347', 0.85); ctx.fillStyle = '#160c0a'; ctx.fillRect(-11, -95, 24, 5.5); ctx.fillStyle = p2 ? '#ff8a30' : '#ffd27a'; ctx.fillRect(-2, -94, 12, 3.2);
      // rivets
      ctx.fillStyle = '#e0b070'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 12, -88, 1.6, 0, TAU); ctx.fill(); }
      // front arm & hammer
      const ha = this.hammerA, sx = 18, sy = -70;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ha);
      // arm
      ctx.strokeStyle = '#5a4038'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 6); ctx.lineTo(40, 2); ctx.stroke();
      // shaft
      ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(86, 6); ctx.stroke();
      ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, 6); ctx.lineTo(32, 6); ctx.moveTo(50, 6); ctx.lineTo(54, 6); ctx.stroke();
      // hammer head
      ctx.save(); ctx.translate(88, 6); ctx.rotate(ha * 0.12);
      const hg = ctx.createLinearGradient(-16, -26, 16, 26); hg.addColorStop(0, '#a9afbd'); hg.addColorStop(0.5, '#6b7180'); hg.addColorStop(1, '#3a3f4c');
      ctx.fillStyle = hg; rr2(ctx, -15, -28, 30, 56, 7); ctx.fill();
      ctx.fillStyle = '#c98a4a'; rr2(ctx, -17, -7, 34, 14, 4); ctx.fill();
      Art.glow(ctx, 0, 0, 26, p2 ? '#ff8a30' : '#ffb347', 0.45 + 0.2 * Math.sin(t * 6)); ctx.fillStyle = p2 ? '#ff8a30' : '#ffd27a';
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(6, 2); ctx.lineTo(0, 9); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fill();
      // hammer face plate
      ctx.fillStyle = '#8a7a6a'; rr2(ctx, 10, -24, 7, 48, 3); ctx.fill();
      ctx.restore(); ctx.restore();
      // front pauldron
      ctx.fillStyle = '#5a3f34'; ctx.beginPath(); ctx.arc(22, -76, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(22, -76, 15, 0.2, 2.6); ctx.stroke();
      ctx.fillStyle = '#d9a35a'; ctx.beginPath(); ctx.arc(22, -76, 4, 0, TAU); ctx.fill();
      ctx.restore();
      // stun stars
      if (this.state === 'stun') { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; const sxp = x + Math.cos(a) * 26, syp = y - this.h - 8 + Math.sin(a) * 7; Art.glow(ctx, sxp, syp, 12, '#ffe6a3', 0.7); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sxp, syp, 3, 0, TAU); ctx.fill(); } }
      if (hf > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.65, hf); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y - 58, 42, 56, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    }
  }
  function rr2(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  TLE.BossClasses.bellwright = Bellwright;
})();
