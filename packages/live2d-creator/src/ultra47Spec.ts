/**
 * Mixel Ultra 47-Layer Nano Banana 3 Rig Specification (v1)
 *
 * Defines the canonical 47-layer decomposition blueprint used by flagship models
 * such as Kuroha Rin (9 layers per eye, 6 vowel/expression mouths, 5-stage cascading
 * back hair, 7-layer body + outfit physics, reverse-parallax ears, SoftParts bust & cheeks).
 *
 * Designed for both AI agents (via skills/mixel-live2d-studio) and programmatic pipelines:
 * generate 6 pixel-locked Nano Banana 3 amodal passes on #00FF00 chroma green, then run
 * surgical color-diff + contour extraction to yield all 47 zero-drift 2K transparent WebP layers.
 */

import type { PartRole } from '@mixel/live2d-engine';

export interface Ultra47LayerSlot {
  index: number;
  slug: string;
  role: PartRole;
  group:
    | 'back_hair'
    | 'body_outfit'
    | 'face_ears'
    | 'eyes_9layer'
    | 'brows'
    | 'mouth_6shape'
    | 'front_hair_accessories';
  zIndex: number;
  depth: number;
  followHead: number;
  physicsWeight: number;
  sourcePass: 'back_hair' | 'headless_body' | 'bald_face' | 'expr_diff' | 'front_hair' | 'procedural';
  clipByRole?: PartRole;
  animePass?: 'brow_over_bangs' | 'lash_over_bangs';
  crownWeld?: boolean;
}

