/**
 * Universal Live2D Archive Importer & Exporter
 *
 * Interoperates seamlessly across ALL 3 ecosystems:
 * 1. Mixel Toolbox native `.mixel2d.zip` (`mixel.live2d.rig.v1`)
 * 2. KomaRig `.zip` (`komarig/v1` single & `komarig-history/v1` batch backup — adapted from haskaomni/koma-rig, MIT)
 * 3. LangCore `rig.json` + parts folder/ZIP (`Misakago/langcore-live2d-studio`, MIT)
 */

import JSZip from 'jszip';
import { DEFAULT_LANDMARKS, PART_ROLE_META } from './presets';
import type {
  AvatarLandmarks,
  AvatarModel,
  PartRole,
  Point2D,
  RectNorm,
  RigPart,
  SoftPartDef,
} from './types';

const VALID_ROLES = new Set<PartRole>(Object.keys(PART_ROLE_META) as PartRole[]);

async function fetchBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch part asset (${res.status})`);
  return res.blob();
}

function sanitizeFileSegment(name: string, fallback: string): string {
  const cleaned = (name || '')
    .trim()
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function asNumber(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function normalizePoint(raw: any, fallback: Point2D): Point2D {
  return { x: asNumber(raw?.x, fallback.x), y: asNumber(raw?.y, fallback.y) };
}

function normalizeRect(raw: any, fallback: RectNorm): RectNorm {
  return {
    x: asNumber(raw?.x, fallback.x),
    y: asNumber(raw?.y, fallback.y),
    w: asNumber(raw?.w, fallback.w),
    h: asNumber(raw?.h, fallback.h),
  };
}

export function normalizeLandmarks(raw: any): AvatarLandmarks {
  const d = DEFAULT_LANDMARKS;
  return {
    headPivot: normalizePoint(raw?.headPivot, d.headPivot),
    headCenter: normalizePoint(raw?.headCenter, d.headCenter),
    faceRadius: {
      rx: asNumber(raw?.faceRadius?.rx, d.faceRadius.rx),
      ry: asNumber(raw?.faceRadius?.ry, d.faceRadius.ry),
    },
    leftEye: normalizeRect(raw?.leftEye, d.leftEye),
    rightEye: normalizeRect(raw?.rightEye, d.rightEye),
    mouth: normalizeRect(raw?.mouth, d.mouth),
    leftBrow: {
      x: asNumber(raw?.leftBrow?.x, d.leftBrow.x),
      y: asNumber(raw?.leftBrow?.y, d.leftBrow.y),
      w: asNumber(raw?.leftBrow?.w, d.leftBrow.w),
    },
    rightBrow: {
      x: asNumber(raw?.rightBrow?.x, d.rightBrow.x),
      y: asNumber(raw?.rightBrow?.y, d.rightBrow.y),
      w: asNumber(raw?.rightBrow?.w, d.rightBrow.w),
    },
    leftCheek: normalizePoint(raw?.leftCheek, d.leftCheek),
    rightCheek: normalizePoint(raw?.rightCheek, d.rightCheek),
    bustCenter: normalizeRect(raw?.bustCenter, d.bustCenter),
    hairRootL: normalizePoint(raw?.hairRootL, d.hairRootL),
    hairRootR: normalizePoint(raw?.hairRootR, d.hairRootR),
    bangsRoot: normalizePoint(raw?.bangsRoot, d.bangsRoot),
    ...(raw?.nose ? { nose: normalizePoint(raw.nose, d.headCenter) } : {}),
    ...(raw?.shoulderL ? { shoulderL: normalizePoint(raw.shoulderL, { x: 0.38, y: 0.56 }) } : {}),
    ...(raw?.shoulderR ? { shoulderR: normalizePoint(raw.shoulderR, { x: 0.62, y: 0.56 }) } : {}),
  };
}

function normalizeRole(raw: unknown): PartRole {
  return typeof raw === 'string' && VALID_ROLES.has(raw as PartRole)
    ? (raw as PartRole)
    : 'custom';
}

/** Infer semantic PartRole from LangCore & LobeHub part IDs (e.g., `eye_L_iris` -> `eye_l_pupil`, `twintail_l_low` -> `twin_tail_l_low`) */
export function inferRoleFromLangCoreId(id: string): PartRole {
  const s = id.toLowerCase();
  if (s === 'back_hair_low' || s.includes('hair_back_low')) return 'back_hair_low';
  if (s === 'hair_back' || s.includes('back_hair')) return 'back_hair';
  if (s === 'hair_bangs' || s.includes('front_hair')) return 'front_hair';
  if (s === 'twintail_l_low' || s === 'twin_tail_l_low') return 'twin_tail_l_low';
  if (s === 'twintail_r_low' || s === 'twin_tail_r_low') return 'twin_tail_r_low';
  if (s === 'twintail_l' || s === 'twin_tail_l') return 'twin_tail_l';
  if (s === 'twintail_r' || s === 'twin_tail_r') return 'twin_tail_r';
  if (s.includes('hair_side_l')) return 'side_hair_l';
  if (s.includes('hair_side_r')) return 'side_hair_r';
  if (s.includes('ahoge')) return 'ahoge';
  if (s === 'face' || s === 'face_base' || s === 'head_base') return 'head_base';
  if (s === 'ear_l') return 'ear_l';
  if (s === 'ear_r') return 'ear_r';
  if (s === 'nose') return 'nose';
  if (s === 'neck') return 'neck';
  if (s === 'neck_shadow') return 'neck_shadow';
  if (s === 'cheek_blush') return 'cheek_blush';
  if (s === 'eye_l_sclera') return 'eye_l_sclera';
  if (s === 'eye_r_sclera') return 'eye_r_sclera';
  if (s === 'eye_l_iris') return 'eye_l_pupil';
  if (s === 'eye_r_iris') return 'eye_r_pupil';
  if (s.includes('eye_l_highlight')) return 'eye_l_highlight';
  if (s.includes('eye_r_highlight')) return 'eye_r_highlight';
  if (s === 'eye_l_starry') return 'eye_l_starry';
  if (s === 'eye_r_starry') return 'eye_r_starry';
  if (s === 'eye_l_lashes' || s === 'eye_l_lashes_upper') return 'eye_l_lashes_upper';
  if (s === 'eye_r_lashes' || s === 'eye_r_lashes_upper') return 'eye_r_lashes_upper';
  if (s === 'eye_l_lashes_lower') return 'eye_l_lashes_lower';
  if (s === 'eye_r_lashes_lower') return 'eye_r_lashes_lower';
  if (s === 'eye_l_crease') return 'eye_l_crease';
  if (s === 'eye_r_crease') return 'eye_r_crease';
  if (s === 'eye_l_closed') return 'eye_closed_l';
  if (s === 'eye_r_closed') return 'eye_closed_r';
  if (s === 'eye_l_smile') return 'eye_smile_l';
  if (s === 'eye_r_smile') return 'eye_smile_r';
  if (s === 'brow_l') return 'brow_l';
  if (s === 'brow_r') return 'brow_r';
  if (s === 'mouth' || s === 'mouth_closed') return 'mouth';
  if (s === 'mouth_open') return 'mouth_open';
  if (s === 'mouth_a') return 'mouth_a';
  if (s === 'mouth_i') return 'mouth_i';
  if (s === 'mouth_o') return 'mouth_o';
  if (s === 'mouth_smile') return 'mouth_smile';
  if (s === 'mouth_cavity') return 'mouth_cavity';
  if (s === 'mouth_tongue') return 'mouth_tongue';
  if (s === 'mouth_teeth') return 'mouth_teeth';
  if (s === 'mouth_lip_open') return 'mouth_lip_open';
  if (s === 'mouth_pout') return 'mouth_pout';
  if (s.includes('skirt')) return 'skirt_front';
  if (s.includes('ribbon') || s.includes('bow')) return 'ribbon';
  if (s.includes('body') || s.includes('torso') || s.includes('jacket') || s.includes('shirt')) return 'body';
  if (s.includes('arm_l')) return 'arm_l';
  if (s.includes('arm_r')) return 'arm_r';
  return 'custom';
}

/**
 * Convert a LangCore `rig.json` manifest (pixel coordinates + 47 parts) into a unified AvatarModel.
 */
export function convertLangCoreManifestToModel(
  raw: any,
  resolveUrl: (src: string) => string,
  fallbackName = 'LangCore Imported Rig'
): AvatarModel {
  const W = Math.max(64, asNumber(raw?.canvasWidth, 1024));
  const H = Math.max(64, asNumber(raw?.canvasHeight, 1365));

  const nx = (px: number, fb: number) => (Number.isFinite(px) ? px / W : fb);
  const ny = (py: number, fb: number) => (Number.isFinite(py) ? py / H : fb);

  const eyeL = Array.isArray(raw?.eyeLCenter)
    ? { x: nx(raw.eyeLCenter[0], 0.44), y: ny(raw.eyeLCenter[1], 0.25), w: 0.08, h: 0.05 }
    : DEFAULT_LANDMARKS.leftEye;
  const eyeR = Array.isArray(raw?.eyeRCenter)
    ? { x: nx(raw.eyeRCenter[0], 0.56), y: ny(raw.eyeRCenter[1], 0.25), w: 0.08, h: 0.05 }
    : DEFAULT_LANDMARKS.rightEye;
  const headPivot = Array.isArray(raw?.headPivot)
    ? { x: nx(raw.headPivot[0], 0.5), y: ny(raw.headPivot[1], 0.34) }
    : DEFAULT_LANDMARKS.headPivot;
  const mouthCenter = Array.isArray(raw?.mouthCenter)
    ? { x: nx(raw.mouthCenter[0], 0.5), y: ny(raw.mouthCenter[1], 0.3), w: 0.06, h: 0.035 }
    : DEFAULT_LANDMARKS.mouth;

  const eyeDist = Math.max(0.06, Math.abs(eyeR.x - eyeL.x));
  const headCenter = { x: (eyeL.x + eyeR.x) * 0.5, y: (eyeL.y + mouthCenter.y) * 0.5 };
  const rx = Math.max(0.08, eyeDist * 1.15);
  const ry = Math.max(0.09, Math.abs(headPivot.y - eyeL.y) * 1.2);

  const landmarks: AvatarLandmarks = {
    headPivot,
    headCenter,
    faceRadius: { rx, ry },
    leftEye: eyeL,
    rightEye: eyeR,
    mouth: mouthCenter,
    leftBrow: { x: eyeL.x, y: eyeL.y - ry * 0.24, w: eyeL.w },
    rightBrow: { x: eyeR.x, y: eyeR.y - ry * 0.24, w: eyeR.w },
    leftCheek: { x: eyeL.x - eyeL.w * 0.2, y: eyeL.y + ry * 0.28 },
    rightCheek: { x: eyeR.x + eyeR.w * 0.2, y: eyeR.y + ry * 0.28 },
    bustCenter: { x: headCenter.x, y: Math.min(0.85, headPivot.y + ry * 1.25), w: rx * 2.1, h: ry * 1.2 },
    hairRootL: { x: headCenter.x - rx * 0.95, y: headCenter.y - ry * 0.7 },
    hairRootR: { x: headCenter.x + rx * 0.95, y: headCenter.y - ry * 0.7 },
    bangsRoot: { x: headCenter.x, y: headCenter.y - ry * 0.85 },
  };

  const parts: RigPart[] = (Array.isArray(raw?.parts) ? raw.parts : []).map((p: any, i: number) => {
    const id = String(p?.id || `lc_part_${i}`);
    const role = inferRoleFromLangCoreId(id);
    const meta = PART_ROLE_META[role];
    const b = p?.bounds;
    const bounds: RectNorm =
      b && Number.isFinite(b.w) && b.w > 0
        ? { x: b.x / W, y: b.y / H, w: b.w / W, h: b.h / H }
        : { x: 0, y: 0, w: 1, h: 1 };
    const pivot: Point2D = Array.isArray(p?.pivot)
      ? { x: nx(p.pivot[0], 0.5), y: ny(p.pivot[1], 0.5) }
      : headCenter;
    return {
      id,
      name: String(p?.nameZh || p?.name || id),
      role,
      imageUrl: resolveUrl(String(p?.src || '')),
      zIndex: asNumber(p?.zIndex, i),
      visible: typeof p?.visible === 'boolean' ? p.visible : true,
      opacity: asNumber(p?.opacity, 1),
      depth: meta.defaultDepth,
      pivot,
      bounds,
      meshCols: Math.max(4, Math.min(28, Math.round(asNumber(p?.meshCols, 12)))),
      meshRows: Math.max(4, Math.min(28, Math.round(asNumber(p?.meshRows, 12)))),
      physicsWeight: meta.defaultPhysics,
      followHead: p?.group === 'body' ? 0.06 : meta.defaultFollowHead,
      source: 'imported',
      clipBy: typeof p?.clipBy === 'string' ? p.clipBy : undefined,
      crownWeld: role === 'front_hair',
    };
  });

  return {
    id: `lc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(raw?.modelName || fallbackName),
    sourceImageUrl: parts.find((p) => p.role === 'body')?.imageUrl || parts[0]?.imageUrl || '',
    width: W,
    height: H,
    parts,
    landmarks,
    createdWith: 'imported',
    createdAt: Date.now(),
    tier: parts.length >= 24 ? 'pro' : 'standard',
    modelNote: `Imported from LangCore rig.json (${parts.length} layers)`,
  };
}

