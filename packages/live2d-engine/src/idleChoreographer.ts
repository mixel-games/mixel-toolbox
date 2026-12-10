/**
 * Organic Multi-Act Autonomous Idle Director
 * Adapted directly from haskaomni/koma-rig (MIT).
 */

import type { RigParams } from './types';

export interface IdleActDelta {
  angleX?: number;
  angleY?: number;
  angleZ?: number;
  bodyAngleX?: number;
  bodyAngleY?: number;
  bodyAngleZ?: number;
  eyeBallX?: number;
  eyeBallY?: number;
  eyeLScale?: number;
  eyeRScale?: number;
  eyeSmileAdd?: number;
  eyeStarryAdd?: number;
  browY?: number;
  mouthOpenY?: number;
  mouthFormAdd?: number;
  cheekBlushAdd?: number;
  windAdd?: number;
}

export interface IdleActSpec {
  id: string;
  label: string;
  labelEn: string;
  durationMs: number;
  bounceAt?: number;
  bounceStrength?: number;
  evaluate: (t: number, dir: 1 | -1) => IdleActDelta;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function bell(t: number, inEnd = 0.22, outStart = 0.78): number {
  return smoothstep(0, inEnd, t) * (1 - smoothstep(outStart, 1, t));
}

export const IDLE_ACTS: IdleActSpec[] = [
  {
    id: 'greet_talk',
    label: '元气打招呼',
    labelEn: 'Warm Greet',
    durationMs: 2800,
    evaluate(t, dir) {
      const env = bell(t, 0.18, 0.82);
      const syllables = 0.5 + 0.5 * Math.sin(t * Math.PI * 12) * Math.cos(t * Math.PI * 4.2);
      const nod = Math.sin(t * Math.PI * 4) * env;
      return {
        angleX: dir * 6 * Math.sin(t * Math.PI) * env,
        angleY: -6 * Math.max(0, nod) + 5 * env,
        angleZ: dir * 7.5 * Math.sin(t * Math.PI * 1.3) * env,
        bodyAngleX: dir * 2.4 * env,
        bodyAngleZ: dir * 2.2 * Math.sin(t * Math.PI) * env,
        browY: 0.34 * env + 0.14 * Math.sin(t * Math.PI * 6) * env,
        mouthOpenY: clamp01(syllables * 0.72 * env),
        cheekBlushAdd: 0.26 * env,
        eyeBallX: -dir * 0.14 * env,
        eyeBallY: 0.08 * env,
      };
    },
  },
  {
    id: 'curious_wink',
    label: '歪头 Wink',
    labelEn: 'Playful Wink',
    durationMs: 2650,
    evaluate(t, dir) {
      const env = bell(t, 0.2, 0.8);
      const winkEnv = bell(t, 0.24, 0.72);
      const tilt = Math.sin(t * Math.PI * 1.05);
      return {
        angleZ: dir * 16 * tilt * env,
        angleX: dir * 8.5 * env,
        angleY: 3.5 * env,
        bodyAngleZ: dir * 3.8 * env,
        bodyAngleX: dir * 2.2 * env,
        eyeLScale: dir > 0 ? 1 - winkEnv : 1,
        eyeRScale: dir < 0 ? 1 - winkEnv : 1,
        browY: 0.35 * env,
        mouthOpenY: 0.44 * winkEnv,
        cheekBlushAdd: 0.34 * env,
        eyeBallX: -dir * 0.22 * env,
      };
    },
  },
  {
    id: 'shy_glance',
    label: '害羞偷看',
    labelEn: 'Shy Peek',
    durationMs: 3100,
    evaluate(t, dir) {
      const env = bell(t, 0.22, 0.82);
      const peek = smoothstep(0.42, 0.62, t) * (1 - smoothstep(0.8, 0.96, t));
      const gazeX = dir * (0.55 * env - 0.85 * peek);
      return {
        angleX: dir * 11 * env,
        angleY: -9.5 * env,
        angleZ: -dir * 9.5 * env,
        bodyAngleX: -dir * 2.0 * env,
        bodyAngleZ: -dir * 2.4 * env,
        eyeLScale: 1 - 0.24 * env,
        eyeRScale: 1 - 0.24 * env,
        eyeBallX: gazeX,
        eyeBallY: -0.22 * env + 0.28 * peek,
        browY: 0.38 * env,
        cheekBlushAdd: 0.72 * env,
      };
    },
  },
  {
    id: 'happy_bounce',
    label: '元气小跳',
    labelEn: 'Happy Hop',
    durationMs: 1850,
    bounceAt: 0.14,
    bounceStrength: 1.05,
    evaluate(t, dir) {
      const env = bell(t, 0.14, 0.82);
      const hop = Math.sin(t * Math.PI * 3) * (1 - t);
      return {
        angleY: hop * 11 + 4 * env,
        angleZ: dir * 9 * Math.sin(t * Math.PI * 2) * env,
        angleX: dir * 5 * Math.sin(t * Math.PI * 2) * env,
        bodyAngleZ: dir * 2.8 * Math.sin(t * Math.PI * 2) * env,
        browY: 0.58 * env,
        mouthOpenY: 0.58 * env,
        cheekBlushAdd: 0.32 * env,
        eyeBallY: 0.15 * env,
      };
    },
  },
  {
    id: 'breeze_enjoy',
    label: '微风拂发',
    labelEn: 'Soft Breeze',
    durationMs: 3200,
    evaluate(t, dir) {
      const env = bell(t, 0.22, 0.78);
      const closeEnv = bell(t, 0.28, 0.68);
      return {
        windAdd: 1.45 * env,
        angleX: dir * 11 * Math.sin(t * Math.PI) * env,
        angleY: 6.5 * env,
        angleZ: -dir * 8 * Math.sin(t * Math.PI * 1.4) * env,
        bodyAngleX: dir * 2.5 * env,
        bodyAngleZ: -dir * 2.2 * env,
        eyeLScale: 1 - 0.88 * closeEnv,
        eyeRScale: 1 - 0.88 * closeEnv,
        browY: 0.22 * env,
        cheekBlushAdd: 0.22 * env,
      };
    },
  },
  {
    id: 'tsun_hmph',
    label: '傲娇撇头',
    labelEn: 'Tsundere Turn',
    durationMs: 2950,
    evaluate(t, dir) {
      const env = bell(t, 0.18, 0.82);
      return {
        angleX: -dir * 15 * env,
        angleY: -3.5 * env,
        angleZ: -dir * 8.5 * env,
        bodyAngleX: -dir * 2.8 * env,
        bodyAngleZ: -dir * 2.2 * env,
        eyeLScale: 1 - 0.16 * env,
        eyeRScale: 1 - 0.16 * env,
        eyeBallX: dir * 0.62 * env,
        eyeBallY: 0.12 * env,
        browY: -0.78 * env,
        cheekBlushAdd: 0.48 * env,
      };
    },
  },
  {
    id: 'curious_look',
    label: '好奇张望',
    labelEn: 'Curious Glance',
    durationMs: 3150,
    evaluate(t, dir) {
      const env = bell(t, 0.16, 0.84);
      const sweep = Math.sin(t * Math.PI * 2);
      const lift = Math.cos(t * Math.PI * 2);
      return {
        angleX: dir * 14 * sweep * env,
        angleY: 7.5 * lift * env,
        angleZ: dir * 7 * sweep * env,
        bodyAngleX: dir * 2.6 * sweep * env,
        bodyAngleZ: dir * 1.8 * sweep * env,
        eyeBallX: dir * 0.68 * sweep * env,
        eyeBallY: 0.42 * lift * env,
        browY: 0.36 * Math.max(0, lift) * env,
        mouthOpenY: 0.24 * bell(t, 0.3, 0.7),
      };
    },
  },
  {
    id: 'sweet_nod',
    label: '开心点头',
    labelEn: 'Sweet Nod',
    durationMs: 2350,
    evaluate(t, dir) {
      const env = bell(t, 0.16, 0.82);
      const nod = Math.sin(t * Math.PI * 4);
      return {
        angleY: -12 * Math.abs(nod) * env + 5 * env,
        angleZ: dir * 6.5 * Math.sin(t * Math.PI) * env,
        bodyAngleZ: dir * 2.0 * nod * env,
        eyeLScale: 1 - 0.22 * Math.max(0, -nod) * env,
        eyeRScale: 1 - 0.22 * Math.max(0, -nod) * env,
        eyeSmileAdd: 0.42 * env,
        browY: 0.32 * env,
        mouthOpenY: 0.34 * env,
        cheekBlushAdd: 0.3 * env,
      };
    },
  },
  {
    id: 'starry_wonder',
    label: '星芒憧憬',
    labelEn: 'Starry Wonder',
    durationMs: 2900,
    evaluate(t, dir) {
      const env = bell(t, 0.2, 0.8);
      return {
        angleX: dir * 8 * Math.sin(t * Math.PI) * env,
        angleY: 7.5 * env,
        angleZ: dir * 6 * env,
        bodyAngleY: 2.2 * env,
        eyeBallX: dir * 0.26 * env,
        eyeBallY: 0.36 * env,
        eyeStarryAdd: 0.85 * env,
        eyeSmileAdd: 0.35 * env,
        browY: 0.52 * env,
        mouthOpenY: 0.38 * bell(t, 0.28, 0.72),
        mouthFormAdd: 0.4 * env,
        cheekBlushAdd: 0.36 * env,
      };
    },
  },
  {
    id: 'soft_giggle',
    label: '眯眼轻笑',
    labelEn: 'Soft Giggle',
    durationMs: 2400,
    evaluate(t, dir) {
      const env = bell(t, 0.18, 0.82);
      const pulse = Math.abs(Math.sin(t * Math.PI * 4));
      return {
        angleY: 4.5 * pulse * env,
        angleZ: dir * 7.5 * Math.sin(t * Math.PI * 1.5) * env,
        bodyAngleZ: dir * 2.4 * Math.sin(t * Math.PI * 1.5) * env,
        eyeLScale: 1 - 0.82 * env,
        eyeRScale: 1 - 0.82 * env,
        eyeSmileAdd: 0.92 * env,
        browY: 0.36 * env,
        mouthOpenY: (0.22 + 0.36 * pulse) * env,
        mouthFormAdd: 0.6 * env,
        cheekBlushAdd: 0.44 * env,
      };
    },
  },
];

/** Smooth seeded 1D cubic value noise in [-1, 1] so idle motion never visibly loops. */
function hash1D(n: number, seed: number): number {
  let x = (Math.imul(n, 374761393) + Math.imul(seed, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (((x ^ (x >>> 16)) >>> 0) / 2147483648) - 1.0;
}

export function valueNoise1D(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  const a = hash1D(i, seed);
  const b = hash1D(i + 1, seed);
  return a + (b - a) * u;
}

/** Soft knee clamp: linear up to `knee`, smoothly saturating toward `cap` via tanh. */
export function softKnee(v: number, knee: number, cap: number): number {
  const a = Math.abs(v);
  if (a <= knee) return v;
  return Math.sign(v) * (knee + (cap - knee) * Math.tanh((a - knee) / Math.max(0.001, cap - knee)));
}

/**
 * Asymmetric physiological breathing wave in [0..1]:
 * 40% smooth inhale -> 48% relaxed exhale -> 12% resting pause, with gently drifting cycle length (3.3..4.3s).
 */
export function evaluateOrganicBreath(nowSec: number): number {
  const drift = valueNoise1D(nowSec * 0.11, 91) * 0.12;
  const phase = ((nowSec / 3.85 + drift) % 1 + 1) % 1;
  if (phase < 0.4) {
    const u = phase / 0.4;
    return 0.5 - 0.5 * Math.cos(u * Math.PI);
  }
  if (phase < 0.88) {
    const u = (phase - 0.4) / 0.48;
    return 0.5 + 0.5 * Math.cos(u * Math.PI);
  }
  return 0;
}

export interface AttendPointerResult {
  angleX: number;
  angleY: number;
  angleZ: number;
  eyeBallX: number;
  eyeBallY: number;
  bodyAngleX: number;
  bodyAngleZ: number;
  browLift: number;
  warmSquint: number;
}

/**
 * Lifelike `Attend` cursor-following model:
 * Soft-caps head yaw around ~13.8 deg so 2.5D volume stays rock-solid while eyes lead briskly,
 * brows lift on quick/near movement, and lingering near the face elicits a gentle warm squint.
 */
export function evaluateAttendPointer(
  nx: number,
  ny: number,
  pointerSpeed = 0,
  faceLingerSec = 0
): AttendPointerResult {
  const r = Math.hypot(nx, ny);
  const softScale = r > 1e-4 ? Math.tanh(r * 1.02) / r : 0;
  const mx = nx * softScale;
  const my = ny * softScale;

  // Head turns gracefully inside the sweet spot (soft knee 9 deg -> cap 14.5 deg)
  const angleX = softKnee(mx * 16.5, 9.0, 14.5);
  const angleY = softKnee(-my * 12.5, 7.0, 11.5);
  const angleZ = softKnee(mx * 5.2, 3.2, 5.8);

  // Eyes lead decisively and carry attention
  const eyeBallX = Math.max(-0.88, Math.min(0.88, mx * 0.92));
  const eyeBallY = Math.max(-0.78, Math.min(0.78, -my * 0.82));

  // Shoulders counter-follow lightly so the head moves *against* the torso instead of tilting rigidly
  const bodyAngleX = softKnee(mx * 2.6, 1.8, 3.2);
  const bodyAngleZ = softKnee(-mx * 1.1, 0.8, 1.6);

  const nearFace = Math.max(0, 1 - Math.hypot(nx, ny + 0.15) / 0.75);
  const browLift = Math.min(0.28, pointerSpeed * 0.09 + nearFace * 0.11);
  const warmSquint = nearFace * smoothstep(0.65, 2.2, faceLingerSec) * 0.36;

  return {
    angleX,
    angleY,
    angleZ,
    eyeBallX,
    eyeBallY,
    bodyAngleX,
    bodyAngleZ,
    browLift,
    warmSquint,
  };
}

export function evaluateOrganicIdle(nowSec: number): IdleActDelta {
  // Multi-octave cubic value noise: never repeats like fixed sine ratios
  const nX = valueNoise1D(nowSec * 0.24, 11) * 4.8 + valueNoise1D(nowSec * 0.58, 12) * 2.1;
  const nY = valueNoise1D(nowSec * 0.29, 21) * 2.6 + valueNoise1D(nowSec * 0.67, 22) * 1.1;
  const nZ = valueNoise1D(nowSec * 0.21, 31) * 3.8 + valueNoise1D(nowSec * 0.49, 32) * 1.4;
  const bX = valueNoise1D(nowSec * 0.19 - 0.18, 11) * 2.1;
  const bZ = valueNoise1D(nowSec * 0.17 - 0.22, 31) * 1.4;
  const eX = valueNoise1D(nowSec * 0.46, 41) * 0.28 + valueNoise1D(nowSec * 1.05, 42) * 0.11;
  const eY = valueNoise1D(nowSec * 0.38, 51) * 0.15;
  return {
    angleX: softKnee(nX, 5.5, 9.5),
    angleY: softKnee(nY, 3.2, 5.5),
    angleZ: softKnee(nZ, 4.2, 7.2),
    bodyAngleX: bX,
    bodyAngleZ: bZ,
    eyeBallX: eX,
    eyeBallY: eY,
  };
}

export interface IdleDirectorState {
  currentAct: IdleActSpec | null;
  actStartedAt: number;
  actDir: 1 | -1;
  bounceFired: boolean;
  nextActAt: number;
  queue: IdleActSpec[];
  lastActId: string | null;
  blendWeight: number;
  exprWeight: number;
}

function createShuffledQueue(excludeFirstId: string | null): IdleActSpec[] {
  const pool = [...IDLE_ACTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (excludeFirstId && pool.length > 1 && pool[0].id === excludeFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
    [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
  }
  return pool;
}

export function createIdleDirector(now: number): IdleDirectorState {
  const openers = IDLE_ACTS.filter((a) => a.id === 'greet_talk' || a.id === 'curious_wink');
  const first = openers[Math.floor(Math.random() * openers.length)] || IDLE_ACTS[0];
  const rest = createShuffledQueue(first.id).filter((a) => a.id !== first.id);
  return {
    currentAct: null,
    actStartedAt: 0,
    actDir: Math.random() > 0.5 ? 1 : -1,
    bounceFired: false,
    nextActAt: now + 900,
    queue: [first, ...rest],
    lastActId: null,
    blendWeight: 1,
    exprWeight: 1,
  };
}

export interface IdleStepResult {
  activeActId: string | null;
  activeLabel: string | null;
  triggerBounceStrength: number | null;
}

export function stepIdleDirector(
  director: IdleDirectorState,
  target: RigParams,
  now: number,
  dt: number,
  opts: {
    enabled: boolean;
    pointerActive: boolean;
    manualMotionActive: boolean;
    manualExpressionActive: boolean;
    manualSliderCooldownUntil: number;
  }
): IdleStepResult {
  const nowSec = now * 0.001;
  const userTakingOver =
    !opts.enabled ||
    opts.pointerActive ||
    opts.manualMotionActive ||
    now < opts.manualSliderCooldownUntil;

  const desiredBlend = userTakingOver ? 0 : 1;
  const desiredExpr = userTakingOver || opts.manualExpressionActive ? 0 : 1;

  const blendRate = desiredBlend < director.blendWeight ? 11 : 4.2;
  const exprRate = desiredExpr < director.exprWeight ? 11 : 4.2;
  director.blendWeight += (desiredBlend - director.blendWeight) * (1 - Math.exp(-blendRate * dt));
  director.exprWeight += (desiredExpr - director.exprWeight) * (1 - Math.exp(-exprRate * dt));

  let triggerBounceStrength: number | null = null;

  if (userTakingOver) {
    if (director.currentAct) {
      director.currentAct = null;
      director.bounceFired = false;
    }
    director.nextActAt = Math.max(director.nextActAt, now + 1700);
  } else {
    if (!director.currentAct && now >= director.nextActAt) {
      if (director.queue.length === 0) {
        director.queue = createShuffledQueue(director.lastActId);
      }
      const next = director.queue.shift()!;
      director.currentAct = next;
      director.actStartedAt = now;
      director.actDir = Math.random() > 0.5 ? 1 : -1;
      director.bounceFired = false;
      director.lastActId = next.id;
    }
  }

  if (director.blendWeight <= 0.004) {
    return { activeActId: null, activeLabel: null, triggerBounceStrength: null };
  }

  const w = director.blendWeight;
  const ew = director.exprWeight;

  const micro = evaluateOrganicIdle(nowSec);
  const microScale = director.currentAct ? 0.42 : 1.0;
  applyDelta(target, micro, w * microScale, ew * microScale);

  let activeActId: string | null = null;
  let activeLabel: string | null = null;
  const act = director.currentAct;
  if (act) {
    const t = (now - director.actStartedAt) / act.durationMs;
    if (t >= 1) {
      director.currentAct = null;
      director.bounceFired = false;
      director.nextActAt = now + 1150 + Math.random() * 1450;
    } else {
      activeActId = act.id;
      activeLabel = act.labelEn;
      if (act.bounceAt !== undefined && !director.bounceFired && t >= act.bounceAt) {
        director.bounceFired = true;
        triggerBounceStrength = act.bounceStrength ?? 1.0;
      }
      const delta = act.evaluate(t, director.actDir);
      applyDelta(target, delta, w, ew);
    }
  }

  return { activeActId, activeLabel, triggerBounceStrength };
}

function applyDelta(
  target: RigParams,
  d: IdleActDelta,
  poseWeight: number,
  exprWeight: number
): void {
  if (d.angleX !== undefined) {
    target.angleX = Math.max(-30, Math.min(30, target.angleX + d.angleX * poseWeight));
  }
  if (d.angleY !== undefined) {
    target.angleY = Math.max(-30, Math.min(30, target.angleY + d.angleY * poseWeight));
  }
  if (d.angleZ !== undefined) {
    target.angleZ = Math.max(-30, Math.min(30, target.angleZ + d.angleZ * poseWeight));
  }
  if (d.bodyAngleX !== undefined) {
    target.bodyAngleX = Math.max(-15, Math.min(15, target.bodyAngleX + d.bodyAngleX * poseWeight));
  }
  if (d.bodyAngleY !== undefined) {
    target.bodyAngleY = Math.max(-10, Math.min(10, target.bodyAngleY + d.bodyAngleY * poseWeight));
  }
  if (d.bodyAngleZ !== undefined) {
    target.bodyAngleZ = Math.max(-12, Math.min(12, target.bodyAngleZ + d.bodyAngleZ * poseWeight));
  }
  if (d.windAdd !== undefined) {
    target.wind = Math.max(0, Math.min(2, target.wind + d.windAdd * poseWeight));
  }

  if (exprWeight > 0.004) {
    if (d.eyeBallX !== undefined) {
      target.eyeBallX = Math.max(-1, Math.min(1, target.eyeBallX + d.eyeBallX * exprWeight));
    }
    if (d.eyeBallY !== undefined) {
      target.eyeBallY = Math.max(-1, Math.min(1, target.eyeBallY + d.eyeBallY * exprWeight));
    }
    if (d.eyeLScale !== undefined) {
      const s = 1 - (1 - d.eyeLScale) * exprWeight;
      target.eyeLOpen = Math.max(0, Math.min(1.25, target.eyeLOpen * s));
    }
    if (d.eyeRScale !== undefined) {
      const s = 1 - (1 - d.eyeRScale) * exprWeight;
      target.eyeROpen = Math.max(0, Math.min(1.25, target.eyeROpen * s));
    }
    if (d.eyeSmileAdd !== undefined) {
      target.eyeLSmile = Math.max(0, Math.min(1, target.eyeLSmile + d.eyeSmileAdd * exprWeight));
      target.eyeRSmile = Math.max(0, Math.min(1, target.eyeRSmile + d.eyeSmileAdd * exprWeight));
    }
    if (d.eyeStarryAdd !== undefined) {
      target.eyeStarry = Math.max(0, Math.min(1, target.eyeStarry + d.eyeStarryAdd * exprWeight));
    }
    if (d.browY !== undefined) {
      target.browY = Math.max(-1, Math.min(1, target.browY + d.browY * exprWeight));
      target.browLY = target.browY;
      target.browRY = target.browY;
    }
    if (d.mouthOpenY !== undefined) {
      target.mouthOpenY = Math.max(target.mouthOpenY, d.mouthOpenY * exprWeight);
    }
    if (d.mouthFormAdd !== undefined) {
      target.mouthForm = Math.max(-1, Math.min(1, target.mouthForm + d.mouthFormAdd * exprWeight));
    }
    if (d.cheekBlushAdd !== undefined) {
      target.cheekBlush = Math.max(0, Math.min(1, target.cheekBlush + d.cheekBlushAdd * exprWeight));
    }
  }
}
