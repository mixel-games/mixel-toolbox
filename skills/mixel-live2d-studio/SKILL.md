---
name: mixel-live2d-studio
description: Build, decompose, rig, face-track, and export zero-SDK WebGL2 Live2D anime avatars with Mixel Live2D Studio (mixel-games/mixel-toolbox). Covers Amodal Solid-Fill & Tall Neck-Plug NB3 decomposition, 1:1 Head ROI alignment, unified WebGL2 47-part shaders (Eye Jelly, AIUEO/VBridger, bangs shadow, brow-through-bangs), offline ARKit 52 privacy tracking, modular dress-up, and 1-click export to .mixel2d.zip / OBS / mixel.games.
---

# Mixel Live2D Studio Agent Skill

Use this skill whenever creating, rigging, troubleshooting, or publishing a zero-SDK WebGL2 Live2D character using `mixel-games/mixel-toolbox`.

## Progressive Reference Index

Read ONLY the reference needed for the current task:
1. [01-amodal-decomposition-and-head-roi.md](./references/01-amodal-decomposition-and-head-roi.md) — Nano Banana 3 `AMODAL_SOLID_RULE`, **Tall Neck-Plug + Zero-Neck Jawline**, `1:1` Head ROI for full-body characters, `#00FF00` sub-pixel chroma matting, and 2%–98% quantile pixel-registration QA.
2. [02-rig-v1-schema-and-webgl2.md](./references/02-rig-v1-schema-and-webgl2.md) — `mixel.live2d.rig.v1` JSON schema, `komarig/v1` & `langcore` import parity, WebGL2 Hardware Stencil clipping, Crown-Weld hair lock, Physics3 chains, and modular `wardrobe` / `blocksArmPose` solver.
3. [03-arkit52-tracking-and-ui.md](./references/03-arkit52-tracking-and-ui.md) — 100% offline MediaPipe ARKit 52 setup, One-Euro filter tuning, Privacy Point-Cloud mode, 8-pin interactive landmark calibration, and desktop/mobile responsive chrome.
4. [04-export-qa-and-mixel-publish.md](./references/04-export-qa-and-mixel-publish.md) — `@mixel/live2d-rig-cli` validation/packing, 1080p tight-silhouette stage recording, OBS transparent/chroma URLs, and Mixel H5 publishing rules.

## Quick End-to-End Workflow

1. **Generate or ingest a front-facing symmetrical character** on pure `#00FF00` chroma green or transparent RGBA.
2. **Decompose into solid amodal layers** (either via in-browser BYOK NB3 Creator / Zero-Key Local Slicer, or offline via `#00FF00` matting + pixel-diff facial extraction).
3. **Validate & pack** with `node packages/live2d-rig-cli/src/cli.mjs pack <modelDir> <out.mixel2d.zip>`.
4. **Drop `.mixel2d.zip` into Mixel Live2D Studio**, verify live gaze/blink/Physics3/Crown-Weld/8-pin calibration, and export to `.mixel2d.zip`, 1080p MP4/WebM, OBS source, or Mixel H5 starter ZIP.