/**
 * Convert a LobeHub `manifest.json` (`lobehub-live2d-studio/parts@1`) into a unified AvatarModel.
 */
export function convertLobeHubManifestToModel(
  raw: any,
  assetsByFile: Map<string, { url: string; width: number; height: number }>,
  fallbackName = 'LobeHub Imported Rig'
): AvatarModel {
  const W = Math.max(64, asNumber(raw?.canvas?.width, 1664));
  const H = Math.max(64, asNumber(raw?.canvas?.height, 2432));
  const L = raw?.layout || {};

  const faceBox = L.face && Number.isFinite(L.face.w)
    ? { x: L.face.x / W, y: L.face.y / H, w: L.face.w / W, h: L.face.h / H }
    : { x: 0.36, y: 0.16, w: 0.28, h: 0.2 };
  const headCenter = {
    x: Number.isFinite(L.axisX) ? L.axisX / W : faceBox.x + faceBox.w * 0.5,
    y: faceBox.y + faceBox.h * 0.52,
  };
  const headPivot = {
    x: headCenter.x,
    y: Number.isFinite(L.neckY) ? L.neckY / H : faceBox.y + faceBox.h * 1.02,
  };
  const rx = Math.max(0.08, faceBox.w * 0.52);
  const ry = Math.max(0.08, faceBox.h * 0.54);

  const eyeL = L.eyeL && Number.isFinite(L.eyeL.w)
    ? { x: (L.eyeL.x + L.eyeL.w * 0.5) / W, y: (L.eyeL.y + L.eyeL.h * 0.5) / H, w: L.eyeL.w / W, h: L.eyeL.h / H }
    : DEFAULT_LANDMARKS.leftEye;
  const eyeR = L.eyeR && Number.isFinite(L.eyeR.w)
    ? { x: (L.eyeR.x + L.eyeR.w * 0.5) / W, y: (L.eyeR.y + L.eyeR.h * 0.5) / H, w: L.eyeR.w / W, h: L.eyeR.h / H }
    : DEFAULT_LANDMARKS.rightEye;
  const mouth = L.mouth && Number.isFinite(L.mouth.w)
    ? { x: (L.mouth.x + L.mouth.w * 0.5) / W, y: (L.mouth.y + L.mouth.h * 0.5) / H, w: L.mouth.w / W, h: Math.max(0.014, L.mouth.h / H) }
    : DEFAULT_LANDMARKS.mouth;

  const rawParts: any[] = Array.isArray(raw?.parts) ? raw.parts : [];
  const findArmPivot = (id: string, fallback: Point2D): Point2D => {
    const p = rawParts.find((item) => String(item?.id || '').toLowerCase() === id);
    if (Array.isArray(p?.pivot) && p.pivot.length >= 2) {
      return { x: asNumber(p.pivot[0], fallback.x * W) / W, y: asNumber(p.pivot[1], fallback.y * H) / H };
    }
    return fallback;
  };

  const landmarks: AvatarLandmarks = {
    headPivot,
    headCenter,
    faceRadius: { rx, ry },
    leftEye: eyeL,
    rightEye: eyeR,
    mouth,
    leftBrow: { x: eyeL.x, y: eyeL.y - eyeL.h * 0.72, w: eyeL.w },
    rightBrow: { x: eyeR.x, y: eyeR.y - eyeR.h * 0.72, w: eyeR.w },
    leftCheek: { x: eyeL.x - eyeL.w * 0.12, y: eyeL.y + eyeL.h * 0.85 },
    rightCheek: { x: eyeR.x + eyeR.w * 0.12, y: eyeR.y + eyeR.h * 0.85 },
    bustCenter: { x: headCenter.x, y: Math.min(0.84, headPivot.y + ry * 1.15), w: rx * 1.9, h: ry * 1.1 },
    hairRootL: { x: Math.max(0.08, headCenter.x - rx * 1.05), y: Math.max(0.04, faceBox.y - ry * 0.35) },
    hairRootR: { x: Math.min(0.92, headCenter.x + rx * 1.05), y: Math.max(0.04, faceBox.y - ry * 0.35) },
    bangsRoot: { x: headCenter.x, y: Math.max(0.02, faceBox.y - ry * 0.55) },
    shoulderL: findArmPivot('arm_l', { x: headCenter.x - rx * 1.1, y: headPivot.y + 0.04 }),
    shoulderR: findArmPivot('arm_r', { x: headCenter.x + rx * 1.1, y: headPivot.y + 0.04 }),
  };

  const hasScleraL = rawParts.some((p) => String(p?.id || '').toLowerCase() === 'eye_l_sclera');
  const hasScleraR = rawParts.some((p) => String(p?.id || '').toLowerCase() === 'eye_r_sclera');

  const parts: RigPart[] = [];
  for (let i = 0; i < rawParts.length; i++) {
    const p = rawParts[i];
    const id = String(p?.id || `lh_part_${i}`);
    const fileKey = String(p?.file || '');
    const asset = assetsByFile.get(fileKey);
    if (!asset) continue;

    const role = inferRoleFromLangCoreId(id);
    const meta = PART_ROLE_META[role];
    const px = asNumber(p?.x, 0);
    const py = asNumber(p?.y, 0);
    const bounds: RectNorm = {
      x: px / W,
      y: py / H,
      w: Math.max(1, asset.width) / W,
      h: Math.max(1, asset.height) / H,
    };

    let pivot: Point2D = headCenter;
    if (Array.isArray(p?.pivot) && p.pivot.length >= 2) {
      pivot = { x: p.pivot[0] / W, y: p.pivot[1] / H };
    } else if (role === 'twin_tail_l' || role === 'twin_tail_l_low') {
      pivot = landmarks.hairRootL;
    } else if (role === 'twin_tail_r' || role === 'twin_tail_r_low') {
      pivot = landmarks.hairRootR;
    } else if (role === 'front_hair' || role === 'back_hair' || role === 'back_hair_low') {
      pivot = landmarks.bangsRoot;
    } else if (role === 'body' || role === 'skirt_front') {
      pivot = headPivot;
    }

    let clipBy: string | undefined;
    if ((role === 'eye_l_pupil' || role === 'eye_l_highlight') && hasScleraL) clipBy = 'eye_l_sclera';
    if ((role === 'eye_r_pupil' || role === 'eye_r_highlight') && hasScleraR) clipBy = 'eye_r_sclera';

    const rawZ = asNumber(p?.z, i + 1);
    parts.push({
      id,
      name: String(p?.name || p?.nameZh || id),
      role,
      imageUrl: asset.url,
      zIndex: rawZ * 10,
      visible: true,
      opacity: 1,
      depth: meta.defaultDepth,
      pivot,
      bounds,
      meshCols: role === 'body' || role === 'front_hair' || role === 'back_hair' ? 16 : 12,
      meshRows: role === 'body' || role === 'twin_tail_l_low' || role === 'twin_tail_r_low' ? 18 : 12,
      physicsWeight: meta.defaultPhysics,
      followHead: p?.group === 'body' || p?.group === 'accessory' ? 0.04 : meta.defaultFollowHead,
      source: 'imported',
      ...(clipBy ? { clipBy } : {}),
      crownWeld: role === 'front_hair',
      ...(role === 'eye_l_lashes_upper' || role === 'eye_r_lashes_upper' ? { animePass: 'lash_over_bangs' as const } : {}),
      ...(role === 'brow_l' || role === 'brow_r' ? { animePass: 'brow_over_bangs' as const } : {}),
    });
  }

  return {
    id: `lh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: fallbackName,
    subtitle: `${parts.length} layers · LobeHub 2K Import`,
    sourceImageUrl: parts.find((p) => p.role === 'body')?.imageUrl || parts[0]?.imageUrl || '',
    width: W,
    height: H,
    parts,
    landmarks,
    createdWith: 'imported',
    createdAt: Date.now(),
    tier: parts.length >= 24 ? 'pro' : 'standard',
    animePasses: {
      bangsShadow: { sourcePartRole: 'front_hair', clipToPartRole: 'head_base', opacity: 0.22, tint: [0.24, 0.19, 0.42] },
      browThroughBangs: { opacity: 0.65 },
      lashThroughBangs: { opacity: 0.26 },
    },
    modelNote: `Imported from LobeHub manifest.json (${parts.length} layers, ${W}×${H})`,
  };
}

/**
 * Read-only converter for LivLiv model packages (`.livliv` / `livliv-model` v4 & `livemaker-puppet` v3)
 * into Mixel's unified WebGL2 AvatarModel schema — preserving layers, eye stencil clipping,
 * multi-viseme mouths, and format 4.3 soft parts (cheeks & animal ears)!
 */
export function convertLivLivModelToAvatarModel(
  raw: any,
  resolveTextureUrl: (texPath: string) => string,
  fallbackName = 'LivLiv Import'
): AvatarModel {
  const W = Math.max(64, Math.round(asNumber(raw?.canvas?.[0], 1024)));
  const H = Math.max(64, Math.round(asNumber(raw?.canvas?.[1], 1536)));
  const a = raw?.anchors || {};
  const head = a.head || {};
  const cx = asNumber(head.cx, W * 0.5) / W;
  const cy = asNumber(head.cy, H * 0.28) / H;
  const rx = Math.max(0.05, asNumber(head.rx, W * 0.14) / W);
  const ry = Math.max(0.05, asNumber(head.ry, H * 0.12) / H);
  const neckY = asNumber(a.neck_y, (cy + ry * 1.05) * H) / H;
  const hairRootY = asNumber(a.hair_root_y, Math.max(0.02, cy - ry * 1.15) * H) / H;

  const boxToRect = (box: unknown, fallback: RectNorm): RectNorm => {
    if (!Array.isArray(box) || box.length < 4) return fallback;
    const x = asNumber(box[0], fallback.x * W);
    const y = asNumber(box[1], fallback.y * H);
    const w = Math.max(2, asNumber(box[2], fallback.w * W));
    const h = Math.max(2, asNumber(box[3], fallback.h * H));
    return { x: (x + w * 0.5) / W, y: (y + h * 0.5) / H, w: w / W, h: h / H };
  };

  const eyesArr = Array.isArray(a.eyes) ? a.eyes : [];
  const leftEye = boxToRect(eyesArr[0], { x: cx - rx * 0.42, y: cy, w: rx * 0.42, h: ry * 0.25 });
  const rightEye = boxToRect(eyesArr[1], { x: cx + rx * 0.42, y: cy, w: rx * 0.42, h: ry * 0.25 });

  const browsArr = Array.isArray(a.brows) ? a.brows : [];
  const leftBrowR = boxToRect(browsArr[0], {
    x: leftEye.x,
    y: leftEye.y - leftEye.h * 0.85,
    w: leftEye.w,
    h: leftEye.h * 0.35,
  });
  const rightBrowR = boxToRect(browsArr[1], {
    x: rightEye.x,
    y: rightEye.y - rightEye.h * 0.85,
    w: rightEye.w,
    h: rightEye.h * 0.35,
  });

  const mouthLayer = (Array.isArray(raw?.layers) ? raw.layers : []).find((l: any) => l?.role === 'mouth');
  const mouth: RectNorm = mouthLayer
    ? {
        x: (asNumber(mouthLayer.x, cx * W) + asNumber(mouthLayer.w, rx * 0.4 * W) * 0.5) / W,
        y: (asNumber(mouthLayer.y, (cy + ry * 0.48) * H) + asNumber(mouthLayer.h, ry * 0.18 * H) * 0.5) / H,
        w: Math.max(0.025, asNumber(mouthLayer.w, rx * 0.4 * W) / W),
        h: Math.max(0.015, asNumber(mouthLayer.h, ry * 0.18 * H) / H),
      }
    : { x: cx, y: cy + ry * 0.48, w: rx * 0.4, h: ry * 0.18 };

  const landmarks: AvatarLandmarks = {
    headPivot: { x: cx, y: neckY },
    headCenter: { x: cx, y: cy },
    faceRadius: { rx, ry },
    leftEye,
    rightEye,
    mouth,
    leftBrow: { x: leftBrowR.x, y: leftBrowR.y, w: leftBrowR.w },
    rightBrow: { x: rightBrowR.x, y: rightBrowR.y, w: rightBrowR.w },
    leftCheek: { x: cx - rx * 0.52, y: cy + ry * 0.32 },
    rightCheek: { x: cx + rx * 0.52, y: cy + ry * 0.32 },
    bustCenter: a.chest
      ? {
          x: asNumber(a.chest.cx, cx * W) / W,
          y: asNumber(a.chest.cy, Math.min(0.85, neckY + ry * 1.15) * H) / H,
          w: (asNumber(a.chest.rx, rx * 0.9 * W) * 2) / W,
          h: (asNumber(a.chest.ry, ry * 0.6 * H) * 2) / H,
        }
      : { x: cx, y: Math.min(0.85, neckY + ry * 1.15), w: rx * 1.8, h: ry * 1.1 },
    hairRootL: { x: Math.max(0.08, cx - rx * 1.05), y: Math.max(0.03, hairRootY + ry * 0.15) },
    hairRootR: { x: Math.min(0.92, cx + rx * 1.05), y: Math.max(0.03, hairRootY + ry * 0.15) },
    bangsRoot: { x: cx, y: Math.max(0.02, hairRootY) },
  };

  // Map format 4.3 soft parts (cheeks & upright ears) cleanly onto Mixel SoftPartDef
  const softParts: SoftPartDef[] = [];
  if (Array.isArray(raw?.rig?.parts)) {
    for (const sp of raw.rig.parts) {
      if (sp?.kind === 'cheek' && Array.isArray(sp.center) && Array.isArray(sp.radius)) {
        softParts.push({
          id: String(sp.id || `ll_cheek_${softParts.length}`),
          kind: 'cheek',
          center: { x: asNumber(sp.center[0], cx * W) / W, y: asNumber(sp.center[1], cy * H) / H },
          radius: {
            rx: Math.max(0.015, asNumber(sp.radius[0], 50) / W),
            ry: Math.max(0.015, asNumber(sp.radius[1], 50) / H),
          },
          core: asNumber(sp.core, 0.4),
          reach: asNumber(sp.reach, 16) / W,
          inward: asNumber(sp.inward, 0.4),
          press: asNumber(sp.press, 0.45),
          squish: asNumber(sp.squish, 0.5),
          hz: asNumber(sp.hz, 5),
          damp: asNumber(sp.damp, 0.3),
        });
      } else if (sp?.kind === 'ear' && Array.isArray(sp.spine) && sp.spine.length >= 2 && Array.isArray(sp.width)) {
        const rootPt = sp.spine[0];
        const tipPt = sp.spine[sp.spine.length - 1];
        softParts.push({
          id: String(sp.id || `ll_ear_${softParts.length}`),
          kind: 'ear',
          root: { x: asNumber(rootPt[0], cx * W) / W, y: asNumber(rootPt[1], hairRootY * H) / H },
          tip: { x: asNumber(tipPt[0], cx * W) / W, y: asNumber(tipPt[1], Math.max(0, hairRootY * H - 80)) / H },
          width: [asNumber(sp.width[0], 40) / W, asNumber(sp.width[1], 24) / W],
          feather: asNumber(sp.feather, 0.35),
          bend: asNumber(sp.bend, 0.72),
          hz: asNumber(sp.hz, 5),
          damp: asNumber(sp.damp, 0.5),
          drive: asNumber(sp.drive, 4),
          maxAngleDeg: asNumber(sp.max_angle, 12),
          twitchDeg: asNumber(sp.twitch, 7),
        });
      }
    }
  }

  const rawLayers: any[] = Array.isArray(raw?.layers) ? raw.layers : [];
  const SKIP_ROLES = new Set(['expr', 'expr_brows', 'hole', 'edge', 'edge_wide']);

  const mapLayerRole = (l: any): PartRole => {
    const r = String(l?.role || '');
    const id = String(l?.id || '').toLowerCase();
    const g = String(l?.group || '');
    if (r === 'eye_L') return 'eye_l_sclera';
    if (r === 'eye_R') return 'eye_r_sclera';
    if (r === 'lid_L') return 'eye_closed_l';
    if (r === 'lid_R') return 'eye_closed_r';
    if (r === 'iris_L') return 'eye_l_pupil';
    if (r === 'iris_R') return 'eye_r_pupil';
    if (r === 'shine_L') return 'eye_l_highlight';
    if (r === 'shine_R') return 'eye_r_highlight';
    if (r === 'mouth') return 'mouth';
    if (r === 'blush') return 'cheek_blush';
    if (r === 'neck_shadow') return 'neck_shadow';
    if (id === 'face') return 'head_base';
    if (id === 'brows') return 'eyebrows';
    if (id.includes('ahoge')) return 'ahoge';
    if (id.includes('tail_l')) return 'twin_tail_l';
    if (id.includes('tail_r')) return 'twin_tail_r';
    if (g === 'hair_front') return 'front_hair';
    if (g === 'hair_back' || g === 'hair_inner') return 'back_hair';
    if (g === 'hair_side') return asNumber(l?.x, 0) + asNumber(l?.w, 0) * 0.5 < W * 0.5 ? 'side_hair_l' : 'side_hair_r';
    if (g === 'body') return 'body';
    return 'custom';
  };

  const parts: RigPart[] = [];
  let zCursor = 10;

  for (let i = 0; i < rawLayers.length; i++) {
    const l = rawLayers[i];
    if (!l || SKIP_ROLES.has(String(l.role || ''))) continue;

    const id = String(l.id || `ll_${i}`);
    const role = mapLayerRole(l);
    const meta = PART_ROLE_META[role];
    const bounds: RectNorm = {
      x: asNumber(l.x, 0) / W,
      y: asNumber(l.y, 0) / H,
      w: Math.max(1, asNumber(l.w, W)) / W,
      h: Math.max(1, asNumber(l.h, H)) / H,
    };
    const pivot: Point2D =
      Array.isArray(l.pivot) && l.pivot.length >= 2
        ? { x: asNumber(l.pivot[0], cx * W) / W, y: asNumber(l.pivot[1], cy * H) / H }
        : role === 'front_hair' || role === 'back_hair'
        ? landmarks.bangsRoot
        : role === 'body'
        ? landmarks.headPivot
        : landmarks.headCenter;

    const tex = typeof l.texture === 'string' ? resolveTextureUrl(l.texture) : '';
    const zVal = zCursor;
    zCursor += 2;

    if (role === 'mouth' && Array.isArray(l.frames) && l.frames.length > 0) {
      const visemes: string[] = Array.isArray(l.visemes) ? l.visemes : ['closed', 'half', 'open'];
      const emitted = new Set<PartRole>();
      for (let fi = 0; fi < l.frames.length; fi++) {
        const frameUrl = resolveTextureUrl(String(l.frames[fi] || ''));
        if (!frameUrl) continue;
        const vName = String(visemes[fi] || '');
        const mRole: PartRole =
          vName === 'closed' || vName === 'shut'
            ? 'mouth'
            : vName === 'open'
            ? 'mouth_a'
            : vName === 'round'
            ? 'mouth_o'
            : vName === 'wide'
            ? 'mouth_i'
            : 'mouth_open';
        if (emitted.has(mRole)) continue;
        emitted.add(mRole);
        parts.push({
          id: `${id}_${mRole}`,
          name: `Mouth (${vName || fi})`,
          role: mRole,
          imageUrl: frameUrl,
          zIndex: zVal + fi * 0.1,
          visible: true,
          opacity: 1,
          depth: 0.36,
          pivot: { x: mouth.x, y: mouth.y },
          bounds,
          meshCols: 8,
          meshRows: 8,
          physicsWeight: 0,
          followHead: 1,
          source: 'imported',
        });
      }
      continue;
    }

    if (!tex) continue;
    const labelObj = l.label;
    const labelStr =
      typeof labelObj === 'string'
        ? labelObj
        : labelObj?.en || labelObj?.ja || labelObj?.zh || l.name || id;

    parts.push({
      id,
      name: String(labelStr),
      role,
      imageUrl: tex,
      zIndex: zVal,
      visible: true,
      opacity: 1,
      depth: typeof l.depth === 'number' ? Math.max(-1, Math.min(1, l.depth)) : meta.defaultDepth,
      pivot,
      bounds,
      meshCols: role === 'body' || role === 'front_hair' || role === 'back_hair' ? 16 : 12,
      meshRows: role === 'body' ? 18 : 12,
      physicsWeight: meta.defaultPhysics,
      followHead: l.group === 'body' ? 0.04 : meta.defaultFollowHead,
      source: 'imported',
      ...(typeof l.clip === 'string' ? { clipBy: l.clip } : {}),
      ...(role === 'front_hair' ? { crownWeld: true } : {}),
      ...(role === 'eyebrows' ? { animePass: 'brow_over_bangs' as const } : {}),
      ...(role === 'eye_closed_l' || role === 'eye_closed_r' ? { animePass: 'lash_over_bangs' as const } : {}),
    });
  }

  return {
    id: `livliv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : fallbackName,
    subtitle: `${parts.length} layers · .livliv Read-Only Import`,
    sourceImageUrl:
      (raw?.files?.cover ? resolveTextureUrl(String(raw.files.cover)) : '') ||
      parts.find((p) => p.role === 'body')?.imageUrl ||
      parts[0]?.imageUrl ||
      '',
    width: W,
    height: H,
    parts,
    landmarks,
    createdWith: 'imported',
    createdAt: Date.now(),
    tier: parts.length >= 20 ? 'pro' : 'standard',
    ...(softParts.length > 0 ? { softParts } : {}),
    animePasses: {
      bangsShadow: { sourcePartRole: 'front_hair', clipToPartRole: 'head_base', opacity: 0.16, tint: [0.24, 0.19, 0.42] },
      browThroughBangs: { opacity: 0.62 },
      lashThroughBangs: { opacity: 0.22 },
    },
    modelNote: `Read-only import from ${raw?.format || 'livliv-model'} v${raw?.version ?? 4} (${parts.length} layers, ${W}×${H})`,
  };
}

