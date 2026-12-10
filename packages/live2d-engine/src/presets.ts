import type {
  AvatarLandmarks,
  ExpressionId,
  MotionId,
  PartRole,
  RigParams,
  VowelId,
} from './types';

export const DEFAULT_RIG_PARAMS: RigParams = {
  angleX: 0,
  angleY: 0,
  angleZ: 0,
  eyeLOpen: 1,
  eyeROpen: 1,
  eyeLSmile: 0,
  eyeRSmile: 0,
  eyeBallX: 0,
  eyeBallY: 0,
  eyeStarry: 0,
  browY: 0,
  browLY: 0,
  browRY: 0,
  browLAngle: 0,
  browRAngle: 0,
  mouthOpenY: 0,
  mouthForm: 0.25,
  mouthFunnel: 0,
  mouthPucker: 0,
  mouthX: 0,
  cheekPuff: 0,
  cheekBlush: 0.18,
  bodyAngleX: 0,
  bodyAngleY: 0,
  bodyAngleZ: 0,
  hipSway: 0,
  armL: 0,
  armR: 0,
  breath: 0,
  physicsStrength: 1.0,
  bustPhysics: 0.48,
  hairPhysics: 0.78,
  eyeJellyIntensity: 1.0,
  wind: 0.36,
};

/** Neutral baseline for every expression-controlled channel so switching expressions never leaks stale offsets. */
export const EXPRESSION_NEUTRAL_BASE: Partial<RigParams> = {
  angleX: 0,
  angleY: 0,
  angleZ: 0,
  eyeLOpen: 1.0,
  eyeROpen: 1.0,
  eyeLSmile: 0,
  eyeRSmile: 0,
  eyeBallX: 0,
  eyeBallY: 0,
  eyeStarry: 0,
  browY: 0,
  browLY: 0,
  browRY: 0,
  browLAngle: 0,
  browRAngle: 0,
  mouthOpenY: 0,
  mouthForm: 0.25,
  mouthFunnel: 0,
  mouthPucker: 0,
  mouthX: 0,
  cheekPuff: 0,
  cheekBlush: 0.18,
  bodyAngleX: 0,
  bodyAngleY: 0,
  bodyAngleZ: 0,
};

function expr(patch: Partial<RigParams>): Partial<RigParams> {
  return { ...EXPRESSION_NEUTRAL_BASE, ...patch };
}

const PARAM_CLAMPS: Partial<Record<keyof RigParams, [number, number]>> = {
  angleX: [-30, 30],
  angleY: [-30, 30],
  angleZ: [-30, 30],
  eyeLOpen: [0, 1.25],
  eyeROpen: [0, 1.25],
  eyeLSmile: [0, 1],
  eyeRSmile: [0, 1],
  eyeBallX: [-1, 1],
  eyeBallY: [-1, 1],
  eyeStarry: [0, 1],
  browY: [-1, 1],
  browLY: [-1, 1],
  browRY: [-1, 1],
  browLAngle: [-1, 1],
  browRAngle: [-1, 1],
  mouthOpenY: [0, 1],
  mouthForm: [-1, 1],
  mouthFunnel: [0, 1],
  mouthPucker: [0, 1],
  mouthX: [-1, 1],
  cheekPuff: [0, 1],
  cheekBlush: [0, 1],
  bodyAngleX: [-15, 15],
  bodyAngleY: [-10, 10],
  bodyAngleZ: [-12, 12],
};

/** Scale an expression preset cleanly around neutral baseline (supports 0..1.5 intensity). */
export function resolveExpressionOverrides(
  id: ExpressionId,
  intensity = 1.0
): Partial<RigParams> {
  const preset = EXPRESSION_PRESETS.find((e) => e.id === id);
  if (!preset || id === 'normal') return { ...EXPRESSION_NEUTRAL_BASE };
  const scale = Math.max(0, Math.min(1.5, intensity));
  const out: Partial<RigParams> = {};
  for (const key of Object.keys(EXPRESSION_NEUTRAL_BASE) as Array<keyof RigParams>) {
    const base = EXPRESSION_NEUTRAL_BASE[key] ?? 0;
    const target = preset.overrides[key] ?? base;
    let val = base + (target - base) * scale;
    const clamp = PARAM_CLAMPS[key];
    if (clamp) val = Math.max(clamp[0], Math.min(clamp[1], val));
    out[key] = val;
  }
  return out;
}

