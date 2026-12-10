/**
 * Unified Live2D Physics3 Solver
 *
 * Combines:
 * - haskaomni/koma-rig (MIT): Bust, Skirt, Click-Bounce ("ぴょん"), Gust Wind pendulums
 * - Misakago/langcore-live2d-studio (MIT): Coupled Multi-Stage Pendulum Chains for HairSide1/2,
 *   HairBack1/2, Eye Jelly highlights, Eyelash outer-wing wiggle, and Ahoge spring.
 */

import { MultiPendulumChain } from './bezierWarp';
import type { MotionId, PhysicsState, RigParams } from './types';

export interface PhysicsSolverContext {
  state: PhysicsState;
  hairSideChain: MultiPendulumChain;
  hairBackChain: MultiPendulumChain;
  eyeJellyXChain: MultiPendulumChain;
  eyeJellyYChain: MultiPendulumChain;
  lashChain: MultiPendulumChain;
  ahogeChain: MultiPendulumChain;
}

export function createInitialPhysicsState(): PhysicsState {
  return {
    hairL: { angle: 0, vel: 0 },
    hairR: { angle: 0, vel: 0 },
    bangs: { angle: 0, vel: 0 },
    backHair: { angle: 0, vel: 0 },
    skirtFront: { angle: 0, vel: 0 },
    skirtBack: { angle: 0, vel: 0 },
    accessory: { angle: 0, vel: 0 },
    bust: { offsetY: 0, velY: 0, offsetX: 0, velX: 0 },
    bounce: { offsetY: 0, velY: 0 },
    hairSide1: 0,
    hairSide2: 0,
    hairBack1: 0,
    hairBack2: 0,
    eyeJellyX: 0,
    eyeJellyY: 0,
    lashWiggle: 0,
    ahoge: 0,
    prevAngleX: 0,
    prevAngleY: 0,
    prevAngleZ: 0,
    prevBodyX: 0,
    prevEyeBallX: 0,
    prevEyeBallY: 0,
    prevEyeOpen: 1,
    windPhase: 0,
  };
}

export function createPhysicsSolver(): PhysicsSolverContext {
  return {
    state: createInitialPhysicsState(),
    hairSideChain: new MultiPendulumChain([
      { length: 0.95, reaction: 1.0, damping: 5.4, stiffness: 46, scale: 1.0 },
      { length: 1.25, reaction: 1.15, damping: 4.3, stiffness: 36, scale: 1.15 },
    ]),
    hairBackChain: new MultiPendulumChain([
      { length: 1.1, reaction: 0.85, damping: 4.8, stiffness: 34, scale: 0.95 },
      { length: 1.45, reaction: 1.05, damping: 3.9, stiffness: 26, scale: 1.15 },
    ]),
    eyeJellyXChain: new MultiPendulumChain([
      { length: 0.45, reaction: 1.4, damping: 7.5, stiffness: 120, scale: 1.0 },
    ]),
    eyeJellyYChain: new MultiPendulumChain([
      { length: 0.45, reaction: 1.4, damping: 7.2, stiffness: 115, scale: 1.0 },
    ]),
    lashChain: new MultiPendulumChain([
      { length: 0.42, reaction: 1.5, damping: 8.2, stiffness: 145, scale: 1.0 },
    ]),
    ahogeChain: new MultiPendulumChain([
      { length: 0.6, reaction: 1.35, damping: 4.5, stiffness: 68, scale: 1.1 },
    ]),
  };
}

export function triggerBounceImpulse(state: PhysicsState, strength = 1.0): void {
  state.bounce.velY = -1.75 * strength;
  state.bust.velY = 0.85 * strength;
  state.hairL.vel += (Math.random() > 0.5 ? 1 : -1) * 1.1 * strength;
  state.hairR.vel += (Math.random() > 0.5 ? -1 : 1) * 1.1 * strength;
  state.skirtFront.vel += (Math.random() > 0.5 ? 1 : -1) * 0.9 * strength;
  state.skirtBack.vel += (Math.random() > 0.5 ? -1 : 1) * 1.1 * strength;
  state.accessory.vel += 1.25 * strength;
}

