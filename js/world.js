/* The Last Echo — world model: zones, tile parsing, physics helpers */
(function () {
  'use strict';
  const TLE = window.TLE;
  const TS = 32;
  TLE.TILE = { EMPTY: 0, SOLID: 1, PLAT: 2, SPIKE: 3, LAVA: 4, WATER: 5, VEIL: 6, CRACKED: 7 };
  const CHAR_TILE = { '#': 1, '-': 2, '^': 3, 'L': 4, '~': 5, 'V': 6, 'X': 7 };
  TLE.CHAR_TILE = CHAR_TILE;

  TLE.ZONES = {
    vault: {
      name: 'The Forgotten Sanctuary', music: 'vault', ambient: 'dust', dark: 0.34,
      pal: { skyTop: '#070c18', skyBot: '#1a2438', far: '#101a2d', mid: '#17243b', rock: '#3b4257', rockDk: '#20263a', rockLt: '#5d6684', edge: '#0b0f1b', top: '#6f8a84', topLt: '#a4c2b4', accent: '#f4c36a', glow: '#ffd98a', fog: '#0c1322', water: '#274a63', waterLt: '#6fc3d9', deco: 'lantern' },
    },
    grove: {
      name: 'The Whispering Forest', music: 'grove', ambient: 'spore', dark: 0.26,
      pal: { skyTop: '#04141a', skyBot: '#0c3038', far: '#082830', mid: '#0c3a3c', rock: '#1f4a4a', rockDk: '#0f2a2e', rockLt: '#3a7470', edge: '#06161a', top: '#4fd1a5', topLt: '#b6f7d9', accent: '#ffd36e', glow: '#7dffd0', fog: '#071e26', water: '#12414f', waterLt: '#7cf5e3', deco: 'mushroom' },
    },
    forge: {
      name: 'The Ashen Foundry', music: 'forge', ambient: 'ember', dark: 0.32,
      pal: { skyTop: '#120608', skyBot: '#3a1410', far: '#1e0c0c', mid: '#2a1210', rock: '#4a2a28', rockDk: '#2a1516', rockLt: '#7a4a3e', edge: '#120809', top: '#ff8a3c', topLt: '#ffd27a', accent: '#ffb347', glow: '#ff7a30', fog: '#200a0a', water: '#ff5a1f', waterLt: '#ffe07a', deco: 'gear' },
    },
    tarn: {
      name: 'The Drowned Kingdom', music: 'tarn', ambient: 'bubble', dark: 0.3,
      pal: { skyTop: '#060a1e', skyBot: '#152050', far: '#0b1236', mid: '#111b4a', rock: '#2e3a72', rockDk: '#181f46', rockLt: '#5466b0', edge: '#080c20', top: '#7fe3ff', topLt: '#d6f6ff', accent: '#b58cff', glow: '#8fe6ff', fog: '#0a1230', water: '#1c3a8c', waterLt: '#9fe8ff', deco: 'crystal' },
    },
    belfry: {
      name: 'The Black Citadel', music: 'belfry', ambient: 'ash', dark: 0.4,
      pal: { skyTop: '#0a0618', skyBot: '#241640', far: '#150e2e', mid: '#1e1440', rock: '#3c3260', rockDk: '#1f1838', rockLt: '#6b5aa0', edge: '#0c0818', top: '#c9a24a', topLt: '#ffe6a3', accent: '#e7c15a', glow: '#b68cff', fog: '#120c28', water: '#3a2a7a', waterLt: '#c9b3ff', deco: 'bell' },
    },
  };

  // Ability / charm / item metadata lives here so UI, shops and pickups agree.
  TLE.ABILITIES = {
    dash: { name: 'Echo Step', icon: 'dash', color: '#ffd36e', short: 'Ripple dash — untouchable, crosses Veils', desc: 'Press Dash to streak forward as a ripple of light. Briefly untouchable, and able to pass through Gloam Veils.' },
    breaker: { name: 'Bellbreaker', icon: 'breaker', color: '#ff8a4a', short: 'Hold Strike, release — shatters cracked stone', desc: 'Hold Strike to gather resonance, then release for a shattering heavy blow that breaks cracked stone.' },
    wave: { name: 'Echo Pulse', icon: 'wave', color: '#8fe6ff', short: '25 Echo — a piercing pulse of blue force', desc: 'Spend 25 Echo to loose an Echo Pulse — a piercing crescent of blue light — in the direction you face.' },
    djump: { name: 'Tidecall', icon: 'djump', color: '#b7f5ff', short: 'Press Jump in mid-air — a second leap', desc: 'Press Jump in mid-air to ride a rising tide — a second leap.' },
  };
  TLE.CHARMS = {
    ember: { name: 'Emberheart Locket', color: '#ff9a5a', desc: 'Strikes carry the old forge-fire: +25% sword damage.', price: 100 },
    hearth: { name: 'Hearthstone', color: '#ffd36e', desc: 'A warm coal that beats like a heart: +1 Resonance pip while worn.' },
    moss: { name: 'Mossweave Knot', color: '#7dffd0', desc: 'Mend costs 25 Echo instead of 33, and channels 35% faster.' },
    thistle: { name: 'Thistleward Charm', color: '#c9b3ff', desc: 'Each blow gathers 60% more Echo.' },
    wayfarer: { name: "Wayfarer's Prism", color: '#8fe6ff', desc: 'Echo Step recharges faster, and slicing through foes with it deals damage.' },
  };
  TLE.RELICS = [
    { id: 'relic_grove', room: 'grove_shaft', name: 'Verdant Relic' },
    { id: 'relic_tarn', room: 'tarn_side', name: 'Tarnlight Relic' },
    { id: 'relic_vault', room: 'echo_vault', name: 'Vaultheart Relic' },
  ];
  TLE.KEEPSAKES = [
    { id: 'keep_lirra', name: 'Lirra’s Star-Chart' },
    { id: 'keep_brann', name: 'Brann’s First Bell' },
    { id: 'keep_sable', name: 'Sable’s Inkstone' },
  ];

  TLE.parseRoom = function (def) {
    const rows = def.grid.slice();
    let w = 0; for (const r of rows) if (r.length > w) w = r.length;
    const h = rows.length;
    const tiles = [];
    const room = {
      id: def.id, name: def.name, zone: def.zone, w, h, tiles, def,
      spawns: {}, enemies: [], lumens: [], benches: [], objects: [], exits: def.exits || [],
      boss: def.boss || null, bossRect: def.bossRect || null, bossSpawn: def.bossSpawn || null,
      mapPos: def.mapPos || [0, 0], weather: def.weather || null, echoTint: def.echoTint || null,
    };
    for (let y = 0; y < h; y++) {
      const line = rows[y]; const row = new Uint8Array(w);
      for (let x = 0; x < w; x++) {
        const ch = x < line.length ? line[x] : '.';
        if (CHAR_TILE[ch] !== undefined) { row[x] = CHAR_TILE[ch]; continue; }
        row[x] = 0;
        if (ch === '@') room.spawns.default = { x: (x + 0.5) * TS, y: (y + 1) * TS };
        else if (ch >= 'a' && ch <= 'e') room.spawns[ch] = { x: (x + 0.5) * TS, y: (y + 1) * TS };
        else if (ch === 'B') room.benches.push({ x: (x + 0.5) * TS, y: (y + 1) * TS });
        else if (ch === '+') room.objects.push({ t: 'pickup', kind: 'relic', id: 'auto', x: x + 0.5, y: y + 1 });
        else if (ch === 'o') room.lumens.push({ x: (x + 0.5) * TS, y: (y + 0.5) * TS });
        else if (ch === 'C') room.enemies.push({ kind: 'crawler', x: (x + 0.5) * TS, y: (y + 1) * TS });
        else if (ch === 'D') room.enemies.push({ kind: 'drimmer', x: (x + 0.5) * TS, y: (y + 0.5) * TS });
        else if (ch === 'F') room.enemies.push({ kind: 'flyer', x: (x + 0.5) * TS, y: (y + 0.5) * TS });
        else if (ch === 'W') room.enemies.push({ kind: 'warden', x: (x + 0.5) * TS, y: (y + 1) * TS });
        else if (ch === 'T') room.enemies.push({ kind: 'turret', x: (x + 0.5) * TS, y: (y + 1) * TS });
        else if (ch === 'I') room.enemies.push({ kind: 'wisp', x: (x + 0.5) * TS, y: (y + 0.5) * TS });
      }
      tiles.push(row);
    }
    // Containment: empty border tiles become solid wall. (Cracked/veil borders stay interactive.)
    for (let x = 0; x < w; x++) {
      if (tiles[0][x] === 0) tiles[0][x] = 1;
      if (tiles[h - 1][x] === 0) tiles[h - 1][x] = 1;
    }
    for (let y = 0; y < h; y++) {
      if (tiles[y][0] === 0) tiles[y][0] = 1;
      if (tiles[y][w - 1] === 0) tiles[y][w - 1] = 1;
    }
    for (const o of def.objects || []) room.objects.push(Object.assign({}, o));
    for (const b of def.benches || []) room.benches.push({ x: b[0], y: b[1] });
    if (!room.spawns.default) room.spawns.default = room.spawns.a || room.spawns[Object.keys(room.spawns)[0]] || { x: 64, y: 64 };
    return room;
  };

  TLE.roomTile = function (room, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return 1;
    return room.tiles[ty][tx];
  };
  TLE.tileSolid = function (room, tx, ty, broken) {
    if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return true;
    const c = room.tiles[ty][tx];
    if (c === 1) return true;
    if (c === 7) return !(broken && broken[room.id + ':' + tx + ',' + ty]);
    if (c === 6) return true;
    return false;
  };

  /* Generic AABB body movement. body = {x (center), y (feet), w, h, vx, vy}. Returns body with flags. */
  TLE.moveBody = function (room, b, dt, broken, opt) {
    opt = opt || {};
    const hw = b.w / 2, hh = b.h, T = TS;
    const tile = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return 1;
      const c = room.tiles[ty][tx];
      if (c === 1) return 1;
      if (c === 7) return broken && broken[room.id + ':' + tx + ',' + ty] ? 0 : 1;
      if (c === 6) return opt.passVeil ? 0 : 1;
      return 0;
    };
    b.onGround = false; b.hitWall = 0; b.hitCeil = false; b.onPlat = false;
    // ---- horizontal ----
    b.x += b.vx * dt;
    if (b.vx !== 0) {
      const dir = b.vx > 0 ? 1 : -1;
      const tx = Math.floor((b.x + dir * hw) / T);
      const y0 = Math.floor((b.y - hh + 0.01) / T), y1 = Math.floor((b.y - 0.01) / T);
      let blocked = false;
      for (let ty = y0; ty <= y1; ty++) if (tile(tx, ty) === 1) { blocked = true; break; }
      if (blocked) {
        b.x = dir > 0 ? tx * T - hw - 0.001 : (tx + 1) * T + hw + 0.001;
        b.hitWall = dir;
        if (!opt.keepVx) b.vx = 0;
        if (!opt.keepVx && !opt.fly) b.vy = Math.min(b.vy, opt.wallSlide ? 110 : b.vy);
      }
    }
    // ---- vertical ----
    const prevY = b.y;
    b.vy += (opt.grav !== undefined ? opt.grav : 1900) * dt;
    if (b.vy > (opt.maxFall || 900)) b.vy = opt.maxFall || 900;
    b.y += b.vy * dt;
    const x0 = Math.floor((b.x - hw + 0.001) / T), x1 = Math.floor((b.x + hw - 0.001) / T);
    if (b.vy >= 0) {
      const ty = Math.floor((b.y - 0.001) / T);
      let landed = false, landY = 0, plat = false;
      for (let tx = x0; tx <= x1; tx++) {
        const c = tile(tx, ty);
        if (c === 1) { landed = true; landY = ty * T; break; }
        const raw = TLE.roomTile(room, tx, ty);
        if (raw === 2 && !opt.dropThrough && prevY <= ty * T + 0.6) {
          if (!landed) { landed = true; landY = ty * T; plat = true; }
        }
      }
      if (landed && b.y >= landY) { b.y = landY; b.vy = 0; b.onGround = true; b.onPlat = plat; }
    } else {
      const ty = Math.floor((b.y - hh + 0.001) / T);
      for (let tx = x0; tx <= x1; tx++) if (tile(tx, ty) === 1) {
        b.y = (ty + 1) * T + hh + 0.001; b.vy = 0; b.hitCeil = true; break;
      }
    }
    return b;
  };
})();
