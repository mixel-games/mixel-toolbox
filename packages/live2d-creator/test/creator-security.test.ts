import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSafeApiKey, validateUpstreamBaseUrl } from '../src/security.ts';
import {
  DEFAULT_OPENROUTER_BASE_URL,
  formatProviderError,
  resolveEffectiveModels,
} from '../src/providers.ts';
import {
  computeNearestAspectRatio,
  mapFullLandmarksToRoi,
  mapRoiLandmarksToFull,
  shouldUseHeadRoi,
} from '../src/partRegistration.ts';
import {
  chromaKeyGreenRgba,
  detectHasChromaGreenBackdrop,
  detectHasRealTransparency,
  shrinkBackHairCrownRgba,
  splitTwinTailRootTipRgba,
} from '../src/partPostProcess.ts';
import { DEFAULT_LANDMARKS } from '@mixel/live2d-engine';

test('C-08 SSRF guard accepts public HTTPS relays and rejects private/non-HTTPS hosts', () => {
  assert.equal(validateUpstreamBaseUrl('https://openrouter.ai/api/v1').ok, true);
  assert.equal(validateUpstreamBaseUrl('https://generativelanguage.googleapis.com').ok, true);

  // Blocked schemes & private/metadata targets
  assert.equal(validateUpstreamBaseUrl('http://openrouter.ai/api/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://localhost:8080/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://127.0.0.1/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://10.0.0.5/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://192.168.1.1/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://172.16.0.9/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://metadata.google.internal/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://[::1]/v1').ok, false);
  assert.equal(validateUpstreamBaseUrl('https://user:pass@openrouter.ai/v1').ok, false);
});

test('C-08 credential isolation blocks server fallback keys from custom client baseUrl', () => {
  const blocked = resolveSafeApiKey({
    clientKey: '',
    serverFallbackKey: 'server-secret-key',
    clientSuppliedBaseUrl: 'https://evil-attacker.example/v1',
    trustedDefaultBaseUrl: DEFAULT_OPENROUTER_BASE_URL,
  });
  assert.equal(blocked.apiKey, '');
  assert.equal(blocked.blockedServerKeyForCustomHost, true);

  const allowedTrusted = resolveSafeApiKey({
    clientKey: '',
    serverFallbackKey: 'server-secret-key',
    clientSuppliedBaseUrl: DEFAULT_OPENROUTER_BASE_URL,
    trustedDefaultBaseUrl: DEFAULT_OPENROUTER_BASE_URL,
  });
  assert.equal(allowedTrusted.apiKey, 'server-secret-key');
  assert.equal(allowedTrusted.blockedServerKeyForCustomHost, false);

  const allowedClientByok = resolveSafeApiKey({
    clientKey: 'sk-or-v1-user-own-key',
    serverFallbackKey: 'server-secret-key',
    clientSuppliedBaseUrl: 'https://custom-relay.example/v1',
    trustedDefaultBaseUrl: DEFAULT_OPENROUTER_BASE_URL,
  });
  assert.equal(allowedClientByok.apiKey, 'sk-or-v1-user-own-key');
  assert.equal(allowedClientByok.blockedServerKeyForCustomHost, false);
});

test('OpenRouter-first provider resolution and secret scrubbing work cleanly', () => {
  const orEff = resolveEffectiveModels({ provider: 'openrouter', apiKey: '' });
  assert.equal(orEff.baseUrl, 'https://openrouter.ai/api/v1');
  assert.equal(orEff.imageModel, 'google/gemini-nano-banana-3');

  const gEff = resolveEffectiveModels({ provider: 'google', apiKey: '' });
  assert.equal(gEff.baseUrl, 'https://generativelanguage.googleapis.com');

  const scrubbed = formatProviderError(new Error('Upstream failed with sk-or-v1-secret1234567890 token'));
  assert.ok(!scrubbed.includes('secret1234567890'));
});

