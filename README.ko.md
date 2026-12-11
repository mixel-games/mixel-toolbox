<div align="center">

# Mixel Toolbox — 오픈소스 무(無)SDK WebGL2 Live2D 스튜디오 · 3D 가상 방송룸 · 오디오 믹서 & 플레이어 SDK

**단 한 장의 애니메이션 일러스트를 브라우저에서 60 FPS 48레이어 WebGL2 2.5D 버튜버(VTuber) 아바타로 변환하세요. 최상위 48레이어 전신 2K 플래그십 「히즈키 사야」(앞·뒤 2겹 플레어 체크 스커트 `SkirtBillow V2` + 로즈골드 안경 탈착 + S커브 골반 웨이브 + 자연 호흡 바스트 물리 `BustPhysics V2` + 듀얼 팔 포즈 + 16종 모션) & 47레이어 「쿠로하 린」(눈 9레이어 + 5벌 코디), 3D 가상 방송 스튜디오 6종 + 2D×3D 림라이트 융합, 4트랙 BGM/환경음/TTS 믹서, 100% 오프라인 6DoF ARKit 52 트래킹, 4 KB FFT 5모음 립싱크, Adobe `.psd` 내보내기 및 독립형 `@mixel/live2d-player` SDK를 MIT 오픈소스로 제공합니다.**

