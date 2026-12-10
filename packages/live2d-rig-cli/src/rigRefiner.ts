/**
 * Deterministic Live2D Rig QA Inspector & Auto-Refiner (Mixel P5)
 *
 * Powers both `@mixel/live2d-rig-cli` (`inspect` / `fix`) and Mixel MCP Server
 * (`inspect_live2d_rig` / `patch_live2d_rig`) so Claude Code, Codex, Cursor & OpenCode
 * can audit any rig manifest, detect clipping/Z-order/anchor defects, and apply
 * verifiable field-by-field patches with before/after QA scores.
 */

export interface RigIssue {
  severity: 'error' | 'warn' | 'info';
  code: string;
  partId?: string;
  message: string;
  autoFixable: boolean;
}

export interface RigInspectionReport {
  valid: boolean;
  score: number;
  format: string;
  name: string;
  canvas: { width: number; height: number };
  layerCount: number;
  capabilities: {
    hasEyeStencil: boolean;
    hasClosedEyes: boolean;
    hasSmileEyes: boolean;
    hasFiveVowels: boolean;
    hasSplitHairTips: boolean;
    hasCrownWeld: boolean;
    hasSoftCheeks: boolean;
    hasSoftEars: boolean;
    hasAnimePasses: boolean;
  };
  issues: RigIssue[];
}

export interface RigPatchDiffItem {
  path: string;
  before: unknown;
  after: unknown;
  reason: string;
}

export interface RigPatchOptions {
  autoRepair?: boolean;
  addSoftCheeks?: boolean;
  addSoftEars?: boolean;
  landmarkOverrides?: Record<string, unknown>;
  partZOverrides?: Record<string, number>;
  partOpacityOverrides?: Record<string, number>;
}

