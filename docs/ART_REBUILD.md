# Ultimate Visual Reconstruction — progress report

Date: 2026-12-21 · Backup tag before this work: `backup/pre-elder-rebuild` (= `e0ca678`).
References saved to `references/wise_elder_reference.png` and
`references/monsters_bestiary_reference.png` (1536×1024, copied from the
uploaded images found in Pictures\Saved Pictures).

## Tooling status (honest)

- ComfyUI was re-checked before this rebuild (`tools\comfyui-client.ps1 -Action check`):
  **still not running** on this machine (no install found previously, port 8188 closed).
  Per the brief ("if generation tools are unavailable, continue with the other
  available development tasks"), all art below is **procedurally recreated in code**
  from the references — no ComfyUI-generated frames are claimed. The ComfyUI
  pipeline (client, workflow template, asset folders, metadata schema) from the
  previous step remains ready the moment a server is started.

## 1. The Wise Elder (NEW recurring NPC)

One sage — same face, beard, pointed hat, gold belt/hat buckle and staff —
with automatic regional forms driven by the current room's kingdom
(`js/sprites.js` `drawElder`, palette selected by `npc.zone`):

| Kingdom | Form | Robe / trim / crystal | Signature |
| --- | --- | --- | --- |
| Forgotten Sanctuary (hub) | Normal sage | dark blue / gold / cyan | calm blue aura motes |
| Whispering Forest (grove_1) | Green Wizard | deep green / gold / green | leaf particles |
| Drowned Kingdom (tarn_1) | Blue Sage | ocean blue / silver / light blue | translucent fluttering wings, bubbles |
| Ashen Foundry (forge_1) | Red Mage | crimson / gold / orange | rising embers |
| Black Citadel (belfry_1) | Dark Sorcerer | black-violet / violet / violet | violet motes |

Animations wired to real interactions (`js/game.js`):
**idle** (breathing), **portal** (swirl arrival, first entry per room),
**surprise** (first approach), **talk** (beard/mouth motion during dialogue),
**point** (first-meet hint, staff raised), **cast** (first-meet in the Tarn,
orb flare + ring), **gift** (after first dialogue; grants +30 Echo blessing once
per kingdom), **think** (repeat talks, "…" glyph), **sad** (talking while at ≤2 HP),
**wave** (farewell after dialogue), plus a shuffling **walk** bob used on arrival
transitions. Dialogue is original lore text per kingdom (Arden / Black Knight hints).

## 2. Monsters — bestiary reskin (AI & hitboxes unchanged)

Every existing enemy archetype now has **five kingdom variants** matching the
bestiary roster names/colors (`js/sprites.js` `S.enemy`, zone stamped at spawn):

- **crawler** → Echo Crawler · Thorn Beast · Abyssal Fish · Lava Hound · Shadow Stalker
- **drimmer** (floater/shooter) → Sanctum Slime · Forest Wisps · Water Wraith · Flame Imp · Phantom
- **flyer** (diver) → Shadow Bat · Pixie · Deep Horror · Steam Machine · Soul Reaper
- **wisp** (teleporter) → Ritual Cultist · Dryad Sprite · Tide Serpent · Gear Construct · Dark Mage
- **turret** (stationary) → Ruin Golem · Mushroom Golem · Coral Horror · Iron Sentinel · Black Warden
- **warden** (knight, guarding) → Hollow Knight · Spirit Warden (antler helm) · Sea Guardian (trident) · Blaze Knight · Void Knight

30 distinct looks cover the named roster (the remaining bestiary names —
Guardian Spear, Sentinel, Vine Creeper, Spirit Deer, Sea Guardian's kin,
Ocean Knight, Forge Golem, Magma Slime, Dread Devourer — are represented by
the closest archetype variants above rather than unique new enemy classes;
see "Unfinished" below). Attack telegraphs preserved (warden windup glow,
turret charge glow, flyer dive, wisp fade).

## 3. Bosses

- **The Corrupted Guardian** — existing vault sentinel renamed to the bestiary
  identity (crystal-core golem look already matches); mechanics unchanged.
- **The Black Knight** (final boss) — cloak recolored from regal violet to the
  bestiary's crimson-and-black flowing cape; mechanics/phases unchanged.
- Gloamroot, the Bellwright and Morrow keep their encounters and names
  (their regions/environments were upgraded instead; see §4).

## 4. Environment upgrades (layouts/collision untouched)

`js/art.js` `drawBackground` now adds per-kingdom animated dressing over the
existing parallax layers: pulsing **rune circles** (Sanctuary), **falling
leaves/spores** (Forest), **waterfall streaks + bubbles** (Drowned Kingdom),
**heat glow + rising embers** (Foundry), **black crystal clusters + violet
motes** (Citadel). Terrain tiles, platforms and secrets are unchanged.

## 5. Hero protection

`js/hero.js`, hero hitboxes, movement/combat/abilities: **untouched** this round.

## Unfinished / not claimed

- ComfyUI-generated PNG frames: **none yet** (server not installed/running —
  see `docs/COMFYUI_SETUP.md`). All art above is procedural canvas recreation
  in the same style; transparent AI frames + sprite-sheet metadata can drop
  into `assets/` and replace these drawings once ComfyUI is available.
- Elder animations not implemented as separate poses: sitting, laughing, love.
  (Portal entry, walking shuffle, talking, pointing, thinking, surprise, sad,
  waving, gift-giving and casting are implemented.)
- 40 unique enemy sprites: delivered as 30 archetype×kingdom variants with
  distinct features; several bestiary names share an archetype silhouette.
- Ancient Wyrm / Fallen King as separate boss encounters: not added —
  Morrow (serpent of the Tarn) and the Bellwright occupy those slots
  mechanically; renaming/reskinning them as new bosses was judged too
  disruptive to story locks this round.
- Boss idle/walk/heavy-specific sprite poses: existing procedural boss art
  retained (only Guardian renamed, Black Knight recolored).

## Verification

Fresh-tab checks: Elder appearance + dialogue/animations in all five
kingdoms, enemy variants visible in their regions, Corrupted Guardian fight
still triggers, pause/HUD unaffected, hero unchanged, 0 console errors.
