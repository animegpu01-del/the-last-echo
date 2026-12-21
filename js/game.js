/* The Last Echo — game state, saves, room loading, progression, shop, dialogue, touch wiring */
(function () {
  'use strict';
  const TLE = window.TLE, U = TLE.util, I = TLE.Input;
  TLE.createBoss = function (key, game) { const C = TLE.BossClasses[key]; return C ? new C(game) : null; };

  const G = (TLE.Game = {
    state: 'title', t: 0, roomId: null, room: null, player: null, boss: null, enemies: [], projectiles: [], lumens: [], pickups: [], npcs: [], tablets: [], benches: [], objects: [],
    cam: null, particles: null, ui: null, save: null, _rooms: {}, trans: null, fade: 1, flash: 0, hitStop: 0,
    fightActive: false, fightPending: false, fightEnding: null, deathT: 0, roomT: 0, near: null, respawning: false, ambientT: 0, introQueue: false, godMode: false, frameCount: 0,

    init() {
      this.canvas = document.getElementById('game'); this.ctx = this.canvas.getContext('2d');
      TLE.View.init(this.canvas); TLE.Input.init(this.canvas); TLE.Audio.init();
      TLE.Audio.setVolumes(TLE.settings.music, TLE.settings.sfx);
      this.cam = new TLE.Camera(); this.particles = new TLE.Particles(); this.ui = new TLE.UI(this);
      this.save = this.newSave(0);
      this.bindTouch();
      this.applyTouchMode();
      // First screen: the player chooses PC or Mobile (remembered; switchable any time in Settings).
      if (!TLE.settings.device) this.ui.openDeviceSelect(); else this.ui.openTitle();
      const boot = document.getElementById('boot'); if (boot) boot.classList.add('hide');
      window.__TLE = TLE; TLE.game = this;
      this._last = performance.now(); this._acc = 0;
      requestAnimationFrame((n) => this.frame(n));
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing' && this.ui && !this.ui.dialogueActive && !this.player.dead) this.ui.openPause(); });
    },

    // ---------------- save data ----------------
    newSave(slot) {
      return { v: 1, slot: slot, playtime: 0, room: 'vault_awake', bench: null, maxHp: 5, hp: 5, maxEcho: 100, echo: 20, lumens: 0,
        abilities: { dash: false, breaker: false, wave: false, djump: false }, upgrades: { edge: 0 }, charms: [], equip: [], relics: [], keepsakes: [],
        flags: {}, visited: {}, cracked: {}, stats: { deaths: 0, kills: 0, bosses: 0 }, completed: false };
    },
    ensureSave(s) {
      const d = this.newSave(s && s.slot || 0); if (!s || typeof s !== 'object') return d;
      const out = Object.assign(d, s);
      out.abilities = Object.assign({ dash: false, breaker: false, wave: false, djump: false }, s.abilities || {});
      out.upgrades = Object.assign({ edge: 0 }, s.upgrades || {});
      out.stats = Object.assign({ deaths: 0, kills: 0, bosses: 0 }, s.stats || {});
      out.flags = s.flags || {}; out.visited = s.visited || {}; out.cracked = s.cracked || {};
      out.charms = s.charms || []; out.equip = s.equip || []; out.relics = s.relics || []; out.keepsakes = s.keepsakes || [];
      if (!TLE.ROOM_DEFS[out.room]) out.room = 'vault_awake';
      return out;
    },
    saveGame() { if (!this.save) return; const sl = this.save.slot || 0; TLE.Storage.set('slot' + sl, this.save); TLE.Storage.set('lastSlot', sl); },
    maxHp() { const S = this.save, eq = S.equip || []; return 5 + ((S.relics || []).length) + (eq.indexOf('hearth') >= 0 ? 1 : 0); },
    applyCharms() { const m = this.maxHp(); if (this.save.hp > m) this.save.hp = m; if (this.save.hp < 1) this.save.hp = 1; },

    getRoom(id) { if (!this._rooms[id]) { const def = TLE.ROOM_DEFS[id]; if (!def) return null; this._rooms[id] = TLE.parseRoom(def); } return this._rooms[id]; },

    startNewGame(slot) {
      this.save = this.newSave(slot); this.player = null;
      this.state = 'playing'; this.introQueue = true; this.applyTouchMode();
      this.enterRoom('vault_awake', 'default');
      // Opening cinematic: Elyndra, Arden, the Black Knight — then the awakening.
      const beginPlay = () => {
        this.state = 'playing'; this.applyTouchMode();
        this.trans = { t: 1, phase: 'in', speed: 2.8, fn: null, done: () => {
          TLE.Audio.sfx('bell', { vol: 0.5, f: 196 });
          this.ui.say('', [
            'Cold stone beneath your back. Somewhere above, a bell hangs half-rung, waiting for an answer.',
            'You are the last echo of Elyndra. The Black Knight swallowed its memories, and the dark is still listening.',
            'Move with A / D or the arrow keys. Find the road east, little echo. Wake gently.'],
            () => { this.ui.toast('A / D — move   ·   Space — jump   ·   J — strike', '#ffe3a1'); this.ui.toast('E — interact / hold to mend   ·   Esc — pause', '#ffe3a1'); });
        } };
      };
      if (TLE.Cinematic) { this.state = 'cinematic'; TLE.Cinematic.start(this, beginPlay); }
      else beginPlay();
    },
    loadSlot(slot) {
      const raw = TLE.Storage.get('slot' + slot, null); if (!raw) { TLE.Audio.sfx('deny'); return; }
      this.save = this.ensureSave(raw); this.save.slot = slot; this.player = null;
      this.state = 'playing'; this.applyTouchMode();
      this.enterRoom(this.save.room, null, (this.save.bench && this.save.bench.spawn) ? { x: this.save.bench.spawn.x, y: this.save.bench.spawn.y } : {});
      this.trans = { t: 1, phase: 'in', speed: 2.8, fn: null, done: null };
    },
    resumeFromMenu() {
      if (this.state === 'playing') return;
      this.state = 'playing'; TLE.Audio.sfx('uiBack', { vol: 0.5 });
      if (this.player && this.player.dead) { /* respawn flow continues */ }
      this.applyTouchMode();
    },

    // ---------------- transitions & rooms ----------------
    transitionTo(fn, speed, done) { if (this.trans) return; this.trans = { t: 0, phase: 'out', fn, speed: speed || 3.4, done: done || null }; },
    enterRoom(roomId, spawnKey, opts) {
      opts = opts || {}; const S = this.save, room = this.getRoom(roomId); if (!room) return;
      this.room = room; this.roomId = roomId; this.roomT = 0;
      S.room = roomId; S.visited[roomId] = true;
      const sp = (opts.x !== undefined) ? { x: opts.x, y: opts.y } : (room.spawns[spawnKey] || room.spawns.default || room.spawns.a || { x: 96, y: 96 });
      if (!this.player) { this.spawnPoint = sp; this.player = new TLE.Player(this); }
      const p = this.player;
      p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0; p.onGround = true; p.onPlat = false; p.hurtT = 0; p.attackT = 0; p.attackActive = false; p.charging = false; p.chargeT = 0; p.mendHold = 0; p.dashT = 0; p.dashCd = 0; p.ghosts = []; p.spawnT = 0.6; p.waveCd = 0; p.inWater = false; p.jumpHeld = false; p.airJumps = 0; p.attackBuffer = 0;
      for (let i = 0; i < p.scarf.length; i++) { p.scarf[i].x = sp.x - p.facing * 4.6 - i * 2.5; p.scarf[i].y = sp.y - 20.2; }
      if (opts.revive || p.dead) p.revive(this);
      p.iframes = Math.max(p.iframes, 0.7); p.hpShown = S.hp;
      this.particles.list.length = 0; this.projectiles = [];
      // enemies
      this.enemies = [];
      room.enemies.forEach((e, idx) => { if (S.flags['dead:' + roomId + ':' + idx]) return; const en = TLE.createEnemy(e.kind, e.x, e.y); en.idx = idx; en.zone = room.zone; this.enemies.push(en); });
      // lumens
      this.lumens = [];
      room.lumens.forEach((l, i) => { if (!S.flags['lumen:' + roomId + ':' + i]) this.lumens.push({ x: l.x, y: l.y, kind: 'lumen', idx: i, seed: i * 1.3, collected: false }); });
      // objects
      this.npcs = []; this.tablets = []; this.benches = []; this.pickups = [];
      for (const b of room.benches) this.benches.push({ x: b.x, y: b.y, seed: b.x * 0.01 });
      for (const o of room.objects) {
        if (o.t === 'pickup') {
          let id = o.id;
          if (o.kind === 'relic' && (!id || id === 'auto')) { const cand = TLE.RELICS.find((r) => r.room === roomId && S.relics.indexOf(r.id) < 0) || TLE.RELICS.find((r) => S.relics.indexOf(r.id) < 0); id = cand ? cand.id : 'relic_grove'; }
          if (S.flags['pick:' + id]) continue; if (o.kind === 'relic' && S.relics.indexOf(id) >= 0) continue;
          this.pickups.push({ kind: o.kind, id, x: o.x * 32, y: o.y * 32, seed: o.x * 1.7 + o.y, collected: false });
        } else if (o.t === 'npc') this.npcs.push({ id: o.id, t: 'npc', x: o.x * 32, y: o.y * 32, seed: (o.x + o.y) * 0.7, facing: 1, marker: '…', zone: room.zone, anim: 'idle', animStart: 0 });
        else if (o.t === 'tablet') this.tablets.push({ id: o.id, t: 'tablet', x: o.x * 32, y: o.y * 32, title: o.title, lines: o.lines, seed: o.x });
      }
      // The Wise Elder arrives through a portal the first time each room is entered.
      for (const n of this.npcs) {
        if (n.id === 'elder' && !S.flags['elder_seen_' + roomId]) { S.flags['elder_seen_' + roomId] = 1; n.anim = 'portal'; n.animStart = this.t; }
      }
      this.rewardPickup(room);
      // boss
      this.boss = null; this.fightActive = false; this.fightEnding = null; this.fightPending = false; this.ui.bossLag = undefined;
      if (room.boss && !S.flags['boss_' + room.boss]) this.boss = TLE.createBoss(room.boss, this);
      this.near = null; this.nearBench = null; this.deathT = 0; this.respawning = false; this.hitStop = 0;
      this.exitArmed = true;
      for (const e of room.exits || []) {
        if (U.overlap(p.x - 9, p.y - 36, 18, 36, e.x * 32, e.y * 32, e.w * 32, e.h * 32)) { this.exitArmed = false; break; }
      }
      TLE.Audio.setMusic(TLE.ZONES[room.zone].music);
      this.cam.follow(p.x, p.y - 20, 0, room, 0, true);
      this.ui.areaTitle(room);
      this.saveGame();
    },

    restAtBench(b) {
      const S = this.save; S.bench = { room: this.roomId, spawn: { x: b.x, y: b.y } }; S.room = this.roomId;
      S.hp = this.maxHp(); S.echo = S.maxEcho; this.player.hpShown = S.hp; this.player.iframes = Math.max(this.player.iframes, 0.5);
      TLE.Audio.sfx('bell', { vol: 0.7, f: 262 });
      this.particles.ring(b.x, b.y - 40, 120, '#ffd98a', { life: 0.8, lw: 4, alpha: 0.8 });
      for (let i = 0; i < 20; i++) this.particles.add({ x: b.x + U.rand(-30, 30), y: b.y - 20 - U.rand(0, 20), vx: U.rand(-20, 20), vy: U.rand(-90, -30), life: U.rand(0.6, 1.3), size: U.rand(1.5, 3.5), color: '#ffe3a1', type: 'dot', add: true });
      this.saveGame();
      this.ui.toast('Rested — pips and Echo restored. The Lull Bell remembers you.', '#ffe3a1');
    },
    addLumens(n, x, y) {
      this.save.lumens = (this.save.lumens || 0) + n;
      this.particles.add({ x: x, y: y, vx: 0, vy: -42, life: 0.85, size: 1, color: '#ffe9a8', type: 'text', text: '+' + n, font: 'bold 15px Georgia, serif', add: false });
    },

    // ---------------- shop ----------------
    openShopUI() { this.ui.openShop(this.getShopItems()); },
    getShopItems() {
      const S = this.save, out = [];
      for (const id of ['ember', 'hearth']) { const ch = TLE.CHARMS[id]; out.push({ key: id, kind: 'charm', id, name: ch.name, desc: ch.desc, price: id === 'ember' ? 100 : 130, color: ch.color, owned: S.charms.indexOf(id) >= 0 }); }
      const lvl = S.upgrades.edge || 0, prices = [70, 130, 200];
      if (lvl < 3) out.push({ key: 'edge', kind: 'upgrade', id: 'edge', name: 'Resonant Edge ' + (lvl + 1), desc: 'Temper the silver blade: +4 strike damage (' + (10 + lvl * 4) + ' → ' + (14 + lvl * 4) + ').', price: prices[lvl], color: '#8fe6ff', level: lvl });
      else out.push({ key: 'edge', kind: 'upgrade', id: 'edge', name: 'Resonant Edge', desc: 'The silver blade hums at its keenest.', price: 0, color: '#8fe6ff', maxed: true });
      return out;
    },
    buyShopItem(it) {
      const S = this.save, ui = this.ui;
      if (it.owned) { TLE.Audio.sfx('deny'); ui.toast('You already carry that.', '#ffd36e'); return; }
      if (it.maxed) { TLE.Audio.sfx('deny'); ui.toast('Already mastered.', '#ffd36e'); return; }
      if ((S.lumens || 0) < it.price) { TLE.Audio.sfx('deny'); ui.toast('Not enough lumens.', '#ff9a9a'); return; }
      S.lumens -= it.price;
      if (it.kind === 'charm') { S.charms.push(it.id); ui.toast('Purchased ' + it.name + ' — equip it in the Satchel.', it.color); }
      else { S.upgrades.edge = (S.upgrades.edge || 0) + 1; ui.toast('Resonant Edge sharpened — strike damage ' + (10 + S.upgrades.edge * 4) + '.', '#ffb347'); }
      TLE.Audio.sfx('relic', { vol: 0.7 }); this.applyCharms(); this.saveGame();
      this.ui.shopItems = this.getShopItems(); if (this.ui.shopSel >= this.ui.shopItems.length) this.ui.shopSel = this.ui.shopItems.length - 1;
    },

    // ---------------- dialogue / NPCs ----------------
    npcMarker(n) {
      const S = this.save, f = S.flags;
      if (n.id === 'lirra') { const ks = S.keepsakes || [], ready = ['keep_lirra', 'keep_brann', 'keep_sable'].every((k) => ks.indexOf(k) >= 0); return (ready && !f.quest_done) ? '!' : '…'; }
      if (n.id === 'elder') return f['elder_' + (n.zone || 'vault') + '_met'] ? '…' : '!';
      return '…';
    },
    npcTalk(n) {
      const S = this.save, f = S.flags, ui = this.ui, id = n.id, ab = S.abilities;
      if (id === 'elder') {
        // ONE sage in five regional forms (appearance follows the room's kingdom).
        const zone = n.zone || this.room.zone;
        const key = 'elder_' + zone;
        const first = !f[key + '_met'];
        const LINES = {
          vault: ['Ah… Arden’s child. The orange cloth still burns true in the dark, does it not?', 'I keep the first lamp of the Forgotten Sanctuary. Elyndra is gone — but its roads remain. Walk them, and remember.'],
          grove: ['The Whispering Forest remembers every name it has ever shaded. Yours it whispers gently, little guardian.', 'What sleeps under the roots is old grief, not evil. Rest it — the trees will thank you in leaves.'],
          tarn: ['Mind the pools, child. The Drowned Kingdom drowned remembering — every reflection down there is a memory asking to be kept.', 'Something beneath Morrow’s court still holds Arden’s last note. Dive gently.'],
          forge: ['Hot work, cold ashes. Brann keeps the forge-fires as altars now — fire is a kind of memory too.', 'The Black Knight was forged in grief, child. Grief is a harder metal than iron.'],
          belfry: ['Do not pity him, child. Answer him. The Black Knight was Arden’s brother-in-arms before he was his killer.', 'When his bell finally rings whole — play softly. Even broken things deserve an ending in tune.'],
        };
        const AGAIN = {
          vault: 'The sanctuary routes still hum eastward, child. Follow the lamps.',
          grove: 'Listen for the roots’ dreaming — it guides you to the clearing.',
          tarn: 'The tide goes out and the memory stays. So it is with you.',
          forge: 'Keep your coals alive, little guardian. Fire remembers.',
          belfry: 'One stair at a time. The Citadel is listening for your step.',
        };
        let lines, anim;
        if (first) {
          f[key + '_met'] = 1;
          lines = LINES[zone] || LINES.vault;
          anim = zone === 'tarn' ? 'cast' : 'point';
          if (!f[key + '_gift']) {
            f[key + '_gift'] = 1;
            S.echo = Math.min(S.maxEcho, S.echo + 30);
          }
        } else if (S.hp <= 2) {
          anim = 'sad';
          lines = ['Oh, child… sit with me a moment. Wounds are only memories the body keeps too loudly.', 'Rest at the nearest Lull Bell, mend if you must — I will keep the lamp between us.'];
        } else {
          anim = 'think';
          f[key + '_n'] = (f[key + '_n'] || 0) + 1;
          lines = [AGAIN[zone] || AGAIN.vault];
          if (f[key + '_n'] >= 3) lines.push('Arden asked me, long ago, to watch for a child with an orange cloth. I have kept watching. Go well.');
        }
        n.anim = anim; n.animStart = this.t;
        ui.say('Wise Elder', lines, () => {
          n.anim = first ? 'gift' : 'wave'; n.animStart = this.t;
          if (first) { TLE.Audio.sfx('secret', { vol: 0.5 }); this.particles.ring(n.x, n.y - 34, 60, '#ffe3a1', { life: 0.7, lw: 3 }); ui.toast('The Elder’s blessing: +30 Echo', '#ffe3a1'); }
          this.saveGame();
        });
      } else if (id === 'tamsin') {
        let lines;
        if (!f.met_tamsin) { f.met_tamsin = true; lines = ['Another waking soul! Easy now, little echo. I am Tamsin — keeper of the lamps and this Lull Bell.', 'The Gloam swallowed the old songs, but not the roads. East lies Glimmergrove; its roots dream badly now. If you find its Gloamroot, put it gently to rest.', 'Rest at the bell whenever you tire — it will remember where you stood.']; }
        else {
          lines = [];
          if (!ab.dash) lines.push('Glimmergrove’s heart hides a trick of light — the Echo Step. Quiet the Gloamroot beyond the mapkeeper’s glade and it is yours.');
          else if (!ab.breaker) lines.push('With the Step you can cross the Gloam Veil in the Verdant Shaft. Beyond it wait the Cinderworks — find Brann. His Bellbreaker shatters cracked stone.');
          else if ((S.relics || []).indexOf('relic_vault') < 0) lines.push('That cracked floor beside my dais… I always pretended not to see it. Something hums beneath Hearthglow. A heavy blow might open the way.');
          else if (!ab.djump) lines.push('Mirror Tarn lies past Brann’s forge, through the cracked tunnel. Its drowned muse, Morrow, keeps the Tidecall — a second leap for the climb to the Belfry.');
          else if (!f.boss_vareth) lines.push('So you carry the Tidecall. Then only the Black Citadel remains. Climb, echo. Face the Black Knight who took Arden from you — and come back to tell me what the whole song sounds like.');
          else lines.push('Listen… do you hear it? The lamps are humming in tune again. You did that, little echo.');
          lines.push(f.met_tamsin > 1 ? 'Mind the pools in Mirror Tarn — they only splash, but they do slow a traveler down.' : 'If you see Lirra in Glimmergrove, tell her the lamps still burn.');
          f.met_tamsin = (f.met_tamsin || 1) + 1;
        }
        ui.say('Tamsin', lines);
      } else if (id === 'lirra') {
        const ks = S.keepsakes || [], need = ['keep_lirra', 'keep_brann', 'keep_sable'], have = need.filter((k) => ks.indexOf(k) >= 0);
        if (have.length === 3 && !f.quest_done) {
          ui.say('Lirra', ['My star-chart! And Brann’s first bell — and Sable’s inkstone! You truly walked every stair of Solmere.', 'Wait — stand still. I have finished the map of what we were. Take this prism; it remembers the shortcuts between echoes.', 'Whenever you dash, the world holds its breath for you a little longer.'], () => {
            f.quest_done = true; f.met_lirra = 1; if (S.charms.indexOf('wayfarer') < 0) S.charms.push('wayfarer');
            ui.showBanner("Wayfarer's Prism", 'CHARM RECEIVED — Lirra’s finished map', '#8fe6ff');
            TLE.Audio.sfx('relic'); this.particles.ring(this.player.x, this.player.y - 20, 90, '#8fe6ff', { life: 0.7, lw: 4 });
            this.particles.burst(this.player.x, this.player.y - 20, 26, { color: ['#8fe6ff', '#ffffff', '#ffd36e'], spMin: 60, spMax: 300, lifeMin: 0.3, lifeMax: 0.9, sizeMin: 2, sizeMax: 4.5, type: 'dot', drag: 1.2 });
            this.applyCharms(); this.saveGame(); ui.toast('Equip it in the Satchel — Esc → Satchel & Charms', '#8fe6ff');
          });
        } else if (!f.met_lirra) {
          f.met_lirra = 1;
          ui.say('Lirra', ['Oh! A traveler with a blade still singing — I had almost forgotten what one looked like. I am Lirra; I draw the maps that nobody walks anymore.', 'When the Choir fell, three keepsakes scattered: my star-chart, Brann’s first bell, and Sable’s inkstone. Bring all three home and I will finish the map of what we were.', 'My star-chart? I dropped it in the Shrine of Resonance, past Mirror Tarn. Brann keeps his bell somewhere in his own forge. And Sable’s inkstone went up with the Belfry stair.']);
        } else {
          const missing = [];
          if (need.indexOf('keep_lirra') < 0 || have.indexOf('keep_lirra') < 0) missing.push('My star-chart rests at the Shrine of Resonance, beyond Mirror Tarn — past the cracked tunnel in Brann’s forge.');
          if (have.indexOf('keep_brann') < 0) missing.push('Brann’s first bell sits in the upper corridor of his forge — he built the cracked tunnel around it and pretends not to miss it.');
          if (have.indexOf('keep_sable') < 0) missing.push('Sable’s inkstone was carried up to the Belfry stair. You will need a second leap to reach the alcove, I think.');
          missing.push('Keepsakes found: ' + have.length + ' of 3. The eastern road past my camp leads to the Gloamroot. It dreams badly — be careful.');
          ui.say('Lirra', missing);
        }
      } else if (id === 'brann') {
        let line = '“Back again? Coals are hot, prices are honest. Have a look.”';
        if (!f.met_brann) { f.met_brann = 1; line = '“Ha! A living echo, down in my forge. I am Brann — Bellwright of the old Choir, though the title outlived the choir.”'; }
        else if (S.charms.length > 0 && S.charms.indexOf('ember') >= 0) line = '“The Emberheart suits that blade. Now buy something else before the coals go grey.”';
        ui.say('Brann', [line], () => { this.openShopUI(); });
      } else if (id === 'sable') {
        if (!f.met_sable) { f.met_sable = 1; ui.say('Sable', ['The Tarn remembers rain, and I write down its remembering. Stay a moment; you are the first thing here that is not rain.', 'The king believed the Dissonance was a plague. It was a mirror. He silenced the kingdom, and the silence grew teeth.', 'His bell hangs above the Belfry still, half-rung. Only an echo may finish the note. Morrow guards the way; her kind is not cruel, only drowned.']); }
        else ui.say('Sable', ['“One fell deep and one fell far; one waits high where the bell-towers are.” That is the whole of prophecy, echo. The rest is climbing.', (S.keepsakes || []).indexOf('keep_sable') >= 0 ? 'You found my inkstone. My notes will outlive me now — and Lirra can finish her map.' : 'My inkstone went up to the Belfry stair, where the flyers roost. Take it to Lirra when you can.']);
      }
    },

    // ---------------- touch / mobile ----------------
    applyTouchMode() {
      const s = TLE.settings, coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && !window.matchMedia('(pointer: fine)').matches);
      if (I.touchUsed) this.touchSeen = true;
      // An explicit PC/Mobile choice always wins; 'auto' falls back to pointer detection.
      let show;
      if (s.device === 'mobile') show = true;
      else if (s.device === 'pc') show = false;
      else show = s.touch === 'on' || (s.touch === 'auto' && (coarse || this.touchSeen));
      document.body.classList.toggle('touch', !!show);
      document.body.classList.toggle('tsize-s', s.touchSize === 's');
      document.body.classList.toggle('tsize-l', s.touchSize === 'l');
      const tEl = document.getElementById('touch'); if (tEl) tEl.style.opacity = s.touchOpacity === undefined ? 0.9 : s.touchOpacity;
      document.body.classList.toggle('play', !!show && this.state === 'playing');
      const S = this.save || { abilities: {} }, dim = (id, v) => { const el = document.getElementById(id); if (el) el.classList.toggle('dim', !!v); };
      if (S.abilities) { dim('tb-dash', !S.abilities.dash); dim('tb-spell', !S.abilities.wave); dim('tb-mend', !(S.hp < this.maxHp() && (S.echo || 0) >= 25)); }
    },
    bindTouch() {
      const stick = document.getElementById('stick'), knob = document.getElementById('knob'), self = this;
      if (stick && knob) {
        let pid = null, cx = 0, cy = 0, R = 1;
        const setVec = (dx, dy) => {
          const len = Math.hypot(dx, dy), max = R; let k = len > max ? max / len : 1;
          const nx = dx * k, ny = dy * k;
          knob.style.transform = `translate(${nx}px, ${ny}px)`;
          const dz = 14;
          I.setVirtual('left', nx < -dz); I.setVirtual('right', nx > dz); I.setVirtual('up', ny < -dz); I.setVirtual('down', ny > dz);
        };
        const reset = () => { pid = null; knob.style.transform = 'translate(0px,0px)'; ['left', 'right', 'up', 'down'].forEach((a) => I.setVirtual(a, false)); };
        stick.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { stick.setPointerCapture(pid); } catch (er) {} const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.36; I.touchUsed = true; setVec(e.clientX - cx, e.clientY - cy); });
        stick.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; e.preventDefault(); setVec(e.clientX - cx, e.clientY - cy); });
        stick.addEventListener('pointerup', (e) => { if (e.pointerId === pid) reset(); });
        stick.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) reset(); });
      }
      document.querySelectorAll('.tbtn').forEach((btn) => {
        const act = btn.getAttribute('data-act');
        const on = (e) => { e.preventDefault(); e.stopPropagation(); I.touchUsed = true; try { btn.setPointerCapture(e.pointerId); } catch (er) {} I.setVirtual(act, true); btn.classList.add('on'); TLE.Audio.unlock && TLE.Audio.unlock(); };
        const off = (e) => { e.preventDefault(); I.setVirtual(act, false); btn.classList.remove('on'); };
        btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
      });
      const tp = document.getElementById('tpause');
      if (tp) tp.addEventListener('pointerdown', (e) => { e.preventDefault(); self.togglePauseTouch(); });
      this.touchSeen = false;
    },
    togglePauseTouch() {
      if (this.state === 'playing' && !this.ui.dialogueActive && this.player && !this.player.dead) this.ui.openPause();
      else if (this.state === 'pause') this.resumeFromMenu();
      else if (this.ui.dialogueActive) { /* let dialogue finish via tap on canvas */ }
    },

    // ================= MAIN LOOP =================
    frame(now) {
      requestAnimationFrame((n) => this.frame(n));
      let dt = (now - this._last) / 1000; this._last = now;
      if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
      I.update();
      this._acc += dt;
      const STEP = 1 / 60; let steps = 0;
      while (this._acc >= STEP && steps < 4) {
        this._acc -= STEP; steps++;
        this.update(STEP);
        if (steps === 1) { I.pressedSet = {}; I.mouse.clicked = false; I.mouse.rclicked = false; I.mouse.wheel = 0; }
      }
      if (steps >= 4) this._acc = 0;
      this.frameCount++;
      this.draw();
      I.endFrame();
    },

    update(dt) {
      this.t += dt;
      this._dlgBefore = this.ui.dialogueActive;
      const prevState = this.state;
      this.ui.update(dt);
      const cur = this.state;
      // Only advance the world if we were ALREADY playing before the UI update. If a menu just closed
      // on this frame (Esc/Enter/click), the same key press must not immediately re-open pause or a menu.
      if (cur === 'playing') { if (prevState === 'playing') this.updatePlaying(dt); return; }
      if (cur === 'pause' || cur === 'inventory' || cur === 'map' || cur === 'shop' || cur === 'settings' || cur === 'controls') {
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
      }
    },

    updatePlaying(dt) {
      const S = this.save, p = this.player, ui = this.ui, room = this.room;
      if (this.trans) {
        const tr = this.trans;
        if (tr.phase === 'out') { tr.t += dt * tr.speed; if (tr.t >= 1) { tr.t = 1; if (tr.fn) { const fn = tr.fn; tr.fn = null; fn(); } tr.phase = 'in'; } }
        else { tr.t -= dt * tr.speed; if (tr.t <= 0) { this.trans = null; if (tr.done) { const d = tr.done; tr.done = null; d(); } } }
        this.particles.update(dt); this.cam.update(dt);
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
        return;
      }
      if (ui.dialogueActive || (this._dlgBefore && !ui.dialogueActive)) {
        this.particles.update(dt); this.cam.update(dt); this.updateAmbient(dt);
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
        return;
      }
      if (!p.dead) {
        if (I.pressed('pause')) { ui.openPause(); return; }
        if (I.pressed('map')) { this.state = 'map'; ui.mapT = 0; ui.hot = []; TLE.Audio.sfx('uiConfirm', { vol: 0.5 }); this.applyTouchMode(); return; }
      }
      this.roomT += dt;
      if (p.dead) {
        this.deathT += dt;
        p.update(dt, this); this.particles.update(dt); this.cam.update(dt); this.updateAmbient(dt);
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
        if (this.deathT > 2.0) this.respawn();
        return;
      }
      if (this.hitStop > 0) { this.hitStop -= dt; this.particles.update(dt); this.cam.update(dt); return; }
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
      S.playtime += dt;

      // interaction (bench / NPC / tablet) — E / F
      this.updateNear();
      if (this.near && I.pressed('interact')) {
        const nr = this.near;
        if (nr.type === 'bench') this.restAtBench(nr.obj);
        else if (nr.type === 'npc') this.npcTalk(nr.obj);
        else if (nr.type === 'tablet') { TLE.Audio.sfx('uiConfirm', { vol: 0.55 }); ui.say(nr.obj.title || 'Tablet', nr.obj.lines || ['…']); }
        return;
      }

      p.update(dt, this);
      if (p.dead) { this.deathT = 0; return; }
      this.updateBoss(dt);
      this.updateCombat(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updatePickups(dt);
      this.updateExits();
      const look = U.clamp(p.vx * 0.16, -70, 70);
      this.cam.follow(p.x, p.y - 18, look, room, dt);
      this.cam.update(dt);
      this.particles.update(dt);
      this.updateAmbient(dt);
      if (this.frameCount % 12 === 0) this.applyTouchMode();
    },

    onPlayerDeath() {
      this.deathT = 0; this.ui.dialogue = null; this.hitStop = 0;
      if (this.save && this.save.stats) this.save.stats.deaths = (this.save.stats.deaths || 0) + 1;
    },
    respawn() {
      const S = this.save, b = S.bench;
      const target = (b && b.room && TLE.ROOM_DEFS[b.room]) ? b.room : 'vault_awake';
      const sp = b && b.spawn ? b.spawn : null;
      S.hp = this.maxHp();
      this.transitionTo(() => {
        this.enterRoom(target, 'default', sp ? { x: sp.x, y: sp.y } : {});
        this.player.revive(this);
        this.ui.toast('The echo returns to the last Lull Bell…', '#ffe3a1');
      }, 2.3, null);
    },

    // ================= BOSS FIGHT =================
    startFight(b) {
      this.fightActive = true; b.stateT = -0.95;
      TLE.Audio.sfx('roar', { vol: 0.85 }); TLE.Audio.sfx('warn', { vol: 0.5 });
      this.cam.addShake(8, 0.6);
      TLE.Audio.setMusic(b.key === 'vareth' ? 'boss_final' : 'boss');
      const col = b.key === 'vareth' ? '#c79bff' : b.key === 'morrow' ? '#8fe6ff' : b.key === 'bellwright' ? '#ff9a4a' : '#9dff8a';
      this.ui.showBanner(b.name, (b.title || '').toUpperCase(), col, 2.6);
      this.fightPending = true;
      if (this.ui.area) this.ui.area = null;
    },
    rewardPickup(room) {
      const key = room.boss, map = { gloamroot: 'dash', bellwright: 'breaker', morrow: 'djump' }, id = map[key];
      const S = this.save; if (!id || !S.flags['boss_' + key] || S.abilities[id] || S.flags['pick:' + id]) return false;
      if (this.pickups.some((it) => it.kind === 'ability' && it.id === id)) return false;
      const br = room.bossRect || [4, 4, room.w - 8, room.h - 8], fy = (br[1] + br[3]) * 32;
      const px = (br[0] + br[2] / 2) * 32, py = fy - 46;
      this.pickups.push({ kind: 'ability', id, x: px, y: py, seed: px * 0.01, collected: false });
      const ab = TLE.ABILITIES[id];
      if (ab) { this.particles.ring(px, py, 110, ab.color, { life: 0.9, lw: 5 }); this.particles.burst(px, py, 30, { color: [ab.color, '#ffffff', '#ffd36e'], spMin: 40, spMax: 280, lifeMin: 0.3, lifeMax: 0.9, sizeMin: 2, sizeMax: 4.5, type: 'dot', drag: 1.1 }); TLE.Audio.sfx('secret', { vol: 0.7 }); }
      return true;
    },
    onBossDefeated(b) {
      const S = this.save, ui = this.ui;
      S.flags['boss_' + b.key] = true; S.stats.bosses = (S.stats.bosses || 0) + 1;
      this.fightEnding = { t: 0, key: b.key, dropped: false, cleared: false };
      this.saveGame();
      ui.toast(b.name + ' is at rest.', '#ffe3a1');
    },
    updateBoss(dt) {
      const S = this.save, p = this.player, b = this.boss, room = this.room, ui = this.ui, fe = this.fightEnding;
      if (fe) {
        fe.t += dt;
        if (fe.t > 1.1 && !fe.cleared) {
          fe.cleared = true; this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
          if (fe.key !== 'vareth') for (const e of this.enemies) if (!e.dead) { e.dead = true; e.dying = 0; }
        }
        if (fe.t > 2.1 && !fe.dropped) {
          fe.dropped = true; this.fightActive = false; ui.bossLag = undefined;
          if (fe.key === 'vareth') {
            S.completed = true; S.room = 'belfry_2'; this.saveGame();
            this.transitionTo(() => { this.trans = null; this.fightActive = false; this.state = 'ending'; this.ui.openEnding(); }, 1.6, null);
            this.fightEnding = null; return;
          }
          TLE.Audio.setMusic(TLE.ZONES[room.zone].music);
          const bonus = { gloamroot: 40, bellwright: 60, morrow: 80, guardian: 70 }[fe.key] || 30;
          this.addLumens(bonus, b.x, b.floorY - 90);
          this.rewardPickup(room);
        }
        if (fe.t > 2.3) this.fightEnding = null;
      }
      if (!b) return;
      if (!this.fightActive) {
        if (b.dead || S.flags['boss_' + b.key]) return;
        const br = room.bossRect || [4, 4, room.w - 8, room.h - 8];
        const x0 = br[0] * 32, y0 = br[1] * 32, x1 = (br[0] + br[2]) * 32, y1 = (br[1] + br[3]) * 32;
        if (!p.dead && p.x > x0 + 24 && p.x < x1 && p.y > y0 && p.y < y1 + 24) this.startFight(b);
        return;
      }
      b.update(dt, this);
      if (b.dead) return;
      const minX = b.ax + 23, maxX = b.right - 23;
      if (p.x < minX) { p.x = minX; if (p.vx < 0) p.vx = 0; }
      if (p.x > maxX) { p.x = maxX; if (p.vx > 0) p.vx = 0; }
      if (b.touchDmg > 0 && !p.dead && p.iframes <= 0) {
        const r = b.rect();
        if (U.overlap(r.x, r.y, r.w, r.h, p.x - 9, p.y - 36, 18, 36)) p.hurt(b.touchDmg, b.x, this);
      }
    },

    // ================= COMBAT =================
    breakTile(tx, ty, room) {
      const x = (tx + 0.5) * 32, y = (ty + 0.5) * 32, P = TLE.ZONES[room.zone].pal;
      TLE.Audio.sfx('break', { vol: 0.9 }); this.cam.addShake(9, 0.35); this.hitStop = Math.max(this.hitStop, 0.06);
      if (TLE.settings.flash !== false) this.flash = Math.max(this.flash || 0, 0.14);
      this.particles.burst(x, y, 22, { color: [P.rock, P.rockLt, P.rockDk, '#ffffff'], spMin: 60, spMax: 330, lifeMin: 0.35, lifeMax: 0.9, sizeMin: 3, sizeMax: 7, type: 'shard', grav: 900 });
      this.particles.ring(x, y, 52, P.glow, { life: 0.35, lw: 4, alpha: 0.8 });
    },
    spawnProjectile(o) { const pr = new TLE.Projectile(o); this.projectiles.push(pr); return pr; },
    dashStrike(player) {
      const S = this.save, room = this.room;
      if (!player.dashHit) player.dashHit = new Set();
      const dmg = player.baseDamage(S) * player.damageMult(S) * 0.8;
      const box = { x: player.x - 22, y: player.y - 34, w: 44, h: 36 };
      for (const e of this.enemies) {
        if (e.dead || player.dashHit.has(e)) continue; const r = e.rect();
        if (!U.overlap(box.x, box.y, box.w, box.h, r.x, r.y, r.w, r.h)) continue;
        player.dashHit.add(e);
        const res = e.takeHit(dmg, { dir: 'side', pierce: true }, player.x, player.y - 18, this);
        if (res.hit) { player.addEcho(S, 5); TLE.Audio.sfx('waveHit', { vol: 0.6 }); if (res.killed && e.idx !== undefined) S.flags['dead:' + room.id + ':' + e.idx] = true; }
      }
      const b = this.boss;
      if (b && !b.dead && !player.dashHit.has('boss')) {
        const r = b.rect();
        if (U.overlap(box.x, box.y, box.w, box.h, r.x, r.y, r.w, r.h)) {
          player.dashHit.add('boss');
          const res = b.takeHit(dmg, { dir: 'side', pierce: true }, player.x, player.y - 18, this);
          if (res.hit) { player.addEcho(S, 5); TLE.Audio.sfx('waveHit', { vol: 0.65 }); }
        }
      }
    },
    updateCombat(dt) {
      const p = this.player, S = this.save, room = this.room;
      if (!p.attackActive) return;
      const box = p.attackBox(), info = p.attackInfo; if (!box || !info) return;
      const heavy = info.heavy, dir = p.attackDir === 'side' ? p.facing : p.attackDir;
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      if (!p.hitSet) p.hitSet = new Set();
      for (const e of this.enemies) {
        if (e.dead || p.hitSet.has(e)) continue; const r = e.rect();
        if (!U.overlap(box.x, box.y, box.w, box.h, r.x, r.y, r.w, r.h)) continue;
        p.hitSet.add(e);
        const res = e.takeHit(info.dmg, { dir, heavy, pierce: heavy }, U.clamp(cx, r.x, r.x + r.w), U.clamp(cy, r.y, r.y + r.h), this);
        if (res.hit) { p.onHitLanded(this, e, { heavy, air: !p.onGround }); if (res.killed && e.idx !== undefined) S.flags['dead:' + room.id + ':' + e.idx] = true; }
      }
      const b = this.boss;
      if (b && !b.dead && !p.hitSet.has('boss')) {
        const r = b.rect();
        if (U.overlap(box.x, box.y, box.w, box.h, r.x, r.y, r.w, r.h)) {
          p.hitSet.add('boss');
          const res = b.takeHit(info.dmg, { dir, heavy, pierce: heavy }, U.clamp(cx, r.x, r.x + r.w), U.clamp(cy, r.y, r.y + r.h), this);
          if (res.hit) p.onHitLanded(this, b, { heavy, air: !p.onGround });
        }
      }
      // cracked stone: heavy blows shatter it, light blows glance off
      const tx0 = Math.max(0, Math.floor(box.x / 32)), tx1 = Math.min(room.w - 1, Math.floor((box.x + box.w) / 32));
      const ty0 = Math.max(0, Math.floor(box.y / 32)), ty1 = Math.min(room.h - 1, Math.floor((box.y + box.h) / 32));
      let glance = false;
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (TLE.roomTile(room, tx, ty) !== 7) continue;
        const key = room.id + ':' + tx + ',' + ty; if (S.cracked[key]) continue;
        if (heavy) { S.cracked[key] = true; this.breakTile(tx, ty, room); }
        else glance = true;
      }
      if (glance && !p.hitSet.has('crack')) {
        p.hitSet.add('crack'); TLE.Audio.sfx('clang', { vol: 0.7 }); this.cam.addShake(2.5, 0.12);
        this.particles.burst(U.clamp(cx, box.x, box.x + box.w), cy, 8, { color: ['#ffe6a3', '#ffffff', '#ffb347'], spMin: 60, spMax: 220, lifeMin: 0.15, lifeMax: 0.4, type: 'spark', sizeMin: 1.8, sizeMax: 3.2 });
        if (heavy === false && p.attackKind === 'slash') this.ui.toast('Cracked stone — only a Bellbreaker heavy blow can shatter it.', '#ffd36e');
      }
    },

    // ================= ENTITIES =================
    updateEnemies(dt) {
      const p = this.player, list = this.enemies;
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (e.dead) { e.dying -= dt; if (e.dying <= 0) list.splice(i, 1); continue; }
        e.update(dt, this);
        if (e.dead) continue;
        const r = e.rect();
        if (!p.dead && p.iframes <= 0 && e.touchDmg > 0 && U.overlap(r.x, r.y, r.w, r.h, p.x - 8, p.y - 34, 16, 34)) p.hurt(e.touchDmg, e.x, this);
        const ab = e.attackBox && e.attackBox();
        if (ab && !p.dead && U.overlap(ab.x, ab.y, ab.w, ab.h, p.x - 9, p.y - 36, 18, 36)) p.hurt(ab.dmg || 2, e.x, this);
      }
    },
    updateProjectiles(dt) {
      const p = this.player, room = this.room, list = this.projectiles, S = this.save;
      const rx = p.x - 9, ry = p.y - 36, rw = 18, rh = 36;
      for (let i = list.length - 1; i >= 0; i--) {
        const pr = list[i];
        pr.update(dt, this);
        if (pr.dead) { list.splice(i, 1); continue; }
        if (pr.fromPlayer) {
          const isWave = pr.kind === 'wave', hw = isWave ? 20 : pr.r, top = isWave ? pr.y - 46 : pr.y - pr.r * 1.7, hh = isWave ? 48 : pr.r * 3.4;
          for (const e of this.enemies) {
            if (e.dead || pr.hitSet.has(e)) continue; const r = e.rect();
            if (!U.overlap(pr.x - hw, top, hw * 2, hh, r.x, r.y, r.w, r.h)) continue;
            pr.hitSet.add(e);
            const res = e.takeHit(pr.dmg, { dir: Math.sign(pr.vx) || 1, pierce: true, heavy: false }, pr.x, pr.y, this);
            if (res.hit) { TLE.Audio.sfx('waveHit', { vol: 0.8 }); this.hitStop = Math.max(this.hitStop, 0.04); if (res.killed && e.idx !== undefined) S.flags['dead:' + room.id + ':' + e.idx] = true; }
            if (!pr.pierce) { pr.dead = true; break; }
          }
          if (pr.dead) { list.splice(i, 1); continue; }
          const b = this.boss;
          if (b && !b.dead && !pr.hitSet.has('boss')) {
            const r = b.rect();
            if (U.overlap(pr.x - hw, top, hw * 2, hh, r.x, r.y, r.w, r.h)) {
              pr.hitSet.add('boss');
              const res = b.takeHit(pr.dmg, { dir: Math.sign(pr.vx) || 1, pierce: true, heavy: false }, pr.x, pr.y, this);
              if (res.hit) { TLE.Audio.sfx('waveHit', { vol: 0.85 }); this.hitStop = Math.max(this.hitStop, 0.05); }
              if (!pr.pierce) { pr.dead = true; list.splice(i, 1); continue; }
            }
          }
          continue;
        }
        if (p.dead || pr.kind === 'ring') continue;
        let hit = false;
        if (pr.kind === 'spike') { if (pr.active && pr.activeT < (pr.dur || 0.5) + 0.04) hit = U.overlap(pr.x - pr.w * 0.4, pr.y - pr.h, pr.w * 0.8, pr.h, rx, ry, rw, rh); }
        else if (pr.kind === 'wave') hit = U.overlap(pr.x - 18, pr.y - (pr.h || 40), 36, pr.h || 40, rx, ry, rw, rh);
        else if (pr.kind === 'waveTall') hit = U.overlap(pr.x - 26, pr.y - (pr.h || 150), 52, pr.h || 150, rx, ry, rw, rh);
        else if (pr.kind === 'clone') hit = U.overlap(pr.x - 18, pr.y - 42, 36, 42, rx, ry, rw, rh);
        else hit = U.overlap(pr.x - pr.r * 0.8, pr.y - pr.r * 0.8, pr.r * 1.6, pr.r * 1.6, rx, ry, rw, rh);
        if (hit && !pr.hitSet.has('p')) {
          const res = p.hurt(pr.dmg || 1, pr.x - (pr.vx || 0) * 0.05, this);
          if (res) {
            pr.hitSet.add('p');
            if (pr.kind === 'orb' || pr.kind === 'ember' || pr.kind === 'drop' || pr.kind === 'shard' || pr.kind === 'bolt' || pr.kind === 'spike') { list.splice(i, 1); }
          } else if (p.dashT > 0) pr.hitSet.add('p');
        }
      }
    },

    // ================= INTERACTION / WORLD =================
    updateNear() {
      const p = this.player; let best = null, bd = 1e9;
      if (!p || p.dead) { this.near = null; return; }
      const consider = (type, obj, x, y, rx, ry, label) => {
        const dx = Math.abs(p.x - x), dy = Math.abs(p.y - y);
        if (dx < rx && dy < ry) { const d = dx + dy * 0.5; if (d < bd) { bd = d; best = { type, obj, x, y, label }; } }
      };
      for (const b of this.benches) consider('bench', b, b.x, b.y, 46, 52, 'Rest at the Lull Bell');
      for (const n of this.npcs) {
        n.facing = p.x >= n.x ? 1 : -1; n.marker = this.npcMarker(n);
        if (n.id === 'elder') {
          // Sage animation state machine: expire timed poses, startle once per room.
          const DUR = { portal: 1.5, cast: 2.2, point: 2.2, surprise: 1.2, wave: 2.4, gift: 2.4, walk: 2.2 };
          const st = n.anim || 'idle';
          if (DUR[st] && this.t - (n.animStart || 0) > DUR[st]) n.anim = 'idle';
          const skey = 'elder_surp_' + this.roomId;
          if (n.anim === 'idle' && !this.save.flags[skey] && Math.abs(p.x - n.x) < 130 && Math.abs(p.y - n.y) < 80) {
            this.save.flags[skey] = 1; n.anim = 'surprise'; n.animStart = this.t; n.marker = '!';
          }
        }
        consider('npc', n, n.x, n.y, 50, 56, 'Speak with ' + (n.id === 'elder' ? 'the Wise Elder' : (n.id.charAt(0).toUpperCase() + n.id.slice(1))));
      }
      for (const t of this.tablets) consider('tablet', t, t.x, t.y, 44, 52, 'Read the tablet');
      for (const t of this.tablets) t.near = !!(best && best.obj === t);
      this.near = best;
    },
    canInteract() { return !!this.near; },

    updateExits() {
      const p = this.player, room = this.room;
      if (this.trans || this.roomT < 0.3 || p.dead) return;
      const rx = p.x - 8, ry = p.y - 34, rw = 16, rh = 34, exits = room.exits || [];
      let touching = false;
      for (const e of exits) {
        if (U.overlap(rx, ry, rw, rh, e.x * 32, e.y * 32, e.w * 32, e.h * 32)) { touching = true; break; }
      }
      if (!this.exitArmed) { if (!touching) this.exitArmed = true; return; }
      if (!touching) return;
      for (const e of exits) {
        if (U.overlap(rx, ry, rw, rh, e.x * 32, e.y * 32, e.w * 32, e.h * 32)) {
          if (TLE.ROOM_DEFS[e.to]) {
            TLE.Audio.sfx('uiMove', { vol: 0.45 });
            const to = e.to, sp = e.spawn || 'default';
            this.transitionTo(() => { this.enterRoom(to, sp); }, 3.0, null);
          }
          return;
        }
      }
    },

    updateAmbient(dt) {
      const room = this.room; if (!room) return;
      const Z = TLE.ZONES[room.zone]; if (!Z) return;
      const cam = this.cam, amb = Z.ambient, rate = { dust: 5, spore: 7, ember: 9, bubble: 6, ash: 6 }[amb] || 5;
      this.ambientT += dt * rate;
      let guard = 0;
      while (this.ambientT >= 1 && guard < 4) {
        this.ambientT -= 1; guard++;
        const x = cam.x + U.rand(-40, 1000), y = cam.y + U.rand(-20, 560);
        if (amb === 'dust') this.particles.add({ x, y, vx: U.rand(8, 26), vy: U.rand(-10, 6), life: U.rand(2.4, 4.6), size: U.rand(1, 2.4), color: Math.random() < 0.3 ? '#ffe3a1' : '#b8c8e8', type: 'dot', add: true, alpha: 0.5, fadeIn: 0.3 });
        else if (amb === 'spore') {
          if (Math.random() < 0.4) this.particles.add({ x: cam.x + U.rand(-40, 1000), y: cam.y - 20, vx: U.rand(-34, 8), vy: U.rand(26, 58), life: U.rand(3, 5.5), size: U.rand(2.4, 4), color: U.choice(['#7dffd0', '#b6f7d9', '#4fd1a5', '#ffd36e']), type: 'leaf', add: false, alpha: 0.75, fadeIn: 0.2, vr: U.rand(-2, 2) });
          else this.particles.add({ x, y, vx: U.rand(-8, 8), vy: U.rand(-20, -4), life: U.rand(2.2, 4.2), size: U.rand(1.2, 2.8), color: Math.random() < 0.5 ? '#7dffd0' : '#ffe8a8', type: 'dot', add: true, alpha: 0.7, fadeIn: 0.25 });
        }
        else if (amb === 'ember') this.particles.add({ x: cam.x + U.rand(0, 960), y: cam.y + U.rand(140, 580), vx: U.rand(-24, 24), vy: U.rand(-74, -28), life: U.rand(1.4, 3), size: U.rand(1.2, 2.8), color: U.choice(['#ffb347', '#ff7a30', '#ffe6a3']), type: 'dot', add: true, alpha: 0.85, fadeIn: 0.2 });
        else if (amb === 'bubble') this.particles.add({ x, y, vx: U.rand(-5, 5), vy: U.rand(-28, -10), life: U.rand(2, 4), size: U.rand(1, 2.4), color: Math.random() < 0.5 ? '#9fe8ff' : '#c9b3ff', type: 'dot', add: true, alpha: 0.6, fadeIn: 0.3 });
        else if (amb === 'ash') this.particles.add({ x: cam.x + U.rand(-40, 1000), y: cam.y - 10, vx: U.rand(-20, 12), vy: U.rand(18, 48), life: U.rand(3, 5), size: U.rand(1.4, 3), color: Math.random() < 0.4 ? '#e7c15a' : '#9a8cc4', type: 'dot', add: true, alpha: 0.55, fadeIn: 0.3 });
      }
    },

    collectPickup(it) {
      const S = this.save, ui = this.ui, p = this.player;
      it.collected = true; S.flags['pick:' + it.id] = true;
      const px = it.x, py = it.y - 20;
      this.cam.addShake(6, 0.4);
      if (TLE.settings.flash !== false) this.flash = Math.max(this.flash || 0, 0.22);
      this.particles.ring(px, py, 96, '#ffe3a1', { life: 0.75, lw: 4.5, alpha: 0.85 });
      this.particles.ring(px, py, 54, '#ffffff', { life: 0.5, lw: 3, alpha: 0.8 });
      this.particles.burst(px, py, 30, { color: ['#ffe3a1', '#ffffff', '#ffd36e', '#8fe6ff'], spMin: 50, spMax: 300, lifeMin: 0.35, lifeMax: 0.95, sizeMin: 2, sizeMax: 4.5, type: 'dot', drag: 1.15 });
      if (it.kind === 'ability') {
        S.abilities[it.id] = true; const ab = TLE.ABILITIES[it.id] || { name: it.id, color: '#ffd36e', desc: '' };
        ui.showBanner(ab.name, 'ABILITY AWAKENED', ab.color, 3.6);
        ui.toast(ab.desc, ab.color);
        this.particles.burst(px, py, 22, { color: [ab.color, '#ffffff'], spMin: 80, spMax: 360, lifeMin: 0.3, lifeMax: 0.8, sizeMin: 2, sizeMax: 4, type: 'spark' });
      } else if (it.kind === 'relic') {
        if (S.relics.indexOf(it.id) < 0) S.relics.push(it.id);
        const r = TLE.RELICS.find((x) => x.id === it.id) || { name: 'Resonance Relic' };
        S.hp = Math.min(this.maxHp(), S.hp + 1);
        ui.showBanner(r.name, 'RELIC — MAXIMUM VITALITY +1', '#ff8fa8', 3.6);
        ui.toast('The echo in your chest burns a little brighter. Vitality ' + this.maxHp() + '.', '#ffb7c6');
      } else if (it.kind === 'charm') {
        if (S.charms.indexOf(it.id) < 0) S.charms.push(it.id);
        const ch = TLE.CHARMS[it.id] || { name: it.id, color: '#ffd36e', desc: '' };
        ui.showBanner(ch.name, 'CHARM FOUND', ch.color, 3.6);
        ui.toast(ch.desc, ch.color);
        ui.toast('Equip it in the Satchel — Esc → Satchel & Charms', '#ffe3a1');
      } else if (it.kind === 'keepsake') {
        if (S.keepsakes.indexOf(it.id) < 0) S.keepsakes.push(it.id);
        const ks = TLE.KEEPSAKES.find((x) => x.id === it.id) || { name: 'Keepsake' };
        ui.showBanner(ks.name, 'KEEPSAKE — ' + S.keepsakes.length + ' OF 3', '#ffd36e', 3.4);
        ui.toast(S.keepsakes.length >= 3 ? 'All three keepsakes found — bring them to Lirra in Mapkeeper’s Glade.' : 'Lirra in Mapkeeper’s Glade is collecting old keepsakes.', '#ffe3a1');
      }
      TLE.Audio.sfx('relic', { vol: 0.85 }); TLE.Audio.sfx('secret', { vol: 0.6 });
      this.applyCharms(); this.saveGame();
    },

    updatePickups(dt) {
      const p = this.player, S = this.save, room = this.room;
      // lumens: drift toward Wren when close, collect on touch
      for (let i = this.lumens.length - 1; i >= 0; i--) {
        const l = this.lumens[i];
        const dx = p.x - l.x, dy = (p.y - 20) - l.y, d = Math.hypot(dx, dy) || 1;
        if (d < 96) { const pull = (1 - d / 96) * 520 + 70; l.x += (dx / d) * pull * dt; l.y += (dy / d) * pull * dt; }
        if (d < 27) {
          S.flags['lumen:' + room.id + ':' + l.idx] = true;
          this.addLumens(1, l.x, l.y - 8); TLE.Audio.sfx('lumen', { vol: 0.5 });
          this.particles.burst(l.x, l.y, 8, { color: ['#ffe9a8', '#ffffff', '#ffd36e'], spMin: 20, spMax: 120, lifeMin: 0.2, lifeMax: 0.5, sizeMin: 1.5, sizeMax: 3, type: 'dot', add: true });
          this.lumens.splice(i, 1);
        }
      }
      // pickups
      for (const it of this.pickups) {
        if (it.collected) continue;
        if (Math.abs(p.x - it.x) < 36 && Math.abs((p.y - 18) - it.y) < 56) this.collectPickup(it);
      }
      this.pickups = this.pickups.filter((it) => !it.collected);
    },

    // ================= RENDER =================
    drawPrompt(c, near) {
      const cam = this.cam, sx = U.clamp(near.x - (cam.x + cam.ox), 120, 840), sy = Math.max(70, near.y - (cam.y + cam.oy) - 98), pulse = 0.75 + 0.25 * Math.sin(this.t * 4);
      const text = near.label || 'Interact', w = 44 + c.measureText(text).width;
      c.save();
      c.font = '600 15px "Palatino Linotype", Georgia, serif'; c.textBaseline = 'middle';
      const tw = c.measureText(text).width, bw = tw + 54, bx = U.clamp(sx - bw / 2, 12, 948 - bw), by = sy - 16;
      const rr = (x, y, ww, hh, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + ww, y, x + ww, y + hh, r); c.arcTo(x + ww, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + ww, y, r); c.closePath(); };
      c.globalAlpha = 0.92 * pulse + 0.08;
      rr(bx, by, bw, 32, 16); c.fillStyle = 'rgba(6,10,22,.82)'; c.fill(); c.strokeStyle = 'rgba(242,198,109,.55)'; c.lineWidth = 1.3; c.stroke();
      rr(bx + 7, by + 5, 24, 22, 7); c.fillStyle = 'rgba(255,211,110,.92)'; c.fill();
      c.fillStyle = '#1a1408'; c.font = 'bold 14px Georgia, serif'; c.textAlign = 'center'; c.fillText('E', bx + 19, by + 17);
      c.fillStyle = '#f6ecd6'; c.font = '600 15px "Palatino Linotype", Georgia, serif'; c.textAlign = 'left'; c.fillText(text, bx + 40, by + 17);
      c.restore();
    },
    draw() {
      const c = this.ctx, st = this.state, room = this.room, cam = this.cam;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const worldStates = st === 'playing' || st === 'pause' || st === 'inventory' || st === 'map' || st === 'shop' || st === 'settings' || st === 'controls' || st === 'dying';
      if (!worldStates || !room || !this.player) { this.ui.draw(c); return; }
      const S = this.save, p = this.player, t = this.t, zone = room.zone, Z = TLE.ZONES[zone], Art = TLE.Art, Sp = TLE.Sprites;
      Art.drawBackground(c, zone, cam, t);
      c.save();
      c.translate(-Math.round(cam.x + cam.ox), -Math.round(cam.y + cam.oy));
      const view = { x0: cam.x - 48, y0: cam.y - 48, x1: cam.x + 1008, y1: cam.y + 588 };
      // static terrain blockout (prerendered once per room) + live tiles (water, lava, spikes, veils, cracked stone)
      const terrain = Art.buildTerrain(room);
      const vx0 = Math.max(0, Math.floor(view.x0)), vy0 = Math.max(0, Math.floor(view.y0)), vx1 = Math.min(terrain.width, Math.ceil(view.x1)), vy1 = Math.min(terrain.height, Math.ceil(view.y1));
      if (vx1 > vx0 && vy1 > vy0) c.drawImage(terrain, vx0, vy0, vx1 - vx0, vy1 - vy0, vx0, vy0, vx1 - vx0, vy1 - vy0);
      Art.drawTiles(c, room, t, S.cracked, view);
      Art.drawExits(c, room, t);
      const near = this.near;
      // props & NPCs
      for (const b of this.benches) Sp.bench(c, b, t, !!(near && near.obj === b));
      for (const tb of this.tablets) Sp.tablet(c, tb, t, !!(near && near.obj === tb));
      for (const n of this.npcs) Sp.npc(c, n, t);
      for (const it of this.pickups) { if (it.collected) continue; if (it.x > view.x0 - 80 && it.x < view.x1 + 80 && it.y > view.y0 - 200 && it.y < view.y1 + 80) Sp.pickup(c, it, t); }
      // lumens
      for (const l of this.lumens) {
        if (l.x < view.x0 - 40 || l.x > view.x1 + 40 || l.y < view.y0 - 40 || l.y > view.y1 + 40) continue;
        const bob = Math.sin(t * 2.6 + l.seed) * 3, ly = l.y + bob;
        Art.glow(c, l.x, ly, 20, '#ffe08a', 0.5 + 0.18 * Math.sin(t * 5 + l.x));
        c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(l.x, ly, 3.2, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 0.35; c.fillStyle = '#ffd36e'; c.beginPath(); c.arc(l.x, ly, 6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      }
      // living things
      for (const e of this.enemies) if (!e.dead) e.draw(c, t);
      if (this.boss) this.boss.draw(c, this);
      for (const pr of this.projectiles) pr.draw(c, t);
      if (p) p.draw(c, t);
      this.particles.draw(c);
      c.restore();

      Art.drawForeground(c, zone, cam, t, Z.dark);
      if (this.flash > 0.004) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(0.55, this.flash); c.fillStyle = '#fff7e6'; c.fillRect(0, 0, 960, 540); c.restore();
      }
      if (st === 'playing' && near && p && !p.dead && !this.ui.dialogueActive && !this.trans) this.drawPrompt(c, near);
      this.ui.draw(c);
      if (this.trans) this.ui.drawFade(c, U.clamp(this.trans.t, 0, 1));
    },

    // debug helper (console): __TLE.game.debugGoto('grove_1', 600, 400)
    debugGoto(roomId, x, y, spawnKey) {
      this.trans = null; this.state = 'playing'; this.fightEnding = null; this.fightActive = false;
      this.enterRoom(roomId, spawnKey || 'default', (x !== undefined && x !== null) ? { x: x, y: y } : {});
      if (this.player) this.player.iframes = 0.6;
      this.applyTouchMode();
      return this.roomId;
    },
  });
})();
