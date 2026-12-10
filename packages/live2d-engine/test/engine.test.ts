import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeadWarpCage,
  convertLangCoreManifestToModel,
  createBlinkDirector,
  createInitialWardrobeState,
  createPhysicsSolver,
  DEFAULT_LANDMARKS,
  DEFAULT_RIG_PARAMS,
  evalBezierPath1D,
  evalCubicWarpDelta,
  evalHeadWarpCage,
  evaluateBlinkCurve,
  evaluateMotion,
  EXPRESSION_PRESETS,
  inferRoleFromLangCoreId,
  mapCubismParamsToRig,
  MOTION_PRESETS,
  MultiPendulumChain,
  OneEuroFilter,
  resolveExpressionOverrides,
  rotateIsotropic,
  SHOWREEL_PRESETS,
  solveWardrobeParts,
  stepBlinkDirector,
  stepPhysicsSolver,
  triggerBounceImpulse,
  triggerHeadPatImpulse,
  triggerManualBlink,
  type AvatarModel,
} from '../src/index.ts';

test('Bezier FFD, 1D path, and isotropic rotation preserve geometric invariants', () => {
  const dx = new Float32Array(16).fill(0.05);
  const dy = new Float32Array(16).fill(-0.02);
  const [rx, ry] = evalCubicWarpDelta(0.5, 0.5, dx, dy);
  assert.ok(Math.abs(rx - 0.05) < 1e-6);
  assert.ok(Math.abs(ry + 0.02) < 1e-6);

  const mid = evalBezierPath1D(0.5, 0, 1, 1, 0);
  assert.ok(Math.abs(mid - 0.75) < 1e-6);

  // Rotating a point around itself returns identical point regardless of aspect ratio
  const [px, py] = rotateIsotropic(0.5, 0.3, 0.5, 0.3, Math.cos(0.5), Math.sin(0.5), 2 / 3);
  assert.ok(Math.abs(px - 0.5) < 1e-6 && Math.abs(py - 0.3) < 1e-6);

  // HeadWarpCage applies Synthesize-Corners damping and zero displacement at neutral pose
  const neutralCage = buildHeadWarpCage(DEFAULT_LANDMARKS, 0, 0);
  const out: [number, number] = [1, 1];
  evalHeadWarpCage(neutralCage, DEFAULT_LANDMARKS.headCenter.x, DEFAULT_LANDMARKS.headCenter.y, out);
  assert.equal(out[0], 0);
  assert.equal(out[1], 0);
});

test('MultiPendulumChain and Physics3 solver remain bounded under extreme impulses', () => {
  const chain = new MultiPendulumChain([
    { length: 0.9, reaction: 1.2, damping: 4.5, stiffness: 45, scale: 1.0 },
    { length: 1.3, reaction: 1.1, damping: 3.8, stiffness: 32, scale: 1.1 },
  ]);
  for (let i = 0; i < 200; i++) {
    const out = chain.step(0.016, i % 2 === 0 ? 1.5 : -1.5, 25);
    assert.ok(Number.isFinite(out[0]) && Math.abs(out[0]) <= 1.25);
    assert.ok(Number.isFinite(out[1]) && Math.abs(out[1]) <= 1.25);
  }

  const solver = createPhysicsSolver();
  triggerBounceImpulse(solver.state, 1.5);
  for (let i = 0; i < 120; i++) {
    stepPhysicsSolver(
      solver,
      { ...DEFAULT_RIG_PARAMS, angleX: Math.sin(i * 0.2) * 30, angleZ: Math.cos(i * 0.2) * 25 },
      0.016,
      true
    );
  }
  assert.ok(Number.isFinite(solver.state.hairSide2));
  assert.ok(Number.isFinite(solver.state.eyeJellyX));
  assert.ok(Math.abs(solver.state.hairL.angle) <= 1.8);
});

test('OneEuroFilter converges smoothly on constant input', () => {
  const f = new OneEuroFilter(1.2, 0.05);
  let v = 0;
  for (let i = 0; i < 60; i++) {
    v = f.filter(10, 0.016);
  }
  assert.ok(Math.abs(v - 10) < 0.05);
});

