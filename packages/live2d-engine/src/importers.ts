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

/** Infer semantic PartRole from LangCore part IDs (e.g., `eye_L_iris` -> `eye_l_pupil`) */
export function inferRoleFromLangCoreId(id: string): PartRole {
  const s = id.toLowerCase();
  if (s === 'hair_back' || s.includes('back_hair')) return 'back_hair';
  if (s === 'hair_bangs' || s.includes('front_hair')) return 'front_hair';
  if (s.includes('hair_side_l') || s.includes('twin_tail_l')) return 'side_hair_l';
  if (s.includes('hair_side_r') || s.includes('twin_tail_r')) return 'side_hair_r';
  if (s.includes('ahoge')) return 'ahoge';
  if (s === 'face_base' || s === 'head_base') return 'head_base';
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
  if (s === 'eye_l_lashes_upper') return 'eye_l_lashes_upper';
  if (s === 'eye_r_lashes_upper') return 'eye_r_lashes_upper';
  if (s === 'eye_l_lashes_lower') return 'eye_l_lashes_lower';
  if (s === 'eye_r_lashes_lower') return 'eye_r_lashes_lower';
  if (s === 'eye_l_crease') return 'eye_l_crease';
  if (s === 'eye_r_crease') return 'eye_r_crease';
  if (s === 'eye_l_closed') return 'eye_closed_l';
  if (s === 'eye_r_closed') return 'eye_closed_r';
  if (s === 'brow_l') return 'brow_l';
  if (s === 'brow_r') return 'brow_r';
  if (s === 'mouth_closed') return 'mouth';
  if (s === 'mouth_cavity') return 'mouth_cavity';
  if (s === 'mouth_tongue') return 'mouth_tongue';
  if (s === 'mouth_teeth') return 'mouth_teeth';
  if (s === 'mouth_lip_open') return 'mouth_lip_open';
  if (s === 'mouth_pout') return 'mouth_pout';
  if (s.includes('skirt')) return 'skirt_front';
  if (s.includes('ribbon')) return 'ribbon';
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
    modelNote: `从 LangCore rig.json 导入 (${parts.length} 层)`,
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

/**
 * Import `.mixel2d.zip`, `komarig/v1` `*_parts.zip`, `komarig-history/v1` backup ZIP,
 * OR a LangCore `rig.json` ZIP bundle!
 */
export async function importRigFromFile(file: File): Promise<ImportBundleResult> {
  const baseName = file.name.replace(/(\.mixel2d|_parts)?\.(zip|json)$/i, '') || '导入角色';
  const zip = await JSZip.loadAsync(file);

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
            item.name || '导入角色'
          )
        );
      } catch {
        // skip corrupted entry
      }
    }
    if (models.length === 0) throw new Error('历史备份包中无有效角色。');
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

  // 3. LangCore `rig.json` ZIP compatibility!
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
    if (model.parts.length === 0) throw new Error('LangCore rig.json 中未找到可加载的部件贴图。');
    return { kind: 'single', model };
  }

  throw new Error('压缩包中未找到 rig.model.json、rig.json 或 history.manifest.json。');
}
