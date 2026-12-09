/**
 * Universal #00FF00 Chroma-Key Sub-Pixel Matting & Despill Engine
 *
 * Replaces hardcoded character/eye-color hacks with color-agnostic green-screen
 * alpha matting + border flood-fill + anti-fringe green spill suppression.
 */

export interface RgbaBuffer {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface ChromaMatteOptions {
  /** Minimum green dominance (g - max(r,b)) to treat a border-connected pixel as background */
  seedThreshold?: number;
  /** Soft feather threshold for anti-aliased silhouette edges */
  edgeSoftness?: number;
  /** Suppress residual green bounce light on foreground edge pixels */
  despillStrength?: number;
}

export function chromaKeyMatteRgba(
  buf: RgbaBuffer,
  opts: ChromaMatteOptions = {}
): RgbaBuffer {
  const { width: W, height: H } = buf;
  const out = new Uint8Array(buf.data);
  const seedThreshold = opts.seedThreshold ?? 42;
  const edgeSoftness = opts.edgeSoftness ?? 36;
  const despillStrength = opts.despillStrength ?? 0.95;

  const isGreenScore = (p: number) => {
    const idx = p * 4;
    const r = out[idx];
    const g = out[idx + 1];
    const b = out[idx + 2];
    return g - Math.max(r, b);
  };

  // Flood-fill connected green background starting from image borders
  const visited = new Uint8Array(W * H);
  const isBg = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const p = y * W + x;
    if (visited[p]) return;
    if (isGreenScore(p) >= seedThreshold) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < W; x++) {
    trySeed(x, 0);
    trySeed(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    trySeed(0, y);
    trySeed(W - 1, y);
  }

  const dirs = [-1, 1, -W, W];
  while (head < tail) {
    const p = queue[head++];
    const px = p % W;
    for (const off of dirs) {
      const np = p + off;
      if (np < 0 || np >= W * H || visited[np]) continue;
      if (off === -1 && px === 0) continue;
      if (off === 1 && px === W - 1) continue;
      if (isGreenScore(np) >= seedThreshold * 0.72) {
        visited[np] = 1;
        isBg[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Also clear enclosed pure-green islands (e.g. gaps between twin-tails and shoulders)
  for (let p = 0; p < W * H; p++) {
    if (!isBg[p] && isGreenScore(p) >= seedThreshold + 24) {
      isBg[p] = 1;
    }
  }

  // Soft anti-aliased boundary ramp + green spill suppression
  for (let p = 0; p < W * H; p++) {
    const idx = p * 4;
    if (isBg[p]) {
      out[idx + 3] = 0;
      continue;
    }

    const r = out[idx];
    const g = out[idx + 1];
    const b = out[idx + 2];
    const maxRB = Math.max(r, b);
    const greenExcess = g - maxRB;

    if (greenExcess > 6) {
      // Check if adjacent to background for smooth sub-pixel alpha feathering
      const x = p % W;
      const y = (p - x) / W;
      let touchesBg = false;
      if (x > 0 && isBg[p - 1]) touchesBg = true;
      else if (x < W - 1 && isBg[p + 1]) touchesBg = true;
      else if (y > 0 && isBg[p - W]) touchesBg = true;
      else if (y < H - 1 && isBg[p + W]) touchesBg = true;

      if (touchesBg) {
        const keep = Math.max(0, Math.min(1, 1 - greenExcess / Math.max(12, edgeSoftness)));
        out[idx + 3] = Math.round(out[idx + 3] * keep);
      }

      // Despill green reflection cleanly
      out[idx + 1] = Math.round(g - greenExcess * despillStrength);
    }
  }

  return { width: W, height: H, data: out };
}

export function computeAlphaBounds(buf: RgbaBuffer, alphaThreshold = 16): {
  x: number;
  y: number;
  w: number;
  h: number;
  pixelCount: number;
} {
  const { width: W, height: H, data } = buf;
  let minX = W;
  let minY = H;
  let maxX = -1;
  let maxY = -1;
  let pixelCount = 0;

  for (let y = 0; y < H; y++) {
    const row = y * W * 4;
    for (let x = 0; x < W; x++) {
      if (data[row + x * 4 + 3] > alphaThreshold) {
        pixelCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (pixelCount === 0) return { x: 0, y: 0, w: 0, h: 0, pixelCount: 0 };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, pixelCount };
}
