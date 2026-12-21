/* The Last Echo — room layouts, part B: Cinderworks, Mirror Tarn, Silent Belfry */
(function () {
  'use strict';
  const TLE = window.TLE;
  const Grid = TLE.Grid;

  // ============================================================
  // FORGE_1 — Cinderworks entry. Lava pits, a turret, terraces, a hidden charm.
  // ============================================================
  {
    const b = Grid(62, 22).border();
    b.rect(1, 16, 60, 5, '#');
    b.rect(26, 16, 3, 1, '.'); b.rect(26, 16, 3, 1, 'L'); // lava pit (1 deep)
    b.rect(33, 14, 2, 2, '#'); b.rect(35, 13, 3, 3, '#'); b.rect(38, 12, 10, 4, '#'); // terraces
    b.rect(6, 10, 6, 1, '#'); // high hidden ledge (double jump)
    b.put(4, 15, 'a'); b.put(57, 15, 'b');
    b.put(13, 15, 'C'); b.put(21, 15, 'T'); b.put(55, 15, 'T');
    b.put(30, 10, 'D'); b.put(43, 8, 'D'); b.put(49, 9, 'F');
    b.put(7, 9, 'o'); b.put(9, 9, 'o');
    b.put(34, 13, 'o'); b.put(37, 12, 'o'); b.put(41, 11, 'o'); b.put(46, 11, 'o');
    b.put(27, 14, 'o'); b.put(28, 14, 'o'); b.put(10, 15, 'o'); b.put(51, 13, 'o');
    TLE.ROOM_DEFS.forge_1 = {
      id: 'forge_1', name: 'The Cinderworks', zone: 'forge', mapPos: [4, 1],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_forge', x: 9.5, y: 16, title: 'Foundry Ledger', lines: ['“Day 400 of the Unmaking. The furnaces still burn, though no one remembers what we forged. Brann says: keep the coals alive. Fire is a kind of memory too.”'] },
        { t: 'npc', id: 'elder', x: 13.5, y: 16 },
        { t: 'pickup', kind: 'charm', id: 'moss', x: 8.5, y: 10 },
      ],
      exits: [
        { x: 1.3, y: 14.2, w: 1.7, h: 2.2, to: 'grove_shaft', spawn: 'b' },
        { x: 60.0, y: 14.0, w: 1.0, h: 2.4, to: 'forge_2', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // FORGE_2 — Brann's forge. Bench, shop. Cracked tunnel (right) → Mirror Tarn.
  // ============================================================
  {
    const b = Grid(52, 20).border();
    b.rect(1, 16, 50, 3, '#');
    b.rect(29, 14, 2, 2, '#'); b.rect(31, 13, 1, 3, '#'); b.rect(32, 12, 8, 4, '#'); // stairs + plateau
    b.rect(40, 12, 11, 1, '#');       // corridor floor (top row 12)
    b.rect(41, 9, 10, 1, '#');        // corridor roof
    b.rect(41, 10, 1, 2, 'X');        // cracked barrier
    b.put(4, 15, 'a'); b.put(22, 15, 'B'); b.put(46, 11, 'b'); b.put(48, 15, 'c');
    b.put(27, 15, 'C'); b.put(44, 11, 'W');
    b.put(36, 7, 'D');
    b.put(8, 15, 'o'); b.put(13, 15, 'o');
    b.put(34, 11, 'o'); b.put(37, 11, 'o'); b.put(47, 11, 'o');
    TLE.ROOM_DEFS.forge_2 = {
      id: 'forge_2', name: 'Brann’s Forge', zone: 'forge', mapPos: [5, 1],
      grid: b.done(),
      objects: [
        { t: 'npc', id: 'brann', x: 17.5, y: 16 },
        { t: 'tablet', id: 't_forge2', x: 10.5, y: 16, title: 'Smith’s Creed', lines: ['“A blade is only a bell with one note. Strike true, and the world rings back.”'] },
        { t: 'pickup', kind: 'keepsake', id: 'keep_brann', x: 45.5, y: 12 },
      ],
      exits: [
        { x: 1.3, y: 14.2, w: 1.7, h: 2.2, to: 'forge_1', spawn: 'b' },
        { x: 50.0, y: 9.8, w: 0.95, h: 2.2, to: 'tarn_1', spawn: 'a' },
        { x: 50.1, y: 14.0, w: 0.9, h: 2.4, to: 'forge_boss', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // FORGE_BOSS — The Bellwright's hall.
  // ============================================================
  {
    const b = Grid(32, 17).border();
    b.rect(1, 14, 30, 3, '#');
    b.rect(4, 10, 5, 1, '-'); b.rect(23, 10, 5, 1, '-');
    b.put(4, 13, 'a');
    TLE.ROOM_DEFS.forge_boss = {
      id: 'forge_boss', name: 'The Bellows Hall', zone: 'forge', mapPos: [6, 1], boss: 'bellwright',
      bossRect: [8, 4, 21, 10], bossSpawn: [21, 7],
      grid: b.done(),
      exits: [
        { x: 1.3, y: 12.2, w: 1.7, h: 2.4, to: 'forge_2', spawn: 'c' },
      ],
    };
  }

  // ============================================================
  // TARN_1 — Mirror Tarn entry. Wading pools, high entry ledge, climb to the Wave Shrine.
  // ============================================================
  {
    const b = Grid(66, 22).border();
    b.rect(1, 18, 64, 4, '#');          // floor (top row 18)
    b.rect(30, 18, 7, 1, '~');          // wading pool
    b.rect(1, 10, 10, 1, '#');          // entry ledge (top row 10)
    b.rect(8, 15, 5, 1, '-'); b.rect(4, 12, 5, 1, '-');
    b.rect(13, 8, 5, 1, '#');           // charm ledge (double jump)
    b.rect(46, 15, 5, 1, '-');          // climb to tarn_side
    b.rect(52, 12, 6, 2, '#');          // stone terrace (top row 12)
    b.rect(58, 9, 5, 1, '-');
    b.put(4, 9, 'a'); b.put(62, 17, 'b'); b.put(59, 8, 'c');
    b.put(24, 17, 'C'); b.put(50, 17, 'C');
    b.put(20, 12, 'D'); b.put(43, 15, 'D'); b.put(58, 13, 'D'); b.put(40, 8, 'I');
    b.put(10, 14, 'o'); b.put(6, 11, 'o'); b.put(27, 15, 'o'); b.put(33, 17, 'o'); b.put(36, 17, 'o');
    b.put(48, 14, 'o'); b.put(54, 11, 'o'); b.put(60, 8, 'o'); b.put(16, 17, 'o');
    TLE.ROOM_DEFS.tarn_1 = {
      id: 'tarn_1', name: 'Mirror Tarn', zone: 'tarn', mapPos: [5, 0],
      grid: b.done(),
      objects: [
        { t: 'tablet', id: 't_tarn', x: 22.5, y: 18, title: 'Tarn-Keeper’s Verse', lines: ['“Mirror, mirror, hold the sky. Tell me where the lost notes lie. One fell deep and one fell far; one waits high where the bell-towers are.”'] },
        { t: 'npc', id: 'elder', x: 25.5, y: 18 },
        { t: 'pickup', kind: 'charm', id: 'thistle', x: 15.5, y: 8 },
      ],
      exits: [
        { x: 1.3, y: 8.2, w: 1.6, h: 2.2, to: 'forge_2', spawn: 'b' },
        { x: 61.9, y: 6.6, w: 2.1, h: 2.2, to: 'tarn_side', spawn: 'a' },
        { x: 64.2, y: 16.2, w: 0.8, h: 2.4, to: 'tarn_2', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // TARN_SIDE — Shrine of the Resonant Wave.
  // ============================================================
  {
    const b = Grid(30, 20).border();
    b.rect(1, 16, 28, 3, '#');          // floor (top row 16)
    b.rect(11, 15, 4, 1, '#');          // shrine dais (top row 15)
    b.rect(5, 13, 5, 1, '#');           // keepsake ledge (top row 13)
    b.rect(20, 13, 5, 1, '-');          // climb to relic
    b.rect(24, 10, 4, 2, '#');          // relic ledge (top row 10, cols 24..27)
    b.put(24, 15, 'a');
    b.put(8, 7, 'I'); b.put(21, 6, 'I');
    b.put(7, 12, 'o'); b.put(13, 12, 'o'); b.put(22, 12, 'o'); b.put(26, 9, 'o'); b.put(17, 13, 'o');
    b.put(26, 9, '+');
    TLE.ROOM_DEFS.tarn_side = {
      id: 'tarn_side', name: 'Shrine of Resonance', zone: 'tarn', mapPos: [5, -1],
      grid: b.done(),
      objects: [
        { t: 'pickup', kind: 'ability', id: 'wave', x: 13.0, y: 15 },
        { t: 'pickup', kind: 'keepsake', id: 'keep_lirra', x: 7.5, y: 13 },
        { t: 'tablet', id: 't_tarnside', x: 4.5, y: 16, title: 'Shrine Tablet', lines: ['“What is sung cannot be unsung; it only changes shape. Breathe out, and the note goes on without you.”'] },
      ],
      exits: [
        { x: 1.3, y: 14.2, w: 1.6, h: 2.2, to: 'tarn_1', spawn: 'c' },
      ],
    };
  }

  // ============================================================
  // TARN_2 — Sable's Grotto (bench, lore).
  // ============================================================
  {
    const b = Grid(52, 20).border();
    b.rect(1, 16, 50, 3, '#');
    b.rect(30, 16, 7, 1, '~');          // wading pool
    b.rect(30, 12, 4, 1, '-'); b.rect(39, 11, 4, 1, '-');
    b.put(4, 15, 'a'); b.put(24, 15, 'B'); b.put(47, 15, 'b');
    b.put(43, 15, 'C'); b.put(14, 10, 'D'); b.put(41, 8, 'D'); b.put(36, 12, 'I');
    b.put(10, 15, 'o'); b.put(13, 15, 'o'); b.put(20, 15, 'o'); b.put(32, 11, 'o'); b.put(41, 10, 'o');
    TLE.ROOM_DEFS.tarn_2 = {
      id: 'tarn_2', name: 'Sable’s Grotto', zone: 'tarn', mapPos: [6, 0],
      grid: b.done(),
      objects: [
        { t: 'npc', id: 'sable', x: 19.5, y: 16 },
        { t: 'tablet', id: 't_tarn2', x: 11.5, y: 16, title: 'Scribe’s Reflection', lines: ['“The king believed the Dissonance was a plague. It was a mirror. He silenced the kingdom, and the silence grew teeth.”', '“His bell hangs above the Belfry still, half-rung. Only an echo may finish the note.”'] },
      ],
      exits: [
        { x: 1.3, y: 14.2, w: 1.6, h: 2.2, to: 'tarn_1', spawn: 'b' },
        { x: 50.1, y: 14.0, w: 0.9, h: 2.4, to: 'tarn_boss', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // TARN_BOSS — Morrow's grotto.
  // ============================================================
  {
    const b = Grid(34, 18).border();
    b.rect(1, 15, 32, 3, '#');
    b.rect(2, 15, 3, 1, '~'); b.rect(29, 15, 3, 1, '~');
    b.rect(6, 11, 5, 1, '-'); b.rect(23, 11, 5, 1, '-');
    b.put(4, 14, 'a');
    TLE.ROOM_DEFS.tarn_boss = {
      id: 'tarn_boss', name: 'The Drowned Court', zone: 'tarn', mapPos: [7, 0], boss: 'morrow',
      bossRect: [8, 5, 22, 10], bossSpawn: [24, 9],
      grid: b.done(),
      exits: [
        { x: 1.3, y: 13.2, w: 1.6, h: 2.4, to: 'tarn_2', spawn: 'b' },
      ],
    };
  }

  // ============================================================
  // BELFRY_1 — the long ascent. Mid-climb Lull Bell, keepsake alcove, flyers and wisps.
  // ============================================================
  {
    const b = Grid(36, 48).border();
    b.rect(1, 44, 34, 3, '#');          // ground (top row 44)
    b.rect(8, 41, 5, 1, '-');
    b.rect(14, 37, 5, 1, '-');
    b.rect(8, 33, 4, 1, '#');           // stone ledge (top row 33)
    b.rect(14, 29, 6, 1, '-');
    b.rect(7, 25, 6, 1, '-');
    b.rect(13, 21, 4, 1, '#');          // ledge (top row 21) — bench here
    b.rect(21, 17, 5, 1, '-');
    b.rect(15, 13, 6, 1, '-');
    b.rect(22, 9, 6, 1, '#');           // ledge (top row 9) — warden
    b.rect(28, 5, 7, 1, '#');           // belfry threshold (top row 5)
    b.rect(6, 9, 6, 1, '#');            // keepsake alcove (top row 9, cols 6..11)
    b.put(4, 43, 'a'); b.put(31, 4, 'c'); b.put(15, 20, 'B');
    b.put(9, 32, 'W');
    b.put(25, 8, 'W');
    b.put(28, 36, 'I'); b.put(6, 18, 'I');
    b.put(10, 38, 'F'); b.put(20, 30, 'F'); b.put(11, 22, 'F'); b.put(26, 16, 'F'); b.put(18, 10, 'F');
    b.put(10, 40, 'o'); b.put(16, 36, 'o'); b.put(10, 31, 'o'); b.put(17, 28, 'o'); b.put(9, 24, 'o');
    b.put(17, 20, 'o'); b.put(23, 16, 'o'); b.put(17, 12, 'o'); b.put(24, 8, 'o'); b.put(30, 4, 'o'); b.put(9, 8, 'o');
    TLE.ROOM_DEFS.belfry_1 = {
      id: 'belfry_1', name: 'Ascent of the Unsung', zone: 'belfry', mapPos: [3, 0],
      grid: b.done(),
      objects: [
        { t: 'pickup', kind: 'keepsake', id: 'keep_sable', x: 8.0, y: 9 },
        { t: 'tablet', id: 't_belfry', x: 29.4, y: 5, title: 'Belfry Vigil', lines: ['“Above this stair, the king still rings his half-note, over and over, waiting for someone to answer. Do not pity him. Answer him.”'] },
        { t: 'npc', id: 'elder', x: 10.5, y: 44 },
      ],
      exits: [
        { x: 1.3, y: 42.2, w: 1.6, h: 2.2, to: 'grove_shaft', spawn: 'c' },
        { x: 33.2, y: 2.6, w: 1.6, h: 2.2, to: 'belfry_2', spawn: 'a' },
      ],
    };
  }

  // ============================================================
  // BELFRY_2 — Throne of the Unsung. Vareth, the final boss.
  // ============================================================
  {
    const b = Grid(36, 18).border();
    b.rect(1, 15, 34, 3, '#');
    b.rect(6, 11, 6, 1, '-'); b.rect(24, 11, 6, 1, '-');
    b.put(4, 14, 'a');
    TLE.ROOM_DEFS.belfry_2 = {
      id: 'belfry_2', name: 'Throne of the Unsung', zone: 'belfry', mapPos: [3, -1], boss: 'vareth',
      bossRect: [9, 5, 23, 10], bossSpawn: [25, 14],
      grid: b.done(),
      exits: [
        { x: 1.3, y: 13.2, w: 1.6, h: 2.4, to: 'belfry_1', spawn: 'c' },
      ],
    };
  }
})();
