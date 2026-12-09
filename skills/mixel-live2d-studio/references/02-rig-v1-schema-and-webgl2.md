# 02 · `mixel.live2d.rig.v1` Schema & Unified WebGL2 Renderer

## Unified 3-Tier Support
`@mixel/live2d-engine` renders all three rig tiers on one zero-SDK WebGL2 pipeline:
- **Tier 0 (`quick`, 5 layers)**: Zero-API-key client silhouette split (`localDecomposer.ts`).
- **Tier 1 (`standard`, 11–12 layers)**: In-browser BYOK NB3 split & native `komarig/v1` `.zip` compatibility.
- **Tier 2 (`pro`, 22–47 layers)**: Earless `head_base` + reverse-parallax `ear_l/r` + `+1.24` `nose`, Stencil sclera (`clipBy`) + Eye Jelly liquid highlights, 1D Cubic Bezier upper/lower lashes, AIUEO/VBridger mouth, dynamic bangs forehead shadow (`u_mode == 3`), `透眉` (65%) & `透眼` (25%), Crown-Weld temple lock, and optional modular `wardrobe`.

## Key Mathematical Guarantees
- **Compact Alpha-Pruned ArtMesh**: `analyzePartTexture` with 3×3 cell dilation skips transparent cells.
- **3×3 Head Warp Cage with Synthesize-Corners Damping**: `1.0 - 0.18 * |ax * ay|` eliminates diagonal extreme distortion.
- **Isotropic Rotation (`rotateIsotropic`)**: Aspect-corrected rotation in normalized `[0..1]` space eliminates portrait shearing on 2:3 / 3:4 / 9:16 characters.
- **Crown-Weld (`crownWeld: true`)**: Rigidly anchors upper bangs/temples to the head cage while allowing lower tips to sway smoothly.
- **Wardrobe Clipping Guard (`blocksArmPose: true`)**: Automatically forces `armPose` to `default` when heavy coats are equipped.