export const ULTRA_47_LAYER_SPEC: readonly Ultra47LayerSlot[] = [
  // Group 1: Back Hair (5 multi-chain wave layers)
  { index: 1, slug: 'back_hair', role: 'back_hair', group: 'back_hair', zIndex: 10, depth: -0.72, followHead: 0.88, physicsWeight: 0.52, sourcePass: 'back_hair' },
  { index: 2, slug: 'back_hair_mid', role: 'back_hair_mid', group: 'back_hair', zIndex: 11, depth: -0.66, followHead: 0.82, physicsWeight: 0.78, sourcePass: 'back_hair' },
  { index: 3, slug: 'back_hair_low', role: 'back_hair_low', group: 'back_hair', zIndex: 12, depth: -0.6, followHead: 0.76, physicsWeight: 1.0, sourcePass: 'back_hair' },
  { index: 4, slug: 'twin_tail_l', role: 'twin_tail_l', group: 'back_hair', zIndex: 14, depth: -0.54, followHead: 0.86, physicsWeight: 0.92, sourcePass: 'back_hair' },
  { index: 5, slug: 'twin_tail_r', role: 'twin_tail_r', group: 'back_hair', zIndex: 15, depth: -0.54, followHead: 0.86, physicsWeight: 0.92, sourcePass: 'back_hair' },

  // Group 2: Body & Outfit Physics (7 layers)
  { index: 6, slug: 'body', role: 'body', group: 'body_outfit', zIndex: 22, depth: -0.15, followHead: 0.04, physicsWeight: 0.38, sourcePass: 'headless_body' },
  { index: 7, slug: 'neck_shadow', role: 'neck_shadow', group: 'body_outfit', zIndex: 31, depth: -0.02, followHead: 0.68, physicsWeight: 0.0, sourcePass: 'procedural' },
  { index: 8, slug: 'arm_l', role: 'arm_l', group: 'body_outfit', zIndex: 23, depth: -0.08, followHead: 0.0, physicsWeight: 0.22, sourcePass: 'headless_body' },
  { index: 9, slug: 'arm_r', role: 'arm_r', group: 'body_outfit', zIndex: 23.2, depth: -0.08, followHead: 0.0, physicsWeight: 0.22, sourcePass: 'headless_body' },
  { index: 10, slug: 'coat', role: 'coat', group: 'body_outfit', zIndex: 25, depth: 0.04, followHead: 0.02, physicsWeight: 0.48, sourcePass: 'headless_body' },
  { index: 11, slug: 'skirt_front', role: 'skirt_front', group: 'body_outfit', zIndex: 27, depth: 0.08, followHead: 0.0, physicsWeight: 0.88, sourcePass: 'headless_body' },
  { index: 12, slug: 'necklace', role: 'necklace', group: 'body_outfit', zIndex: 30, depth: 0.14, followHead: 0.18, physicsWeight: 0.62, sourcePass: 'headless_body' },

  // Group 3: Face & Reverse-Parallax Ears (5 layers)
  { index: 13, slug: 'ear_l', role: 'ear_l', group: 'face_ears', zIndex: 38, depth: -0.22, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 14, slug: 'ear_r', role: 'ear_r', group: 'face_ears', zIndex: 38.1, depth: -0.22, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 15, slug: 'head_base', role: 'head_base', group: 'face_ears', zIndex: 40, depth: 0.02, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 16, slug: 'cheek_blush', role: 'cheek_blush', group: 'face_ears', zIndex: 44, depth: 0.18, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural' },
  { index: 17, slug: 'nose', role: 'nose', group: 'face_ears', zIndex: 46, depth: 0.38, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },

  // Group 4: 9-Layer Pro Eyes x 2 = 18 layers (Surpasses 7-layer competitors)
  { index: 18, slug: 'eye_l_sclera', role: 'eye_l_sclera', group: 'eyes_9layer', zIndex: 49, depth: 0.3, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 19, slug: 'eye_r_sclera', role: 'eye_r_sclera', group: 'eyes_9layer', zIndex: 50, depth: 0.3, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 20, slug: 'eye_l_pupil', role: 'eye_l_pupil', group: 'eyes_9layer', zIndex: 51, depth: 0.38, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face', clipByRole: 'eye_l_sclera' },
  { index: 21, slug: 'eye_r_pupil', role: 'eye_r_pupil', group: 'eyes_9layer', zIndex: 52, depth: 0.38, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face', clipByRole: 'eye_r_sclera' },
  { index: 22, slug: 'eye_l_highlight', role: 'eye_l_highlight', group: 'eyes_9layer', zIndex: 53, depth: 0.44, followHead: 1.0, physicsWeight: 0.45, sourcePass: 'bald_face', clipByRole: 'eye_l_sclera' },
  { index: 23, slug: 'eye_r_highlight', role: 'eye_r_highlight', group: 'eyes_9layer', zIndex: 54, depth: 0.44, followHead: 1.0, physicsWeight: 0.45, sourcePass: 'bald_face', clipByRole: 'eye_r_sclera' },
  { index: 24, slug: 'eye_l_starry', role: 'eye_l_starry', group: 'eyes_9layer', zIndex: 54.2, depth: 0.45, followHead: 1.0, physicsWeight: 0.25, sourcePass: 'procedural', clipByRole: 'eye_l_sclera' },
  { index: 25, slug: 'eye_r_starry', role: 'eye_r_starry', group: 'eyes_9layer', zIndex: 54.3, depth: 0.45, followHead: 1.0, physicsWeight: 0.25, sourcePass: 'procedural', clipByRole: 'eye_r_sclera' },
  { index: 26, slug: 'eye_l_lashes_lower', role: 'eye_l_lashes_lower', group: 'eyes_9layer', zIndex: 54.5, depth: 0.41, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 27, slug: 'eye_r_lashes_lower', role: 'eye_r_lashes_lower', group: 'eyes_9layer', zIndex: 54.6, depth: 0.41, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 28, slug: 'eye_l_lashes_upper', role: 'eye_l_lashes_upper', group: 'eyes_9layer', zIndex: 55, depth: 0.42, followHead: 1.0, physicsWeight: 0.25, sourcePass: 'bald_face', animePass: 'lash_over_bangs' },
  { index: 29, slug: 'eye_r_lashes_upper', role: 'eye_r_lashes_upper', group: 'eyes_9layer', zIndex: 56, depth: 0.42, followHead: 1.0, physicsWeight: 0.25, sourcePass: 'bald_face', animePass: 'lash_over_bangs' },
  { index: 30, slug: 'eye_l_crease', role: 'eye_l_crease', group: 'eyes_9layer', zIndex: 56.2, depth: 0.42, followHead: 1.0, physicsWeight: 0.12, sourcePass: 'bald_face', animePass: 'lash_over_bangs' },
  { index: 31, slug: 'eye_r_crease', role: 'eye_r_crease', group: 'eyes_9layer', zIndex: 56.3, depth: 0.42, followHead: 1.0, physicsWeight: 0.12, sourcePass: 'bald_face', animePass: 'lash_over_bangs' },
  { index: 32, slug: 'eye_closed_l', role: 'eye_closed_l', group: 'eyes_9layer', zIndex: 57, depth: 0.42, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural', animePass: 'lash_over_bangs' },
  { index: 33, slug: 'eye_closed_r', role: 'eye_closed_r', group: 'eyes_9layer', zIndex: 58, depth: 0.42, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural', animePass: 'lash_over_bangs' },
  { index: 34, slug: 'eye_smile_l', role: 'eye_smile_l', group: 'eyes_9layer', zIndex: 58.2, depth: 0.42, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'expr_diff', animePass: 'lash_over_bangs' },
  { index: 35, slug: 'eye_smile_r', role: 'eye_smile_r', group: 'eyes_9layer', zIndex: 58.3, depth: 0.42, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'expr_diff', animePass: 'lash_over_bangs' },

  // Group 5: Eyebrows (2 layers)
  { index: 36, slug: 'brow_l', role: 'brow_l', group: 'brows', zIndex: 62, depth: 0.4, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face', animePass: 'brow_over_bangs' },
  { index: 37, slug: 'brow_r', role: 'brow_r', group: 'brows', zIndex: 63, depth: 0.4, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face', animePass: 'brow_over_bangs' },

  // Group 6: 6 Vowel & Expression Mouths (6 layers)
  { index: 38, slug: 'mouth', role: 'mouth', group: 'mouth_6shape', zIndex: 59, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'bald_face' },
  { index: 39, slug: 'mouth_smile', role: 'mouth_smile', group: 'mouth_6shape', zIndex: 59.2, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural' },
  { index: 40, slug: 'mouth_open', role: 'mouth_open', group: 'mouth_6shape', zIndex: 60, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural' },
  { index: 41, slug: 'mouth_a', role: 'mouth_a', group: 'mouth_6shape', zIndex: 60.1, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'expr_diff' },
  { index: 42, slug: 'mouth_i', role: 'mouth_i', group: 'mouth_6shape', zIndex: 60.2, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural' },
  { index: 43, slug: 'mouth_o', role: 'mouth_o', group: 'mouth_6shape', zIndex: 60.3, depth: 0.36, followHead: 1.0, physicsWeight: 0.0, sourcePass: 'procedural' },

  // Group 7: Front Hair, Cheek Locks & Headwear (4 layers)
  { index: 44, slug: 'side_hair_l', role: 'side_hair_l', group: 'front_hair_accessories', zIndex: 66, depth: 0.48, followHead: 0.96, physicsWeight: 0.78, sourcePass: 'front_hair' },
  { index: 45, slug: 'side_hair_r', role: 'side_hair_r', group: 'front_hair_accessories', zIndex: 66.1, depth: 0.48, followHead: 0.96, physicsWeight: 0.78, sourcePass: 'front_hair' },
  { index: 46, slug: 'front_hair', role: 'front_hair', group: 'front_hair_accessories', zIndex: 70, depth: 0.56, followHead: 1.0, physicsWeight: 0.42, sourcePass: 'front_hair', crownWeld: true },
  { index: 47, slug: 'headwear', role: 'headwear', group: 'front_hair_accessories', zIndex: 74, depth: 0.64, followHead: 1.0, physicsWeight: 0.52, sourcePass: 'front_hair' },
] as const;

export const ULTRA_47_NB3_AMODAL_PASSES = [
  {
    passId: 'headless_body',
    background: '#00FF00',
    description: 'Headless torso + outfit + arms + Tall Neck Plug with zero hair strands on shoulders/chest',
  },
  {
    passId: 'back_hair',
    background: '#00FF00',
    description: '100% solid amodal back hair with NO cutout hole behind head or torso',
  },
  {
    passId: 'bald_face',
    background: '#00FF00',
    description: 'Completely bald bare head, forehead, ears, crisp jawline with ZERO neck, crisp open eyes & brows',
  },
  {
    passId: 'front_hair',
    background: '#00FF00',
    description: 'Front bangs, crown, cheek-framing side locks, and hair ribbons/clips isolated cleanly',
  },
  {
    passId: 'expr_diff',
    background: '#FFFFFF',
    description: 'Pixel-locked expression diff with joyful closed ^ ^ smiling eyes and open laughing Ah mouth',
  },
] as const;
