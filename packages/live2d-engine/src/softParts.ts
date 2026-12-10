/**
 * Cross-Layer SoftParts & Tactile Reaction Physics Engine (Mixel P3)
 *
 * Moves overlapping layers in unison over smooth weight fields without altering textures:
 * - `cheek`: Press dent + elastic pinch-drag with Jacobian anti-fold clamping + bouncy recoil
 * - `ear`:   Animal ear / hairpin / ribbon spring inertia + periodic staggered organic twitch
 * - `mass`:  Breath/talk/body-coupled soft-body spring
 * - Escalating Touch Reaction state machine:
 *     quick poke -> shy | hold >= 0.65s -> jitome (half-lidded flustered stare) | 5+ pokes -> puffed cheeks
 *     with seamless cross-fading (never flashes back to neutral between reactions).
 */

import type {
  AvatarLandmarks,
  AvatarModel,
  PartRole,
  RigParams,
  SoftCheekPart,
  SoftEarPart,
  SoftMassPart,
  SoftPartDef,
} from './types';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  if (Math.abs(e1 - e0) < 1e-6) return x >= e1 ? 1 : 0;
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic PRNG (Mulberry32) so tests & recordings can replay identical ear twitches. */
function nextRand(state: { seed: number }): number {
  let t = (state.seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Layers that should remain crisp during cheek pinches so eyes/mouth never shear unnaturally. */
const CHEEK_PROTECTED_ROLES = new Set<PartRole>([
  'eye_l',
  'eye_r',
  'eye_l_sclera',
  'eye_r_sclera',
  'eye_l_pupil',
  'eye_r_pupil',
  'eye_l_highlight',
  'eye_r_highlight',
  'eye_l_starry',
  'eye_r_starry',
  'eye_l_lashes_lower',
  'eye_r_lashes_lower',
  'eye_l_lashes_upper',
  'eye_r_lashes_upper',
  'eye_l_crease',
  'eye_r_crease',
  'eye_closed',
  'eye_closed_l',
  'eye_closed_r',
  'eye_smile_l',
  'eye_smile_r',
  'eyebrows',
  'brow_l',
  'brow_r',
]);

/** Roles unaffected by ear/crown accent soft fields. */
const EAR_PROTECTED_ROLES = new Set<PartRole>([
  'body',
  'dress',
  'coat',
  'skirt_front',
  'skirt_back',
  'socks',
  'shoes',
  'arm_l',
  'arm_r',
  'neck',
  'neck_shadow',
  'eye_l',
  'eye_r',
  'eye_l_sclera',
  'eye_r_sclera',
  'eye_l_pupil',
  'eye_r_pupil',
  'mouth',
  'mouth_open',
  'mouth_a',
  'mouth_i',
  'mouth_o',
  'mouth_smile',
]);

/**
 * Automatically synthesizes left & right cheek soft-parts from landmarks whenever a model
 * (user upload, local split, or imported ZIP) does not ship explicit `softParts`.
 */
export function resolveSoftPartsForModel(model: Pick<AvatarModel, 'landmarks' | 'softParts'>): SoftPartDef[] {
  if (model.softParts && model.softParts.length > 0) {
    return model.softParts;
  }
  const lm = model.landmarks;
  const rx = clamp(lm.faceRadius.rx * 0.44, 0.025, 0.085);
  const ry = clamp(lm.faceRadius.ry * 0.48, 0.024, 0.08);
  const eyeBottomY = Math.max(lm.leftEye.y + lm.leftEye.h * 0.55, lm.rightEye.y + lm.rightEye.h * 0.55);
  const midX = lm.headCenter.x;

  return [
    {
      id: 'auto_cheek_l',
      kind: 'cheek',
      center: { x: lm.leftCheek.x, y: lm.leftCheek.y + ry * 0.08 },
      radius: { rx, ry },
      core: 0.38,
      reach: rx * 0.34,
      inward: 0.42,
      press: 0.48,
      squish: 0.46,
      hz: 5.4,
      damp: 0.28,
      cutTopY: eyeBottomY,
      cutInnerX: midX - lm.faceRadius.rx * 0.14,
    },
    {
      id: 'auto_cheek_r',
      kind: 'cheek',
      center: { x: lm.rightCheek.x, y: lm.rightCheek.y + ry * 0.08 },
      radius: { rx, ry },
      core: 0.38,
      reach: rx * 0.34,
      inward: 0.42,
      press: 0.48,
      squish: 0.46,
      hz: 5.4,
      damp: 0.28,
      cutTopY: eyeBottomY,
      cutInnerX: midX + lm.faceRadius.rx * 0.14,
    },
  ];
}

export interface SoftCheekRun {
  def: SoftCheekPart;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  /** Target drag displacement while grabbed */
  targetDx: number;
  targetDy: number;
  /** Press dent intensity 0..1 */
  dent: number;
  dentTarget: number;
  pressX: number;
  pressY: number;
  /** Min hold timer in sec so quick taps visibly squish */
  minPressRemain: number;
  /** Anti-fold Jacobian max safe displacement */
  safeMaxDisp: number;
}

export interface SoftEarRun {
  def: SoftEarPart;
  angleRad: number;
  velRad: number;
  /** Active twitch pulse remaining (sec) */
  twitchRemain: number;
  twitchPeakRad: number;
  /** Delayed secondary-ear twitch trigger */
  twitchDelay: number;
  /** Outward sign (-1 left ear, +1 right ear) */
  outwardSign: number;
}

export interface SoftMassRun {
  def: SoftMassPart;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
}

export type TouchReactionMood = 'none' | 'shy' | 'jito' | 'puffed';

export interface TouchReactionState {
  /** Active reaction mood */
  mood: TouchReactionMood;
  /** Blend weights per mood so switching moods cross-fades cleanly without returning to neutral */
  weights: Record<Exclude<TouchReactionMood, 'none'>, number>;
  /** Number of rapid pokes in current run */
  pokeCount: number;
  /** Timestamp (sec) of last cheek contact */
  lastTouchSec: number;
  /** Timestamp (sec) when current pinch started */
  holdStartSec: number;
  /** Timestamp (sec) until current reaction holds after release */
  holdUntilSec: number;
  /** Gaze target when character looks toward the touching finger */
  lookAt: { x: number; y: number } | null;
}

export interface SoftPartsRigState {
  cheeks: SoftCheekRun[];
  ears: SoftEarRun[];
  masses: SoftMassRun[];
  grabbedCheekId: string | null;
  grabStartX: number;
  grabStartY: number;
  nextTwitchAtSec: number;
  elapsedSec: number;
  prevAngleX: number;
  prevAngleZ: number;
  prevMouthOpen: number;
  rng: { seed: number };
  reaction: TouchReactionState;
  /** Latest primary ear twitch/swing angle in radians (used to drive cat-ear prop!) */
  primaryEarAngleRad: number;
}

/** Compute smooth cheek field weight at normalized canvas coordinate (x, y). */
export function evaluateCheekWeight(def: SoftCheekPart, x: number, y: number, midX: number): number {
  const rx = Math.max(0.01, def.radius.rx);
  const ry = Math.max(0.01, def.radius.ry);
  const core = clamp(def.core ?? 0.38, 0.05, 0.9);
  const nx = (x - def.center.x) / rx;
  const ny = (y - def.center.y) / ry;
  const d = Math.hypot(nx, ny);
  if (d >= 1.0) return 0;

  let w = d <= core ? 1.0 : 1.0 - smoothstep(core, 1.0, d);

  // Upper Y cut (protects lower eyelids from distorting during strong pulls)
  if (def.cutTopY !== undefined) {
    const band = Math.max(0.012, ry * 0.35);
    w *= smoothstep(def.cutTopY - band * 0.25, def.cutTopY + band, y);
  }

  // Inner X cut (protects nose bridge / mouth center)
  if (def.cutInnerX !== undefined) {
    const isLeft = def.center.x < midX;
    const band = Math.max(0.012, rx * 0.32);
    if (isLeft) {
      w *= smoothstep(def.cutInnerX + band * 0.2, def.cutInnerX - band, x);
    } else {
      w *= smoothstep(def.cutInnerX - band * 0.2, def.cutInnerX + band, x);
    }
  }

  return w;
}

/** Compute upright ear / accent spine band weight at normalized canvas coordinate (x, y). */
export function evaluateEarWeight(def: SoftEarPart, x: number, y: number): number {
  const sx = def.tip.x - def.root.x;
  const sy = def.tip.y - def.root.y;
  const len2 = sx * sx + sy * sy;
  if (len2 < 1e-6) return 0;
  const len = Math.sqrt(len2);
  const ux = sx / len;
  const uy = sy / len;

  const px = x - def.root.x;
  const py = y - def.root.y;
  const along = px * ux + py * uy;
  if (along <= 0) return 0;

  const tRaw = along / len;
  if (tRaw > 1.35) return 0;

  const perp = Math.abs(-px * uy + py * ux);
  const tClamped = clamp(tRaw, 0, 1);
  const halfW = def.width[0] + (def.width[1] - def.width[0]) * tClamped;
  const feather = Math.max(0.005, def.width[0] * (def.feather ?? 0.4));

  const acrossW = 1.0 - smoothstep(halfW, halfW + feather, perp);
  if (acrossW <= 0.001) return 0;

  const bend = clamp(def.bend ?? 0.72, 0.08, 1.0);
  const alongW = smoothstep(0, bend, tClamped);
  const tipFade = tRaw > 1.0 ? 1.0 - smoothstep(1.0, 1.35, tRaw) : 1.0;

  return alongW * acrossW * tipFade;
}

/** Compute anti-fold safe maximum displacement for a cheek ellipse so triangles never invert. */
export function computeCheekFoldSafeMax(def: SoftCheekPart): number {
  const minR = Math.min(def.radius.rx, def.radius.ry);
  const core = clamp(def.core ?? 0.38, 0.05, 0.9);
  const falloffBand = Math.max(0.008, minR * (1 - core));
  // Max slope of smoothstep is 1.5 / falloffBand; Jacobian stays positive when disp < 0.62 * falloffBand
  return Math.max(0.006, 0.62 * falloffBand);
}

export function createSoftPartsRig(
  defs: SoftPartDef[],
  landmarks: AvatarLandmarks,
  seed = 1337
): SoftPartsRigState {
  const cheeks: SoftCheekRun[] = [];
  const ears: SoftEarRun[] = [];
  const masses: SoftMassRun[] = [];

  for (const def of defs) {
    if (def.kind === 'cheek') {
      const safeMax = computeCheekFoldSafeMax(def);
      cheeks.push({
        def,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        targetDx: 0,
        targetDy: 0,
        dent: 0,
        dentTarget: 0,
        pressX: def.center.x,
        pressY: def.center.y,
        minPressRemain: 0,
        safeMaxDisp: safeMax,
      });
    } else if (def.kind === 'ear') {
      const outwardSign = def.tip.x >= landmarks.headCenter.x ? 1 : -1;
      ears.push({
        def,
        angleRad: 0,
        velRad: 0,
        twitchRemain: 0,
        twitchPeakRad: 0,
        twitchDelay: -1,
        outwardSign,
      });
    } else if (def.kind === 'mass') {
      masses.push({
        def,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
      });
    }
  }

  const rng = { seed };
  const firstTwitch = 2.4 + nextRand(rng) * 3.0;

  return {
    cheeks,
    ears,
    masses,
    grabbedCheekId: null,
    grabStartX: 0,
    grabStartY: 0,
    nextTwitchAtSec: firstTwitch,
    elapsedSec: 0,
    prevAngleX: 0,
    prevAngleZ: 0,
    prevMouthOpen: 0,
    rng,
    reaction: {
      mood: 'none',
      weights: { shy: 0, jito: 0, puffed: 0 },
      pokeCount: 0,
      lastTouchSec: -100,
      holdStartSec: -100,
      holdUntilSec: -100,
      lookAt: null,
    },
    primaryEarAngleRad: 0,
  };
}

/**
 * Pointer-down check on soft cheeks. Returns whether a cheek captured the pointer.
 * Coordinate `(normX, normY)` is in normalized model canvas space `[0..1]`.
 */
export function touchSoftCheekDown(
  rig: SoftPartsRigState,
  normX: number,
  normY: number,
  landmarks: AvatarLandmarks
): { grabbed: boolean; cheekId: string | null; reactionMood: TouchReactionMood } {
  let best: SoftCheekRun | null = null;
  let bestW = 0.14;

  for (const c of rig.cheeks) {
    const w = evaluateCheekWeight(c.def, normX, normY, landmarks.headCenter.x);
    if (w > bestW) {
      bestW = w;
      best = c;
    }
  }

  if (!best) {
    return { grabbed: false, cheekId: null, reactionMood: rig.reaction.mood };
  }

  rig.grabbedCheekId = best.def.id;
  rig.grabStartX = normX;
  rig.grabStartY = normY;

  const inwardDir = best.def.center.x < landmarks.headCenter.x ? 1 : -1;
  const reach = Math.min(best.def.reach ?? best.def.radius.rx * 0.34, best.safeMaxDisp);
  const squish = best.def.squish ?? 0.46;

  best.pressX = normX;
  best.pressY = normY;
  best.dentTarget = clamp(best.def.press ?? 0.48, 0, 1);
  best.minPressRemain = 0.11; // Hold dent >= 110ms so quick taps feel palpably squishy
  best.targetDx = inwardDir * reach * squish * 0.42;
  best.targetDy = reach * 0.08;

  // Update escalating tactile emotion run
  const r = rig.reaction;
  const now = rig.elapsedSec;
  if (now - r.lastTouchSec > 2.4) {
    r.pokeCount = 1;
  } else {
    r.pokeCount += 1;
  }
  r.lastTouchSec = now;
  r.holdStartSec = now;
  r.holdUntilSec = Math.max(r.holdUntilSec, now + 1.55);
  r.lookAt = { x: normX, y: normY };

  if (r.pokeCount >= 5) {
    r.mood = 'puffed';
    r.holdUntilSec = now + 2.4;
  } else if (r.pokeCount >= 3) {
    r.mood = 'jito';
    r.holdUntilSec = now + 1.9;
  } else {
    r.mood = 'shy';
  }

  return { grabbed: true, cheekId: best.def.id, reactionMood: r.mood };
}

/** Update grabbed cheek stretch target as the user drags. */
export function touchSoftCheekMove(
  rig: SoftPartsRigState,
  normX: number,
  normY: number,
  landmarks: AvatarLandmarks
): void {
  if (!rig.grabbedCheekId) return;
  const cheek = rig.cheeks.find((c) => c.def.id === rig.grabbedCheekId);
  if (!cheek) return;

  const rawDx = normX - rig.grabStartX;
  const rawDy = normY - rig.grabStartY;
  const dist = Math.hypot(rawDx, rawDy);

  const reachBase = Math.min(cheek.def.reach ?? cheek.def.radius.rx * 0.34, cheek.safeMaxDisp);
  const isLeft = cheek.def.center.x < landmarks.headCenter.x;
  const pushingInward = isLeft ? rawDx > 0 : rawDx < 0;
  const inwardMul = cheek.def.inward ?? 0.42;
  const effReachX = pushingInward ? reachBase * inwardMul : reachBase;
  const effReachY = reachBase * 0.88;

  // Soft hyperbolic tangent cap prevents hard stops & triangle folding
  const softX = effReachX * Math.tanh(rawDx / Math.max(0.002, effReachX));
  const softY = effReachY * Math.tanh(rawDy / Math.max(0.002, effReachY));

  cheek.targetDx = clamp(softX, -cheek.safeMaxDisp, cheek.safeMaxDisp);
  cheek.targetDy = clamp(softY, -cheek.safeMaxDisp, cheek.safeMaxDisp);
  cheek.pressX = normX;
  cheek.pressY = normY;

  // Pulling relaxes the center dent into a stretchy pinch!
  const dragRatio = clamp(dist / Math.max(0.01, reachBase * 0.9), 0, 1);
  cheek.dentTarget = clamp((cheek.def.press ?? 0.48) * (1 - dragRatio * 0.72), 0, 1);

  rig.reaction.lastTouchSec = rig.elapsedSec;
  rig.reaction.holdUntilSec = Math.max(rig.reaction.holdUntilSec, rig.elapsedSec + 1.4);
  rig.reaction.lookAt = { x: normX, y: normY };
}

/** Release grabbed cheek so it springs back with playful elasticity. */
export function touchSoftCheekUp(rig: SoftPartsRigState): void {
  if (!rig.grabbedCheekId) return;
  const cheek = rig.cheeks.find((c) => c.def.id === rig.grabbedCheekId);
  if (cheek) {
    cheek.targetDx = 0;
    cheek.targetDy = 0;
    if (cheek.minPressRemain <= 0) {
      cheek.dentTarget = 0;
    }
  }
  rig.grabbedCheekId = null;
  rig.reaction.holdUntilSec = Math.max(rig.reaction.holdUntilSec, rig.elapsedSec + 1.25);
}

/** Step all soft-part springs, organic ear twitches, and cross-fading touch reactions. */
export function stepSoftPartsRig(
  rig: SoftPartsRigState,
  params: RigParams,
  dtSec: number,
  strength = 1.0
): void {
  const dt = clamp(dtSec, 0.001, 0.04);
  rig.elapsedSec += dt;

  const headAccX = (params.angleX - rig.prevAngleX) / dt;
  const headAccZ = (params.angleZ - rig.prevAngleZ) / dt;
  const mouthVel = (params.mouthOpenY - rig.prevMouthOpen) / dt;
  rig.prevAngleX = params.angleX;
  rig.prevAngleZ = params.angleZ;
  rig.prevMouthOpen = params.mouthOpenY;

  const gain = clamp(strength, 0, 2);

  // 1) Cheeks: stiff tracking spring while held, bouncy spring on release
  for (const c of rig.cheeks) {
    const held = rig.grabbedCheekId === c.def.id;
    if (c.minPressRemain > 0) {
      c.minPressRemain = Math.max(0, c.minPressRemain - dt);
      if (c.minPressRemain === 0 && !held) {
        c.dentTarget = 0;
      }
    }

    const hz = held ? 11.0 : c.def.hz ?? 5.4;
    const damp = held ? 0.82 : c.def.damp ?? 0.28;
    const omega = 2 * Math.PI * hz;
    const tx = held ? c.targetDx * gain : 0;
    const ty = held ? c.targetDy * gain : 0;

    // Sub-step twice for unconditional spring stability
    const subDt = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      const ax = omega * omega * (tx - c.dx) - 2 * damp * omega * c.vx;
      const ay = omega * omega * (ty - c.dy) - 2 * damp * omega * c.vy;
      c.vx += ax * subDt;
      c.vy += ay * subDt;
      c.dx = clamp(c.dx + c.vx * subDt, -c.safeMaxDisp, c.safeMaxDisp);
      c.dy = clamp(c.dy + c.vy * subDt, -c.safeMaxDisp, c.safeMaxDisp);
    }

    const dentTarget = c.dentTarget * Math.min(1.4, gain);
    c.dent += (dentTarget - c.dent) * (1 - Math.exp(-18 * dt));
  }

  // 2) Ears / Headwear Accents: head inertia + periodic organic twitch
  if (rig.ears.length > 0 && gain > 0.01) {
    if (rig.elapsedSec >= rig.nextTwitchAtSec) {
      const firstDef = rig.ears[0].def;
      const [tMin, tMax] = firstDef.twitchEverySec ?? [4.5, 9.5];
      rig.nextTwitchAtSec = rig.elapsedSec + tMin + nextRand(rig.rng) * Math.max(0.5, tMax - tMin);

      const both = rig.ears.length > 1 && nextRand(rig.rng) < 0.38;
      const pickIdx = Math.floor(nextRand(rig.rng) * rig.ears.length);
      rig.ears.forEach((ear, idx) => {
        const peakDeg = (ear.def.twitchDeg ?? 6.5) * (0.82 + nextRand(rig.rng) * 0.36);
        const peakRad = ((peakDeg * Math.PI) / 180) * ear.outwardSign * Math.min(1.5, gain);
        if (idx === pickIdx) {
          ear.twitchRemain = 0.095;
          ear.twitchPeakRad = peakRad;
        } else if (both) {
          ear.twitchDelay = 0.065 + nextRand(rig.rng) * 0.03;
          ear.twitchPeakRad = peakRad;
        }
      });
    }

    for (const ear of rig.ears) {
      if (ear.twitchDelay >= 0) {
        ear.twitchDelay -= dt;
        if (ear.twitchDelay <= 0) {
          ear.twitchDelay = -1;
          ear.twitchRemain = 0.095;
        }
      }
      let twitchForce = 0;
      if (ear.twitchRemain > 0) {
        ear.twitchRemain = Math.max(0, ear.twitchRemain - dt);
        twitchForce = ear.twitchPeakRad * 190;
      }

      const hz = ear.def.hz ?? 5.5;
      const damp = ear.def.damp ?? 0.44;
      const omega = 2 * Math.PI * hz;
      const drive = ear.def.drive ?? 3.8;
      const maxRad = ((ear.def.maxAngleDeg ?? 11) * Math.PI) / 180;
      const headThrow = clamp((-headAccX * 0.0022 - headAccZ * 0.0032) * drive * gain, -2.5, 2.5);

      const subDt = dt * 0.5;
      for (let s = 0; s < 2; s++) {
        const acc = -omega * omega * ear.angleRad - 2 * damp * omega * ear.velRad + headThrow * 18 + twitchForce;
        ear.velRad += acc * subDt;
        ear.angleRad = clamp(ear.angleRad + ear.velRad * subDt, -maxRad, maxRad);
      }
    }
    rig.primaryEarAngleRad = rig.ears[0].angleRad;
  } else {
    rig.primaryEarAngleRad *= Math.exp(-8 * dt);
  }

  // 3) Soft masses: weighty, sub-stepped breath + body-sway coupled spring (clamped to prevent over-driving)
  for (const m of rig.masses) {
    const hz = clamp(m.def.hz ?? 1.8, 0.8, 3.2);
    const damp = clamp(m.def.damp ?? 0.56, 0.35, 0.95);
    const omega = 2 * Math.PI * hz;
    const maxD = clamp(m.def.maxDisp ?? 0.009, 0.002, 0.016);
    const safeBreathDrive = clamp(m.def.breathDrive ?? 0.0045, 0, 0.012);
    const safeTalkDrive = clamp(m.def.talkDrive ?? 0.0008, 0, 0.003);
    const targetX = clamp(-headAccX * 0.00004 * gain, -maxD * 0.5, maxD * 0.5);
    const targetY = clamp(
      -(params.breath - 0.5) * safeBreathDrive + mouthVel * safeTalkDrive,
      -maxD,
      maxD
    );
    const subDt = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      const ax = omega * omega * (targetX - m.dx) - 2 * damp * omega * m.vx;
      const ay = omega * omega * (targetY - m.dy) - 2 * damp * omega * m.vy;
      m.vx += ax * subDt;
      m.vy += ay * subDt;
      m.dx = maxD * Math.tanh((m.dx + m.vx * subDt) / Math.max(0.001, maxD));
      m.dy = maxD * Math.tanh((m.dy + m.vy * subDt) / Math.max(0.001, maxD));
    }
  }

  // 4) Escalating Touch Reaction mood envelope (cross-fades without dipping to neutral!)
  const r = rig.reaction;
  if (rig.grabbedCheekId && rig.elapsedSec - r.holdStartSec >= 0.65 && r.mood !== 'puffed') {
    r.mood = 'jito';
  }
  if (!rig.grabbedCheekId && rig.elapsedSec > r.holdUntilSec) {
    r.mood = 'none';
    r.lookAt = null;
  }

  const moods: Array<Exclude<TouchReactionMood, 'none'>> = ['shy', 'jito', 'puffed'];
  const activeMood = r.mood;
  const activeWeight = activeMood === 'none' ? 0 : r.weights[activeMood];

  for (const m of moods) {
    const isTarget = m === activeMood;
    // Incoming mood rises briskly; outgoing mood cross-fades cleanly without dipping to neutral!
    const targetW = isTarget ? 1 : 0;
    const rate = isTarget ? 14.0 : activeMood !== 'none' && activeWeight < 0.42 ? 2.4 : 9.5;
    r.weights[m] += (targetW - r.weights[m]) * (1 - Math.exp(-rate * dt));
    if (r.weights[m] < 0.002) r.weights[m] = 0;
  }
}

