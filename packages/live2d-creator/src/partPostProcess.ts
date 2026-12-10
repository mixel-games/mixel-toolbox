/**
 * Client-Side Live2D Layer Post-Processing & Registration QA Engine
 *
 * Brings our battle-tested Mixel-Chan 2.0 assembly pipeline directly to user uploads:
 * 1. Auto-detects native transparent PNG vs #00FF00 chroma-green output
 * 2. Narrow-hue chroma keying with cyan/aqua prism protection + edge green despill + speck removal
 * 3. Back-hair crown inward shrink (prevents double-head silhouette during 30 deg head turns)
 * 4. Twin-tail root/tip seamless split for coupled 2-stage S-wave hair physics
 * 5. Automatic 2%-98% quantile landmark registration QA check
 */

import type { AvatarLandmarks, PartRole, RigPart } from '@mixel/live2d-engine';
import { validatePartRegistration } from './partRegistration';

export interface ChromaKeyOptions {
  /** Narrow green hue band (88..146 deg) so aqua/cyan ribbons, eyes & gems remain 100% solid. */
  protectCyan?: boolean;
  /** Edge despill strength (0..1, default 1.0). */
  spillStrength?: number;
  /** Minimum connected pixels to keep (strips isolated chroma specks). */
  minIslandPixels?: number;
}

const CYAN_SENSITIVE_ROLES = new Set<PartRole>([
  'body',
  'dress',
  'coat',
  'skirt_front',
  'skirt_back',
  'ribbon',
  'necklace',
  'accessory',
  'headwear',
  'front_hair',
  'twin_tail_l',
  'twin_tail_r',
  'eye_l_pupil',
  'eye_r_pupil',
  'eye_l_highlight',
  'eye_r_highlight',
  'eye_l_starry',
  'eye_r_starry',
]);

/**
 * Detect whether an RGBA buffer already has genuine exterior transparency
 * (e.g. native transparent PNG output) versus an opaque chroma-green/white rectangle.
 */
export function detectHasRealTransparency(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): boolean {
  if (width < 4 || height < 4) return false;
  let borderSamples = 0;
  let transparentBorder = 0;
  const stepX = Math.max(1, Math.floor(width / 32));
  const stepY = Math.max(1, Math.floor(height / 32));

  for (let x = 0; x < width; x += stepX) {
    borderSamples += 2;
    if (rgba[x * 4 + 3] < 24) transparentBorder++;
    if (rgba[((height - 1) * width + x) * 4 + 3] < 24) transparentBorder++;
  }
  for (let y = 0; y < height; y += stepY) {
    borderSamples += 2;
    if (rgba[(y * width) * 4 + 3] < 24) transparentBorder++;
    if (rgba[(y * width + (width - 1)) * 4 + 3] < 24) transparentBorder++;
  }
  return borderSamples > 0 && transparentBorder / borderSamples >= 0.45;
}

/**
 * Detect whether the image exterior is predominantly chroma-green (#00FF00).
 */
export function detectHasChromaGreenBackdrop(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): boolean {
  if (width < 4 || height < 4) return false;
  let samples = 0;
  let greenHits = 0;
  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));

  const checkPixel = (idx: number) => {
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const a = rgba[idx + 3];
    samples++;
    if (a > 200 && g > 140 && g - Math.max(r, b) > 55) {
      greenHits++;
    }
  };

  for (let x = 0; x < width; x += stepX) {
    checkPixel(x * 4);
    checkPixel(((height - 1) * width + x) * 4);
  }
  for (let y = 0; y < height; y += stepY) {
    checkPixel((y * width) * 4);
    checkPixel((y * width + (width - 1)) * 4);
  }
  return samples > 0 && greenHits / samples >= 0.35;
}

/**
 * Narrow-hue sub-pixel #00FF00 chroma matte with aqua/cyan protection, green edge despill,
 * and isolated island cleanup.
 */