[![무료 온라인 체험](https://img.shields.io/badge/무료_온라인_체험-mixel.games%2Fko%2Ftools%2Flive2d-f5f0e6?style=for-the-badge&logo=sparkles&logoColor=141418&labelColor=d9b778)](https://mixel.games/ko/tools/live2d)
[![48레이어 전신 플래그십 히즈키 사야](https://img.shields.io/badge/48레이어_전신_플래그십-히즈키_사야-e11d48?style=for-the-badge&logoColor=ffffff)](https://mixel.games/ko/tools/live2d/c/hizuki-saya)
[![47레이어 플래그십 쿠로하 린](https://img.shields.io/badge/47레이어_플래그십-쿠로하_린-a855f7?style=for-the-badge&logoColor=ffffff)](https://mixel.games/ko/tools/live2d/c/kuroha-rin)
[![로그인 없이 체험](https://img.shields.io/badge/무로그인_데모-Mixel--Chan_2.0-45e0c8?style=for-the-badge&logoColor=141418)](https://mixel.games/ko/tools/live2d/c/mixel-chan)
[![Mixel 크리에이터 툴박스](https://img.shields.io/badge/크리에이터_툴박스-mixel.games%2Fko%2Ftoolbox-18181f?style=for-the-badge&logoColor=f5f0e6)](https://mixel.games/ko/toolbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-34d399?style=for-the-badge)](./LICENSE)
[![WebGL2 무SDK](https://img.shields.io/badge/엔진-WebGL2_무SDK-7c3aed?style=for-the-badge)](#아키텍처-및-패키지-구성)
[![오프라인 6DoF ARKit 52](https://img.shields.io/badge/트래킹-6DoF_ARKit_52_+_5모음FFT-0ea5e9?style=for-the-badge)](#4-100-오프라인-6dof-arkit-52-페이셜-트래킹--4-kb-fft-5모음-립싱크)

[English](./README.md) · [简体中文](./README.zh-CN.md) · [日本語](./README.ja.md) · **한국어**

</div>

> **Mixel Toolbox란?**  
> **Mixel Toolbox**(`mixel-games/mixel-toolbox`)는 [Mixel](https://mixel.games/ko)이 MIT 라이선스로 공개한 WebGL2 2.5D 버튜버 제작·방송·임베딩 스위트입니다. **유료 Live2D Cubism SDK 라이선스가 전혀 필요 없으며**, **외부 CDN 의존성 제로**로 동작합니다. Live2D Cubism / Photoshop / 클립스튜디오에서 바로 열 수 있는 **레이어 분리 `.psd`**, `.mixel2d.zip`, 제로 CDN HTML5 게임 스타터 ZIP, 오디오 합성 1080p MP4/WebM 녹화 및 OBS 크로마키 브라우저 소스를 원클릭으로 내보낼 수 있습니다.

<p align="center">
  <a href="https://mixel.games/ko/tools/live2d">
    <img src="./docs/studio-hero-saya.png" alt="Mixel Live2D Studio — 48레이어 전신 2K 플래그십 히즈키 사야 (SkirtBillow V2 체크 스커트 플레어 × S커브 골반 웨이브 × 로즈골드 안경 × 뒷짐 포즈)" width="100%" />
  </a>
</p>

---

## Mixel Desktop Pet Lite

[Live2D Studio](https://mixel.games/ko/tools/live2d)에서 Windows x64용 **v0.1.2 서명되지 않은 미리 보기**를 다운로드할 수 있습니다. 캐릭터를 `.mixelpet` 파일로 내보내고 Desktop Pet Lite에서 열면 투명한 항상 위 창에 표시됩니다.

트레이 또는 우클릭 메뉴의 **Wardrobe…**에서 의상을 바꾸면 즉시 적용되고 캐릭터별로 저장됩니다. 캐릭터를 드래그해 창을 옮기거나 마우스를 올려 짧은 반응을 볼 수 있습니다. 클릭 통과는 트레이에서 전환할 수 있습니다.

## 설치 없이 무료로 바로 체험하기 (API 키 불필요)

로컬 설치 없이 **[Mixel 공식 플랫폼](https://mixel.games/ko)**에서 지금 바로 **Mixel Live2D Studio**와 로그인 없는 인터랙티브 캐릭터 쇼케이스를 체험해 보세요:

| 공식 링크 | 제공 기능 | 바로가기 |
| :--- | :--- | :--- |
| **Mixel Live2D Studio (웹 앱)** | 48레이어 전신 플래그십, `SkirtBillow V2` + S커브 골반 웨이브, 6종 3D 방송룸, 원클릭 의상 교체, 4트랙 BGM/TTS 믹서, PSD / H5 / OBS 내보내기 | **[mixel.games/ko/tools/live2d](https://mixel.games/ko/tools/live2d)** |
| **히즈키 사야 · 48레이어 전신 카드** | 로그인 없이 **48 활성 레이어(총 51레이어)** 전신 모델: 앞·뒤 2겹 흩날리는 체크 스커트, 로즈골드 안경 탈착, S커브 골반 웨이브, `BustPhysics V2` 및 듀얼 팔 포즈 전환 | **[mixel.games/ko/tools/live2d/c/hizuki-saya](https://mixel.games/ko/tools/live2d/c/hizuki-saya)** |
| **쿠로하 린 · 47레이어 쇼케이스** | 로그인 없이 **47 활성 레이어(5벌 의상 포함 총 51레이어)** 2K 모델: 한쪽 눈 9레이어, `BustPhysics V2`, 5단 웨이브 헤어 & 5벌 코디 체험 | **[mixel.games/ko/tools/live2d/c/kuroha-rin](https://mixel.games/ko/tools/live2d/c/kuroha-rin)** |
| **Mixel-Chan 2.0 인터랙티브 카드** | 로그인 없이 34레이어 2K 무손실 공식 캐릭터의 볼 꼬집기·별눈·6벌 코디·5모음 립싱크 체험 | **[mixel.games/ko/tools/live2d/c/mixel-chan](https://mixel.games/ko/tools/live2d/c/mixel-chan)** |
| **Mixel-Chan · 고양이귀 클로즈업** | 물리 연동으로 쫑긋 움직이는 고양이귀, 볼 꼬집기 단계별 반응(`부끄럼 → 지토메 → 볼 부풀리기`) | **[mixel.games/ko/tools/live2d/c/mixel-chan-neko](https://mixel.games/ko/tools/live2d/c/mixel-chan-neko)** |
| **Mixel 크리에이터 툴박스 허브** | Live2D 스튜디오, Pixel 픽셀 공방, AI 게임 공방, MCP / CLI 연동을 한곳에서 이용 | **[mixel.games/ko/toolbox](https://mixel.games/ko/toolbox)** |
| **Mixel AI 게임 공방** | 자연어로 플레이 가능한 2D/3D 웹 게임을 만들고 `@mixel/live2d-player`를 바로 임베딩 | **[mixel.games/ko/create](https://mixel.games/ko/create)** |
| **Mixel Studio Desktop (오픈소스)** | Claude Code / Codex / Cursor / OpenCode를 지원하는 경량 데스크톱 게임 스튜디오(`<120MB`) | **[github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)** |

---

## 실제 구동 화면

<table>
  <tr>
    <td width="50%">
      <img src="./docs/studio-saya-closeup.png" alt="48레이어 전신 2K 플래그십 히즈키 사야 클로즈업 및 로즈골드 안경" />
      <p align="center"><strong>히즈키 사야 · 48레이어 전신 플래그십 &amp; SkirtBillow V2</strong><br/>앞·뒤 2겹 흩날리는 체크 스커트(빈틈 제로), 원클릭 로즈골드 안경 탈착, S커브 골반 웨이브, 자연 호흡 바스트 물리 <code>BustPhysics V2</code> 및 듀얼 팔 포즈 전환.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-gothic-rainy-cafe.png" alt="비 오는 밤 재즈 카페와 미드나잇 고딕 로리타 의상" />
      <p align="center"><strong>원클릭 6벌 하이패션 코디 & 3D 방송룸 자동 연동</strong><br/>목 이음새 없는 픽셀 정렬 6벌 의상과 오드아이 컬러렌즈를 60 FPS로 즉시 교체. 의상에 어울리는 3D 방송룸과 전경 데스크도 자동 동기화.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/studio-blink-curtain-half.png" alt="위 눈꺼풀 커튼 깜빡임과 강성 스텐실 동공" />
      <p align="center"><strong>독자적인 위 눈꺼풀 커튼 깜빡임 키네마틱스</strong><br/>3단계 비대칭 깜빡임(<code>66ms</code> 닫힘 → <code>48ms</code> 유지 → <code>140ms</code> 탄성 열림). WebGL2 하드웨어 스텐실로 동공 찌그러짐 제로 구현.</p>
    </td>
    <td width="50%">
      <img src="./docs/studio-provider-credits.png" alt="OpenRouter BYOK 및 Mixel AI 크레딧 듀얼 채널" />
      <p align="center"><strong>OpenRouter BYOK + Mixel AI 크레딧 듀얼 채널</strong><br/>로컬에서는 본인 OpenRouter / Google AI Studio 키 사용 가능. 웹에서는 API 키 없이 Mixel 크레딧(오류 시 100% 자동 환불)으로 바로 사용.</p>
    </td>
  </tr>
</table>

---

## 핵심 기능 및 기술 아키텍처

### 1. 6종 극장판 3D 가상 방송 스튜디오 + 2D×3D GPU 림라이트 융합
- **6종 애니메이션 방송룸 (`Virtual3DRoomCanvas.tsx`)**: **사이버 네온 스튜디오**, **노을 로파이 서재**, **밤벚꽃 신사**, **별빛 코스믹 로프트**, **비 오는 밤 재즈 카페**, **드림 벨벳 아틀리에** + 전 캐릭터 공통 **2.5D 고딕 성전** 및 사용자 지정 **이미지 / MP4 / WebM 루프 배경 업로드** (보케 블러 `0–18 px` 지원).
- **2D×3D 환경광 & 방향성 림라이트 셰이더 (`webgl2Renderer.ts`)**: 머리카락·트윈테일·의상 외곽선이 현재 3D 룸의 광원 방향과 색온도를 자연스럽게 흡수하며, 흰자와 동공은 선명하게 보호합니다(OBS 크로마키 모드에서는 자동 비활성화).
- **전경 방송 데스크 & OBS 실시간 동기화 (`ForegroundDeskOverlay.tsx` / `obsBroadcast.ts`)**: 테마에 맞춘 발광 방송 데스크·기계식 키보드·오디오 인터페이스 실루엣을 전경에 배치하고 OBS 출력 창과 실시간 동기화합니다.

### 2. Ultra 48레이어 전신 아키텍처 · SkirtBillow V2 · BustPhysics V2 · 멀티 코디 옷장
- **히즈키 사야 · 48레이어 전신 플래그십 (`builtinModels.ts` + `webgl2Renderer.ts`)**: 최상위 **48레이어 2K 투명 WebP 전신 모델**(총 51레이어) — **앞·뒤 2겹 체크 플리츠 스커트 + 검정 스타킹 보완**(`SkirtBillow V2` 로 바람과 골반 스웨이에 자연스럽게 흩날려도 빈틈 제로), **로즈골드 안경 원클릭 탈착**, **3구간 S커브 골반 웨이브**, **2관절 FK 팔 스윙 & 뒷짐/오픈 듀얼 포즈**, **16종 프로시저럴 모션**, **호흡 연동 중량감 바스트 물리 `BustPhysics V2`** 탑재.
- **쿠로하 린 · 47레이어 플래그십 (`ULTRA_47_LAYER_SPEC` + `builtinModels.ts`)**: 정밀 **47레이어 2K 투명 WebP 모델**(추가 4벌 의상 포함 총 51레이어) — **한쪽 눈 9레이어**(스텐실 흰자·홍채·젤리 하이라이트·별눈·아래/위 속눈썹·쌍꺼풀·감은 눈·NB3 `^ ^` 웃는 눈), 6가지 모음 입 모양, 5단 웨이브 헤어 물리, `BustPhysics V2`, **5벌 원클릭 코디** 탑재.
- **Mixel-Chan 2.0 6벌 즉시 교체 의상**: **아카데미 스타라이트**, **사이버 네온 스트릿**, **사쿠라 후리소데**, **코지 로파이 니트**, **미드나잇 고딕 로리타**, **스타라이트 아이돌** 6벌 + 5종 보석 컬러렌즈(오드아이 포함).
- **전 캐릭터 5채널 GPU HSL 실시간 염색 (`wardrobeSolver.ts`)**: 업로드한 캐릭터를 포함한 100% 모든 모델에서 `머리색 / 왼쪽 눈 / 오른쪽 눈(오드아이) / 의상 / 소품`을 60 FPS로 실시간 변경하고 룩북으로 저장할 수 있습니다.
- **PNG/GIF 드래그 핀 소품 & AI 원클릭 의상 생성**: 머리 위·관자놀이·눈·몸통에 커스텀 소품을 고정하거나 AI로 새 의상/머리장식을 즉시 생성합니다.

### 3. 4트랙 Web Audio 스튜디오 믹서 · 보이스 스크립트 디렉터 · 인터랙티브 대사
- **4트랙 스튜디오 오디오 믹서 (`studioAudioEngine.ts`)**: 룸 자동 매칭 BGM(1.0s 크로스페이드 + Web Audio 신스 폴백), 0 KB 프로시저럴 환경음(빗소리·풍경·카페 LP·우주 패드), 3모드 TTS/보이스(브라우저 Web Speech / Mixel 호스팅 애니 보이스 / OpenAI 호환·로컬 Kokoro & Voicebox / 오디오 업로드), 촉각 효과음 + 사이드체인 오토 덕킹 + **오디오 포함 1080p 녹화** 지원.
- **6영역 인터랙티브 일본어 대사 & 5개국어 자막 (`teaseDialogue.ts`)**: 쓰다듬기, 볼 꼬집기, 지토메, 볼 부풀리기, 의상 터치, 인사 등 6개 반응 구역과 `[happy]` / `[wink]` 디렉터 큐가 연동됩니다.

### 4. 100% 오프라인 6DoF ARKit 52 페이셜 트래킹 & 4 KB FFT 5모음 립싱크
- **외부 CDN 제로 & 프라이버시 보호**: MediaPipe WASM과 `face_landmarker.task`를 로컬 내장. 원본 웹캠 화면을 표시하거나 전송하지 않는 **프라이버시 포인트 클라우드 모드**와 6DoF 머리 이동·AFK 수면 모드(`vtuberFusion.ts`)를 지원합니다.
- **4 KB 자동 보정 FFT 포먼트 5모음 립싱크 (`vowelFormant.ts`)**: 화자의 음색에 맞춰 자동 보정하며 실시간으로 정확한 `A / I / U / E / O` 입 모양을 구동합니다.

### 5. 독립형 플레이어 SDK · 레이어 분리 `.psd` 내보내기 · AI 에이전트 MCP 자동 검수
- **`@mixel/live2d-player` (React 불필요 · 약 42 KB gzip)**: `.mixel2d.zip`, `.livliv`(v4/v3 읽기), LobeHub `manifest.json`, `komarig/v1`, `langcore`, 그리고 **1~3장 이미지 PNGTuber**까지 단일 API로 재생.
- **무의존 레이어 분리 Adobe `.psd` 내보내기 (`psdWriter.ts`)**: Live2D 폴더 그룹(`01_BackHair`, `02_Body_Outfit` 등)과 UTF-16BE 유니코드 레이어명을 포함해 **Live2D Cubism Editor / Photoshop / Clip Studio Paint / Photopea / GIMP**에서 바로 편집 가능.
- **CLI & Mixel MCP 자동 리깅 검수/수리**: `inspect_live2d_rig`(0~100점 평가) 및 `patch_live2d_rig`로 스텐실·헤어 분리·Z-order 오류를 자동 수정.

---

## 아키텍처 및 패키지 구성

```text
mixel-toolbox/
├── packages/
│   ├── live2d-engine/          # @mixel/live2d-engine  — WebGL2 렌더러, 2D×3D 림라이트, 커튼 깜빡임, SoftParts, PSD 작성기, 3D룸 수학 및 대사 엔진
│   ├── live2d-player/          # @mixel/live2d-player  — React 없는 독립 WebGL2 플레이어 SDK (.mixel2d.zip / .livliv / LobeHub / PNGTuber)
│   ├── live2d-tracker/         # @mixel/live2d-tracker — 오프라인 6DoF MediaPipe ARKit 52, VTuber 퓨전, 포인트 클라우드 & 4 KB FFT 5모음 립싱크
│   ├── live2d-creator/         # @mixel/live2d-creator — 키 없는 로컬 5레이어 분할, 1:1 헤드 ROI, OpenRouter/Gemini 파이프라인 & C-08 SSRF 가드
│   └── live2d-rig-cli/         # @mixel/live2d-rig-cli — validate / inspect (0~100점) / fix (자동 수리) / 크로마키 / .mixel2d.zip 패키징 CLI
├── apps/
│   └── live2d-studio/          # @mixel/live2d-studio  — React 19 + Tailwind v4 디렉터 UI, 6종 3D룸, 4트랙 오디오 믹서, OBS 동기화 & CF Worker
├── skills/
│   └── mixel-live2d-studio/    # AI 코딩 에이전트용 Skill (Antigravity / Claude Code / Codex / Cursor)
├── docs/                       # 스튜디오 실기 스크린샷
└── wrangler.jsonc              # Cloudflare Workers + Static Assets 원커맨드 배포 설정
```

---

## 빠른 시작 (Quick Start)

```bash
git clone https://github.com/mixel-games/mixel-toolbox.git
cd mixel-toolbox
npm install

npm run dev           # 로컬 실행 (API 키 없이 바로 체험)
npm run typecheck     # 전체 6개 워크스페이스 엄격한 TypeScript 검사
npm test              # 엔진 · Player SDK · 6DoF 퓨전 · FFT 모음 · 오디오 · CLI 단위 테스트
npm run build         # 오프라인 실행 가능한 프로덕션 정적 번들 빌드
npm run build:player  # 독립 임베딩용 @mixel/live2d-player 라이브러리 빌드
npm run deploy:cf     # Cloudflare Workers 원커맨드 배포
```

---

## Mixel 에코시스템 둘러보기

- **Live2D 캐릭터 스튜디오 (온라인)**: [https://mixel.games/ko/tools/live2d](https://mixel.games/ko/tools/live2d)
- **Mixel-Chan 2.0 인터랙티브 쇼케이스**: [https://mixel.games/ko/tools/live2d/c/mixel-chan](https://mixel.games/ko/tools/live2d/c/mixel-chan)
- **Mixel 크리에이터 툴박스**: [https://mixel.games/ko/toolbox](https://mixel.games/ko/toolbox)
- **AI 게임 공방**: [https://mixel.games/ko/create](https://mixel.games/ko/create)
- **AI 네이티브 웹 게임 플레이**: [https://mixel.games/ko](https://mixel.games/ko)
- **Mixel Studio Desktop (오픈소스)**: [https://github.com/mixel-games/mixel-desktop](https://github.com/mixel-games/mixel-desktop)

---

## 라이선스 및 감사

- **[MIT License](./LICENSE)** 로 배포됩니다 — Copyright (c) 2026 Mixel (`mixel-games`).
- `Misakago/langcore-live2d-studio`(MIT), `haskaomni/koma-rig`(MIT), Google MediaPipe Tasks Vision(Apache-2.0)에 감사드립니다. 자세한 내용은 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)를 참고하세요.
- 기본 포함된 데모 캐릭터(`Mixel-Chan 2.0`, 6벌 의상, `Serena Lite`) 및 6종 3D 가상 방송룸 아트워크는 모두 Mixel의 100% 오리지널 작품입니다.
