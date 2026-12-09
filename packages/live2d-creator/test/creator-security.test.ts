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
  assert.equal(orEff.imageModel, 'google/gemini-2.5-flash-image');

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