export type ExpressionGroup = 'warm' | 'playful' | 'dramatic' | 'calm';

export interface ExpressionPreset {
  id: ExpressionId;
  label: string;
  sublabel: string;
  group: ExpressionGroup;
  accent: string;
  hotkey?: string;
  overrides: Partial<RigParams>;
}

export const EXPRESSION_PRESETS: ExpressionPreset[] = [
  {
    id: 'normal',
    label: 'Neutral',
    sublabel: 'Balanced',
    group: 'calm',
    accent: '#94a3b8',
    hotkey: '1',
    overrides: expr({}),
  },
  {
    id: 'happy',
    label: 'Radiant Smile',
    sublabel: 'Joyful',
    group: 'warm',
    accent: '#38bdf8',
    hotkey: '2',
    overrides: expr({
      eyeLOpen: 0.94,
      eyeROpen: 0.94,
      eyeLSmile: 0.78,
      eyeRSmile: 0.78,
      eyeStarry: 0.42,
      browY: 0.46,
      browLY: 0.46,
      browRY: 0.46,
      browLAngle: 0.16,
      browRAngle: 0.16,
      mouthOpenY: 0.74,
      mouthForm: 1.0,
      cheekBlush: 0.7,
      angleY: 3,
      angleZ: 2.5,
    }),
  },
  {
    id: 'wink',
    label: 'Playful Wink',
    sublabel: 'Charming',
    group: 'playful',
    accent: '#34d399',
    hotkey: '3',
    overrides: expr({
      eyeLOpen: 0.0,
      eyeROpen: 1.04,
      eyeLSmile: 1.0,
      eyeRSmile: 0.45,
      eyeStarry: 0.35,
      browY: 0.34,
      browLY: 0.18,
      browRY: 0.48,
      mouthOpenY: 0.44,
      mouthForm: 0.92,
      mouthX: 0.36,
      cheekBlush: 0.56,
      angleZ: 9,
      angleX: 7,
      angleY: 2,
      bodyAngleZ: 2.4,
    }),
  },
  {
    id: 'blush',
    label: 'Flustered',
    sublabel: 'Shy Glow',
    group: 'warm',
    accent: '#fb7185',
    hotkey: '4',
    overrides: expr({
      eyeLOpen: 0.8,
      eyeROpen: 0.8,
      browY: 0.32,
      browLY: 0.32,
      browRY: 0.32,
      browLAngle: 0.52,
      browRAngle: 0.52,
      mouthOpenY: 0.12,
      mouthForm: -0.32,
      mouthPucker: 0.78,
      cheekPuff: 0.52,
      cheekBlush: 0.96,
      angleY: -7.5,
      angleZ: 6.5,
      angleX: 5,
      eyeBallX: -0.34,
      eyeBallY: -0.24,
    }),
  },
  {
    id: 'giggle',
    label: 'Sweet Giggle',
    sublabel: 'Closed Smile',
    group: 'warm',
    accent: '#f472b6',
    hotkey: '5',
    overrides: expr({
      eyeLOpen: 0.06,
      eyeROpen: 0.06,
      eyeLSmile: 1.0,
      eyeRSmile: 1.0,
      browY: 0.42,
      browLY: 0.42,
      browRY: 0.42,
      browLAngle: 0.2,
      browRAngle: 0.2,
      mouthOpenY: 0.48,
      mouthForm: 0.96,
      cheekBlush: 0.76,
      angleZ: -5.5,
      angleY: 3.5,
      bodyAngleZ: -1.8,
    }),
  },
  {
    id: 'starstruck',
    label: 'Starstruck',
    sublabel: 'Adoring',
    group: 'warm',
    accent: '#fbbf24',
    hotkey: '6',
    overrides: expr({
      eyeLOpen: 1.15,
      eyeROpen: 1.15,
      eyeLSmile: 0.48,
      eyeRSmile: 0.48,
      eyeStarry: 1.0,
      browY: 0.68,
      browLY: 0.68,
      browRY: 0.68,
      mouthOpenY: 0.6,
      mouthForm: 0.85,
      mouthFunnel: 0.32,
      cheekBlush: 0.84,
      angleY: 6.5,
      angleZ: 4,
      eyeBallY: 0.18,
    }),
  },
  {
    id: 'pout',
    label: 'Pouty Sulk',
    sublabel: 'Puffed Cheek',
    group: 'playful',
    accent: '#fb923c',
    hotkey: '7',
    overrides: expr({
      eyeLOpen: 0.84,
      eyeROpen: 0.84,
      browY: -0.45,
      browLY: -0.45,
      browRY: -0.45,
      browLAngle: -0.42,
      browRAngle: -0.42,
      mouthOpenY: 0.0,
      mouthForm: -0.58,
      mouthPucker: 0.94,
      mouthX: -0.22,
      cheekPuff: 0.96,
      cheekBlush: 0.64,
      angleX: 8,
      angleY: -5,
      angleZ: -4.5,
      eyeBallX: -0.46,
      eyeBallY: 0.14,
    }),
  },
  {
    id: 'tsun',
    label: 'Tsundere',
    sublabel: 'Side Glance',
    group: 'playful',
    accent: '#f59e0b',
    hotkey: '8',
    overrides: expr({
      eyeLOpen: 0.82,
      eyeROpen: 0.82,
      browY: -0.7,
      browLY: -0.7,
      browRY: -0.7,
      browLAngle: -0.56,
      browRAngle: -0.56,
      mouthOpenY: 0.0,
      mouthForm: -0.48,
      mouthX: -0.25,
      cheekBlush: 0.56,
      angleX: -11,
      angleY: -4,
      angleZ: -6,
      eyeBallX: 0.52,
      eyeBallY: 0.1,
      bodyAngleX: -2.4,
    }),
  },
  {
    id: 'smug',
    label: 'Smug Grin',
    sublabel: 'Confident',
    group: 'playful',
    accent: '#a855f7',
    overrides: expr({
      eyeLOpen: 0.72,
      eyeROpen: 0.64,
      eyeLSmile: 0.45,
      eyeRSmile: 0.48,
      browLY: 0.36,
      browRY: -0.24,
      browY: 0.06,
      browLAngle: 0.15,
      browRAngle: -0.35,
      mouthOpenY: 0.0,
      mouthForm: 0.88,
      mouthX: 0.68,
      cheekBlush: 0.3,
      angleX: -6,
      angleY: 3.5,
      angleZ: 4.5,
      eyeBallX: 0.25,
    }),
  },
  {
    id: 'curious',
    label: 'Curious Huh?',
    sublabel: 'Inquisitive',
    group: 'playful',
    accent: '#2dd4bf',
    overrides: expr({
      eyeLOpen: 1.06,
      eyeROpen: 0.9,
      browLY: 0.62,
      browRY: -0.18,
      browY: 0.22,
      browLAngle: 0.28,
      browRAngle: -0.25,
      mouthOpenY: 0.26,
      mouthForm: -0.1,
      mouthFunnel: 0.42,
      mouthX: 0.2,
      cheekBlush: 0.22,
      angleZ: 13.5,
      angleX: 6,
      angleY: 2.5,
      eyeBallX: -0.22,
      eyeBallY: 0.12,
      bodyAngleZ: 2.6,
    }),
  },
  {
    id: 'surprised',
    label: 'Starry Awe',
    sublabel: 'Amazed',
    group: 'dramatic',
    accent: '#06b6d4',
    overrides: expr({
      eyeLOpen: 1.2,
      eyeROpen: 1.2,
      eyeStarry: 0.92,
      browY: 0.92,
      browLY: 0.92,
      browRY: 0.92,
      mouthOpenY: 0.84,
      mouthFunnel: 0.92,
      mouthPucker: 0.42,
      cheekBlush: 0.46,
      angleY: 6.5,
      bodyAngleY: 2.2,
    }),
  },
  {
    id: 'shock',
    label: 'Startled',
    sublabel: 'Wide-Eyed',
    group: 'dramatic',
    accent: '#ec4899',
    overrides: expr({
      eyeLOpen: 1.24,
      eyeROpen: 1.24,
      eyeStarry: 0.0,
      browY: 0.96,
      browLY: 0.96,
      browRY: 0.96,
      browLAngle: 0.35,
      browRAngle: 0.35,
      mouthOpenY: 0.94,
      mouthForm: -0.55,
      mouthFunnel: 0.65,
      cheekBlush: 0.14,
      angleY: 8,
      angleZ: -4,
      bodyAngleY: 3.5,
      eyeBallY: -0.06,
    }),
  },
  {
    id: 'fierce',
    label: 'Fierce Focus',
    sublabel: 'Determined',
    group: 'dramatic',
    accent: '#ef4444',
    overrides: expr({
      eyeLOpen: 0.88,
      eyeROpen: 0.88,
      browY: -0.68,
      browLY: -0.68,
      browRY: -0.68,
      browLAngle: -0.82,
      browRAngle: -0.82,
      mouthOpenY: 0.14,
      mouthForm: -0.68,
      cheekBlush: 0.12,
      angleY: -4.5,
      angleX: -4,
      eyeBallX: 0.14,
      eyeBallY: 0.18,
      bodyAngleX: -1.8,
    }),
  },
  {
    id: 'melancholy',
    label: 'Wistful',
    sublabel: 'Teary Plea',
    group: 'dramatic',
    accent: '#60a5fa',
    overrides: expr({
      eyeLOpen: 0.72,
      eyeROpen: 0.72,
      eyeStarry: 0.22,
      browY: 0.28,
      browLY: 0.28,
      browRY: 0.28,
      browLAngle: 0.82,
      browRAngle: 0.82,
      mouthOpenY: 0.12,
      mouthForm: -0.62,
      mouthPucker: 0.36,
      cheekBlush: 0.44,
      angleY: -8.5,
      angleZ: -6.5,
      eyeBallY: -0.34,
      bodyAngleY: -2.0,
    }),
  },
  {
    id: 'daydream',
    label: 'Daydream',
    sublabel: 'Drifting',
    group: 'calm',
    accent: '#818cf8',
    overrides: expr({
      eyeLOpen: 0.76,
      eyeROpen: 0.76,
      eyeLSmile: 0.24,
      eyeRSmile: 0.24,
      browY: 0.16,
      browLY: 0.16,
      browRY: 0.16,
      mouthOpenY: 0.08,
      mouthForm: 0.45,
      cheekBlush: 0.28,
      angleX: 9,
      angleY: 7.5,
      angleZ: 6,
      eyeBallX: 0.46,
      eyeBallY: 0.56,
    }),
  },
  {
    id: 'sleepy',
    label: 'Drowsy',
    sublabel: 'Half-Asleep',
    group: 'calm',
    accent: '#6366f1',
    overrides: expr({
      eyeLOpen: 0.0,
      eyeROpen: 0.0,
      browY: -0.24,
      browLY: -0.24,
      browRY: -0.24,
      browLAngle: 0.25,
      browRAngle: 0.25,
      mouthOpenY: 0.18,
      mouthFunnel: 0.48,
      cheekBlush: 0.34,
      angleY: -9,
      angleZ: -7.5,
      bodyAngleZ: -2.2,
    }),
  },
];