export function chromaKeyGreenRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: ChromaKeyOptions = {}
): Uint8ClampedArray {
  const protectCyan = options.protectCyan ?? true;
  const spillStrength = options.spillStrength ?? 1.0;
  const minIslandPixels = options.minIslandPixels ?? 24;

  const out = new Uint8ClampedArray(rgba.length);
  const hueMin = protectCyan ? 88 : 80;
  const hueMax = protectCyan ? 146 : 155;
  const satMin = protectCyan ? 0.28 : 0.22;
  const excessLo = protectCyan ? 16 : 12;
  const excessHi = protectCyan ? 52 : 46;

  const total = width * height;
  for (let i = 0; i < total; i++) {
    const off = i * 4;
    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];
    const origA = rgba[off + 3] / 255;

    const maxRb = r > b ? r : b;
    const cmax = g > maxRb ? g : maxRb;
    const cmin = Math.min(r, g, b);
    const delta = cmax - cmin;
    const greenExcess = g - maxRb;

    let hue = -1;
    let sat = 0;
    if (delta > 0.5 && cmax > 0.5) {
      sat = delta / cmax;
      if (cmax === g) {
        hue = 60 * ((b - r) / delta + 2);
      }
    }

    let bgWeight = 0;
    if (hue >= hueMin && hue <= hueMax && sat > satMin && greenExcess > excessLo) {
      bgWeight = Math.min(1, (greenExcess - excessLo) / (excessHi - excessLo));
    }

    const alpha = Math.max(0, Math.min(1, origA * (1 - bgWeight)));

    let gOut = g;
    if (greenExcess > 4 && hue >= 75 && hue <= 152 && sat > 0.16) {
      gOut = g - greenExcess * spillStrength * Math.min(1, sat * 1.4);
    }
    if (alpha > 0.02 && alpha < 0.98 && gOut > maxRb) {
      gOut = maxRb;
    }

    out[off] = r;
    out[off + 1] = Math.max(0, Math.min(255, Math.round(gOut)));
    out[off + 2] = b;
    out[off + 3] = Math.round(alpha * 255);
  }

  if (minIslandPixels > 0 && width * height <= 2_500_000) {
    stripSmallAlphaIslands(out, width, height, minIslandPixels);
  }

  return out;
}

function stripSmallAlphaIslands(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  minPixels: number
): void {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const comp: number[] = [];

  for (let idx = 0; idx < total; idx++) {
    if (visited[idx] || rgba[idx * 4 + 3] <= 14) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = idx;
    visited[idx] = 1;
    comp.length = 0;

    while (head < tail) {
      const cur = queue[head++];
      comp.push(cur);
      const x = cur % width;
      const y = (cur - x) / width;

      if (x > 0) {
        const n = cur - 1;
        if (!visited[n] && rgba[n * 4 + 3] > 14) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x + 1 < width) {
        const n = cur + 1;
        if (!visited[n] && rgba[n * 4 + 3] > 14) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = cur - width;
        if (!visited[n] && rgba[n * 4 + 3] > 14) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y + 1 < height) {
        const n = cur + width;
        if (!visited[n] && rgba[n * 4 + 3] > 14) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (comp.length < minPixels) {
      for (let i = 0; i < comp.length; i++) {
        rgba[comp[i] * 4 + 3] = 0;
      }
    }
  }
}

/**
 * Separable 1D min-filter erosion on the alpha channel, blended smoothly over the upper crown
 * so `back_hair` never peeks past `front_hair` as a double-head contour during yaw turns.
 */
export function shrinkBackHairCrownRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  crownEndYRatio = 0.25,
  fadeEndYRatio = 0.38,
  shrinkPx?: number
): Uint8ClampedArray {
  const radius = Math.max(1, Math.min(24, shrinkPx ?? Math.round(width * 0.014)));
  const out = new Uint8ClampedArray(rgba);
  const total = width * height;
  const origA = new Uint8Array(total);
  for (let i = 0; i < total; i++) origA[i] = rgba[i * 4 + 3];

  const fadeEndY = Math.min(height, Math.ceil(height * fadeEndYRatio));
  const crownEndY = Math.min(fadeEndY, Math.floor(height * crownEndYRatio));
  const span = Math.max(1, fadeEndY - crownEndY);

  // Only erode rows [0 .. fadeEndY + radius] for maximum speed
  const maxWorkY = Math.min(height, fadeEndY + radius);
  const horiz = new Uint8Array(width * maxWorkY);

  for (let y = 0; y < maxWorkY; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let minVal = 255;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let k = x0; k <= x1; k++) {
        const v = origA[row + k];
        if (v < minVal) minVal = v;
        if (minVal === 0) break;
      }
      horiz[row + x] = minVal;
    }
  }

  for (let y = 0; y < fadeEndY; y++) {
    const t = Math.max(0, Math.min(1, (y - crownEndY) / span));
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let minVal = 255;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(maxWorkY - 1, y + radius);
      for (let ky = y0; ky <= y1; ky++) {
        const v = horiz[ky * width + x];
        if (v < minVal) minVal = v;
        if (minVal === 0) break;
      }
      const a0 = origA[row + x];
      const blended = Math.round(minVal * (1 - t) + a0 * t);
      out[(row + x) * 4 + 3] = blended < a0 ? blended : a0;
    }
  }

  return out;
}