/**
 * Create a zero-setup 2-to-4 image PNGTuber AvatarModel playable on the exact same WebGL2 engine!
 */
export function createPngTuberModel(opts: {
  name?: string;
  idleUrl: string;
  talkUrl?: string;
  blinkUrl?: string;
  width?: number;
  height?: number;
}): AvatarModel {
  const W = opts.width || 1024;
  const H = opts.height || 1024;
  const full: RectNorm = { x: 0, y: 0, w: 1, h: 1 };
  const parts: RigPart[] = [
    {
      id: 'png_idle',
      name: 'Idle Frame',
      role: 'head_base',
      imageUrl: opts.idleUrl,
      zIndex: 20,
      visible: true,
      opacity: 1,
      depth: 0.12,
      pivot: DEFAULT_LANDMARKS.headPivot,
      bounds: full,
      meshCols: 12,
      meshRows: 12,
      physicsWeight: 0.12,
      followHead: 0.65,
      source: 'imported',
    },
  ];
  if (opts.talkUrl) {
    parts.push({
      id: 'png_talk',
      name: 'Talking Frame',
      role: 'mouth_open',
      imageUrl: opts.talkUrl,
      zIndex: 30,
      visible: true,
      opacity: 1,
      depth: 0.14,
      pivot: DEFAULT_LANDMARKS.headPivot,
      bounds: full,
      meshCols: 12,
      meshRows: 12,
      physicsWeight: 0.12,
      followHead: 0.65,
      source: 'imported',
    });
  }
  if (opts.blinkUrl) {
    parts.push({
      id: 'png_blink',
      name: 'Blink Frame',
      role: 'eye_closed',
      imageUrl: opts.blinkUrl,
      zIndex: 40,
      visible: true,
      opacity: 1,
      depth: 0.15,
      pivot: DEFAULT_LANDMARKS.headPivot,
      bounds: full,
      meshCols: 12,
      meshRows: 12,
      physicsWeight: 0.12,
      followHead: 0.65,
      source: 'imported',
    });
  }
  return {
    id: `pngtuber-${Date.now().toString(36)}`,
    name: opts.name || 'PNGTuber Avatar',
    subtitle: `${parts.length} frames · PNGTuber`,
    sourceImageUrl: opts.idleUrl,
    width: W,
    height: H,
    parts,
    landmarks: { ...DEFAULT_LANDMARKS },
    createdWith: 'imported',
    createdAt: Date.now(),
    tier: 'quick',
  };
}

