import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendGeneratedWardrobeItem,
  applyTouchReactionToParams,
  buildHeadWarpCage,
  combineHslTints,
  computeAttachmentAnchors,
  convertLangCoreManifestToModel,
  convertLobeHubManifestToModel,
  createBlinkDirector,
  createInitialWardrobeState,
  createPhysicsSolver,
  createSoftPartsRig,
  DEFAULT_LANDMARKS,
  DEFAULT_RIG_PARAMS,
  encodeLayeredPsd,
  estimateSyllableVowel,
  evalBezierPath1D,
  evalCubicWarpDelta,
  evalHeadWarpCage,
  evaluateAttendPointer,
  evaluateBlinkCurve,
  evaluateMotion,
  evaluateOrganicBreath,
  evaluateOrganicIdle,
  evaluateSoftPartsDisplacement,
  EXPRESSION_PRESETS,
  getVirtualRoomPreset,
  inferRoleFromLangCoreId,
  mapCubismParamsToRig,
  MOTION_PRESETS,
  MultiPendulumChain,
  OneEuroFilter,
  packBitsDecodeRow,
  packBitsEncodeRow,
  parseVoiceScript,
  project3DPoint,
  resolveExpressionOverrides,
  resolveLive2DPsdGroup,
  resolveRecolorChannelForRole,
  resolveRoomAudioDefaults,
  resolveSoftPartsForModel,
  resolveVoiceProfileForModel,
  rotateIsotropic,
  scaleRoomEnvironmentLight,
  SHOWREEL_PRESETS,
  solveWardrobeParts,
  stepAudioEqBars,
  stepBlinkDirector,
  stepPhysicsSolver,
  stepSoftPartsRig,
  TeaseDialoguePicker,
  touchSoftCheekDown,
  touchSoftCheekMove,
  touchSoftCheekUp,
  triggerBounceImpulse,
  triggerHeadPatImpulse,
  triggerManualBlink,
  UNIVERSAL_COLOR_PRESETS,
  VIRTUAL_ROOM_PRESETS,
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

test('16 expression presets, intensity scaling, 16 motions (incl. S-curve choreography), and BustPhysics V2 remain well-bounded', () => {
  assert.equal(EXPRESSION_PRESETS.length, 16);
  assert.equal(MOTION_PRESETS.length, 16);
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

  // BustPhysics V2: breathing inhale lifts smoothly upward (-y) and head-only micro-yaw produces zero bust X wobble
  const bustSolver = createPhysicsSolver();
  for (let i = 0; i < 30; i++) {
    stepPhysicsSolver(bustSolver, { ...DEFAULT_RIG_PARAMS, breath: 1.0, angleX: i % 2 === 0 ? 4 : -4 }, 0.016, true);
  }
  assert.ok(bustSolver.state.bust.offsetY < 0, 'BustPhysics V2 inhale must lift upward (-y)');
  assert.ok(Math.abs(bustSolver.state.bust.offsetX) < 0.001, 'BustPhysics V2 must not jitter from head-only micro-yaw');
});

test('LobeHub manifest.json converter preserves 2K bounds, hair tips, 5 mouth patches, and eye stencil', () => {
  const assets = new Map([
    ['eye_l_sclera.png', { url: 'blob:sclera', width: 90, height: 60 }],
    ['eye_l_iris.png', { url: 'blob:iris', width: 64, height: 64 }],
    ['twintail_l_low.png', { url: 'blob:tip', width: 420, height: 900 }],
    ['mouth_a.png', { url: 'blob:ma', width: 140, height: 110 }],
  ]);
  const model = convertLobeHubManifestToModel(
    {
      format: 'lobehub-live2d-studio/parts@1',
      canvas: { width: 1664, height: 2432 },
      layout: {
        axisX: 855,
        neckY: 840,
        face: { x: 612, y: 382, w: 486, h: 458 },
        eyeL: { x: 656, y: 575, w: 137, h: 94 },
        eyeR: { x: 917, y: 582, w: 136, h: 93 },
        mouth: { x: 813, y: 764, w: 77, h: 23 },
      },
      parts: [
        { id: 'twintail_l_low', file: 'twintail_l_low.png', x: 51, y: 522, z: 2, name: 'Left Tip', group: 'hair' },
        { id: 'eye_l_sclera', file: 'eye_l_sclera.png', x: 674, y: 597, z: 9, name: 'Left Eyeball', group: 'face' },
        { id: 'eye_l_iris', file: 'eye_l_iris.png', x: 702, y: 589, z: 9.1, name: 'Left Iris', group: 'face' },
        { id: 'mouth_a', file: 'mouth_a.png', x: 764, y: 710, z: 10, name: 'Mouth Ah', group: 'face' },
      ],
    },
    assets,
    'NanoBananaSample'
  );
  assert.equal(model.width, 1664);
  assert.equal(model.height, 2432);
  assert.equal(model.parts.find((p) => p.id === 'twintail_l_low')?.role, 'twin_tail_l_low');
  assert.equal(model.parts.find((p) => p.id === 'mouth_a')?.role, 'mouth_a');
  assert.equal(model.parts.find((p) => p.id === 'eye_l_iris')?.clipBy, 'eye_l_sclera');
});