/**
 * Split a long twin-tail RGBA buffer into overlapping root + tip segments so the tip
 * lags behind the root on our 2-stage Physics3 pendulum chain with zero visible seam.
 */
export function splitTwinTailRootTipRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  splitYRatio = 0.5,
  overlapPx?: number
): { root: Uint8ClampedArray; tip: Uint8ClampedArray } {
  const root = new Uint8ClampedArray(rgba);
  const tip = new Uint8ClampedArray(rgba);
  const overlap = Math.max(8, overlapPx ?? Math.round(height * 0.035));
  const splitY = Math.round(height * splitYRatio);
  const startY = splitY - overlap * 0.5;

  for (let y = 0; y < height; y++) {
    const t = Math.max(0, Math.min(1, (y - startY) / overlap));
    const rootW = t >= 0.99 ? 0 : Math.max(0, Math.min(1, 1 - t * 0.85));
    const tipW = Math.max(0, Math.min(1, t * 1.15));
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const aOff = (row + x) * 4 + 3;
      const a = rgba[aOff];
      root[aOff] = Math.round(a * rootW);
      tip[aOff] = Math.round(a * tipW);
    }
  }
  return { root, tip };
}

function loadImgBrowser(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load part image for post-processing'));
    img.src = src;
  });
}

function rgbaToPngDataUrl(rgba: Uint8ClampedArray, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Full browser-side post-processing for a single AI-extracted Live2D layer:
 * - Auto chroma-key & despill if the model returned an opaque #00FF00 matte (skips if already transparent)
 * - Auto crown-shrink for `back_hair` to prevent double-head outline on yaw
 * - Auto registration check (`alignmentWarning` if drifted)
 * - Optional twin-tail split into root + tip parts for coupled 2-stage S-wave physics
 */
export async function postProcessExtractedPartInBrowser(
  part: RigPart,
  landmarks: AvatarLandmarks,
  options: { splitTwinTails?: boolean } = {}
): Promise<RigPart[]> {
  if (typeof document === 'undefined' || !part.imageUrl) {
    return [part];
  }

  try {
    const img = await loadImgBrowser(part.imageUrl);
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [part];

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    let rgba: Uint8ClampedArray = ctx.getImageData(0, 0, w, h).data;
    let mutated = false;

    const alreadyTransparent = detectHasRealTransparency(rgba, w, h);
    if (!alreadyTransparent && detectHasChromaGreenBackdrop(rgba, w, h)) {
      rgba = chromaKeyGreenRgba(rgba, w, h, {
        protectCyan: CYAN_SENSITIVE_ROLES.has(part.role),
        spillStrength: 1.0,
        minIslandPixels: part.role === 'mouth' || part.role === 'eyebrows' ? 8 : 24,
      });
      mutated = true;
    }

    if (part.role === 'back_hair') {
      const crownEnd = Math.min(0.42, Math.max(0.12, landmarks.headCenter.y + landmarks.faceRadius.ry * 0.25));
      const fadeEnd = Math.min(0.58, crownEnd + 0.14);
      rgba = shrinkBackHairCrownRgba(rgba, w, h, crownEnd, fadeEnd);
      mutated = true;
    }

    // Optional twin-tail 2-stage root/tip split for S-wave trailing hair physics
    if (options.splitTwinTails && (part.role === 'twin_tail_l' || part.role === 'twin_tail_r')) {
      const splitRatio = Math.max(0.32, Math.min(0.68, landmarks.headPivot.y + 0.14));
      const { root, tip } = splitTwinTailRootTipRgba(rgba, w, h, splitRatio);
      const rootPart: RigPart = {
        ...part,
        name: `${part.name} (Root)`,
        imageUrl: rgbaToPngDataUrl(root, w, h),
        physicsWeight: Math.min(0.85, part.physicsWeight),
      };
      const tipRole: PartRole = part.role === 'twin_tail_l' ? 'twin_tail_l_low' : 'twin_tail_r_low';
      const tipPart: RigPart = {
        ...part,
        id: `${part.id}_low`,
        name: `${part.name} (Tip)`,
        role: tipRole,
        zIndex: part.zIndex - 0.2,
        imageUrl: rgbaToPngDataUrl(tip, w, h),
        physicsWeight: 1.0,
      };
      return [tipPart, rootPart];
    }

    const nextImageUrl = mutated ? rgbaToPngDataUrl(rgba, w, h) : part.imageUrl;
    const reg = await validatePartRegistration(nextImageUrl, part.role, landmarks);

    return [
      {
        ...part,
        imageUrl: nextImageUrl,
        alignmentWarning: reg.ok ? undefined : reg.reason,
      },
    ];
  } catch {
    return [part];
  }
}
