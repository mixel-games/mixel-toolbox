---
name: mixel-live2d-studio
description: Build, decompose (up to Ultra 47-Layer NB3 rigs with 9-layer eyes & soft bust physics), rig, auto-refine via MCP/CLI, face-track, and embed zero-SDK WebGL2 2.5D anime characters with Mixel Live2D Studio (mixel-games/mixel-toolbox). Covers Nano Banana 3 amodal decomposition, 6 painted 3D virtual streaming rooms, SoftParts squishy cheeks/ears/bust, 4 KB FFT 5-vowel lip-sync, layered Adobe PSD export, standalone @mixel/live2d-player SDK (.mixel2d.zip + .livliv + PNGTuber), and MCP/CLI automated rig inspection & patching.
---

# Mixel Live2D Studio Agent Skill

Use this skill whenever creating, rigging, auto-refining, embedding, or publishing a zero-SDK WebGL2 2.5D character using `mixel-games/mixel-toolbox` and Mixel MCP.

## Progressive Reference Index

Read ONLY the reference needed for the current task:
1. [01-amodal-decomposition-and-head-roi.md](./references/01-amodal-decomposition-and-head-roi.md) — Nano Banana 3 `AMODAL_SOLID_RULE`, **Tall Neck-Plug + Zero-Neck Jawline**, `1:1` Head ROI for full-body characters, cyan-safe `#00FF00` sub-pixel chroma matting, back-hair crown shrink, and 2%–98% quantile pixel-registration QA.
2. [02-rig-v1-schema-and-webgl2.md](./references/02-rig-v1-schema-and-webgl2.md) — `mixel.live2d.rig.v1` JSON schema, `.livliv` / LobeHub / `komarig/v1` / `langcore` import parity, WebGL2 Hardware Stencil clipping, Crown-Weld hair lock, Physics3 chains, SoftParts (`cheek`/`ear`/`mass`), and modular `wardrobe` solver.
3. [03-arkit52-tracking-and-ui.md](./references/03-arkit52-tracking-and-ui.md) — 100% offline MediaPipe ARKit 52 setup, One-Euro filter tuning, 4 KB auto-calibrated FFT formant 5-vowel lip-sync, Privacy Point-Cloud mode, and 8-pin interactive landmark calibration.
4. [04-export-qa-and-mixel-publish.md](./references/04-export-qa-and-mixel-publish.md) — `@mixel/live2d-rig-cli` inspect/fix/pack, layered `.psd` export (Cubism/Photoshop folders), `@mixel/live2d-player` embedding, zero-login `/tools/live2d/c/[slug]` showcase links, and Mixel H5 game publishing.

## Agent Auto-Refiner Workflow (MCP + Local CLI)

When a user reports visual rig defects (unmasked eye pupils, hair splitting on head yaw, inverted Z-order, swapped eyes, or missing squishy cheeks/twitching ears):

1. **Over Mixel MCP (`https://mixel.games/mcp` or local stdio MCP)**:
   - Call `inspect_live2d_rig({ manifest })` to get a `0–100` QA score and structured issue codes.
   - Call `patch_live2d_rig({ manifest, autoRepair: true, addSoftCheeks: true, addSoftEars?: boolean, partZOverrides?, landmarkOverrides? })` to receive a field-by-field diff and repaired manifest.
2. **Locally via `@mixel/live2d-rig-cli`**:
   - Inspect: `node packages/live2d-rig-cli/src/cli.mjs inspect <rig.model.json> --json`
   - Auto-fix: `node packages/live2d-rig-cli/src/cli.mjs fix <rig.model.json> --out <fixed.json> [--add-ears]`
   - Validate & pack: `node packages/live2d-rig-cli/src/cli.mjs pack <modelDir> <out.mixel2d.zip>`

## Standalone Player Embed (`@mixel/live2d-player`)

```ts
import { createPlayer } from '@mixel/live2d-player';

const player = createPlayer(document.querySelector('canvas')!);
await player.load('/models/mixel-chan.mixel2d.zip'); // also reads .livliv & PNGTuber!
player.setExpression('happy');
player.playMotion('greet_bow');
```

## Quick End-to-End Creation Workflow

1. **Generate or ingest a front-facing character** on `#00FF00` chroma green or transparent RGBA.
2. **Decompose** with Nano Banana 3 (OpenRouter BYOK or Mixel AI Credits) or zero-key Local Smart Split.
3. **Audit & auto-fix** via `inspect_live2d_rig` / `patch_live2d_rig` or `mixel-rig fix`.
4. **Export** to layered `.psd` (Cubism/Photoshop ready), `.mixel2d.zip`, zero-CDN HTML5 starter ZIP, OBS chroma source, or shareable zero-login card (`/tools/live2d/c/<slug>`).