/** Gentle downward squash + twin-tail flutter when patting the character's head. */
export function triggerHeadPatImpulse(state: PhysicsState, strength = 0.75): void {
  state.bounce.velY = 0.85 * strength;
  state.hairL.vel += 0.9 * strength;
  state.hairR.vel -= 0.9 * strength;
  state.bangs.vel += (Math.random() > 0.5 ? 0.65 : -0.65) * strength;
  state.accessory.vel += 0.95 * strength;
}

function stepPendulum(
  p: { angle: number; vel: number },
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): void {
  const clampedTarget = Math.max(-1.6, Math.min(1.6, target));
  const acc = stiffness * (clampedTarget - p.angle) - damping * p.vel;
  p.vel += acc * dt;
  p.angle += p.vel * dt;
  p.angle = Math.max(-1.8, Math.min(1.8, p.angle));
}

export function stepPhysicsSolver(
  ctx: PhysicsSolverContext,
  params: RigParams,
  dt: number,
  enabled: boolean
): void {
  const state = ctx.state;
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.04);

  const velX = (params.angleX - state.prevAngleX) / clampedDt;
  const velY = (params.angleY - state.prevAngleY) / clampedDt;
  const velZ = (params.angleZ - state.prevAngleZ) / clampedDt;
  const velBodyX = (params.bodyAngleX - state.prevBodyX) / clampedDt;
  const velGazeX = (params.eyeBallX - state.prevEyeBallX) / clampedDt;
  const velGazeY = (params.eyeBallY - state.prevEyeBallY) / clampedDt;
  const avgEyeOpen = (params.eyeLOpen + params.eyeROpen) * 0.5;
  const velBlink = (avgEyeOpen - state.prevEyeOpen) / clampedDt;

  state.prevAngleX = params.angleX;
  state.prevAngleY = params.angleY;
  state.prevAngleZ = params.angleZ;
  state.prevBodyX = params.bodyAngleX;
  state.prevEyeBallX = params.eyeBallX;
  state.prevEyeBallY = params.eyeBallY;
  state.prevEyeOpen = avgEyeOpen;

  // Vertical click bounce spring
  {
    const k = 170;
    const d = 14.5;
    const acc = -k * state.bounce.offsetY - d * state.bounce.velY;
    state.bounce.velY += acc * clampedDt;
    state.bounce.offsetY += state.bounce.velY * clampedDt;
    if (Math.abs(state.bounce.offsetY) < 0.0005 && Math.abs(state.bounce.velY) < 0.001) {
      state.bounce.offsetY = 0;
      state.bounce.velY = 0;
    }
  }

  if (!enabled || params.physicsStrength <= 0.001) {
    const decay = Math.exp(-8 * clampedDt);
    state.hairL.angle *= decay;
    state.hairL.vel *= decay;
    state.hairR.angle *= decay;
    state.hairR.vel *= decay;
    state.bangs.angle *= decay;
    state.bangs.vel *= decay;
    state.backHair.angle *= decay;
    state.backHair.vel *= decay;
    state.skirtFront.angle *= decay;
    state.skirtFront.vel *= decay;
    state.skirtBack.angle *= decay;
    state.skirtBack.vel *= decay;
    state.accessory.angle *= decay;
    state.accessory.vel *= decay;
    state.bust.offsetY *= decay;
    state.bust.offsetX *= decay;
    state.hairSide1 *= decay;
    state.hairSide2 *= decay;
    state.hairBack1 *= decay;
    state.hairBack2 *= decay;
    state.eyeJellyX *= decay;
    state.eyeJellyY *= decay;
    state.lashWiggle *= decay;
    state.ahoge *= decay;
    return;
  }

  state.windPhase += clampedDt * (1.8 + params.wind * 1.4);
  const gustL =
    params.wind *
    (0.32 * Math.sin(state.windPhase) + 0.16 * Math.sin(state.windPhase * 2.3 + 0.7));
  const gustR =
    params.wind *
    (0.32 * Math.sin(state.windPhase * 0.94 + 0.45) + 0.16 * Math.sin(state.windPhase * 2.1 + 1.4));

  const physScale = params.physicsStrength;
  const hairScale = params.hairPhysics * physScale;
  const bustScale = params.bustPhysics * physScale;
  const jellyScale = (params.eyeJellyIntensity ?? 1.0) * physScale;

  const gravityTilt = -params.angleZ * 0.032;
  const inertiaX = (-velX * 0.0042 - velZ * 0.0048 - velBodyX * 0.008) * hairScale;
  const bounceRecoil = -state.bounce.velY * 0.18;

  // Standard single-stage pendulums (KomaRig compatible)
  stepPendulum(
    state.hairL,
    gravityTilt + gustL * 0.42 * hairScale + inertiaX + bounceRecoil * 0.35,
    46,
    5.2,
    clampedDt
  );
  stepPendulum(
    state.hairR,
    gravityTilt + gustR * 0.42 * hairScale + inertiaX * 0.95 - bounceRecoil * 0.35,
    42,
    4.9,
    clampedDt
  );
  stepPendulum(
    state.bangs,
    gravityTilt * 0.55 + gustL * 0.24 * hairScale + inertiaX * 0.55,
    78,
    7.8,
    clampedDt
  );
  stepPendulum(
    state.backHair,
    gravityTilt * 0.8 + gustR * 0.32 * hairScale + inertiaX * 0.72,
    30,
    4.4,
    clampedDt
  );

  const skirtBodyInertia = (-velBodyX * 0.016 - params.bodyAngleZ * 0.04) * physScale;
  stepPendulum(
    state.skirtFront,
    skirtBodyInertia + gustL * 0.55 * physScale + bounceRecoil * 0.25,
    36,
    4.6,
    clampedDt
  );
  stepPendulum(
    state.skirtBack,
    skirtBodyInertia * 1.15 + gustR * 0.72 * physScale - bounceRecoil * 0.3,
    24,
    3.8,
    clampedDt
  );
  stepPendulum(
    state.accessory,
    gravityTilt * 0.75 + gustL * 0.48 * hairScale + inertiaX * 0.9 + bounceRecoil * 0.45,
    62,
    6.0,
    clampedDt
  );

  // Coupled N-stage Physics3 chains (LangCore Pro tier parity)
  const [hs1, hs2] = ctx.hairSideChain.step(
    clampedDt,
    gravityTilt + gustL * 0.32 * hairScale,
    inertiaX * 2.1 + bounceRecoil * 0.6
  );
  state.hairSide1 = hs1;
  state.hairSide2 = hs2;

  const [hb1, hb2] = ctx.hairBackChain.step(
    clampedDt,
    gravityTilt * 0.85 + gustR * 0.36 * hairScale,
    inertiaX * 1.7 + bounceRecoil * 0.4
  );
  state.hairBack1 = hb1;
  state.hairBack2 = hb2;

  const [ejx] = ctx.eyeJellyXChain.step(
    clampedDt,
    0,
    (velGazeX * 0.42 - velX * 0.02) * jellyScale
  );
  const [ejy] = ctx.eyeJellyYChain.step(
    clampedDt,
    0,
    (velGazeY * 0.45 + velBlink * 0.35 - velY * 0.02 + bounceRecoil * 0.6) * jellyScale
  );
  state.eyeJellyX = ejx;
  state.eyeJellyY = ejy;

  const [lw] = ctx.lashChain.step(clampedDt, 0, velBlink * 0.55 * jellyScale);
  state.lashWiggle = lw;

  const [ah] = ctx.ahogeChain.step(
    clampedDt,
    gravityTilt * 1.15 + gustL * 0.35 * hairScale,
    inertiaX * 2.8 + bounceRecoil * 1.2
  );
  state.ahoge = ah;

  // Bust secondary spring
  {
    const targetY = (state.bounce.velY * 0.08 + velY * 0.0005 + params.breath * 0.015) * bustScale;
    const targetX = (-velBodyX * 0.0018 - velX * 0.0004) * bustScale;
    const k = 125;
    const d = 9.5;
    const accY = k * (targetY - state.bust.offsetY) - d * state.bust.velY;
    const accX = k * (targetX - state.bust.offsetX) - d * state.bust.velX;
    state.bust.velY += accY * clampedDt;
    state.bust.offsetY += state.bust.velY * clampedDt;
    state.bust.velX += accX * clampedDt;
    state.bust.offsetX += state.bust.velX * clampedDt;
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function bellCurve(t: number, inEnd = 0.2, outStart = 0.8): number {
  return smoothstep(0, inEnd, t) * (1 - smoothstep(outStart, 1, t));
}

export function evaluateMotion(motionId: MotionId, t: number): Partial<RigParams> {
  const ct = clamp01(t);
  const env = Math.sin(ct * Math.PI);
  const bell = bellCurve(ct, 0.18, 0.82);

  switch (motionId) {
    case 'nod': {
      // Natural double-nod with subtle happy squint and VOR gaze stabilization
      const wave = Math.sin(ct * Math.PI * 4);
      const down = Math.max(0, wave) * env;
      return {
        angleY: -15 * down + 3.5 * bell,
        angleZ: 4.5 * Math.sin(ct * Math.PI) * env,
        bodyAngleY: -2.6 * down,
        bodyAngleZ: 1.8 * wave * env,
        eyeLOpen: 1 - 0.22 * down,
        eyeROpen: 1 - 0.22 * down,
        eyeLSmile: 0.42 * bell,
        eyeRSmile: 0.42 * bell,
        eyeBallY: 0.22 * down,
        browY: 0.26 * bell,
        mouthForm: 0.35 * bell,
        cheekBlush: 0.16 * bell,
      };
    }
    case 'shake_no': {
      // Crisp horizontal head shake with vestibular-ocular eye lock on viewer
      const damp = Math.pow(1 - ct, 0.45);
      const sway = Math.sin(ct * Math.PI * 5.2) * env * damp;
      return {
        angleX: 19 * sway,
        angleZ: -5.5 * sway,
        angleY: -3.2 * bell,
        bodyAngleX: 3.2 * sway,
        bodyAngleZ: -1.6 * sway,
        eyeBallX: -0.58 * sway,
        browY: -0.32 * bell,
        browLAngle: -0.36 * bell,
        browRAngle: -0.36 * bell,
        mouthForm: -0.32 * bell,
      };
    }
    case 'greet_bow': {
      // Graceful stage bow: slight anticipate rise -> deep smooth dip -> warm smiling lift & eye twinkle
      const anticipate = smoothstep(0.0, 0.14, ct) * (1 - smoothstep(0.14, 0.28, ct));
      const bow = smoothstep(0.16, 0.46, ct) * (1 - smoothstep(0.56, 0.84, ct));
      const liftSmile = smoothstep(0.64, 0.82, ct) * (1 - smoothstep(0.92, 1.0, ct));
      return {
        angleY: 5 * anticipate - 22 * bow + 4.5 * liftSmile,
        angleZ: 3.5 * liftSmile,
        bodyAngleY: 1.5 * anticipate - 8.2 * bow + 1.2 * liftSmile,
        bodyAngleZ: 1.6 * liftSmile,
        eyeLOpen: 1 - 0.72 * bow,
        eyeROpen: 1 - 0.72 * bow,
        eyeLSmile: 0.72 * bow + 0.55 * liftSmile,
        eyeRSmile: 0.72 * bow + 0.55 * liftSmile,
        eyeStarry: 0.48 * liftSmile,
        browY: 0.38 * liftSmile,
        mouthOpenY: 0.36 * liftSmile,
        mouthForm: 0.55 * (bow + liftSmile),
        cheekBlush: 0.28 * (bow + liftSmile),
        armL: -0.38 * bow,
        armR: 0.38 * bow,
      };
    }
    case 'tilt': {
      // Expressive inquisitive tilt with slight side-eye & eyebrow lift
      const wave = Math.sin(ct * Math.PI * 1.15);
      return {
        angleZ: 20 * wave * bell,
        angleX: 8.5 * wave * bell,
        angleY: 3.5 * bell,
        bodyAngleZ: 4.2 * wave * bell,
        bodyAngleX: 2.2 * wave * bell,
        browLY: 0.52 * bell,
        browRY: -0.1 * bell,
        browY: 0.22 * bell,
        eyeBallX: -0.32 * wave * bell,
        eyeBallY: 0.14 * bell,
        mouthOpenY: 0.22 * bell,
        mouthFunnel: 0.28 * bell,
      };
    }
    case 'talk': {
      // Multi-syllable AIUEO lip articulation with animated head cadence & emphasis
      const syll = 0.5 + 0.5 * Math.sin(ct * Math.PI * 15) * Math.cos(ct * Math.PI * 5.2);
      const vowelCycle = Math.sin(ct * Math.PI * 7.5);
      const emph = Math.sin(ct * Math.PI * 3.5) * bell;
      return {
        mouthOpenY: clamp01((0.12 + syll * 0.78) * bell),
        mouthForm: 0.42 * vowelCycle * bell + 0.22 * bell,
        mouthFunnel: clamp01(Math.max(0, -vowelCycle) * 0.65 * bell),
        mouthPucker: clamp01(Math.max(0, -Math.cos(ct * Math.PI * 6)) * 0.35 * bell),
        angleY: 4.8 * Math.sin(ct * Math.PI * 5.5) * bell + 2.5 * bell,
        angleX: 6.5 * Math.sin(ct * Math.PI * 2.5) * bell,
        angleZ: 5.5 * Math.cos(ct * Math.PI * 3.2) * bell,
        bodyAngleX: 2.2 * emph,
        bodyAngleZ: 2.0 * Math.cos(ct * Math.PI * 2.4) * bell,
        browY: 0.28 * Math.sin(ct * Math.PI * 6.5) * bell + 0.15 * bell,
        eyeLSmile: 0.28 * bell,
        eyeRSmile: 0.28 * bell,
        armL: 0.35 * emph,
        armR: -0.35 * emph,
      };
    }
    case 'gasp': {
      // Snappy double-take startle: sharp recoil up + starry wide eyes + O-mouth -> settle focus
      const hit = smoothstep(0.0, 0.14, ct) * (1 - smoothstep(0.38, 0.72, ct));
      const settle = smoothstep(0.45, 0.68, ct) * (1 - smoothstep(0.84, 1.0, ct));
      return {
        angleY: 11 * hit - 2.5 * settle,
        angleZ: -7.5 * hit + 3 * settle,
        angleX: -5 * hit + 4 * settle,
        bodyAngleY: 5.5 * hit,
        bodyAngleZ: -2.8 * hit,
        eyeLOpen: 1 + 0.24 * hit,
        eyeROpen: 1 + 0.24 * hit,
        eyeStarry: 0.85 * hit,
        browY: 0.92 * hit + 0.25 * settle,
        mouthOpenY: 0.88 * hit + 0.16 * settle,
        mouthFunnel: 0.88 * hit,
        cheekBlush: 0.36 * (hit + settle),
        armL: -0.55 * hit,
        armR: 0.55 * hit,
      };
    }
    case 'laugh': {
      // Rhythmic shoulders-shaking joyful laugh with crescent smile eyes and glowing blush
      const pulse = Math.abs(Math.sin(ct * Math.PI * 5));
      const sway = Math.sin(ct * Math.PI * 2.5);
      return {
        angleY: (6.5 * pulse - 2.5) * bell,
        angleZ: 8.5 * sway * bell,
        bodyAngleY: 3.2 * pulse * bell,
        bodyAngleZ: 3.4 * sway * bell,
        eyeLOpen: 1 - 0.86 * bell,
        eyeROpen: 1 - 0.86 * bell,
        eyeLSmile: 0.98 * bell,
        eyeRSmile: 0.98 * bell,
        browY: 0.5 * bell,
        mouthOpenY: clamp01((0.35 + 0.55 * pulse) * bell),
        mouthForm: 0.95 * bell,
        cheekBlush: 0.55 * bell,
        armL: 0.42 * pulse * bell,
        armR: -0.42 * pulse * bell,
      };
    }
    case 'shy_fidget': {
      // Flustered sway + averted gaze -> brief shy peek back at viewer -> blush surge
      const sway = Math.sin(ct * Math.PI * 2.4);
      const peek = smoothstep(0.45, 0.62, ct) * (1 - smoothstep(0.76, 0.94, ct));
      return {
        angleX: 12 * bell - 6 * peek,
        angleY: -10.5 * bell + 3.5 * peek,
        angleZ: (8.5 * sway - 6) * bell,
        bodyAngleX: -3.5 * sway * bell,
        bodyAngleZ: 4.0 * sway * bell,
        eyeLOpen: 1 - 0.26 * bell,
        eyeROpen: 1 - 0.26 * bell,
        eyeBallX: 0.52 * bell - 0.82 * peek,
        eyeBallY: -0.28 * bell + 0.34 * peek,
        browY: 0.34 * bell,
        browLAngle: 0.52 * bell,
        browRAngle: 0.52 * bell,
        mouthPucker: 0.62 * bell,
        cheekPuff: 0.32 * bell,
        cheekBlush: 0.78 * bell,
      };
    }
    case 'breeze': {
      // Sweeping cinema gust: eyes gently close to savor the wind while hair whips dynamically
      const closeEnv = bellCurve(ct, 0.24, 0.72);
      return {
        wind: 1.9 * env + 0.35,
        angleZ: -8.5 * Math.sin(ct * Math.PI * 1.4) * env,
        angleX: 10 * Math.sin(ct * Math.PI) * env,
        angleY: 6.5 * bell,
        bodyAngleZ: -2.4 * Math.sin(ct * Math.PI * 1.4) * env,
        eyeLOpen: 1 - 0.85 * closeEnv,
        eyeROpen: 1 - 0.85 * closeEnv,
        eyeLSmile: 0.38 * closeEnv,
        eyeRSmile: 0.38 * closeEnv,
        browY: 0.22 * bell,
        cheekBlush: 0.24 * bell,
      };
    }
    case 'sigh': {
      // Deep inhale chest lift -> slow eyes-closed exhale drop
      const inhale = smoothstep(0.0, 0.34, ct) * (1 - smoothstep(0.36, 0.56, ct));
      const exhale = smoothstep(0.36, 0.62, ct) * (1 - smoothstep(0.78, 1.0, ct));
      return {
        breath: clamp01(0.95 * inhale),
        angleY: 7.5 * inhale - 12 * exhale,
        angleZ: -5.5 * exhale,
        bodyAngleY: 3.5 * inhale - 4.2 * exhale,
        bodyAngleZ: -2.0 * exhale,
        eyeLOpen: 1 - 0.92 * exhale - 0.2 * inhale,
        eyeROpen: 1 - 0.92 * exhale - 0.2 * inhale,
        browY: 0.3 * inhale - 0.28 * exhale,
        browLAngle: 0.45 * exhale,
        browRAngle: 0.45 * exhale,
        mouthOpenY: 0.32 * exhale,
        mouthFunnel: 0.72 * exhale,
        mouthPucker: 0.4 * exhale,
      };
    }
    case 'look_around': {
      // Authentic eye-lead animation: eyes dart ahead of head turn left -> upper-right -> lock back on viewer
      const eyeSweep = Math.sin((ct + 0.06) * Math.PI * 2.1);
      const headSweep = Math.sin(ct * Math.PI * 2.0);
      const glanceUp = smoothstep(0.38, 0.58, ct) * (1 - smoothstep(0.72, 0.88, ct));
      const finishSmile = smoothstep(0.75, 0.88, ct) * (1 - smoothstep(0.94, 1.0, ct));
      return {
        eyeBallX: 0.82 * eyeSweep * bell,
        eyeBallY: 0.54 * glanceUp - 0.14 * (1 - glanceUp) * bell,
        angleX: 16.5 * headSweep * bell,
        angleY: 8.5 * glanceUp - 2 * bell,
        angleZ: 7 * headSweep * bell,
        bodyAngleX: 3.4 * headSweep * bell,
        bodyAngleZ: 2.2 * headSweep * bell,
        browY: 0.42 * glanceUp + 0.25 * finishSmile,
        eyeStarry: 0.38 * finishSmile,
        eyeLSmile: 0.42 * finishSmile,
        eyeRSmile: 0.42 * finishSmile,
        mouthOpenY: 0.24 * glanceUp + 0.18 * finishSmile,
      };
    }
    case 'bounce': {
      // Joyful spring hop with energetic arms, starry eyes, and happy smile
      const hop = Math.sin(ct * Math.PI * 3) * (1 - ct);
      return {
        angleY: hop * 12 + 4 * bell,
        angleZ: Math.sin(ct * Math.PI * 2) * 9.5 * env,
        bodyAngleY: hop * 4.5,
        bodyAngleZ: Math.sin(ct * Math.PI * 2) * 3.2 * env,
        eyeLSmile: 0.65 * bell,
        eyeRSmile: 0.65 * bell,
        eyeStarry: 0.55 * bell,
        mouthOpenY: 0.52 * env,
        mouthForm: 0.78 * bell,
        browY: 0.48 * env,
        cheekBlush: 0.34 * bell,
        armL: -0.55 * bell,
        armR: 0.55 * bell,
      };
    }
  }
}
