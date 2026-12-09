import test from 'node:test';
import assert from 'node:assert/strict';
import { chromaKeyMatteRgba, computeAlphaBounds } from '../src/chromaMatte.ts';

test('chromaKeyMatteRgba strips #00FF00 background and preserves non-green subject cleanly', () => {
  const W = 8;
  const H = 8;
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const inSubject = x >= 2 && x <= 5 && y >= 2 && y <= 5;
      if (inSubject) {
        data[idx] = 240;
        data[idx + 1] = 190;
        data[idx + 2] = 180;
        data[idx + 3] = 255;
      } else {
        data[idx] = 0;
        data[idx + 1] = 255;
        data[idx + 2] = 0;
        data[idx + 3] = 255;
      }
    }
  }

  const matted = chromaKeyMatteRgba({ width: W, height: H, data });
  const bounds = computeAlphaBounds(matted);
  assert.equal(bounds.x, 2);
  assert.equal(bounds.y, 2);
  assert.equal(bounds.w, 4);
  assert.equal(bounds.h, 4);
  assert.equal(bounds.pixelCount, 16);
  // Corner background must be fully transparent
  assert.equal(matted.data[3], 0);
});
