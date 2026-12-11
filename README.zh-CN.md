<div align="center">

# Mixel Toolbox — 开源免 SDK WebGL2 Live2D 角色工坊、3D 虚拟直播间、音频台与独立播放器 SDK

**在浏览器中一键将单张二次元立绘变成 60 FPS 48 层可动 WebGL2 2.5D 虚拟主播：内置头号 48 层 2K 超模全身旗舰「绯月纱夜」（前后双层飘动格纹短裙 `SkirtBillow V2` + 一键秒摘戴玫瑰金眼镜 + S 曲线腰身律动 + 重感呼吸胸动 `BustPhysics V2` + 轻摆/背手双臂姿 + 16 种舞蹈演艺动作）与 47 层旗舰「黑羽凛音」（单眼 9 层 + 5 套高定秒换），6 套剧场级 3D 虚拟直播间 + 2D×3D 轮廓逆光融合、4 轨 BGM/环境音/TTS 语音混音台、6DoF 离线 ARKit 52 面捕、4 KB FFT 5 元音口型、原生分层 Adobe `.psd` 导出、独立 `@mixel/live2d-player` SDK 与 AI Agent MCP 自动质检修复。**

[![在线免费体验](https://img.shields.io/badge/在线免费体验-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/zh-cn/tools/live2d)
[![48层全身旗舰 绯月纱夜](https://img.shields.io/badge/48层全身旗舰-绯月纱夜_Hizuki_Saya-e11d48?style=for-the-badge&logoColor=ffffff)](https://mixel.games/zh-cn/tools/live2d/c/hizuki-saya)
[![47层旗舰 黑羽凛音](https://img.shields.io/badge/47层旗舰-黑羽凛音_Kuroha_Rin-a855f7?style=for-the-badge&logoColor=ffffff)](https://mixel.games/zh-cn/tools/live2d/c/kuroha-rin)
[![免登录试玩 2.0 看板娘](https://img.shields.io/badge/免登录试玩-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/zh-cn/tools/live2d/c/mixel-chan)
[![Mixel 创作工具箱](https://img.shields.io/badge/创作工具箱-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/zh-cn/toolbox)
[![MIT 开源协议](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 免 SDK](https://img.shields.io/badge/引擎-WebGL2_免_SDK-7c3aed?style=for-the-badge)](#仓库结构与子包说明)
[![6DoF 离线面捕](https://img.shields.io/badge/面捕-6DoF_ARKit_52_+_FFT_口型-0ea5e9?style=for-the-badge)](#4-100-离线-6dof-arkit-52-面捕与-4-kb-fft-5-元音口型)

[English](./README.md) · **简体中文** · [日本語](./README.ja.md) · [한국어](./README.ko.md)

</div>

> **Mixel Toolbox 是什么？**  
> **Mixel Toolbox**（`mixel-games/mixel-toolbox`）是由 [Mixel](https://mixel.games/zh-cn) 开源的 MIT 协议 WebGL2 2.5D 虚拟主播工坊与创作者工具箱。旗下 **Mixel Live2D Studio** 与轻量嵌入式播放器 **`@mixel/live2d-player`** 均 **无需任何闭源 Live2D Cubism SDK 授权**、**零外部 CDN 依赖**，支持防锁定开放导出（可直接导入 Cubism/Photoshop 的**分层 `.psd`**、`.mixel2d.zip`、零 CDN 纯净 H5 模板包、带混音的 1080p MP4/WebM 视频与 OBS 绿幕推流源）。

<p align="center">
  <a href="https://mixel.games/zh-cn/tools/live2d">
    <img src="./docs/studio-hero-saya.png" alt="Mixel Live2D Studio — 48 层 2K 超模全身旗舰绯月纱夜（飘动格纹短裙 × S 曲线腰身律动 × 玫瑰金眼镜 × 娇羞背手姿态）" width="100%" />
  </a>
</p>

---

## Mixel 桌宠 Lite

打开 [Live2D Studio](https://mixel.games/zh-cn/tools/live2d)，下载 Windows x64 **v0.1.2 未签名预览版**，并将角色导出为 `.mixelpet` 文件。用桌宠 Lite 打开角色文件，即可在透明置顶浮窗显示角色。

从托盘或右键菜单打开 **衣柜**。服装会即时应用，并按角色保存。拖动角色可移动浮窗，悬停可触发短动作，也可从托盘切换鼠标穿透。当前预览安装包适用于 Windows x64。

## 在线免费体验（零配置 · 无需自带 API Key）

直接在 **[Mixel 官方平台](https://mixel.games/zh-cn)** 打开在线版 **Mixel Live2D Studio** 或免登录互动角色卡片：

| 官方入口 | 核心能力 | 立即访问 |
| :--- | :--- | :--- |
| **Mixel Live2D Studio（在线版）** | 48 层全身旗舰、`SkirtBillow V2` 飘裙 + S 曲线腰身律动、6 套 3D 直播间、高定秒换衣橱、4 轨 BGM/TTS 导演台、AI 拆层与 PSD / H5 / OBS 导出 | **[mixel.games/zh-cn/tools/live2d](https://mixel.games/zh-cn/tools/live2d)** |
| **绯月纱夜 · 48 层超模旗舰卡** | 免登录体验 **48 激活层（总计 51 层）** 全身旗舰：前后双层飘动格纹百褶短裙（风吹大幅飘起不露洞）、玫瑰金眼镜秒摘戴、S 曲线律动、`BustPhysics V2` 重感呼吸胸动与双臂姿切换 | **[mixel.games/zh-cn/tools/live2d/c/hizuki-saya](https://mixel.games/zh-cn/tools/live2d/c/hizuki-saya)** |
| **黑羽凛音 · 47 层旗舰卡** | 免登录体验 **47 激活层（含 5 套穿搭共 51 层）** 2K 旗舰：单眼 9 层精拆、`BustPhysics V2` 重感呼吸胸动、5 段流瀑长发与 5 套高定穿搭 | **[mixel.games/zh-cn/tools/live2d/c/kuroha-rin](https://mixel.games/zh-cn/tools/live2d/c/kuroha-rin)** |
| **Mixel-Chan 2.0 互动角色卡** | 免登录体验 34 层 2K 无损 WebGL2 看板娘、4K 级 Stencil 星芒眼、5 元音口型、6 套服饰与弹性捏脸 | **[mixel.games/zh-cn/tools/live2d/c/mixel-chan](https://mixel.games/zh-cn/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan · 猫耳特写版** | 近景捏脸游乐场：物理驱动实时抖动猫耳、动态贴纸与 `害羞 → 半眯眼盯 → 鼓脸` 递进反应 | **[mixel.games/zh-cn/tools/live2d/c/mixel-chan-neko](https://mixel.games/zh-cn/tools/live2d/c/mixel-chan-neko)** |
| **Mixel 创作工具箱总览** | 一站式聚合 Live2D 工坊、Pixel 像素台、AI 游戏工坊、Agent/MCP 接入与游戏上传 | **[mixel.games/zh-cn/toolbox](https://mixel.games/zh-cn/toolbox)** |
| **Mixel AI 游戏工坊** | 对话直出可玩 2D/3D 网页游戏，直接嵌入 `@mixel/live2d-player` | **[mixel.games/zh-cn/create](https://mixel.games/zh-cn/create)** |
| **Mixel Studio 开源桌面端** | `<120MB` 轻量跨平台 AI 游戏创作桌面端，原生支持 Claude Code / Codex / Cursor / OpenCode | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## 实机效果一览

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-saya-closeup.png" alt="48 层 2K 全身旗舰绯月纱夜面部特写与可摘戴玫瑰金眼镜" />
      <p align="center"><strong>绯月纱夜 · 48 层超模全身旗舰 &amp; SkirtBillow V2 飘裙物理</strong><br/>前后双层飘动格纹短裙 + 黑丝无缺口补全、一键秒摘戴玫瑰金圆框眼镜、S 曲线腰胯波浪、<code>BustPhysics V2</code> 重感呼吸胸动与背手/轻摆双臂姿。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-gothic-rainy-cafe.png" alt="暗夜玫瑰哥特洋装 × 雨夜爵士咖啡厅" />
      <p align="center"><strong>6 套高定衣橱点击即换 · 联动 3D 场景与主播书桌</strong><br/>像素级锁定的 6 套风格服饰 + 5 色宝石异瞳 60 FPS 热切换，点击换装自动匹配对应 3D 直播间氛围与前景主播桌。</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="上眼睑帘幕眨眼动力学与刚性果冻眼特写" />
      <p align="center"><strong>原创上眼睑帘幕眨眼动力学</strong><br/>三段非对称商业眨眼包络（<code>66ms</code> 速闭 → <code>48ms</code> 实闭停顿 → <code>140ms</code> 弹性回弹），上睫毛 1:1 下压，瞳孔在硬件 Stencil 内零压扁。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="OpenRouter 自带 Key 与 Mixel AI 积分双通道面板" />
      <p align="center"><strong>OpenRouter 自带 Key + Mixel 积分双通道</strong><br/>本地支持 OpenRouter / Google AI Studio / HTTPS 代理；线上直连 Mixel 官方积分通道，上游失败自动 100% 退费。</p>
    </td>
  </tr>
</table>

---

## 核心特性与技术架构

### 1. 6 套剧场级 3D 虚拟直播间 + 2D×3D GPU 轮廓逆光融合
- **6 套手绘日漫虚拟演播室（`Virtual3DRoomCanvas.tsx` + `virtualRoomMath.ts`）**：**赛博霓虹电竞房**、**落日窗边书房**、**樱花夜色神社**、**星空极简播音台**、**雨夜爵士咖啡厅**、**梦境丝绒公主房**；同时全角色开放 **2.5D 哥特圣殿**，支持上传自定义 **图片 / MP4 / WebM 循环视频背景** 与 **景深虚化（0–18 px）**。
- **实时 6DoF 裸眼景深视差与氛围特效**：随转头和摄像头 6DoF 靠近/平移产生反向景深视差，叠加 16 段音频律动 EQ、斜向丁达尔光束、56 片 3D 翻转飘落樱花瓣、流动极光与香槟金星环、窗面滑落雨丝与水晶星芒。
- **WebGL2 2D×3D 环境色与定向轮廓逆光着色器（`webgl2Renderer.ts`）**：头发、双马尾与服饰外轮廓自动吸收当前 3D 房间光源方向与色温，同时保护眼白与瞳孔通透明亮（OBS 绿幕下自动关闭防污染抠像）。
- **前景主播书桌层（`ForegroundDeskOverlay.tsx`）**：随房间主题变换发光桌沿、机械键盘、鼠标与声卡轮廓，并通过 `obsBroadcast.ts` 同步镜像至 OBS 独立输出窗。

### 2. Ultra 48 层全身精拆架构、SkirtBillow V2、BustPhysics V2 与高定衣橱
- **绯月纱夜 · 48 层全身超模旗舰（`builtinModels.ts` + `webgl2Renderer.ts`）**：头号 **48 层 2K 透明 WebP 全身精拆**（共 51 层）——内置 **前后双层格纹百褶短裙（`skirt_front` + `skirt_back`）+ 完整黑丝大腿无缺口补全**（配合 `SkirtBillow V2` 多褶行波与非对称扇形绽放，风吹摆胯大幅飘起绝不穿帮）、**玫瑰金圆框眼镜一键秒摘戴**、**三段式 S 曲线腰身律动（幅度/速度可调）**、**二段 FK 垂臂/娇羞背手双臂姿切换**、**16 种程序化演出动作**（`S 曲线扭腰热舞 / 娇羞歪头偷瞄 / T 台回眸转身 / 大风拂发绽放`）以及 **2× 子步统一重感呼吸胸动 `BustPhysics V2`**（随呼吸自然上提起伏、零头部微动抖动）。
- **黑羽凛音 · 47 层旗舰架构（`ULTRA_47_LAYER_SPEC` + `builtinModels.ts`）**：真正 **47 层 2K 透明 WebP 精拆**（含 4 套额外高定共 51 层）——**单眼精拆 9 层**（眼白 Stencil、独立虹膜、果冻高光、星芒眼、下睫毛、上睫毛帘幕、双眼皮褶皱、闭眼、NB3 `^ ^` 笑眼）、6 种元音口型、5 段流瀑长发物理、`BustPhysics V2` 呼吸胸动，自带 **5 套黄金沙漏高定穿搭**（暗夜机能甜酷、奶霜针织束腰、绯红丝绒哥特、绯樱露肩振袖、珍珠圣歌偶像）。
- **Mixel-Chan 2.0 高定换装画廊**：内置 6 套像素级锁定服饰（**星辉学园制服**、**赛博霓虹潮玩**、**绯樱金绣振袖**、**午后奶霜针织**、**暗夜玫瑰哥特**、**星穹圣歌偶像**）与 5 款宝石美瞳/异瞳，换装时自动联动对应 3D 直播间光效。
- **全角色 5 通道 GPU HSL 实时染色（`wardrobeSolver.ts`）**：100% 模型可用，独立调节 `发色 / 左瞳 / 右瞳（异瞳）/ 服装 / 配饰`，内置 6 套一键配色方案与 Lookbook 存档。
- **自定义 PNG/GIF 拖拽钉选道具 & AI 一键换装（`CustomPropsOverlay.tsx`）**：支持将自定义贴图钉选在头顶、太阳穴、眼部、身体或舞台任意位置，也支持 AI 一键生成新服饰/头饰。

### 3. 4 轨 Web Audio 混音台、语音脚本导演与日语傲娇互动语音
- **4 轨专业音频混音台（`studioAudioEngine.ts` + `AudioMixerSection.tsx`）**：
  1. **场景匹配 BGM**：1.0s 平滑淡入淡出、支持上传本地 MP3，离线独立运行时自动切换 Web Audio 程序化合成乐。
  2. **0 KB 程序化环境音**：窗外雨声、樱花风铃、咖啡馆黑胶底噪、星空氛围垫音。
  3. **三模语音与 TTS 口型同步（`VoiceDirectorSection.tsx` + `voiceScript.ts`）**：支持免费浏览器 Web Speech、**Mixel 托管二次元声线**、**OpenAI 兼容 / 本地 Kokoro & Voicebox** 与本地音频上传；支持台词中嵌入 `[happy]` / `[wink]` / `[nod]` 表情动作指令，并经 4 KB FFT 共振峰分析驱动精准 **`A/I/U/E/O` 五元音口型**。
  4. **触控微音效与侧链自动闪避**：捏脸弹性音、摸头星芒音、鼓脸气泡音，人声说话时自动压低 BGM，并支持 **混音直录 1080p 含声舞台视频**。
- **6 区域日语互动语音（`teaseDialogue.ts`）**：覆盖摸头、捏脸、半眯眼盯、鼓脸、戳衣角与开场问候，自带 5 语实时字幕（英/简中/繁中/日/韩）。

### 4. 100% 离线 6DoF ARKit 52 面捕与 4 KB FFT 5 元音口型
- **零外部 CDN**：本地内置 MediaPipe WASM 与 `face_landmarker.task`。
- **6DoF 虚拟主播融合引擎（`vtuberFusion.ts`）**：欧拉角 + 3D 平移、平滑死区、摄像头+麦克风混合口型、离开自动休眠（AFK Sleep）、自动情绪增益与 **隐私点云模式**。

### 5. 独立播放器 SDK、原生分层 `.psd` 导出与 Agent MCP 自动修复
- **零 React 独立播放器 `@mixel/live2d-player`（约 42 KB gzip）**：一套 API 通吃 `.mixel2d.zip`、`.livliv`（v4/v3 只读）、LobeHub `manifest.json`、`komarig/v1`、`langcore` 与 **1–3 图 PNGTuber**。
- **零依赖分层 Adobe `.psd` 导出（`psdWriter.ts`）**：严格 PSD v1 规范，自动按 Live2D 规范分好文件夹并写入 UTF-16BE 中文图层名，可直接导入 **Live2D Cubism Editor、Photoshop、CSP、Photopea、GIMP**。
- **CLI & MCP 自动质检修复（`@mixel/live2d-rig-cli` + `skills/mixel-live2d-studio`）**：`inspect_live2d_rig`（0–100 评分）与 `patch_live2d_rig` 一键修复。

---

## 仓库结构与子包说明

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 渲染器、2D×3D 逆光、帘幕眨眼、SoftParts、分层 PSD、3D 房间数学与语音脚本引擎
│   ├── live2d-player/          # @mixel/live2d-player  — 零 React 独立 WebGL2 播放器 SDK（.mixel2d.zip / .livliv / LobeHub / PNGTuber）
│   ├── live2d-tracker/         # @mixel/live2d-tracker — 离线 6DoF MediaPipe ARKit 52、VTuber 融合滤波、隐私点云与 4 KB FFT 5 元音口型
│   ├── live2d-creator/         # @mixel/live2d-creator — 本地 5 层快拆、1:1 头部 ROI、OpenRouter/Gemini 管线与 C-08 SSRF 防护
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — validate / inspect (0–100 质检) / fix (自动修复) / 绿幕抠图 / .mixel2d.zip 打包
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 导演台、6 套 3D 直播间、4 轨音频台、OBS 镜像与 CF Worker 代理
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
npm test              # 运行引擎、Player SDK、6DoF 融合、FFT 元音、音频与 CLI 单测
npm run build         # 构建 100% 可离线运行的静态工坊产物
npm run build:player  # 构建独立可嵌入的 @mixel/live2d-player 库产物
npm run deploy:cf     # 一键部署至 Cloudflare Workers + Static Assets
```

---

## 探索 Mixel 创作者生态

- **Live2D 角色工坊（在线版）**：[https://mixel.games/zh-cn/tools/live2d](https://mixel.games/zh-cn/tools/live2d)
- **Mixel-Chan 2.0 免登录互动卡片**：[https://mixel.games/zh-cn/tools/live2d/c/mixel-chan](https://mixel.games/zh-cn/tools/live2d/c/mixel-chan)
- **Mixel 创作工具箱**：[https://mixel.games/zh-cn/toolbox](https://mixel.games/zh-cn/toolbox)
- **AI 游戏工坊**：[https://mixel.games/zh-cn/create](https://mixel.games/zh-cn/create)
- **发现与试玩 AI 原生游戏**：[https://mixel.games/zh-cn](https://mixel.games/zh-cn)
- **Mixel Studio 开源桌面端**：[https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## 开源协议与致谢

- 本仓库采用 **[MIT License](./LICENSE)** 开源 — Copyright (c) 2026 Mixel (`mixel-games`)。
- 致谢 `Misakago/langcore-live2d-studio`（MIT）、`haskaomni/koma-rig`（MIT）及 Google MediaPipe Tasks Vision（Apache-2.0），详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
- 内置示范角色（`Mixel-Chan 2.0`、6 套高定服饰、`Serena Lite`）与 6 套 3D 虚拟直播间均为 Mixel 100% 原创。