function asNum(v: unknown, fallback = NaN): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function inspectLive2DRig(raw: any): RigInspectionReport {
  const issues: RigIssue[] = [];
  const format = String(raw?.schema || raw?.format || 'unknown');
  const name = String(raw?.name || 'Untitled');
  const width = Array.isArray(raw?.canvas) ? asNum(raw.canvas[0], 0) : asNum(raw?.width, 0);
  const height = Array.isArray(raw?.canvas) ? asNum(raw.canvas[1], 0) : asNum(raw?.height, 0);
  const parts: any[] = Array.isArray(raw?.parts)
    ? raw.parts
    : Array.isArray(raw?.layers)
    ? raw.layers
    : [];

  if (!raw?.name) {
    issues.push({ severity: 'error', code: 'MISSING_NAME', message: 'Manifest is missing `name`.', autoFixable: false });
  }
  if (!(width >= 64 && height >= 64)) {
    issues.push({
      severity: 'error',
      code: 'INVALID_CANVAS',
      message: `Canvas dimensions (${width}x${height}) must be numeric >= 64.`,
      autoFixable: false,
    });
  }
  if (parts.length === 0) {
    issues.push({
      severity: 'error',
      code: 'EMPTY_PARTS',
      message: 'Rig manifest contains no layers/parts.',
      autoFixable: false,
    });
  }

  // Landmark geometry validation (for Mixel / KomaRig normalized landmarks)
  const lm = raw?.landmarks;
  if (lm) {
    const lx = asNum(lm?.leftEye?.x);
    const rx = asNum(lm?.rightEye?.x);
    const ly = asNum(lm?.leftEye?.y);
    const ry = asNum(lm?.rightEye?.y);
    const my = asNum(lm?.mouth?.y);
    const py = asNum(lm?.headPivot?.y);

    if (Number.isFinite(lx) && Number.isFinite(rx) && lx >= rx) {
      issues.push({
        severity: 'error',
        code: 'EYES_SWAPPED',
        message: `leftEye.x (${lx.toFixed(3)}) must be strictly left of rightEye.x (${rx.toFixed(3)}).`,
        autoFixable: true,
      });
    }
    if (Number.isFinite(ly) && Number.isFinite(ry) && Number.isFinite(my)) {
      const eyeMidY = (ly + ry) * 0.5;
      if (my <= eyeMidY) {
        issues.push({
          severity: 'warn',
          code: 'MOUTH_ABOVE_EYES',
          message: `mouth.y (${my.toFixed(3)}) sits above eye midline (${eyeMidY.toFixed(3)}).`,
          autoFixable: false,
        });
      }
      if (Number.isFinite(py) && py <= my) {
        issues.push({
          severity: 'warn',
          code: 'NECK_ABOVE_MOUTH',
          message: `headPivot.y (${py.toFixed(3)}) should sit below mouth.y (${my.toFixed(3)}).`,
          autoFixable: false,
        });
      }
    }
  } else if (!raw?.anchors) {
    issues.push({
      severity: 'error',
      code: 'MISSING_LANDMARKS',
      message: 'Manifest is missing `landmarks` (or `.livliv` `anchors`).',
      autoFixable: false,
    });
  }

  // Layer IDs, Stencil clipping, Crown-Weld, Anime passes & Z-order sanity
  const seenIds = new Set<string>();
  const scleraL = parts.find((p) => p?.role === 'eye_l_sclera' || p?.role === 'eye_l' || p?.role === 'eye_L');
  const scleraR = parts.find((p) => p?.role === 'eye_r_sclera' || p?.role === 'eye_r' || p?.role === 'eye_R');

  let hasEyeStencil = false;
  let hasClosedEyes = false;
  let hasSmileEyes = false;
  let hasSplitHairTips = false;
  let hasCrownWeld = false;
  const mouthRoles = new Set<string>();

  let backHairZ = -Infinity;
  let bodyZ = Infinity;
  let headBaseZ = -Infinity;
  let frontHairZ = Infinity;

  for (const p of parts) {
    const pid = String(p?.id || '');
    const role = String(p?.role || '');
    const z = asNum(p?.zIndex, NaN);

    if (pid) {
      if (seenIds.has(pid)) {
        issues.push({
          severity: 'error',
          code: 'DUPLICATE_PART_ID',
          partId: pid,
          message: `Duplicate layer id "${pid}".`,
          autoFixable: true,
        });
      }
      seenIds.add(pid);
    }

    if (role === 'eye_closed' || role === 'eye_closed_l' || role === 'eye_closed_r' || role === 'lid_L' || role === 'lid_R') {
      hasClosedEyes = true;
    }
    if (role === 'eye_smile_l' || role === 'eye_smile_r') hasSmileEyes = true;
    if (role.endsWith('_low')) hasSplitHairTips = true;
    if (role.startsWith('mouth')) mouthRoles.add(role);
    if (p?.crownWeld) hasCrownWeld = true;
    if (p?.clipBy || p?.clip) hasEyeStencil = true;

    if (role === 'back_hair' && Number.isFinite(z)) backHairZ = Math.max(backHairZ, z);
    if (role === 'body' && Number.isFinite(z)) bodyZ = Math.min(bodyZ, z);
    if (role === 'head_base' && Number.isFinite(z)) headBaseZ = Math.max(headBaseZ, z);
    if (role === 'front_hair' && Number.isFinite(z)) frontHairZ = Math.min(frontHairZ, z);

    // Check unbound eye pupils/highlights/starry layers
    if ((role === 'eye_l_pupil' || role === 'eye_l_highlight' || role === 'eye_l_starry') && scleraL && !p?.clipBy) {
      issues.push({
        severity: 'warn',
        code: 'UNBOUND_EYE_STENCIL',
        partId: pid,
        message: `Layer "${pid}" (${role}) is missing clipBy="${scleraL.id}" for crisp WebGL2 Stencil iris masking.`,
        autoFixable: true,
      });
    }
    if ((role === 'eye_r_pupil' || role === 'eye_r_highlight' || role === 'eye_r_starry') && scleraR && !p?.clipBy) {
      issues.push({
        severity: 'warn',
        code: 'UNBOUND_EYE_STENCIL',
        partId: pid,
        message: `Layer "${pid}" (${role}) is missing clipBy="${scleraR.id}" for crisp WebGL2 Stencil iris masking.`,
        autoFixable: true,
      });
    }

    // Check Crown-Weld lock on front hair
    if (role === 'front_hair' && !p?.crownWeld) {
      issues.push({
        severity: 'warn',
        code: 'MISSING_CROWN_WELD',
        partId: pid,
        message: `Front bangs layer "${pid}" should enable crownWeld: true to prevent scalp separation on head yaw.`,
        autoFixable: true,
      });
    }

    // Check anime thru-bangs passes
    if ((role === 'eyebrows' || role === 'brow_l' || role === 'brow_r') && p?.animePass !== 'brow_over_bangs') {
      issues.push({
        severity: 'info',
        code: 'MISSING_BROW_OVER_BANGS',
        partId: pid,
        message: `Eyebrow layer "${pid}" works best with animePass: "brow_over_bangs".`,
        autoFixable: true,
      });
    }
  }

  if (Number.isFinite(backHairZ) && Number.isFinite(bodyZ) && backHairZ >= bodyZ) {
    issues.push({
      severity: 'warn',
      code: 'Z_ORDER_BACK_HAIR_ABOVE_BODY',
      message: `back_hair zIndex (${backHairZ}) is >= body zIndex (${bodyZ}); back hair will render in front of shoulders.`,
      autoFixable: true,
    });
  }
  if (Number.isFinite(frontHairZ) && Number.isFinite(headBaseZ) && frontHairZ <= headBaseZ) {
    issues.push({
      severity: 'warn',
      code: 'Z_ORDER_BANGS_BELOW_FACE',
      message: `front_hair zIndex (${frontHairZ}) is <= head_base zIndex (${headBaseZ}); bangs will hide behind face skin.`,
      autoFixable: true,
    });
  }

  const softParts: any[] = Array.isArray(raw?.softParts)
    ? raw.softParts
    : Array.isArray(raw?.rig?.parts)
    ? raw.rig.parts
    : [];
  const hasSoftCheeks = softParts.some((sp) => sp?.kind === 'cheek');
  const hasSoftEars = softParts.some((sp) => sp?.kind === 'ear');
  const hasAnimePasses = Boolean(raw?.animePasses?.bangsShadow);
  const hasFiveVowels =
    mouthRoles.has('mouth') &&
    mouthRoles.has('mouth_open') &&
    (mouthRoles.has('mouth_a') || mouthRoles.has('mouth_i') || mouthRoles.has('mouth_o'));

  if (!hasSoftCheeks && lm) {
    issues.push({
      severity: 'info',
      code: 'NO_EXPLICIT_SOFT_CHEEKS',
      message: 'No explicit softParts cheeks declared (runtime auto-synthesizes defaults, or run autoRepair to bake tuned cheeks).',
      autoFixable: true,
    });
  }
  if (!hasAnimePasses && parts.some((p) => p?.role === 'front_hair') && parts.some((p) => p?.role === 'head_base')) {
    issues.push({
      severity: 'info',
      code: 'MISSING_ANIME_PASSES',
      message: 'Missing animePasses (bangs forehead cast shadow + brow-through-bangs).',
      autoFixable: true,
    });
  }

  let score = 100;
  for (const iss of issues) {
    if (iss.severity === 'error') score -= 22;
    else if (iss.severity === 'warn') score -= 8;
    else score -= 3;
  }
  score = Math.max(0, Math.min(100, score));

  const valid = !issues.some((i) => i.severity === 'error');
  return {
    valid,
    score,
    format,
    name,
    canvas: { width, height },
    layerCount: parts.length,
    capabilities: {
      hasEyeStencil,
      hasClosedEyes,
      hasSmileEyes,
      hasFiveVowels,
      hasSplitHairTips,
      hasCrownWeld,
      hasSoftCheeks,
      hasSoftEars,
      hasAnimePasses,
    },
    issues,
  };
}

