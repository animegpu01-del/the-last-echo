# ComfyUI connection — inspection results & setup

## What was checked on this machine (2026-12-21)

| Check | Result |
| --- | --- |
| ComfyUI folder / executable / shortcut in Desktop, Documents, Downloads, Pictures, AppData\Local, Program Files, Start Menu | **Not found** |
| Server listening on ComfyUI default port 8188 (also probed 7860/5000/3000/8000/8080) | **Nothing listening** |
| `GET http://127.0.0.1:8188/system_stats` | Connection refused — no server |
| Running Python processes | None |
| `python` on PATH | WindowsApps Store stub only (no real interpreter tested) |
| GPU | Intel HD Graphics 520 (integrated, ~1 GB reported) — no NVIDIA GPU |

Conclusion: ComfyUI is **not currently installed/running** on this PC, so no
ComfyUI assets can be generated yet. Nothing was assumed; re-run the check
any time with `tools\comfyui-client.ps1`.

## Backup taken before any asset work

- Git tag **`backup/pre-comfy-assets`** (= commit `219f2ee`) pushed to origin.
  The in-game procedural art remains untouched until real, validated ComfyUI
  assets exist; restoring is `git checkout backup/pre-comfy-assets`.

## How to enable ComfyUI (pick one)

**Option A — ComfyUI Desktop (easiest, Windows):** install from
comfy.org download, launch it, and leave the server running
(it serves the API on `http://127.0.0.1:8188` by default).

**Option B — Portable/manual ComfyUI:** unzip ComfyUI portable, run
`run_nvidia_gpu.bat` (or `run_cpu.bat`), which starts the same local API.

Then tell me the install path and that the server is running. I will:

1. `tools\comfyui-client.ps1 -Action check` → verify `/system_stats`.
2. `tools\comfyui-client.ps1 -Action models` → list checkpoints/LoRAs from
   `/object_info` and adapt `workflows/pixel_art_api_template.json` to the
   installed nodes (incl. a transparency-capable workflow, e.g. LayerDiffuse
   or a rembg node, if present — base txt2img PNGs are opaque).
3. Generate a small validation batch first (hero idle frame), QC it, and only
   then produce the full library into `assets/…` with metadata (see
   `assets/metadata.example.json`), validate transparency/dimensions, and
   integrate into the game behind the existing animation system.

## Security notes

- ComfyUI's local API needs **no account, password or API key** — it binds to
  localhost by default. Do not expose it to the network / do not port-forward.
- Never paste credentials into prompts, workflows, or repo files. If your
  install prompts for a HuggingFace token (model downloads), enter it only in
  ComfyUI's own UI on this machine.
- GPU caveat: with only Intel HD 520 graphics, SDXL model generation will be
  very slow (possibly impractical). A small SD 1.5 pixel-art checkpoint at
  512px is the realistic starting point on this hardware; batch sizes will be
  kept small and each frame verified before integration.

## Art direction lock (all batches)

White-hooded warrior reference only: white hood with two tufts, dark face/
visor, compact white outfit, orange scarf, short sword. 16-bit pixel art,
crisp outlines, consistent palette/proportions/pixel density. Realistic
expectation: AI output is a starting point — frames that don't match the
reference are regenerated, never integrated as-is.
