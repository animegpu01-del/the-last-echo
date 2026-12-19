/* The Last Echo — enemies (crawlers, drimmers, flyers, wardens, turrets, wisps) and projectiles */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TS = 32, TAU = Math.PI * 2;
  const GRAV = 1900;
  function solidAt(room, px, py, broken) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    const c = TLE.roomTile(room, tx, ty);
    if (c === 1) return true;
    if (c === 7) return !(broken && broken[room.id + ':' + tx + ',' + ty]);
    return false;
  }
  function floorAt(room, px, py, broken) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    const c = TLE.roomTile(room, tx, ty);
    if (c === 1) return true;
    if (c === 7) return !(broken && broken[room.id + ':' + tx + ',' + ty]);
    return false;
  }

  const DEFS = {
    crawler: { hp: 24, w: 26, h: 20, touch: 1, lumens: 3, echo: 6 },
    drimmer: { hp: 30, w: 24, h: 26, touch: 1, lumens: 4, echo: 6 },
    flyer: { hp: 20, w: 30, h: 16, touch: 1, lumens: 3, echo: 5 },
    warden: { hp: 62, w: 30, h: 46, touch: 1, lumens: 9, echo: 10 },
    turret: { hp: 34, w: 32, h: 26, touch: 1, lumens: 5, echo: 6 },
    wisp: { hp: 16, w: 22, h: 28, touch: 1, lumens: 5, echo: 6 },
  };

  class Enemy {
    constructor(kind, x, y) {
      const d = DEFS[kind] || DEFS.crawler;
      this.kind = kind; this.x = x; this.y = y; this.homeX = x; this.homeY = y;
      this.w = d.w; this.h = d.h; this.hp = d.hp; this.maxHp = d.hp; this.touchDmg = d.touch; this.lumenValue = d.lumens; this.echoValue = d.echo;
      this.vx = 0; this.vy = 0; this.dir = TLE.hash(x | 0, y | 0, 7) < 0.5 ? -1 : 1;
      this.t = TLE.hash(x | 0, y | 0, 3) * 10; this.seed = TLE.hash(x | 0, y | 0, 5) * 6.28; this.hitFlash = 0; this.dead = false; this.dying = 0;
      this.state = kind === 'warden' ? 'idle' : 'idle'; this.stateT = 0; this.onGround = false; this.hitWall = 0;
      this.attackCd = 0.8 + TLE.hash(x | 0, y | 0, 11) * 1.2; this.windup = 0; this.thrustHit = false;
      this.b = { x: this.x, y: this.y + this.h / 2, w: this.w, h: this.h, vx: 0, vy: 0 };
      this.active = false; // activated when on/near screen; persists once seen
      this.patrolT = 0;
    }
    rect() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h }; }
    isGuarding() { return this.kind === 'warden' && (this.state === 'idle' || this.state === 'advance' || this.state === 'recover') && this.windup <= 0; }

    takeHit(dmg, opts, hitX, hitY, game) {
      if (this.dead) return { hit: false };
      opts = opts || {};
      const side = hitX === undefined || hitX === null ? 0 : Math.sign(this.x - hitX);
      if (this.isGuarding() && !opts.heavy && !opts.pierce && opts.dir !== 'up' && opts.dir !== 'down' && side !== -this.dir) {
        TLE.Audio.sfx('clang', { vol: 0.9 }); this.hitFlash = 0.08;
        game.cam.addShake(3, 0.14);
        game.particles.burst(this.x + this.dir * 14, this.y - 2, 10, { color: ['#ffe6a3', '#ffffff', '#ffb347'], spMin: 80, spMax: 260, ang: this.dir > 0 ? 0 : Math.PI, spread: 1.6, lifeMin: 0.15, lifeMax: 0.4, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
        return { hit: false, blocked: true };
      }
      this.hp -= dmg; this.hitFlash = 0.2; this.active = true;
      const kb = opts.heavy ? 280 : opts.pierce ? 90 : 150;
      if (this.kind !== 'turret') { this.vx += (side || -this.dir) * kb * 0.5; if (this.kind === 'crawler' || this.kind === 'warden') { this.vx = (side || -this.dir) * kb; } }
      if (this.kind === 'warden' && !opts.heavy) { this.state = 'stagger'; this.stateT = 0.22; this.windup = 0; }
      if (this.kind === 'flyer' && this.state === 'windup') { this.state = 'recover'; this.stateT = 0; }
      TLE.Audio.sfx(opts.heavy ? 'hitHeavy' : 'hit');
      game.particles.burst(hitX !== undefined ? hitX : this.x, hitY !== undefined ? hitY : this.y, opts.heavy ? 14 : 8, { color: ['#fff3d0', '#ffd27a', '#ffffff'], spMin: 60, spMax: opts.heavy ? 300 : 200, lifeMin: 0.15, lifeMax: 0.4, type: 'spark', sizeMin: 2, sizeMax: 3.6 });
      game.particles.add({ x: this.x + U.rand(-6, 6), y: this.y - this.h / 2 - 6, vx: U.rand(-14, 14), vy: -46, life: 0.55, size: 1, color: opts.heavy ? '#ffd27a' : '#fff3d0', type: 'text', text: String(Math.round(dmg)), font: (opts.heavy ? 'bold 19px' : 'bold 15px') + ' Georgia, serif', add: false });
      if (this.hp <= 0) { this.die(game); return { hit: true, killed: true }; }
      return { hit: true };
    }
    die(game) {
      if (this.dead) return;
      this.dead = true; this.dying = 0.5;
      TLE.Audio.sfx('enemyDie'); game.cam.addShake(4, 0.2);
      const col = this.kind === 'crawler' ? ['#7dffd0', '#a6fff0', '#ffffff'] : this.kind === 'drimmer' || this.kind === 'wisp' ? ['#b58cff', '#e6d6ff', '#ffffff'] : this.kind === 'turret' ? ['#ff8a30', '#ffd27a', '#ffffff'] : ['#ffd27a', '#ffffff', '#ffb347'];
      game.particles.burst(this.x, this.y, 22, { color: col, spMin: 40, spMax: 260, lifeMin: 0.3, lifeMax: 0.8, sizeMin: 2, sizeMax: 5, type: 'dot', grav: this.kind === 'crawler' || this.kind === 'warden' ? 420 : 40, drag: 1.2 });
      game.particles.burst(this.x, this.y, 10, { color: col, spMin: 80, spMax: 300, lifeMin: 0.2, lifeMax: 0.5, sizeMin: 1.5, sizeMax: 3, type: 'spark' });
      game.particles.ring(this.x, this.y, 36, col[0], { life: 0.32, lw: 3 });
      game.addLumens(this.lumenValue, this.x, this.y - this.h / 2 - 8);
      if (game.save.maxEcho) game.save.echo = Math.min(game.save.maxEcho, game.save.echo + this.echoValue);
      game.save.stats.kills = (game.save.stats.kills || 0) + 1;
    }

    // called when touch lingering special hitboxes (warden thrust)
    attackBox() {
      if (this.kind === 'warden' && this.state === 'thrust') return { x: this.dir > 0 ? this.x + 6 : this.x - 6 - 74, y: this.y - 20, w: 74, h: 40, dmg: 2 };
      return null;
    }

    update(dt, game) {
      if (this.dead) { this.dying -= dt; return; }
      this.t += dt; this.stateT += dt; if (this.hitFlash > 0) this.hitFlash -= dt;
      const p = game.player, S = game.save, room = game.room, broken = S.cracked;
      const dx = p.x - this.x, dy = p.y - 18 - this.y, dist = Math.hypot(dx, dy);
      const roomL = 40, roomR = room.w * TS - 40, roomT = 40, roomB = room.h * TS - 40;
      // sleep until near screen
      if (!this.active) {
        const sx = this.x - game.cam.x, sy = this.y - game.cam.y;
        if (sx > -120 && sx < TLE.W + 120 && sy > -140 && sy < TLE.H + 140) this.active = true; else { if (roomL < this.x && this.x < roomR) { /* dormant */ } return; }
      }
      const pDead = p.dead;
      const b = this.b; b.w = this.w; b.h = this.h;

      if (this.kind === 'crawler') {
        const alert = !pDead && Math.abs(dx) < 170 && Math.abs(dy) < 60;
        if (alert) this.dir = dx > 0 ? 1 : -1;
        if (this.state === 'stagger') { if (this.stateT > 0.14) { this.state = 'idle'; this.stateT = 0; } }
        const sp = alert ? 96 : 46;
        if (this.state !== 'stagger' || this.onGround) this.vx = U.approach(this.vx, this.dir * sp, 900 * dt);
        else this.vx *= Math.exp(-4 * dt);
        if (this.onGround && this.state !== 'stagger') {
          const ahead = this.x + this.dir * (this.w / 2 + 8), footY = this.y + this.h / 2 + 8;
          if (!floorAt(room, ahead, footY, broken) || solidAt(room, this.x + this.dir * (this.w / 2 + 4), this.y + 2, broken)) { this.dir *= -1; this.vx = 0; }
        }
        b.x = this.x; b.y = this.y + this.h / 2; b.vx = this.vx; b.vy = this.vy;
        TLE.moveBody(room, b, dt, broken, { grav: GRAV, maxFall: 800, keepVx: true });
        this.x = U.clamp(b.x, this.w / 2 + 4, room.w * TS - this.w / 2 - 4); this.y = b.y - this.h / 2; this.vx = b.vx; this.vy = b.vy; this.onGround = b.onGround;
      } else if (this.kind === 'warden') {
        this.wardenAI(dt, game, dx, dy, dist, pDead);
        b.x = this.x; b.y = this.y + this.h / 2; b.vx = this.vx; b.vy = this.vy;
        TLE.moveBody(room, b, dt, broken, { grav: GRAV, maxFall: 850, keepVx: true });
        this.x = b.x; this.y = b.y - this.h / 2; this.vx = b.vx; this.vy = b.vy; this.onGround = b.onGround;
        if (b.hitWall) this.vx = 0;
      } else {
        // flying types
        b.x = this.x; b.y = this.y + this.h / 2; b.vx = this.vx; b.vy = this.vy;
        if (this.kind === 'drimmer') this.drimmerAI(dt, game, dx, dy, dist, pDead);
        else if (this.kind === 'flyer') this.flyerAI(dt, game, dx, dy, dist, pDead);
        else if (this.kind === 'wisp') this.wispAI(dt, game, dx, dy, dist, pDead);
        else if (this.kind === 'turret') { this.turretAI(dt, game, dx, dy, dist, pDead); return; }
        b.vx = this.vx; b.vy = this.vy;
        TLE.moveBody(room, b, dt, broken, { grav: 0, maxFall: 0, fly: true, keepVx: true, passVeil: false });
        this.x = b.x; this.y = b.y - this.h / 2; this.vx = b.vx; this.vy = b.vy; this.hitWall = b.hitWall;
        this.x = U.clamp(this.x, 24, room.w * TS - 24); this.y = U.clamp(this.y, 24, room.h * TS - 24);
      }
    }

    wardenAI(dt, game, dx, dy, dist, pDead) {
      const S = game.save, p = game.player;
      if (this.state === 'stagger') { this.vx = U.approach(this.vx, 0, 1400 * dt); if (this.stateT > 0.24) { this.state = 'recover'; this.stateT = 0; } return; }
      if (this.state === 'windup') {
        this.vx = U.approach(this.vx, 0, 1600 * dt);
        if (this.stateT > 0.46) { this.state = 'thrust'; this.stateT = 0; this.thrustHit = false; this.vx = this.dir * 330; TLE.Audio.sfx('slash', { vol: 0.7 }); }
        return;
      }
      if (this.state === 'thrust') {
        if (this.stateT > 0.2) { this.state = 'recover'; this.stateT = 0; }
        return;
      }
      if (this.state === 'recover') { this.vx = U.approach(this.vx, 0, 1500 * dt); if (this.stateT > 0.62) { this.state = 'advance'; this.stateT = 0; } return; }
      // idle / advance
      const sees = !pDead && Math.abs(dx) < 260 && Math.abs(dy) < 80 && Math.abs(p.x - this.homeX) < 420;
      if (sees) {
        this.dir = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 74 && Math.abs(dy) < 56) { this.state = 'windup'; this.stateT = 0; this.vx = 0; TLE.Audio.sfx('warn', { vol: 0.5 }); return; }
        this.state = 'advance'; this.vx = U.approach(this.vx, this.dir * 82, 700 * dt);
      } else {
        this.state = 'idle';
        // patrol near home
        if (Math.abs(this.x - this.homeX) > 60) this.dir = this.homeX > this.x ? 1 : -1;
        else if (Math.random() < 0.004) this.dir *= -1;
        this.vx = U.approach(this.vx, this.dir * 34, 400 * dt);
        // don't walk off edges
        const ahead = this.x + this.dir * (this.w / 2 + 8), footY = this.y + this.h / 2 + 8;
        if (!floorAt(game.room, ahead, footY, S.cracked)) { this.dir *= -1; this.vx = 0; }
      }
    }

    drimmerAI(dt, game, dx, dy, dist, pDead) {
      const hx = this.homeX + Math.sin(this.t * 0.7 + this.seed) * 34, hy = this.homeY + Math.sin(this.t * 1.7 + this.seed) * 12;
      let tx = hx, ty = hy, speed = 46;
      if (!pDead && dist < 330) {
        speed = 58;
        if (dist > 150) { tx = game.player.x; ty = game.player.y - 26; }
        else { tx = this.x - dx * 0.6 + Math.sin(this.t * 2) * 30; ty = hy - 20; }
      }
      const ddx = tx - this.x, ddy = ty - this.y, dd = Math.hypot(ddx, ddy) || 1;
      this.vx = U.approach(this.vx, (ddx / dd) * Math.min(speed, dd * 2.2), 260 * dt);
      this.vy = U.approach(this.vy, (ddy / dd) * Math.min(speed, dd * 2.2) + Math.sin(this.t * 2.3 + this.seed) * 12, 260 * dt);
      this.attackCd -= dt;
      if (!pDead && this.attackCd <= 0 && dist < 360) {
        this.attackCd = 2.5 + Math.random() * 0.9;
        const a = Math.atan2(game.player.y - 18 - this.y, game.player.x - this.x);
        game.spawnProjectile({ kind: 'orb', x: this.x, y: this.y + 2, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 7, life: 3.2, dmg: 1, color: '#c09cff', hitSet: new Set() });
        TLE.Audio.sfx('shoot', { vol: 0.6, f: 520 });
        game.particles.ring(this.x, this.y, 18, '#c09cff', { life: 0.25, lw: 2 });
      }
    }

    flyerAI(dt, game, dx, dy, dist, pDead) {
      const p = game.player;
      if (this.state === 'idle') {
        const hx = this.homeX + Math.sin(this.t * 1.1 + this.seed) * 60, hy = this.homeY + Math.sin(this.t * 2.3 + this.seed) * 16;
        this.vx = U.approach(this.vx, U.clamp((hx - this.x) * 2.2, -90, 90), 300 * dt);
        this.vy = U.approach(this.vy, U.clamp((hy - this.y) * 2.2, -70, 70), 300 * dt);
        if (Math.abs(this.vx) > 12) this.dir = this.vx > 0 ? 1 : -1;
        if (!pDead && Math.abs(p.x - this.x) < 250 && Math.abs((p.y - 20) - this.y) < 190) { this.state = 'windup'; this.stateT = 0; }
      } else if (this.state === 'windup') {
        this.vx = U.approach(this.vx, 0, 800 * dt); this.vy = U.approach(this.vy, -26, 400 * dt);
        this.dir = p.x > this.x ? 1 : -1;
        if (this.stateT > 0.42) {
          const a = Math.atan2((p.y - 16) - this.y, p.x - this.x);
          this.vx = Math.cos(a) * 330; this.vy = Math.sin(a) * 330; this.dir = this.vx > 0 ? 1 : -1;
          this.state = 'dive'; this.stateT = 0; TLE.Audio.sfx('dash', { vol: 0.35 });
        }
      } else if (this.state === 'dive') {
        if (this.stateT > 0.5 || this.hitWall) { this.state = 'recover'; this.stateT = 0; }
      } else { // recover
        const hx = this.homeX, hy = this.homeY, a = Math.atan2(hy - this.y, hx - this.x), d = Math.hypot(hx - this.x, hy - this.y);
        this.vx = U.approach(this.vx, Math.cos(a) * Math.min(150, d * 1.6), 520 * dt);
        this.vy = U.approach(this.vy, Math.sin(a) * Math.min(150, d * 1.6), 520 * dt);
        if (this.stateT > 0.7 || d < 20) { this.state = 'idle'; this.stateT = 0; }
      }
    }

    wispAI(dt, game, dx, dy, dist, pDead) {
      const p = game.player;
      if (this.state === 'idle') {
        const hx = this.homeX + Math.sin(this.t * 0.9 + this.seed) * 40, hy = this.homeY + Math.cos(this.t * 1.3 + this.seed) * 26;
        const sp = dist < 300 ? 46 : 30;
        const ax = hx - this.x + (dist < 300 ? dx * 0.35 : 0), ay = hy - this.y + (dist < 300 ? dy * 0.35 : 0), a = Math.atan2(ay, ax), dd = Math.hypot(ax, ay) || 1;
        this.vx = U.approach(this.vx, (ax / dd) * Math.min(sp, dd * 2), 220 * dt);
        this.vy = U.approach(this.vy, (ay / dd) * Math.min(sp, dd * 2), 220 * dt);
        if (this.stateT > 3.4 && !pDead) { this.state = 'fade'; this.stateT = 0; this.vx = this.vy = 0; TLE.Audio.sfx('teleport', { vol: 0.5 }); }
      } else if (this.state === 'fade') {
        this.vx = this.vy = 0;
        if (this.stateT > 0.32) {
          // relocate near player
          for (let i = 0; i < 10; i++) {
            const a = Math.random() * TAU, r = 130 + Math.random() * 60, nx = p.x + Math.cos(a) * r, ny = p.y - 26 + Math.sin(a) * r * 0.7;
            if (nx < 48 || ny < 48 || nx > game.room.w * TS - 48 || ny > game.room.h * TS - 48) continue;
            if (solidAt(game.room, nx, ny, game.save.cracked)) continue;
            this.x = nx; this.y = ny; break;
          }
          this.state = 'appear'; this.stateT = 0; TLE.Audio.sfx('teleport', { vol: 0.5 });
        }
      } else if (this.state === 'appear') {
        this.vx = this.vy = 0;
        if (this.stateT > 0.34) {
          const a = Math.atan2((p.y - 18) - this.y, p.x - this.x);
          this.vx = Math.cos(a) * 430; this.vy = Math.sin(a) * 430; this.state = 'dash'; this.stateT = 0; TLE.Audio.sfx('dash', { vol: 0.45 });
        }
      } else if (this.state === 'dash') {
        if (this.stateT > 0.5 || this.hitWall) { this.state = 'idle'; this.stateT = 0; this.vx *= 0.2; this.vy *= 0.2; }
      }
    }

    turretAI(dt, game, dx, dy, dist, pDead) {
      const p = game.player;
      if (this.state === 'idle') {
        this.attackCd -= dt;
        if (!pDead && this.attackCd <= 0 && dist < 470) { this.state = 'charge'; this.stateT = 0; const a = Math.atan2((p.y - 18) - (this.y - 2), p.x - this.x); this.aim = a; TLE.Audio.sfx('warn', { vol: 0.45 }); }
      } else if (this.state === 'charge') {
        const a = Math.atan2((p.y - 18) - (this.y - 2), p.x - this.x); this.aim = a;
        if (this.stateT > 0.55) {
          for (let i = -1; i <= 1; i++) {
            const a2 = this.aim + i * 0.16;
            game.spawnProjectile({ kind: 'ember', x: this.x + Math.cos(a2) * 14, y: this.y - 2 + Math.sin(a2) * 14, vx: Math.cos(a2) * 250, vy: Math.sin(a2) * 250, r: 6.5, life: 2.8, dmg: 1, color: '#ff9a3c', hitSet: new Set() });
          }
          TLE.Audio.sfx('shoot', { vol: 0.75 });
          game.particles.burst(this.x, this.y - 2, 8, { color: ['#ffb347', '#ff7a30', '#ffe6a3'], spMin: 50, spMax: 180, lifeMin: 0.15, lifeMax: 0.35, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
          this.state = 'idle'; this.stateT = 0; this.attackCd = 2.1 + Math.random() * 0.8;
        }
      }
    }

    draw(ctx, t) { if (this.dead) return; TLE.Sprites.enemy(ctx, this, t); }
  }

  TLE.Enemy = Enemy;
  TLE.createEnemy = (kind, x, y) => new Enemy(kind, x, y);

  // ============================================================
  // Projectiles
  // ============================================================
  class Projectile {
    constructor(o) {
      Object.assign(this, { kind: 'orb', r: 7, dmg: 1, life: 3, grav: 0, vx: 0, vy: 0, homing: 0, pierce: false, fromPlayer: false, alpha: 1, t: 0, active: false, activeT: 0, delay: 0.6, dur: 0.55, w: 0, h: 0, rot: 0, vr: 0, dead: false, hitSet: null }, o);
      if (!this.hitSet) this.hitSet = new Set();
    }
    update(dt, game) {
      this.t += dt;
      const room = game.room, broken = game.save.cracked;
      if (this.kind === 'spike') {
        this.activeT += dt;
        if (!this.active && this.t >= this.delay) {
          this.active = true; this.activeT = 0; TLE.Audio.sfx('erupt', { vol: 0.6 }); game.cam.addShake(3, 0.15);
          game.particles.burst(this.x, this.y - 10, 12, { color: ['#ffb347', '#ff7a30', '#ffe6a3', '#7a2a1a'], spMin: 80, spMax: 300, ang: -Math.PI / 2, spread: 1.3, lifeMin: 0.25, lifeMax: 0.6, sizeMin: 2, sizeMax: 5, type: 'shard', grav: 600 });
        }
        if (this.active && this.activeT > this.dur + 0.2) this.dead = true;
        return;
      }
      if (this.kind === 'ring') {
        this.r += (this.vr || 260) * dt; this.alpha = Math.max(0, 1 - this.t / this.life);
        if (this.t >= this.life) this.dead = true;
        // ring hits when its radius crosses the player
        const p = game.player, d = Math.hypot(p.x - this.x, (p.y - 18) - this.y);
        if (!this.fromPlayer && !game.godMode && Math.abs(d - this.r) < 16 && !this.hitSet.has('p')) { if (p.hurt(this.dmg || 1, this.x, game)) this.hitSet.add('p'); }
        return;
      }
      if (this.delay > 0 && !this.active && this.kind !== 'wave' && this.kind !== 'waveTall' && this.kind !== 'clone' && this.kind !== 'drop') {
        if (this.t < this.delay) return; else this.active = true;
      }
      if (this.rot !== undefined && this.vr) this.rot += this.vr * dt;
      if (this.grav) this.vy += this.grav * dt;
      if (this.homing) {
        const p = game.player, a = Math.atan2((p.y - 18) - this.y, p.x - this.x), sp = Math.hypot(this.vx, this.vy) || 1;
        this.vx = U.approach(this.vx, Math.cos(a) * sp, this.homing * dt); this.vy = U.approach(this.vy, Math.sin(a) * sp, this.homing * dt);
      }
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.kind === 'waveTall') { this.alpha = Math.min(1, this.alpha + dt * 4) * 1; }
      if (this.life !== undefined) { this.life -= dt; if (this.life <= 0) { this.dead = true; return; } }
      // tile collisions (ground waves ride just above the floor, y is their ground line)
      const colY = (this.kind === 'wave' || this.kind === 'waveTall') ? this.y - 10 : this.y;
      if (solidAt(room, this.x, colY, broken)) {
        if (this.kind === 'wave' || this.kind === 'waveTall' || this.kind === 'clone' || this.kind === 'shard' || this.kind === 'bolt' || this.kind === 'ember') {
          if (this.kind !== 'wave' && this.kind !== 'waveTall') this.burstWall(game);
          this.dead = true; return;
        } else if (this.kind === 'drop') { this.dead = true; game.particles.burst(this.x, this.y, 5, { color: ['#9fe8ff', '#ffffff'], spMin: 30, spMax: 110, ang: -Math.PI / 2, spread: 2, lifeMin: 0.15, lifeMax: 0.35, type: 'dot', sizeMin: 1.5, sizeMax: 3 }); return; }
      }
      if (this.kind === 'drop' || this.kind === 'orb' || this.kind === 'ember') {
        // splash on water surface
        const tx = Math.floor(this.x / TS), ty = Math.floor(this.y / TS);
        if (TLE.roomTile(room, tx, ty) === 5) { this.dead = true; game.particles.burst(this.x, this.y, 5, { color: ['#9fe8ff', '#ffffff'], spMin: 20, spMax: 90, ang: -Math.PI / 2, spread: 1.6, lifeMin: 0.15, lifeMax: 0.35, type: 'dot', sizeMin: 1.5, sizeMax: 3 }); }
      }
      if (this.x < -40 || this.y < -40 || this.x > room.w * TS + 40 || this.y > room.h * TS + 40) this.dead = true;
    }
    burstWall(game) {
      game.particles.burst(this.x, this.y, 6, { color: [this.color || '#ffd27a', '#ffffff'], spMin: 40, spMax: 160, lifeMin: 0.15, lifeMax: 0.35, type: 'spark', sizeMin: 1.5, sizeMax: 3 });
    }
    draw(ctx, t) { TLE.Sprites.projectile(ctx, this, t); }
  }
  TLE.Projectile = Projectile;
})();
