import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertLivLivModelToAvatarModel,
  createPngTuberModel,
} from '@mixel/live2d-engine';
import { MixelLive2DPlayer } from '../src/index.ts';

test('P5 @mixel/live2d-player exposes static support check and multi-format interop (.livliv + PNGTuber)', () => {
  assert.equal(MixelLive2DPlayer.isSupported(), false, 'Headless Node has no WebGL2 canvas');

  // Read-only .livliv v4.3 converter preserves landmarks, eye stencil clipping, multi-viseme mouth, and soft cheeks/ears
  const livlivSample = {
    format: 'livliv-model',
    version: 4,
    name: 'Koharu Test',
    canvas: [1024, 1536],
    anchors: {
      head: { cx: 512, cy: 420, rx: 145, ry: 155 },
      neck_y: 590,
      hair_root_y: 220,
      eyes: [
        [420, 400, 64, 42],
        [540, 400, 64, 42],
      ],
      brows: [
        [420, 360, 64, 18],
        [540, 360, 64, 18],
      ],
    },
    rig: {
      parts: [
        { kind: 'cheek', id: 'cheek_L', center: [418, 460], radius: [62, 74], reach: 18 },
        { kind: 'ear', id: 'ear_L', spine: [[410, 260], [360, 120]], width: [48, 22], twitch: 8 },
      ],
    },
    layers: [
      { id: 'back_hair', group: 'hair_back', texture: 'textures/back_hair.webp', x: 200, y: 150, w: 620, h: 900, depth: -0.5 },
      { id: 'body', group: 'body', texture: 'textures/body.webp', x: 180, y: 540, w: 660, h: 990, depth: -0.1 },
      { id: 'face', group: 'head', texture: 'textures/face.webp', x: 350, y: 260, w: 320, h: 320, depth: 0.05 },
      { id: 'eye_L', role: 'eye_L', group: 'head', texture: 'textures/eye_L.webp', x: 420, y: 400, w: 64, h: 42 },
      { id: 'iris_L', role: 'iris_L', clip: 'eye_L', group: 'head', texture: 'textures/iris_L.webp', x: 432, y: 404, w: 40, h: 36 },
      { id: 'lid_L', role: 'lid_L', group: 'head', texture: 'textures/eye_L_closed.webp', x: 420, y: 404, w: 64, h: 32 },
      {
        id: 'mouth',
        role: 'mouth',
        group: 'head',
        texture: 'textures/mouth.webp',
        frames: ['textures/mouth_f0.webp', 'textures/mouth_f1.webp', 'textures/mouth_f2.webp', 'textures/mouth_f3.webp', 'textures/mouth_f4.webp'],
        visemes: ['closed', 'half', 'open', 'round', 'wide'],
        x: 480,
        y: 500,
        w: 64,
        h: 42,
      },
      { id: 'expr_angry', role: 'expr', group: 'head', texture: 'textures/expr_angry.webp', x: 380, y: 340, w: 260, h: 200 },
      { id: 'front_hair', group: 'hair_front', texture: 'textures/front_hair.webp', x: 300, y: 160, w: 420, h: 400, depth: 0.5 },
    ],
  };

  const model = convertLivLivModelToAvatarModel(livlivSample, (p) => `blob:${p}`, 'Fallback');
  assert.equal(model.name, 'Koharu Test');
  assert.equal(model.width, 1024);
  assert.equal(model.height, 1536);
  assert.equal(model.softParts?.length, 2, 'Should preserve both cheek & ear soft parts');
  assert.equal(model.parts.find((p) => p.id === 'iris_L')?.clipBy, 'eye_L');
  assert.ok(model.parts.some((p) => p.role === 'mouth_o'), 'Should map round viseme to mouth_o');
  assert.ok(model.parts.some((p) => p.role === 'mouth_i'), 'Should map wide viseme to mouth_i');
  assert.ok(!model.parts.some((p) => p.id === 'expr_angry'), 'Should skip raw expr patch overlays');
  assert.equal(model.parts.find((p) => p.id === 'front_hair')?.crownWeld, true);

  // PNGTuber helper creates valid multi-frame model
  const pngModel = createPngTuberModel({
    name: 'Mochi Mascot',
    idleUrl: 'blob:idle',
    talkUrl: 'blob:talk',
    blinkUrl: 'blob:blink',
  });
  assert.equal(pngModel.parts.length, 3);
  assert.equal(pngModel.parts.find((p) => p.role === 'mouth_open')?.imageUrl, 'blob:talk');
  assert.equal(pngModel.parts.find((p) => p.role === 'eye_closed')?.imageUrl, 'blob:blink');
});