/**
 * Apply the tactile reaction overlay (shy / jitome / puffed) cleanly onto `target: RigParams`.
 */
export function applyTouchReactionToParams(
  rig: SoftPartsRigState,
  target: RigParams,
  landmarks: AvatarLandmarks
): { activeMood: TouchReactionMood; strength: number } {
  const { shy, jito, puffed } = rig.reaction.weights;
  const total = Math.max(shy, jito, puffed);
  if (total <= 0.005 && rig.reaction.mood === 'none') {
    return { activeMood: 'none', strength: 0 };
  }

  // Shy reaction: warm blush, cute squint smile, gentle tilt
  if (shy > 0.005) {
    target.cheekBlush = clamp(target.cheekBlush + 0.56 * shy, 0, 1);
    target.eyeLSmile = Math.max(target.eyeLSmile, 0.65 * shy);
    target.eyeRSmile = Math.max(target.eyeRSmile, 0.65 * shy);
    target.eyeLOpen = clamp(target.eyeLOpen * (1 - 0.16 * shy), 0, 1.25);
    target.eyeROpen = clamp(target.eyeROpen * (1 - 0.16 * shy), 0, 1.25);
    target.mouthForm = clamp(target.mouthForm + 0.38 * shy, -1, 1);
    target.browLY = clamp(target.browLY + 0.2 * shy, -1, 1);
    target.browRY = clamp(target.browRY + 0.2 * shy, -1, 1);
    target.angleZ = clamp(target.angleZ + 5.5 * shy, -30, 30);
  }

  // Jitome (ジト目) reaction: iconic anime half-lidded flustered stare!
  if (jito > 0.005) {
    target.cheekBlush = clamp(target.cheekBlush + 0.68 * jito, 0, 1);
    target.eyeLOpen = clamp(target.eyeLOpen * (1 - 0.44 * jito), 0.36, 1.25);
    target.eyeROpen = clamp(target.eyeROpen * (1 - 0.44 * jito), 0.36, 1.25);
    target.browLY = clamp(target.browLY - 0.38 * jito, -1, 1);
    target.browRY = clamp(target.browRY - 0.38 * jito, -1, 1);
    target.browLAngle = clamp(target.browLAngle - 0.28 * jito, -1, 1);
    target.browRAngle = clamp(target.browRAngle - 0.28 * jito, -1, 1);
    target.mouthForm = clamp(target.mouthForm - 0.35 * jito, -1, 1);
    target.mouthPucker = Math.max(target.mouthPucker, 0.42 * jito);
    target.angleY = clamp(target.angleY - 3.5 * jito, -30, 30);
  }

  // Puffed cheeks reaction (after 5+ rapid pokes): full cute pout + cheek puff!
  if (puffed > 0.005) {
    target.cheekBlush = clamp(target.cheekBlush + 0.85 * puffed, 0, 1);
    target.cheekPuff = Math.max(target.cheekPuff, 0.94 * puffed);
    target.mouthPucker = Math.max(target.mouthPucker, 0.78 * puffed);
    target.mouthForm = clamp(target.mouthForm - 0.55 * puffed, -1, 1);
    target.eyeLOpen = clamp(target.eyeLOpen * (1 - 0.24 * puffed), 0.5, 1.25);
    target.eyeROpen = clamp(target.eyeROpen * (1 - 0.24 * puffed), 0.5, 1.25);
    target.browLY = clamp(target.browLY - 0.52 * puffed, -1, 1);
    target.browRY = clamp(target.browRY - 0.52 * puffed, -1, 1);
    target.browLAngle = clamp(target.browLAngle - 0.55 * puffed, -1, 1);
    target.browRAngle = clamp(target.browRAngle - 0.55 * puffed, -1, 1);
  }

  // Glance toward the pinching finger!
  if (rig.reaction.lookAt) {
    const gx = clamp((rig.reaction.lookAt.x - landmarks.headCenter.x) / Math.max(0.05, landmarks.faceRadius.rx * 1.4), -0.85, 0.85);
    const gy = clamp(-(rig.reaction.lookAt.y - landmarks.headCenter.y) / Math.max(0.05, landmarks.faceRadius.ry * 1.5), -0.75, 0.75);
    target.eyeBallX = clamp(target.eyeBallX * (1 - total * 0.7) + gx * total * 0.7, -1, 1);
    target.eyeBallY = clamp(target.eyeBallY * (1 - total * 0.7) + gy * total * 0.7, -1, 1);
  }

  const activeMood: TouchReactionMood =
    rig.reaction.mood !== 'none'
      ? rig.reaction.mood
      : puffed >= jito && puffed >= shy
      ? 'puffed'
      : jito >= shy
      ? 'jito'
      : 'shy';

  return { activeMood, strength: total };
}