test('P3 SoftParts: cross-layer cheek pinch anti-fold, escalating reactions, ear twitch, and attachment anchors', () => {
  // Auto-synthesized cheeks for any user upload lacking explicit softParts
  const autoDefs = resolveSoftPartsForModel({ landmarks: DEFAULT_LANDMARKS });
  assert.equal(autoDefs.length, 2);
  assert.equal(autoDefs[0].kind, 'cheek');

  // Add an ear part to verify periodic twitching + deterministic replay
  const rig = createSoftPartsRig(
    [
      ...autoDefs,
      {
        id: 'test_ear_l',
        kind: 'ear',
        root: { x: 0.36, y: 0.16 },
        tip: { x: 0.3, y: 0.08 },
        width: [0.04, 0.03],
        twitchDeg: 8,
        twitchEverySec: [1.2, 1.8],
      },
    ],
    DEFAULT_LANDMARKS,
    42
  );

  // Grab left cheek and pull aggressively outward -> must clamp below anti-fold safeMaxDisp
  const lc = DEFAULT_LANDMARKS.leftCheek;
  const hit1 = touchSoftCheekDown(rig, lc.x, lc.y, DEFAULT_LANDMARKS);
  assert.equal(hit1.grabbed, true);
  assert.equal(hit1.reactionMood, 'shy');

  touchSoftCheekMove(rig, lc.x - 0.5, lc.y + 0.3, DEFAULT_LANDMARKS);
  for (let i = 0; i < 45; i++) {
    stepSoftPartsRig(rig, DEFAULT_RIG_PARAMS, 0.02, 1.0);
  }
  const cheek = rig.cheeks[0];
  assert.ok(Math.abs(cheek.dx) > 0.002, 'Pulled cheek should displace visibly');
  assert.ok(Math.abs(cheek.dx) <= cheek.safeMaxDisp + 1e-6, 'Anti-fold cap must never be exceeded');

  // Cross-layer uniformity: head_base and front_hair receive identical displacement at the cheek coordinate,
  // while eye_l_sclera stays protected (0 displacement)
  const dHead: [number, number] = [0, 0];
  const dHair: [number, number] = [0, 0];
  const dEye: [number, number] = [0, 0];
  evaluateSoftPartsDisplacement(rig, 'head_base', lc.x, lc.y, DEFAULT_LANDMARKS, 0.67, dHead);
  evaluateSoftPartsDisplacement(rig, 'front_hair', lc.x, lc.y, DEFAULT_LANDMARKS, 0.67, dHair);
  evaluateSoftPartsDisplacement(rig, 'eye_l_sclera', lc.x, lc.y, DEFAULT_LANDMARKS, 0.67, dEye);
  assert.ok(Math.abs(dHead[0] - dHair[0]) < 1e-6 && Math.abs(dHead[1] - dHair[1]) < 1e-6);
  assert.equal(dEye[0], 0);
  assert.equal(dEye[1], 0);

  // Holding >= 0.65s escalates from shy -> jitome
  assert.equal(rig.reaction.mood, 'jito');
  touchSoftCheekUp(rig);

  // Rapid pokes up to 5 escalate to puffed cheeks!
  for (let p = 0; p < 4; p++) {
    touchSoftCheekDown(rig, lc.x, lc.y, DEFAULT_LANDMARKS);
    touchSoftCheekUp(rig);
    stepSoftPartsRig(rig, DEFAULT_RIG_PARAMS, 0.05, 1.0);
  }
  assert.equal(rig.reaction.mood, 'puffed');
  for (let i = 0; i < 20; i++) {
    stepSoftPartsRig(rig, DEFAULT_RIG_PARAMS, 0.03, 1.0);
  }
  const reactedParams = { ...DEFAULT_RIG_PARAMS };
  const reactOut = applyTouchReactionToParams(rig, reactedParams, DEFAULT_LANDMARKS);
  assert.equal(reactOut.activeMood, 'puffed');
  assert.ok(reactedParams.cheekPuff > 0.5, 'Puffed reaction should puff cheeks');

  // Advance time so ear twitch fires and displaces ear angle
  let maxEarAngle = 0;
  for (let i = 0; i < 250; i++) {
    stepSoftPartsRig(rig, DEFAULT_RIG_PARAMS, 0.02, 1.0);
    maxEarAngle = Math.max(maxEarAngle, Math.abs(rig.ears[0].angleRad));
  }
  assert.ok(maxEarAngle > 0.015, 'Periodic ear twitch should fire organically');

  // Attachment anchors stay finite and tilt cleanly with head roll
  const solver = createPhysicsSolver();
  const anchors = computeAttachmentAnchors(
    { landmarks: DEFAULT_LANDMARKS, width: 1664, height: 2496 },
    { ...DEFAULT_RIG_PARAMS, angleX: 12, angleZ: 15 },
    solver.state
  );
  assert.ok(Number.isFinite(anchors.head_top.x) && Number.isFinite(anchors.head_top.y));
  assert.ok(anchors.head_top.rotationRad > 0.1, 'Anchor rotation should follow positive head roll');
  assert.ok(anchors.eyes.scale > 0.1);
});