/**
 * Populate a JSZip folder with either `mixel.live2d.rig.v1` or `komarig/v1` compatible layout.
 * Because `rig.model.json` is superset-compatible with `komarig/v1`, exported bundles open in BOTH tools!
 */
export async function writeModelToZipFolder(
  folder: JSZip,
  model: AvatarModel,
  schema: 'mixel.live2d.rig.v1' | 'komarig/v1' = 'mixel.live2d.rig.v1'
): Promise<void> {
  const partsFolder = folder.folder('parts')!;
  const usedNames = new Set<string>();
  const manifestParts = [];

  const sortedParts = [...model.parts].sort((a, b) => a.zIndex - b.zIndex);
  for (let i = 0; i < sortedParts.length; i++) {
    const part = sortedParts[i];
    const baseName = `${String(part.zIndex).padStart(2, '0')}_${part.role}`;
    let filename = `${baseName}.png`;
    let suffix = 2;
    while (usedNames.has(filename)) {
      filename = `${baseName}_${suffix}.png`;
      suffix++;
    }
    usedNames.add(filename);

    const blob = await fetchBlob(part.imageUrl);
    partsFolder.file(filename, blob);

    manifestParts.push({
      id: part.id,
      name: part.name,
      role: part.role,
      file: `parts/${filename}`,
      zIndex: part.zIndex,
      depth: part.depth,
      pivot: part.pivot,
      bounds: part.bounds,
      followHead: part.followHead,
      physicsWeight: part.physicsWeight,
      meshCols: part.meshCols,
      meshRows: part.meshRows,
      opacity: part.opacity,
      visible: part.visible,
      source: part.source,
      ...(part.clipBy ? { clipBy: part.clipBy } : {}),
      ...(part.crownWeld ? { crownWeld: true } : {}),
      ...(part.wardrobeSlot ? { wardrobeSlot: part.wardrobeSlot, wardrobeItemId: part.wardrobeItemId } : {}),
      ...(part.armPose ? { armPose: part.armPose } : {}),
      ...(part.promptHint ? { promptHint: part.promptHint } : {}),
    });
  }

  if (model.sourceImageUrl) {
    try {
      const srcBlob = await fetchBlob(model.sourceImageUrl);
      folder.file('source.png', srcBlob);
    } catch {
      // optional source image
    }
  }

  const rigJson = {
    schema,
    generator: 'Mixel Live2D Studio (mixel-games/mixel-toolbox)',
    id: model.id,
    name: model.name,
    width: model.width,
    height: model.height,
    tier: model.tier || (model.parts.length >= 24 ? 'pro' : 'standard'),
    createdWith: model.createdWith,
    createdAt: new Date(model.createdAt || Date.now()).toISOString(),
    ...(model.modelNote ? { modelNote: model.modelNote } : {}),
    landmarks: model.landmarks,
    ...(model.animePasses ? { animePasses: model.animePasses } : {}),
    ...(model.wardrobe ? { wardrobe: model.wardrobe } : {}),
    parts: manifestParts,
  };

  folder.file('rig.model.json', JSON.stringify(rigJson, null, 2));
}