export interface VowelPreset {
  id: VowelId;
  label: string;
  kana: string;
  params: Partial<RigParams>;
}

export const VOWEL_PRESETS: VowelPreset[] = [
  { id: 'REST', label: 'Rest', kana: '–', params: { mouthOpenY: 0, mouthForm: 0.25, mouthFunnel: 0, mouthPucker: 0, mouthX: 0 } },
  { id: 'A', label: 'A', kana: 'あ', params: { mouthOpenY: 0.92, mouthForm: 0.45, mouthFunnel: 0.15, mouthPucker: 0, mouthX: 0 } },
  { id: 'I', label: 'I', kana: 'い', params: { mouthOpenY: 0.34, mouthForm: 1.0, mouthFunnel: 0, mouthPucker: 0, mouthX: 0 } },
  { id: 'U', label: 'U', kana: 'う', params: { mouthOpenY: 0.42, mouthForm: -0.45, mouthFunnel: 0.55, mouthPucker: 0.92, mouthX: 0 } },
  { id: 'E', label: 'E', kana: 'え', params: { mouthOpenY: 0.62, mouthForm: 0.65, mouthFunnel: 0.05, mouthPucker: 0, mouthX: 0 } },
  { id: 'O', label: 'O', kana: 'お', params: { mouthOpenY: 0.82, mouthForm: -0.35, mouthFunnel: 0.95, mouthPucker: 0.48, mouthX: 0 } },
];

