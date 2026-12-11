<div align="center">

# Mixel Toolbox — オープンソース・SDK不要 WebGL2 Live2D 工房・3D配信部屋・音声ミキサー＆プレイヤー SDK

**1枚のアニメ立ち絵をブラウザ上で 60 FPS の 48層 WebGL2 2.5D VTuber アバターへ。最上位 48層全身 2K フラッグシップ「緋月 紗夜」（前後2層でふわり舞うチェック柄スカート `SkirtBillow V2`＋ローズゴールド眼鏡ワンクリック着脱＋S字腰ウェーブ＋自然な呼吸バスト物理 `BustPhysics V2`＋後ろ手/開き腕切替＋16種モーション）＆ 47層「黒羽 凛音」（片目9層＋5種着せ替え）、3D バーチャル配信部屋 6種＋2D×3D リムライト融合、4トラック BGM/環境音/TTS ミキサー、完全オフライン 6DoF ARKit 52 顔トラッキング、4 KB FFT 5母音リップシンク、レイヤー分け Adobe `.psd` 出力、独立 `@mixel/live2d-player` SDK まで MIT で公開。**

[![無料で今すぐ体験](https://img.shields.io/badge/無料で今すぐ体験-mixel.games%2Fja%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/ja/tools/live2d)
[![48層全身フラッグシップ 緋月紗夜](https://img.shields.io/badge/48層全身フラッグシップ-緋月_紗夜-e11d48?style=for-the-badge&logoColor=ffffff)](https://mixel.games/ja/tools/live2d/c/hizuki-saya)
[![47層フラッグシップ 黒羽凛音](https://img.shields.io/badge/47層フラッグシップ-黒羽_凛音-a855f7?style=for-the-badge&logoColor=ffffff)](https://mixel.games/ja/tools/live2d/c/kuroha-rin)
[![ログイン不要デモ](https://img.shields.io/badge/ログイン不要デモ-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/ja/tools/live2d/c/mixel-chan)
[![Mixel 制作ツールボックス](https://img.shields.io/badge/ツールボックス-mixel.games%2Fja%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/ja/toolbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 SDK不要](https://img.shields.io/badge/エンジン-WebGL2_SDK不要-7c3aed?style=for-the-badge)](#パッケージ構成)
[![オフライン 6DoF ARKit 52](https://img.shields.io/badge/顔認識-6DoF_ARKit_52_+_5母音FFT-0ea5e9?style=for-the-badge)](#4-完全オフライン-6dof-arkit-52-顔トラッキング--4-kb-fft-5母音リップシンク)

[English](./README.md) · [简体中文](./README.zh-CN.md) · **日本語** · [한국어](./README.ko.md)

</div>

> **Mixel Toolbox とは？**  
> **Mixel Toolbox**（`mixel-games/mixel-toolbox`）は [Mixel](https://mixel.games/ja) が MIT ライセンスで公開する、WebGL2 ベースの 2.5D VTuber 制作・配信・組み込みスイートです。**有償の Live2D Cubism SDK は一切不要**・**外部 CDN 依存ゼロ**で動作し、Cubism / Photoshop / CLIP STUDIO PAINT にそのまま取り込める**レイヤー分け `.psd`**、`.mixel2d.zip`、ゼロ CDN の HTML5 ゲーム用 ZIP、音声付き 1080p MP4/WebM 録画、OBS ブラウザソース出力まで幅広く対応しています。

<p align="center">
  <a href="https://mixel.games/ja/tools/live2d">
    <img src="./docs/studio-hero-saya.png" alt="Mixel Live2D Studio — 48層全身2Kフラッグシップ 緋月 紗夜（SkirtBillow V2 チェック柄スカート揺れ × S字腰ウェーブ × ローズゴールド眼鏡 × 後ろ手ポーズ）" width="100%" />
  </a>
</p>

---

## Mixel Desktop Pet Lite

[Live2D Studio](https://mixel.games/ja/tools/live2d) から Windows x64 向け **v0.1.2 未署名プレビュー版**をダウンロードできます。キャラクターを `.mixelpet` として書き出し、Desktop Pet Lite で開くと透明な最前面ウィンドウに表示されます。

衣装はタスクトレイまたは右クリックメニューの **Wardrobe…** から切り替えられ、キャラクターごとに保存されます。キャラクターをドラッグして移動でき、マウスを重ねると短い反応が再生されます。クリックの透過はタスクトレイから切り替えられます。

## ブラウザで今すぐ無料体験（環境構築・APIキー不要）

ローカル構築なしで **[Mixel 公式プラットフォーム](https://mixel.games/ja)** から今すぐ **Mixel Live2D Studio** やログイン不要のインタラクティブ展示カードを体験できます：

| 公式リンク | 体験できる内容 | アクセス |
| :--- | :--- | :--- |
| **Mixel Live2D Studio（Web版）** | 48層全身フラッグシップ、`SkirtBillow V2`＋S字腰ウェーブ、6種の3D配信部屋、ワンクリック着せ替え、4トラック音声＆TTS演出台、PSD / H5 / OBS 出力 | **[mixel.games/ja/tools/live2d](https://mixel.games/ja/tools/live2d)** |
| **緋月 紗夜 · 48層全身展示カード** | ログイン不要で **48層（全51層）** 全身モデル：前後2層でふわり揺れるチェック柄スカート、ローズゴールド眼鏡着脱、S字腰ウェーブ、呼吸バスト物理＆後ろ手/開き腕切替 | **[mixel.games/ja/tools/live2d/c/hizuki-saya](https://mixel.games/ja/tools/live2d/c/hizuki-saya)** |
| **黒羽 凛音 · 47層展示カード** | ログイン不要で **47層（5種衣装含め全51層）** 2K モデル：片目9層分解、`BustPhysics V2` バスト物理、5段ロングウェーブ髪＆5種衣装を体験 | **[mixel.games/ja/tools/live2d/c/kuroha-rin](https://mixel.games/ja/tools/live2d/c/kuroha-rin)** |
| **Mixel-Chan 2.0 展示カード** | ログイン不要で 34層 2K ロスレス公式キャラのぷにぷに頬つまみ・星目・6コーデ・5母音リップシンクを体験 | **[mixel.games/ja/tools/live2d/c/mixel-chan](https://mixel.games/ja/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan・猫耳クローズアップ** | 物理揺れ＆ランダムにピクッと動く猫耳、頬つまみで `照れ → ジト目 → ぷく顔` へ変化する近景モード | **[mixel.games/ja/tools/live2d/c/mixel-chan-neko](https://mixel.games/ja/tools/live2d/c/mixel-chan-neko)** |
| **Mixel 制作ツールボックス** | Live2D 工房・Pixel ドット絵工房・AI ゲーム工房・MCP / CLI 連携を一元管理 | **[mixel.games/ja/toolbox](https://mixel.games/ja/toolbox)** |
| **Mixel AI ゲーム工房** | 自然言語から遊べる 2D/3D ブラウザゲームを生成し、`@mixel/live2d-player` を直接組み込み | **[mixel.games/ja/create](https://mixel.games/ja/create)** |
| **Mixel Studio Desktop（OSS）** | Claude Code / Codex / Cursor / OpenCode 対応の軽量デスクトップゲーム開発環境（`<120MB`） | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## 実機スクリーンショット

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-saya-closeup.png" alt="48層全身2Kフラッグシップ 緋月 紗夜のクローズアップと着脱可能なローズゴールド眼鏡" />
      <p align="center"><strong>緋月 紗夜 · 48層全身フラッグシップ＆SkirtBillow V2</strong><br/>前後2層プリーツスカート揺れ（黒タイツ補完で隙間ゼロ）、眼鏡ワンクリック着脱、S字腰ウェーブ、自然な呼吸バスト物理 <code>BustPhysics V2</code> ＆腕ポーズ切替。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-gothic-rainy-cafe.png" alt="雨夜のジャズ喫茶とゴシックロリータ衣装" />
      <p align="center"><strong>ワンクリック 6コーデ着せ替え＆配信部屋オート連動</strong><br/>首の繋ぎ目ゼロの 6種類の衣装とオッドアイ対応カラコンを 60 FPS で即時切替。衣装に合わせた 3D 部屋と手前配信デスクも自動連動。</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="上まぶたカーテン瞬きと剛性ステンシル瞳" />
      <p align="center"><strong>独自「上まぶたカーテン」瞬きキネマティクス</strong><br/>3段階非対称瞬き（<code>66ms</code> 速閉 → <code>48ms</code> 静止 → <code>140ms</code> 弾性開眼）。瞳を潰さず WebGL2 ハードウェアステンシル内で自然に遮蔽。</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="OpenRouter BYOK と Mixel クレジット両対応" />
      <p align="center"><strong>OpenRouter BYOK ＋ Mixel AI クレジット両対応</strong><br/>ローカルでは手持ちの OpenRouter / Google AI Studio キーを利用可能。Web 版ではキー不要の Mixel クレジット決済（エラー時 100% 自動返還）に対応。</p>
    </td>
  </tr>
</table>

---

## 主な特徴とエンジニアリング

### 1. 6種類の 3D バーチャル配信部屋・2D×3D 逆光シェーダー・配信デスク
- **6種類のアニメ背景スタジオ（`Virtual3DRoomCanvas.tsx`）**：**サイバー配信部屋**、**夕焼け書斎**、**夜桜の社**、**星空コズミック**、**雨夜のジャズ喫茶**、**夢色ベルベット部屋**に加え、全キャラ対応の **2.5D ゴシック聖堂** と、任意の **画像 / MP4 / WebM ループ動画背景アップロード**（背景ボケ量 `0–18 px` 調整可）を搭載。
- **2D×3D 環境色＆リムライト融合（`webgl2Renderer.ts`）**：髪・ツインテール・衣装の輪郭が現在の 3D 部屋の光源方向と色温度を自動吸収し、白目や瞳の透明感を損なわず自然に馴染ませます（OBS 緑幕時は自動オフ）。
- **手前配信デスク＆OBS リアルタイム同期（`ForegroundDeskOverlay.tsx` / `obsBroadcast.ts`）**：テーマ連動の配信デスク（キーボード・マウス・オーディオインターフェース）を前面に配置し、OBS 出力ウィンドウへそのまま同期。

### 2. Ultra 48層全身分解設計・SkirtBillow V2・BustPhysics V2・着せ替えギャラリー
- **緋月 紗夜 · 48層全身フラッグシップ（`builtinModels.ts` + `webgl2Renderer.ts`）**：最上位 **48層 2K 透過 WebP 全身モデル**（全51層）——**前後2層プリーツチェック柄スカート＋黒タイツ補完**（`SkirtBillow V2` で風や腰振りに合わせてふわり舞い上がっても隙間ゼロ）、**ローズゴールド眼鏡ワンクリック着脱**、**S字コントラポスト腰ウェーブ**、**2関節FK腕スイング＆後ろ手/開き腕切替**、**16種モーション**、**呼吸連動の重厚バスト物理 `BustPhysics V2`** を搭載。
- **黒羽 凛音 · 47層フラッグシップ（`ULTRA_47_LAYER_SPEC` + `builtinModels.ts`）**：**47枚の 2K 透過 WebP レイヤー**（追加4衣装を含め全51層）——**片目9層**（白目ステンシル・虹彩・アイゼリーハイライト・星目・下まつ毛・上まつ毛カーテン・二重線・閉じ目・NB3 `^ ^` 笑顔目）、6母音マウス、5段ウェーブ髪物理、`BustPhysics V2`、**5種クイック着せ替え**を収録。
- **Mixel-Chan 2.0 ビジュアル着せ替えギャラリー**：**星輝学園制服**、**サイバーネオン**、**緋桜振袖**、**ぬくもりニット**、**真夜中の薔薇ゴシック**、**星穹アイドルドレス**の 6コーデと 5種類の宝石カラコン（オッドアイ含む）を収録。
- **全キャラ対応 5チャンネル GPU HSL 染色（`wardrobeSolver.ts`）**：自作アップロードモデルでも `髪 / 左瞳 / 右瞳 / 衣装 / アクセ` を 60 FPS で自在にカラー変更＆ルックブック保存可能。
- **PNG/GIF 小道具ピン留め＆AI ワンクリック衣装生成**：頭頂・こめかみ・目元・体へ自由に小道具をピン留めでき、プロンプトから新しい衣装やケモ耳を AI 生成して追加可能。

### 3. 4トラック Web Audio ミキサー・TTS 演出台本・日本語おしゃべり反応
- **4トラック音声ミキサー（`studioAudioEngine.ts`）**：シーン連動 BGM（クロスフェード＆Web Audio シンセ内蔵）、0 KB 環境音（雨音・風鈴・喫茶店レコード・宇宙パッド）、3モード TTS/音声再生（ブラウザ標準 / Mixel アニメボイス / OpenAI互換・ローカル Kokoro＆Voicebox / 音声ファイル）、触覚 SE（サイドチェーン自動ダッキング＆音声付き 1080p 録画対応）。
- **日本語ツッコミ・甘えリアクション台詞（`teaseDialogue.ts`）**：頭なで・頬つまみ・ジト目・ぷく顔・衣装ツンツン・挨拶の 6ゾーンで日本語セリフ＋5言語字幕と `[happy]` / `[wink]` 表情キューが連動。

### 4. 完全オフライン 6DoF ARKit 52 顔トラッキング & 4 KB FFT 5母音リップシンク
- **外部 CDN ゼロ＆プライバシー重視**：MediaPipe WASM と `face_landmarker.task` をローカル同梱。カメラ映像を表示・送信しない **プライバシー点群モード** と、6DoF 頭位移動・AFK スリープ・自動感情ブースト（`vtuberFusion.ts`）を搭載。
- **4 KB 自動キャリブレーション FFT 5母音リップシンク（`vowelFormant.ts`）**：声質に合わせて自動補正し、`あ・い・う・え・お` の 5母音をリアルタイムに高精度判定。

### 5. 独立プレイヤー SDK・レイヤー分け `.psd` 出力・MCP 自動リグ修正
- **`@mixel/live2d-player`（React不要・約 42 KB gzip）**：`.mixel2d.zip`、`.livliv`（v4/v3 読取）、LobeHub `manifest.json`、`komarig/v1`、`langcore`、さらに **1〜3枚の PNGTuber** まで単一 API で再生。
- **ゼロ依存レイヤー分け Adobe `.psd` 出力（`psdWriter.ts`）**：Live2D 向けフォルダ構造（`01_BackHair`、`02_Body_Outfit` 等）と UTF-16BE 日本語レイヤー名を保持し、**Live2D Cubism Editor / Photoshop / CLIP STUDIO PAINT / Photopea / GIMP** でそのまま編集可能。
- **CLI & Mixel MCP 自動品質検査・修復**：`inspect_live2d_rig`（0–100点採点）と `patch_live2d_rig` で白目マスク漏れ・髪割れ・Z順逆転を自動修復。

---

## パッケージ構成

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 レンダラ、2D×3D リムライト、まぶたカーテン、SoftParts、PSD 出力、3D 部屋数学＆台本エンジン
│   ├── live2d-player/          # @mixel/live2d-player  — React 不要の独立 WebGL2 プレイヤー SDK（.mixel2d.zip / .livliv / LobeHub / PNGTuber）
│   ├── live2d-tracker/         # @mixel/live2d-tracker — オフライン 6DoF MediaPipe ARKit 52、VTuber 融合フィルタ、点群モード＆4 KB FFT 5母音リップシンク
│   ├── live2d-creator/         # @mixel/live2d-creator — キー不要 5層ローカル分割、1:1 頭部 ROI、OpenRouter/Gemini 自動分割＆C-08 SSRF ガード
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — validate / inspect (0–100採点) / fix (自動修復) / 緑幕抜き / .mixel2d.zip パッケージ化 CLI
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 演出スタジオ、6種 3D部屋、4トラック音声台、OBS 同期＆CF Worker
├── skills/
│   └── mixel-live2d-studio/    # AI コーディングエージェント向け Skill（Antigravity / Claude Code / Codex / Cursor）
├── docs/                       # スタジオ実機スクリーンショット
└── wrangler.jsonc              # Cloudflare Workers + Static Assets ワンコマンドデプロイ設定
```

---

## クイックスタート

```bash
git clone https://github.com/mixel-games/mixel-toolbox.git
cd mixel-toolbox
npm install

npm run dev           # ローカル起動（APIキー不要で即体験）
npm run typecheck     # 全 6 workspace の厳格な TypeScript チェック
npm test              # エンジン・Player SDK・6DoF 融合・FFT 母音・音声・CLI テスト
npm run build         # オフライン動作可能な本番ビルド
npm run build:player  # 独立埋め込み用 @mixel/live2d-player ライブラリビルド
npm run deploy:cf     # Cloudflare Workers へワンコマンドデプロイ
```

---

## Mixel エコシステム

- **Live2D キャラクター工房（Web版）**：[https://mixel.games/ja/tools/live2d](https://mixel.games/ja/tools/live2d)
- **Mixel-Chan 2.0 展示カード（ログイン不要）**：[https://mixel.games/ja/tools/live2d/c/mixel-chan](https://mixel.games/ja/tools/live2d/c/mixel-chan)
- **Mixel 制作ツールボックス**：[https://mixel.games/ja/toolbox](https://mixel.games/ja/toolbox)
- **AI ゲーム工房**：[https://mixel.games/ja/create](https://mixel.games/ja/create)
- **AI ネイティブゲームを遊ぶ**：[https://mixel.games/ja](https://mixel.games/ja)
- **Mixel Studio Desktop（OSS）**：[https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## ライセンスと謝辞

- **[MIT License](./LICENSE)** のもとで公開されています — Copyright (c) 2026 Mixel (`mixel-games`).
- `Misakago/langcore-live2d-studio`（MIT）、`haskaomni/koma-rig`（MIT）、Google MediaPipe Tasks Vision（Apache-2.0）の成果に感謝します。詳細は [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) をご覧ください。
- 同梱のデモキャラクター（`Mixel-Chan 2.0`・6コーデ衣装・`Serena Lite`）および 6種の 3D 配信部屋アートはすべて Mixel による 100% オリジナル作品です。