export async function exportRigBundleZip(
  model: AvatarModel,
  format: 'mixel' | 'komarig' = 'mixel'
): Promise<void> {
  const zip = new JSZip();
  await writeModelToZipFolder(
    zip,
    model,
    format === 'komarig' ? 'komarig/v1' : 'mixel.live2d.rig.v1'
  );
  const content = await zip.generateAsync({ type: 'blob' });
  const safeName = sanitizeFileSegment(model.name, 'mixel_avatar');
  const suffix = format === 'komarig' ? '_parts.zip' : '.mixel2d.zip';
  triggerBlobDownload(content, `${safeName}${suffix}`);
}

export async function exportHistoryBackupZip(models: AvatarModel[]): Promise<void> {
  if (models.length === 0) throw new Error('没有可导出的历史角色记录');
  const zip = new JSZip();
  const modelsRoot = zip.folder('models')!;
  const manifestModels: Array<{ id: string; name: string; folder: string }> = [];

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const folderName = `${String(i + 1).padStart(2, '0')}_${sanitizeFileSegment(model.name, 'avatar')}_${i + 1}`;
    const subFolder = modelsRoot.folder(folderName)!;
    await writeModelToZipFolder(subFolder, model);
    manifestModels.push({ id: model.id, name: model.name, folder: `models/${folderName}` });
  }

  zip.file(
    'history.manifest.json',
    JSON.stringify(
      {
        schema: 'mixel.live2d.vault.v1',
        generator: 'Mixel Live2D Studio',
        exportedAt: new Date().toISOString(),
        count: manifestModels.length,
        models: manifestModels,
      },
      null,
      2
    )
  );

  const content = await zip.generateAsync({ type: 'blob' });
  const stamp = new Date().toISOString().replace(/[:T-]/g, '').slice(0, 12);
  triggerBlobDownload(content, `mixel2d_vault_${stamp}.zip`);
}

