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

export function evaluateMotion(motionId: MotionId, t: number): Partial<RigParams> {
  const env = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
  switch (motionId) {
    case 'nod': {
      const wave = Math.sin(t * Math.PI * 4) * env;
      return {
        angleY: -14 * Math.abs(wave) + 4 * env,
        bodyAngleZ: wave * 1.4,
        eyeLOpen: 1 - 0.15 * Math.max(0, -wave),
        eyeROpen: 1 - 0.15 * Math.max(0, -wave),
      };
    }
    case 'tilt': {
      const wave = Math.sin(t * Math.PI * 1.5);
      return {
        angleZ: 18 * wave * env,
        angleX: 7 * wave * env,
        bodyAngleZ: 3.5 * wave * env,
        browY: 0.25 * env,
        eyeBallX: -0.25 * wave * env,
      };
    }
    case 'talk': {
      const syllables = 0.5 + 0.5 * Math.sin(t * Math.PI * 16) * Math.cos(t * Math.PI * 5.5);
      return {
        mouthOpenY: Math.max(0, Math.min(1, syllables * 0.85 * env)),
        angleY: Math.sin(t * Math.PI * 6) * 4.5 * env,
        angleZ: Math.cos(t * Math.PI * 4) * 4 * env,
        browY: 0.2 * Math.sin(t * Math.PI * 8) * env,
      };
    }
    case 'breeze': {
      return {
        wind: 1.75 * env + 0.35,
        angleZ: -6 * Math.sin(t * Math.PI * 2) * env,
        angleX: 6 * Math.sin(t * Math.PI) * env,
        eyeLOpen: 1 - 0.3 * env,
        eyeROpen: 1 - 0.3 * env,
      };
    }
    case 'bounce': {
      const hop = Math.sin(t * Math.PI * 3) * (1 - t);
      return {
        angleY: hop * 10,
        angleZ: Math.sin(t * Math.PI * 2) * 8 * env,
        mouthOpenY: 0.45 * env,
        browY: 0.4 * env,
      };
    }
  }
}
