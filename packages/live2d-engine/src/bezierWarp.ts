/**
 * Commercial-Grade Live2D Mathematical Deformation Primitives
 *
 * Reused & adapted from:
 * - Misakago/langcore-live2d-studio (MIT): 4x4 Cubic Bezier FFD, 1D Bezier path,
 *   Physics3 MultiPendulumChain, CHI 2012 OneEuroFilter.
 * - haskaomni/koma-rig (MIT): 3x3 Quadratic Bezier Head Warp Cage with Synthesize-Corners
 *   damping and aspect-correct isotropic 2D rotation.
 */

import type { AvatarLandmarks } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

/** Bernstein cubic basis polynomials B_0..B_3(t) */
function bernstein3(t: number): [number, number, number, number] {
  const s = 1 - t;
  const s2 = s * s;
  const t2 = t * t;
  return [s2 * s, 3 * s2 * t, 3 * s * t2, t2 * t];
}

/**
 * Evaluates a 4x4 Cubic Bezier Warp Deformer (16 control-point delta offsets)
 * at normalized local ArtMesh coordinates (u, v) in [0, 1]^2.
 */
export function evalCubicWarpDelta(
  u: number,
  v: number,
  gridDx: Float32Array | number[],
  gridDy: Float32Array | number[]
): [number, number] {
  const bu = bernstein3(u);
  const bv = bernstein3(v);
  let dx = 0;
  let dy = 0;
  for (let j = 0; j < 4; j++) {
    const wj = bv[j];
    const row = j * 4;
    for (let i = 0; i < 4; i++) {
      const w = wj * bu[i];
      dx += w * gridDx[row + i];
      dy += w * gridDy[row + i];
    }
  }
  return [dx, dy];
}

/**
 * Evaluates a 1D Cubic Bezier curve displacement along u in [0, 1].
 * Ideal for upper/lower eyelashes, double-eyelid creases, eyebrows, and AIUEO lips.
 */
export function evalBezierPath1D(
  u: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const [b0, b1, b2, b3] = bernstein3(u);
  return b0 * p0 + b1 * p1 + b2 * p2 + b3 * p3;
}

/**
 * Live2D 3x3 Quadratic Bezier Parent Warp Cage for the Head (from koma-rig, MIT).
 * Keeps head_base, facial features, bangs, and accessories locked in one unified
 * deformation coordinate system with Synthesize-Corners diagonal damping.
 */
export interface HeadWarpCage {
  x0: number;
  y0: number;
  w: number;
  h: number;
  dx: Float32Array;
  dy: Float32Array;
}

export function buildHeadWarpCage(
  lm: AvatarLandmarks,
  ax: number,
  ay: number,
  intensity = 0.65
): HeadWarpCage {
  const Rx = Math.max(0.04, lm.faceRadius.rx);
  const Ry = Math.max(0.045, lm.faceRadius.ry);

  const cageRx = Rx * 1.68;
  const cageRyTop = Ry * 1.55;
  const cageRyBot = Ry * 1.25;

  const x0 = lm.headCenter.x - cageRx;
  const y0 = lm.headCenter.y - cageRyTop;
  const w = cageRx * 2;
  const h = cageRyTop + cageRyBot;

  // Live2D Synthesize-Corners damping: prevent X+Y diagonal extremes from stacking linearly
  const cornerDamp = 1.0 - 0.18 * Math.abs(ax * ay);
  const ex = ax * cornerDamp * intensity;
  const ey = ay * cornerDamp * intensity;

  const dx = new Float32Array(9);
  const dy = new Float32Array(9);

  const rowYawScale = [0.84, 1.0, 0.72];
  const rowPitchShift = [0.135, 0.21, 0.12];
  const rowPitchWidth = [-0.045, 0.0, 0.042];

  for (let row = 0; row < 3; row++) {
    const yawW = rowYawScale[row];
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col;

      let colShiftX = 0;
      if (col === 1) {
        colShiftX = ex * 0.28 * Rx;
      } else {
        const isFar = (ex >= 0 && col === 2) || (ex < 0 && col === 0);
        colShiftX = isFar ? -ex * 0.045 * Rx : ex * 0.095 * Rx;
      }

      const colNorm = col - 1;
      const pitchTaperX = colNorm * ey * rowPitchWidth[row] * Rx;
      let shiftY = -ey * rowPitchShift[row] * Ry;

      if (col !== 1) {
        shiftY += ey * 0.025 * Ry;
      }

      if (row === 2 && col !== 1) {
        const isFar = (ex >= 0 && col === 2) || (ex < 0 && col === 0);
        shiftY += (isFar ? -0.025 : 0.015) * Math.abs(ex) * Ry;
      }

      dx[idx] = colShiftX * yawW + pitchTaperX;
      dy[idx] = shiftY;
    }
  }

  return { x0, y0, w, h, dx, dy };
}

