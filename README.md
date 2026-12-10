<div align="center">

# Mixel Toolbox — Open-Source Zero-SDK WebGL2 Live2D Studio

**Turn any single anime illustration into a 60 FPS WebGL2 Live2D avatar in your browser — with eyelid-curtain blinking, offline ARKit 52 face tracking, OpenRouter AI auto-rigging, modular dress-up, and 1-click HTML5 / OBS export.**

[![Try Online Free](https://img.shields.io/badge/Try_Online_Free-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/tools/live2d)
[![Mixel Creator Toolbox](https://img.shields.io/badge/Creator_Toolbox-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/toolbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/Engine-WebGL2_Zero--SDK-7c3aed?style=for-the-badge)](#architecture--packages)
[![Offline ARKit 52](https://img.shields.io/badge/Mocap-Offline_ARKit_52-0ea5e9?style=for-the-badge)](#100-offline-privacy-face-tracking)

**English** · [简体中文](./README.zh-CN.md)

</div>

> **What is Mixel Toolbox?**  
> **Mixel Toolbox** (`mixel-games/mixel-toolbox`) is an open-source (MIT) WebGL2 creator suite built by [Mixel](https://mixel.games). Its flagship tool, **Mixel Live2D Studio**, runs entirely in the browser with **zero proprietary Live2D Cubism SDK**, **zero external CDN dependencies**, and **anti-lock-in exports** (`.mixel2d.zip`, zero-CDN HTML5 game starter ZIP, 1080p stage video, and OBS chroma browser source).

<p align="center">
  <a href="https://mixel.games/tools/live2d">
    <img src="./docs/studio-mixel-chan-dark.png" alt="Mixel Live2D Studio Director Stage — 26-Layer WebGL2 Mixel-Chan Showcase" width="100%" />
  </a>
</p>

---

## Try Online Free (Zero Setup · Zero API Key Required)

Don't want to clone or configure API keys locally? Launch the hosted **Mixel Live2D Studio** directly in your browser on **[Mixel](https://mixel.games)** — free local 5-layer quick-split, 26-layer & 33-layer built-in rigs, offline webcam tracking, and 1-click Mixel AI Credits via OpenRouter:

| Destination | What You Can Do | Link |
| :--- | :--- | :--- |
| **Mixel Live2D Studio (Live App)** | Animate characters, test eyelid-curtain blinking, run AI layer decomposition with Mixel Credits or BYOK, export H5/OBS | **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** |
| **Mixel Creator Toolbox Hub** | Access Live2D Studio, Pixel Workbench, AI Game Workshop, Agent/MCP CLI, and HTML5 Uploader in one hub | **[mixel.games/toolbox](https://mixel.games/toolbox)** |
| **Mixel AI Game Workshop** | Build playable 2D/3D browser games from natural language and embed your Live2D characters directly | **[mixel.games/create](https://mixel.games/create)** |
| **Publish Your HTML5 Game** | Zero-SDK hosting & instant playable share link for exported H5 builds | **[mixel.games/publish](https://mixel.games/publish)** |
| **Mixel Studio Desktop (OSS)** | Cross-platform Electron AI Game Studio (`<120MB`) for Claude Code, Codex, Cursor & OpenCode | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## Visual Highlights

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="Top-Down Eyelid Curtain Blink Kinematics with Rigid Stencil Iris" />
      <p align="center"><strong>Top-Down Eyelid Curtain Kinematics</strong><br/>Asymmetric 3-phase blink (<code>66ms</code> close → <code>48ms</code> hold → <code>140ms</code> elastic reopen) with 1:1 welded lashes and rigid un-squashed iris inside WebGL2 Hardware Stencil.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="Dual-Channel OpenRouter BYOK and Mixel AI Credits Gateway" />
      <p align="center"><strong>OpenRouter BYOK + Mixel Credits Open Core</strong><br/>Bring your own OpenRouter / Google AI Studio / HTTPS relay key locally, or switch to Mixel's hosted OpenRouter Credits channel with automatic error refunds.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-anchor-mesh.png" alt="8-Pin Interactive Landmark Calibration and ArtMesh Wireframe" />
      <p align="center"><strong>8-Pin Visual Anchor Calibration & ArtMesh</strong><br/>Drag facial landmarks directly on the WebGL2 canvas, inspect tight alpha-pruned meshes, and verify Crown-Weld hair locks in real time.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-mobile-dressup.png" alt="33-Layer Modular Dress-Up Engine on Mobile WebGL2" />
      <p align="center"><strong>Modular Dress-Up & Mobile Studio</strong><br/>Built-in 33-layer 1.75m showcase (<code>Serena Lite</code>) with 9 mix-and-match slots, HSL heterochromia contacts, 4 arm poses, and 4-layer pseudo-3D cathedral parallax.</p>
    </td>
  </tr>
</table>

---

## Key Features & Engineering Architecture

### 1. Original Top-Down Eyelid Curtain Blinking & WebGL2 Anime Shaders (`@mixel/live2d-engine`)
Most lightweight web Live2D viewers squash the entire eye texture vertically when blinking — distorting the iris and creating harsh ghosting. Mixel's original **`blinkEnvelope.ts` + `webgl2Renderer.ts`** solves this cleanly:
- **Commercial 3-Phase Asymmetric Blink Curve**: `66ms` fast `EaseInQuad` drop → `48ms` solid `0.000` full-closed hold → `140ms` elastic cubic reopen with subtle micro-overshoot, natural double-blinks, L/R micro-asymmetry, and a built-in **`0.25x` slow-motion inspection mode**.
- **Top-Down Curtain Occlusion**: The sclera top edge, upper eyelash arc, and eyelid crease move together 1:1 while the iris stays **rigid and un-squashed** inside a WebGL2 Hardware Stencil mask (`eye_white` clips `eye_iris` + `eye_highlight`).
- **Dual Closed-Eye States**: Distinct resting closed eyes (`eye_closed_l/r`) vs happy `^ ^` smiling eyes (`eye_smile_l/r`), with `lashThroughBangs` depth continuity and zero-ghosting crossfading.
- **Unified Multi-Tier Deformation**: Renders **Tier 0** (5-layer local split), **Tier 1** (6–12 layer AI auto-rig / `komarig/v1`), and **Tier 2** (26–47 layer Pro rigs) on one unified data-driven WebGL2 pipeline — featuring **16 expressive mood presets** (with intensity scaling & procedural starry-eye sparkles), **12 full-channel procedural motions**, **4 multi-act Showreels**, **5 studio lighting presets**, 4×4 Cubic Bézier FFD, 3×3 Quadratic Head Warp Cage, **Crown-Weld** anti-hair-split locks, dynamic bangs forehead cast shadow, translucent brow-through-bangs, and coupled multi-stage **Physics3** (Eye Jelly, hair cascade, bust, skirt, head-pat & click-bounce).

### 2. 100% Offline Privacy Face Tracking (`@mixel/live2d-tracker`)
- **Zero External CDN**: MediaPipe WASM runtime and `face_landmarker.task` ship locally under `apps/live2d-studio/public/mediapipe/`.
- **ARKit 52 Blendshapes + CHI 2012 One-Euro Filter**: Smooth 60 FPS head yaw/pitch/roll, independent left/right blink, gaze, brow expressions, and AIUEO / VBridger vowel mouth shapes.
- **Privacy Point-Cloud Mode**: Visualizes face landmarks as a stylized point cloud without ever displaying or transmitting raw webcam RGB video.
- **Web Audio Lip-Sync**: Real-time microphone volume-to-mouth mapping when no camera is used.

### 3. OpenRouter-First AI Auto-Rigging & Zero-Key Local Fallback (`@mixel/live2d-creator`)
- **Zero-Key Instant Local Split**: Upload, drag-drop, or `Ctrl+V` paste any anime illustration to animate immediately using the client-side silhouette & neck-pinch 5-layer decomposer — **0 API calls, 0 cost**.
- **AI Multi-Layer Amodal Decomposition (6-Layer Fast / 12-Layer Pro)**:
  - **OpenRouter (Recommended BYOK)**: Unified access to `google/gemini-2.5-flash-image` & `google/gemini-2.5-flash` with a single `sk-or-v1-...` key.
  - **Google AI Studio & Custom HTTPS Relay**: Direct Gemini API or OpenAI-compatible gateway support.
  - **Mixel Hosted Credits Channel**: Available on [mixel.games/tools/live2d](https://mixel.games/tools/live2d) with server-only keys and 100% automatic credit refunds on upstream failure.
- **Production-Grade Registration QA**: Uses **Tall Neck-Plug + Zero-Neck Jawline** amodal prompts, `1:1` Head ROI crops for full-body illustrations, `#00FF00` sub-pixel chroma spill suppression, 2%–98% alpha quantile alignment checks, and 1-click single-part AI repaint.
- **Security Hardened (C-08)**: Strict HTTPS-only SSRF IP/host blocklist, server-key isolation on custom base URLs, and `sessionStorage`-first credential handling (keys never written into exported assets).

### 4. Anti-Lock-In Ecosystem Compatibility & Exports
- **Open Importers**: Drag-and-drop **`.mixel2d.zip`**, **`komarig/v1` (`*_parts.zip`)**, **`komarig-history/v1`**, and **`langcore` `rig.json` ZIP** bundles.
- **1-Click Production Exports**:
  - `.mixel2d.zip` portable rig package (open JSON schema + lossless PNG/WebP parts)
  - `komarig/v1` compatible ZIP archive
  - **Zero-CDN Mixel H5 Starter ZIP** — self-contained HTML5/WebGL2 web page ready to drop into any web game or publish directly on [mixel.games/publish](https://mixel.games/publish)
  - **1080p MP4 / WebM Tight-Silhouette Stage Recording**
  - **OBS Browser Source Mode**: Transparent or chroma-key URL (`?clean=1&bg=chroma&mode=webcam`) for VTuber streaming

---

## Comparison: Mixel Live2D Studio vs Alternatives

| Capability | **Mixel Live2D Studio (MIT)** | Live2D Cubism SDK | Closed Cloud VTuber Apps |
| :--- | :---: | :---: | :---: |
| **Commercial License Fee** | **$0 (MIT Open Source)** | Proprietary SDK license required | Subscription / revenue lock-in |
| **Proprietary Runtime SDK** | **Zero-SDK Pure WebGL2** | Required (`live2dcubismcore`) | Closed binary |
| **Single Image → Live Rig** | **Yes** (Zero-Key Local + OpenRouter AI) | Manual PSD cutting & rigging | Limited / Cloud-locked |
| **Top-Down Eyelid Curtain Blink** | **Built-in (Rigid Stencil Iris)** | Manual deformer rigging | Varies |
| **100% Offline ARKit 52 Mocap** | **Yes (Local WASM + Point-Cloud)** | Requires 3rd-party app | Often cloud-dependent |
| **HTML5 Game Export (Zero-CDN)** | **1-Click Starter ZIP** | Heavy WASM bundle + license | Not supported |
| **Self-Host on Cloudflare Workers** | **1 Command (`npm run deploy:cf`)** | N/A | Not supported |

---

## Architecture & Packages

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 renderer, blink curtain, Bezier/Physics3, wardrobe & importers
│   ├── live2d-tracker/         # @mixel/live2d-tracker — Offline MediaPipe ARKit 52, One-Euro filter, Privacy Point-Cloud, Lip-sync
│   ├── live2d-creator/         # @mixel/live2d-creator — Local 5-layer slicer, 1:1 Head ROI, OpenRouter/Gemini pipeline & SSRF guard
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — CLI for #00FF00 sub-pixel chroma matte, schema validation & .mixel2d.zip packing
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 Obsidian Atelier UI + Cloudflare Worker SSE proxy
├── skills/
│   └── mixel-live2d-studio/    # AI Agent Skill for Antigravity, Claude Code, Codex & Cursor
├── docs/                       # Studio screenshots & visual documentation
└── wrangler.jsonc              # 1-command Cloudflare Workers + Static Assets deployment config
```

### Built-In Original Showcase Models (MIT Open Core)
1. **Mixel-Chan (`mixel-chan.mixel2d.zip`, 26 layers)** — Official Mixel mascot rig featuring separated upper/lower eyelashes, dual resting & happy `^ ^` closed eyes, Stencil Eye Jelly, reverse-parallax ears, translucent brows over bangs, and full ARKit 52 support.
2. **Serena Lite (`serena-lite`, 33 layers)** — 1.75m 8.3-head Onee-San modular dress-up showcase with 9 mix-and-match wardrobe slots, HSL heterochromia contacts, 4 articulated arm poses with `blocksArmPose` coat guard, and a 4-layer pseudo-3D Blood-Moon Cathedral backdrop.

---

## Quick Start

### Prerequisites
- Node.js `>= 20.0.0` (tested on Node 22)
- Modern Chromium / Firefox / Safari browser with WebGL2

### 1. Run Locally (Zero API Key Needed)

```bash
git clone https://github.com/mixel-games/mixel-toolbox.git
cd mixel-toolbox
npm install
npm run dev
```

Open the local URL printed by Vite (`http://localhost:5173`). Both built-in showcase rigs, offline ARKit 52 face tracking, and Zero-Key Local Split work immediately out of the box.

### 2. Run Typecheck, Tests & Production Build

```bash
npm run typecheck   # Strict TypeScript check across all 5 workspaces
npm test            # Engine, Blink Curtain, C-08 SSRF security, ROI & CLI tests
npm run build       # Production static bundle (apps/live2d-studio/dist)
```

### 3. CLI: Validate & Pack Custom `.mixel2d.zip` Models

```bash
# Validate a folder containing rig.json + PNG/WebP layers
node packages/live2d-rig-cli/src/cli.mjs validate ./path/to/model-dir

# Pack into a portable .mixel2d.zip archive
node packages/live2d-rig-cli/src/cli.mjs pack ./path/to/model-dir ./out/character.mixel2d.zip
```

### 4. Self-Host on Cloudflare Workers (Static Assets + Hardened BYOK SSE Proxy)

```bash
npm run deploy:cf
```

> **Security Tip**: Never commit `.env` or `.dev.vars`. For BYOK usage, users can paste their OpenRouter or Google AI Studio key directly in the in-app **AI Channel & Credits** modal (stored in `sessionStorage` by default), or you can configure server secrets via `wrangler secret put OPENROUTER_API_KEY`.

### 5. Use with AI Coding Agents (Antigravity / Claude Code / Codex / Cursor)
This repository ships a ready-to-use agent skill at [`skills/mixel-live2d-studio/SKILL.md`](./skills/mixel-live2d-studio/SKILL.md) covering amodal decomposition, `mixel.live2d.rig.v1` JSON schemas, ARKit 52 tracking, and Mixel HTML5 publishing workflows.

---

## Frequently Asked Questions (FAQ)

### Can I use Mixel Live2D Studio commercially without a Live2D Cubism SDK license?
**Yes.** Mixel Toolbox is released under the **MIT License** and renders entirely on our own zero-SDK WebGL2 engine (`@mixel/live2d-engine`). It does not link, bundle, or require any proprietary Live2D Cubism runtime binaries.

### Does webcam face tracking send my video to a server?
**No.** Face tracking runs **100% locally in your browser** using bundled MediaPipe WASM weights (`apps/live2d-studio/public/mediapipe/`). You can also enable **Privacy Point-Cloud Mode** so raw webcam frames are never even drawn to the screen.

### Can I animate my own illustration without paying for an AI API key?
**Yes.** Drop or paste (`Ctrl+V`) any character PNG/JPG/WebP into the Creator Workbench and select **Zero-Key Local Split** to generate a live 5-layer WebGL2 rig instantly in your browser. When you want full 6-layer or 12-layer amodal separation (clean behind-hair, closed eyelids, open mouth cavity, neck-plug), use your own **OpenRouter** key or try the hosted **Mixel AI Credits** channel at [mixel.games/tools/live2d](https://mixel.games/tools/live2d).

### How do I embed an exported character into an HTML5 game or website?
Click **Export → Mixel H5 Starter ZIP** inside Mixel Live2D Studio. It generates a self-contained, zero-CDN HTML5/WebGL2 package that runs offline, embeds cleanly inside any iframe or game canvas, and can be published in seconds on [mixel.games/publish](https://mixel.games/publish).

### How do I use Mixel Live2D Studio as an OBS Studio VTuber overlay?
Click **Export → Copy OBS Browser Source URL** (or append `?clean=1&bg=chroma&mode=webcam` to the studio URL). Add a Browser Source in OBS Studio, apply a Chroma Key filter (or use transparent background), and stream at 60 FPS with offline ARKit 52 tracking.

### What is the difference between self-hosting this repo and using `mixel.games/tools/live2d`?
This repository contains the complete MIT open-source WebGL2 engine, offline tracker, CLI, and BYOK studio UI. The hosted version at **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** adds zero-setup cloud access, unified **Mixel AI Credits** (OpenRouter proxy with automatic failure refunds, no API key required), and seamless publishing into the [Mixel](https://mixel.games) game creator ecosystem.

---

## Explore the Mixel Ecosystem

Mixel is an AI-native web game platform & open-core creator ecosystem:

- **Live2D Character Studio**: [https://mixel.games/tools/live2d](https://mixel.games/tools/live2d)
- **Creator Toolbox Hub**: [https://mixel.games/toolbox](https://mixel.games/toolbox)
- **AI Game Workshop**: [https://mixel.games/create](https://mixel.games/create)
- **Discover & Play Web Games**: [https://mixel.games](https://mixel.games)
- **Developers, CLI & MCP OAuth**: [https://mixel.games/developers](https://mixel.games/developers)
- **Mixel Studio Desktop (Open Source)**: [https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## License & Attribution

- Released under the **[MIT License](./LICENSE)** — Copyright (c) 2026 Mixel (`mixel-games`).
- Gratefully builds upon MIT-licensed modules from `Misakago/langcore-live2d-studio` and `haskaomni/koma-rig`, plus Apache-2.0 Google MediaPipe Tasks Vision — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for complete attributions.
- All built-in demo character artwork (`Mixel-Chan` and `Serena Lite`) is 100% original Mixel artwork.