test('Wardrobe solver enforces blocksArmPose and applies heterochromia eye tints', () => {
  const model: AvatarModel = {
    id: 'test-serena',
    name: 'Serena Test',
    sourceImageUrl: '',
    width: 1440,
    height: 2160,
    landmarks: DEFAULT_LANDMARKS,
    createdWith: 'preset',
    createdAt: Date.now(),
    wardrobe: {
      slots: ['coat', 'eyes'],
      items: [
        { id: 'coat_none', slot: 'coat', name: 'None' },
        { id: 'coat_gothic', slot: 'coat', name: 'Gothic Coat', blocksArmPose: true },
        {
          id: 'eye_hetero',
          slot: 'eyes',
          name: 'Heterochromia',
          tintL: { hueShift: 120, satScale: 1.1, lumScale: 1.0 },
          tintR: { hueShift: -40, satScale: 1.2, lumScale: 1.0 },
        },
      ],
      defaultEquipped: { coat: 'coat_none', eyes: 'eye_hetero' },
      armPoses: ['default', 'queen'],
      defaultArmPose: 'queen',
    },
    parts: [
      {
        id: 'arm_default_l',
        name: 'Arm Default L',
        role: 'arm_l',
        imageUrl: 'a.png',
        zIndex: 10,
        visible: true,
        opacity: 1,
        depth: 0,
        pivot: { x: 0.4, y: 0.3 },
        bounds: { x: 0, y: 0, w: 1, h: 1 },
        meshCols: 8,
        meshRows: 8,
        physicsWeight: 0,
        followHead: 0,
        source: 'preset',
        armPose: 'default',
      },
      {
        id: 'arm_queen_l',
        name: 'Arm Queen L',
        role: 'arm_l',
        imageUrl: 'b.png',
        zIndex: 11,
        visible: true,
        opacity: 1,
        depth: 0,
        pivot: { x: 0.4, y: 0.3 },
        bounds: { x: 0, y: 0, w: 1, h: 1 },
        meshCols: 8,
        meshRows: 8,
        physicsWeight: 0,
        followHead: 0,
        source: 'preset',
        armPose: 'queen',
      },
      {
        id: 'eye_l_pupil',
        name: 'Eye L',
        role: 'eye_l_pupil',
        imageUrl: 'e1.png',
        zIndex: 50,
        visible: true,
        opacity: 1,
        depth: 0.3,
        pivot: { x: 0.45, y: 0.2 },
        bounds: { x: 0, y: 0, w: 1, h: 1 },
        meshCols: 8,
        meshRows: 8,
        physicsWeight: 0,
        followHead: 1,
        source: 'preset',
      },
    ],
  };

  const state = createInitialWardrobeState(model.wardrobe);
  const solvedFree = solveWardrobeParts(model, state);
  assert.equal(solvedFree.effectiveArmPose, 'queen');
  assert.equal(solvedFree.armPoseBlockedByCoat, false);
  assert.equal(solvedFree.parts.find((p) => p.id === 'arm_queen_l')?.visible, true);
  assert.equal(solvedFree.parts.find((p) => p.id === 'eye_l_pupil')?.tint?.hueShift, 120);

  const solvedBlocked = solveWardrobeParts(model, {
    ...state,
    equipped: { ...state.equipped, coat: 'coat_gothic' },
  });
  assert.equal(solvedBlocked.effectiveArmPose, 'default');
  assert.equal(solvedBlocked.armPoseBlockedByCoat, true);
  assert.equal(solvedBlocked.parts.find((p) => p.id === 'arm_default_l')?.visible, true);
  assert.equal(solvedBlocked.parts.find((p) => p.id === 'arm_queen_l')?.visible, false);
});