test('P3 Attend cursor follow soft-caps head yaw and organic value-noise breath stays bounded', () => {
  const extreme = evaluateAttendPointer(2.5, 0, 2.0, 2.5);
  assert.ok(Math.abs(extreme.angleX) <= 14.6, `Attend yaw should soft-cap near 14.5 deg, got ${extreme.angleX}`);
  assert.ok(Math.abs(extreme.eyeBallX) >= 0.75, 'Eyes should still lead decisively');
  assert.ok(extreme.browLift > 0.05);

  for (let t = 0; t < 20; t += 0.13) {
    const b = evaluateOrganicBreath(t);
    assert.ok(b >= 0 && b <= 1, `Breath out of [0,1]: ${b}`);
    const idle = evaluateOrganicIdle(t);
    assert.ok(Math.abs(idle.angleX ?? 0) <= 10 && Math.abs(idle.angleY ?? 0) <= 6);
  }
});

test('P4 Layered PSD Writer: PackBits RLE round-trip, valid 8BPS binary structure, Live2D folders & Unicode names', () => {
  // 1. PackBits RLE round-trip across runs, literals & >128-byte runs
  const row = new Uint8Array(300);
  row.fill(255, 0, 150);
  for (let i = 150; i < 210; i++) row[i] = (i * 17) & 0xff;
  row.fill(42, 210, 300);
  const enc = packBitsEncodeRow(row);
  assert.ok(enc.length < row.length, 'RLE should compress repeated runs');
  const dec = packBitsDecodeRow(enc, row.length);
  assert.deepEqual(dec, row);

  // 2. Live2D group resolution
  assert.equal(resolveLive2DPsdGroup('back_hair'), '01_BackHair');
  assert.equal(resolveLive2DPsdGroup('eye_l_pupil'), '05_Eyes');
  assert.equal(resolveLive2DPsdGroup('mouth_a'), '04_Mouth');
  assert.equal(resolveLive2DPsdGroup('front_hair'), '07_FrontHair_Props');

  // 3. Full PSD binary structural verification
  const red = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < 16; i++) {
    red[i * 4] = 240;
    red[i * 4 + 1] = 80;
    red[i * 4 + 2] = 120;
    red[i * 4 + 3] = 255;
  }
  const cyan = new Uint8ClampedArray(2 * 2 * 4);
  for (let i = 0; i < 4; i++) {
    cyan[i * 4] = 60;
    cyan[i * 4 + 1] = 220;
    cyan[i * 4 + 2] = 230;
    cyan[i * 4 + 3] = 200;
  }

  const psd = encodeLayeredPsd({
    width: 16,
    height: 16,
    layers: [
      {
        name: 'Face Base 素脸',
        group: '03_Face_Base',
        left: 2,
        top: 3,
        width: 4,
        height: 4,
        rgba: red,
        opacity: 1,
        visible: true,
      },
      {
        name: 'Left Iris',
        group: '05_Eyes',
        left: 5,
        top: 5,
        width: 2,
        height: 2,
        rgba: cyan,
        opacity: 0.8,
        visible: true,
      },
    ],
  });

  const dv = new DataView(psd.buffer, psd.byteOffset, psd.byteLength);
  const magic = String.fromCharCode(psd[0], psd[1], psd[2], psd[3]);
  assert.equal(magic, '8BPS');
  assert.equal(dv.getUint16(4, false), 1, 'PSD version must be 1');
  assert.equal(dv.getUint16(12, false), 4, 'Must have 4 channels (RGBA)');
  assert.equal(dv.getUint32(14, false), 16, 'Height must be 16');
  assert.equal(dv.getUint32(18, false), 16, 'Width must be 16');
  assert.equal(dv.getUint16(22, false), 8, '8-bit depth');
  assert.equal(dv.getUint16(24, false), 3, 'RGB color mode');

  // Skip ColorMode(4) + ImageResources(4) => Layer&Mask starts at byte 34
  const layerMaskLen = dv.getUint32(34, false);
  const layerInfoLen = dv.getUint32(38, false);
  const signedLayerCount = dv.getInt16(42, false);
  // 2 raster layers + 2 folders * 2 dividers = 6 records -> signed -6
  assert.equal(signedLayerCount, -6);
  assert.ok(layerInfoLen > 0 && layerMaskLen >= layerInfoLen + 8);

  // Verify Image Data section begins right after Layer & Mask section with PackBits compression = 1
  const imgDataOffset = 38 + layerMaskLen;
  assert.equal(dv.getUint16(imgDataOffset, false), 1, 'Composite image data should use PackBits RLE');
  assert.ok(psd.byteLength > imgDataOffset + 2 + 4 * 16 * 2);
});