export type MotionCategory = 'social' | 'expressive' | 'ambient';

export interface MotionPreset {
  id: MotionId;
  label: string;
  sublabel: string;
  category: MotionCategory;
  durationMs: number;
  bounceAt?: number;
  bounceStrength?: number;
}

export const MOTION_PRESETS: MotionPreset[] = [
  { id: 'nod', label: 'Warm Nod', sublabel: 'Agree', category: 'social', durationMs: 1450 },
  { id: 'shake_no', label: 'Head Shake', sublabel: 'Decline', category: 'social', durationMs: 1650 },
  { id: 'greet_bow', label: 'Stage Bow', sublabel: 'Salute', category: 'social', durationMs: 2200 },
  { id: 'talk', label: 'Live Speech', sublabel: 'AIUEO', category: 'social', durationMs: 2800 },
  { id: 'tilt', label: 'Curious Tilt', sublabel: 'Inquire', category: 'expressive', durationMs: 1850 },
  { id: 'gasp', label: 'Double-Take', sublabel: 'Startle', category: 'expressive', durationMs: 1650, bounceAt: 0.12, bounceStrength: 0.95 },
  { id: 'laugh', label: 'Hearty Laugh', sublabel: 'Joyful', category: 'expressive', durationMs: 2150, bounceAt: 0.18, bounceStrength: 0.72 },
  { id: 'shy_fidget', label: 'Shy Fidget', sublabel: 'Fluster', category: 'expressive', durationMs: 2550 },
  { id: 'bounce', label: 'Joyful Hop', sublabel: 'Spring', category: 'expressive', durationMs: 1200, bounceAt: 0.06, bounceStrength: 1.2 },
  { id: 'breeze', label: 'Wind Gust', sublabel: 'Hair Sway', category: 'ambient', durationMs: 2900 },
  { id: 'sigh', label: 'Deep Sigh', sublabel: 'Exhale', category: 'ambient', durationMs: 2600 },
  { id: 'look_around', label: 'Scan Stage', sublabel: 'Eye Lead', category: 'ambient', durationMs: 2950 },
  { id: 'hip_sway_groove', label: 'Hip Sway Dance', sublabel: 'S-Curve', category: 'expressive', durationMs: 3400 },
  { id: 'shy_peek', label: 'Shy Peek', sublabel: 'Lean In', category: 'expressive', durationMs: 2800 },
  { id: 'runway_turn', label: 'Runway Glance', sublabel: '3/4 Turn', category: 'social', durationMs: 3200 },
  { id: 'wind_bloom', label: 'Breeze Bloom', sublabel: 'Skirt & Hair', category: 'ambient', durationMs: 3500 },
];

