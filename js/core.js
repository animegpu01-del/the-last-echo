/* The Last Echo — core utilities, input, view, particles, camera */
(function () {
  'use strict';
  const TLE = (window.TLE = window.TLE || {});
  TLE.W = 960; TLE.H = 540; TLE.TS = 32;

  const TAU = Math.PI * 2;
  const util = (TLE.util = {
    TAU,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    invLerp: (a, b, v) => (v - a) / (b - a),
    damp: (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)),
    approach: (v, t, d) => (v < t ? Math.min(v + d, t) : v > t ? Math.max(v - d, t) : t),
    rand: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
    randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    choice: (arr) => arr[(Math.random() * arr.length) | 0],
    chance: (p) => Math.random() < p,
    sign: (v) => (v < 0 ? -1 : v > 0 ? 1 : 0),
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    overlap: (x1, y1, w1, h1, x2, y2, w2, h2) => x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2,
    easeOut: (t) => 1 - (1 - t) * (1 - t),
    easeIn: (t) => t * t,
    easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    smooth: (t) => t * t * (3 - 2 * t),
    easeOutBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    wrap: (v, m) => ((v % m) + m) % m,
    fmtTime: (s) => {
      s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
      return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
    },
    hexA: (hex, a) => {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    },
    mixHex: (h1, h2, t) => {
      const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
      const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
      const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
      const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
      return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
    },
  });
  TLE.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  TLE.hash = function (x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + (s | 0) * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  // ---------------- Storage (with in-memory fallback) ----------------
  const PREFIX = 'tle_';
  const mem = {};
  TLE.Storage = {
    get(k, d) {
      try { const s = localStorage.getItem(PREFIX + k); if (s != null) return JSON.parse(s); } catch (e) { /* ignore */ }
      return k in mem ? mem[k] : d;
    },
    set(k, v) {
      mem[k] = v;
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; }
    },
    del(k) {
      delete mem[k];
      try { localStorage.removeItem(PREFIX + k); } catch (e) { /* ignore */ }
    },
  };

  // ---------------- Input ----------------
  const Input = (TLE.Input = {
    keys: Object.create(null), state: {}, prev: {}, pressedSet: {}, releasedSet: {},
    virtual: {}, virtualDown: {}, touchUsed: false,
    mouse: { x: -1, y: -1, down: false, clicked: false, rclicked: false, wheel: 0, inside: false },
    map: {
      left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
      jump: ['Space', 'KeyZ'], attack: ['KeyJ', 'KeyX'], dash: ['ShiftLeft', 'ShiftRight', 'KeyC'],
      spell: ['KeyK', 'KeyL', 'KeyV'], mend: ['KeyE'], interact: ['KeyE', 'KeyF'],
      pause: ['Escape', 'KeyP'], map: ['Tab', 'KeyM'], confirm: ['Enter', 'Space', 'KeyZ', 'KeyJ'],
      cancel: ['Escape', 'Backspace', 'KeyX'], menuLeft: ['ArrowLeft', 'KeyA'], menuRight: ['ArrowRight', 'KeyD'],
    },
    init(canvas) {
      const block = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace', 'Slash', 'Quote']);
      window.addEventListener('keydown', (e) => {
        if (this.captureAction) { e.preventDefault(); Input.capturedCode = e.code; Input.captureAction = null; return; }
        if (block.has(e.code)) e.preventDefault();
        if (e.repeat) return;
        this.keys[e.code] = true;
        TLE.Audio && TLE.Audio.unlock && TLE.Audio.unlock();
      });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
      window.addEventListener('blur', () => { this.keys = Object.create(null); for (const k in this.virtual) this.virtual[k] = false; this.mouse.down = false; });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      const pos = (e) => TLE.View.toLogical(e.clientX, e.clientY);
      canvas.addEventListener('pointermove', (e) => { const p = pos(e); this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.inside = true; });
      canvas.addEventListener('pointerleave', () => { this.mouse.inside = false; });
      canvas.addEventListener('pointerdown', (e) => {
        const p = pos(e); this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.inside = true;
        if (e.pointerType === 'touch') { this.touchUsed = true; }
        if (e.button === 0) { this.mouse.down = true; this.mouse.clicked = true; }
        else if (e.button === 2) { this.mouse.rclicked = true; }
        TLE.Audio && TLE.Audio.unlock && TLE.Audio.unlock();
        e.preventDefault();
      });
      window.addEventListener('pointerup', (e) => { if (e.button === 0 || e.pointerType === 'touch') this.mouse.down = false; });
      window.addEventListener('pointercancel', () => { this.mouse.down = false; });
      canvas.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    },
    setVirtual(action, down) {
      this.virtual[action] = !!down;
      if (down) { this.touchUsed = true; this.virtualDown[action] = true; }
    },
    update() {
      const acts = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'spell', 'mend', 'interact', 'pause', 'map', 'confirm', 'cancel', 'menuLeft', 'menuRight'];
      for (const a of acts) {
        const was = !!this.prev[a];
        let now = !!this.virtual[a];
        if (!now) { const codes = this.map[a]; for (let i = 0; i < codes.length; i++) if (this.keys[codes[i]]) { now = true; break; } }
        this.state[a] = now;
        if (now && !was) this.pressedSet[a] = true;
        if (!now && was) this.releasedSet[a] = true;
      }
    },
    endFrame() {
      for (const a in this.state) { this.prev[a] = this.state[a]; }
      this.pressedSet = {}; this.releasedSet = {};
      this.mouse.clicked = false; this.mouse.rclicked = false; this.mouse.wheel = 0;
    },
    down(a) { return !!this.state[a]; },
    pressed(a) { return !!this.pressedSet[a]; },
    released(a) { return !!this.releasedSet[a]; },
    anyPressed() { for (const k in this.pressedSet) if (this.pressedSet[k]) return true; return false; },
    releaseAllVirtual() { for (const k in this.virtual) this.virtual[k] = false; },
    captureAction: null, capturedCode: null,
    // Remap one action to a single primary key (stored in settings.bindings, applied on load).
    rebind(action, code) {
      if (!code) return;
      const s = TLE.settings; s.bindings = s.bindings || {};
      s.bindings[action] = code;
      this.map[action] = [code];
      if (action === 'dash') this.map.dash = [code, 'ShiftLeft', 'ShiftRight'];
      if (action === 'confirm') this.map.confirm = [code, 'Enter'];
      TLE.saveSettings();
    },
    applyBindings() {
      const b = TLE.settings && TLE.settings.bindings; if (!b) return;
      for (const a in b) { if (this.map[a]) { this.map[a] = [b[a]]; if (a === 'dash') this.map.dash = [b[a], 'ShiftLeft', 'ShiftRight']; if (a === 'confirm') this.map.confirm = [b[a], 'Enter']; } }
    },
    keyLabel(code) {
      if (!code) return '—';
      return code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'Shift')
        .replace('Space', 'Space').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→')
        .replace('Escape', 'Esc').replace('Backspace', '⌫');
    },
  });
  // Fullscreen: edge-to-edge play (with landscape lock on mobile when the browser allows it).
  TLE.toggleFullscreen = function () {
    const el = document.documentElement;
    const done = () => {
      try {
        const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (document.fullscreenElement && coarse && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      } catch (e) { /* orientation lock is best-effort */ }
      setTimeout(() => TLE.View.resize(), 180);
    };
    try {
      if (document.fullscreenElement) { document.exitFullscreen().then(done).catch(done); }
      else if (el.requestFullscreen) { el.requestFullscreen({ navigationUI: 'hide' }).then(done).catch(() => { el.requestFullscreen().then(done).catch(done); }); }
      else if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); done(); }
    } catch (e) { /* fullscreen unsupported — the game still fills its window */ }
  };

  // ---------------- View ----------------
  const View = (TLE.View = {
    scale: 1, rect: { x: 0, y: 0, w: 960, h: 540 }, canvas: null,
    init(canvas) {
      this.canvas = canvas;
      const onResize = () => this.resize();
      window.addEventListener('resize', onResize);
      window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
      if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
      document.addEventListener('fullscreenchange', onResize);
      this.resize();
    },
    resize() {
      const vv = window.visualViewport;
      const vw = (vv && vv.width) || window.innerWidth || document.documentElement.clientWidth;
      const vh = (vv && vv.height) || window.innerHeight || document.documentElement.clientHeight;
      // Fit the whole 960x540 world inside the screen (never stretched/cropped); the stage
      // background matches the canvas edge color so the playfield reads edge-to-edge.
      const s = Math.min(vw / TLE.W, vh / TLE.H);
      const w = Math.max(1, Math.floor(TLE.W * s)), h = Math.max(1, Math.floor(TLE.H * s));
      const x = Math.floor((vw - w) / 2), y = Math.floor((vh - h) / 2);
      const c = this.canvas;
      c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.left = x + 'px'; c.style.top = y + 'px';
      this.scale = s; this.rect = { x, y, w, h };
    },
    toLogical(cx, cy) {
      const r = this.rect, v = this.canvas && this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : r;
      return { x: ((cx - v.left) / v.width) * TLE.W, y: ((cy - v.top) / v.height) * TLE.H };
    },
  });

  // ---------------- Particles ----------------
  class Particles {
    constructor() { this.list = []; }
    add(p) {
      if (this.list.length > 720) this.list.splice(0, 40);
      p.t = 0; p.max = p.life; p.rot = p.rot || 0; p.vr = p.vr || 0;
      p.vx = p.vx || 0; p.vy = p.vy || 0; p.grav = p.grav || 0; p.drag = p.drag || 0;
      this.list.push(p); return p;
    }
    burst(x, y, n, o = {}) {
      for (let i = 0; i < n; i++) {
        const ang = o.ang !== undefined ? o.ang + (Math.random() - 0.5) * (o.spread !== undefined ? o.spread : 0) : Math.random() * TAU;
        const sp = util.rand(o.spMin !== undefined ? o.spMin : 40, o.spMax !== undefined ? o.spMax : 220) * (o.speed || 1);
        this.add({
          x: x + (Math.random() - 0.5) * (o.jx || 0), y: y + (Math.random() - 0.5) * (o.jy || 0),
          vx: Math.cos(ang) * sp + (o.vx || 0), vy: Math.sin(ang) * sp + (o.vy || 0),
          life: util.rand(o.lifeMin || 0.3, o.lifeMax || 0.8),
          size: util.rand(o.sizeMin || 2, o.sizeMax || 5), color: Array.isArray(o.color) ? util.choice(o.color) : (o.color || '#ffffff'),
          type: o.type || 'dot', grav: o.grav || 0, drag: o.drag || 0, add: o.add !== false, alpha: o.alpha !== undefined ? o.alpha : 1,
          rot: Math.random() * TAU, vr: util.rand(-6, 6), text: o.text, font: o.font, fadeIn: o.fadeIn,
        });
      }
    }
    ring(x, y, r, color, o = {}) {
      return this.add({ x, y, life: o.life || 0.35, size: r, color, type: 'ring', add: o.add !== false, alpha: o.alpha !== undefined ? o.alpha : 0.8, lw: o.lw || 3, grow: o.grow !== undefined ? o.grow : 1 });
    }
    update(dt) {
      const l = this.list;
      for (let i = l.length - 1; i >= 0; i--) {
        const p = l[i]; p.t += dt;
        if (p.t >= p.max) { l[i] = l[l.length - 1]; l.pop(); continue; }
        p.vy += p.grav * dt;
        if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
    }
    draw(ctx) {
      const l = this.list;
      for (let i = 0; i < l.length; i++) {
        const p = l[i]; const k = p.t / p.max;
        let a = p.alpha !== undefined ? p.alpha : 1;
        a *= p.fadeIn ? Math.min(1, k / p.fadeIn) : Math.min(1, k / 0.08);
        a *= Math.min(1, (1 - k) / (p.fadeOut || 0.45));
        if (a <= 0.004) continue;
        ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
        if (p.type === 'dot') {
          ctx.globalAlpha = a * 0.28; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.9 - k * 0.5), 0, TAU); ctx.fill();
          ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.55), 0, TAU); ctx.fill();
        } else if (p.type === 'spark') {
          const len = p.len || 0.03;
          ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(0.6, p.size * (1 - k * 0.6)); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len); ctx.stroke();
        } else if (p.type === 'ring') {
          const rr = Math.max(0.5, p.size * (p.grow ? Math.pow(k, 0.6) : 1));
          ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = p.lw * (1 - k * 0.7);
          ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke();
        } else if (p.type === 'glow') {
          const r = p.size * (1 - k * 0.35);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, util.hexA(p.color, 0.9)); g.addColorStop(0.4, util.hexA(p.color, 0.35)); g.addColorStop(1, util.hexA(p.color, 0));
          ctx.globalAlpha = a; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, p.squash || 1); ctx.translate(-p.x, -p.y);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.restore();
        } else if (p.type === 'shard') {
          ctx.globalAlpha = a; ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          const s = p.size * (1 - k * 0.4);
          ctx.beginPath(); ctx.moveTo(0, -s * 1.4); ctx.lineTo(s * 0.8, s * 0.7); ctx.lineTo(-s * 0.8, s * 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
        } else if (p.type === 'smoke') {
          const r = p.size * (0.6 + k * 1.6);
          ctx.globalAlpha = a * 0.5; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
        } else if (p.type === 'leaf') {
          ctx.globalAlpha = a; ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + Math.sin(p.t * 5 + p.size) * 0.6);
          ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.55, 0, 0, TAU); ctx.fill(); ctx.restore();
        } else if (p.type === 'text') {
          ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.font = p.font || 'bold 15px Georgia, serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 3; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
  TLE.Particles = Particles;

  // ---------------- Camera ----------------
  class Camera {
    constructor() { this.x = 0; this.y = 0; this.shake = 0; this.shakeDur = 0; this.ox = 0; this.oy = 0; this.tx = 0; this.ty = 0; this.focus = null; }
    addShake(mag, dur = 0.3) {
      if (TLE.settings && TLE.settings.shake === false) return;
      if (mag >= this.shake) { this.shake = mag; this.shakeDur = dur; this.shakeT = dur; }
    }
    follow(x, y, lookX, room, dt, snap) {
      const rw = room.w * TLE.TS, rh = room.h * TLE.TS;
      let tx = x + lookX - TLE.W / 2, ty = y - TLE.H * 0.56;
      tx = rw <= TLE.W ? (rw - TLE.W) / 2 : util.clamp(tx, 0, rw - TLE.W);
      ty = rh <= TLE.H ? (rh - TLE.H) / 2 : util.clamp(ty, 0, rh - TLE.H);
      if (snap) { this.x = tx; this.y = ty; } else {
        this.x = util.damp(this.x, tx, 6.5, dt); this.y = util.damp(this.y, ty, 4.8, dt);
      }
      this.tx = tx; this.ty = ty;
    }
    update(dt) {
      if (this.shakeT > 0) {
        this.shakeT -= dt;
        const m = this.shake * Math.max(0, this.shakeT / this.shakeDur);
        this.ox = util.rand(-m, m); this.oy = util.rand(-m, m);
        if (this.shakeT <= 0) { this.shake = 0; this.ox = this.oy = 0; }
      } else { this.ox = this.oy = 0; }
    }
  }
  TLE.Camera = Camera;

  // ---------------- Settings ----------------
  TLE.settings = Object.assign({ music: 0.7, sfx: 0.8, shake: true, touch: 'auto', flash: true, device: null, touchSize: 'm', touchOpacity: 0.9, bindings: {} }, TLE.Storage.get('settings', {}));
  TLE.saveSettings = function () { TLE.Storage.set('settings', TLE.settings); };
  Input.applyBindings();
})();
