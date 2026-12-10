import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLive2DRig, patchLive2DRig } from '../src/rigRefiner.ts';

test('P5 RigRefiner detects stencil/crown/Z-order/landmark defects and auto-repairs to 100/100', () => {
  const brokenRig = {
    schema: 'mixel.live2d.rig.v1',
    name: 'BrokenSample',
    width: 1024,
    height: 1536,
    landmarks: {
      headPivot: { x: 0.5, y: 0.35 },
      headCenter: { x: 0.5, y: 0.25 },
      faceRadius: { rx: 0.13, ry: 0.12 },
      leftEye: { x: 0.57, y: 0.25, w: 0.06, h: 0.03 }, // swapped!
      rightEye: { x: 0.43, y: 0.25, w: 0.06, h: 0.03 },
      mouth: { x: 0.5, y: 0.31, w: 0.05, h: 0.025 },
      leftCheek: { x: 0.42, y: 0.28 },
      rightCheek: { x: 0.58, y: 0.28 },
      bangsRoot: { x: 0.5, y: 0.1 },
    },
    parts: [
      { id: 'bh', role: 'back_hair', zIndex: 30 }, // inverted above body!
      { id: 'bd', role: 'body', zIndex: 25 },
      { id: 'face', role: 'head_base', zIndex: 40 },
      { id: 'esl', role: 'eye_l_sclera', zIndex: 49 },
      { id: 'epl', role: 'eye_l_pupil', zIndex: 51 }, // missing clipBy!
      { id: 'brows', role: 'eyebrows', zIndex: 62 }, // missing animePass!
      { id: 'fh', role: 'front_hair', zIndex: 35 }, // below face + missing crownWeld!
    ],
  };

  const before = inspectLive2DRig(brokenRig);
  assert.equal(before.valid, false);
  assert.ok(before.score < 60, `Expected broken score < 60, got ${before.score}`);
  assert.ok(before.issues.some((i) => i.code === 'EYES_SWAPPED'));
  assert.ok(before.issues.some((i) => i.code === 'UNBOUND_EYE_STENCIL'));
  assert.ok(before.issues.some((i) => i.code === 'Z_ORDER_BACK_HAIR_ABOVE_BODY'));
  assert.ok(before.issues.some((i) => i.code === 'Z_ORDER_BANGS_BELOW_FACE'));
  assert.ok(before.issues.some((i) => i.code === 'MISSING_CROWN_WELD'));

  const fixed = patchLive2DRig(brokenRig, { autoRepair: true, addSoftCheeks: true, addSoftEars: true });
  assert.equal(fixed.afterReport.valid, true);
  assert.equal(fixed.afterScore, 100);
  assert.ok(fixed.diff.length >= 7);
  assert.equal(fixed.patched.parts.find((p: any) => p.id === 'epl')?.clipBy, 'esl');
  assert.equal(fixed.patched.parts.find((p: any) => p.id === 'fh')?.crownWeld, true);
  assert.equal(fixed.afterReport.capabilities.hasSoftCheeks, true);
  assert.equal(fixed.afterReport.capabilities.hasSoftEars, true);
});
