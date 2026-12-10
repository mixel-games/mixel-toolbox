/**
 * Pro VTuber Tracking Fusion Engine (Mixel Phase V1)
 *
 * Pure-TypeScript kinematics & stream-ready signal processors:
 * 1. 6DoF Head Matrix Decomposition (Yaw / Pitch / Roll + TX / TY / TZ lean-in depth)
 * 2. Smooth Cubic Deadzone for rock-steady neutral framing
 * 3. Hybrid Webcam + 4 KB FFT 5-Vowel Mic Lip-Sync Fusion (VTube Studio-grade mouth response)
 * 4. Smooth AFK Auto-Sleep state machine (away pose after 2.8s without face, gentle wake-up)
 * 5. Auto Emotion Sparkle boost (big smile -> eye starry glow & blush)
 */

import type { FaceTrackingConfig, RigParams, TrackingPresetId, VowelId } from '@mixel/live2d-engine';
import type { LipSyncVowelFrame } from './vowelFormant';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export const TRACKING_PRESETS: Record<
  TrackingPresetId,
  Pick<FaceTrackingConfig, 'smoothing' | 'headSensitivity' | 'eyeSensitivity' | 'mouthSensitivity' | 'deadzone'>
> = {
  natural: {
    smoothing: 0.66,
    headSensitivity: 1.0,
    eyeSensitivity: 1.0,
    mouthSensitivity: 1.05,
    deadzone: 0.03,
  },
  expressive: {
    smoothing: 0.52,
    headSensitivity: 1.28,
    eyeSensitivity: 1.2,
    mouthSensitivity: 1.32,
    deadzone: 0.01,
  },
  steady: {
    smoothing: 0.82,
    headSensitivity: 0.82,
    eyeSensitivity: 0.9,
    mouthSensitivity: 0.95,
    deadzone: 0.06,
  },
};

export interface Head6DoFPose {
  yaw: number; // degrees
  pitch: number; // degrees
  roll: number; // degrees
  /** Lateral translation in cm (MediaPipe facialTransformationMatrix m[12]) */
  tx: number;
  /** Vertical translation in cm (m[13]) */
  ty: number;
  /** Depth distance from camera in cm (m[14], typically negative e.g. -45..-75 cm) */
  tz: number;
}

/** Extract both 3DoF Euler rotation (deg) and 3DoF translation (cm) from MediaPipe 4x4 matrix. */
export function extractHead6DoF(m: Float32Array | number[]): Head6DoFPose {
  const r00 = m[0] ?? 1;
  const r10 = m[4] ?? 0;
  const r11 = m[5] ?? 1;
  const r12 = m[6] ?? 0;
  const r20 = m[8] ?? 0;
  const r21 = m[9] ?? 0;
  const r22 = m[10] ?? 1;

  const sy = Math.sqrt(r00 * r00 + r10 * r10);
  const singular = sy < 1e-6;
  const pitch = !singular ? Math.atan2(r21, r22) : Math.atan2(-r12, r11);
  const yaw = Math.atan2(-r20, sy);
  const roll = !singular ? Math.atan2(r10, r00) : 0;

  const rad2deg = 180 / Math.PI;
  return {
    yaw: yaw * rad2deg,
    pitch: pitch * rad2deg,
    roll: roll * rad2deg,
    tx: Number.isFinite(m[12]) ? m[12] : 0,
    ty: Number.isFinite(m[13]) ? m[13] : 0,
    tz: Number.isFinite(m[14]) ? m[14] : -55,
  };
}

/**
 * Smooth deadzone over normalized `[-1..1]` or bounded range `[-maxAbs..maxAbs]`.
 * Suppresses micro-jitter near neutral while preserving smooth continuous ramp past threshold.
 */
export function applySmoothDeadzone(value: number, deadzoneNorm: number, maxAbs = 1): number {
  const dz = clamp(deadzoneNorm, 0, 0.25) * maxAbs;
  if (dz <= 1e-5) return value;
  const abs = Math.abs(value);
  if (abs <= dz) return 0;
  const rem = (abs - dz) / Math.max(1e-5, maxAbs - dz);
  return Math.sign(value) * rem * maxAbs;
}

export interface HybridLipSyncResult {
  mouthOpenY: number;
  mouthForm: number;
  mouthFunnel: number;
  mouthPucker: number;
  vowel: VowelId;
  source: 'camera' | 'mic' | 'hybrid';
}

/**
 * Fuse Webcam ARKit mouth blendshapes with 4 KB FFT 5-Vowel Microphone analysis:
 * - While voiced speech is detected on mic (`mic.mouthOpenY > 0.06`), mic leads crisp low-latency
 *   openness & A/I/U/E/O formant shapes while webcam preserves emotional smile/frown bias.
 * - While silent on mic, webcam mouth takes over cleanly for silent smiles, yawns & pouts.
 */