export interface ShowreelCue {
  expression: ExpressionId;
  motion: MotionId;
  delayMs: number;
}

export interface ShowreelPreset {
  id: string;
  label: string;
  cues: ShowreelCue[];
}

export const SHOWREEL_PRESETS: ShowreelPreset[] = [
  {
    id: 'stream_intro',
    label: 'Stream Intro',
    cues: [
      { expression: 'happy', motion: 'greet_bow', delayMs: 2200 },
      { expression: 'happy', motion: 'talk', delayMs: 2700 },
      { expression: 'wink', motion: 'bounce', delayMs: 1400 },
    ],
  },
  {
    id: 'tsundere_skit',
    label: 'Tsundere Skit',
    cues: [
      { expression: 'pout', motion: 'shake_no', delayMs: 1700 },
      { expression: 'tsun', motion: 'tilt', delayMs: 1900 },
      { expression: 'blush', motion: 'shy_fidget', delayMs: 2600 },
    ],
  },
  {
    id: 'starry_moment',
    label: 'Starry Discovery',
    cues: [
      { expression: 'curious', motion: 'look_around', delayMs: 2800 },
      { expression: 'starstruck', motion: 'gasp', delayMs: 1700 },
      { expression: 'giggle', motion: 'laugh', delayMs: 2200 },
    ],
  },
  {
    id: 'calm_interlude',
    label: 'Calm Interlude',
    cues: [
      { expression: 'daydream', motion: 'breeze', delayMs: 2900 },
      { expression: 'sleepy', motion: 'sigh', delayMs: 2600 },
      { expression: 'normal', motion: 'nod', delayMs: 1500 },
    ],
  },
];