/**
 * Deterministically repair common Live2D rig issues & apply targeted Agent patches,
 * returning the updated manifest alongside a field-level diff and before/after QA score.
 */
export function patchLive2DRig(
  raw: any,
  options: RigPatchOptions = {}
): {
  patched: any;
  diff: RigPatchDiffItem[];
  beforeScore: number;
  afterScore: number;
  afterReport: RigInspectionReport;
} {
  const beforeReport = inspectLive2DRig(raw);
  const patched = JSON.parse(JSON.stringify(raw ?? {}));
  const diff: RigPatchDiffItem[] = [];
  const autoRepair = options.autoRepair !== false;

  // 1. Apply explicit landmark overrides
  if (options.landmarkOverrides && patched.landmarks && typeof patched.landmarks === 'object') {
    for (const [k, v] of Object.entries(options.landmarkOverrides)) {
      diff.push({
        path: `landmarks.${k}`,
        before: patched.landmarks[k],
        after: v,
        reason: 'Applied explicit landmark calibration override.',
      });
      patched.landmarks[k] = v;
    }
  }

  // Fix swapped eyes if detected
  if (autoRepair && patched.landmarks?.leftEye && patched.landmarks?.rightEye) {
    if (patched.landmarks.leftEye.x >= patched.landmarks.rightEye.x) {
      const prevL = patched.landmarks.leftEye;
      const prevR = patched.landmarks.rightEye;
      patched.landmarks.leftEye = prevR;
      patched.landmarks.rightEye = prevL;
      diff.push({
        path: 'landmarks.leftEye/rightEye',
        before: { leftX: prevL.x, rightX: prevR.x },
        after: { leftX: prevR.x, rightX: prevL.x },
        reason: 'Swapped inverted left/right eye anchors.',
      });
    }
  }

  // 2. Patch parts array
  const parts: any[] = Array.isArray(patched.parts) ? patched.parts : [];
  const usedIds = new Set<string>();
  const scleraL = parts.find((p) => p?.role === 'eye_l_sclera' || p?.role === 'eye_l');
  const scleraR = parts.find((p) => p?.role === 'eye_r_sclera' || p?.role === 'eye_r');

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p || typeof p !== 'object') continue;

    // Deduplicate IDs
    if (autoRepair && typeof p.id === 'string' && usedIds.has(p.id)) {
      const oldId = p.id;
      let suffix = 2;
      while (usedIds.has(`${oldId}_${suffix}`)) suffix++;
      p.id = `${oldId}_${suffix}`;
      diff.push({
        path: `parts[${i}].id`,
        before: oldId,
        after: p.id,
        reason: 'Deduplicated colliding layer id.',
      });
    }
    if (typeof p.id === 'string') usedIds.add(p.id);

    // Explicit Z or opacity overrides
    if (options.partZOverrides && p.id in options.partZOverrides) {
      const nextZ = options.partZOverrides[p.id];
      diff.push({ path: `parts.${p.id}.zIndex`, before: p.zIndex, after: nextZ, reason: 'Explicit Z-order override.' });
      p.zIndex = nextZ;
    }
    if (options.partOpacityOverrides && p.id in options.partOpacityOverrides) {
      const nextOp = Math.max(0, Math.min(1, options.partOpacityOverrides[p.id]));
      diff.push({ path: `parts.${p.id}.opacity`, before: p.opacity, after: nextOp, reason: 'Explicit opacity override.' });
      p.opacity = nextOp;
    }

    if (!autoRepair) continue;

    const role = String(p.role || '');
    if ((role === 'eye_l_pupil' || role === 'eye_l_highlight' || role === 'eye_l_starry') && scleraL && !p.clipBy) {
      diff.push({
        path: `parts.${p.id}.clipBy`,
        before: undefined,
        after: scleraL.id,
        reason: 'Bound left iris/highlight to left sclera WebGL2 hardware stencil mask.',
      });
      p.clipBy = scleraL.id;
    }
    if ((role === 'eye_r_pupil' || role === 'eye_r_highlight' || role === 'eye_r_starry') && scleraR && !p.clipBy) {
      diff.push({
        path: `parts.${p.id}.clipBy`,
        before: undefined,
        after: scleraR.id,
        reason: 'Bound right iris/highlight to right sclera WebGL2 hardware stencil mask.',
      });
      p.clipBy = scleraR.id;
    }
    if (role === 'front_hair' && !p.crownWeld) {
      diff.push({
        path: `parts.${p.id}.crownWeld`,
        before: p.crownWeld,
        after: true,
        reason: 'Enabled Crown-Weld anti-hair-split temple lock on front bangs.',
      });
      p.crownWeld = true;
    }
    if ((role === 'eyebrows' || role === 'brow_l' || role === 'brow_r') && p.animePass !== 'brow_over_bangs') {
      diff.push({
        path: `parts.${p.id}.animePass`,
        before: p.animePass,
        after: 'brow_over_bangs',
        reason: 'Enabled translucent anime brow-through-bangs pass.',
      });
      p.animePass = 'brow_over_bangs';
    }
    if ((role === 'eye_closed_l' || role === 'eye_closed_r' || role === 'eye_smile_l' || role === 'eye_smile_r') && !p.animePass) {
      diff.push({
        path: `parts.${p.id}.animePass`,
        before: p.animePass,
        after: 'lash_over_bangs',
        reason: 'Enabled translucent lash-through-bangs pass.',
      });
      p.animePass = 'lash_over_bangs';
    }
  }

  // Fix inverted Z-order on back_hair / front_hair
  if (autoRepair && parts.length > 0) {
    const bodyPart = parts.find((p) => p?.role === 'body');
    const backHair = parts.find((p) => p?.role === 'back_hair');
    if (bodyPart && backHair && asNum(backHair.zIndex, 10) >= asNum(bodyPart.zIndex, 25)) {
      const nextZ = Math.max(1, asNum(bodyPart.zIndex, 25) - 10);
      diff.push({
        path: `parts.${backHair.id}.zIndex`,
        before: backHair.zIndex,
        after: nextZ,
        reason: 'Moved back_hair behind body torso.',
      });
      backHair.zIndex = nextZ;
    }
    const headBase = parts.find((p) => p?.role === 'head_base');
    const frontHair = parts.find((p) => p?.role === 'front_hair');
    if (headBase && frontHair && asNum(frontHair.zIndex, 70) <= asNum(headBase.zIndex, 40)) {
      const nextZ = asNum(headBase.zIndex, 40) + 30;
      diff.push({
        path: `parts.${frontHair.id}.zIndex`,
        before: frontHair.zIndex,
        after: nextZ,
        reason: 'Moved front_hair above face skin base.',
      });
      frontHair.zIndex = nextZ;
    }
  }

  // 3. Ensure animePasses defaults
  if (autoRepair && !patched.animePasses?.bangsShadow && parts.some((p) => p?.role === 'front_hair') && parts.some((p) => p?.role === 'head_base')) {
    const nextAnime = {
      bangsShadow: { sourcePartRole: 'front_hair', clipToPartRole: 'head_base', opacity: 0.18, tint: [0.24, 0.19, 0.42] },
      browThroughBangs: { opacity: 0.65 },
      lashThroughBangs: { opacity: 0.25 },
    };
    diff.push({
      path: 'animePasses',
      before: patched.animePasses,
      after: nextAnime,
      reason: 'Added anime bangs forehead shadow and thru-bangs defaults.',
    });
    patched.animePasses = nextAnime;
  }

  // 4. Bake tuned SoftParts cheeks / ears from landmarks
  const lm = patched.landmarks;
  if (lm && (options.addSoftCheeks || (autoRepair && !Array.isArray(patched.softParts)))) {
    const existing: any[] = Array.isArray(patched.softParts) ? patched.softParts : [];
    const hasCheek = existing.some((sp) => sp?.kind === 'cheek');
    if (!hasCheek && lm.leftCheek && lm.rightCheek && lm.faceRadius) {
      const rx = Math.max(0.025, Math.min(0.08, lm.faceRadius.rx * 0.45));
      const ry = Math.max(0.024, Math.min(0.075, lm.faceRadius.ry * 0.48));
      const cutTopY = Math.max(
        asNum(lm.leftEye?.y, 0.25) + asNum(lm.leftEye?.h, 0.03) * 0.55,
        asNum(lm.rightEye?.y, 0.25) + asNum(lm.rightEye?.h, 0.03) * 0.55
      );
      const midX = asNum(lm.headCenter?.x, 0.5);
      const bakedCheeks = [
        {
          id: 'baked_cheek_l',
          kind: 'cheek',
          center: { x: lm.leftCheek.x, y: lm.leftCheek.y + ry * 0.06 },
          radius: { rx, ry },
          core: 0.38,
          reach: Number((rx * 0.36).toFixed(4)),
          inward: 0.44,
          press: 0.5,
          squish: 0.48,
          hz: 5.4,
          damp: 0.27,
          cutTopY: Number(cutTopY.toFixed(4)),
          cutInnerX: Number((midX - lm.faceRadius.rx * 0.14).toFixed(4)),
        },
        {
          id: 'baked_cheek_r',
          kind: 'cheek',
          center: { x: lm.rightCheek.x, y: lm.rightCheek.y + ry * 0.06 },
          radius: { rx, ry },
          core: 0.38,
          reach: Number((rx * 0.36).toFixed(4)),
          inward: 0.44,
          press: 0.5,
          squish: 0.48,
          hz: 5.4,
          damp: 0.27,
          cutTopY: Number(cutTopY.toFixed(4)),
          cutInnerX: Number((midX + lm.faceRadius.rx * 0.14).toFixed(4)),
        },
      ];
      patched.softParts = [...existing, ...bakedCheeks];
      diff.push({
        path: 'softParts',
        before: existing.length,
        after: patched.softParts.length,
        reason: 'Baked landmark-calibrated squishy cheek SoftParts with eye/nose cut guards.',
      });
    }
  }

  if (lm && options.addSoftEars) {
    const existing: any[] = Array.isArray(patched.softParts) ? patched.softParts : [];
    if (!existing.some((sp) => sp?.kind === 'ear') && lm.headCenter && lm.faceRadius) {
      const hc = lm.headCenter;
      const rx = lm.faceRadius.rx;
      const ry = lm.faceRadius.ry;
      const rootY = Math.max(0.05, asNum(lm.bangsRoot?.y, hc.y - ry) + ry * 0.2);
      const tipY = Math.max(0.01, rootY - ry * 0.65);
      const bakedEars = [
        {
          id: 'baked_ear_l',
          kind: 'ear',
          root: { x: Number((hc.x - rx * 0.72).toFixed(4)), y: Number(rootY.toFixed(4)) },
          tip: { x: Number((hc.x - rx * 1.15).toFixed(4)), y: Number(tipY.toFixed(4)) },
          width: [Number((rx * 0.38).toFixed(4)), Number((rx * 0.22).toFixed(4))],
          twitchDeg: 6.8,
          twitchEverySec: [4.5, 9.0],
        },
        {
          id: 'baked_ear_r',
          kind: 'ear',
          root: { x: Number((hc.x + rx * 0.72).toFixed(4)), y: Number(rootY.toFixed(4)) },
          tip: { x: Number((hc.x + rx * 1.15).toFixed(4)), y: Number(tipY.toFixed(4)) },
          width: [Number((rx * 0.38).toFixed(4)), Number((rx * 0.22).toFixed(4))],
          twitchDeg: 6.8,
          twitchEverySec: [4.5, 9.0],
        },
      ];
      patched.softParts = [...existing, ...bakedEars];
      diff.push({
        path: 'softParts(ears)',
        before: existing.length,
        after: patched.softParts.length,
        reason: 'Added landmark-calibrated twitching animal-ear SoftParts.',
      });
    }
  }

  const afterReport = inspectLive2DRig(patched);
  return {
    patched,
    diff,
    beforeScore: beforeReport.score,
    afterScore: afterReport.score,
    afterReport,
  };
}
