/* The Last Echo — bosses, part B: Morrow (Mirror Tarn) and Vareth, the Unsung (Silent Belfry) */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TS = 32, TAU = Math.PI * 2, Art = TLE.Art;

  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function ellip(c, x, y, rx, ry, a) { c.fillStyle = `rgba(0,0,0,${a === undefined ? 0.34 : a})`; ell(c, x, y, rx, ry); c.fill(); }

  // ============================================================
  // MORROW — the Drowned Muse (tarn_boss), HP 420
  // ============================================================
  class Morrow extends TLE.BossBase {
    constructor(game) {
      super(game, 'morrow', { name: 'Morrow', title: 'The Drowned Muse', hp: 420, w: 54, h: 90, touch: 1, introT: 1.1, phase2At: 0.5 });
      this.y = this.floorY - 30; this.hoverBase = this.floorY - 40; this.alpha = 0; this.side = this.x > (this.ax + this.right) / 2 ? 1 : -1;
      this.fired = 0; this.combo = 0; this.lastAtk = ''; this.swept = 0; this.blinkN = 0; this.ghostColor = '#8fe6ff'; this.bob = 0; this.armRaise = 0;
    }
    onState(s) {
      if (s === 'drops' || s === 'orbs' || s === 'tide') { this.fired = 0; }
      if (s === 'blink') { this.blinkN = 0; }
    }
    onPhase2(game) {
      // ring of droplets + flip side
      this.side *= -1;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; game.spawnProjectile({ kind: 'orb', x: this.x, y: this.y - 44, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 7, life: 2.6, dmg: 1, color: '#c79bff', hitSet: new Set() }); }
      TLE.Audio.sfx('splash', { vol: 0.8 });
    }
    pickAttack() {
      const p2 = this.phase === 2, r = Math.random(); let a;
      const pool = p2 ? ['drops', 'tide', 'orbs', 'tide', 'drops', 'orbs'] : ['drops', 'tide', 'orbs', 'drops'];
      a = pool[(r * pool.length) | 0];
      if (a === this.lastAtk) a = pool[((r * pool.length) | 0) + 1] || pool[0];
      this.lastAtk = a;
      if (a === 'drops') this.setState('dropsWind'); else if (a === 'tide') this.setState('tideWind'); else this.setState('orbsWind');
    }
    update(dt, game) {
      if (this.dead) { this.updateDead(dt, game); return; }
      this.tickCommon(dt, game);
      const p = game.player, sp = this.stateT, p2 = this.phase === 2;
      const dx = p.x - this.x, dy = (p.y - 20) - (this.y - 44);
      let targetAlpha = 1, targetRaise = 0, targetY = this.hoverBase + Math.sin(this.t * 1.9) * 9, moveRate = 2.2, tx = this.x + Math.sin(this.t * 0.8) * 60;
      this.touchDmg = this.alpha > 0.6 ? this.baseTouch : 0;
      switch (this.state) {
        case 'intro': if (sp > this.introT) { this.start(game); } break;
        case 'shift':
          game.cam.addShake(2.5, 0.1); targetY = this.hoverBase - 26; targetRaise = 1;
          if (sp > 1.35) { this.setState('idle'); this.stateT = -0.2; }
          break;
        case 'idle': {
          const want = U.clamp(p.x + this.side * 200, this.ax + 70, this.right - 70);
          tx = want; moveRate = 2.6;
          if (sp > (p2 ? 0.42 : 0.72)) {
            if (this.combo > 0) { this.combo--; this.pickAttack(); }
            else if (Math.random() < 0.3 && Math.abs(this.x - (this.ax + this.right) / 2) < 260) { this.setState('blink'); }
            else this.pickAttack();
          }
          break;
        }
        case 'blink': {
          tx = this.x; moveRate = 0.5;
          if (sp < 0.3) targetAlpha = 0.15 + 0.5 * (sp / 0.3);
          else if (this.blinkN === 0) {
            this.blinkN = 1; this.side *= -1; this.x = U.clamp(p.x + this.side * 230, this.ax + 70, this.right - 70); this.y = this.hoverBase - 20;
            TLE.Audio.sfx('teleport', { vol: 0.6 }); game.particles.ring(this.x, this.y - 44, 60, '#8fe6ff', { life: 0.4, lw: 3, alpha: 0.8 });
            game.particles.burst(this.x, this.y - 44, 14, { color: ['#8fe6ff', '#ffffff', '#5aa8ff'], spMin: 40, spMax: 200, lifeMin: 0.25, lifeMax: 0.6, type: 'dot', sizeMin: 2, sizeMax: 4 });
          } else {
            targetAlpha = Math.min(1, (sp - 0.3) / 0.3);
            if (sp > 0.64) { this.alpha = 1; this.setState('idle'); this.stateT = 0.1; }
          }
          break;
        }
        case 'dropsWind': {
          targetRaise = 1; targetY = this.hoverBase - 14;
          if (sp > (p2 ? 0.36 : 0.46)) {
            const n = p2 ? 7 : 5, offs = [];
            for (let i = 0; i < n; i++) offs.push((i - (n - 1) / 2) * 46 + U.rand(-12, 12));
            for (const o of offs) {
              const x = U.clamp(p.x + o, this.ax + 20, this.right - 20);
              game.spawnProjectile({ kind: 'drop', x, y: this.ay + 6, vx: 0, vy: 0, grav: 620, r: 9, life: 3.6, dmg: 1, color: '#8fe6ff', delay: 0.5 + Math.abs(o) * 0.0022, w: 22, h: 46, hitSet: new Set() });
            }
            this.setState('drops2'); TLE.Audio.sfx('warn', { vol: 0.5 }); game.cam.addShake(2, 0.1);
          }
          break;
        }
        case 'drops2':
          targetY = this.hoverBase - 6; targetRaise = 0.6;
          if (sp > 0.95) { this.finishAttack(game); }
          break;
        case 'tideWind':
          targetRaise = 1; targetY = this.hoverBase - 20;
          if (sp > (p2 ? 0.5 : 0.64)) {
            const dir = this.side > 0 ? -1 : 1; // wall comes from behind boss toward player side
            const startX = dir > 0 ? this.ax + 44 : this.right - 44;
            game.spawnProjectile({ kind: 'waveTall', x: startX, y: this.floorY, vx: dir * (p2 ? 400 : 340), dir, w: 64, h: 168, life: 3.2, dmg: 1, color: '#8fe6ff', alpha: 0.2, hitSet: new Set() });
            TLE.Audio.sfx('splash', { vol: 0.85 }); game.cam.addShake(5, 0.3);
            this.setState('tide'); this.fired = 0;
          }
          break;
        case 'tide':
          targetY = this.hoverBase - 10;
          if (p2 && this.fired === 0 && sp > 0.42) {
            this.fired = 1; const dir = this.side > 0 ? 1 : -1, startX = dir > 0 ? this.ax + 44 : this.right - 44;
            game.spawnProjectile({ kind: 'waveTall', x: startX, y: this.floorY, vx: dir * 400, dir, w: 64, h: 168, life: 3.2, dmg: 1, color: '#b58cff', alpha: 0.2, hitSet: new Set() });
            TLE.Audio.sfx('splash', { vol: 0.85 }); game.cam.addShake(5, 0.3);
          }
          if (sp > 0.55) { this.finishAttack(game); }
          break;
        case 'orbsWind':
          targetRaise = 1; targetY = this.hoverBase - 12;
          if (sp > (p2 ? 0.36 : 0.46)) { this.setState('orbs'); }
          break;
        case 'orbs': {
          const times = p2 ? [0.05, 0.34, 0.63] : [0.05, 0.38];
          if ((this.fired || 0) < times.length && sp > times[this.fired || 0]) {
            this.fired = (this.fired || 0) + 1; targetRaise = 1;
            const bx = this.x, by = this.y - 46, a0 = Math.atan2((p.y - 18) - by, p.x - bx), last = this.fired === times.length;
            if (!last) {
              const n = p2 ? 5 : 4;
              for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.24; game.spawnProjectile({ kind: 'orb', x: bx + Math.cos(a) * 22, y: by + Math.sin(a) * 22, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 8, life: 3.2, dmg: 1, color: p2 ? '#c79bff' : '#8fe6ff', hitSet: new Set() }); }
              TLE.Audio.sfx('shoot', { vol: 0.7, f: 360 });
            } else {
              const n = p2 ? 4 : 3;
              for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.4; game.spawnProjectile({ kind: 'orb', x: bx + Math.cos(a) * 22, y: by + Math.sin(a) * 22, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 7, life: 3.0, dmg: 1, color: '#b58cff', homing: 55, hitSet: new Set() }); }
              TLE.Audio.sfx('shoot', { vol: 0.7, f: 300 });
            }
            game.particles.burst(bx, by, 7, { color: ['#8fe6ff', '#ffffff'], spMin: 50, spMax: 180, lifeMin: 0.2, lifeMax: 0.45, type: 'dot', sizeMin: 2, sizeMax: 4 });
          }
          if (sp > times[times.length - 1] + 0.35) { this.finishAttack(game); }
          break;
        }
        case 'recover':
          targetY = this.hoverBase + 8; targetRaise = 0;
          if (sp > 0.45) { this.setState('idle'); }
          break;
      }
      this.alpha = U.damp(this.alpha, targetAlpha, 9, dt);
      this.armRaise = U.damp(this.armRaise, targetRaise, 10, dt);
      this.x = U.damp(this.x, tx, moveRate, dt);
      this.y = U.damp(this.y, targetY, 4.2, dt);
      this.bob = Math.sin(this.t * 2.1) * 3;
      // water ambience
      if (Math.random() < dt * 9) game.particles.add({ x: this.x + U.rand(-34, 34), y: this.y + 14, vx: U.rand(-10, 10), vy: U.rand(-40, -14), life: U.rand(0.5, 1), size: U.rand(1.5, 3.2), color: '#9fe8ff', type: 'dot', add: true, alpha: 0.8 });
    }
    finishAttack(game) {
      const p2 = this.phase === 2;
      if (p2 && this.combo === 0 && Math.random() < 0.5) { this.combo = 1; this.setState('idle'); this.stateT = 0.1; }
      else { this.lastAtk = ''; this.setState('recover'); }
    }
    draw(ctx, game) {
      const t = this.t, x = this.x, y = this.y + this.bob, p2 = this.phase === 2, a = this.alpha, hf = this.hitFlash > 0 ? this.hitFlash / 0.16 : 0;
      const fx = game.cam ? 0 : 0;
      ellip(ctx, x, this.floorY + 2, 40, 8, 0.3 * a);
      ctx.save(); ctx.globalAlpha = a;
      Art.glow(ctx, x, y - 46, 100, p2 ? '#b58cff' : '#8fe6ff', 0.34 + 0.08 * Math.sin(t * 2.4) + (this.armRaise > 0.4 ? 0.15 : 0));
      ctx.translate(x, y);
      // reflection pool beneath (light circle at floor)
      const py = this.floorY - y + 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = U.hexA(p2 ? '#c79bff' : '#8fe6ff', 0.5); ctx.lineWidth = 2; ell(ctx, 0, py, 46 + Math.sin(t * 2) * 4, 9, 0); ctx.stroke(); ell(ctx, 0, py, 28 + Math.sin(t * 2.6 + 1) * 3, 5, 0); ctx.stroke(); ctx.restore();
      // flowing gown
      const sway = Math.sin(t * 1.8) * 6, lift = 10 + this.armRaise * 6;
      const g = ctx.createLinearGradient(0, -58, 0, 22);
      if (p2) { g.addColorStop(0, '#55389e'); g.addColorStop(0.5, '#2d3a92'); g.addColorStop(1, 'rgba(70,110,220,0.05)'); }
      else { g.addColorStop(0, '#3f78c9'); g.addColorStop(0.5, '#2350a0'); g.addColorStop(1, 'rgba(40,90,200,0.05)'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-11, -58); ctx.bezierCurveTo(-30, -36, -42, -10, -42 + sway, 14); ctx.quadraticCurveTo(-26 + sway, 8, -16 + sway * 0.6, 16 + Math.sin(t * 2.2) * 3); ctx.quadraticCurveTo(-4 + sway * 0.4, 8, 8 + sway * 0.6, 16 + Math.sin(t * 2.2 + 1) * 3); ctx.quadraticCurveTo(22 + sway, 8, 40 + sway, 14); ctx.bezierCurveTo(42, -10, 30, -36, 11, -58); ctx.closePath(); ctx.fill();
      // gown trim waves
      ctx.strokeStyle = U.hexA(p2 ? '#e0c8ff' : '#c8f2ff', 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30 + sway * 0.8, -4); ctx.quadraticCurveTo(-16 + sway * 0.6, 4, 0, -2); ctx.quadraticCurveTo(16 + sway * 0.6, 4, 30 + sway * 0.8, -4); ctx.stroke();
      // side streamers / arms
      const ru = this.armRaise;
      ctx.strokeStyle = p2 ? '#6a4bb8' : '#4f86d6'; ctx.lineCap = 'round';
      ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-12, -46); ctx.quadraticCurveTo(-30, -44 - ru * 14, -36, -24 - ru * 36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -46); ctx.quadraticCurveTo(30, -44 - ru * 14, 36, -24 - ru * 36); ctx.stroke();
      // hands + orbs
      for (const s of [-1, 1]) {
        const hx = s * 36, hy = -24 - ru * 36;
        ctx.fillStyle = '#d5e8f8'; ell(ctx, hx, hy, 5.5, 4.2, 0); ctx.fill();
        Art.glow(ctx, hx, hy - 8, 20 + ru * 14, p2 ? '#c79bff' : '#8fe6ff', 0.6 + ru * 0.3);
        ctx.fillStyle = '#eafaff'; ell(ctx, hx, hy - 9, 4 + ru * 2, 4 + ru * 2, 0); ctx.fill();
      }
      // shoulders + bodice
      ctx.fillStyle = p2 ? '#2c1f5e' : '#1f3978'; ctx.beginPath(); ctx.moveTo(-24, -54); ctx.quadraticCurveTo(-28, -66, -14, -68); ctx.lineTo(14, -68); ctx.quadraticCurveTo(28, -66, 24, -54); ctx.quadraticCurveTo(0, -44, -24, -54); ctx.fill();
      ctx.strokeStyle = U.hexA(p2 ? '#e0c8ff' : '#c8f2ff', 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-18, -58); ctx.quadraticCurveTo(0, -50, 18, -58); ctx.stroke();
      Art.glow(ctx, 0, -58, 12, p2 ? '#c79bff' : '#8fe6ff', 0.7); ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(5, -58); ctx.lineTo(0, -52); ctx.lineTo(-5, -58); ctx.closePath(); ctx.fill();
      // head
      ctx.fillStyle = '#d9e9f8'; ell(ctx, 0, -82, 11.5, 13, 0); ctx.fill();
      ctx.fillStyle = '#eef7ff'; ell(ctx, -2, -86, 5, 5, 0); ctx.fill();
      // hair (long, flowing to one side)
      ctx.fillStyle = p2 ? '#3a2a78' : '#1c2f68';
      ctx.beginPath(); ctx.moveTo(-12, -86); ctx.quadraticCurveTo(-20, -70, -30 + Math.sin(t * 1.7) * 5, -34 + Math.sin(t * 2.3) * 4); ctx.quadraticCurveTo(-16, -52, -10, -70); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(11, -88); ctx.quadraticCurveTo(20, -74, 24 + Math.sin(t * 1.5 + 1) * 4, -50); ctx.quadraticCurveTo(14, -62, 10, -76); ctx.closePath(); ctx.fill();
      // crescent headdress
      const cg = ctx.createLinearGradient(-20, -100, 20, -84); cg.addColorStop(0, '#8fe6ff'); cg.addColorStop(0.5, '#ffffff'); cg.addColorStop(1, p2 ? '#c79bff' : '#5ab8ff');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(-24, -90); ctx.quadraticCurveTo(-16, -112, 0, -108); ctx.quadraticCurveTo(16, -112, 24, -90); ctx.quadraticCurveTo(8, -98, 0, -94); ctx.quadraticCurveTo(-8, -98, -24, -90); ctx.fill();
      Art.glow(ctx, 0, -98, 16, '#cfefff', 0.7); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -100, 3.2, 0, TAU); ctx.fill();
      // eyes
      Art.glow(ctx, -4.5, -82, 8, p2 ? '#d0a4ff' : '#8fe6ff', 0.8); Art.glow(ctx, 4.5, -82, 8, p2 ? '#d0a4ff' : '#8fe6ff', 0.8);
      ctx.fillStyle = p2 ? '#f0dcff' : '#e8fbff'; ell(ctx, -4.5, -82, 2.2, 2.9, 0); ctx.fill(); ell(ctx, 4.5, -82, 2.2, 2.9, 0); ctx.fill();
      if (p2) { ctx.strokeStyle = 'rgba(190,150,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-16, -52); ctx.lineTo(-9, -44); ctx.lineTo(-14, -36); ctx.moveTo(17, -64); ctx.lineTo(10, -55); ctx.lineTo(16, -46); ctx.stroke(); }
      // orbiting droplets
      for (let i = 0; i < 4; i++) { const oa = t * 1.4 + i * 1.57, ox = Math.cos(oa) * (40 + (p2 ? 8 : 0)), oy = -46 + Math.sin(oa) * 14 - 8; Art.glow(ctx, ox, oy, 10, p2 ? '#c79bff' : '#8fe6ff', 0.7); ctx.fillStyle = '#dff7ff'; ctx.beginPath(); ctx.arc(ox, oy, 2.8, 0, TAU); ctx.fill(); }
      if (hf > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * Math.min(0.7, hf); ctx.fillStyle = '#ffffff'; ell(ctx, 0, -50, 34, 50, 0); ctx.fill(); }
      ctx.restore();
    }
  }
  TLE.BossClasses.morrow = Morrow;

  // ============================================================
  // VARETH, THE UNSUNG — final boss (belfry_2), HP 600, two phases
  // ============================================================
  class Vareth extends TLE.BossBase {
    constructor(game) {
      super(game, 'vareth', { name: 'The Black Knight', title: 'The Fallen Friend of Arden', hp: 600, w: 50, h: 100, touch: 1, introT: 1.5, phase2At: 0.5 });
      this.y = this.ay + 30; this.hoverHigh = this.floorY - 86; this.hoverLow = this.floorY - 28; this.low = false; this.dir = -1;
      this.fired = 0; this.lastAtk = ''; this.sweepsLeft = 0; this.ghostColor = '#ffd36e'; this.spawnedWisps = false; this.bob = 0; this.lance = 0; this.ringFx = 0;
    }
    onState(s) {
      if (s === 'bells' || s === 'spikes' || s === 'ring') { this.fired = 0; }
      if (s === 'sweepWind') { this.facePlayer(this.game); }
      if (s === 'sweep') { this.sweepsLeft = this.phase === 2 ? 2 : 1; TLE.Audio.sfx('dash', { vol: 0.8 }); this.game.cam.addShake(6, 0.25); }
      if (s === 'clones') { this.fired = 0; }
    }
    onPhase2(game) {
      // rising resonance rings
      for (let i = 0; i < 2; i++) game.spawnProjectile({ kind: 'ring', x: this.x, y: this.y - 46, r: 16, vr: 300, life: 0.62, dmg: 1, color: '#c79bff', alpha: 1, hitSet: new Set() });
      TLE.Audio.sfx('bell', { vol: 0.9, f: 147 });
    }
    pickAttack() {
      const p2 = this.phase === 2, p = this.game.player;
      let pool = ['bells', 'spikes', 'sweep'];
      if (p2) pool = ['bells', 'spikes', 'sweep', 'ring', 'clones', 'bells', 'sweep'];
      let a = pool[(Math.random() * pool.length) | 0];
      if (a === this.lastAtk) a = pool[(pool.indexOf(a) + 1 + ((Math.random() * (pool.length - 1)) | 0)) % pool.length];
      this.lastAtk = a;
      if (a === 'bells') this.setState('bellsWind');
      else if (a === 'spikes') this.setState('spikesWind');
      else if (a === 'sweep') this.setState('sweepWind');
      else if (a === 'ring') this.setState('ringWind');
      else if (a === 'clones') this.setState('clonesWind');
    }
    update(dt, game) {
      if (this.dead) { this.updateDead(dt, game); return; }
      this.tickCommon(dt, game);
      const p = game.player, sp = this.stateT, p2 = this.phase === 2;
      const cxArena = (this.ax + this.right) / 2;
      let targetY = (this.low ? this.hoverLow : this.hoverHigh) + Math.sin(this.t * 1.8) * 8, tx = this.x, moveRate = 2.4, face = false;
      this.touchDmg = this.baseTouch; this.lance = Math.max(0, this.lance - dt * 4); this.ringFx = Math.max(0, this.ringFx - dt * 2);
      switch (this.state) {
        case 'intro':
          targetY = this.hoverHigh - 40;
          if (sp > this.introT) { this.start(game); }
          break;
        case 'shift': {
          game.cam.addShake(2.5, 0.1); tx = cxArena; targetY = this.hoverHigh - 44; moveRate = 3; this.ringFx = Math.max(this.ringFx, 0.6);
          if (sp > 1.55) {
            if (!this.spawnedWisps) { this.spawnedWisps = true; for (const ox of [-260, 260]) { const e = TLE.createEnemy('wisp', U.clamp(cxArena + ox, this.ax + 60, this.right - 60), this.floorY - 120); e.active = true; e.hp = 20; e.maxHp = 20; game.enemies.push(e); } }
            this.setState('idle'); this.stateT = -0.2;
          }
          break;
        }
        case 'idle': {
          face = true;
          const side = this.x > p.x ? 1 : -1; tx = U.clamp(p.x + side * 210, this.ax + 80, this.right - 80);
          if (sp > (p2 ? 0.36 : 0.66)) this.pickAttack();
          break;
        }
        case 'bellsWind': face = true; this.lance = 0.3;
          if (sp > (p2 ? 0.36 : 0.46)) this.setState('bells');
          break;
        case 'bells': {
          const times = p2 ? [0.05, 0.32, 0.62] : [0.05, 0.36];
          if ((this.fired || 0) < times.length && sp > times[this.fired || 0]) {
            this.fired = (this.fired || 0) + 1; this.facePlayer(game);
            const bx = this.x + this.dir * 16, by = this.y - 58, a0 = Math.atan2((p.y - 20) - by, p.x - bx), n = p2 ? 5 : 4, homing = (p2 && this.fired === times.length) ? 42 : 0;
            for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.25; game.spawnProjectile({ kind: 'shard', x: bx, y: by, vx: Math.cos(a) * (p2 ? 250 : 225), vy: Math.sin(a) * (p2 ? 250 : 225), r: 9, life: 3.2, dmg: 1, color: homing ? '#c79bff' : '#ffd36e', homing, hitSet: new Set(), vr: 6, rot: Math.random() * 6 }); }
            TLE.Audio.sfx('bell', { vol: 0.65, f: 294 + this.fired * 20 }); game.cam.addShake(3, 0.15);
            game.particles.ring(bx, by, 36, '#ffd36e', { life: 0.35, lw: 3 });
          }
          if (sp > times[times.length - 1] + 0.3) { this.endAttack(game); }
          break;
        }
        case 'spikesWind': targetY = this.hoverHigh - 16; this.ringFx = 0.5;
          if (sp > 0.38) { this.setState('spikes'); }
          break;
        case 'spikes': {
          const waves = p2 ? [0.04, 0.5, 0.96] : [0.04, 0.5];
          if ((this.fired || 0) < waves.length && sp > waves[this.fired || 0]) {
            this.fired = (this.fired || 0) + 1;
            const n = p2 ? 6 : 5; this.spawnSpikeRow(game, p, n, 0.62);
          }
          if (sp > waves[waves.length - 1] + 0.7) { this.endAttack(game); }
          break;
        }
        case 'sweepWind': face = true; this.lance = 1; targetY = this.floorY - 56 + 20; moveRate = 4;
          if (sp > (p2 ? 0.42 : 0.52)) { this.facePlayer(game); this.setState('sweep'); }
          break;
        case 'sweep': {
          targetY = this.floorY - 10; moveRate = 20;
          const spd = p2 ? 700 : 620; this.x += this.dir * spd * dt; targetY = this.y;
          game.particles.add({ x: this.x - this.dir * 20 + U.rand(-14, 14), y: this.y - U.rand(20, 90), vx: -this.dir * U.rand(40, 160), vy: U.rand(-20, 20), life: U.rand(0.2, 0.4), size: U.rand(2.5, 5), color: U.choice(['#ffd36e', '#c79bff', '#ffffff']), type: 'dot', add: true, alpha: 0.8 });
          this.touchDmg = 2;
          if (this.x <= this.ax + this.w / 2 + 14 || this.x >= this.right - this.w / 2 - 14) {
            this.x = U.clamp(this.x, this.ax + this.w / 2 + 14, this.right - this.w / 2 - 14);
            if (this.sweepsLeft > 0) { this.sweepsLeft--; this.dir *= -1; this.lance = 0.5; TLE.Audio.sfx('dash', { vol: 0.7 }); game.cam.addShake(5, 0.2); game.particles.burst(this.x, this.y - 46, 14, { color: ['#ffd36e', '#c79bff', '#ffffff'], spMin: 60, spMax: 300, ang: this.dir > 0 ? 0 : Math.PI, spread: 1.4, lifeMin: 0.2, lifeMax: 0.5, type: 'spark', sizeMin: 2, sizeMax: 4 }); }
            else { this.setState('recover'); }
          }
          break;
        }
        case 'ringWind': tx = cxArena; targetY = this.hoverHigh - 36; moveRate = 3.2; this.ringFx = 0.8;
          if (sp > 0.46) { this.setState('ring'); }
          break;
        case 'ring': {
          targetY = this.hoverHigh - 30; tx = this.x;
          const times = [0.04, 0.5];
          if ((this.fired || 0) < times.length && sp > times[this.fired || 0]) {
            this.fired = (this.fired || 0) + 1;
            game.spawnProjectile({ kind: 'ring', x: this.x, y: this.y - 46, r: 18, vr: 330, life: 0.66, dmg: 1, color: p2 ? '#ffd36e' : '#c79bff', alpha: 1, hitSet: new Set() });
            TLE.Audio.sfx('bell', { vol: 0.75, f: 196 + this.fired * 24 }); game.cam.addShake(6, 0.2);
            game.particles.ring(this.x, this.y - 46, 200, '#ffd36e', { life: 0.4, lw: 3, alpha: 0.5 });
          }
          if (sp > 1.22) { this.endAttack(game); }
          break;
        }
        case 'clonesWind': tx = cxArena + (this.x < cxArena ? 120 : -120); targetY = this.hoverHigh - 10; moveRate = 3.2; this.lance = 0.6;
          if (sp > 0.46) { this.setState('clones'); }
          break;
        case 'clones': {
          targetY = this.hoverHigh - 10; tx = this.x;
          const low = this.dir > 0 ? 1 : -1;
          // low clones from both sides (staggered) + one high clone
          if (this.fired === 0 && sp > 0.04) { this.fired = 1; game.spawnProjectile({ kind: 'clone', x: this.ax + 30, y: this.floorY - 22, vx: 540, life: 2.4, dmg: 1, color: '#c79bff', hitSet: new Set() }); }
          if (this.fired === 1 && sp > 0.34) { this.fired = 2; game.spawnProjectile({ kind: 'clone', x: this.right - 30, y: this.floorY - 22, vx: -540, life: 2.4, dmg: 1, color: '#c79bff', hitSet: new Set() }); TLE.Audio.sfx('teleport', { vol: 0.6 }); }
          if (this.fired === 2 && sp > 0.64) { this.fired = 3; game.spawnProjectile({ kind: 'clone', x: low > 0 ? this.ax + 30 : this.right - 30, y: this.floorY - 124, vx: low * 500, life: 2.4, dmg: 1, color: '#ffd36e', hitSet: new Set() }); TLE.Audio.sfx('teleport', { vol: 0.6 }); }
          if (sp > 1.25) { this.endAttack(game); }
          break;
        }
        case 'recover':
          targetY = this.hoverLow; moveRate = 3.4;
          if (sp > (p2 ? 0.72 : 0.95)) { this.low = false; this.setState('idle'); }
          break;
      }
      if (face) this.dir = p.x >= this.x ? 1 : -1;
      if (this.state !== 'sweep') this.x = U.damp(this.x, U.clamp(tx, this.ax + this.w / 2 + 14, this.right - this.w / 2 - 14), moveRate, dt);
      this.y = U.damp(this.y, targetY, this.state === 'sweep' ? 40 : 3.6, dt);
      this.bob = Math.sin(this.t * 2.4) * 2;
    }
    endAttack(game) { this.low = true; this.setState('recover'); }
    spawnSpikeRow(game, p, n, delay) {
      const p2 = this.phase === 2;
      for (let i = 0; i < n; i++) {
        const x = U.clamp(p.x + (i - (n - 1) / 2) * 54 + U.rand(-8, 8), this.ax + 24, this.right - 24);
        game.spawnProjectile({ kind: 'spike', x, y: this.floorY, delay: delay + i * 0.04, dur: 0.5, w: 44, h: 64, dmg: 1, color: p2 ? '#c79bff' : '#ffd36e', hitSet: new Set() });
      }
      TLE.Audio.sfx('warn', { vol: 0.5 }); game.cam.addShake(2, 0.1);
    }
    draw(ctx, game) {
      const t = this.t, x = this.x, y = this.y + this.bob, p2 = this.phase === 2, hf = this.hitFlash > 0 ? this.hitFlash / 0.16 : 0, d = this.dir;
      ellip(ctx, x, this.floorY + 2, 38, 7, 0.3 * Math.min(1, Math.max(0, (this.y - (this.floorY - 200)) / 120)));
      // halo
      Art.glow(ctx, x, y - 54, 130, p2 ? '#b58cff' : '#ffd36e', 0.3 + 0.08 * Math.sin(t * 2.2) + this.ringFx * 0.25);
      ctx.save(); ctx.translate(x, y);
      // orbiting bell-shards
      for (let i = 0; i < 5; i++) { const a = t * (p2 ? 1.5 : 0.9) + i * 1.257, ox = Math.cos(a) * 54, oy = -56 + Math.sin(a) * 20; Art.glow(ctx, ox, oy, 13, p2 ? '#c79bff' : '#ffe6a3', 0.7); ctx.fillStyle = p2 ? '#e6d4ff' : '#ffeab0'; ctx.beginPath(); ctx.moveTo(ox - 4, oy + 5); ctx.quadraticCurveTo(ox - 4, oy - 3, ox, oy - 5); ctx.quadraticCurveTo(ox + 4, oy - 3, ox + 4, oy + 5); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(ox, oy + 7, 1.8, 0, TAU); ctx.fill(); }
      // tattered royal cloak (flowing below)
      const sway = Math.sin(t * 2) * 6, low = this.y > this.hoverHigh - 30;
      const cg = ctx.createLinearGradient(0, -70, 0, 34);
      if (p2) { cg.addColorStop(0, '#571226'); cg.addColorStop(0.5, '#320a18'); cg.addColorStop(1, 'rgba(70,10,24,0.05)'); }
      else { cg.addColorStop(0, '#40101f'); cg.addColorStop(0.5, '#220814'); cg.addColorStop(1, 'rgba(52,12,28,0.05)'); }
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(-16, -70); ctx.bezierCurveTo(-40, -44, -46 + sway * 0.3, -6, -52 + sway, 26); ctx.quadraticCurveTo(-38 + sway, 14, -28 + sway * 0.8, 30 + Math.sin(t * 2.3) * 3); ctx.quadraticCurveTo(-16 + sway * 0.6, 16, -6 + sway * 0.5, 34 + Math.sin(t * 2.3 + 1) * 3); ctx.quadraticCurveTo(4 + sway * 0.5, 16, 14 + sway * 0.6, 32 + Math.sin(t * 2.3 + 2) * 3); ctx.quadraticCurveTo(26 + sway * 0.8, 14, 36 + sway, 28); ctx.quadraticCurveTo(44 + sway * 0.6, 8, 46, -8); ctx.bezierCurveTo(44, -44, 38, -58, 16, -70); ctx.closePath(); ctx.fill();
      // cloak trim
      ctx.strokeStyle = U.hexA(p2 ? '#ffd36e' : '#c9a24a', 0.75); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-40 + sway * 0.6, 2); ctx.quadraticCurveTo(-18 + sway * 0.4, 14, 0, 4); ctx.quadraticCurveTo(18 + sway * 0.4, 14, 40 + sway * 0.6, 2); ctx.stroke();
      // torso armor
      const bg = ctx.createLinearGradient(0, -76, 0, -20); bg.addColorStop(0, p2 ? '#4a3478' : '#3c3a74'); bg.addColorStop(1, '#16122e');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-20, -72); ctx.quadraticCurveTo(-24, -48, -16, -24); ctx.lineTo(16, -24); ctx.quadraticCurveTo(24, -48, 20, -72); ctx.closePath(); ctx.fill();
      // gold filigree + collar
      ctx.strokeStyle = '#d9b25a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-18, -66); ctx.quadraticCurveTo(0, -56, 18, -66); ctx.moveTo(0, -60); ctx.lineTo(0, -30); ctx.moveTo(-12, -42); ctx.quadraticCurveTo(0, -36, 12, -42); ctx.stroke();
      // high collar
      ctx.fillStyle = p2 ? '#55398c' : '#32306a'; ctx.beginPath(); ctx.moveTo(-18, -70); ctx.quadraticCurveTo(-34, -84, -26, -98); ctx.quadraticCurveTo(-14, -84, -8, -74); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(18, -70); ctx.quadraticCurveTo(34, -84, 26, -98); ctx.quadraticCurveTo(14, -84, 8, -74); ctx.closePath(); ctx.fill();
      // arms holding the bell
      const raise = this.lance > 0.3 ? 1 : 0;
      ctx.strokeStyle = p2 ? '#3a2a70' : '#262460'; ctx.lineCap = 'round'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(-18, -62); ctx.quadraticCurveTo(-34, -52 - raise * 8, -24 - d * 0.5, -38 + raise * 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, -62); ctx.quadraticCurveTo(34, -52 - raise * 8, 24 + d * 0.5, -38 + raise * 6); ctx.stroke();
      // the Great Bell (half-rung) cradled at chest
      const bxx = 0, byy = -40 + raise * 4 + Math.sin(t * 2) * 1.5;
      ctx.save(); ctx.translate(bxx, byy); ctx.rotate(Math.sin(t * 1.6) * 0.07 + this.lance * 0.2 * d);
      const bellG = ctx.createLinearGradient(-22, 0, 22, 0); bellG.addColorStop(0, p2 ? '#6a4a9a' : '#6e5424'); bellG.addColorStop(0.35, p2 ? '#e6d0ff' : '#ffe9a8'); bellG.addColorStop(0.62, p2 ? '#b48cff' : '#d9a84a'); bellG.addColorStop(1, p2 ? '#3a2466' : '#5a4218');
      ctx.fillStyle = bellG; ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-10, 4, -22, 16); ctx.lineTo(-26, 21); ctx.lineTo(26, 21); ctx.lineTo(22, 16); ctx.quadraticCurveTo(10, 4, 8, -18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 24, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,224,.5)'; ell(ctx, -10, -2, 2.4, 9, 0.1); ctx.fill();
      // crack + inner light
      ctx.strokeStyle = '#160c1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(-3, 2); ctx.lineTo(4, 8); ctx.lineTo(-2, 17); ctx.stroke();
      Art.glow(ctx, 0, 4, p2 ? 34 : 18, p2 ? '#f0d8ff' : '#ffe6a3', (p2 ? 0.8 : 0.45) + 0.2 * Math.sin(t * 5));
      ctx.restore();
      // hands
      ctx.fillStyle = '#d8cfd8'; ell(ctx, -24 - d * 0.5, -38 + raise * 6, 5, 4.2, 0); ctx.fill(); ell(ctx, 24 + d * 0.5, -38 + raise * 6, 5, 4.2, 0); ctx.fill();
      // head: gaunt, pale
      ctx.fillStyle = '#e6dce2'; ell(ctx, 0, -86, 12, 15, 0); ctx.fill();
      ctx.fillStyle = '#cfc3d2'; ctx.beginPath(); ctx.moveTo(-11, -88); ctx.quadraticCurveTo(-5, -98, 0, -100); ctx.quadraticCurveTo(5, -98, 11, -88); ctx.quadraticCurveTo(0, -94, -11, -88); ctx.fill();
      // hair: long silver mane
      ctx.fillStyle = p2 ? '#d8ccec' : '#cdd4e6';
      ctx.beginPath(); ctx.moveTo(-12, -96); ctx.quadraticCurveTo(-26, -78, -30 + Math.sin(t * 1.6) * 5, -36 + Math.sin(t * 2.1) * 4); ctx.quadraticCurveTo(-20, -56, -13, -74); ctx.quadraticCurveTo(-16, -86, -8, -98); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -96); ctx.quadraticCurveTo(26, -78, 30 + Math.sin(t * 1.6 + 1) * 5, -36 + Math.sin(t * 2.1 + 1) * 4); ctx.quadraticCurveTo(20, -56, 13, -74); ctx.quadraticCurveTo(16, -86, 8, -98); ctx.fill();
      // crown of bell-spires
      ctx.fillStyle = '#d9b25a';
      for (let i = -2; i <= 2; i++) { const a = i * 0.42 - Math.PI / 2, len = (i === 0 ? 30 : i % 2 === 0 ? 24 : 20); ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.2) * 12, -96 + Math.sin(a - 0.2) * 8 + 2); ctx.lineTo(Math.cos(a) * len, -96 + Math.sin(a) * len - 4); ctx.lineTo(Math.cos(a + 0.2) * 12, -96 + Math.sin(a + 0.2) * 8 + 2); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(Math.cos(a) * (len - 2), -96 + Math.sin(a) * (len - 2) + 3, 2.8, 0, TAU); ctx.fill(); }
      // crown band
      ctx.strokeStyle = '#f0cf7a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -97); ctx.quadraticCurveTo(0, -102, 12, -97); ctx.stroke();
      // eyes
      const eyeCol = p2 ? '#d6a4ff' : '#ffd978', ex = 2.5 * d;
      Art.glow(ctx, ex - 4.5, -86, 9, eyeCol, 0.85); Art.glow(ctx, ex + 4.5, -86, 9, eyeCol, 0.85);
      ctx.fillStyle = p2 ? '#f4e6ff' : '#fff3c4'; ell(ctx, ex - 4.5, -86, 2.4, 3, 0); ctx.fill(); ell(ctx, ex + 4.5, -86, 2.4, 3, 0); ctx.fill();
      // fiery tear streak in phase 2
      if (p2) { Art.glow(ctx, -4, -80, 6, '#b58cff', 0.7); ctx.fillStyle = '#e6d0ff'; ctx.beginPath(); ctx.moveTo(-5, -81); ctx.lineTo(-3, -70 + Math.sin(t * 4) * 2); ctx.lineTo(-6, -81); ctx.fill(); }
      // sweep lance telegraph
      if (this.state === 'sweepWind' || this.lance > 0.35) {
        const la = Math.min(1, this.lance);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = U.hexA(p2 ? '#d6a4ff' : '#ffe6a3', 0.5 * la + 0.15 * Math.sin(t * 20)); ctx.lineWidth = 3 + la * 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(d * 30, -50); ctx.lineTo(d * 420, -50); ctx.stroke();
        ctx.strokeStyle = U.hexA('#ffffff', 0.5 * la); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(d * 30, -50); ctx.lineTo(d * 420, -50); ctx.stroke(); ctx.restore();
      }
      if (hf > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.65, hf); ctx.fillStyle = '#ffffff'; ell(ctx, 0, -56, 36, 54, 0); ctx.fill(); }
      ctx.restore();
      // sweep speed lines
      if (this.state === 'sweep') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const ly = y - 20 - i * 16, lw = 120 + i * 30; const lg = ctx.createLinearGradient(x, 0, x - this.dir * lw, 0); lg.addColorStop(0, U.hexA(p2 ? '#d6a4ff' : '#ffe6a3', 0.55)); lg.addColorStop(1, U.hexA(p2 ? '#d6a4ff' : '#ffe6a3', 0)); ctx.strokeStyle = lg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x - this.dir * lw, ly); ctx.stroke(); } ctx.restore(); }
      // beams during shift
      if (this.state === 'shift') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 1.5, r1 = 70, r2 = 190 + Math.sin(t * 5 + i) * 30; const lg = ctx.createLinearGradient(x + Math.cos(a) * r1, y - 46 + Math.sin(a) * r1, x + Math.cos(a) * r2, y - 46 + Math.sin(a) * r2); lg.addColorStop(0, 'rgba(255,230,160,.45)'); lg.addColorStop(1, 'rgba(200,150,255,0)'); ctx.strokeStyle = lg; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, y - 46 + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * r2, y - 46 + Math.sin(a) * r2); ctx.stroke(); } ctx.restore(); }
    }
  }
  TLE.BossClasses.vareth = Vareth;

  // ============================================================
  // FORGOTTEN GUARDIAN — stone sentinel of the Vault Below (echo_vault), HP 300
  // Patterns: telegraphed leap-slam with crystal spikes, cyan crystal volley,
  // and a lumbering charge. Phase 2: faster volleys and a double slam.
  // ============================================================
  class Guardian extends TLE.BossBase {
    constructor(game) {
      super(game, 'guardian', { name: 'The Corrupted Guardian', title: 'Sentinel of the Vault Below', hp: 300, w: 64, h: 104, touch: 1, introT: 1.2 });
      this.y = this.floorY; this.fired = 0; this.jumpFrom = 0; this.jumpTo = 0; this.jumpT = 0; this.chargeDir = -1; this.ghostColor = '#8fe6ff'; this.lastAtk = '';
      this.slamY = 0;
    }
    onState(s) { if (s === 'volley' || s === 'slam' || s === 'charge') this.fired = 0; }
    pickAttack(p) {
      const dist = Math.abs(p.x - this.x), r = Math.random();
      let pool;
      if (dist < 260) pool = ['slam', 'volley', 'charge', 'slam'];
      else pool = ['volley', 'volley', 'charge', 'slam'];
      let a = pool[(r * pool.length) | 0];
      if (a === this.lastAtk && Math.random() < 0.6) a = pool[(pool.indexOf(a) + 1) % pool.length];
      this.lastAtk = a; return a;
    }
    volley(game, p) {
      const bursts = this.phase === 2 ? 3 : 2, gap = 0.3;
      if (this.fired < bursts && this.stateT > 0.3 + this.fired * gap) {
        this.fired++;
        const bx = this.x + this.dir * 18, by = this.y - 74;
        const a0 = Math.atan2((p.y - 18) - by, p.x - bx);
        const n = this.phase === 2 ? 6 : 5;
        for (let i = 0; i < n; i++) {
          const a = a0 + (i - (n - 1) / 2) * 0.19 + U.rand(-0.03, 0.03), v = this.phase === 2 ? 210 : 185;
          game.spawnProjectile({ kind: 'orb', x: bx + Math.cos(a) * 22, y: by + Math.sin(a) * 22, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 8, life: 3.2, dmg: 1, color: '#8fe6ff', hitSet: new Set() });
        }
        TLE.Audio.sfx('shoot', { vol: 0.7, f: 420 });
        game.particles.burst(bx, by, 8, { color: ['#8fe6ff', '#ffffff'], spMin: 50, spMax: 180, lifeMin: 0.2, lifeMax: 0.4, type: 'dot', sizeMin: 2, sizeMax: 4 });
        game.cam.addShake(2, 0.1);
      }
      return this.stateT > 0.3 + bursts * gap + 0.4;
    }
    landSlam(game, p) {
      game.cam.addShake(11, 0.5); this.slamY = 0;
      TLE.Audio.sfx('slam', { vol: 0.9 });
      game.particles.burst(this.x, this.floorY - 4, 18, { color: ['#cfd8ea', '#8fa0c0', '#8fe6ff'], spMin: 60, spMax: 260, ang: -Math.PI / 2, spread: 2.2, lifeMin: 0.25, lifeMax: 0.6, type: 'dot', sizeMin: 2, sizeMax: 4.5 });
      game.particles.ring(this.x, this.floorY - 8, 90, '#8fe6ff', { life: 0.35, lw: 4 });
      // crystal spikes erupt either side of the landing
      [-1, 1].forEach((sd) => game.spawnProjectile({ kind: 'spike', x: U.clamp(this.x + sd * 74, this.ax + 26, this.right - 26), y: this.floorY, delay: 0.02, dur: 0.6, w: 46, h: 70, dmg: 1, color: '#8fe6ff', hitSet: new Set() }));
      if (this.phase === 2) game.spawnProjectile({ kind: 'spike', x: U.clamp(p.x, this.ax + 26, this.right - 26), y: this.floorY, delay: 0.5, dur: 0.6, w: 46, h: 70, dmg: 1, color: '#bfeaff', hitSet: new Set() });
    }
    update(dt, game) {
      if (this.dead) { this.updateDead(dt, game); return; }
      this.tickCommon(dt, game);
      const p = game.player, sp = this.stateT, p2 = this.phase === 2;
      this.facePlayer(game);
      // walk the arena floor toward the player while idle
      if (this.state === 'idle') {
        const spd = p2 ? 88 : 58;
        if (Math.abs(p.x - this.x) > 120) this.x = this.inArenaX(this.x + this.dir * spd * dt, 6);
        this.y = this.floorY;
        if (sp > (p2 ? 0.7 : 1.05)) {
          const a = this.pickAttack(p);
          if (a === 'slam' && Math.abs(p.x - this.x) < 330) { this.jumpFrom = this.x; this.jumpTo = this.inArenaX(p.x, 30); this.setState('slamWind'); }
          else if (a === 'charge') { this.chargeDir = this.dir; this.setState('chargeWind'); }
          else this.setState('volley');
        }
      } else if (this.state === 'volley') {
        this.y = this.floorY;
        if (this.volley(game, p)) this.setState('idle');
      } else if (this.state === 'slamWind') {
        this.y = this.floorY; // telegraph: crouch, arm raised
        if (sp > (p2 ? 0.5 : 0.62)) { this.setState('slamAir'); this.jumpT = 0; TLE.Audio.sfx('jump', { vol: 0.5 }); }
      } else if (this.state === 'slamAir') {
        this.jumpT = sp / 0.62;
        this.x = U.lerp(this.jumpFrom, this.jumpTo, clamp01(this.jumpT));
        this.y = this.floorY - Math.sin(clamp01(this.jumpT) * Math.PI) * 130;
        if (this.jumpT >= 1) { this.y = this.floorY; this.x = this.jumpTo; this.landSlam(game, p); this.setState('slamRest'); }
      } else if (this.state === 'slamRest') {
        if (sp > 0.55) this.setState('idle');
      } else if (this.state === 'chargeWind') {
        this.y = this.floorY; // telegraph: scrape the ground
        if (sp > 0.5) { this.setState('charge'); TLE.Audio.sfx('roar', { vol: 0.5 }); }
      } else if (this.state === 'charge') {
        this.y = this.floorY;
        this.x = this.inArenaX(this.x + this.chargeDir * (p2 ? 330 : 270) * dt, 6);
        if ((this.chargeDir > 0 && this.x >= this.right - this.w / 2 - 8) || (this.chargeDir < 0 && this.x <= this.ax + this.w / 2 + 8) || sp > 1.1) {
          game.cam.addShake(6, 0.3); this.setState('idle');
        }
        if (Math.random() < 0.5) game.particles.burst(this.x - this.chargeDir * 24, this.floorY - 3, 2, { color: ['#cfd8ea', '#8fa0c0'], spMin: 20, spMax: 80, lifeMin: 0.2, lifeMax: 0.4, type: 'smoke', sizeMin: 2, sizeMax: 4, add: false, alpha: 0.5 });
      } else if (this.state === 'intro') {
        if (sp > this.introT) this.start(game);
      } else if (this.state === 'shift') {
        if (sp > 1.35) { this.setState('idle'); this.stateT = -0.3; }
      }
    }
    draw(ctx, game) {
      const t = this.t, x = this.x, y = this.y, d = this.dir, p2 = this.phase === 2;
      const hf = this.hitFlash > 0 ? this.hitFlash / 0.16 : 0;
      const rise = U.easeOut(Math.min(1, this.stateT / 1.2 + (this.state === 'intro' ? 0 : 1)));
      ctx.save(); ctx.translate(x, y);
      // shadow
      ellip(ctx, 0, 4 - (this.floorY - y) * 0.0, 40, 7, 0.3);
      ctx.scale(d, 1);
      const crouch = this.state === 'slamWind' ? Math.min(1, this.stateT / 0.4) : this.state === 'chargeWind' ? 0.4 : 0;
      const squash = 1 - crouch * 0.16;
      ctx.translate(0, crouch * 7); ctx.scale(1, squash);
      const bob = Math.sin(t * 2.2) * (this.state === 'idle' ? 2 : 0.8);
      ctx.translate(0, bob * 0.4);
      // stone legs
      ctx.strokeStyle = '#39415a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(-16, -4); ctx.moveTo(12, -34); ctx.lineTo(17, -4); ctx.stroke();
      ctx.strokeStyle = '#141a2a'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(-16, -3); ctx.lineTo(-8, -3); ctx.moveTo(17, -3); ctx.lineTo(26, -3); ctx.stroke();
      // bulky stone torso
      ctx.beginPath(); ctx.moveTo(-24, -78); ctx.quadraticCurveTo(-30, -50, -20, -32); ctx.lineTo(20, -32); ctx.quadraticCurveTo(30, -50, 24, -78);
      ctx.quadraticCurveTo(0, -88, -24, -78); ctx.closePath();
      ctx.fillStyle = '#46506e'; ctx.fill(); ctx.strokeStyle = '#0d1220'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#5a688c'; ctx.beginPath(); ctx.moveTo(-24, -78); ctx.quadraticCurveTo(-30, -50, -20, -32); ctx.lineTo(-8, -34); ctx.quadraticCurveTo(-14, -58, -12, -80); ctx.closePath(); ctx.fill();
      // glowing crystal core in the chest
      const wind = this.state === 'slamWind' || this.state === 'chargeWind';
      Art.glow(ctx, 2, -56, wind ? 34 : 24, p2 ? '#6cc4ff' : '#8fe6ff', wind ? 0.5 + 0.3 * Math.sin(t * 18) : 0.4);
      ctx.fillStyle = '#bfeaff'; ctx.beginPath(); ctx.moveTo(2, -70); ctx.lineTo(11, -54); ctx.lineTo(4, -42); ctx.lineTo(-6, -44); ctx.lineTo(-8, -58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(2, -70); ctx.lineTo(11, -54); ctx.lineTo(2, -50); ctx.closePath(); ctx.fill();
      // horned stone helm + cyan eyes
      ctx.beginPath(); ctx.moveTo(-15, -84); ctx.lineTo(-24, -100); ctx.lineTo(-10, -90); ctx.lineTo(-2, -103); ctx.lineTo(8, -91); ctx.lineTo(20, -100); ctx.lineTo(15, -84);
      ctx.quadraticCurveTo(0, -78, -15, -84); ctx.closePath();
      ctx.fillStyle = '#39415a'; ctx.fill(); ctx.strokeStyle = '#0d1220'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#0b0f1a'; ctx.fillRect(-11, -88, 24, 9);
      Art.glow(ctx, -4, -84, 9, '#8fe6ff', 0.8); Art.glow(ctx, 7, -84, 9, '#8fe6ff', 0.8);
      ctx.fillStyle = '#dff6ff'; ctx.fillRect(-7, -86, 5, 3); ctx.fillRect(4, -86, 5, 3);
      // great stone arms: near arm raised during slam telegraph / charge
      const raise = this.state === 'slamWind' ? Math.min(1, this.stateT / 0.4) : this.state === 'charge' ? 0.4 : 0.15;
      ctx.save(); ctx.translate(22, -72); ctx.rotate(-raise * 1.9 + 0.35);
      ctx.strokeStyle = '#46506e'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 26); ctx.stroke();
      ctx.fillStyle = '#39415a'; ctx.beginPath(); ctx.arc(16, 30, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0d1220'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#8fe6ff'; ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(20, 34); ctx.lineTo(13, 36); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(-22, -70); ctx.rotate(0.5 + Math.sin(t * 2.2) * 0.08);
      ctx.strokeStyle = '#39415a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, 30); ctx.stroke();
      ctx.fillStyle = '#2c344c'; ctx.beginPath(); ctx.arc(-11, 34, 9, 0, TAU); ctx.fill();
      ctx.restore();
      // slam telegraph ring on the ground
      if (wind) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(143,230,255,${0.35 + 0.3 * Math.sin(t * 16)})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, (this.floorY - y) + 4 + crouch * 0, 46 + crouch * 14, 9, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      if (hf > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.6, hf); ctx.fillStyle = '#ffffff'; ell(ctx, 0, -56, 34, 52, 0); ctx.fill(); }
      ctx.restore();
    }
  }
  function clamp01(k) { return k < 0 ? 0 : k > 1 ? 1 : k; }
  TLE.BossClasses.guardian = Guardian;
})();
