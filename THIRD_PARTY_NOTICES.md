# Third-Party Open-Source Notices

Mixel Toolbox (`mixel-games/mixel-toolbox`) builds upon and adapts open-source modules from the following projects. We gratefully acknowledge their authors and retain their respective licenses below.

---

## 1. Misakago/langcore-live2d-studio (MIT License)

- Source: https://github.com/Misakago/langcore-live2d-studio
- Adapted components:
  - `packages/live2d-engine/src/bezierWarp.ts` (4x4 Cubic Bezier surface FFD, 1D Bezier path deformer, coupled `MultiPendulumChain` Physics3 solver, CHI 2012 `OneEuroFilter`)
  - `packages/live2d-tracker/src/faceTracker.ts` (Offline MediaPipe ARKit 52 Blendshapes face tracking, One-Euro filtering, Privacy Point-Cloud visualization, Web Audio microphone lip-sync)
  - WebGL2 Hardware Stencil anime shader architecture (dynamic bangs forehead cast shadow, translucent brows/lashes over bangs, 7-layer Eye Jelly & 5-layer AIUEO/VBridger mouth passes)

> MIT License — Copyright (c) Misakago / langcore-live2d-studio contributors.

---

## 2. haskaomni/koma-rig (MIT License)

- Source: https://github.com/haskaomni/koma-rig
- Adapted components:
  - `packages/live2d-engine/src/idleChoreographer.ts` (8-act organic idle choreographer & pointer-yield blending)
  - `packages/live2d-engine/src/importers.ts` (`komarig/v1` & `komarig-history/v1` ZIP archive compatibility)
  - `packages/live2d-engine/src/webgl2Renderer.ts` (tight alpha-pruned ArtMesh analyzer with 3x3 dilation, unified 3x3 Quadratic Bezier Head Warp Cage with Synthesize-Corners damping, aspect-correct isotropic 2D rotation, hover wireframe highlighting)
  - `packages/live2d-creator/src/localDecomposer.ts` (zero-API-key client-side silhouette/neck-pinch 5-layer decomposer)
  - `packages/live2d-creator/src/partRegistration.ts` (1:1 Head ROI cropping/compositing & 2%–98% alpha quantile registration QA + retry prompt builder)
  - `apps/live2d-studio/worker/index.ts` (Cloudflare Workers static assets + SSE streaming `/api/decompose` pattern, rebuilt by Mixel with OpenRouter-first channels & C-08 SSRF/credential isolation guards)
  - `apps/live2d-studio/src/services/historyStorage.ts` & `apps/live2d-studio/src/utils/stageRecorder.ts` (IndexedDB binary-Blob project history & tight-silhouette 1080p MP4/WebM stage video recorder)

> MIT License — Copyright (c) haskaomni / koma-rig contributors.

---

## 3. Google MediaPipe Tasks Vision (Apache License 2.0)

- Package: `@mediapipe/tasks-vision` & `face_landmarker.task`
- Bundled locally under `apps/live2d-studio/public/mediapipe/` for 100% offline, zero-CDN privacy-first webcam tracking.
- License: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0).

---

## 4. Built-in Demo Character Artwork (Mixel Open Core Notice)

All built-in demonstration character artwork shipped in `apps/live2d-studio/public/models/` (`Mixel-Chan` and `Serena Lite`) is 100% original Mixel artwork created specifically for this open-source toolbox. No third-party character artwork from external repositories is included.
