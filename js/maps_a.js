/* The Last Echo — room layouts, part A: Waking Vault, Hearthglow Rest, Glimmergrove */
(function () {
  'use strict';
  const TLE = window.TLE;
  TLE.ROOM_DEFS = TLE.ROOM_DEFS || {};

  TLE.Grid = function (w, h) {
    const g = Array.from({ length: h }, () => new Array(w).fill('.'));
    const api = {
      w, h, g,
      set(x, y, ch) { if (y >= 0 && y < h && x >= 0 && x < w) g[y][x] = ch; return api; },
      rect(x, y, ww, hh, ch = '#') { for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + ww; xx++) if (yy >= 0 && yy < h && xx >= 0 && xx < w) g[yy][xx] = ch; return api; },
      put(x, y, str) { for (let i = 0; i < str.length; i++) api.set(x + i, y, str[i]); return api; },
      border(ch = '#') {
        for (let x = 0; x < w; x++) { g[0][x] = ch; g[h - 1][x] = ch; }
        for (let y = 0; y < h; y++) { g[y][0] = ch; g[y][w - 1] = ch; }
        return api;
      },
      done() { return g.map((r) => r.join('')); },
    };
    return api;
  };

  // ============================================================
  // VAULT_AWAKE — where Wren wakes. Tutorial floor, gentle climb, first crawler.
  // ============================================================
  {
    const b = TLE.Grid(46, 17).border();
    b.rect(1, 14, 44, 3, '#');
    b.rect(11, 12, 4, 2, '#');   // first step block
    b.rect(18, 10, 4, 2, '#');   // second block
    b.rect(24, 8, 6, 2, '#');    // third block
    b.rect(33, 5, 7, 2, '#');    // high ledge
    b.put(2, 13, '@');
    b.put(40, 13, 'b');
    b.put(41, 13, 'C');
    b.put(16, 13, 'o');
    b.put(26, 7, 'o'); b.put(35, 4, 'o'); b.put(37, 4, 'o');
    TLE.ROOM_DEFS.vault_awake = {
      id: 'vault_awake', name: 'Waking Vault', zone: 'vault', mapPos: [0, 2],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_awake', x: 6.5, y: 14, title: 'A Faded Inscription', lines: ['“Here sleeps the last note of Solmere. If it wakes, let it remember gently.”'] },
      ],
      exits: [
        { x: 42.4, y: 12.2, w: 2.2, h: 2.2, to: 'hub', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // HUB — Hearthglow Rest. Tamsin, the Lull Bell, crossroads. Cracked floor hides the Vault below.
  // ============================================================
  {
    const b = TLE.Grid(50, 17).border();
    b.rect(1, 14, 48, 3, '#');
    b.rect(35, 14, 2, 3, 'X'); // cracked floor → secret echo_vault
    b.rect(22, 13, 9, 1, '#'); // dais
    b.rect(12, 11, 4, 1, '#'); b.rect(38, 11, 5, 1, '#');
    b.put(5, 13, 'a'); b.put(44, 13, 'b'); b.put(32, 13, 'c');
    b.put(28, 12, 'B');
    b.put(13, 10, 'o'); b.put(40, 10, 'o'); b.put(47, 13, 'o');
    TLE.ROOM_DEFS.hub = {
      id: 'hub', name: 'Hearthglow Rest', zone: 'vault', mapPos: [1, 2],
      grid: b.done(),
      objects: [
        { t: 'npc', id: 'tamsin', x: 24.5, y: 13 },
        { t: 'npc', id: 'elder', x: 22.6, y: 13 },
        { t: 'tablet', id: 't_hub', x: 9.5, y: 14, title: 'The Lamplighter’s Vow', lines: ['“We could not save the song, so we kept a single lamp burning. Rest here, traveler. Let the bell hold your place in the world.”'] },
      ],
      exits: [
        { x: 1.4, y: 12.2, w: 1.7, h: 2.2, to: 'vault_awake', spawn: 'b' },
        { x: 46.9, y: 12.2, w: 1.7, h: 2.2, to: 'grove_1', spawn: 'a' },
        { x: 34.7, y: 15.1, w: 2.6, h: 1.8, to: 'echo_vault', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // ECHO_VAULT — hidden chamber beneath Hearthglow. Relic #3 waits here (needs Bellbreaker to open).
  // ============================================================
  {
    const b = TLE.Grid(30, 17).border();
    b.rect(1, 12, 28, 5, '#');
    b.put(15, 11, 'a');
    // climbing blocks toward the shaft
    b.rect(9, 10, 3, 2, '#');
    b.rect(5, 8, 3, 2, '#');
    b.rect(8, 6, 3, 2, '#');
    b.rect(1, 4, 6, 1, '#');   // shaft lip
    b.rect(4, 1, 2, 3, '#');   // shaft wall
    b.rect(21, 9, 5, 1, '#');  // relic ledge
    b.rect(18, 11, 2, 1, '#'); // step to ledge
    b.put(23, 8, '+');
    b.put(14, 11, 'C'); b.put(24, 8, 'C'); b.put(11, 3, 'I');
    b.put(10, 9, 'o'); b.put(6, 7, 'o'); b.put(9, 5, 'o'); b.put(23, 7, 'o'); b.put(22, 11, 'o'); b.put(13, 11, 'o');
    TLE.ROOM_DEFS.echo_vault = {
      id: 'echo_vault', name: 'The Vault Below', zone: 'vault', mapPos: [1, 3], echoTint: 'warm', boss: 'guardian',
      bossRect: [12, 4, 16, 8], bossSpawn: [24, 12],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_vault', x: 13.5, y: 12, title: 'The Bellkeeper’s Confession', lines: ['“The Black Knight believed silence would end suffering. He was wrong. Silence only taught the dark to sing back.”', '“Arden’s child still carries the small sword and the orange cloth. If you are reading this, little echo, then you woke. Good. Wake gently. The world is still listening.”'] },
      ],
      exits: [
        { x: 1.8, y: 1.0, w: 2.6, h: 1.7, to: 'hub', spawn: 'c' },
      ],
    };
  }

  // ============================================================
  // GROVE_1 — Glimmergrove entry. Mushroom terraces climbing to the right.
  // ============================================================
  {
    const b = TLE.Grid(64, 22).border();
    b.rect(1, 16, 62, 5, '#');        // ground
    b.rect(29, 9, 8, 4, '#');          // floating island
    b.rect(41, 11, 22, 10, '#');       // right plateau
    b.rect(10, 13, 7, 1, '-');         // platform A
    b.rect(19, 11, 7, 1, '-');         // platform B
    b.put(4, 15, 'a'); b.put(58, 10, 'b');
    b.put(24, 15, 'C'); b.put(33, 15, 'C'); b.put(52, 10, 'C');
    b.put(30, 6, 'D'); b.put(45, 7, 'D');
    b.put(13, 12, 'o'); b.put(22, 10, 'o'); b.put(32, 8, 'o'); b.put(47, 10, 'o'); b.put(57, 10, 'o');
    b.put(39, 15, 'o'); b.put(40, 15, 'o');
    b.put(17, 15, 'o');
    TLE.ROOM_DEFS.grove_1 = {
      id: 'grove_1', name: 'Glimmergrove', zone: 'grove', mapPos: [2, 2],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_grove', x: 7.5, y: 16, title: 'Grove-Watcher’s Note', lines: ['“The caps glow brightest where the old songs pooled. Step softly. Even the moss remembers footsteps.”'] },
        { t: 'npc', id: 'elder', x: 11.5, y: 16 },
      ],
      exits: [
        { x: 1.2, y: 13.8, w: 1.7, h: 2.2, to: 'hub', spawn: 'b' },
        { x: 61.1, y: 9.2, w: 1.7, h: 2.2, to: 'grove_2', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // GROVE_2 — Lirra the Mapkeeper's camp. Veil-gated way up to the Shaft.
  // ============================================================
  {
    const b = TLE.Grid(56, 20).border();
    b.rect(1, 17, 54, 3, '#');        // floor rows 17..19
    b.rect(24, 15, 3, 2, '#');        // stair 1
    b.rect(27, 13, 3, 4, '#');        // stair 2
    b.rect(30, 12, 17, 5, '#');       // plateau (top row 12)
    b.rect(48, 9, 7, 3, '#');         // veil tower (top row 9)
    b.rect(50, 6, 1, 3, 'V');         // veil curtain
    b.put(4, 16, 'a'); b.put(51, 16, 'b'); b.put(51, 8, 'c');
    b.put(39, 11, 'B');
    b.put(18, 16, 'C'); b.put(44, 11, 'C');
    b.put(14, 12, 'D'); b.put(32, 8, 'D');
    b.put(9, 16, 'o'); b.put(10, 16, 'o');
    b.put(25, 14, 'o'); b.put(36, 11, 'o'); b.put(46, 8, 'o'); b.put(49, 8, 'o');
    b.put(21, 16, 'o');
    TLE.ROOM_DEFS.grove_2 = {
      id: 'grove_2', name: 'Mapkeeper’s Glade', zone: 'grove', mapPos: [3, 2],
      grid: b.done(),
      objects: [
        { t: 'npc', id: 'lirra', x: 34.5, y: 12 },
        { t: 'tablet', id: 't_grove2', x: 42.5, y: 12, title: 'Lirra’s Margin Notes', lines: ['“Three keepsakes were scattered when the Choir fell: a star-chart, a first bell, and an inkstone. Bring them home and I will finish the map of what we were.”'] },
      ],
      exits: [
        { x: 1.2, y: 15.4, w: 1.7, h: 2.2, to: 'grove_1', spawn: 'b' },
        { x: 53.5, y: 15.4, w: 1.4, h: 2.2, to: 'grove_arena', spawn: 'a' },
        { x: 53.2, y: 7.2, w: 1.7, h: 2.2, to: 'grove_shaft', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // GROVE_ARENA — Gloamroot's clearing. Reward: Echo Step.
  // ============================================================
  {
    const b = TLE.Grid(34, 17).border();
    b.rect(1, 14, 32, 3, '#');
    b.rect(5, 10, 6, 1, '-'); b.rect(23, 10, 6, 1, '-');
    b.put(4, 13, 'a');
    TLE.ROOM_DEFS.grove_arena = {
      id: 'grove_arena', name: 'Gloamroot’s Clearing', zone: 'grove', mapPos: [4, 2], boss: 'gloamroot',
      bossRect: [9, 6, 23, 8], bossSpawn: [25, 14],
      grid: b.done(),
      exits: [
        { x: 1.3, y: 12.2, w: 1.7, h: 2.4, to: 'grove_2', spawn: 'b' },
      ],
    };
  }

  // ============================================================
  // GROVE_SHAFT — long climb. Veil gate right → Cinderworks. Double-jump top → Belfry. Relic alcove.
  // ============================================================
  {
    const b = TLE.Grid(36, 44).border();
    b.rect(1, 40, 34, 3, '#');         // bottom floor (top row 40)
    // veil corridor to the forge (bottom-right)
    b.rect(31, 38, 1, 2, 'V');
    b.rect(32, 36, 3, 1, '#');          // roof over corridor
    // zig-zag climb
    b.rect(8, 37, 5, 1, '-'); b.rect(13, 34, 5, 1, '-'); b.rect(8, 31, 5, 1, '-');
    b.rect(13, 28, 5, 1, '-'); b.rect(8, 25, 5, 1, '-'); b.rect(13, 22, 5, 1, '-');
    b.rect(8, 19, 5, 1, '-'); b.rect(13, 16, 5, 1, '-'); b.rect(8, 13, 5, 1, '-');
    b.rect(13, 10, 5, 1, '-'); b.rect(8, 7, 6, 1, '-');
    // double-jump section
    b.rect(15, 2, 5, 1, '-');           // high platform (row 2)
    b.rect(23, 3, 12, 1, '#');          // belfry threshold (top row 3)
    b.rect(1, 3, 7, 1, '#');            // relic alcove ledge (top row 3)
    b.put(3, 2, '+'); b.put(5, 2, 'o');
    // markers
    b.put(4, 39, 'a'); b.put(32, 39, 'b'); b.put(29, 2, 'c');
    b.put(10, 36, 'C'); b.put(15, 15, 'C'); b.put(8, 6, 'C');
    b.put(15, 33, 'o'); b.put(10, 30, 'o'); b.put(15, 27, 'o'); b.put(10, 24, 'o');
    b.put(15, 21, 'o'); b.put(10, 18, 'o'); b.put(15, 15, 'o'); b.put(10, 12, 'o'); b.put(15, 9, 'o');
    b.put(17, 1, 'o'); b.put(25, 2, 'o'); b.put(28, 2, 'o');
    b.put(12, 35, 'D'); b.put(20, 26, 'D'); b.put(5, 12, 'D'); b.put(22, 5, 'D');
    b.put(19, 30, 'F'); b.put(4, 22, 'I');
    TLE.ROOM_DEFS.grove_shaft = {
      id: 'grove_shaft', name: 'The Verdant Shaft', zone: 'grove', mapPos: [3, 1],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_shaft', x: 27.5, y: 3, title: 'Threshold Marker', lines: ['“Beyond the curtain of Gloam, the Cinderworks still breathe smoke and old fire. A smith named Brann keeps a bell warm there.”'] },
      ],
      exits: [
        { x: 33.6, y: 37.6, w: 1.2, h: 2.4, to: 'forge_1', spawn: 'a' },
        { x: 33.0, y: 1.4, w: 1.7, h: 2.2, to: 'belfry_1', spawn: 'a' },
      ],
    };
  }
})();
