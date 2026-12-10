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

## 4. Ultra 47-Layer Flagship Blueprint (`ULTRA_47_LAYER_SPEC`)
For flagship VTuber avatars (such as **Kuroha Rin · 47L**), generate **5 pixel-locked Nano Banana 3 amodal passes** (`headless_body`, `back_hair`, `bald_face`, `front_hair` on `#00FF00`, plus `expr_diff` `^ ^` happy smile + `Ah` mouth) and extract **47 exact 2K transparent WebP layers**:
- **Back Hair (5)**: `back_hair`, `back_hair_mid`, `back_hair_low`, `twin_tail_l`, `twin_tail_r` (feathered overlapping wave chains for seamless Physics3 sway)
- **Body & Outfit Physics (7)**: `body` (with Tall Neck Plug + `SoftParts` `mass` bust bounce), `neck_shadow`, `arm_l`, `arm_r`, `coat`, `skirt_front`, `necklace`
- **Face & Reverse-Parallax Ears (5)**: `ear_l`, `ear_r`, `head_base` (cleanly inpainted skin behind eyes/brows/mouth), `cheek_blush`, `nose`
- **9-Layer Pro Eyes × 2 (18)**: `sclera` (Stencil clip), `pupil` (catchlights inpainted out), `highlight` (Eye Jelly physics), `starry` (hand-drawn sparkle), `lashes_lower`, `lashes_upper` (curtain), `crease` (double-eyelid fold), `eye_closed`, `eye_smile` (extracted directly from NB3 `expr_diff` `^ ^`!)
- **Brows (2)**: `brow_l`, `brow_r` (`brow_over_bangs`)
- **6-Shape Mouths (6)**: `mouth`, `mouth_smile`, `mouth_open` (Eh), `mouth_a` (extracted from `expr_diff`), `mouth_i` (Ee), `mouth_o` (Oh)
- **Front Hair & Accessories (4)**: `side_hair_l`, `side_hair_r`, `front_hair` (`crownWeld: true`), `headwear` (ribbons / clips)
- **Zero-Drift Multi-Outfit Wardrobe**: Generate additional headless outfits on `#00FF00` locked to the same Tall Neck Plug and bind them to `wardrobeSlot: 'dress'` so users swap looks at 60 FPS with full soft bust bounce!