test('1:1 Head ROI landmark coordinate mapping round-trips accurately', () => {
  assert.equal(computeNearestAspectRatio(1024, 1365), '3:4');
  assert.equal(computeNearestAspectRatio(1440, 2160), '2:3');
  assert.equal(
    shouldUseHeadRoi({ ...DEFAULT_LANDMARKS, faceRadius: { rx: 0.09, ry: 0.08 } }, false),
    true
  );
  assert.equal(
    shouldUseHeadRoi({ ...DEFAULT_LANDMARKS, faceRadius: { rx: 0.19, ry: 0.19 } }, false),
    false
  );

  const roiBox = { x: 0.25, y: 0.05, w: 0.5, h: 0.5 };
  const inRoi = mapFullLandmarksToRoi(DEFAULT_LANDMARKS, roiBox);
  const back = mapRoiLandmarksToFull(inRoi, roiBox, DEFAULT_LANDMARKS);
  assert.ok(Math.abs(back.leftEye.x - DEFAULT_LANDMARKS.leftEye.x) < 1e-4);
  assert.ok(Math.abs(back.leftEye.y - DEFAULT_LANDMARKS.leftEye.y) < 1e-4);
  assert.ok(Math.abs(back.mouth.x - DEFAULT_LANDMARKS.mouth.x) < 1e-4);
});

test('P2 post-processing: cyan-safe chroma key, crown shrink, and 2-stage twin-tail split', () => {
  // 16x16 chroma-green canvas with a 6x6 aqua/cyan prism block in the center
  const W = 16;
  const H = 16;
  const buf = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const off = (y * W + x) * 4;
      const inCenter = x >= 5 && x < 11 && y >= 5 && y < 11;
      if (inCenter) {
        // Aqua/cyan prism gem (hue ~186 deg)
        buf[off] = 70;
        buf[off + 1] = 218;
        buf[off + 2] = 232;
        buf[off + 3] = 255;
      } else {
        // Pure #00FF00 green screen
        buf[off] = 0;
        buf[off + 1] = 255;
        buf[off + 2] = 0;
        buf[off + 3] = 255;
      }
    }
  }
  assert.equal(detectHasRealTransparency(buf, W, H), false);
  assert.equal(detectHasChromaGreenBackdrop(buf, W, H), true);

  const keyed = chromaKeyGreenRgba(buf, W, H, { protectCyan: true, minIslandPixels: 4 });
  assert.equal(keyed[3], 0, 'Corner chroma-green pixel must become fully transparent');
  assert.equal(keyed[(7 * W + 7) * 4 + 3], 255, 'Cyan prism gem must stay 100% opaque');
  assert.equal(detectHasRealTransparency(keyed, W, H), true);

  // Back-hair crown shrink erodes top edge while preserving lower hair
  const hairW = 24;
  const hairH = 24;
  const hair = new Uint8ClampedArray(hairW * hairH * 4);
  for (let y = 2; y < 22; y++) {
    for (let x = 4; x < 20; x++) {
      const off = (y * hairW + x) * 4;
      hair[off] = 210;
      hair[off + 1] = 205;
      hair[off + 2] = 230;
      hair[off + 3] = 255;
    }
  }
  const shrunk = shrinkBackHairCrownRgba(hair, hairW, hairH, 0.25, 0.5, 2);
  assert.equal(shrunk[(2 * hairW + 4) * 4 + 3], 0, 'Upper crown outer edge must erode inward');
  assert.equal(shrunk[(18 * hairW + 4) * 4 + 3], 255, 'Lower hair below fade band must stay intact');

  // Twin-tail split separates root (top) and tip (bottom) with non-zero seam overlap
  const { root, tip } = splitTwinTailRootTipRgba(hair, hairW, hairH, 0.5, 6);
  assert.equal(root[(4 * hairW + 12) * 4 + 3], 255);
  assert.equal(tip[(4 * hairW + 12) * 4 + 3], 0);
  assert.equal(root[(20 * hairW + 12) * 4 + 3], 0);
  assert.equal(tip[(20 * hairW + 12) * 4 + 3], 255);
  const midRootA = root[(12 * hairW + 12) * 4 + 3];
  const midTipA = tip[(12 * hairW + 12) * 4 + 3];
  assert.ok(midRootA > 80 && midTipA > 80, 'Seam overlap must keep continuous coverage');
});
