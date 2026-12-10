/**
 * Unified Data-Driven Live2D Rig Schema (mixel.live2d.rig.v1)
 *
 * Bridges 3 open-source tiers seamlessly on one WebGL2 pipeline:
 * - Tier 0: Zero-API-key 5-layer local silhouette rig
 * - Tier 1: 12-layer NB3 standard rig & full `komarig/v1` compatibility
 * - Tier 2: 47-layer commercial Pro rig (Eye Jelly, AIUEO/VBridger mouth, anime passes)
 *           & modular dress-up / articulated arm poses (`wardrobe`).
 */

export type PartRole =
  | 'back_hair'
  | 'back_hair_mid'
  | 'back_hair_low'
  | 'wing_back'
  | 'skirt_back'
  | 'twin_tail_l'
  | 'twin_tail_l_low'
  | 'twin_tail_r'
  | 'twin_tail_r_low'
  | 'body'
  | 'neck'
  | 'neck_shadow'
  | 'arm_l'
  | 'arm_r'
  | 'socks'
  | 'shoes'
  | 'dress'
  | 'coat'
  | 'necklace'
  | 'skirt_front'
  | 'ribbon'
  | 'ear_l'
  | 'ear_r'
  | 'head_base'
  | 'cheek_blush'
  | 'nose'
  | 'eye_l'
  | 'eye_r'
  | 'eye_l_sclera'
  | 'eye_r_sclera'
  | 'eye_l_pupil'
  | 'eye_r_pupil'
  | 'eye_l_highlight'
  | 'eye_r_highlight'
  | 'eye_l_starry'
  | 'eye_r_starry'
  | 'eye_l_lashes_lower'
  | 'eye_r_lashes_lower'
  | 'eye_l_lashes_upper'
  | 'eye_r_lashes_upper'
  | 'eye_l_crease'
  | 'eye_r_crease'
  | 'eye_closed'
  | 'eye_closed_l'
  | 'eye_closed_r'
  | 'eye_smile_l'
  | 'eye_smile_r'
  | 'eyebrows'
  | 'brow_l'
  | 'brow_r'
  | 'mouth'
  | 'mouth_open'
  | 'mouth_a'
  | 'mouth_i'
  | 'mouth_o'
  | 'mouth_smile'
  | 'mouth_cavity'
  | 'mouth_tongue'
  | 'mouth_teeth'
  | 'mouth_lip_open'
  | 'mouth_pout'
  | 'side_hair_l'
  | 'side_hair_r'
  | 'front_hair'
  | 'ahoge'
  | 'headwear'
  | 'accessory'
  | 'custom';

export interface Point2D {
  x: number;
  y: number;
}

export interface RectNorm {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HslTint {
  hueShift: number; // -180 .. 180 deg
  satScale: number; // 0 .. 2.0
  lumScale: number; // 0.5 .. 1.5
}

export type ArmPoseId = 'default' | 'behind_back' | 'hip' | 'collarbone' | 'queen';

export interface AvatarLandmarks {
  headPivot: Point2D;
  headCenter: Point2D;
  faceRadius: { rx: number; ry: number };
  leftEye: RectNorm;
  rightEye: RectNorm;
  mouth: RectNorm;
  leftBrow: { x: number; y: number; w: number };
  rightBrow: { x: number; y: number; w: number };
  leftCheek: Point2D;
  rightCheek: Point2D;
  bustCenter: RectNorm;
  hairRootL: Point2D;
  hairRootR: Point2D;
  bangsRoot: Point2D;
  nose?: Point2D;
  shoulderL?: Point2D;
  shoulderR?: Point2D;
}

export interface RigParams {
  // Head / Face Angle (Live2D ParamAngleX/Y/Z)
  angleX: number; // -30 .. 30
  angleY: number; // -30 .. 30
  angleZ: number; // -30 .. 30

  // Eyes & Expression
  eyeLOpen: number; // 0 .. 1.25
  eyeROpen: number; // 0 .. 1.25
  eyeLSmile: number; // 0 .. 1
  eyeRSmile: number; // 0 .. 1
  eyeBallX: number; // -1 .. 1
  eyeBallY: number; // -1 .. 1
  eyeStarry: number; // 0 .. 1