test('V2 Universal Live Recolor, Heterochromia, Body Anchor & AI Wardrobe Append work on any model', () => {
  assert.ok(UNIVERSAL_COLOR_PRESETS.length >= 6);
  assert.equal(resolveRecolorChannelForRole('front_hair'), 'hair');
  assert.equal(resolveRecolorChannelForRole('eye_l_pupil'), 'eyeL');
  assert.equal(resolveRecolorChannelForRole('eye_r_pupil'), 'eyeR');
  assert.equal(resolveRecolorChannelForRole('body'), 'outfit');
  assert.equal(resolveRecolorChannelForRole('ribbon'), 'accent');

  // Model WITHOUT any pre-defined `wardrobe` (like Mixel-Chan or user uploads!)
  const baseModel: AvatarModel = {
    id: 'test-universal',
    name: 'UniversalTest',
    sourceImageUrl: '',
    width: 1024,
    height: 1536,
    landmarks: DEFAULT_LANDMARKS,
    createdWith: 'preset',
    createdAt: Date.now(),
    parts: [
      { id: 'body', name: 'Body', role: 'body', imageUrl: 'b.png', zIndex: 25, visible: true, opacity: 1, depth: -0.1, pivot: { x: 0.5, y: 0.5 }, bounds: { x: 0, y: 0, w: 1, h: 1 }, meshCols: 8, meshRows: 8, physicsWeight: 0, followHead: 0, source: 'preset' },
      { id: 'eye_l', name: 'Eye L', role: 'eye_l_pupil', imageUrl: 'el.png', zIndex: 51, visible: true, opacity: 1, depth: 0.3, pivot: { x: 0.43, y: 0.25 }, bounds: { x: 0, y: 0, w: 1, h: 1 }, meshCols: 8, meshRows: 8, physicsWeight: 0, followHead: 1, source: 'preset' },
      { id: 'eye_r', name: 'Eye R', role: 'eye_r_pupil', imageUrl: 'er.png', zIndex: 52, visible: true, opacity: 1, depth: 0.3, pivot: { x: 0.57, y: 0.25 }, bounds: { x: 0, y: 0, w: 1, h: 1 }, meshCols: 8, meshRows: 8, physicsWeight: 0, followHead: 1, source: 'preset' },
      { id: 'bangs', name: 'Bangs', role: 'front_hair', imageUrl: 'fh.png', zIndex: 70, visible: true, opacity: 1, depth: 0.5, pivot: { x: 0.5, y: 0.1 }, bounds: { x: 0, y: 0, w: 1, h: 1 }, meshCols: 8, meshRows: 8, physicsWeight: 0.4, followHead: 1, source: 'preset' },
    ],
  };

  // Universal Cyber Mint palette applies hair dye + L/R heterochromia eyes + outfit tint!
  const cyber = UNIVERSAL_COLOR_PRESETS.find((p) => p.id === 'cyber_mint')!;
  const solved = solveWardrobeParts(baseModel, {
    equipped: {},
    armPose: 'default',
    recolor: cyber.recolor,
  });
  const eyeL = solved.parts.find((p) => p.id === 'eye_l')!;
  const eyeR = solved.parts.find((p) => p.id === 'eye_r')!;
  const bangs = solved.parts.find((p) => p.id === 'bangs')!;
  assert.notEqual(eyeL.tint?.hueShift, eyeR.tint?.hueShift, 'Heterochromia must produce distinct L/R tints');
  assert.equal(bangs.tint?.hueShift, cyber.recolor.hair!.hueShift);

  // Combining two HSL tints wraps cleanly into [-180, 180]
  const combined = combineHslTints({ hueShift: 150, satScale: 1.2, lumScale: 1.0 }, { hueShift: 60, satScale: 1.0, lumScale: 1.0 });
  assert.ok(combined && combined.hueShift === -150);

  // AI 1-Click Outfit Swap appends a toggleable wardrobe item while keeping Original switchable!
  const { model: withAiOutfit, itemId } = appendGeneratedWardrobeItem(baseModel, 'dress', 'Cyber Hoodie', {
    id: 'ai_hoodie',
    name: 'Cyber Hoodie',
    role: 'dress',
    imageUrl: 'data:image/png;base64,AA==',
    zIndex: 26,
    visible: true,
    opacity: 1,
    depth: 0.04,
    pivot: DEFAULT_LANDMARKS.headPivot,
    bounds: { x: 0, y: 0, w: 1, h: 1 },
    meshCols: 14,
    meshRows: 18,
    physicsWeight: 0.4,
    followHead: 0.04,
    source: 'nano-banana-3',
  });
  assert.ok(withAiOutfit.wardrobe?.slots.includes('dress'));
  assert.equal(withAiOutfit.wardrobe?.items.filter((i) => i.slot === 'dress').length, 2, 'Must keep Original + new AI item');
  const equippedAi = solveWardrobeParts(withAiOutfit, {
    equipped: { dress: itemId },
    armPose: 'default',
  });
  assert.equal(equippedAi.parts.find((p) => p.id === 'body')?.visible, false, 'Original body hides when AI dress equipped');
  assert.equal(equippedAi.parts.find((p) => p.wardrobeItemId === itemId)?.visible, true);

  // Body attachment anchor projects cleanly
  const solver = createPhysicsSolver();
  const anchors = computeAttachmentAnchors(baseModel, { ...DEFAULT_RIG_PARAMS, bodyAngleZ: 8 }, solver.state);
  assert.ok(Number.isFinite(anchors.body.x) && Number.isFinite(anchors.body.y));
  assert.ok(anchors.body.rotationRad > 0.05);
});