/**
 * Evaluate combined cross-layer soft-part displacement `(out[0], out[1])` at rest coordinate `(ux, uy)`
 * for a given part role. Writes directly into `out` to remain zero-allocation inside the per-vertex loop.
 */
export function evaluateSoftPartsDisplacement(
  rig: SoftPartsRigState,
  role: PartRole,
  ux: number,
  uy: number,
  landmarks: AvatarLandmarks,
  aspect: number,
  out: [number, number]
): void {
  let dx = 0;
  let dy = 0;
  const midX = landmarks.headCenter.x;

  // 1) Cheek pinch & press dent (applied identically across head_base, cheek_blush, bangs tips, back_hair behind cheek!)
  if (!CHEEK_PROTECTED_ROLES.has(role)) {
    for (let i = 0; i < rig.cheeks.length; i++) {
      const c = rig.cheeks[i];
      if (Math.abs(c.dx) < 1e-5 && Math.abs(c.dy) < 1e-5 && c.dent < 0.003) continue;
      const w = evaluateCheekWeight(c.def, ux, uy, midX);
      if (w <= 0.001) continue;

      dx += c.dx * w;
      dy += c.dy * w;

      // Localized press dent pulling skin gently inward toward finger contact point
      if (c.dent > 0.003) {
        const dentR = Math.max(0.012, Math.min(c.def.radius.rx, c.def.radius.ry) * 0.52);
        const rx = c.pressX - ux;
        const ry = c.pressY - uy;
        const dist = Math.hypot(rx, ry);
        if (dist > 1e-4 && dist < dentR) {
          const pull = Math.sin((dist / dentR) * Math.PI) * c.dent * 0.24 * w;
          dx += rx * pull;
          dy += ry * pull;
        }
      }
    }
  }

  // 2) Animal ears / ribbons / horns rotational bend about root
  if (!EAR_PROTECTED_ROLES.has(role)) {
    for (let i = 0; i < rig.ears.length; i++) {
      const ear = rig.ears[i];
      if (Math.abs(ear.angleRad) < 1e-4) continue;
      const w = evaluateEarWeight(ear.def, ux, uy);
      if (w <= 0.001) continue;

      const theta = ear.angleRad * w;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const lx = (ux - ear.def.root.x) * aspect;
      const ly = uy - ear.def.root.y;
      const rotX = (lx * c - ly * s) / aspect + ear.def.root.x;
      const rotY = lx * s + ly * c + ear.def.root.y;
      dx += rotX - ux;
      dy += rotY - uy;
    }
  }

  // 3) Soft mass (body/dress/chest/belly)
  if (role === 'body' || role === 'dress' || role === 'coat' || role === 'ribbon') {
    for (let i = 0; i < rig.masses.length; i++) {
      const m = rig.masses[i];
      if (Math.abs(m.dx) < 1e-5 && Math.abs(m.dy) < 1e-5) continue;
      const nx = (ux - m.def.center.x) / Math.max(0.01, m.def.radius.rx * 1.45);
      const ny = (uy - m.def.center.y) / Math.max(0.01, m.def.radius.ry * 1.45);
      const d = Math.hypot(nx, ny);
      if (d < 1.0) {
        const w = 1.0 - smoothstep(0.35, 1.0, d);
        dx += m.dx * w;
        dy += m.dy * w;
      }
    }
  }

  out[0] = dx;
  out[1] = dy;
}