  // Eyebrows (unified + split L/R for ARKit 52)
  browY: number; // -1 .. 1
  browLY: number; // -1 .. 1
  browRY: number; // -1 .. 1
  browLAngle: number; // -1 .. 1
  browRAngle: number; // -1 .. 1

  // Mouth (Standard + VBridger AIUEO)
  mouthOpenY: number; // 0 .. 1
  mouthForm: number; // -1 .. 1
  mouthFunnel: number; // 0 .. 1 (O)
  mouthPucker: number; // 0 .. 1 (U / pout)
  mouthX: number; // -1 .. 1
  cheekPuff: number; // 0 .. 1
  cheekBlush: number; // 0 .. 1

  // Body & Arms
  bodyAngleX: number; // -15 .. 15
  bodyAngleY: number; // -10 .. 10
  bodyAngleZ: number; // -12 .. 12
  /** S-curve contrapposto pelvis/hip lateral sway (-1 .. 1) */
  hipSway?: number;
  armL: number; // -1 .. 1
  armR: number; // -1 .. 1
  breath: number; // 0 .. 1

  // Physics Controls
  physicsStrength: number; // 0 .. 2
  bustPhysics: number; // 0 .. 1
  hairPhysics: number; // 0 .. 1
  eyeJellyIntensity: number; // 0 .. 2
  wind: number; // 0 .. 2
}

/** Standard Live2D Cubism / ARKit 52 parameter names (interoperable with LangCore tracker) */
export type CubismParamId =
  | 'ParamAngleX'
  | 'ParamAngleY'
  | 'ParamAngleZ'
  | 'ParamEyeLOpen'
  | 'ParamEyeROpen'
  | 'ParamEyeLSmile'
  | 'ParamEyeRSmile'
  | 'ParamEyeBallX'
  | 'ParamEyeBallY'
  | 'ParamEyeStarry'
  | 'ParamBrowLY'
  | 'ParamBrowRY'
  | 'ParamBrowLAngle'
  | 'ParamBrowRAngle'
  | 'ParamMouthOpenY'
  | 'ParamMouthForm'
  | 'ParamMouthFunnel'
  | 'ParamMouthPucker'
  | 'ParamMouthX'
  | 'ParamCheekPuff'
  | 'ParamCheek'
  | 'ParamBodyAngleX'
  | 'ParamBodyAngleY'
  | 'ParamBodyAngleZ'
  | 'ParamArmL'
  | 'ParamArmR'
  | 'ParamBreath';

export interface RigPart {
  id: string;
  name: string;
  role: PartRole;
  imageUrl: string;
  zIndex: number;
  visible: boolean;
  opacity: number;
  depth: number; // -1 (far back) .. +1 (foreground) for 2.5D head parallax
  pivot: Point2D; // Normalized 0..1 anchor point
  /** Normalized placement rect inside the full model canvas [0..1] (supports HD sub-crops like HEAD_HD_BBOX!) */
  bounds: RectNorm;
  meshCols: number;
  meshRows: number;
  physicsWeight: number; // 0..1 sway factor
  followHead: number; // 0 = body space, 1 = full head space
  source: 'nano-banana-3' | 'local-smart' | 'preset' | 'imported';
  /** Optional part ID whose alpha/stencil masks this layer (e.g., sclera clipping iris, mouth_cavity clipping teeth) */
  clipBy?: string;
  /** Rigidly weld crown/temple vertices to head cage so bangs never tear during yaw/tilt (Velvet Atelier V2) */
  crownWeld?: boolean;
  /** Optional anime pass role */
  animePass?: 'normal' | 'brow_over_bangs' | 'lash_over_bangs';
  /** Optional wardrobe slot/item binding so modular dress-up toggles layers cleanly */
  wardrobeSlot?: WardrobeSlotId;
  wardrobeItemId?: string;
  armPose?: ArmPoseId;
  tint?: HslTint;
  promptHint?: string;
  alignmentWarning?: string;
}

export interface AnimeShaderPasses {
  bangsShadow?: {
    sourcePartRole: PartRole;
    clipToPartRole: PartRole;
    opacity: number;
    tint: [number, number, number];
  };
  browThroughBangs?: {
    opacity: number; // e.g., 0.68
  };
  lashThroughBangs?: {
    opacity: number; // e.g., 0.28
  };
}

export type WardrobeSlotId =
  | 'hair'
  | 'eyes'
  | 'dress'
  | 'coat'
  | 'socks'
  | 'shoes'
  | 'necklace'
  | 'headwear'
  | 'wings';

export interface WardrobeItemOption {
  id: string;
  slot: WardrobeSlotId;
  name: string;
  nameEn?: string;
  swatch?: string;
  /** Optional miniature preview image URL rendered on visual wardrobe cards */
  previewUrl?: string;
  /** Optional matching virtual 3D room for 1-click outfit + stage pairing */
  recommendedRoom?: VirtualRoomId;
  /** If true, equipping this item forces arm pose to default to prevent coat/arm clipping */
  blocksArmPose?: boolean;
  /** For eye contacts / hair dye: optional HSL tint override */
  tintL?: HslTint;
  tintR?: HslTint;
}

export interface WardrobeConfig {
  slots: WardrobeSlotId[];
  items: WardrobeItemOption[];
  defaultEquipped: Partial<Record<WardrobeSlotId, string>>;
  armPoses?: ArmPoseId[];
  defaultArmPose?: ArmPoseId;
}

export interface Pseudo3DLayer {
  id: string;
  imageUrl: string;
  parallaxX: number;
  parallaxY: number;
  opacity?: number;
}

export type SoftPartKind = 'cheek' | 'ear' | 'mass';

export interface SoftCheekPart {
  id: string;
  kind: 'cheek';
  /** Normalized canvas center [0..1] */
  center: Point2D;
  /** Normalized canvas ellipse radii */
  radius: { rx: number; ry: number };
  /** Fraction of radii at full weight (default 0.38) */
  core?: number;
  /** Soft pull reach in normalized canvas units */
  reach?: number;
  /** Fraction of reach allowed inward toward face midline (default 0.42) */
  inward?: number;
  /** Press dent strength 0..1 (default 0.46) */
  press?: number;
  /** Press inward squish 0..1 (default 0.48) */
  squish?: number;
  /** Spring frequency Hz (default 5.4) */
  hz?: number;
  /** Spring damping ratio (default 0.28) */
  damp?: number;
  /** Optional upper Y cutoff to keep eyes undisturbed */
  cutTopY?: number;
  /** Optional midline X cutoff to keep nose/mouth clean */
  cutInnerX?: number;
}

export interface SoftEarPart {
  id: string;
  kind: 'ear';
  /** Root pivot on head in normalized canvas coords */
  root: Point2D;
  /** Tip point in normalized canvas coords */
  tip: Point2D;
  /** Half-width at [root, tip] in normalized canvas units */
  width: [number, number];
  /** Soft feather beyond width (share of width[0], default 0.4) */
  feather?: number;
  /** Fraction along spine over which weight ramps to 1 (default 0.72) */
  bend?: number;
  hz?: number;
  damp?: number;
  /** Head acceleration drive gain (default 3.8) */
  drive?: number;
  /** Max swing angle in degrees (default 11) */
  maxAngleDeg?: number;
  /** Occasional twitch peak in degrees (default 6.5) */
  twitchDeg?: number;
  /** [minSec, maxSec] between organic twitches (default [4.5, 9.5]) */
  twitchEverySec?: [number, number];
}

export interface SoftMassPart {
  id: string;
  kind: 'mass';
  center: Point2D;
  radius: { rx: number; ry: number };
  maxDisp?: number;
  hz?: number;
  damp?: number;
  breathDrive?: number;
  talkDrive?: number;
}

export type SoftPartDef = SoftCheekPart | SoftEarPart | SoftMassPart;

export type AttachmentAnchorName =
  | 'head_top'
  | 'temple_l'
  | 'temple_r'
  | 'cheek_l'
  | 'cheek_r'
  | 'eyes'
  | 'brow_center'
  | 'body';

export interface AttachmentAnchor {
  /** Normalized canvas X [0..1] after live deformation */
  x: number;
  /** Normalized canvas Y [0..1] after live deformation */
  y: number;
  /** Clockwise rotation in radians */
  rotationRad: number;
  /** Live face-width scale reference (normalized canvas width) */
  scale: number;
}

export type StageStickerId =
  | 'sweat'
  | 'anger'
  | 'sparkle'
  | 'hearts'
  | 'question'
  | 'blush_lines'
  | 'cat_ears'
  | 'shades';

export type RecolorChannelId = 'hair' | 'eyeL' | 'eyeR' | 'outfit' | 'accent';
export type RecolorMap = Partial<Record<RecolorChannelId, HslTint>>;

export type PropPinTarget = 'head_top' | 'temple_l' | 'temple_r' | 'eyes' | 'body' | 'stage';

export interface CustomStageProp {
  id: string;
  name: string;
  imageUrl: string;
  pinTo: PropPinTarget;
  /** Offset from anchor in multiples of face width (or normalized stage 0..1 when pinTo === 'stage') */
  offsetX: number;
  offsetY: number;
  /** Size relative to face width (or stage width fraction when pinTo === 'stage') */
  scale: number;
  rotationDeg: number;
  flipX: boolean;
  visible: boolean;
  opacity?: number;
}

export interface SavedLook {
  id: string;
  name: string;
  recolor: RecolorMap;
  equipped?: Partial<Record<WardrobeSlotId, string>>;
  armPose?: ArmPoseId;
  stickers?: StageStickerId[];
  swatch?: string;
}

export interface AvatarModel {
  id: string;
  name: string;
  subtitle?: string;
  sourceImageUrl: string;
  width: number;
  height: number;
  parts: RigPart[];
  landmarks: AvatarLandmarks;
  createdWith: 'nano-banana-3' | 'local-smart' | 'preset' | 'imported';
  createdAt: number;
  modelNote?: string;
  tier?: 'quick' | 'standard' | 'pro';
  animePasses?: AnimeShaderPasses;
  wardrobe?: WardrobeConfig;
  pseudo3DBackdrop?: Pseudo3DLayer[];
  /** Optional P3 cross-layer soft-body parts (cheeks, animal ears/ribbons, soft mass) */
  softParts?: SoftPartDef[];
}

export type ExpressionId =
  | 'normal'
  | 'happy'
  | 'tsun'
  | 'blush'
  | 'wink'
  | 'surprised'
  | 'sleepy'
  | 'smug'
  | 'pout'
  | 'starstruck'
  | 'melancholy'
  | 'fierce'
  | 'curious'
  | 'giggle'
  | 'daydream'
  | 'shock';

export type VowelId = 'REST' | 'A' | 'I' | 'U' | 'E' | 'O';
export type MotionId =
  | 'nod'
  | 'tilt'
  | 'talk'
  | 'breeze'
  | 'bounce'
  | 'shake_no'
  | 'gasp'
  | 'laugh'
  | 'shy_fidget'
  | 'sigh'
  | 'greet_bow'
  | 'look_around'
  | 'hip_sway_groove'
  | 'shy_peek'
  | 'runway_turn'
  | 'wind_bloom';
export type StageBackground = 'paper' | 'grid' | 'chroma' | 'ink' | 'scene' | 'room3d' | 'custom';
export type StageLighting = 'atelier' | 'prism' | 'sunset' | 'moonlight' | 'flat';
export type VirtualRoomId =
  | 'cyber_desk'
  | 'sunset_lofi'
  | 'sakura_shrine'
  | 'starry_loft'
  | 'rainy_cafe'
  | 'pastel_atelier';

export interface RoomEnvironmentLight {
  ambientRgb: [number, number, number];
  ambientStrength: number;
  rimRgb: [number, number, number];
  rimStrength: number;
  rimDir: [number, number];
}

export type CameraPresetId = 'full' | 'bust' | 'closeup';
export type TrackingMode = 'auto' | 'cursor' | 'webcam' | 'manual';

export type StageAspectGuide = 'free' | '16:9' | '9:16';

export interface ViewerSettings {
  trackingMode: TrackingMode;
  autoIdle: boolean;
  dragFollow: boolean;
  autoBlink: boolean;
  autoBreath: boolean;
  physicsEnabled: boolean;
  showMesh: boolean;
  editLandmarks: boolean;
  background: StageBackground;
  lighting?: StageLighting;
  virtualRoom?: VirtualRoomId;
  roomLightBlend?: number;
  showForegroundDesk?: boolean;
  bgBlur?: number;
  showDirectorFrame?: boolean;
  aspectGuide?: StageAspectGuide;
  animePassesEnabled: boolean;
  /** Continuous Japanese S-curve contrapposto hip sway wave (腰身律动) */
  hipWaveEnabled?: boolean;
  /** Hip sway wave amplitude multiplier (0 .. 1.8, default 0.85) */
  hipWaveAmp?: number;
  /** Hip sway wave speed multiplier (0.4 .. 2.2, default 1.15) */
  hipWaveSpeed?: number;
}

export interface PhysicsState {
  hairL: { angle: number; vel: number };
  hairR: { angle: number; vel: number };
  bangs: { angle: number; vel: number };
  backHair: { angle: number; vel: number };
  skirtFront: { angle: number; vel: number };
  skirtBack: { angle: number; vel: number };
  accessory: { angle: number; vel: number };
  bust: { offsetY: number; velY: number; offsetX: number; velX: number };
  bounce: { offsetY: number; velY: number };
  // Multi-stage Physics3 outputs (LangCore parity)
  hairSide1: number;
  hairSide2: number;
  hairBack1: number;
  hairBack2: number;
  eyeJellyX: number;
  eyeJellyY: number;
  lashWiggle: number;
  ahoge: number;
  prevAngleX: number;
  prevAngleY: number;
  prevAngleZ: number;
  prevBodyX: number;
  prevHipSway?: number;
  prevEyeBallX: number;
  prevEyeBallY: number;
  prevEyeOpen: number;
  windPhase: number;
}

export interface DecomposeProgressEvent {
  step: number;
  totalSteps: number;
  stage: string;
  message: string;
  part?: RigPart;
  landmarks?: AvatarLandmarks;
  error?: string;
  done?: boolean;
}

export interface MocapFrame {
  timestamp: number;
  source: 'webcam' | 'vmc' | 'custom';
  params: Partial<RigParams>;
}

export interface TrackingTelemetry {
  active: boolean;
  fps: number;
  faceDetected: boolean;
  confidence: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  jawOpen: number;
  eyeBlinkL: number;
  eyeBlinkR: number;
  /** Normalized 6DoF head translation delta from calibrated center (-1..1) */
  posX?: number;
  posY?: number;
  posZ?: number;
  /** True when user stepped away and AFK sleep pose is active */
  isAfk?: boolean;
  afkWeight?: number;
  /** Active vowel detected by 5-vowel hybrid lip-sync */
  activeVowel?: VowelId;
  lipSyncSource?: 'camera' | 'mic' | 'hybrid';
  error?: string;
}

export type TrackingPresetId = 'natural' | 'expressive' | 'steady';

export interface FaceTrackingConfig {
  mirror: boolean;
  privacyMode: boolean;
  smoothing: number;
  headSensitivity: number;
  eyeSensitivity: number;
  mouthSensitivity: number;
  audioLipSync: boolean;
  /** Selected webcam videoinput deviceId (empty = system default) */
  videoDeviceId?: string;
  /** Selected microphone audioinput deviceId (empty = system default) */
  audioDeviceId?: string;
  /** One-click VTuber feel preset */
  preset?: TrackingPresetId;
  /** Fuse webcam smile/pucker with 4 KB FFT mic 5-vowel openness/formants (default true) */
  hybridLipSync?: boolean;
  /** Enable 6DoF head lean-in zoom & lateral sway parallax (default true) */
  positionParallax?: boolean;
  /** Smoothly enter sleeping AFK pose when no face is detected for >2.8s (default true) */
  autoAfkSleep?: boolean;
  /** Boost eye sparkles & cheek blush on big smiles / puff cheeks (default true) */
  autoEmotionBoost?: boolean;
  /** Subtle neutral deadzone 0..0.15 to eliminate micro-jitter */
  deadzone?: number;
  invertYaw?: boolean;
  invertPitch?: boolean;
}

export type HistorySourceType = 'created' | 'imported' | 'preset';

export interface HistoryRecordMeta {
  id: string;
  name: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  partCount: number;
  createdWith: AvatarModel['createdWith'];
  createdAt: number;
  updatedAt: number;
  modelNote?: string;
  sizeBytes: number;
  sourceType: HistorySourceType;
}

export interface UploadDraftRecord {
  id: string;
  name: string;
  imageUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  createdAt: number;
  sizeBytes: number;
}

/** Convert Cubism / ARKit 52 parameter dictionary into unified RigParams partial */
export function mapCubismParamsToRig(input: Partial<Record<CubismParamId, number>>): Partial<RigParams> {
  const out: Partial<RigParams> = {};
  if (input.ParamAngleX !== undefined) out.angleX = input.ParamAngleX;
  if (input.ParamAngleY !== undefined) out.angleY = input.ParamAngleY;
  if (input.ParamAngleZ !== undefined) out.angleZ = input.ParamAngleZ;
  if (input.ParamEyeLOpen !== undefined) out.eyeLOpen = input.ParamEyeLOpen;
  if (input.ParamEyeROpen !== undefined) out.eyeROpen = input.ParamEyeROpen;
  if (input.ParamEyeLSmile !== undefined) out.eyeLSmile = input.ParamEyeLSmile;
  if (input.ParamEyeRSmile !== undefined) out.eyeRSmile = input.ParamEyeRSmile;
  if (input.ParamEyeBallX !== undefined) out.eyeBallX = input.ParamEyeBallX;
  if (input.ParamEyeBallY !== undefined) out.eyeBallY = input.ParamEyeBallY;
  if (input.ParamEyeStarry !== undefined) out.eyeStarry = input.ParamEyeStarry;
  if (input.ParamBrowLY !== undefined) out.browLY = input.ParamBrowLY;
  if (input.ParamBrowRY !== undefined) out.browRY = input.ParamBrowRY;
  if (input.ParamBrowLY !== undefined || input.ParamBrowRY !== undefined) {
    out.browY = ((input.ParamBrowLY ?? 0) + (input.ParamBrowRY ?? 0)) * 0.5;
  }
  if (input.ParamBrowLAngle !== undefined) out.browLAngle = input.ParamBrowLAngle;
  if (input.ParamBrowRAngle !== undefined) out.browRAngle = input.ParamBrowRAngle;
  if (input.ParamMouthOpenY !== undefined) out.mouthOpenY = input.ParamMouthOpenY;
  if (input.ParamMouthForm !== undefined) out.mouthForm = input.ParamMouthForm;
  if (input.ParamMouthFunnel !== undefined) out.mouthFunnel = input.ParamMouthFunnel;
  if (input.ParamMouthPucker !== undefined) out.mouthPucker = input.ParamMouthPucker;
  if (input.ParamMouthX !== undefined) out.mouthX = input.ParamMouthX;
  if (input.ParamCheekPuff !== undefined) out.cheekPuff = input.ParamCheekPuff;
  if (input.ParamCheek !== undefined) out.cheekBlush = input.ParamCheek;
  if (input.ParamBodyAngleX !== undefined) out.bodyAngleX = input.ParamBodyAngleX;
  if (input.ParamBodyAngleY !== undefined) out.bodyAngleY = input.ParamBodyAngleY;
  if (input.ParamBodyAngleZ !== undefined) out.bodyAngleZ = input.ParamBodyAngleZ;
  if (input.ParamArmL !== undefined) out.armL = input.ParamArmL;
  if (input.ParamArmR !== undefined) out.armR = input.ParamArmR;
  if (input.ParamBreath !== undefined) out.breath = input.ParamBreath;
  return out;
}
