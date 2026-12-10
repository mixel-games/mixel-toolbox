/**
 * Real-Time 3D Virtual Streaming Room Perspective Math & Light Harmonization (Mixel Phase V3)
 *
 * Pure-TypeScript 3D projective geometry, room lighting palettes for 2D x 3D rim-light
 * harmonization, and audio-reactive studio equalizer physics — zero external dependencies.
 */

import type { RoomEnvironmentLight, VirtualRoomId } from './types';

export interface VirtualRoomPreset {
  id: VirtualRoomId;
  nameEn: string;
  nameZh: string;
  nameJa: string;
  nameKo: string;
  swatch: string;
  backdropUrl: string;
  deskAccentHex: string;
  deskGlowRgba: string;
  envLight: RoomEnvironmentLight;
}

export const VIRTUAL_ROOM_PRESETS: VirtualRoomPreset[] = [
  {
    id: 'cyber_desk',
    nameEn: 'Cyber Neon Studio',
    nameZh: '赛博霓虹电竞房',
    nameJa: 'サイバー配信部屋',
    nameKo: '사이버 네온 스튜디오',
    swatch: 'linear-gradient(135deg,#0f172a,#38bdf8,#c026d3)',
    backdropUrl: './rooms/cyber_desk.webp',
    deskAccentHex: '#45e0c8',
    deskGlowRgba: 'rgba(69, 224, 200, 0.45)',
    envLight: {
      ambientRgb: [0.56, 0.72, 1.0],
      ambientStrength: 0.12,
      rimRgb: [0.27, 0.92, 0.88],
      rimStrength: 0.58,
      rimDir: [-0.85, -0.52],
    },
  },
  {
    id: 'sunset_lofi',
    nameEn: 'Golden Lo-fi Study',
    nameZh: '落日窗边书房',
    nameJa: '夕焼け書斎',
    nameKo: '노을 로파이 서재',
    swatch: 'linear-gradient(135deg,#431407,#f97316,#fde047)',
    backdropUrl: './rooms/sunset_lofi.webp',
    deskAccentHex: '#f5b870',
    deskGlowRgba: 'rgba(249, 158, 72, 0.42)',
    envLight: {
      ambientRgb: [1.0, 0.8, 0.62],
      ambientStrength: 0.14,
      rimRgb: [1.0, 0.72, 0.36],
      rimStrength: 0.62,
      rimDir: [0.82, -0.57],
    },
  },
  {
    id: 'sakura_shrine',
    nameEn: 'Sakura Night Shrine',
    nameZh: '樱花夜色神社',
    nameJa: '夜桜の社',
    nameKo: '밤벚꽃 신사',
    swatch: 'linear-gradient(135deg,#1e1b4b,#ec4899,#fbcfe8)',
    backdropUrl: './rooms/sakura_shrine.webp',
    deskAccentHex: '#fda4af',
    deskGlowRgba: 'rgba(244, 114, 182, 0.42)',
    envLight: {
      ambientRgb: [0.96, 0.74, 0.92],
      ambientStrength: 0.13,
      rimRgb: [1.0, 0.66, 0.82],
      rimStrength: 0.56,
      rimDir: [-0.65, -0.76],
    },
  },
  {
    id: 'starry_loft',
    nameEn: 'Starry Cosmic Loft',
    nameZh: '星空极简播音台',
    nameJa: '星空コズミック',
    nameKo: '별빛 코스믹 로프트',
    swatch: 'linear-gradient(135deg,#020617,#312e81,#38bdf8)',
    backdropUrl: './rooms/starry_loft.webp',
    deskAccentHex: '#818cf8',
    deskGlowRgba: 'rgba(129, 140, 248, 0.42)',
    envLight: {
      ambientRgb: [0.68, 0.78, 1.0],
      ambientStrength: 0.12,
      rimRgb: [0.62, 0.82, 1.0],
      rimStrength: 0.54,
      rimDir: [0.0, -1.0],
    },
  },
  {
    id: 'rainy_cafe',
    nameEn: 'Rainy Midnight Café',
    nameZh: '雨夜爵士咖啡厅',
    nameJa: '雨夜のジャズ喫茶',
    nameKo: '비 오는 밤 재즈 카페',
    swatch: 'linear-gradient(135deg,#1c1917,#b45309,#38bdf8)',
    backdropUrl: './rooms/rainy_cafe.webp',
    deskAccentHex: '#f59e0b',
    deskGlowRgba: 'rgba(245, 158, 11, 0.4)',
    envLight: {
      ambientRgb: [0.82, 0.68, 0.58],
      ambientStrength: 0.14,
      rimRgb: [1.0, 0.74, 0.38],
      rimStrength: 0.6,
      rimDir: [0.0, -1.0],
    },
  },
  {
    id: 'pastel_atelier',
    nameEn: 'Dreamy Velvet Atelier',
    nameZh: '梦境丝绒公主房',
    nameJa: '夢色ベルベット部屋',
    nameKo: '드림 벨벳 아틀리에',
    swatch: 'linear-gradient(135deg,#fef3c7,#fbcfe8,#ddd6fe)',
    backdropUrl: './rooms/pastel_atelier.webp',
    deskAccentHex: '#f9a8d4',
    deskGlowRgba: 'rgba(249, 168, 212, 0.42)',
    envLight: {
      ambientRgb: [1.0, 0.92, 0.96],
      ambientStrength: 0.12,
      rimRgb: [1.0, 0.86, 0.74],
      rimStrength: 0.52,
      rimDir: [0.74, -0.67],
    },
  },
];