function joinZipPath(prefix: string, rel: string): string {
  const cleanRel = rel.replace(/^\.?\//, '');
  if (!prefix) return cleanRel;
  return `${prefix.replace(/\/+$/, '')}/${cleanRel}`;
}

function findEntryByFilename(zip: JSZip, targetName: string): { path: string; prefix: string } | null {
  const exact = zip.file(targetName);
  if (exact) return { path: exact.name, prefix: '' };

  const candidates = Object.keys(zip.files)
    .filter((name) => {
      if (zip.files[name].dir || name.startsWith('__MACOSX/')) return false;
      return name === targetName || name.endsWith(`/${targetName}`);
    })
    .sort((a, b) => a.split('/').length - b.split('/').length);

  if (candidates.length === 0) return null;
  const best = candidates[0];
  const idx = best.lastIndexOf('/');
  return { path: best, prefix: idx >= 0 ? best.slice(0, idx + 1) : '' };
}

async function readZipBlobUrl(zip: JSZip, fullPath: string, mimeFallback = 'image/png'): Promise<string | null> {
  const entry = zip.file(fullPath);
  if (!entry) return null;
  const rawBlob = await entry.async('blob');
  const typedBlob =
    rawBlob.type && rawBlob.type.startsWith('image/')
      ? rawBlob
      : new Blob([rawBlob], { type: mimeFallback });
  return URL.createObjectURL(typedBlob);
}

async function parseSingleModelFromZip(
  zip: JSZip,
  prefix: string,
  fallbackName: string
): Promise<AvatarModel> {
  const manifestPath = joinZipPath(prefix, 'rig.model.json');
  const manifestEntry = zip.file(manifestPath);
  if (!manifestEntry) throw new Error(`压缩包内缺少 ${manifestPath}`);

  const rigJson = JSON.parse(await manifestEntry.async('text'));
  if (!Array.isArray(rigJson?.parts) || rigJson.parts.length === 0) {
    throw new Error('rig.model.json 中未包含任何有效部件图层。');
  }

  const parts: RigPart[] = [];
  for (let i = 0; i < rigJson.parts.length; i++) {
    const rawPart = rigJson.parts[i];
    let imageUrl: string | null = null;
    if (typeof rawPart?.file === 'string' && rawPart.file.trim()) {
      imageUrl = await readZipBlobUrl(zip, joinZipPath(prefix, rawPart.file.trim()));
    }
    if (!imageUrl && typeof rawPart?.imageUrl === 'string' && rawPart.imageUrl.trim()) {
      imageUrl = rawPart.imageUrl.trim();
    }
    if (!imageUrl) continue;

    const role = normalizeRole(rawPart?.role);
    parts.push({
      id: typeof rawPart?.id === 'string' && rawPart.id.trim() ? rawPart.id.trim() : `part_${i}_${Date.now()}`,
      name: typeof rawPart?.name === 'string' && rawPart.name.trim() ? rawPart.name.trim() : `部件 ${i + 1}`,
      role,
      imageUrl,
      zIndex: asNumber(rawPart?.zIndex, (i + 1) * 10),
      visible: typeof rawPart?.visible === 'boolean' ? rawPart.visible : true,
      opacity: asNumber(rawPart?.opacity, 1),
      depth: asNumber(rawPart?.depth, PART_ROLE_META[role].defaultDepth),
      pivot: normalizePoint(rawPart?.pivot, { x: 0.5, y: 0.5 }),
      bounds: normalizeRect(rawPart?.bounds, { x: 0, y: 0, w: 1, h: 1 }),
      meshCols: Math.max(4, Math.min(28, Math.round(asNumber(rawPart?.meshCols, 14)))),
      meshRows: Math.max(4, Math.min(28, Math.round(asNumber(rawPart?.meshRows, 14)))),
      physicsWeight: asNumber(rawPart?.physicsWeight, PART_ROLE_META[role].defaultPhysics),
      followHead: asNumber(rawPart?.followHead, PART_ROLE_META[role].defaultFollowHead),
      source: 'imported',
      clipBy: typeof rawPart?.clipBy === 'string' ? rawPart.clipBy : undefined,
      crownWeld: Boolean(rawPart?.crownWeld) || role === 'front_hair',
      wardrobeSlot: rawPart?.wardrobeSlot,
      wardrobeItemId: rawPart?.wardrobeItemId,
      armPose: rawPart?.armPose,
      promptHint: typeof rawPart?.promptHint === 'string' ? rawPart.promptHint : undefined,
    });
  }

  if (parts.length === 0) throw new Error('未能从资产包加载有效部件图片。');

  const sourceImageUrl =
    (await readZipBlobUrl(zip, joinZipPath(prefix, 'source.png'))) ||
    (await readZipBlobUrl(zip, joinZipPath(prefix, 'source.webp'), 'image/webp')) ||
    (await readZipBlobUrl(zip, joinZipPath(prefix, 'source.jpg'), 'image/jpeg')) ||
    parts.find((p) => p.visible)?.imageUrl ||
    parts[0].imageUrl;

  return {
    id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: typeof rigJson?.name === 'string' && rigJson.name.trim() ? rigJson.name.trim() : fallbackName,
    sourceImageUrl,
    width: Math.max(64, Math.round(asNumber(rigJson?.width, 1024))),
    height: Math.max(64, Math.round(asNumber(rigJson?.height, 1365))),
    parts,
    landmarks: normalizeLandmarks(rigJson?.landmarks),
    createdWith: 'imported',
    createdAt: Date.now(),
    tier: rigJson?.tier || (parts.length >= 24 ? 'pro' : 'standard'),
    animePasses: rigJson?.animePasses,
    wardrobe: rigJson?.wardrobe,
    modelNote:
      typeof rigJson?.modelNote === 'string'
        ? rigJson.modelNote
        : `从 ${rigJson?.schema || 'ZIP'} 资产包导入`,
  };
}

export type ImportBundleResult =
  | { kind: 'single'; model: AvatarModel }
  | { kind: 'history'; models: AvatarModel[] };

async function measureBlobImage(blobUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 256, height: img.naturalHeight || 256 });
    img.onerror = () => resolve({ width: 256, height: 256 });
    img.src = blobUrl;
  });
}

