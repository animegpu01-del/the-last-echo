/* The Last Echo — Wren: player controller, combat, abilities */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, TS = 32, I = TLE.Input;
  const RUN = 240, ACC = 2800, AIR_ACC = 2100, FRI = 3200, JUMP = 690, GRAV = 1900, MAXFALL = 900;
  const DASH_SPD = 640, DASH_DUR = 0.17, DASH_CD = 0.5, COYOTE = 0.1, BUFFER = 0.12;
  const WAVE_COST = 25, HEAVY_MULT = 2.4;

  class Player {
    constructor(game) {
      const sp = game.spawnPoint || { x: 96, y: 480 };
      this.x = sp.x; this.y = sp.y; this.vx = 0; this.vy = 0; this.facing = 1;
      this.w = 18; this.h = 36; this.onGround = true; this.onPlat = false; this.hitWall = 0;
      this.animT = 0; this.t = 0; this.dead = false; this.deadT = 0; this.iframes = 0; this.hurtT = 0;
      this.dashT = 0; this.dashCd = 0; this.dashDir = 1; this.dashHit = null; this.ghosts = [];
      this.attackT = 0; this.attackDur = 0.26; this.attackKind = 'slash'; this.attackDir = 'side'; this.attackAlt = false;
      this.attackCd = 0; this.attackBuffer = 0; this.hitSet = null; this.attackActive = false; this.attackInfo = null;
      this.charging = false; this.chargeT = 0; this.chargeNeed = 0.42; this.breaker = false;
      this.mendHold = 0; this.mendTime = 0.55; this.mendCost = 33;
      this.coyote = 0; this.jumpBuf = 0; this.airJumps = 0; this.jumpHeld = false; this.dropT = 0; this.waveCd = 0;
      this.inWater = false; this.prevOnGround = true; this.wasJumpCut = false; this.pogoCd = 0; this.castT = 0;
      this.scarf = []; for (let i = 0; i < 8; i++) this.scarf.push({ x: this.x - 4.6 - i * 2.5, y: this.y - 20.2 });
      this.hpShown = 0; this.stepT = 0; this.spawnT = 0.6;
    }

    get cx() { return this.x; }
    rect() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }

    // ---------- derived stats from save ----------
    refresh(save) {
      const eq = save.equip || [];
      this.breaker = !!save.abilities.breaker;
      this.mendCost = eq.indexOf('moss') >= 0 ? 25 : 33;
      this.mendTime = eq.indexOf('moss') >= 0 ? 0.36 : 0.55;
      this.dashCdMax = eq.indexOf('wayfarer') >= 0 ? 0.3 : DASH_CD;
      this.hasWayfarer = eq.indexOf('wayfarer') >= 0;
    }
    damageMult(save) { return (save.equip || []).indexOf('ember') >= 0 ? 1.25 : 1; }
    baseDamage(save) { return 10 + (save.upgrades && save.upgrades.edge || 0) * 4; }
    echoGain(save) { return 9 * ((save.equip || []).indexOf('thistle') >= 0 ? 1.6 : 1); }

    addEcho(save, n) { save.echo = U.clamp(save.echo + n, 0, save.maxEcho || 100); }

    // ---------- damage intake ----------
    hurt(amount, srcX, game) {
      const S = game.save;
      if (this.dead || this.iframes > 0 || this.dashT > 0 || game.godMode || game.roomT < 0.25) return false;
      S.hp -= amount;
      this.mendHold = 0; this.charging = false; this.chargeT = 0; this.attackT = 0; this.attackActive = false; this.attackBuffer = 0;
      this.hurtT = 0.28; this.iframes = 1.15;
      const dir = srcX === undefined || srcX === null ? -this.facing : (this.x >= srcX ? 1 : -1);
      this.vx = dir * 250; this.vy = -280; this.onGround = false;
      game.cam.addShake(7, 0.3); game.hitStop = 0.05;
      game.particles.burst(this.x, this.y - 18, 12, { color: ['#ffb35c', '#ff8a3c', '#ffffff', '#bfe9ff'], spMin: 60, spMax: 240, lifeMin: 0.2, lifeMax: 0.5, sizeMin: 2, sizeMax: 4, type: 'spark' });
      if (TLE.settings.flash !== false) game.flash = Math.max(game.flash || 0, 0.28);
      if (S.hp <= 0) { S.hp = 0; this.die(game); }
      else TLE.Audio.sfx('hurt');
      return true;
    }
    heal(n, game) {
      const S = game.save; S.hp = U.clamp(S.hp + n, 0, game.maxHp()); this.hpShown = S.hp;
    }
    die(game) {
      if (this.dead) return;
      this.dead = true; this.deadT = 0; this.charging = false; this.attackT = 0; this.mendHold = 0;
      TLE.Audio.sfx('death'); game.cam.addShake(10, 0.5);
      game.particles.burst(this.x, this.y - 18, 26, { color: ['#ff9a4a', '#ffd685', '#ffffff', '#9fe2ff'], spMin: 30, spMax: 260, lifeMin: 0.4, lifeMax: 1.1, sizeMin: 2, sizeMax: 5, type: 'dot', add: true, grav: 120 });
      if (game.onPlayerDeath) game.onPlayerDeath();
    }
    revive(game) {
      const S = game.save;
      this.dead = false; this.deadT = 0; this.iframes = 1.2; this.vx = 0; this.vy = 0; this.hurtT = 0;
      S.hp = game.maxHp(); S.echo = Math.min(S.maxEcho, S.echo + 30);
    }

    // ---------- attacks ----------
    startAttack(kind, dir, game) {
      const S = game.save;
      this.attackKind = kind; this.attackDir = dir; this.attackAlt = !this.attackAlt;
      this.attackDur = kind === 'heavy' ? 0.42 : 0.26;
      this.attackT = this.attackDur; this.attackCd = 0.07; this.hitSet = new Set(); this.attackActive = true; this.charging = false; this.chargeT = 0;
      const heavy = kind === 'heavy';
      let dmg = this.baseDamage(S) * this.damageMult(S) * (heavy ? HEAVY_MULT : 1);
      this.attackInfo = { kind, dir, dmg, heavy };
      if (heavy) { TLE.Audio.sfx('heavy'); game.cam.addShake(6, 0.25); }
      else TLE.Audio.sfx('slash', { vol: this.attackAlt ? 0.9 : 1 });
      if (heavy) game.particles.burst(this.x + this.facing * 26, this.y - 20, 10, { color: ['#ffd27a', '#ff9a3c', '#fff3d0'], spMin: 60, spMax: 260, lifeMin: 0.15, lifeMax: 0.4, type: 'spark', sizeMin: 2, sizeMax: 4 });
    }

    attackBox() {
      if (!this.attackActive || this.attackT <= 0) return null;
      const heavy = this.attackKind === 'heavy', f = this.facing, x = this.x, y = this.y;
      let reach = heavy ? 64 : 48, w = heavy ? 58 : 44, h = heavy ? 56 : 42;
      if (this.attackDir === 'up') return { x: x - w / 2, y: y - 62 - (heavy ? 14 : 0), w, h: 58 };
      if (this.attackDir === 'down') return { x: x - w / 2, y: y - 4, w, h: 56 + (heavy ? 12 : 0) };
      return { x: f > 0 ? x - 6 : x + 6 - reach, y: y - 20 - h / 2, w: reach, h };
    }
    onHitLanded(game, target, info) {
      const S = game.save;
      let gain = this.echoGain(S);
      if (info && info.heavy) gain *= 1.5;
      this.addEcho(S, gain);
      if (this.attackDir === 'down' && this.vy > -50 && (info && info.air)) { this.vy = -430; this.airJumps = S.abilities.djump ? 1 : 0; this.pogoCd = 0.1; }
      game.hitStop = Math.max(game.hitStop || 0, info && info.heavy ? 0.08 : 0.035);
    }

    // ---------- spell ----------
    trySpell(game) {
      const S = game.save;
      if (this.dead || !S.abilities.wave || this.waveCd > 0 || this.dashT > 0) return false;
      if (S.echo < WAVE_COST) { TLE.Audio.sfx('deny'); game.ui.toast('Not enough Echo', '#ff9a9a'); return false; }
      if (this.mendHold > 0 || this.charging) return false;
      S.echo -= WAVE_COST; this.waveCd = 0.42; this.castT = 0.34;
      const d = this.facing, edge = (S.upgrades && S.upgrades.edge) || 0;
      const dmg = (15 + edge * 3) * this.damageMult(S);
      game.spawnProjectile({ kind: 'wave', x: this.x + d * 22, y: this.y, vx: d * 560, dir: d, w: 34, h: 40, life: 0.8, dmg, color: '#8fe6ff', pierce: true, fromPlayer: true, hitSet: new Set(), rot: 0, r: 12 });
      TLE.Audio.sfx('spell'); game.cam.addShake(3, 0.18);
      game.particles.ring(this.x + d * 20, this.y - 16, 34, '#8fe6ff', { life: 0.3, lw: 3 });
      game.particles.burst(this.x + d * 22, this.y - 18, 10, { color: ['#8fe6ff', '#ffffff', '#5aa8ff'], spMin: 60, spMax: 230, ang: d > 0 ? 0 : Math.PI, spread: 1.2, lifeMin: 0.2, lifeMax: 0.45, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
      return true;
    }

    // ---------- main update ----------
    update(dt, game) {
      const S = game.save, ab = S.abilities || {};
      this.refresh(S);
      this.animT += dt; this.t += dt; if (this.spawnT > 0) this.spawnT -= dt;
      const room = game.room, broken = S.cracked;

      // timers
      if (this.iframes > 0) this.iframes -= dt; if (this.hurtT > 0) this.hurtT -= dt;
      if (this.dashCd > 0) this.dashCd -= dt; if (this.attackCd > 0) this.attackCd -= dt; if (this.waveCd > 0) this.waveCd -= dt; if (this.castT > 0) this.castT -= dt;
      if (this.pogoCd > 0) this.pogoCd -= dt; if (this.dropT > 0) this.dropT -= dt; if (this.attackBuffer > 0) this.attackBuffer -= dt;
      if (this.hpShown !== S.hp) this.hpShown = this.hpShown + (S.hp - this.hpShown) * Math.min(1, dt * 10);

      if (this.dead) {
        this.deadT += dt; this.vx *= Math.exp(-6 * dt);
        TLE.moveBody(room, this, dt, broken, { grav: GRAV, maxFall: MAXFALL });
        this.updateScarf(dt, true); this.updateGhosts(dt);
        return;
      }

      // ---------- input ----------
      const canCtl = this.hurtT <= 0;
      const moveX = canCtl ? ((I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0)) : 0;
      const upHeld = I.down('up'), downHeld = I.down('down');
      const nearInteract = game.canInteract ? game.canInteract() : false;

      // gravity / ground state
      const wasGround = this.onGround;
      if (this.onGround) { this.coyote = COYOTE; this.airJumps = ab.djump ? 1 : 0; } else if (this.coyote > 0) this.coyote -= dt;

      // ---------- dash ----------
      if (I.pressed('dash') && ab.dash && this.dashCd <= 0 && this.dashT <= 0 && this.hurtT <= 0) {
        this.dashDir = moveX !== 0 ? moveX : this.facing; this.facing = this.dashDir;
        this.dashT = DASH_DUR; this.dashCd = this.dashCdMax || DASH_CD; this.dashHit = new Set();
        this.iframes = Math.max(this.iframes, 0.24); this.charging = false; this.chargeT = 0; this.mendHold = 0; this.attackT = 0; this.attackActive = false;
        this.vy = 0; TLE.Audio.sfx('dash');
        game.particles.burst(this.x, this.y - 18, 12, { color: ['#8fe6ff', '#ffffff', '#ffd36e'], spMin: 60, spMax: 220, ang: this.dashDir > 0 ? Math.PI : 0, spread: 1.0, lifeMin: 0.2, lifeMax: 0.45, type: 'spark', sizeMin: 2, sizeMax: 4 });
        game.particles.ring(this.x, this.y - 18, 26, '#8fe6ff', { life: 0.25, lw: 2.5, alpha: 0.7 });
        if (this.hasWayfarer) game.dashStrike(this);
      }

      if (this.dashT > 0) {
        this.dashT -= dt;
        this.vx = this.dashDir * DASH_SPD; this.vy = 0;
        if (this.animT * 60 % 1 < 0.6) this.ghosts.push({ x: this.x, y: this.y, facing: this.facing, life: 0.22, max: 0.22 });
        TLE.moveBody(room, this, dt, broken, { passVeil: true, keepVx: true, grav: 0, maxFall: 0 });
        if (this.dashT <= 0) { this.vx = this.dashDir * RUN * 0.65; this.dashCd = Math.min(this.dashCd, this.dashCdMax || DASH_CD); if (this.onGround) this.vy = 0; }
      } else {
        // ---------- horizontal ----------
        let targetVx = moveX * RUN;
        if (this.charging) targetVx *= 0.42;
        if (this.attackT > 0 && this.onGround) targetVx *= 0.55;
        if (this.mendHold > 0) targetVx = 0;
        const acc = this.onGround ? ACC : AIR_ACC;
        if (moveX !== 0 && canCtl) {
          this.vx = U.approach(this.vx, targetVx, acc * dt);
          if (this.attackT <= 0 && this.charging === false) this.facing = moveX;
        } else if (this.onGround) this.vx = U.approach(this.vx, 0, FRI * dt);
        else this.vx = U.approach(this.vx, 0, 500 * dt);
        if (this.inWater && !this.charging) this.vx *= 0.86;

        // ---------- jump ----------
        if (I.pressed('jump')) { this.jumpBuf = BUFFER; }
        if (this.jumpBuf > 0) this.jumpBuf -= dt;
        const wantJump = this.jumpBuf > 0;
        if (wantJump && downHeld && this.onGround && this.onPlat) {
          this.dropT = 0.2; this.jumpBuf = 0; this.onGround = false; this.y += 2; this.coyote = 0; TLE.Audio.sfx('step');
        } else if (wantJump && (this.onGround || this.coyote > 0) && canCtl) {
          this.vy = -JUMP; this.onGround = false; this.coyote = 0; this.jumpBuf = 0; this.jumpHeld = true;
          this.mendHold = 0; TLE.Audio.sfx('jump');
          game.particles.burst(this.x, this.y, 6, { color: ['#cfd8ea', '#8fa0c0'], spMin: 20, spMax: 90, ang: Math.PI / 2, spread: 2.4, lifeMin: 0.15, lifeMax: 0.35, type: 'smoke', sizeMin: 3, sizeMax: 6, add: false, alpha: 0.5 });
        } else if (wantJump && !this.onGround && this.hitWall !== 0 && canCtl) {
          // wall jump: kick off the wall (hold toward it to climb a shaft)
          const wd = this.hitWall;
          this.vy = -JUMP * 0.94; this.vx = -wd * RUN * 0.95; this.facing = -wd;
          this.jumpBuf = 0; this.coyote = 0; this.jumpHeld = true; this.mendHold = 0;
          if (ab.djump) this.airJumps = 1;
          TLE.Audio.sfx('jump');
          game.particles.burst(this.x + wd * 10, this.y - 14, 6, { color: ['#cfd8ea', '#8fa0c0', '#ffffff'], spMin: 20, spMax: 90, ang: wd > 0 ? Math.PI : 0, spread: 1.6, lifeMin: 0.15, lifeMax: 0.35, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
        } else if (wantJump && !this.onGround && ab.djump && this.airJumps > 0 && canCtl) {
          this.airJumps--; this.vy = -JUMP * 0.92; this.jumpBuf = 0; this.jumpHeld = true; TLE.Audio.sfx('djump');
          game.particles.ring(this.x, this.y - 4, 30, '#b7f5ff', { life: 0.32, lw: 3 });
          game.particles.burst(this.x, this.y, 14, { color: ['#b7f5ff', '#ffffff', '#7fd4ff'], spMin: 40, spMax: 170, ang: Math.PI / 2, spread: 2.6, lifeMin: 0.25, lifeMax: 0.55, type: 'spark', sizeMin: 2, sizeMax: 3.5 });
        }
        // variable jump height
        if (this.jumpHeld && !I.down('jump') && this.vy < -250) { this.vy = -250; this.jumpHeld = false; }
        if (this.vy >= 0) this.jumpHeld = false;

        // ---------- attacks & charge ----------
        if (I.pressed('attack') && canCtl) {
          if (this.breaker) { this.charging = true; this.chargeT = 0; this.attackBuffer = 0; this.mendHold = 0; }
          else this.attackBuffer = BUFFER + 0.04;
        }
        if (this.charging) {
          if (this.breaker && I.down('attack') && canCtl) { this.chargeT = Math.min(1, this.chargeT + dt); }
          else {
            const heavy = this.chargeT >= this.chargeNeed;
            this.charging = false;
            if (heavy) { this.attackDir = upHeld ? 'up' : (downHeld && !this.onGround ? 'down' : 'side'); this.startAttack('heavy', this.attackDir, game); }
            else { this.attackBuffer = 0.05; this.chargeT = 0; }
            if (heavy) this.chargeT = 0;
          }
        }
        if (this.attackBuffer > 0 && this.attackT <= 0 && this.attackCd <= 0 && !this.charging && this.hurtT <= 0) {
          this.attackDir = upHeld ? 'up' : (downHeld && !this.onGround ? 'down' : 'side');
          this.startAttack('slash', this.attackDir, game); this.attackBuffer = 0;
        }
        if (this.attackT > 0) {
          this.attackT -= dt;
          const elapsed = this.attackDur - this.attackT, win = this.attackKind === 'heavy' ? 0.22 : 0.17;
          this.attackActive = elapsed >= 0.015 && elapsed <= win;
          if (this.attackT <= 0) { this.attackT = 0; this.attackActive = false; }
        } else this.attackActive = false;
        // ---------- Resonant Wave (L / V / touch WAVE) ----------
        if (I.pressed('spell') && canCtl) this.trySpell(game);

        // ---------- movement integration ----------
        const prevVy = this.vy;
        this.onPlat = this.onPlat && this.onGround;
        try { TLE.moveBody(room, this, dt, broken, { grav: GRAV, maxFall: MAXFALL, dropThrough: this.dropT > 0, wallSlide: true, keepVx: false }); }
        catch (e) { /* keep frame alive */ }
        if (this.hitWall && !this.onGround && this.vy > 0) this.vy = Math.min(this.vy, 120);
        if (this.onGround && !wasGround && prevVy > 280) {
          TLE.Audio.sfx('land', { vol: Math.min(1, prevVy / 800) });
          game.particles.burst(this.x, this.y, 8, { color: ['#cfd8ea', '#8fa0c0', '#ffffff'], spMin: 20, spMax: 110, ang: -Math.PI / 2, spread: 2.8, lifeMin: 0.15, lifeMax: 0.4, type: 'smoke', sizeMin: 2.5, sizeMax: 5.5, add: false, alpha: 0.45 });
        }
      }

      // ---------- water / hazards ----------
      this.checkTiles(game);

      // ---------- mend ----------
      const eq = S.equip || [];
      const canMend = I.down('mend') && !nearInteract && !this.dead && !this.charging && this.attackT <= 0 && this.dashT <= 0 && this.hurtT <= 0 && this.onGround && moveX === 0 && Math.abs(this.vx) < 60;
      if (canMend && S.hp < game.maxHp() && S.echo >= this.mendCost) {
        if (this.mendHold === 0) { TLE.Audio.sfx('heal', { vol: 0.35 }); }
        this.mendHold += dt;
        if (this.animT * 30 % 1 < 0.5) game.particles.add({ x: this.x + U.rand(-16, 16), y: this.y - U.rand(0, 34), vx: U.rand(-8, 8), vy: U.rand(-60, -20), life: U.rand(0.3, 0.6), size: U.rand(1.5, 3.2), color: '#9ff5cc', type: 'dot', add: true, alpha: 0.9 });
        if (this.mendHold >= this.mendTime) {
          this.mendHold = 0; S.echo -= this.mendCost;
          if (S.hp < game.maxHp()) S.hp += 1;
          TLE.Audio.sfx('heal'); game.particles.ring(this.x, this.y - 18, 44, '#9ff5cc', { life: 0.4, lw: 3.2 });
          game.particles.burst(this.x, this.y - 18, 16, { color: ['#9ff5cc', '#ffffff', '#7dffd0'], spMin: 40, spMax: 180, lifeMin: 0.3, lifeMax: 0.7, type: 'dot', sizeMin: 2, sizeMax: 4, grav: -120 });
          game.particles.add({ x: this.x, y: this.y - 50, vx: 0, vy: -40, life: 0.9, size: 1, color: '#b7ffd9', type: 'text', text: '+1', font: 'bold 17px Georgia, serif', add: false });
        }
      } else if (this.mendHold > 0) {
        this.mendHold = Math.max(0, this.mendHold - dt * 3);
        if (this.mendHold < 0.02) this.mendHold = 0;
      }

      // footsteps
      if (this.onGround && Math.abs(this.vx) > 120 && this.dashT <= 0) {
        this.stepT -= dt * Math.abs(this.vx) / RUN;
        if (this.stepT <= 0) { this.stepT = 0.27; TLE.Audio.sfx('step'); game.particles.burst(this.x - this.facing * 6, this.y - 1, 2, { color: ['#cfd8ea', '#8fa0c0'], spMin: 10, spMax: 50, ang: -Math.PI / 2 - this.facing * 0.9, spread: 0.7, lifeMin: 0.2, lifeMax: 0.4, type: 'smoke', sizeMin: 2, sizeMax: 4, add: false, alpha: 0.35 }); }
      }
      this.updateScarf(dt, false); this.updateGhosts(dt);
    }

    checkTiles(game) {
      const room = game.room, T = TS, S = game.save, broken = S.cracked;
      const tx0 = Math.floor((this.x - this.w / 2) / T), tx1 = Math.floor((this.x + this.w / 2 - 0.01) / T);
      const ty0 = Math.floor((this.y - this.h) / T), ty1 = Math.floor((this.y - 0.5) / T);
      let water = false;
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const c = TLE.roomTile(room, tx, ty);
        if (c === 5) water = true;
        if (c === 3 && this.y > ty * T + 10) { // spikes
          if (this.hurt(1, this.x - this.facing * 24, game)) game.cam.addShake(5, 0.25);
        }
        if (c === 4 && this.y > ty * T + 12) { // lava
          if (this.hurt(2, this.x, game)) { this.vy = -540; this.vx = -this.facing * 140; }
        }
      }
      if (water && !this.inWater) {
        TLE.Audio.sfx('splash', { vol: 0.6 });
        game.particles.burst(this.x, this.y - 2, 12, { color: ['#9fe8ff', '#ffffff', '#5aa8ff'], spMin: 60, spMax: 200, ang: -Math.PI / 2, spread: 1.9, lifeMin: 0.25, lifeMax: 0.55, type: 'dot', sizeMin: 2, sizeMax: 4, grav: 500 });
      }
      if (water && Math.abs(this.vx) > 80 && this.animT * 10 % 1 < 0.3) game.particles.burst(this.x, this.y - 1, 2, { color: ['#9fe8ff', '#ffffff'], spMin: 30, spMax: 100, ang: -Math.PI / 2, spread: 1.4, lifeMin: 0.2, lifeMax: 0.4, type: 'dot', sizeMin: 1.5, sizeMax: 3, grav: 400 });
      this.inWater = water;
    }

    updateScarf(dt, limp) {
      const sc = this.scarf, spd = Math.abs(this.vx), floorY = this.y - 1.5;
      let anchorX, anchorY;
      if (limp) { // collapsed: the scarf tail slips down from the shoulder and lies limp on the floor
        const s = U.clamp(this.deadT / 0.3, 0, 1), sm = s * s * (3 - 2 * s);
        anchorX = this.x + this.facing * (-4.6 + 7.0 * sm); anchorY = this.y - (20.2 - 14.6 * sm);
      } else {
        anchorX = this.x - this.facing * (4.6 + Math.sin(this.t * 2.2) * 0.5); anchorY = this.y - 20.2 + Math.sin(this.t * 2.3) * 0.6;
      }
      sc[0].x = anchorX; sc[0].y = anchorY;
      const seg = 2.5, wind = -this.facing * (limp ? 0.7 : (1.2 + Math.min(6, spd * 0.022)));
      const k = 1 - Math.exp(-(limp ? 8 : 22) * dt);
      for (let i = 1; i < sc.length; i++) {
        const p = sc[i], prev = sc[i - 1];
        const wob = Math.sin(this.t * 5.2 - i * 0.9) * 0.55 + Math.sin(this.t * 2.7 - i * 0.4) * 0.4;
        const wx = wind * (1.0 + i * 0.05) + Math.sin(this.t * 3 - i * 0.7) * 0.3;
        let tx = prev.x + wx;
        let ty = prev.y + (limp ? 1.3 : (this.dashT > 0 ? -0.3 : 0.55)) + wob * 0.2 + (this.vy < -100 ? 0.8 : this.vy > 200 ? -0.3 : 0);
        // keep segment length
        let dx = tx - prev.x, dy = ty - prev.y, d = Math.hypot(dx, dy) || 1;
        tx = prev.x + (dx / d) * seg; ty = prev.y + (dy / d) * seg;
        // ribbon rests on the floor instead of sinking through it
        if (ty > floorY) { ty = Math.max(prev.y, floorY); const hy = Math.sqrt(Math.max(0, seg * seg - (ty - prev.y) * (ty - prev.y))); tx = prev.x + (wx < 0 ? -1 : 1) * hy * 0.92; }
        p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
        dx = p.x - prev.x; dy = p.y - prev.y; d = Math.hypot(dx, dy) || 1;
        if (d > seg) { p.x = prev.x + (dx / d) * seg; p.y = prev.y + (dy / d) * seg; }
        if (p.y > floorY) p.y = floorY;
      }
    }
    updateGhosts(dt) {
      for (let i = this.ghosts.length - 1; i >= 0; i--) { const g = this.ghosts[i]; g.life -= dt; if (g.life <= 0) this.ghosts.splice(i, 1); }
    }

    draw(ctx, t) {
      // dash afterimages
      for (let i = 0; i < this.ghosts.length; i++) {
        const g = this.ghosts[i], a = (g.life / g.max) * 0.42;
        if (a <= 0.01) continue;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        const gr = ctx.createRadialGradient(g.x, g.y - 20, 2, g.x, g.y - 20, 36);
        gr.addColorStop(0, 'rgba(120,200,255,.85)'); gr.addColorStop(0.5, 'rgba(60,140,255,.35)'); gr.addColorStop(1, 'rgba(60,140,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(g.x, g.y - 20, 32, 25, 0, 0, Math.PI * 2); ctx.fill();
        // stretched blue-white afterimage of the dashing wanderer
        const fd = g.facing || 1;
        ctx.fillStyle = 'rgba(200,240,255,.55)'; ctx.beginPath(); ctx.ellipse(g.x - fd * 2, g.y - 25.5, 11.5, 10.2, fd * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(143,230,255,.5)'; ctx.beginPath(); ctx.ellipse(g.x - fd * 11, g.y - 14, 17, 4.4, fd * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(g.x - fd * 46 - 14, g.y - 26, 26, 1.8); ctx.fillRect(g.x - fd * 34 - 10, g.y - 15, 20, 1.5);
        ctx.restore();
      }
      // spawn glow
      if (this.spawnT > 0) {
        const k = 1 - this.spawnT / 0.6;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 0.6 - k * 0.6); ctx.strokeStyle = '#ffe3a1'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(this.x, this.y - 20, 14 + k * 46, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      TLE.Sprites.wren(ctx, this, t);
    }
  }
  TLE.Player = Player;
  TLE.PLAYER = { RUN, JUMP, DASH_SPD, DASH_DUR, DASH_CD, WAVE_COST, HEAVY_MULT };
})();