export function getVirtualRoomPreset(id?: VirtualRoomId): VirtualRoomPreset {
  return VIRTUAL_ROOM_PRESETS.find((r) => r.id === id) ?? VIRTUAL_ROOM_PRESETS[0];
}

export interface Camera3D {
  x: number;
  y: number;
  z: number;
  yawRad: number;
  pitchRad: number;
  fovScale: number;
}

export interface Projected3D {
  x: number;
  y: number;
  depth: number;
  scale: number;
  visible: boolean;
}

/**
 * Project a 3D world-space coordinate `(wx, wy, wz)` (+Z points into the room behind the character,
 * +X right, +Y up) onto screen pixel coordinates `(x, y)` through a perspective camera.
 */
export function project3DPoint(
  wx: number,
  wy: number,
  wz: number,
  cam: Camera3D,
  screenW: number,
  screenH: number
): Projected3D {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const dz = wz - cam.z;

  // Yaw around Y axis
  const cy = Math.cos(cam.yawRad);
  const sy = Math.sin(cam.yawRad);
  const rx = dx * cy - dz * sy;
  const rz1 = dx * sy + dz * cy;

  // Pitch around X axis
  const cp = Math.cos(cam.pitchRad);
  const sp = Math.sin(cam.pitchRad);
  const ry = dy * cp - rz1 * sp;
  const rz = dy * sp + rz1 * cp;

  if (rz <= 0.15) {
    return { x: screenW * 0.5, y: screenH * 0.5, depth: rz, scale: 0, visible: false };
  }

  const focal = Math.min(screenW, screenH) * cam.fovScale;
  const invZ = focal / rz;
  return {
    x: screenW * 0.5 + rx * invZ,
    y: screenH * 0.5 - ry * invZ,
    depth: rz,
    scale: invZ,
    visible: true,
  };
}

/**
 * Step a 16-band audio-reactive LED equalizer smoothly using live voice/mouth amplitude
 * plus gentle idle ambient pulse so the studio wall always feels alive.
 */
export function stepAudioEqBars(
  bars: Float32Array,
  energy: number,
  timeSec: number,
  dtSec: number
): void {
  const clampedEnergy = Math.max(0, Math.min(1, energy));
  const dt = Math.max(0.004, Math.min(0.05, dtSec));
  const n = bars.length;
  for (let i = 0; i < n; i++) {
    const centerBias = 1 - Math.abs((i + 0.5) / n - 0.5) * 1.35;
    const harmonic =
      0.5 +
      0.32 * Math.sin(timeSec * (4.2 + i * 0.45) + i * 0.9) +
      0.18 * Math.cos(timeSec * (8.5 - i * 0.28) + i * 1.7);
    const idleBase = 0.08 + 0.09 * harmonic * Math.max(0.35, centerBias);
    const activeBoost = clampedEnergy * (0.35 + 0.65 * harmonic) * Math.max(0.28, centerBias + 0.2);
    const target = Math.min(1, idleBase + activeBoost);
    const rate = target > bars[i] ? 22 : 7.5;
    bars[i] += (target - bars[i]) * (1 - Math.exp(-rate * dt));
  }
}

/** Scale a RoomEnvironmentLight by the user's harmonization blend factor (0..1). */
export function scaleRoomEnvironmentLight(
  light: RoomEnvironmentLight,
  blend: number
): RoomEnvironmentLight {
  const k = Math.max(0, Math.min(1.5, blend));
  return {
    ambientRgb: light.ambientRgb,
    ambientStrength: light.ambientStrength * k,
    rimRgb: light.rimRgb,
    rimStrength: light.rimStrength * k,
    rimDir: light.rimDir,
  };
}