export function evalHeadWarpCage(
  cage: HeadWarpCage,
  x: number,
  y: number,
  outVec: [number, number]
): void {
  const uRaw = (x - cage.x0) / cage.w;
  const vRaw = (y - cage.y0) / cage.h;

  const u = Math.max(0, Math.min(1, uRaw));
  const v = Math.max(0, Math.min(1, vRaw));

  const du = uRaw < 0 ? -uRaw : uRaw > 1 ? uRaw - 1 : 0;
  const dv = vRaw < 0 ? -vRaw : vRaw > 1 ? vRaw - 1 : 0;
  const falloff = du === 0 && dv === 0 ? 1.0 : Math.exp(-(du * du * 0.55 + dv * dv * 0.42));

  const bu0 = (1 - u) * (1 - u);
  const bu1 = 2 * u * (1 - u);
  const bu2 = u * u;

  const bv0 = (1 - v) * (1 - v);
  const bv1 = 2 * v * (1 - v);
  const bv2 = v * v;

  const bu = [bu0, bu1, bu2];
  const bv = [bv0, bv1, bv2];

  let offX = 0;
  let offY = 0;
  for (let row = 0; row < 3; row++) {
    const wv = bv[row];
    const baseIdx = row * 3;
    for (let col = 0; col < 3; col++) {
      const weight = wv * bu[col];
      offX += weight * cage.dx[baseIdx + col];
      offY += weight * cage.dy[baseIdx + col];
    }
  }

  outVec[0] = offX * falloff;
  outVec[1] = offY * falloff;
}

/**
 * Aspect-correct 2D rotation around a pivot so non-square portraits (2:3, 3:4, 9:16) never shear.
 */
export function rotateIsotropic(
  x: number,
  y: number,
  px: number,
  py: number,
  cosA: number,
  sinA: number,
  aspect: number
): [number, number] {
  const rx = (x - px) * aspect;
  const ry = y - py;
  const nx = rx * cosA - ry * sinA;
  const ny = rx * sinA + ry * cosA;
  return [px + nx / aspect, py + ny];
}

export interface PendulumNodeConfig {
  length: number;
  reaction: number;
  damping: number;
  stiffness: number;
  scale: number;
}

interface PendulumNodeState {
  angle: number;
  vel: number;
  prevAngle: number;
}

/**
 * Live2D Cubism Physics3 Coupled Multi-Stage Pendulum Chain (from langcore-live2d-studio, MIT).
 */
export class MultiPendulumChain {
  private nodes: PendulumNodeState[];
  private configs: PendulumNodeConfig[];

  constructor(configs: PendulumNodeConfig[]) {
    this.configs = configs;
    this.nodes = configs.map(() => ({ angle: 0, vel: 0, prevAngle: 0 }));
  }

  public reset(): void {
    for (const n of this.nodes) {
      n.angle = 0;
      n.vel = 0;
      n.prevAngle = 0;
    }
  }

  public step(
    dt: number,
    targetAngle: number,
    rootImpulse: number,
    stiffnessMult = 1,
    dampingMult = 1
  ): number[] {
    const out: number[] = new Array(this.nodes.length);
    let parentAccel = rootImpulse;
    let parentAngle = targetAngle;

    for (let i = 0; i < this.nodes.length; i++) {
      const cfg = this.configs[i];
      const st = this.nodes[i];
      st.prevAngle = st.angle;

      const k = (cfg.stiffness * stiffnessMult) / Math.max(0.35, cfg.length);
      const c = cfg.damping * dampingMult;
      const force = (parentAngle - st.angle) * k + parentAccel * cfg.reaction;

      st.vel += force * dt;
      st.vel *= Math.exp(-c * dt);
      st.angle += st.vel * dt;

      if (st.angle > 1.35) {
        st.angle = 1.35;
        st.vel *= -0.2;
      } else if (st.angle < -1.35) {
        st.angle = -1.35;
        st.vel *= -0.2;
      }

      const segVel = (st.angle - st.prevAngle) / Math.max(0.001, dt);
      parentAccel = parentAccel * 0.45 + segVel * 0.95;
      parentAngle = st.angle * 0.85 + targetAngle * 0.15;

      out[i] = Math.max(-1.25, Math.min(1.25, st.angle * cfg.scale));
    }

    return out;
  }

  public getOutputs(): number[] {
    return this.nodes.map((n, i) => Math.max(-1.25, Math.min(1.25, n.angle * this.configs[i].scale)));
  }
}

/**
 * One-Euro Adaptive Low-Pass Filter (Casiez et al., CHI 2012)
 */
export class OneEuroFilter {
  private xPrev: number | null = null;
  private dxPrev = 0;
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;

  constructor(minCutoff = 1.6, beta = 0.06, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(0.001, dt));
  }

  public setParams(minCutoff: number, beta: number): void {
    this.minCutoff = minCutoff;
    this.beta = beta;
  }

  public reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
  }

  public filter(x: number, dt: number): number {
    if (this.xPrev === null) {
      this.xPrev = x;
      return x;
    }
    const dx = (x - this.xPrev) / Math.max(0.001, dt);
    const ad = this.alpha(this.dCutoff, dt);
    const dxHat = ad * dx + (1 - ad) * this.dxPrev;
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const a = this.alpha(cutoff, dt);
    const xHat = a * x + (1 - a) * this.xPrev;
    this.xPrev = xHat;
    this.dxPrev = dxHat;
    return xHat;
  }
}