test('LangCore rig.json converter and Cubism parameter mapper preserve roles and coordinates', () => {
  assert.equal(inferRoleFromLangCoreId('eye_L_iris'), 'eye_l_pupil');
  assert.equal(inferRoleFromLangCoreId('hair_bangs'), 'front_hair');
  assert.equal(inferRoleFromLangCoreId('mouth_cavity'), 'mouth_cavity');

  const mapped = mapCubismParamsToRig({
    ParamAngleX: 18,
    ParamMouthFunnel: 0.85,
    ParamBrowLY: 0.4,
    ParamBrowRY: 0.2,
  });
  assert.equal(mapped.angleX, 18);
  assert.equal(mapped.mouthFunnel, 0.85);
  assert.ok(Math.abs((mapped.browY ?? 0) - 0.3) < 1e-6);

  const lcModel = convertLangCoreManifestToModel(
    {
      modelName: 'Demo47',
      canvasWidth: 1000,
      canvasHeight: 1500,
      headPivot: [500, 450],
      eyeLCenter: [430, 350],
      eyeRCenter: [570, 350],
      mouthCenter: [500, 420],
      parts: [
        {
          id: 'eye_L_iris',
          nameZh: '左虹膜',
          group: 'face',
          src: './parts/eye_L_iris.png',
          zIndex: 19,
          pivot: [430, 350],
          bounds: { x: 400, y: 320, w: 60, h: 60 },
          clipBy: 'eye_L_sclera',
        },
      ],
    },
    (s) => s
  );
  assert.equal(lcModel.parts[0].role, 'eye_l_pupil');
  assert.equal(lcModel.parts[0].clipBy, 'eye_L_sclera');
  assert.ok(Math.abs(lcModel.parts[0].bounds.x - 0.4) < 1e-6);
});

test('Asymmetric blink envelope guarantees full 0.0 hold and elastic reopen', () => {
  assert.equal(evaluateBlinkCurve(0), 1);
  assert.equal(evaluateBlinkCurve(0.28), 0);
  assert.equal(evaluateBlinkCurve(0.36), 0);
  assert.equal(evaluateBlinkCurve(0.45), 0);
  assert.ok(evaluateBlinkCurve(0.13) > 0.6 && evaluateBlinkCurve(0.13) < 0.9);
  assert.ok(evaluateBlinkCurve(0.8) > 0.95 && evaluateBlinkCurve(0.8) <= 1.035);
  assert.equal(evaluateBlinkCurve(1), 1);

  const dir = createBlinkDirector(0);
  triggerManualBlink(dir, false);
  let hitZero = false;
  let now = 0;
  for (let i = 0; i < 30; i++) {
    now += 16;
    const sample = stepBlinkDirector(dir, now, 0.016, { enabled: true, slowMoScale: 1.0 });
    if (sample.eyeLMul === 0) hitZero = true;
  }
  assert.equal(hitZero, true, 'Blink director must reach exact 0.0 during full-closed hold');
});

test('16 expression presets, intensity scaling, 12 motions, and head-pat physics remain well-bounded', () => {
  assert.equal(EXPRESSION_PRESETS.length, 16);
  assert.equal(MOTION_PRESETS.length, 12);
  assert.ok(SHOWREEL_PRESETS.length >= 4);

  for (const preset of EXPRESSION_PRESETS) {
    const scaled = resolveExpressionOverrides(preset.id, 1.3);
    assert.ok(typeof scaled.eyeLOpen === 'number' && scaled.eyeLOpen >= 0 && scaled.eyeLOpen <= 1.25);
    assert.ok(typeof scaled.cheekBlush === 'number' && scaled.cheekBlush >= 0 && scaled.cheekBlush <= 1);
    assert.ok(typeof scaled.mouthPucker === 'number' && scaled.mouthPucker >= 0 && scaled.mouthPucker <= 1);
  }

  for (const m of MOTION_PRESETS) {
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const ov = evaluateMotion(m.id, t);
      for (const val of Object.values(ov)) {
        assert.ok(typeof val === 'number' && Number.isFinite(val), `Motion ${m.id} at t=${t} produced non-finite value`);
      }
    }
  }

  const solver = createPhysicsSolver();
  triggerHeadPatImpulse(solver.state, 0.8);
  stepPhysicsSolver(solver, DEFAULT_RIG_PARAMS, 0.016, true);
  assert.ok(Number.isFinite(solver.state.bounce.offsetY));
});
