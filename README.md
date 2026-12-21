# The Last Echo

A hand-drawn 2D Metroidvania that runs entirely in your browser — no install, no build step, no external assets.

You are **Wren**, the last echo of Solmere. The Gloam has swallowed the songs of the kingdom, and the bells have fallen silent. Explore five interconnected zones, awaken four lost abilities, best four bosses, and ring the bell that hangs in the Silent Belfry.

Everything you see and hear is generated in code: character sprites, environments, lighting, particles, music and sound effects are all drawn on a Canvas 2D surface and synthesized live with the Web Audio API.

![The Last Echo — Echo Pulse in Hearthglow Rest](docs/screenshot.jpg)

## Play

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari), or play the hosted version on GitHub Pages:

**https://animegpu01-del.github.io/the-last-echo/**

Progress is saved automatically to your browser's local storage in three save slots.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | `A` / `D` or arrow keys |
| Aim strike up / down | Hold `↑` or `↓` (down in mid-air) while striking |
| Jump | `Space` or `Z` (hold for a higher jump; press against a wall to wall-jump) |
| Strike | `J` or `X` — hold to charge **Bellbreaker** once found |
| Dash (**Echo Step**) | `Shift` or `C` |
| Echo Pulse | `K`, `L` or `V` — costs 25 Echo |
| Mend / Interact | `E` (hold to mend wounds; costs 33 Echo) |
| Interact only | `F` |
| Pause / Satchel | `Esc` or `P` |
| Map | `Tab` or `M` |

On first launch the game asks **WHERE DO YOU WANT TO PLAY?** — PC (keyboard/mouse) or Mobile (touch). Your choice is remembered and can be switched at any time in the pause menu or Settings; key bindings are remappable on the Controls screen. The canvas fills the screen edge-to-edge (with a Fullscreen option in Settings) and touch controls can be resized and made transparent.

Touch controls (virtual stick + buttons) are multi-touch, so you can move, jump and strike at the same time.

Gamepads are not required; save slots, settings and control reference are available from the title screen and pause menu.

## Features

- **Opening cinematic** — a skippable ~74-second animated prologue ("The Kingdom That Forgot Its Name"): Elyndra's glory, Arden training his child, the Black Knight's betrayal, the gift of the small sword and orange cloth, the collapse, and the awakening.
- **Five kingdoms to explore** — The Forgotten Sanctuary, The Whispering Forest, The Drowned Kingdom, The Ashen Foundry and The Black Citadel — with branching paths, secret rooms, benches, merchants and NPCs.
- **Abilities that open the world** — Echo Step (dash through veils), Bellbreaker (charged heavy strike that shatters cracked walls), Echo Pulse (piercing projectile) and Tidecall (mid-air jump), plus wall-jumping.
- **Five bosses** — the Forgotten Guardian, Gloamroot, the Bellwright, Morrow of the Tarn and the Black Knight, each with distinct patterns, telegraphs and a second wind.
- **Charms and relics** — equip two charms at a time (Ember, Hearth, Moss, Thistle, Wayfarer) and recover relics to raise your vitality.
- **Playable hero with a full animation set** — the little white-hooded wanderer with a dark visor face, orange scarf and short silver sword, drawn procedurally with idle (both facings), walk, run, jump (rise / apex / fall), light and heavy sword slashes in three directions (wind-up / swing / impact / recovery), the falling down-slash, Echo Step dash with blue speed streaks, Echo Pulse cast, energy charging, hurt recoil and a full collapse-and-respawn defeat.
- **The Wise Elder & bestiary reskin** — one recurring elderly sage who changes form per kingdom (blue sanctuary, green forest, winged blue tarn, red foundry, dark citadel) with portal/point/cast/talk/think/sad/wave/gift animations, and every enemy redrawn as its kingdom's bestiary creature (Echo Crawler, Thorn Beast, Water Wraith, Lava Hound, Void Knight…) with AI and hitboxes unchanged. See `docs/ART_REBUILD.md`.
- **Zero dependencies** — plain HTML, CSS and classic JavaScript files. Open `index.html` straight from disk or serve it from any static host.

## Project layout

```
index.html            entry point and script order
style.css             page, canvas and touch-control styling
favicon.svg           browser tab icon
js/core.js            utilities, input handling, save storage
js/audio.js           procedural music and sound effects
js/world.js           zones, palettes, abilities, charms, relics, story text
js/maps_a.js          room layouts (Vault and Glimmergrove)
js/maps_b.js          room layouts (Cinderworks, Mirror Tarn, Silent Belfry)
js/art.js             procedural environment and lighting art
js/sprites.js         enemies, NPCs, pickups and props
js/hero.js            Wren: character rig, poses, effects and Echo Pulse art
js/player.js          player controller, combat and abilities
js/enemies.js         enemy types and projectiles
js/bosses.js          first two boss encounters
js/bosses_b.js        last two boss encounters
js/ui.js              HUD, dialogue, title, saves, pause, settings, controls
js/ui_screens.js      satchel, shop, map, ending and credits screens
js/cinematic.js       opening cinematic ("The Kingdom That Forgot Its Name")
js/game.js            game loop, rooms, saving, quests and progression
```

## Development

No build tools are needed. Edit any file under `js/` and refresh the browser. Scripts are loaded in dependency order from `index.html` as classic `<script>` tags, so the game also works from a `file://` URL.

## Credits

Design, code, art and audio: created as an original project. Hollow Knight–inspired atmosphere, wholly original world, characters and mechanics.

## License

All rights reserved by the author. No license file is included yet — add one (for example MIT) if you want others to reuse the code.
