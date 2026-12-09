# 01 · Amodal Solid-Fill Decomposition & 1:1 Head ROI Alignment

## 1. Golden Prompting Rules (Preventing Hollow Cutouts & Head-Neck Detachment)
- **`AMODAL_SOLID_RULE`**: Every layer MUST be 100% solid behind foreground overlaps. Never leave head-shaped cutouts in `back_hair` or hair-shaped notches in `body` / `eyebrows`.
- **Tall Neck-Plug + Zero-Neck Jawline Pair**:
  - `body` extends the neck cylinder **~50% upward past the chin** with a smooth rounded skin dome cap.
  - `head_base` terminates **razor-clean along the jawline/chin with ZERO neck skin below the chin**.
- **Pixel-Diff Facial Extraction**: When building Pro 22–47 layer models offline, generate a single pixel-locked `expression_diff` (closed smiling eyes + open "Ah" mouth) alongside `master` and `bald_head_base`, then diff against `bald_head_base` for 0.0px registration drift.

## 2. Full-Body / Small-Head `1:1` Head ROI Rule
When `landmarks.faceRadius.rx < 0.145 || ry < 0.15` (e.g., 1.75m full-body standing characters):
1. Crop a strict `1:1` square (`768–1024px`) centered on `headCenter` (`buildHeadRoiCrop`).
2. Run a second Vision landmark pass on the zoomed ROI and project back (`mapRoiLandmarksToFull`).
3. Extract facial layers (`head_base`, `eye_l/r`, `eye_closed`, `eyebrows`, `mouth`, `mouth_open`) at `aspectRatio: '1:1'`, then composite back onto the full canvas (`compositeRoiPartToFullCanvas`).

## 3. Automated 2%–98% Quantile Registration QA
Every extracted layer passes through `validatePartRegistration()` using 2%–98% alpha quantiles (immune to stray fringe pixels). Any layer with `score > 1` triggers one automatic corrective retry and flags an amber warning in `LeftLayerDock` for 1-click single-part AI repaint.