export const DEFAULT_LANDMARKS: AvatarLandmarks = {
  headPivot: { x: 0.5, y: 0.54 },
  headCenter: { x: 0.5, y: 0.37 },
  faceRadius: { rx: 0.145, ry: 0.155 },
  leftEye: { x: 0.425, y: 0.375, w: 0.088, h: 0.056 },
  rightEye: { x: 0.575, y: 0.375, w: 0.088, h: 0.056 },
  mouth: { x: 0.5, y: 0.468, w: 0.062, h: 0.038 },
  leftBrow: { x: 0.425, y: 0.328, w: 0.082 },
  rightBrow: { x: 0.575, y: 0.328, w: 0.082 },
  leftCheek: { x: 0.395, y: 0.425 },
  rightCheek: { x: 0.605, y: 0.425 },
  bustCenter: { x: 0.5, y: 0.69, w: 0.3, h: 0.2 },
  hairRootL: { x: 0.33, y: 0.19 },
  hairRootR: { x: 0.67, y: 0.19 },
  bangsRoot: { x: 0.5, y: 0.16 },
};

export interface PartRoleMeta {
  label: string;
  color: string;
  defaultZ: number;
  defaultDepth: number;
  defaultFollowHead: number;
  defaultPhysics: number;
}

export const PART_ROLE_META: Record<PartRole, PartRoleMeta> = {
  back_hair: { label: 'Back Hair', color: '#8b5cf6', defaultZ: 10, defaultDepth: -0.68, defaultFollowHead: 0.85, defaultPhysics: 0.65 },
  back_hair_mid: { label: 'Back Hair Mid', color: '#7c3aed', defaultZ: 12, defaultDepth: -0.58, defaultFollowHead: 0.88, defaultPhysics: 0.7 },
  back_hair_low: { label: 'Back Hair Tips', color: '#6d28d9', defaultZ: 11, defaultDepth: -0.62, defaultFollowHead: 0.84, defaultPhysics: 1.0 },
  wing_back: { label: 'Back Wings', color: '#ec4899', defaultZ: 8, defaultDepth: -0.75, defaultFollowHead: 0.05, defaultPhysics: 0.65 },
  skirt_back: { label: 'Back Skirt', color: '#6366f1', defaultZ: 14, defaultDepth: -0.35, defaultFollowHead: 0.0, defaultPhysics: 0.95 },
  twin_tail_l: { label: 'Left Twin-Tail', color: '#a855f7', defaultZ: 15, defaultDepth: -0.48, defaultFollowHead: 0.9, defaultPhysics: 0.9 },
  twin_tail_l_low: { label: 'Left Twin-Tail Tip', color: '#9333ea', defaultZ: 15.2, defaultDepth: -0.46, defaultFollowHead: 0.88, defaultPhysics: 1.0 },
  twin_tail_r: { label: 'Right Twin-Tail', color: '#a855f7', defaultZ: 16, defaultDepth: -0.48, defaultFollowHead: 0.9, defaultPhysics: 0.9 },
  twin_tail_r_low: { label: 'Right Twin-Tail Tip', color: '#9333ea', defaultZ: 16.2, defaultDepth: -0.46, defaultFollowHead: 0.88, defaultPhysics: 1.0 },
  body: { label: 'Body / Outfit', color: '#ec4899', defaultZ: 25, defaultDepth: -0.15, defaultFollowHead: 0.08, defaultPhysics: 0.35 },
  neck: { label: 'Neck Column', color: '#f97316', defaultZ: 28, defaultDepth: -0.08, defaultFollowHead: 0.42, defaultPhysics: 0.0 },
  neck_shadow: { label: 'Neck Shadow', color: '#9a3412', defaultZ: 29, defaultDepth: -0.06, defaultFollowHead: 0.65, defaultPhysics: 0.0 },
  arm_l: { label: 'Left Arm', color: '#db2777', defaultZ: 26, defaultDepth: 0.06, defaultFollowHead: 0.04, defaultPhysics: 0.25 },
  arm_r: { label: 'Right Arm', color: '#db2777', defaultZ: 27, defaultDepth: 0.06, defaultFollowHead: 0.04, defaultPhysics: 0.25 },
  socks: { label: 'Stockings', color: '#475569', defaultZ: 26, defaultDepth: -0.1, defaultFollowHead: 0.0, defaultPhysics: 0.05 },
  shoes: { label: 'Footwear', color: '#334155', defaultZ: 27, defaultDepth: -0.08, defaultFollowHead: 0.0, defaultPhysics: 0.0 },
  dress: { label: 'Dress / Main', color: '#e11d48', defaultZ: 30, defaultDepth: 0.04, defaultFollowHead: 0.05, defaultPhysics: 0.55 },
  coat: { label: 'Coat / Mantle', color: '#be185d', defaultZ: 32, defaultDepth: 0.08, defaultFollowHead: 0.06, defaultPhysics: 0.6 },
  necklace: { label: 'Necklace / Bow', color: '#f59e0b', defaultZ: 33, defaultDepth: 0.1, defaultFollowHead: 0.16, defaultPhysics: 0.35 },
  skirt_front: { label: 'Front Skirt', color: '#254edb', defaultZ: 31, defaultDepth: 0.12, defaultFollowHead: 0.0, defaultPhysics: 0.85 },
  ribbon: { label: 'Ribbon', color: '#06b6d4', defaultZ: 34, defaultDepth: 0.14, defaultFollowHead: 0.15, defaultPhysics: 0.9 },
  ear_l: { label: 'Left Ear', color: '#fbbf24', defaultZ: 38, defaultDepth: -0.45, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  ear_r: { label: 'Right Ear', color: '#fbbf24', defaultZ: 39, defaultDepth: -0.45, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  head_base: { label: 'Face Base', color: '#f59e0b', defaultZ: 40, defaultDepth: 0.02, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  cheek_blush: { label: 'Cheek Blush', color: '#fb7185', defaultZ: 42, defaultDepth: 0.15, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  nose: { label: 'Nose Tip', color: '#ea580c', defaultZ: 48, defaultDepth: 0.85, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l: { label: 'Left Eye', color: '#38bdf8', defaultZ: 50, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r: { label: 'Right Eye', color: '#38bdf8', defaultZ: 51, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_sclera: { label: 'Left Sclera', color: '#7dd3fc', defaultZ: 49, defaultDepth: 0.3, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_sclera: { label: 'Right Sclera', color: '#7dd3fc', defaultZ: 50, defaultDepth: 0.3, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_pupil: { label: 'Left Iris', color: '#0ea5e9', defaultZ: 52, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_pupil: { label: 'Right Iris', color: '#0ea5e9', defaultZ: 53, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_highlight: { label: 'Left Jelly Specular', color: '#e0f2fe', defaultZ: 53, defaultDepth: 0.45, defaultFollowHead: 1.0, defaultPhysics: 0.4 },
  eye_r_highlight: { label: 'Right Jelly Specular', color: '#e0f2fe', defaultZ: 54, defaultDepth: 0.45, defaultFollowHead: 1.0, defaultPhysics: 0.4 },
  eye_l_starry: { label: 'Left Starry Eye', color: '#22d3ee', defaultZ: 54, defaultDepth: 0.46, defaultFollowHead: 1.0, defaultPhysics: 0.3 },
  eye_r_starry: { label: 'Right Starry Eye', color: '#22d3ee', defaultZ: 55, defaultDepth: 0.46, defaultFollowHead: 1.0, defaultPhysics: 0.3 },
  eye_l_lashes_lower: { label: 'Left Lower Lash', color: '#0284c7', defaultZ: 55, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_lashes_lower: { label: 'Right Lower Lash', color: '#0284c7', defaultZ: 55, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_lashes_upper: { label: 'Left Upper Lash', color: '#0369a1', defaultZ: 56, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  eye_r_lashes_upper: { label: 'Right Upper Lash', color: '#0369a1', defaultZ: 56, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  eye_l_crease: { label: 'Left Lid Crease', color: '#38bdf8', defaultZ: 56, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_crease: { label: 'Right Lid Crease', color: '#38bdf8', defaultZ: 56, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed: { label: 'Closed Eyes', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed_l: { label: 'Left Closed Eye', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed_r: { label: 'Right Closed Eye', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_smile_l: { label: 'Left Smile Arc', color: '#93c5fd', defaultZ: 58, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_smile_r: { label: 'Right Smile Arc', color: '#93c5fd', defaultZ: 58, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eyebrows: { label: 'Eyebrows', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  brow_l: { label: 'Left Brow', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  brow_r: { label: 'Right Brow', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth: { label: 'Mouth (Closed)', color: '#f43f5e', defaultZ: 56, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_open: { label: 'Mouth (Open)', color: '#fb7185', defaultZ: 57, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_a: { label: 'Mouth (Ah)', color: '#fb7185', defaultZ: 57.1, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_i: { label: 'Mouth (Ee)', color: '#fb7185', defaultZ: 57.2, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_o: { label: 'Mouth (Oh)', color: '#fb7185', defaultZ: 57.3, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_smile: { label: 'Mouth (Smile)', color: '#fda4af', defaultZ: 56.5, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_cavity: { label: 'Mouth Cavity', color: '#be123c', defaultZ: 55, defaultDepth: 0.32, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_tongue: { label: 'Tongue', color: '#fb7185', defaultZ: 56, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_teeth: { label: 'Teeth', color: '#f8fafc', defaultZ: 56, defaultDepth: 0.35, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_lip_open: { label: 'Open Lip Line', color: '#e11d48', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_pout: { label: 'Pout Lip', color: '#f43f5e', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  side_hair_l: { label: 'Left Side Locks', color: '#a855f7', defaultZ: 68, defaultDepth: 0.48, defaultFollowHead: 1.0, defaultPhysics: 0.6 },
  side_hair_r: { label: 'Right Side Locks', color: '#a855f7', defaultZ: 69, defaultDepth: 0.48, defaultFollowHead: 1.0, defaultPhysics: 0.6 },
  front_hair: { label: 'Front Bangs', color: '#c084fc', defaultZ: 70, defaultDepth: 0.56, defaultFollowHead: 1.0, defaultPhysics: 0.45 },
  ahoge: { label: 'Ahoge', color: '#d8b4fe', defaultZ: 72, defaultDepth: 0.6, defaultFollowHead: 1.0, defaultPhysics: 0.9 },
  headwear: { label: 'Headwear', color: '#f472b6', defaultZ: 78, defaultDepth: 0.65, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  accessory: { label: 'Accessory / Bow', color: '#f472b6', defaultZ: 80, defaultDepth: 0.65, defaultFollowHead: 1.0, defaultPhysics: 0.5 },
  custom: { label: 'Custom Part', color: '#94a3b8', defaultZ: 60, defaultDepth: 0.1, defaultFollowHead: 0.6, defaultPhysics: 0.25 },
};

export const CHARACTER_PROMPT_PRESETS = [
  {
    title: 'Mixel Silver Prism Mascot',
    tag: 'Official Style',
    prompt:
      'High-definition Japanese Live2D VTuber upper-body illustration, silky silver-lavender twin-tails with cyan prism hairpins, sapphire-violet jewel eyes, crisp white ruffled blouse under a cropped midnight-navy techwear jacket with cyan-gold ribbon bow, front-facing symmetrical pose, gentle closed smile, arms relaxed at sides, clean cel-shaded anime lineart on pure white background',
  },
  {
    title: 'Gothic Twin-Tail Maiden',
    tag: 'Classic Live2D',
    prompt:
      'Gothic Lolita anime VTuber upper-body illustration, glossy charcoal-black twin-tails with silk ribbon bows, soft blunt bangs, luminous crimson eyes with a tiny beauty mark under right eye, dusty-rose lace ruffled blouse with black heart bow and choker, front-facing symmetrical view, neutral gentle closed-mouth expression, arms relaxed at sides, crisp cel-shaded art',
  },
  {
    title: 'Sakura Kitsune Shrine Maiden',
    tag: 'Fantasy Shrine',
    prompt:
      'Japanese fantasy kitsune anime VTuber upper-body illustration, pastel sakura-pink long straight hair with fluffy white-tipped fox ears and golden bell red ribbon ornament, warm amber eyes, modernized crimson-and-white shrine maiden outfit with gold tassel bow, symmetrical front-facing portrait, serene expression, high-grade Live2D character sheet',
  },
  {
    title: 'Starlight Academy Mage',
    tag: 'Shonen Style',
    prompt:
      'Anime fantasy academy boy VTuber upper-body illustration, deep midnight-blue softly wavy short hair with golden starlight ear cuff, clear emerald-green eyes, tailored navy cape with gold filigree over a crisp white stand-collar shirt and sapphire lapel pin, symmetrical front-facing Live2D pose, refreshing calm expression, clean anime cel shading',
  },
];