export function fuseHybridLipSync(
  cam: { mouthOpenY: number; mouthForm: number; mouthFunnel: number; mouthPucker: number } | null,
  mic: LipSyncVowelFrame | null,
  hybridEnabled = true
): HybridLipSyncResult {
  if (!mic && !cam) {
    return { mouthOpenY: 0, mouthForm: 0, mouthFunnel: 0, mouthPucker: 0, vowel: 'REST', source: 'camera' };
  }
  if (!mic) {
    const v: VowelId =
      cam!.mouthOpenY < 0.1
        ? 'REST'
        : cam!.mouthFunnel > 0.45
        ? 'O'
        : cam!.mouthForm > 0.42
        ? 'I'
        : cam!.mouthOpenY > 0.55
        ? 'A'
        : 'E';
    return { ...cam!, vowel: v, source: 'camera' };
  }
  if (!cam || !hybridEnabled) {
    return {
      mouthOpenY: mic.mouthOpenY,
      mouthForm: mic.mouthForm,
      mouthFunnel: mic.mouthFunnel,
      mouthPucker: mic.mouthPucker,
      vowel: mic.vowel,
      source: 'mic',
    };
  }

  // Smooth speech gate: 0 at silence (<0.05), 1 during clear speech (>0.16)
  const speechGate = clamp((mic.mouthOpenY - 0.05) / 0.11, 0, 1);
  const openY = clamp(
    Math.max(cam.mouthOpenY * (1 - speechGate * 0.35), mic.mouthOpenY * 0.88 + cam.mouthOpenY * 0.22),
    0,
    1
  );
  // Keep emotional smile baseline from camera while superimposing crisp vowel width/roundness from mic
  const form = clamp(cam.mouthForm * (1 - speechGate * 0.45) + mic.mouthForm * speechGate * 0.85, -1, 1);
  const funnel = clamp(Math.max(cam.mouthFunnel * 0.75, mic.mouthFunnel * speechGate), 0, 1);
  const pucker = clamp(Math.max(cam.mouthPucker * (1 - speechGate * 0.4), mic.mouthPucker * speechGate), 0, 1);

  const vowel: VowelId =
    speechGate > 0.35
      ? mic.vowel
      : openY < 0.1
      ? 'REST'
      : funnel > 0.45
      ? 'O'
      : form > 0.42
      ? 'I'
      : openY > 0.55
      ? 'A'
      : 'E';

  return {
    mouthOpenY: openY,
    mouthForm: form,
    mouthFunnel: funnel,
    mouthPucker: pucker,
    vowel,
    source: speechGate > 0.2 ? 'hybrid' : 'camera',
  };
}

export interface AfkSleepState {
  lastFaceSeenSec: number;
  afkWeight: number; // 0 = awake, 1 = full AFK sleep
  isAfk: boolean;
}

export function createAfkSleepState(nowSec = 0): AfkSleepState {
  return { lastFaceSeenSec: nowSec, afkWeight: 0, isAfk: false };
}

/**
 * Steps the AFK Away / Auto-Sleep state machine and smoothly blends the peaceful sleeping
 * pose onto `target` whenever the streamer steps away from the webcam for > `delaySec`.
 */
export function stepAfkSleepState(
  state: AfkSleepState,
  target: RigParams,
  faceDetected: boolean,
  nowSec: number,
  dtSec: number,
  enabled = true,
  delaySec = 2.8
): { isAfk: boolean; afkWeight: number } {
  const dt = clamp(dtSec, 0.001, 0.05);
  if (!enabled) {
    state.afkWeight += (0 - state.afkWeight) * (1 - Math.exp(-6 * dt));
    state.isAfk = false;
    return { isAfk: false, afkWeight: state.afkWeight };
  }

  if (faceDetected) {
    state.lastFaceSeenSec = nowSec;
    state.isAfk = false;
  } else if (nowSec - state.lastFaceSeenSec >= delaySec) {
    state.isAfk = true;
  }

  const desired = state.isAfk ? 1 : 0;
  const rate = state.isAfk ? 1.85 : 4.8;
  state.afkWeight += (desired - state.afkWeight) * (1 - Math.exp(-rate * dt));
  if (state.afkWeight < 0.002 && !state.isAfk) state.afkWeight = 0;

  const w = state.afkWeight;
  if (w > 0.002) {
    const slowBreath = 0.5 + 0.5 * Math.sin(nowSec * 1.15);
    target.eyeLOpen = target.eyeLOpen * (1 - w);
    target.eyeROpen = target.eyeROpen * (1 - w);
    target.eyeLSmile = target.eyeLSmile * (1 - w);
    target.eyeRSmile = target.eyeRSmile * (1 - w);
    target.angleX = target.angleX * (1 - w);
    target.angleY = target.angleY * (1 - w) + -11.5 * w;
    target.angleZ = target.angleZ * (1 - w) + 5.5 * w;
    target.mouthOpenY = target.mouthOpenY * (1 - w);
    target.eyeBallX = target.eyeBallX * (1 - w);
    target.eyeBallY = target.eyeBallY * (1 - w);
    target.breath = target.breath * (1 - w) + slowBreath * 0.72 * w;
  }

  return { isAfk: state.isAfk, afkWeight: w };
}

/** Boost radiant eye sparkles & rosy blush when the streamer gives a big smile or puffs cheeks. */
export function applyAutoEmotionBoost(
  target: Partial<RigParams>,
  smileScore: number,
  cheekPuffScore: number,
  enabled = true
): void {
  if (!enabled) return;
  if (smileScore > 0.58) {
    const k = clamp((smileScore - 0.58) / 0.32, 0, 1);
    target.eyeStarry = Math.max(target.eyeStarry ?? 0, k * 0.75);
    target.cheekBlush = clamp((target.cheekBlush ?? 0) + k * 0.34, 0, 1);
  }
  if (cheekPuffScore > 0.42) {
    const k = clamp((cheekPuffScore - 0.42) / 0.45, 0, 1);
    target.mouthPucker = Math.max(target.mouthPucker ?? 0, k * 0.65);
    target.cheekBlush = clamp((target.cheekBlush ?? 0) + k * 0.28, 0, 1);
  }
}
