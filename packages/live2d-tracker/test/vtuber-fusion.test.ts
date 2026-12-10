import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RIG_PARAMS } from '@mixel/live2d-engine';
import {
  applyAutoEmotionBoost,
  applySmoothDeadzone,
  createAfkSleepState,
  extractHead6DoF,
  fuseHybridLipSync,
  stepAfkSleepState,
  TRACKING_PRESETS,
} from '../src/vtuberFusion.ts';

test('V1 extractHead6DoF extracts Euler angles and 3D translation cleanly', () => {
  const identity = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    4.5, -2.0, -48.0, 1,
  ]);
  const pose = extractHead6DoF(identity);
  assert.ok(Math.abs(pose.yaw) < 1e-4 && Math.abs(pose.pitch) < 1e-4 && Math.abs(pose.roll) < 1e-4);
  assert.equal(pose.tx, 4.5);
  assert.equal(pose.ty, -2.0);
  assert.equal(pose.tz, -48.0);
});

test('V1 smooth deadzone, hybrid webcam+mic lip-sync, AFK sleep, and auto emotion boost', () => {
  // Deadzone suppresses tiny jitter while scaling smoothly outside
  assert.equal(applySmoothDeadzone(0.8, 0.05, 30), 0);
  assert.ok(applySmoothDeadzone(15, 0.05, 30) > 10);

  // Hybrid lip-sync prioritizes crisp mic 5-vowel formants while preserving webcam smile baseline
  const cam = { mouthOpenY: 0.12, mouthForm: 0.6, mouthFunnel: 0.05, mouthPucker: 0 };
  const micO = { mouthOpenY: 0.72, mouthForm: -0.35, mouthFunnel: 0.78, mouthPucker: 0.45, vowelCue: -0.75, vowel: 'O' as const };
  const fused = fuseHybridLipSync(cam, micO, true);
  assert.equal(fused.source, 'hybrid');
  assert.equal(fused.vowel, 'O');
  assert.ok(fused.mouthOpenY > 0.6, 'Mic loudness should lead openness during speech');
  assert.ok(fused.mouthFunnel > 0.65, 'Mic round formant should drive mouthFunnel');

  // When mic is silent, webcam mouth takes over cleanly
  const micSilent = { mouthOpenY: 0.01, mouthForm: 0, mouthFunnel: 0, mouthPucker: 0, vowelCue: 0, vowel: 'REST' as const };
  const silentFused = fuseHybridLipSync({ mouthOpenY: 0.65, mouthForm: 0.5, mouthFunnel: 0, mouthPucker: 0 }, micSilent, true);
  assert.equal(silentFused.source, 'camera');
  assert.equal(silentFused.mouthOpenY, 0.65);

  // AFK auto-sleep enters gentle sleeping pose after 2.8s without face, then wakes up on return
  const afk = createAfkSleepState(0);
  const p = { ...DEFAULT_RIG_PARAMS };
  stepAfkSleepState(afk, p, false, 1.5, 0.03, true);
  assert.equal(afk.isAfk, false);
  for (let t = 3.0; t < 5.0; t += 0.04) {
    const tmp = { ...DEFAULT_RIG_PARAMS };
    stepAfkSleepState(afk, tmp, false, t, 0.04, true);
    Object.assign(p, tmp);
  }
  assert.equal(afk.isAfk, true);
  assert.ok(afk.afkWeight > 0.85);
  assert.ok(p.eyeLOpen < 0.15 && p.angleY < -8, 'AFK pose should close eyes and tilt head down gently');

  // Wake up on face return
  for (let t = 5.0; t < 6.2; t += 0.04) {
    stepAfkSleepState(afk, { ...DEFAULT_RIG_PARAMS }, true, t, 0.04, true);
  }
  assert.equal(afk.isAfk, false);
  assert.ok(afk.afkWeight < 0.05);

  // Auto emotion boost adds sparkles on big smile & pucker on cheek puff
  const boosted = { ...DEFAULT_RIG_PARAMS };
  applyAutoEmotionBoost(boosted, 0.85, 0.7, true);
  assert.ok(boosted.eyeStarry > 0.4);
  assert.ok(boosted.mouthPucker > 0.3);
  assert.ok(TRACKING_PRESETS.expressive.headSensitivity > TRACKING_PRESETS.steady.headSensitivity);
});