test('V3 Virtual 3D Room perspective projection, audio EQ response, and 2D x 3D light harmonization', () => {
  assert.equal(VIRTUAL_ROOM_PRESETS.length, 6);
  for (const room of VIRTUAL_ROOM_PRESETS) {
    assert.ok(room.backdropUrl.startsWith('./rooms/') && room.backdropUrl.endsWith('.webp'));
  }
  const cyber = getVirtualRoomPreset('cyber_desk');
  assert.equal(cyber.id, 'cyber_desk');

  const cam = { x: 0, y: 0, z: 0, yawRad: 0, pitchRad: 0, fovScale: 1.0 };
  const nearPt = project3DPoint(1, 0, 2, cam, 1280, 720);
  const farPt = project3DPoint(1, 0, 6, cam, 1280, 720);
  assert.equal(nearPt.visible, true);
  assert.equal(farPt.visible, true);
  assert.ok(nearPt.x > farPt.x, 'Nearer 3D points should project farther from center than distant points');
  assert.ok(nearPt.scale > farPt.scale);

  // Behind-camera point should cull cleanly
  const behind = project3DPoint(0, 0, -1, cam, 1280, 720);
  assert.equal(behind.visible, false);

  // Audio-reactive EQ bars respond smoothly to speech energy and stay in [0, 1]
  const bars = new Float32Array(16);
  for (let i = 0; i < 20; i++) {
    stepAudioEqBars(bars, 0.85, i * 0.03, 0.03);
  }
  const avgActive = bars.reduce((a, b) => a + b, 0) / bars.length;
  assert.ok(avgActive > 0.35 && avgActive <= 1.0);

  // Scaled rim/ambient light scales cleanly with blend slider
  const scaled = scaleRoomEnvironmentLight(cyber.envLight, 0.5);
  assert.ok(Math.abs(scaled.rimStrength - cyber.envLight.rimStrength * 0.5) < 1e-6);
});

