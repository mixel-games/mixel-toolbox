# 03 · Offline ARKit 52 Privacy Face Tracking & Responsive Studio UI

## 100% Offline MediaPipe Setup
- Local WASM runtime and `face_landmarker.task` are served from `./mediapipe/` with zero external CDN requests.
- `WebcamFaceTracker` uses GPU delegate with automatic CPU fallback, CHI 2012 `OneEuroFilter` adaptive low-pass smoothing, neutral pose calibration, and optional Web Audio microphone lip-sync (`AudioLipSyncAnalyzer`).
- **Privacy Point-Cloud Mode**: Enabled by default — hides the raw RGB camera feed and renders an abstract cyan/emerald landmark mesh (`drawPrivacyPointCloud`) for safe streaming and demos.

## Desktop & Mobile Responsive Layout
- **Desktop (`>= lg`)**: 3-column studio (Left Layer Stack + Lightbox | Center WebGL2 Stage + 8-Pin Anchor Calibration | Right 5-Tab Inspector).
- **Mobile (`< lg`)**: Fullscreen WebGL2 canvas + pinch-zoom + MD3 5-tab bottom bar + non-blocking `42dvh` glass drawer (pure Tailwind CSS `lg:` breakpoints so resize transitions never overlap panels).
- **OBS Clean Mode**: Append `?clean=1&bg=chroma&mode=webcam` (or `bg=grid`) to hide all studio chrome for direct OBS Browser Source capture.
