<div align="center">

# Mixel Toolbox — 开源免 SDK WebGL2 Live2D 角色工坊与创作工具箱

**在浏览器中一键将单张二次元立绘变成 60 FPS 可动 WebGL2 Live2D 角色：原生上眼睑帘幕眨眼、100% 离线 ARKit 52 隐私面捕、OpenRouter AI 自动拆层、自由换装引擎，以及一键导出纯净 H5 游戏包与 OBS 推流源。**

[![在线免费体验](https://img.shields.io/badge/在线免费体验-mixel.games%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/tools/live2d)
[![Mixel 创作工具箱](https://img.shields.io/badge/创作工具箱-mixel.games%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/toolbox)
[![MIT 开源协议](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 免 SDK](https://img.shields.io/badge/引擎-WebGL2_免_SDK-7c3aed?style=for-the-badge)](#仓库结构与子包说明)
[![离线 ARKit 52](https://img.shields.io/badge/面捕-离线_ARKit_52-0ea5e9?style=for-the-badge)](#2-100-离线-arkit-52-隐私面捕mixel-live2d-tracker)

[English](./README.md) · **简体中文**

</div>

> **Mixel Toolbox 是什么？**  
> **Mixel Toolbox**（`mixel-games/mixel-toolbox`）是由 [Mixel](https://mixel.games) 开源的 MIT 协议 WebGL2 游戏创作者工具箱。旗下首个主打工具 **Mixel Live2D Studio** 完全运行在浏览器内，**无需任何闭源 Live2D Cubism SDK 授权**、**零外部 CDN 依赖**，支持防锁定开放格式（`.mixel2d.zip`、零 CDN 纯净 HTML5 模板包、1080p 舞台视频与 OBS 绿幕源）。

<p align="center">
  <a href="https://mixel.games/tools/live2d">
    <img src="./docs/studio-mixel-chan-dark.png" alt="Mixel Live2D Studio 黑曜工坊 — 26 层 WebGL2 看板娘米可酱演示" width="100%" />
  </a>
</p>

---

## 在线免费体验（零配置 · 无需自带 API Key）

不想本地部署或申请 API Key？直接在 **[Mixel 官方平台](https://mixel.games)** 打开在线版 **Mixel Live2D Studio**——零门槛体验本地免费快拆、内置 26 层看板娘 & 33 层换装示范模型、离线摄像头面捕，以及免 Key 直连 **Mixel AI 积分通道（OpenRouter）**：

| 官方入口 | 核心能力 | 立即访问 |
| :--- | :--- | :--- |
| **Mixel Live2D Studio（在线版）** | 单图一键动起来、体验上眼睑帘幕眨眼、使用 Mixel 积分或自带 Key 进行 AI 拆层并导出 H5 / OBS | **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** |
| **Mixel 创作工具箱总览** | 一站式聚合 Live2D 角色工坊、Pixel 像素台、AI 游戏工坊、Agent/MCP 接入与游戏上传 | **[mixel.games/toolbox](https://mixel.games/toolbox)** |
| **Mixel AI 游戏工坊** | 对话直出可玩 2D/3D 网页游戏，将导出的 Live2D 角色直接嵌入自己的作品 | **[mixel.games/create](https://mixel.games/create)** |
| **免 SDK 上传发布 H5 游戏** | 纯净 HTML5/WebGL 游戏零锁定托管、秒级生成试玩链接 | **[mixel.games/publish](https://mixel.games/publish)** |
| **Mixel Studio 开源桌面端** | `<120MB` 轻量跨平台 AI 游戏创作桌面端，原生支持 Claude Code / Codex / Cursor / OpenCode | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## 实机效果一览

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="上眼睑帘幕眨眼动力学与刚性果冻眼特写" />
      <p align="center"><strong>原创上眼睑帘幕眨眼动力学</strong><br/>商业级三段非对称眨眼包络（<code>66ms</code> 速闭 → <code>48ms</code> 实闭停顿 → <code>140ms</code> 弹性微过冲回弹），上睫毛与眼皮 1:1 刚性焊接下压，瞳孔在 WebGL2 硬件 Stencil 内零压扁变形。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="OpenRouter 自带 Key 与 Mixel AI 积分双通道面板" />
      <p align="center"><strong>OpenRouter 自带 Key + Mixel 积分双通道</strong><br/>本地部署支持 OpenRouter / Google AI Studio / 自定义 HTTPS 代理；在 Mixel 线上可直接走官方积分网关，上游失败自动全额退还积分。</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-anchor-mesh.png" alt="8 点可视化锚点校准与 ArtMesh 网格视图" />
      <p align="center"><strong>8 点可视化锚点校准 & ArtMesh 网格</strong><br/>直接在画布上拖拽微调五官与头部旋转枢纽，实时透视紧致 Alpha 网格与 Crown-Weld 防裂发锁定。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-mobile-dressup.png" alt="33 层御姐自由换装引擎移动端界面" />
      <p align="center"><strong>33 层自由换装与移动端适配</strong><br/>内置 1.75m 黄金比例示范模型（<code>Serena Lite</code>），支持 9 大混搭槽位、HSL 异瞳美瞳、4 套手臂姿态及 4 层伪 3D 教堂视差背景。</p>
    </td>
  </tr>
</table>

---

## 核心技术与差异化优势

### 1. 原创上眼睑帘幕眨眼 & 免 SDK WebGL2 渲染引擎（`@mixel/live2d-engine`）
市面上多数轻量网页 Live2D 方案直接将整块眼睛做纵向压扁，导致瞳孔拉变形且半闭帧出现重影。Mixel 通过原创 **`blinkEnvelope.ts` + `webgl2Renderer.ts`** 彻底解决该痛点：
- **商业级三段非对称眨眼包络**：`66ms` `EaseInQuad` 急速闭合 → `48ms` 扎实 `0.000` 全闭停顿 → `140ms` 弹性三次方微过冲回弹，支持自然双击眨眼、左右眼微异步，并内置 **`0.25x` 慢放检视模式** 逐帧验收。
- **上眼睑自上而下帘幕遮罩**：眼白上沿、上睫毛弧线与双眼皮折痕 1:1 刚性焊接联动下压，下睫毛锚定不动，瞳孔与高光在 WebGL2 硬件 Stencil 裁剪内保持 **100% 刚性不压扁**。
- **静息闭眼与笑眼双态分离**：区分自然静息闭眼（`eye_closed_l/r`）与开心 `^ ^` 笑眼（`eye_smile_l/r`），配合 `lashThroughBangs` 透发连续性与零重影交错淡入淡出。
- **多档位统一数据驱动管线**：一套 WebGL2 引擎同时渲染 **Tier 0**（5 层本地快拆）、**Tier 1**（6–12 层 AI 自动拆层 / `komarig/v1`）与 **Tier 2**（26–47 层专业立绘），内置 **16 种逼真表情（含情绪强度与程序化星芒眼）**、**12 种全通道程序化动作**、**4 套一键 Showreel 连招剧目**、**5 档虚拟摄影棚光效与电影景别推拉**，并集成 4×4 三次贝塞尔 FFD、3×3 二次头部变形笼、**Crown-Weld** 防裂发锁定、刘海额头动态投影、透眉渲染与多级级联 **Physics3** 物理摇曳（含摸头杀与点击弹跳）。

### 2. 100% 离线 ARKit 52 隐私面捕（`@mixel/live2d-tracker`）
- **零外部 CDN**：MediaPipe WASM 与 `face_landmarker.task` 模型权重全部随包本地部署于 `apps/live2d-studio/public/mediapipe/`。
- **ARKit 52 混合形状 + CHI 2012 One-Euro 滤波**：60 FPS 流畅驱动转头 XYZ、左右独立眨眼、视线追踪、挑眉皱眉及 AIUEO / VBridger 元音口型。
- **隐私点云模式**：全程仅绘制面部特征点云，绝不显示或上传原始摄像头 RGB 画面。
- **Web Audio 麦克风口型同步**：无摄像头场景下直接通过声音实时驱动开口动画。

### 3. OpenRouter 优先 AI 自动拆层 & 零 Key 本地快拆（`@mixel/live2d-creator`）
- **零 API Key 本地 5 层快拆**：上传、拖入或 `Ctrl+V` 粘贴任意二次元立绘，在浏览器本地直接基于轮廓与颈部收束算法拆出 5 层并立刻动起来——**0 费用、0 门槛**。
- **AI 多层无遮挡补全拆层（6 层极速 / 12 层精细）**：
  - **OpenRouter 通道（推荐 BYOK）**：一个 `sk-or-v1-...` Key 即可统一调用 `google/gemini-2.5-flash-image` 与 `google/gemini-2.5-flash`。
  - **Google AI Studio & 自定义 HTTPS 代理**：支持官方 Gemini API 或任意 OpenAI 兼容中转。
  - **Mixel 平台积分直连**：在 [mixel.games/tools/live2d](https://mixel.games/tools/live2d) 登录即可免 Key 消耗平台 AI 创作积分，上游异常或中断自动 **100% 原子退费**。
- **工业级配准质检**：内置 **高领颈塞 + 零颈下颌线** 无遮挡提示词规范、全身图 `1:1` 头部 ROI 裁切回贴、`#00FF00` 亚像素绿幕去溢色、2%–98% Alpha 分位数对齐检测及单部件一键 AI 重绘。
- **C-08 安全加固**：强制 HTTPS、SSRF 内网 IP/主机黑名单、自定义中转严格隔离服务端密钥、默认 `sessionStorage` 临时保存凭据。

### 4. 防锁定生态互通 & 一键多端导出
- **开放导入**：直接拖入 **`.mixel2d.zip`**、**`komarig/v1`（`*_parts.zip`）**、**`komarig-history/v1`** 以及 **`langcore` `rig.json` ZIP** 模型包。
- **一键生产级导出**：
  - `.mixel2d.zip` 便携工程包（开放 JSON 协议 + 无损分层图）
  - `komarig/v1` 兼容归档包
  - **零 CDN 纯净 Mixel H5 模板 ZIP**：开箱即跑的独立 HTML5/WebGL2 网页工程，可直接集成进自研游戏或一键上传至 [mixel.games/publish](https://mixel.games/publish)
  - **1080p MP4 / WebM 紧致轮廓舞台录屏**
  - **OBS 浏览器源一键复制**：支持透明/绿幕推流参数（`?clean=1&bg=chroma&mode=webcam`）

---

## 仓库结构与子包说明

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 渲染器、帘幕眨眼、贝塞尔/Physics3、换装与导入器
│   ├── live2d-tracker/         # @mixel/live2d-tracker — 离线 MediaPipe ARKit 52、One-Euro 滤波、隐私点云与声控口型
│   ├── live2d-creator/         # @mixel/live2d-creator — 本地 5 层快拆、1:1 头部 ROI、OpenRouter/Gemini 管线与 SSRF 防护
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — #00FF00 绿幕抠图、Schema 校验与 .mixel2d.zip 打包 CLI
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 黑曜工坊前端 + Cloudflare Worker SSE 代理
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

npm run dev          # 本地启动 Mixel Live2D Studio（零 Key 即刻体验）
npm run typecheck    # 全仓 5 个 workspace 严格 TypeScript 检查
npm test             # 运行引擎、眨眼、C-08 安全、ROI 与 CLI 单元测试
npm run build        # 构建 100% 可离线运行的静态产物
npm run deploy:cf    # 一键部署至 Cloudflare Workers + Static Assets
```

### CLI 模型校验与打包

```bash
node packages/live2d-rig-cli/src/cli.mjs validate ./path/to/model-dir
node packages/live2d-rig-cli/src/cli.mjs pack ./path/to/model-dir ./out/character.mixel2d.zip
```

---

## 常见问题（FAQ）

### 商用需要购买 Live2D Cubism SDK 授权吗？
**不需要。** Mixel Toolbox 基于 **MIT 协议** 开源，渲染完全运行在自研免 SDK 的 WebGL2 引擎上，不依赖任何闭源 Live2D Cubism 运行时。

### 开启摄像头面捕会上传我的人脸视频吗？
**不会。** 所有面部识别计算均在浏览器本地通过内置 MediaPipe WASM 完成，零网络上传；开启 **隐私点云模式** 后连本地画面都不会显示原始摄像头视频。

### 没有 OpenRouter / Gemini API Key 能用吗？
**完全可以。** 本地可直接免费使用「零 Key 本地 5 层快拆」、内置双示范模型和离线面捕；如需 AI 精细无遮挡拆层，既可填入你自己的 OpenRouter Key，也可以直接访问 **[mixel.games/tools/live2d](https://mixel.games/tools/live2d)** 使用 Mixel AI 创作积分免 Key 一键体验。

### 如何把制作好的 Live2D 角色嵌入我的网页游戏？
在工坊右上角点击 **导出 → Mixel 纯净 H5 模板 ZIP**，即可得到不依赖任何外部 CDN 的完整 WebGL2 网页包，可直接嵌入任何游戏工程或上传到 **[mixel.games/publish](https://mixel.games/publish)** 免费托管试玩。

---

## 探索 Mixel 创作者生态

- **Live2D 角色工坊（在线版）**：[https://mixel.games/tools/live2d](https://mixel.games/tools/live2d)
- **Mixel 创作工具箱**：[https://mixel.games/toolbox](https://mixel.games/toolbox)
- **AI 游戏工坊**：[https://mixel.games/create](https://mixel.games/create)
- **发现与试玩 AI 原生游戏**：[https://mixel.games](https://mixel.games)
- **开发者文档与 MCP / CLI 接入**：[https://mixel.games/developers](https://mixel.games/developers)
- **Mixel Studio 开源桌面端**：[https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## 开源协议与致谢

- 本仓库采用 **[MIT License](./LICENSE)** 开源 — Copyright (c) 2026 Mixel (`mixel-games`)。
- 致谢 `Misakago/langcore-live2d-studio`（MIT）、`haskaomni/koma-rig`（MIT）及 Google MediaPipe Tasks Vision（Apache-2.0），完整模块来源说明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
- 内置示范角色美术素材（`Mixel-Chan 米可酱` 与 `Serena Lite 塞蕾娜`）均为 Mixel 100% 原创。
