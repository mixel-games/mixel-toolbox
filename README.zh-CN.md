<div align="center">

# Mixel Toolbox — 开源免 SDK WebGL2 Live2D 角色工坊、独立播放器 SDK 与 AI 自动绑定套件

**在浏览器中一键将单张二次元立绘变成 60 FPS 可动 WebGL2 2.5D Live2D 角色：原生上眼睑帘幕眨眼、弹性捏脸与抖动猫耳物理、4 KB 离线 FFT 5 元音口型、100% 离线 ARKit 52 隐私面捕、原生分层 Adobe `.psd` 导出、零 React 独立 `@mixel/live2d-player` SDK（支持 `.mixel2d.zip` / `.livliv` / PNGTuber），以及 AI Agent MCP 自动质检修复。**

[![在线免费体验](https://img.shields.io/badge/在线免费体验-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/tools/live2d)
[![免登录试玩 2.0 看板娘](https://img.shields.io/badge/免登录试玩-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/tools/live2d/c/mixel-chan)
[![Mixel 创作工具箱](https://img.shields.io/badge/创作工具箱-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/toolbox)
[![MIT 开源协议](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 免 SDK](https://img.shields.io/badge/引擎-WebGL2_免_SDK-7c3aed?style=for-the-badge)](#仓库结构与子包说明)
[![离线 ARKit 52 + FFT](https://img.shields.io/badge/面捕-离线_ARKit_52_+_FFT_口型-0ea5e9?style=for-the-badge)](#3-100-离线-arkit-52-隐私面捕与-4-kb-fft-5-元音口型mixel-live2d-tracker)

[English](./README.md) · **简体中文**

</div>

> **Mixel Toolbox 是什么？**  
> **Mixel Toolbox**（`mixel-games/mixel-toolbox`）是由 [Mixel](https://mixel.games) 开源的 MIT 协议 WebGL2 2.5D 角色创作、绑定与播放套件。旗下主打工具 **Mixel Live2D Studio** 与轻量嵌入式播放器 **`@mixel/live2d-player`** 均 **无需任何闭源 Live2D Cubism SDK 授权**、**零外部 CDN 依赖**，支持防锁定开放导出（可直接导入 Cubism/Photoshop 的**分层 `.psd`**、`.mixel2d.zip`、零 CDN 纯净 HTML5 模板包、1080p 舞台视频与 OBS 绿幕源）。

<p align="center">
  <a href="https://mixel.games/tools/live2d">
    <img src="./docs/studio-mixel-chan-dark.png" alt="Mixel Live2D Studio 黑曜工坊 — 34 层 2K 无损 WebGL2 Mixel-Chan 2.0 演示" width="100%" />
  </a>
</p>

---

## 在线免费体验（零配置 · 无需自带 API Key）

不想本地搭建环境？直接在 **[Mixel 官方平台](https://mixel.games)** 体验在线版 **Mixel Live2D Studio** 或免登录互动角色卡片：

| 官方入口 | 核心能力 | 立即访问 |
| :--- | :--- | :--- |
| **Mixel Live2D Studio（在线版）** | 导演舞台、16 组表情、12 套动作、弹性捏脸、AI 拆层（Mixel 积分或自带 Key）、PSD / H5 / OBS 导出 | **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** |
| **Mixel-Chan 2.0 互动角色卡** | 免登录体验 34 层 2K 无损 WebGL2 看板娘、4K 级 Stencil 星芒眼、5 元音口型与跨层弹性捏脸 | **[mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan · 猫耳特写版** | 近景捏脸游乐场：物理驱动实时抖动猫耳、动态舞台贴纸与 `害羞 → 半眯眼盯 → 鼓脸` 递进反应 | **[mixel.games/tools/live2d/c/mixel-chan-neko](https://mixel.games/tools/live2d/c/mixel-chan-neko)** |
| **Mixel 创作工具箱总览** | 一站式聚合 Live2D 工坊、Pixel 像素台、AI 游戏工坊、Agent/MCP 接入与游戏上传 | **[mixel.games/toolbox](https://mixel.games/toolbox)** |
| **Mixel AI 游戏工坊** | 对话直出可玩 2D/3D 网页游戏，直接嵌入 `@mixel/live2d-player` 打造活角色 | **[mixel.games/create](https://mixel.games/create)** |
| **Mixel Studio 开源桌面端** | `<120MB` 轻量跨平台 AI 游戏创作桌面端，原生支持 Claude Code / Codex / Cursor / OpenCode | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## 实机效果一览

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="上眼睑帘幕眨眼动力学与刚性果冻眼特写" />
      <p align="center"><strong>原创上眼睑帘幕眨眼动力学</strong><br/>商业级三段非对称眨眼包络（<code>66ms</code> 速闭 → <code>48ms</code> 实闭停顿 → <code>140ms</code> 弹性回弹），上睫毛与眼皮 1:1 刚性焊接下压，瞳孔在 WebGL2 硬件 Stencil 内零压扁变形。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="OpenRouter 自带 Key 与 Mixel AI 积分双通道面板" />
      <p align="center"><strong>OpenRouter 自带 Key + Mixel 积分双通道</strong><br/>本地支持 OpenRouter / Google AI Studio / 自定义 HTTPS 代理；线上直连 Mixel 官方积分通道，上游失败自动 100% 退还积分。</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-anchor-mesh.png" alt="8 点可视化锚点校准与 ArtMesh 网格视图" />
      <p align="center"><strong>8 点可视化锚点校准 & ArtMesh 网格</strong><br/>直接在画布上拖拽微调五官与头部旋转枢纽，实时透视紧致 Alpha 网格、Crown-Weld 防裂发与 SoftParts 区域。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-mobile-dressup.png" alt="33 层御姐自由换装引擎移动端界面" />
      <p align="center"><strong>导演舞台、33 层自由换装与移动端适配</strong><br/>内置 1.75m 黄金比例示范模型（<code>Serena Lite</code>），支持 9 大混搭槽位、HSL 异瞳美瞳、4 套手臂姿态、16 组表情、12 套动作及 4 层伪 3D 教堂视差。</p>
    </td>
  </tr>
</table>

---

## 核心技术与 V2.0 新特性

### 1. 免 SDK WebGL2 渲染引擎、上眼睑帘幕与跨层触控物理（`@mixel/live2d-engine`）
- **上眼睑帘幕眨眼（`blinkEnvelope.ts` + `webgl2Renderer.ts`）**：三段非对称商业眨眼曲线（`66ms` 速闭 → `48ms` 全闭停顿 → `140ms` 弹性微过冲回弹），眼白上沿/上睫毛/折痕 1:1 联动下压，瞳孔在 Stencil 裁剪内保持 100% 刚性不压扁；区分静息闭眼与 `^ ^` 笑眼，内置 `0.25x` 慢放质检。
- **跨层 SoftParts 触控物理引擎（`softParts.ts`）**：
  - **弹性捏脸（`cheek`）**：按压凹陷 + 弹性拖拽拉伸 + 雅可比防折叠约束 + Q 弹回弹，同时自动保护五官图层不变形。
  - **递进式情绪反应状态机**：轻戳触发 `shy（害羞）` → 长按 ≥ 0.65s 进入 `jitome（半眯眼盯）` → 连续戳 5 次以上触发 `puffed（鼓脸气鼓鼓）`，全程平滑渐变不闪回。
  - **抖动兽耳与柔体惯性（`ear` / `mass`）**：支持物理惯性猫耳/发饰/丝带随机自然抖动、摸头回弹以及呼吸/说话联动柔体。
- **导演舞台与锚点贴纸（`DirectorDock.tsx` + `StageStickersOverlay.tsx`）**：内置 **16 组可调强度表情预设**、**12 套动作演出**，以及跟随头动实时投影的动态锚点（头顶、太阳穴、脸颊、眉心），一键贴合猫耳、星芒与情绪气泡。
- **零依赖分层 Adobe `.psd` 导出（`psdWriter.ts`）**：生成严格遵循 Adobe PSD v1 规范（8-bit RGB + Straight Alpha，PackBits RLE 压缩）的多图层工程文件，自动按 Live2D 规范分好文件夹（`01_BackHair`、`02_Body_Outfit` 等）并写入 UTF-16BE 中文图层名与合并缩略图——可直接用 **Live2D Cubism Editor、Photoshop、Clip Studio Paint、Photopea、GIMP** 无缝二次精修。

### 2. 零 React 独立嵌入式播放器 SDK（`@mixel/live2d-player`）
只需几行代码即可将可动 2.5D 角色嵌入任意网页、AI 伴侣或 HTML5 游戏：
- **一套 API 通吃全生态格式**：支持 `.mixel2d.zip`、**`.livliv`**（`livliv-model` v4/v3 只读兼容）、**LobeHub `manifest.json`**、`komarig/v1`、`langcore` `rig.json`，以及 **1–3 张图的 PNGTuber**（`loadPngTuber`）。
- **开箱即活**：内置光标跟随（`Attend`）、帘幕眨眼、自然呼吸、Physics3 级联物理、捏脸互动与实时锚点投影（`getAnchors()`）。

```ts
import { createPlayer } from '@mixel/live2d-player';

const player = createPlayer(document.querySelector('canvas')!);
await player.load('https://mixel.games/toolbox/live2d-studio/models/mixel-chan.mixel2d.zip');

player.setExpression('happy');
player.playMotion('greet_bow');
player.setVowel('A', 0.85);
const anchors = player.getAnchors();
```

### 3. 100% 离线 ARKit 52 隐私面捕与 4 KB FFT 5 元音口型（`@mixel/live2d-tracker`）
- **零外部 CDN 离线面捕**：本地内置 MediaPipe WASM 与 `face_landmarker.task`，配合 CHI 2012 One-Euro 滤波与 **隐私点云模式**（绝不显示或上传原始摄像头画面）。
- **4 KB 自校准 FFT 共振峰 5 元音口型（`vowelFormant.ts`）**：零外部依赖的基 2 Cooley-Tukey FFT 共振峰分析，自动适应不同音色与麦克风底噪（`centerDb` 自校准），实时驱动精准的 **`A / I / U / E / O`** 五元音嘴型。

### 4. OpenRouter 优先 AI 拆层 & 零 Key 本地快拆（`@mixel/live2d-creator`）
- **零 API Key 本地 5 层快拆**：拖入或 `Ctrl+V` 粘贴立绘即刻动起来，0 费用、0 配置。
- **AI 无遮挡精细拆层（6 层极速 / 12 层精细）**：支持 OpenRouter BYOK、Google AI Studio、自定义 HTTPS 代理，以及 [mixel.games/tools/live2d](https://mixel.games/tools/live2d) 官方 AI 创作积分直连（失败 100% 自动退费）；内置高领颈塞规范、`1:1` 头部 ROI、青色安全 `#00FF00` 亚像素绿幕抠图、2%–98% 分位数配准质检与 C-08 SSRF 安全隔离。

### 5. AI Agent 自动质检修复 CLI & MCP 工具（`@mixel/live2d-rig-cli` + `skills/mixel-live2d-studio`）
- **CLI 质检与一键修复**：支持 `inspect`（输出 `0–100` 质量评分与结构化缺陷码）与 `fix`（自动修复瞳孔未裁剪、头发裂开、Z 轴错序、左右眼颠倒，并自动注入 SoftParts 捏脸与抖耳配置）。
- **Mixel MCP 原生接入**：通过 `https://mixel.games/mcp` 暴露 `inspect_live2d_rig` 与 `patch_live2d_rig`，开箱适配 Antigravity / Claude Code / Codex / Cursor（完整指南见 [`skills/mixel-live2d-studio/SKILL.md`](./skills/mixel-live2d-studio/SKILL.md)）。

---

## 仓库结构与子包说明

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 渲染器、帘幕眨眼、SoftParts、分层 PSD 导出器、贝塞尔/Physics3 与导入器
│   ├── live2d-player/          # @mixel/live2d-player  — 零 React 独立 WebGL2 播放器 SDK（.mixel2d.zip / .livliv / LobeHub / PNGTuber）
│   ├── live2d-tracker/         # @mixel/live2d-tracker — 离线 MediaPipe ARKit 52、One-Euro 滤波、隐私点云与 4 KB FFT 5 元音口型
│   ├── live2d-creator/         # @mixel/live2d-creator — 本地 5 层快拆、1:1 头部 ROI、OpenRouter/Gemini 管线与 C-08 SSRF 防护
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — validate / inspect (0–100 质检) / fix (自动修复) / 绿幕抠图 / .mixel2d.zip 打包
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 黑曜工坊导演台 + Cloudflare Worker SSE 代理
├── skills/
│   └── mixel-live2d-studio/    # AI 编程助手 Skill（适配 Antigravity / Claude Code / Codex / Cursor）
├── docs/                       # 工坊实机截图与文档素材
└── wrangler.jsonc              # Cloudflare Workers + Static Assets 一键部署配置
```

---

## 快速开始

```bash
git clone https://github.com/mixel-games/mixel-toolbox.git
cd mixel-toolbox
npm install

npm run dev           # 本地启动 Mixel Live2D Studio（零 Key 即刻体验）
npm run typecheck     # 全仓 6 个 workspace 严格 TypeScript 检查
npm test              # 运行引擎、Player SDK、FFT 元音、C-08 安全、ROI 与 CLI 修复单测
npm run build         # 构建 100% 可离线运行的静态工坊产物
npm run build:player  # 构建独立可嵌入的 @mixel/live2d-player 库产物
npm run deploy:cf     # 一键部署至 Cloudflare Workers + Static Assets
```

### CLI 模型质检、自动修复与打包

```bash
node packages/live2d-rig-cli/src/cli.mjs inspect ./path/to/rig.model.json --json
node packages/live2d-rig-cli/src/cli.mjs fix ./path/to/rig.model.json --out ./fixed.json --add-ears
node packages/live2d-rig-cli/src/cli.mjs validate ./path/to/rig.model.json
node packages/live2d-rig-cli/src/cli.mjs pack ./path/to/model-dir ./out/character.mixel2d.zip
```

---

## 常见问题（FAQ）

### 商用需要购买 Live2D Cubism SDK 授权吗？
**不需要。** Mixel Toolbox 与 `@mixel/live2d-player` 均采用 **MIT 协议** 开源，渲染完全运行在自研免 SDK 的 WebGL2 引擎上，不依赖任何闭源 Live2D Cubism 运行时。

### 可以导出分层 PSD 到 Photoshop 或 Live2D Cubism 继续精修吗？
**可以。** 在工坊点击 **导出 → 分层 Adobe PSD（`.psd`）**，内置零依赖 `psdWriter` 会生成标准 PSD v1 文件，按 Live2D 规范自动分组（`01_BackHair`、`02_Body_Outfit` 等）并保留中文图层名，可直接导入 Live2D Cubism Editor、Photoshop、Clip Studio Paint、Photopea 与 GIMP。

### 开启摄像头面捕或麦克风 5 元音口型会上传隐私数据吗？
**不会。** ARKit 52 面捕（本地 MediaPipe WASM）与 5 元音口型（4 KB 本地 FFT 共振峰分析）全部在浏览器本地运行，零网络上传；开启 **隐私点云模式** 后连本地画面都不会显示原始摄像头视频。

### `@mixel/live2d-player` 支持播放 `.livliv` 或 2 张图的 PNGTuber 吗？
**支持。** 一套统一 API 同时支持 `.mixel2d.zip`、`.livliv`（v4/v3 只读）、LobeHub `manifest.json`、`komarig/v1`、`langcore` 以及 1–3 张图片的 PNGTuber。

---

## 探索 Mixel 创作者生态

- **Live2D 角色工坊（在线版）**：[https://mixel.games/tools/live2d](https://mixel.games/tools/live2d)
- **Mixel-Chan 2.0 免登录互动卡片**：[https://mixel.games/tools/live2d/c/mixel-chan](https://mixel.games/tools/live2d/c/mixel-chan)
- **Mixel 创作工具箱**：[https://mixel.games/toolbox](https://mixel.games/toolbox)
- **AI 游戏工坊**：[https://mixel.games/create](https://mixel.games/create)
- **发现与试玩 AI 原生游戏**：[https://mixel.games](https://mixel.games)
- **开发者文档与 MCP / CLI 接入**：[https://mixel.games/developers](https://mixel.games/developers)
- **Mixel Studio 开源桌面端**：[https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## 开源协议与致谢

- 本仓库采用 **[MIT License](./LICENSE)** 开源 — Copyright (c) 2026 Mixel (`mixel-games`)。
- 致谢 `Misakago/langcore-live2d-studio`（MIT）、`haskaomni/koma-rig`（MIT）及 Google MediaPipe Tasks Vision（Apache-2.0），完整模块来源说明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
- 内置示范角色美术素材（`Mixel-Chan 2.0` 与 `Serena Lite`）均为 Mixel 100% 原创。