test('A1 Voice Script Parser extracts inline emotion/motion cues, vowel heuristics, and 6-room BGM map', () => {
  const parsed = parseVoiceScript('[happy][nod] Hello everyone! [wink] Did you pinch my cheeks? [pout][hop]');
  assert.equal(parsed.plainText, 'Hello everyone! Did you pinch my cheeks?');
  assert.equal(parsed.cues.length, 5);
  assert.equal(parsed.cues[0].kind, 'expression');
  assert.equal(parsed.cues[0].id, 'happy');
  assert.equal(parsed.cues[1].kind, 'motion');
  assert.equal(parsed.cues[1].id, 'nod');
  assert.equal(parsed.cues[2].id, 'wink');
  assert.ok(parsed.cues[2].progress > 0.25 && parsed.cues[2].progress < 0.65);
  assert.equal(parsed.cues[4].id, 'bounce');

  assert.equal(estimateSyllableVowel('おはいよう'), 'O');
  assert.equal(estimateSyllableVowel('あ'), 'A');
  assert.equal(estimateSyllableVowel('see'), 'E');
  assert.equal(estimateSyllableVowel('moon'), 'O');

  const rainy = resolveRoomAudioDefaults('room3d', 'rainy_cafe');
  assert.equal(rainy.trackId, 'lofi-2');
  assert.equal(rainy.ambience, 'rain');
  const sakura = resolveRoomAudioDefaults('room3d', 'sakura_shrine');
  assert.equal(sakura.trackId, 'guofeng-1');
  assert.equal(sakura.ambience, 'breeze_chime');
});

test('A2 Japanese TeaseDialoguePicker resolves distinct character profiles and prevents back-to-back repeats', () => {
  const mcProf = resolveVoiceProfileForModel('preset-mixel-chan');
  const srProf = resolveVoiceProfileForModel('preset-serena-lite');
  assert.equal(mcProf.defaultLang, 'ja-JP');
  assert.equal(mcProf.hostedVoiceId, 'mixel_cute_ja');
  assert.equal(srProf.hostedVoiceId, 'serena_tease_ja');
  assert.ok(mcProf.browserPitch > srProf.browserPitch, 'Mixel-Chan should have higher cute pitch than Serena');

  const picker = new TeaseDialoguePicker();
  const first = picker.pick('preset-mixel-chan', 'body_tease', 1000);
  assert.ok(first && first.jaScript.includes('['), 'Tease line should include inline emotion/motion cues');
  // Cooldown blocks rapid spam within 1.1s
  assert.equal(picker.pick('preset-mixel-chan', 'body_tease', 1400), null);
  // After cooldown, never repeats exact same line back-to-back
  const second = picker.pick('preset-mixel-chan', 'body_tease', 3000);
  assert.ok(second && second.id !== first.id);
  // High-priority cheek_puffed bypasses cooldown cleanly
  const puffed = picker.pick('preset-mixel-chan', 'cheek_puffed', 3100);
  assert.ok(puffed && puffed.jaScript.length > 5);
});
