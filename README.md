<div align="center">

# Mixel Toolbox — Open-Source Zero-SDK WebGL2 Live2D Studio, Player SDK & AI Rigging Suite

**Turn any single anime illustration into a 60 FPS WebGL2 2.5D Live2D avatar in your browser — with eyelid-curtain blinking, squishy cheek pinching, twitching ears, 4 KB FFT 5-vowel lip-sync, offline ARKit 52 face tracking, layered Adobe PSD export, standalone `@mixel/live2d-player` SDK (`.mixel2d.zip` / `.livliv` / PNGTuber), and Agent MCP auto-refining.**

[![Try Online Free](https://img.shields.io/badge/Try_Online_Free-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/tools/live2d)
[![Interactive Character Cards](https://img.shields.io/badge/Zero--Login_Demo-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/tools/live2d/c/mixel-chan)
[![Mixel Creator Toolbox](https://img.shields.io/badge/Creator_Toolbox-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/toolbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/Engine-WebGL2_Zero--SDK-7c3aed?style=for-the-badge)](#architecture--packages)
[![Offline ARKit 52](https://img.shields.io/badge/Mocap-Offline_ARKit_52_+_FFT_LipSync-0ea5e9?style=for-the-badge)](#3-100-offline-arkit-52-face-tracking--4-kb-fft-5-vowel-lip-sync)

**English** · [简体中文](./README.zh-CN.md)

</div>

> **What is Mixel Toolbox?**  
> **Mixel Toolbox** (`mixel-games/mixel-toolbox`) is an open-source (MIT) WebGL2 2.5D character creation, rigging, and playback suite built by [Mixel](https://mixel.games). Its flagship web workbench, **Mixel Live2D Studio**, and lightweight embeddable SDK, **`@mixel/live2d-player`**, run with **zero proprietary Live2D Cubism SDK**, **zero external CDN dependencies**, and **anti-lock-in exports** (layered **Adobe `.psd`** ready for Cubism/Photoshop, `.mixel2d.zip`, zero-CDN HTML5 game starter ZIP, 1080p stage video, and OBS chroma browser source).

<p align="center">
  <a href="https://mixel.games/tools/live2d">
    <img src="./docs/studio-mixel-chan-dark.png" alt="Mixel Live2D Studio Obsidian Atelier — 34-Layer 2K WebGL2 Mixel-Chan 2.0 Showcase" width="100%" />
  </a>
</p>

---

## Try Online Free (Zero Setup · Zero API Key Required)

Launch **Mixel Live2D Studio** or play with zero-login interactive character cards directly in your browser on **[Mixel](https://mixel.games)**:

| Destination | What You Can Do | Link |
| :--- | :--- | :--- |
| **Mixel Live2D Studio (Live App)** | Full Director Stage, 16 expressions, 12 motions, squishy cheeks, AI auto-rigging (Mixel Credits or BYOK), PSD / H5 / OBS export | **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** |
| **Mixel-Chan 2.0 Interactive Card** | Zero-login 34-layer 2K WebGL2 mascot with 4K-equivalent Stencil eyes, 5-vowel lip-sync & elastic cheek pinching | **[mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan · Cat-Ear Cut** | Close-up tactile playground with physics-driven twitching cat ears, live stage stickers & escalating `shy → jitome → puffed` reactions | **[mixel.games/tools/live2d/c/mixel-chan-neko](https://mixel.games/tools/live2d/c/mixel-chan-neko)** |
| **Mixel Creator Toolbox Hub** | Access Live2D Studio, Pixel Workbench, AI Game Workshop, Agent/MCP CLI, and HTML5 Uploader in one hub | **[mixel.games/toolbox](https://mixel.games/toolbox)** |
| **Mixel AI Game Workshop** | Build playable 2D/3D browser games from natural language and embed `@mixel/live2d-player` directly | **[mixel.games/create](https://mixel.games/create)** |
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
      <p align="center"><strong>8-Pin Visual Anchor Calibration & ArtMesh</strong><br/>Drag facial landmarks directly on the WebGL2 canvas, inspect tight alpha-pruned meshes, and verify Crown-Weld hair locks & SoftParts zones in real time.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-mobile-dressup.png" alt="33-Layer Modular Dress-Up Engine on Mobile WebGL2" />
      <p align="center"><strong>Director Stage, Modular Dress-Up & Mobile Studio</strong><br/>Built-in 33-layer 1.75m showcase (<code>Serena Lite</code>) with 9 mix-and-match slots, HSL heterochromia contacts, 4 arm poses, 16 expressions, 12 motions & 4-layer pseudo-3D cathedral parallax.</p>
    </td>
  </tr>
</table>

---

## Key Features & Engineering Architecture

### 1. Zero-SDK WebGL2 Engine, Eyelid Curtain & Tactile SoftParts (`@mixel/live2d-engine`)
- **Top-Down Eyelid Curtain Blinking (`blinkEnvelope.ts` + `webgl2Renderer.ts`)**: Commercial 3-phase asymmetric blink (`66ms` `EaseInQuad` drop → `48ms` solid `0.000` hold → `140ms` elastic cubic reopen + micro-overshoot). Sclera top edge, upper lashes, and eyelid crease travel 1:1 while the iris stays **rigid and un-squashed** inside WebGL2 Hardware Stencil clipping, with dual resting (`eye_closed`) vs happy `^ ^` (`eye_smile`) states and `0.25x` slow-mo QA mode.
- **Cross-Layer SoftParts & Tactile Reactions (`softParts.ts`)**:
  - **Squishy Pinchable Cheeks (`cheek`)**: Press dent + elastic pinch-drag with Jacobian anti-fold clamping and bouncy spring recoil, keeping eyes and mouth crisp.
  - **Escalating Touch State Machine**: `quick poke → shy`, `hold ≥ 0.65s → jitome` (half-lidded flustered stare), `5+ pokes → puffed cheeks` with seamless cross-fading.
  - **Twitching Ears & Soft Mass (`ear` / `mass`)**: Spring-inertia animal ears, ribbons, hairpins, head-pat bounce, and breath/talk-coupled secondary motion.
- **Director Stage & Performance Presets (`DirectorDock.tsx`, `StageStickersOverlay.tsx`)**: **16 expression presets** with intensity scaling, **12 choreographed motions**, and live projected attachment anchors (`head_top`, `temple_l/r`, `cheek_l/r`, `eyes`, `brow_center`) for real-time stage stickers and speech bubbles.
- **Zero-Dependency Layered Adobe PSD Export (`psdWriter.ts`)**: Exports strict **Adobe PSD v1** (8-bit RGB + Straight Alpha, PackBits RLE) with Live2D Cubism-ready folder groups (`01_BackHair`, `02_Body_Outfit`, etc.), UTF-16BE Unicode layer names, exact tight pixel rects, and merged RGBA composite — opens directly in **Live2D Cubism Editor, Adobe Photoshop, Clip Studio Paint, Photopea, and GIMP**.

### 2. Standalone Embeddable Player SDK (`@mixel/live2d-player`)
Drop live 2.5D characters into any website, AI companion, or HTML5 game with **zero React** and **zero Cubism SDK**:
- **Universal Single-API Loader**: Plays `.mixel2d.zip`, **`.livliv`** (`livliv-model` v4/v3 read-only), **LobeHub `manifest.json`**, `komarig/v1`, `langcore` `rig.json`, AND **1–3 image PNGTubers** (`loadPngTuber`).
- **Alive Out of the Box**: `Attend` cursor follow, eyelid-curtain blinking, organic breathing, Physics3 hair chains, cheek pinching, and live `getAnchors()` projection.

```ts
import { createPlayer } from '@mixel/live2d-player';

const player = createPlayer(document.querySelector('canvas')!);
await player.load('https://mixel.games/toolbox/live2d-studio/models/mixel-chan.mixel2d.zip');

player.setExpression('happy');
player.playMotion('greet_bow');
player.setVowel('A', 0.85);
const anchors = player.getAnchors(); // { head_top, temple_l, temple_r, cheek_l, cheek_r, eyes, brow_center }
```

### 3. 100% Offline ARKit 52 Face Tracking & 4 KB FFT 5-Vowel Lip-Sync (`@mixel/live2d-tracker`)
- **Zero External CDN**: MediaPipe WASM runtime and `face_landmarker.task` ship locally under `apps/live2d-studio/public/mediapipe/`.
- **ARKit 52 Blendshapes + CHI 2012 One-Euro Filter + Privacy Point-Cloud Mode**: 60 FPS webcam tracking without ever displaying or transmitting raw RGB video.
- **4 KB Auto-Calibrating FFT Formant 5-Vowel Lip-Sync (`vowelFormant.ts`)**: Zero-dependency Cooley-Tukey FFT formant tracker (`back` & `close` dB ratios) that automatically adapts to any voice pitch or microphone (`centerDb`) to drive crisp **`A / I / U / E / O`** mouth shapes in real time.

### 4. OpenRouter-First AI Auto-Rigging & Zero-Key Local Slicer (`@mixel/live2d-creator`)
- **Zero-Key Instant Local Split**: Drop or `Ctrl+V` paste any character image to animate immediately via the client-side 5-layer silhouette & neck-pinch slicer (**0 API calls, 0 cost**).
- **AI Multi-Layer Amodal Decomposition (6-Layer Fast / 12-Layer Pro)**:
  - **OpenRouter (Recommended BYOK)**, **Google AI Studio**, **Custom HTTPS Relay**, or **Mixel Hosted AI Credits** on [mixel.games/tools/live2d](https://mixel.games/tools/live2d) (server-only keys, 100% automatic refund on upstream error).
  - Production registration QA: **Tall Neck-Plug + Zero-Neck Jawline** amodal prompts, `1:1` Head ROI crops, cyan-safe `#00FF00` sub-pixel chroma matting, back-hair crown shrink, 2%–98% quantile alignment checks, and 1-click single-part AI repaint.
  - **C-08 Security Hardened**: Strict HTTPS-only SSRF IP/host blocklist, server-key isolation on custom base URLs, and `sessionStorage`-first credentials.

### 5. Agent Auto-Refiner CLI & MCP Integration (`@mixel/live2d-rig-cli` + `skills/mixel-live2d-studio`)
Automatically diagnose and repair rig defects (`0–100` QA score) from your terminal or AI coding agent (Antigravity, Claude Code, Codex, Cursor):
- **CLI Inspection & Auto-Repair**: Detects unmasked eye pupils, hair splitting on yaw, inverted Z-order, swapped eyes, and missing SoftParts cheeks/ears — then patches manifests with a field-by-field diff.
- **Mixel MCP Tools**: Exposes `inspect_live2d_rig` and `patch_live2d_rig` over `https://mixel.games/mcp` (documented in [`skills/mixel-live2d-studio/SKILL.md`](./skills/mixel-live2d-studio/SKILL.md)).

---

## Comparison: Mixel Toolbox vs Alternatives

| Capability | **Mixel Toolbox (MIT)** | Live2D Cubism SDK | Closed Cloud VTuber Apps |
| :--- | :---: | :---: | :---: |
| **Commercial License Fee** | **$0 (MIT Open Source)** | Proprietary SDK license required | Subscription / revenue lock-in |
| **Proprietary Runtime SDK** | **Zero-SDK Pure WebGL2** | Required (`live2dcubismcore`) | Closed binary |
| **Single Image → Live Rig** | **Yes** (Zero-Key Local + OpenRouter AI) | Manual PSD cutting & rigging | Limited / Cloud-locked |
| **Layered Adobe `.psd` Export** | **Built-in (Cubism/PS Folder Groups)** | Manual authoring | Rarely supported |
| **Embeddable Player SDK** | **`@mixel/live2d-player` (`.mixel2d`, `.livliv`, PNGTuber)** | Heavy Cubism WASM + license | Not supported |
| **Offline ARKit 52 + 5-Vowel FFT** | **Yes (Local WASM + 4 KB Formant FFT)** | Requires 3rd-party app | Often cloud-dependent |
| **Tactile SoftParts (Cheeks / Ears)** | **Built-in (`shy → jitome → puffed`)** | Manual deformer setup | Varies |
| **AI Agent Auto-Refiner (CLI/MCP)** | **Built-in (`inspect` / `fix`)** | Not supported | Not supported |

---

## Architecture & Packages

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 renderer, blink curtain, SoftParts, PSD writer, Bezier/Physics3 & importers
│   ├── live2d-player/          # @mixel/live2d-player  — Standalone zero-React WebGL2 player SDK (.mixel2d.zip, .livliv, LobeHub, PNGTuber)
│   ├── live2d-tracker/         # @mixel/live2d-tracker — Offline MediaPipe ARKit 52, One-Euro filter, Privacy Point-Cloud & 4 KB FFT 5-vowel lip-sync
│   ├── live2d-creator/         # @mixel/live2d-creator — Local 5-layer slicer, 1:1 Head ROI, OpenRouter/Gemini pipeline & C-08 SSRF guard
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — CLI for validate, inspect (0–100 QA), fix (auto-repair), chroma matte & .mixel2d.zip packing
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 Obsidian Atelier Director UI + Cloudflare Worker SSE proxy
├── skills/
│   └── mixel-live2d-studio/    # AI Agent Skill for Antigravity, Claude Code, Codex & Cursor
├── docs/                       # Studio screenshots & visual documentation
└── wrangler.jsonc              # 1-command Cloudflare Workers + Static Assets deployment config
```

### Built-In Original Showcase Models (MIT Open Core)
1. **Mixel-Chan 2.0 (`mixel-chan.mixel2d.zip`, 34 layers · 2K Lossless · 4K Eyes)** — Flagship academy mascot featuring 4K-equivalent Stencil eyes, hand-drawn starry sparkles, 5-vowel mouth shapes, two-stage twin-tail physics, and cross-layer elastic cheek pinching. Try online: [mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan).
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

Open the local URL printed by Vite (`http://localhost:5173`). Both built-in showcase rigs, Director Stage, SoftParts cheek pinching, offline ARKit 52 face tracking, 5-vowel FFT lip-sync, and Zero-Key Local Split work immediately out of the box.

### 2. Typecheck, Tests & Production Builds

```bash
npm run typecheck     # Strict TypeScript check across all 6 workspaces
npm test              # Engine, Player SDK, FFT Vowel, C-08 Security, ROI & Rig Refiner tests
npm run build         # Production static studio bundle (apps/live2d-studio/dist)
npm run build:player  # Standalone embeddable @mixel/live2d-player library bundle
```

### 3. CLI: Inspect, Auto-Fix, Validate & Pack `.mixel2d.zip`

```bash
# Audit any rig manifest for visual/rigging defects (0–100 QA score)
node packages/live2d-rig-cli/src/cli.mjs inspect ./path/to/rig.model.json --json

# Auto-repair Z-order, eye masks, Crown-Weld & inject SoftParts cheeks/ears
node packages/live2d-rig-cli/src/cli.mjs fix ./path/to/rig.model.json --out ./fixed.json --add-ears

# Validate & pack into a portable .mixel2d.zip archive
node packages/live2d-rig-cli/src/cli.mjs validate ./path/to/rig.model.json
node packages/live2d-rig-cli/src/cli.mjs pack ./path/to/model-dir ./out/character.mixel2d.zip
```

### 4. Self-Host on Cloudflare Workers

```bash
npm run deploy:cf
```

> **Security Tip**: Never commit `.env` or `.dev.vars`. Paste your OpenRouter / Google AI Studio key in the in-app **AI Channel & Credits** modal (`sessionStorage` by default), or set server secrets via `wrangler secret put OPENROUTER_API_KEY`.

---

## Frequently Asked Questions (FAQ)

### Can I use Mixel Live2D Studio and `@mixel/live2d-player` commercially without a Live2D Cubism SDK license?
**Yes.** Mixel Toolbox is released under the **MIT License** and renders entirely on our own zero-SDK WebGL2 engine (`@mixel/live2d-engine`). It does not link, bundle, or require any proprietary Live2D Cubism runtime binaries.

### Can I export my AI-decomposed character to Adobe Photoshop or Live2D Cubism Editor?
**Yes.** Click **Export → Layered Adobe PSD (`.psd`)** inside Mixel Live2D Studio. Our zero-dependency `psdWriter` generates a strict Adobe PSD v1 file with Live2D-ready folder groups (`01_BackHair`, `02_Body_Outfit`, etc.) and UTF-16BE layer names compatible with **Live2D Cubism Editor, Photoshop, Clip Studio Paint, Photopea, and GIMP**.

### Does webcam face tracking or microphone lip-sync upload my video/audio?
**No.** Both ARKit 52 face tracking (local MediaPipe WASM) and 5-vowel formant lip-sync (4 KB local Cooley-Tukey FFT) run **100% locally in your browser** with zero network uploads. Enable **Privacy Point-Cloud Mode** to hide raw webcam video completely.

### Can `@mixel/live2d-player` play `.livliv` models or simple 2-image PNGTubers?
**Yes.** `@mixel/live2d-player` natively loads `.mixel2d.zip`, `.livliv` (`livliv-model` v4/v3 read-only), LobeHub `manifest.json`, `komarig/v1`, `langcore` `rig.json`, and 1–3 image PNGTubers (`loadPngTuber`) through one unified API.

### How do I embed an exported character into an HTML5 game or OBS Studio?
- **HTML5 Games**: Export **Mixel H5 Starter ZIP** (zero-CDN, ready to publish at [mixel.games/publish](https://mixel.games/publish)) or import `@mixel/live2d-player` directly in your JS/TS codebase.
- **OBS Studio**: Click **Export → Copy OBS Browser Source URL** (`?clean=1&bg=chroma&mode=webcam`) and stream at 60 FPS with offline ARKit 52 tracking and 5-vowel lip-sync.

### What is the difference between self-hosting this repo and using `mixel.games/tools/live2d`?
This repository contains the complete MIT open-source WebGL2 engine, player SDK, offline tracker, CLI refiner, and BYOK studio UI. The hosted version at **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** adds zero-setup cloud access, unified **Mixel AI Credits** (OpenRouter proxy with automatic failure refunds, no API key required), zero-login shareable character showcase cards (`/tools/live2d/c/<slug>`), and seamless publishing into the [Mixel](https://mixel.games) game ecosystem.

---

## Explore the Mixel Ecosystem

- **Live2D Character Studio (Online)**: [https://mixel.games/tools/live2d](https://mixel.games/tools/live2d)
- **Mixel-Chan 2.0 Interactive Showcase**: [https://mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)
- **Creator Toolbox Hub**: [https://mixel.games/toolbox](https://mixel.games/toolbox)
- **AI Game Workshop**: [https://mixel.games/create](https://mixel.games/create)
- **Discover & Play Web Games**: [https://mixel.games](https://mixel.games)
- **Developers, CLI & MCP OAuth**: [https://mixel.games/developers](https://mixel.games/developers)
- **Mixel Studio Desktop (Open Source)**: [https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## License & Attribution

- Released under the **[MIT License](./LICENSE)** — Copyright (c) 2026 Mixel (`mixel-games`).
- Gratefully builds upon MIT-licensed modules from `Misakago/langcore-live2d-studio` and `haskaomni/koma-rig`, plus Apache-2.0 Google MediaPipe Tasks Vision — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for complete attributions.
- All built-in demo character artwork (`Mixel-Chan 2.0` and `Serena Lite`) is 100% original Mixel artwork.
