<div align="center">

# Mixel Toolbox — Open-Source Zero-SDK WebGL2 Live2D Studio, 3D VTuber Rooms, Voice Mixer & Player SDK

**Turn any single anime illustration into a 60 FPS 48-layer WebGL2 2.5D VTuber avatar in your browser — featuring our #1 full-body flagship Hizuki Saya · 48L (layered billowing crimson plaid skirt `SkirtBillow V2`, toggleable rose-gold glasses, S-curve contrapposto hip sway, weighty `BustPhysics V2`, dual Open-Sway/Behind-Back arm poses & 16 choreography motions) + Kuroha Rin · 47L (9 layers/eye + 5 instant-swap outfits), 6 cinematic 3D virtual streaming rooms with 2D×3D rim-light harmonization, 4-track Web Audio BGM/TTS/SFX mixer, 6DoF offline ARKit 52 face tracking, 4 KB FFT 5-vowel lip-sync, layered Adobe PSD export, standalone `@mixel/live2d-player` SDK, and Agent MCP auto-refining.**

[![Try Online Free](https://img.shields.io/badge/Try_Online_Free-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/tools/live2d)
[![48-Layer Flagship Hizuki Saya](https://img.shields.io/badge/48--Layer_Flagship-Hizuki_Saya-e11d48?style=for-the-badge&logoColor=ffffff)](https://mixel.games/tools/live2d/c/hizuki-saya)
[![47-Layer Flagship Kuroha Rin](https://img.shields.io/badge/47--Layer_Flagship-Kuroha_Rin-a855f7?style=for-the-badge&logoColor=ffffff)](https://mixel.games/tools/live2d/c/kuroha-rin)
[![Mixel-Chan 2.0 Card](https://img.shields.io/badge/Zero--Login_Demo-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/tools/live2d/c/mixel-chan)
[![Mixel Creator Toolbox](https://img.shields.io/badge/Creator_Toolbox-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/toolbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/Engine-WebGL2_Zero--SDK-7c3aed?style=for-the-badge)](#architecture--packages)
[![Offline 6DoF ARKit 52](https://img.shields.io/badge/Mocap-6DoF_ARKit_52_+_FFT_LipSync-0ea5e9?style=for-the-badge)](#4-offline-6dof-arkit-52-face-tracking--4-kb-fft-5-vowel-lip-sync)

**English** · [简体中文](./README.zh-CN.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md)

</div>

> **What is Mixel Toolbox?**  
> **Mixel Toolbox** (`mixel-games/mixel-toolbox`) is an open-source (MIT) WebGL2 2.5D VTuber studio, AI character rigging pipeline, and standalone playback SDK built by [Mixel](https://mixel.games). Both **Mixel Live2D Studio** and **`@mixel/live2d-player`** run 100% in the browser with **zero proprietary Live2D Cubism SDK**, **zero external CDN dependencies**, and **anti-lock-in exports** (layered **Adobe `.psd`** ready for Cubism/Photoshop, `.mixel2d.zip`, zero-CDN HTML5 game starter ZIP, audio-muxed 1080p MP4/WebM stage video, and OBS chroma browser source).

<p align="center">
  <a href="https://mixel.games/tools/live2d">
    <img src="./docs/studio-hero-saya.png" alt="Mixel Live2D Studio — Hizuki Saya 48-Layer Full-Body 2K Flagship with SkirtBillow V2, S-Curve Hip Sway, Toggleable Rose-Gold Glasses & Behind-Back Pose" width="100%" />
  </a>
</p>

---

## Mixel Desktop Pet Lite

[Open Live2D Studio](https://mixel.games/tools/live2d) to download the Windows x64 **v0.1.2 unsigned preview** and export your character as a `.mixelpet` file. Open that file with Desktop Pet Lite to display the character in a transparent, always-on-top window.

Use the tray or right-click menu to open **Wardrobe…**. Outfit changes show immediately and are saved per character. Drag the character to move the window, hover to trigger a short reaction, or toggle click-through from the tray. The preview installer is available for Windows x64.

## Try Online Free (Zero Setup · Zero API Key Required)

Launch **Mixel Live2D Studio** or play with zero-login interactive character cards directly in your browser on **[Mixel](https://mixel.games)**:

| Destination | What You Can Do | Link |
| :--- | :--- | :--- |
| **Mixel Live2D Studio (Live App)** | 48-layer full-body flagship, `SkirtBillow V2` + S-Curve hip sway, 6 cinematic 3D rooms, instant couture dress-up, 4-track BGM/TTS mixer, AI auto-rigging, PSD / H5 / OBS export | **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** |
| **Hizuki Saya · 48L Full-Body Card** | Zero-login **48 active layers (51 total)** tall hourglass flagship: layered front+back billowing crimson plaid skirt over amodal thighs, 1-click toggleable rose-gold glasses, weighty `BustPhysics V2`, S-curve hip sway & dual Open-Sway/Behind-Back arm poses | **[mixel.games/tools/live2d/c/hizuki-saya](https://mixel.games/tools/live2d/c/hizuki-saya)** |
| **Kuroha Rin · 47L Flagship Card** | Zero-login **47 active layers (51 total)** 2K rig: **9 layers per eye**, `BustPhysics V2`, 5-stage cascading hair waves & 5 instant-swap hourglass outfits | **[mixel.games/tools/live2d/c/kuroha-rin](https://mixel.games/tools/live2d/c/kuroha-rin)** |
| **Mixel-Chan 2.0 Interactive Card** | Zero-login 34-layer 2K WebGL2 mascot with 4K-equivalent Stencil eyes, 5-vowel lip-sync, 6 outfits & elastic cheek pinching | **[mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan · Cat-Ear Cut** | Close-up tactile playground with physics-driven twitching cat ears, live stage stickers & escalating `shy → jitome → puffed` reactions | **[mixel.games/tools/live2d/c/mixel-chan-neko](https://mixel.games/tools/live2d/c/mixel-chan-neko)** |
| **Mixel Creator Toolbox Hub** | Access Live2D Studio, Pixel Workbench, AI Game Workshop, Agent/MCP CLI, and HTML5 Uploader in one hub | **[mixel.games/toolbox](https://mixel.games/toolbox)** |
| **Mixel AI Game Workshop** | Build playable 2D/3D browser games from natural language and embed `@mixel/live2d-player` directly | **[mixel.games/create](https://mixel.games/create)** |
| **Mixel Studio Desktop (OSS)** | Cross-platform Electron AI Game Studio (`<120MB`) for Claude Code, Codex, Cursor & OpenCode | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## Visual Showcase

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-saya-closeup.png" alt="Hizuki Saya 48-Layer 2K Closeup with Toggleable Rose-Gold Glasses and 9-Layer Crimson-Rose Eyes" />
      <p align="center"><strong>Hizuki Saya · 48L Full-Body Flagship &amp; SkirtBillow V2</strong><br/>Tall hourglass silhouette with layered front+back billowing plaid skirt over amodal thighs, 1-click toggleable rose-gold glasses, S-curve hip sway, weighty <code>BustPhysics V2</code> &amp; dual arm poses.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-gothic-rainy-cafe.png" alt="Midnight Rose Gothic Lolita inside Rainy Midnight Cafe 3D Studio" />
      <p align="center"><strong>Instant 6-Style Couture Wardrobe & Auto-Paired Stages</strong><br/>Swap full pixel-locked outfits & heterochromia contacts at 60 FPS — each outfit auto-syncs its matching 3D room lighting and foreground broadcast desk.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="Top-Down Eyelid Curtain Blink Kinematics with Rigid Stencil Iris" />
      <p align="center"><strong>Top-Down Eyelid Curtain Kinematics</strong><br/>Asymmetric 3-phase blink (<code>66ms</code> close → <code>48ms</code> hold → <code>140ms</code> elastic reopen) with 1:1 welded lashes and rigid un-squashed iris inside WebGL2 Hardware Stencil.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="Dual-Channel OpenRouter BYOK and Mixel AI Credits Gateway" />
      <p align="center"><strong>OpenRouter BYOK + Mixel Credits Open Core</strong><br/>Bring your own OpenRouter / Google AI Studio / HTTPS relay key locally, or use Mixel's hosted OpenRouter Credits channel with automatic error refunds.</p>
    </td>
  </tr>
</table>

---

## Key Features & Engineering Architecture

### 1. 6 Theatrical 3D Virtual Streaming Rooms & 2D×3D GPU Rim-Light Harmonization
- **6 Painted Anime Studios (`Virtual3DRoomCanvas.tsx` + `virtualRoomMath.ts`)**: `Cyber Neon Studio`, `Golden Lo-fi Study`, `Sakura Night Shrine`, `Starry Cosmic Loft`, `Rainy Midnight Café`, and `Dreamy Velvet Atelier` — plus universal `2.5D Gothic Sanctuary` and custom local **Image / MP4 / WebM looping video backdrops** with live **Bokeh Blur (0–18 px)**.
- **Real-Time 6DoF Parallax & Atmospheric FX**: Smooth reverse-parallax panning & depth zoom driven by head/webcam 6DoF tracking, layered with room-specific real-time effects (16-band audio-reactive EQ, diagonal golden sunbeams, 56 3D tumbling sakura petals, aurora veil & orbiting celestial ring, glistening window rain streaks, crystal sparkles).
- **2D×3D Directional Rim-Light Shader (`webgl2Renderer.ts`)**: Outer silhouette layers (hair, twin-tails, outfits, face rim) dynamically absorb each 3D room's light direction and color temperature while preserving crisp eye whites & pupils (auto-disabled on OBS chroma key).
- **Foreground Streaming Desk Overlay (`ForegroundDeskOverlay.tsx`)**: Theme-matched broadcast desk at `z-[13]` with glowing trim, keyboard, mouse, and audio deck — mirrored live to OBS via `obsBroadcast.ts`.

### 2. Ultra 48-Layer Full-Body Architecture, SkirtBillow V2, BustPhysics V2 & Couture Wardrobes
- **Hizuki Saya · 48L Full-Body Flagship (`builtinModels.ts` + `webgl2Renderer.ts`)**: Crown **48-layer 2K transparent WebP rig** (`51` total layers) featuring **layered front + back billowing plaid micro-skirt** over amodally extended sheer-black thighs (`SkirtBillow V2` multi-pleat traveling wave + asymmetric fan-flare + zero gap), **1-click toggleable rose-gold glasses**, **3-Zone S-Curve Contrapposto Hip Sway Wave**, **2-joint FK arm lag** with switchable `Open Sway` / `Behind Back` arm poses, **16 procedural choreography motions** (`Hip Sway Dance`, `Shy Peek`, `Runway Turn`, `Breeze Bloom`), and **unified 2× sub-stepped `BustPhysics V2`** (smooth breath-driven ribcage heave & torso inertia, zero head-jitter).
- **Kuroha Rin · 47L Flagship (`ULTRA_47_LAYER_SPEC` + `builtinModels.ts`)**: True **47-layer 2K transparent WebP rig** (`51` total layers including 4 extra full outfits) — **9 layers per eye** (Stencil sclera, inpainted iris, Eye Jelly specular, starry sparkle, lower/upper lashes, eyelid crease, resting closed lid, NB3 `^ ^` smile arc), 6 vowel/expression mouths, 5-stage cascading back hair, `BustPhysics V2`, and **5 pixel-locked hourglass outfits** (`Midnight Streetwear`, `Cream Knit × Velvet Corset`, `Crimson Velvet Gothic`, `Crimson Sakura Furisode`, `Pearl Celestial Idol`).
- **Mixel-Chan 2.0 Visual Couture Gallery**: 6 pixel-locked instant-swap outfits (`Academy Starlight`, `Cyber Neon Street`, `Sakura Furisode`, `Cozy Lo-fi Knit`, `Midnight Gothic`, `Starlight Idol`) + 5 gem eye contacts/heterochromia — clicking any outfit automatically syncs its matching 3D virtual studio & lighting.
- **Universal 5-Channel GPU HSL Recolor (`wardrobeSolver.ts`)**: Works on **100% of models** (presets & user uploads) — independently recolor `Hair`, `Left Eye`, `Right Eye (Heterochromia!)`, `Outfit`, and `Accents`, plus 6 one-click studio palettes and Saved Looks.
- **Drag-to-Pin Custom PNG/GIF Props & AI 1-Click Outfit Swap (`CustomPropsOverlay.tsx`)**: Pin custom PNG/GIF props to `head_top`, `temple_l/r`, `eyes`, `body`, or `stage`, or generate new outfits/headwear directly via AI.

### 3. 4-Track Web Audio Studio Mixer, Voice Script Director & Interactive Teasing Dialogue
- **4-Track Mixer (`studioAudioEngine.ts` + `AudioMixerSection.tsx`)**:
  1. **Scene-Matched BGM** with 1.0s crossfade, custom MP3 upload, and zero-dependency Web Audio synth fallback.
  2. **0 KB Procedural Ambience** (`rain`, `breeze_chime`, `cafe_vinyl`, `cosmic`).
  3. **Tri-Mode Voice & TTS (`VoiceDirectorSection.tsx` + `voiceScript.ts`)**: Free Browser Web Speech, **Mixel Hosted Anime Voices**, **OpenAI-compatible / local Kokoro & Voicebox**, or audio clip upload — parsed for inline `[happy]` / `[wink]` / `[nod]` director cues and routed through our 4 KB FFT `VowelFormantAnalyzer` for exact `A/I/U/E/O` lip-sync!
  4. **Tactile Micro-SFX** (cheek-pinch boing, head-pat chime, puffed pop) with **Sidechain Auto-Ducking** and **audio-muxed 1080p MP4/WebM stage recording**.
- **Interactive Japanese Teasing Dialogue (`teaseDialogue.ts`)**: 6 tactile zones (`head_pat`, `cheek_pinch`, `cheek_jito`, `cheek_puffed`, `body_tease`, `intro_greeting`) with live 5-locale subtitles (`EN / 简体中文 / 繁體中文 / 日本語 / 한국어`).

### 4. Offline 6DoF ARKit 52 Face Tracking & 4 KB FFT 5-Vowel Lip-Sync (`@mixel/live2d-tracker`)
- **Zero External CDN**: Local MediaPipe WASM + `face_landmarker.task` bundled under `apps/live2d-studio/public/mediapipe/`.
- **6DoF VTuber Broadcast Fusion (`vtuberFusion.ts`)**: Full Euler head rotation + 3D translation, smooth deadzone, hybrid webcam + mic lip-sync, AFK sleep mode, auto emotion boost, and **Privacy Point-Cloud Mode** (never displays or transmits raw webcam video).
- **4 KB Auto-Calibrating FFT Formant Lip-Sync (`vowelFormant.ts`)**: Zero-dependency Cooley-Tukey FFT formant tracker driving crisp `A / I / U / E / O` mouth visemes for any voice pitch.

### 5. Standalone Player SDK (`@mixel/live2d-player`), Layered `.psd` Export & Agent MCP Refiner
- **Zero-React Embeddable SDK (`@mixel/live2d-player`, ~42 KB gzip)**: Plays `.mixel2d.zip`, **`.livliv`** (`livliv-model` v4/v3 read-only), **LobeHub `manifest.json`**, `komarig/v1`, `langcore` `rig.json`, and **1–3 image PNGTubers** (`loadPngTuber`) on one API with live projected attachment anchors (`getAnchors()`).
- **Zero-Dependency Layered Adobe `.psd` Export (`psdWriter.ts`)**: Strict Adobe PSD v1 (PackBits RLE, UTF-16BE names, Live2D Cubism folder groups `01_BackHair`, `02_Body_Outfit`, etc.) compatible with **Live2D Cubism Editor, Photoshop, Clip Studio Paint, Photopea & GIMP**.
- **AI Agent CLI & MCP Auto-Refiner (`@mixel/live2d-rig-cli` + `skills/mixel-live2d-studio`)**: Automated `0–100` QA scoring (`inspect_live2d_rig`) and 1-command auto-repair (`patch_live2d_rig` / `cli.mjs inspect` & `fix`).

```ts
import { createPlayer } from '@mixel/live2d-player';

const player = createPlayer(document.querySelector('canvas')!);
await player.load('https://mixel.games/toolbox/live2d-studio/models/mixel-chan.mixel2d.zip');
player.setExpression('happy');
player.playMotion('greet_bow');
player.setVowel('A', 0.85);
```

---

## Architecture & Packages

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 renderer, 2D×3D rim light, blink curtain, SoftParts, PSD writer, virtualRoomMath, voiceScript & teaseDialogue
│   ├── live2d-player/          # @mixel/live2d-player  — Standalone zero-React WebGL2 player SDK (.mixel2d.zip, .livliv, LobeHub, PNGTuber)
│   ├── live2d-tracker/         # @mixel/live2d-tracker — Offline MediaPipe 6DoF ARKit 52, VTuber fusion, Privacy Point-Cloud & 4 KB FFT 5-vowel lip-sync
│   ├── live2d-creator/         # @mixel/live2d-creator — Local 5-layer slicer, 1:1 Head ROI, OpenRouter/Gemini pipeline & C-08 SSRF guard
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — CLI for validate, inspect (0–100 QA), fix (auto-repair), chroma matte & .mixel2d.zip packing
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 Director UI, 6 3D Rooms, 4-Track Audio Mixer, OBS Broadcast & CF Worker SSE proxy
├── skills/
│   └── mixel-live2d-studio/    # AI Agent Skill for Antigravity, Claude Code, Codex & Cursor
├── docs/                       # Studio screenshots & visual documentation
└── wrangler.jsonc              # 1-command Cloudflare Workers + Static Assets deployment config
```

---

## Quick Start

```bash
git clone https://github.com/mixel-games/mixel-toolbox.git
cd mixel-toolbox
npm install

npm run dev           # Launch Mixel Live2D Studio locally (0 API key needed)
npm run typecheck     # Strict TypeScript check across all 6 workspaces
npm test              # Engine, Player SDK, 6DoF Fusion, FFT Vowel, Voice/Audio & Rig Refiner tests
npm run build         # Production static studio bundle (apps/live2d-studio/dist)
npm run build:player  # Standalone embeddable @mixel/live2d-player bundle
npm run deploy:cf     # 1-command deploy to Cloudflare Workers + Static Assets
```

---

## Frequently Asked Questions (FAQ)

### Can I use Mixel Live2D Studio and `@mixel/live2d-player` commercially without a Live2D Cubism SDK license?
**Yes.** Mixel Toolbox is MIT open-source and renders purely on our own zero-SDK WebGL2 engine (`@mixel/live2d-engine`). No proprietary Cubism runtime binaries are required.

### Can I export AI-decomposed rigs to Adobe Photoshop or Live2D Cubism Editor?
**Yes.** Click **Export → Layered Adobe PSD (`.psd`)** to generate a strict PSD v1 file with Cubism-ready folder groups and UTF-16BE layer names.

### Does webcam face tracking or voice lip-sync upload my camera/mic data?
**No.** Both 6DoF ARKit 52 tracking (local MediaPipe WASM) and 5-vowel formant lip-sync (4 KB local FFT) run **100% locally in your browser**.

### How do I stream this in OBS Studio with 3D rooms, desk & live audio?
Click **Export → Copy OBS Browser Source URL** (supports `?clean=1&bg=chroma&mode=webcam` or live synced 3D virtual rooms via `obsBroadcast.ts`).

---

## Explore the Mixel Ecosystem

- **Live2D Character Studio (Online)**: [https://mixel.games/tools/live2d](https://mixel.games/tools/live2d)
- **Mixel-Chan 2.0 Interactive Showcase**: [https://mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)
- **Creator Toolbox Hub**: [https://mixel.games/toolbox](https://mixel.games/toolbox)
- **AI Game Workshop**: [https://mixel.games/create](https://mixel.games/create)
- **Discover & Play Web Games**: [https://mixel.games](https://mixel.games)
- **Mixel Studio Desktop (Open Source)**: [https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## License & Attribution

- Released under the **[MIT License](./LICENSE)** — Copyright (c) 2026 Mixel (`mixel-games`).
- Builds upon MIT-licensed modules from `Misakago/langcore-live2d-studio` and `haskaomni/koma-rig`, plus Apache-2.0 Google MediaPipe Tasks Vision — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
- All built-in showcase artwork (`Mixel-Chan 2.0`, 6 couture outfits, `Serena Lite`, and 6 virtual streaming rooms) is 100% original Mixel artwork.