/**
 * Import `.mixel2d.zip`, `.livliv` (`livliv-model` v4 / v3), `komarig/v1` `*_parts.zip`,
 * `komarig-history/v1` backup ZIP, LangCore `rig.json` ZIP, OR LobeHub `manifest.json` ZIP
 * from any `File` or `Blob`!
 */
export async function importRigFromBlob(
  blob: Blob,
  filename = 'Imported Avatar.zip'
): Promise<ImportBundleResult> {
  const baseName = filename.replace(/(\.mixel2d|_parts)?\.(zip|livliv|json)$/i, '') || 'Imported Avatar';
  const zip = await JSZip.loadAsync(blob);

  // 1. Multi-model history backup
  const historyEntry = findEntryByFilename(zip, 'history.manifest.json');
  if (historyEntry) {
    const manifest = JSON.parse(await zip.file(historyEntry.path)!.async('text'));
    const models: AvatarModel[] = [];
    for (const item of manifest?.models || []) {
      if (!item?.folder) continue;
      try {
        models.push(
          await parseSingleModelFromZip(
            zip,
            joinZipPath(historyEntry.prefix, item.folder),
            item.name || 'Imported Avatar'
          )
        );
      } catch {
        // skip corrupted entry
      }
    }
    if (models.length === 0) throw new Error('No valid models found in vault backup archive.');
    return { kind: 'history', models };
  }

  // 2. Mixel v1 or KomaRig v1 single model (`rig.model.json`)
  const singleEntry = findEntryByFilename(zip, 'rig.model.json');
  if (singleEntry) {
    return {
      kind: 'single',
      model: await parseSingleModelFromZip(zip, singleEntry.prefix, baseName),
    };
  }

  // 3. LivLiv `.livliv` / `model.json` read-only compatibility
  const livlivEntry = findEntryByFilename(zip, 'model.json');
  if (livlivEntry) {
    const raw = JSON.parse(await zip.file(livlivEntry.path)!.async('text'));
    if (Array.isArray(raw?.layers) && Array.isArray(raw?.canvas)) {
      const urlCache = new Map<string, string>();
      const needed = new Set<string>();
      const addPath = (p: unknown) => {
        if (typeof p === 'string' && p.trim()) needed.add(p.trim());
      };
      addPath(raw?.files?.cover);
      for (const l of raw.layers) {
        addPath(l?.texture);
        if (Array.isArray(l?.frames)) l.frames.forEach(addPath);
      }
      for (const rel of needed) {
        const mime = rel.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/png';
        const candidates = [rel];
        if (raw?.webp && rel.endsWith('.png')) candidates.unshift(rel.replace(/\.png$/i, '.webp'));
        for (const c of candidates) {
          const blobUrl = await readZipBlobUrl(zip, joinZipPath(livlivEntry.prefix, c), mime);
          if (blobUrl) {
            urlCache.set(rel, blobUrl);
            break;
          }
        }
      }
      const model = convertLivLivModelToAvatarModel(raw, (p) => urlCache.get(p) || '', baseName);
      if (model.parts.length === 0) throw new Error('No loadable textures found in LivLiv model.json.');
      return { kind: 'single', model };
    }
  }

  // 4. LangCore `rig.json` ZIP compatibility
  const langcoreEntry = findEntryByFilename(zip, 'rig.json');
  if (langcoreEntry) {
    const raw = JSON.parse(await zip.file(langcoreEntry.path)!.async('text'));
    const urlMap = new Map<string, string>();
    for (const p of raw?.parts || []) {
      const src = String(p?.src || '');
      if (!src) continue;
      const rel = src.replace(/^\.?\//, '');
      const full = joinZipPath(langcoreEntry.prefix, rel);
      const blobUrl =
        (await readZipBlobUrl(zip, full)) ||
        (await readZipBlobUrl(zip, joinZipPath(langcoreEntry.prefix, rel.replace(/^model\//, ''))));
      if (blobUrl) urlMap.set(src, blobUrl);
    }
    const model = convertLangCoreManifestToModel(raw, (src) => urlMap.get(src) || '', baseName);
    model.parts = model.parts.filter((p) => Boolean(p.imageUrl));
    if (model.parts.length === 0) throw new Error('No loadable part images found in LangCore rig.json.');
    return { kind: 'single', model };
  }

  // 5. LobeHub `manifest.json` (`lobehub-live2d-studio/parts@1`) 2K ZIP compatibility
  const lobehubEntry = findEntryByFilename(zip, 'manifest.json');
  if (lobehubEntry) {
    const raw = JSON.parse(await zip.file(lobehubEntry.path)!.async('text'));
    if (Array.isArray(raw?.parts) && raw?.canvas?.width) {
      const assetsByFile = new Map<string, { url: string; width: number; height: number }>();
      for (const p of raw.parts) {
        const fileKey = String(p?.file || '');
        if (!fileKey || assetsByFile.has(fileKey)) continue;
        const full = joinZipPath(lobehubEntry.prefix, fileKey);
        const blobUrl = await readZipBlobUrl(zip, full);
        if (!blobUrl) continue;
        const dims = await measureBlobImage(blobUrl);
        assetsByFile.set(fileKey, { url: blobUrl, ...dims });
      }
      const model = convertLobeHubManifestToModel(raw, assetsByFile, baseName);
      if (model.parts.length === 0) throw new Error('No loadable part images found in LobeHub manifest.json.');
      return { kind: 'single', model };
    }
  }

  throw new Error('Archive must contain rig.model.json, model.json (.livliv), rig.json, manifest.json, or history.manifest.json.');
}

export async function importRigFromFile(file: File): Promise<ImportBundleResult> {
  return importRigFromBlob(file, file.name);
}
