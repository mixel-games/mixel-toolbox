/**
 * Mixel Live2D Creator — Original AI Character & Layer Decomposition Pipeline
 *
 * Clean, OpenRouter-first character generation, landmark detection, and multi-layer
 * Live2D rig decomposition supporting Fast (6-part) and Pro (11-part) workflows.
 */

import {
  DEFAULT_LANDMARKS,
  type AvatarLandmarks,
  type DecomposeProgressEvent,
  type PartRole,
  type RectNorm,
  type RigPart,
} from '@mixel/live2d-engine';
import { isHeadRoiRole } from './partRegistration';
import {
  generateImageWithProvider,
  generateVisionJsonWithProvider,
  type ProviderConfig,
} from './providers';

const FULL_BOUNDS: RectNorm = { x: 0, y: 0, w: 1, h: 1 };

function clamp01(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0.01, Math.min(0.99, n));
}

function extractJsonObject(raw: string): Record<string, any> | null {
  const cleaned = raw.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function generateCharacterArt(
  cfg: ProviderConfig,
  params: {
    prompt: string;
    aspectRatio?: '3:4' | '1:1' | '2:3';
    imageSize?: '1K' | '2K';
  }
): Promise<{ imageUrl: string; text?: string; model: string }> {
  const prompt = [
    'Create a high-definition 2D anime Live2D VTuber character standing portrait strictly designed for modular rigging.',
    'COMPOSITION: Single character centered, strict front-facing symmetric neutral pose, looking directly at camera, arms naturally relaxed at sides, gentle closed smile, full head and upper/full body cleanly inside frame with generous margin.',
    'BACKGROUND: Solid uniform pure white (#FFFFFF) background with ZERO shadows, ZERO props, ZERO text, ZERO watermarks.',
    'RENDERING: Crisp modern Japanese cel-shaded anime illustration with clean lineart, distinct luminous eyes, clear silhouette separation between hair, face, neck, and outfit.',
    `CHARACTER BRIEF: ${params.prompt.trim()}`,
  ].join('\n');

  return generateImageWithProvider(cfg, {
    prompt,
    aspectRatio: params.aspectRatio || '3:4',
    imageSize: params.imageSize || '1K',
  });
}

export async function isolateCharacterBackground(
  cfg: ProviderConfig,
  imageUrl: string,
  imageSize: '1K' | '2K' = '1K'
): Promise<string> {
  const prompt = [
    'Isolate ONLY the anime character from this reference image onto a completely uniform, flat pure chroma-green (#00FF00) background.',
    'Keep the character pixel-locked in the exact same position, scale, colors, hair strands, and proportions. Remove all background elements, shadows, and frames cleanly.',
  ].join('\n');

  const res = await generateImageWithProvider(cfg, {
    prompt,
    referenceImages: [imageUrl],
    aspectRatio: '3:4',
    imageSize,
  });
  return res.imageUrl;
}

export async function detectCharacterLandmarks(
  cfg: ProviderConfig,
  imageUrl: string
): Promise<{
  landmarks: AvatarLandmarks;
  hasTwinTails: boolean;
  hasLongBackHair: boolean;
  isFallback?: boolean;
}> {
  const prompt = [
    'Analyze this front-facing 2D anime character image and output normalized [0..1] coordinates as STRICT JSON (no markdown):',
    '{',
    '  "headPivot": { "x": 0.5, "y": 0.36 },',
    '  "headCenter": { "x": 0.5, "y": 0.27 },',
    '  "faceRadius": { "rx": 0.12, "ry": 0.11 },',
    '  "leftEye": { "x": 0.44, "y": 0.27, "w": 0.065, "h": 0.038 },',
    '  "rightEye": { "x": 0.56, "y": 0.27, "w": 0.065, "h": 0.038 },',
    '  "mouth": { "x": 0.5, "y": 0.33, "w": 0.045, "h": 0.022 },',
    '  "leftBrow": { "x": 0.44, "y": 0.235, "w": 0.06 },',
    '  "rightBrow": { "x": 0.56, "y": 0.235, "w": 0.06 },',
    '  "leftCheek": { "x": 0.41, "y": 0.30 },',
    '  "rightCheek": { "x": 0.59, "y": 0.30 },',
    '  "bustCenter": { "x": 0.5, "y": 0.52, "w": 0.24, "h": 0.15 },',
    '  "hairRootL": { "x": 0.37, "y": 0.18 },',
    '  "hairRootR": { "x": 0.63, "y": 0.18 },',
    '  "bangsRoot": { "x": 0.5, "y": 0.14 },',
    '  "hasTwinTails": false,',
    '  "hasLongBackHair": true',
    '}',
    'Note: leftEye is viewer-left eye (smaller x), rightEye is viewer-right eye (larger x).',
  ].join('\n');

  try {
    const { text } = await generateVisionJsonWithProvider(cfg, { prompt, imageUrl });
    const parsed = extractJsonObject(text);
    if (!parsed) {
      return {
        landmarks: DEFAULT_LANDMARKS,
        hasTwinTails: false,
        hasLongBackHair: true,
        isFallback: true,
      };
    }

    const d = DEFAULT_LANDMARKS;
    const landmarks: AvatarLandmarks = {
      headPivot: {
        x: clamp01(parsed.headPivot?.x, d.headPivot.x),
        y: clamp01(parsed.headPivot?.y, d.headPivot.y),
      },
      headCenter: {
        x: clamp01(parsed.headCenter?.x, d.headCenter.x),
        y: clamp01(parsed.headCenter?.y, d.headCenter.y),
      },
      faceRadius: {
        rx: Math.max(0.04, Math.min(0.32, Number(parsed.faceRadius?.rx) || d.faceRadius.rx)),
        ry: Math.max(0.04, Math.min(0.32, Number(parsed.faceRadius?.ry) || d.faceRadius.ry)),
      },
      leftEye: {
        x: clamp01(parsed.leftEye?.x, d.leftEye.x),
        y: clamp01(parsed.leftEye?.y, d.leftEye.y),
        w: Math.max(0.02, Math.min(0.18, Number(parsed.leftEye?.w) || d.leftEye.w)),
        h: Math.max(0.012, Math.min(0.12, Number(parsed.leftEye?.h) || d.leftEye.h)),
      },
      rightEye: {
        x: clamp01(parsed.rightEye?.x, d.rightEye.x),
        y: clamp01(parsed.rightEye?.y, d.rightEye.y),
        w: Math.max(0.02, Math.min(0.18, Number(parsed.rightEye?.w) || d.rightEye.w)),
        h: Math.max(0.012, Math.min(0.12, Number(parsed.rightEye?.h) || d.rightEye.h)),
      },
      mouth: {
        x: clamp01(parsed.mouth?.x, d.mouth.x),
        y: clamp01(parsed.mouth?.y, d.mouth.y),
        w: Math.max(0.015, Math.min(0.16, Number(parsed.mouth?.w) || d.mouth.w)),
        h: Math.max(0.01, Math.min(0.08, Number(parsed.mouth?.h) || d.mouth.h)),
      },
      leftBrow: {
        x: clamp01(parsed.leftBrow?.x, d.leftBrow.x),
        y: clamp01(parsed.leftBrow?.y, d.leftBrow.y),
        w: Math.max(0.02, Math.min(0.16, Number(parsed.leftBrow?.w) || d.leftBrow.w)),
      },
      rightBrow: {
        x: clamp01(parsed.rightBrow?.x, d.rightBrow.x),
        y: clamp01(parsed.rightBrow?.y, d.rightBrow.y),
        w: Math.max(0.02, Math.min(0.16, Number(parsed.rightBrow?.w) || d.rightBrow.w)),
      },
      leftCheek: {
        x: clamp01(parsed.leftCheek?.x, d.leftCheek.x),
        y: clamp01(parsed.leftCheek?.y, d.leftCheek.y),
      },
      rightCheek: {
        x: clamp01(parsed.rightCheek?.x, d.rightCheek.x),
        y: clamp01(parsed.rightCheek?.y, d.rightCheek.y),
      },
      bustCenter: {
        x: clamp01(parsed.bustCenter?.x, d.bustCenter.x),
        y: clamp01(parsed.bustCenter?.y, d.bustCenter.y),
        w: Math.max(0.08, Math.min(0.55, Number(parsed.bustCenter?.w) || d.bustCenter.w)),
        h: Math.max(0.06, Math.min(0.35, Number(parsed.bustCenter?.h) || d.bustCenter.h)),
      },
      hairRootL: {
        x: clamp01(parsed.hairRootL?.x, d.hairRootL.x),
        y: clamp01(parsed.hairRootL?.y, d.hairRootL.y),
      },
      hairRootR: {
        x: clamp01(parsed.hairRootR?.x, d.hairRootR.x),
        y: clamp01(parsed.hairRootR?.y, d.hairRootR.y),
      },
      bangsRoot: {
        x: clamp01(parsed.bangsRoot?.x, d.bangsRoot.x),
        y: clamp01(parsed.bangsRoot?.y, d.bangsRoot.y),
      },
    };

    return {
      landmarks,
      hasTwinTails: Boolean(parsed.hasTwinTails),
      hasLongBackHair: parsed.hasLongBackHair !== false,
    };
  } catch {
    return {
      landmarks: DEFAULT_LANDMARKS,
      hasTwinTails: false,
      hasLongBackHair: true,
      isFallback: true,
    };
  }
}

interface PartSpec {
  role: PartRole;
  name: string;
  zIndex: number;
  depth: number;
  followHead: number;
  physicsWeight: number;
  meshCols: number;
  meshRows: number;
  crownWeld?: boolean;
  pivot: (lm: AvatarLandmarks) => { x: number; y: number };
  instruction: string;
}

const PART_SPECS: Record<string, PartSpec> = {
  back_hair: {
    role: 'back_hair',
    name: 'Back Hair',
    zIndex: 10,
    depth: -0.65,
    followHead: 0.88,
    physicsWeight: 0.65,
    meshCols: 14,
    meshRows: 18,
    pivot: (lm) => lm.bangsRoot,
    instruction:
      'Extract ONLY the back hair mass behind the head and shoulders as a continuous solid hair shape (filling areas hidden behind the face and neck cleanly, WITHOUT front bangs, WITHOUT twin-tails if separated, NO face, NO body). Flat uniform #00FF00 chroma background with ZERO shadows or green bounce.',
  },
  twin_tail_l: {
    role: 'twin_tail_l',
    name: 'Left Twin-Tail',
    zIndex: 14,
    depth: -0.48,
    followHead: 0.92,
    physicsWeight: 0.95,
    meshCols: 14,
    meshRows: 20,
    pivot: (lm) => lm.hairRootL,
    instruction:
      'Extract ONLY the complete twin-tail on the viewer-LEFT side, including its hair ribbon/ornament down to the hair tips. REMOVE head, front hair, right twin-tail, body, and sleeves. Flat uniform #00FF00 chroma background with ZERO green reflection.',
  },
  twin_tail_r: {
    role: 'twin_tail_r',
    name: 'Right Twin-Tail',
    zIndex: 15,
    depth: -0.48,
    followHead: 0.92,
    physicsWeight: 0.95,
    meshCols: 14,
    meshRows: 20,
    pivot: (lm) => lm.hairRootR,
    instruction:
      'Extract ONLY the complete twin-tail on the viewer-RIGHT side, including its hair ribbon/ornament down to the hair tips. REMOVE head, front hair, left twin-tail, body, and sleeves. Flat uniform #00FF00 chroma background with ZERO green reflection.',
  },
  body: {
    role: 'body',
    name: 'Body & Outfit (Neck Plug)',
    zIndex: 25,
    depth: -0.15,
    followHead: 0.05,
    physicsWeight: 0.35,
    meshCols: 18,
    meshRows: 22,
    pivot: (lm) => lm.headPivot,
    instruction:
      'Extract ONLY the headless torso, outfit, arms, and an extended smooth cylindrical neck plug reaching slightly upward into the chin area (remove head, face, ears, and hair completely, naturally completing collar/shoulders where hair covered them). Flat uniform #00FF00 chroma background with ZERO shadows or green bounce.',
  },
  skirt_front: {
    role: 'skirt_front',
    name: 'Front Skirt',
    zIndex: 27,
    depth: 0.08,
    followHead: 0.0,
    physicsWeight: 0.85,
    meshCols: 16,
    meshRows: 16,
    pivot: (lm) => ({ x: lm.bustCenter.x, y: Math.min(0.85, lm.bustCenter.y + 0.1) }),
    instruction:
      'Extract ONLY the skirt / lower dress pleats and ribbons cleanly in exact pixel alignment. Flat uniform #00FF00 chroma background.',
  },
  ribbon: {
    role: 'ribbon',
    name: 'Ribbon / Bow',
    zIndex: 30,
    depth: 0.14,
    followHead: 0.12,
    physicsWeight: 0.72,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.headPivot.x, y: Math.min(0.85, lm.headPivot.y + 0.05) }),
    instruction:
      'Extract ONLY the chest ribbon / bow tie / brooch ornament cleanly in exact pixel alignment. Flat uniform #00FF00 chroma background.',
  },
  head_base: {
    role: 'head_base',
    name: 'Bare Face Base',
    zIndex: 40,
    depth: 0.02,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 16,
    meshRows: 16,
    pivot: (lm) => lm.headPivot,
    instruction:
      'Extract ONLY the clean bald head oval, ears, smooth skin, blush, and tiny nose dot with NO hair, NO bangs, NO eyes, NO lashes, NO eyebrows, NO mouth, and NO neck/clothes (paint smooth matching forehead and cheek skin cleanly where they were). Flat uniform #00FF00 chroma background.',
  },
  eye_l: {
    role: 'eye_l',
    name: 'Left Sclera & Lashes',
    zIndex: 49,
    depth: 0.3,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 12,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.leftEye.x, y: lm.leftEye.y }),
    instruction:
      'Extract ONLY the viewer-left eye white sclera and crisp eyelashes/eyelid outline (remove the colored iris/pupil cleanly, leaving smooth shaded white sclera inside). Flat uniform #00FF00 chroma background.',
  },
  eye_r: {
    role: 'eye_r',
    name: 'Right Sclera & Lashes',
    zIndex: 50,
    depth: 0.3,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 12,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.rightEye.x, y: lm.rightEye.y }),
    instruction:
      'Extract ONLY the viewer-right eye white sclera and crisp eyelashes/eyelid outline (remove the colored iris/pupil cleanly, leaving smooth shaded white sclera inside). Flat uniform #00FF00 chroma background.',
  },
  eye_l_pupil: {
    role: 'eye_l_pupil',
    name: 'Left Iris & Highlights',
    zIndex: 51,
    depth: 0.38,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.leftEye.x, y: lm.leftEye.y }),
    instruction:
      'Extract ONLY the viewer-left complete rounded colored iris, pupil, and eye highlights (paint the hidden upper arc cleanly; NO sclera, NO lashes, NO skin). Flat uniform #00FF00 chroma background.',
  },
  eye_r_pupil: {
    role: 'eye_r_pupil',
    name: 'Right Iris & Highlights',
    zIndex: 52,
    depth: 0.38,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.rightEye.x, y: lm.rightEye.y }),
    instruction:
      'Extract ONLY the viewer-right complete rounded colored iris, pupil, and eye highlights (paint the hidden upper arc cleanly; NO sclera, NO lashes, NO skin). Flat uniform #00FF00 chroma background.',
  },
  eye_l_starry: {
    role: 'eye_l_starry',
    name: 'Left Starry Eye',
    zIndex: 54.2,
    depth: 0.45,
    followHead: 1.0,
    physicsWeight: 0.25,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.leftEye.x, y: lm.leftEye.y }),
    instruction:
      'Draw ONLY the viewer-left iris glowing with radiant golden-white four-point diamond star sparkles (NO sclera, NO lashes, NO skin). Flat uniform #00FF00 chroma background.',
  },
  eye_r_starry: {
    role: 'eye_r_starry',
    name: 'Right Starry Eye',
    zIndex: 54.3,
    depth: 0.45,
    followHead: 1.0,
    physicsWeight: 0.25,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.rightEye.x, y: lm.rightEye.y }),
    instruction:
      'Draw ONLY the viewer-right iris glowing with radiant golden-white four-point diamond star sparkles (NO sclera, NO lashes, NO skin). Flat uniform #00FF00 chroma background.',
  },
  eye_closed: {
    role: 'eye_closed',
    name: 'Closed Eyelashes',
    zIndex: 57,
    depth: 0.42,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 12,
    meshRows: 8,
    pivot: (lm) => lm.headCenter,
    instruction:
      'Draw ONLY both gently closed resting anime eyelashes (smooth natural downward resting curve aligned with the lower eyelid baseline of both eyes, NO hair, NO skin, NO brows). Flat uniform #00FF00 chroma background.',
  },
  eye_smile_l: {
    role: 'eye_smile_l',
    name: 'Left Smile Arc (^)',
    zIndex: 58.2,
    depth: 0.42,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 8,
    pivot: (lm) => ({ x: lm.leftEye.x, y: lm.leftEye.y }),
    instruction:
      'Draw ONLY the viewer-left joyful upward-curved smiling eye eyelash arc (^), NO hair, NO skin, NO iris. Flat uniform #00FF00 chroma background.',
  },
  eye_smile_r: {
    role: 'eye_smile_r',
    name: 'Right Smile Arc (^)',
    zIndex: 58.3,
    depth: 0.42,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 8,
    pivot: (lm) => ({ x: lm.rightEye.x, y: lm.rightEye.y }),
    instruction:
      'Draw ONLY the viewer-right joyful upward-curved smiling eye eyelash arc (^), NO hair, NO skin, NO iris. Flat uniform #00FF00 chroma background.',
  },
  eyebrows: {
    role: 'eyebrows',
    name: 'Eyebrows (Thru-Bangs)',
    zIndex: 62,
    depth: 0.4,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 6,
    pivot: (lm) => lm.headCenter,
    instruction:
      'Extract ONLY both clean reconstructed eyebrows with ZERO overlapping hair strands or skin. Flat uniform #00FF00 chroma background.',
  },
  mouth: {
    role: 'mouth',
    name: 'Mouth (Closed)',
    zIndex: 59,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 8,
    meshRows: 8,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Extract ONLY the closed mouth line/lips from the reference character (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  mouth_smile: {
    role: 'mouth_smile',
    name: 'Mouth (Smile)',
    zIndex: 59.2,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 8,
    meshRows: 8,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Draw ONLY a gentle upturned smiling closed anime mouth line matching the exact reference mouth position (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  mouth_open: {
    role: 'mouth_open',
    name: 'Mouth (Open Eh)',
    zIndex: 60,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Draw ONLY an expressive medium-open anime mouth (warm pink cavity, subtle upper teeth, pink tongue) matching the exact position and style of the reference mouth (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  mouth_a: {
    role: 'mouth_a',
    name: 'Mouth (Wide Ah)',
    zIndex: 60.1,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Draw ONLY a wide joyful open "Ah" anime mouth with clean upper teeth and pink tongue matching the reference mouth position (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  mouth_i: {
    role: 'mouth_i',
    name: 'Mouth (Grin Ee)',
    zIndex: 60.2,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Draw ONLY a bright wide horizontal "Ee" grin showing crisp clenched white anime teeth matching the reference mouth position (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  mouth_o: {
    role: 'mouth_o',
    name: 'Mouth (Round Oh)',
    zIndex: 60.3,
    depth: 0.36,
    followHead: 1.0,
    physicsWeight: 0,
    meshCols: 10,
    meshRows: 10,
    pivot: (lm) => ({ x: lm.mouth.x, y: lm.mouth.y }),
    instruction:
      'Draw ONLY a cute small round "Oh" anime mouth with warm coral interior matching the reference mouth position (NO face skin). Flat uniform #00FF00 chroma background.',
  },
  front_hair: {
    role: 'front_hair',
    name: 'Front Bangs (Crown-Weld)',
    zIndex: 70,
    depth: 0.56,
    followHead: 1.0,
    physicsWeight: 0.45,
    meshCols: 16,
    meshRows: 16,
    crownWeld: true,
    pivot: (lm) => lm.bangsRoot,
    instruction:
      'Extract ONLY the front hair bangs, crown top parting, and cheek-framing side locks (NO face skin, NO eyes, NO twin-tails, NO ribbons, NO body, NO back hair). Flat uniform #00FF00 chroma background with ZERO green reflection.',
  },
};

export async function regenerateSinglePartByRole(
  cfg: ProviderConfig,
  sourceImageUrl: string,
  role: PartRole,
  landmarks: AvatarLandmarks,
  customInstruction?: string,
  imageSize: '1K' | '2K' = '1K',
  aspectRatio = '3:4',
  boundsOverride?: RectNorm
): Promise<RigPart> {
  const spec = PART_SPECS[role] || {
    role,
    name: role,
    zIndex: 50,
    depth: 0.2,
    followHead: 1.0,
    physicsWeight: 0.2,
    meshCols: 12,
    meshRows: 12,
    pivot: (lm: AvatarLandmarks) => lm.headCenter,
    instruction: `Extract ONLY the ${role} part of the character in exact pixel alignment onto a uniform flat #00FF00 background.`,
  };

  const fullPrompt = [
    spec.instruction,
    customInstruction?.trim() ? `ADDITIONAL DIRECTION: ${customInstruction.trim()}` : '',
    'CRITICAL: Do NOT shift, crop, zoom, or resize the character. Preserve exact 1:1 canvas coordinates and crisp lineart matching the reference portrait.',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await generateImageWithProvider(cfg, {
    prompt: fullPrompt,
    referenceImages: [sourceImageUrl],
    aspectRatio,
    imageSize,
  });

  return {
    id: `mixel_${role}_${Date.now().toString(36)}`,
    name: spec.name,
    role: spec.role,
    imageUrl: res.imageUrl,
    zIndex: spec.zIndex,
    visible: true,
    opacity: 1,
    depth: spec.depth,
    pivot: spec.pivot(landmarks),
    bounds: boundsOverride || FULL_BOUNDS,
    meshCols: spec.meshCols,
    meshRows: spec.meshRows,
    physicsWeight: spec.physicsWeight,
    followHead: spec.followHead,
    source: 'nano-banana-3',
    ...(spec.crownWeld ? { crownWeld: true } : {}),
    ...(role === 'eyebrows' || role === 'brow_l' || role === 'brow_r' ? { animePass: 'brow_over_bangs' as const } : {}),
    ...(role === 'eye_closed' || role === 'eye_smile_l' || role === 'eye_smile_r' ? { animePass: 'lash_over_bangs' as const } : {}),
  };
}

export async function decomposeCharacterPipeline(
  cfg: ProviderConfig,
  imageUrl: string,
  options: {
    mode: 'native-layered' | 'full-parts';
    imageSize?: '1K' | '2K';
    aspectRatio?: string;
    precomputedLandmarks?: AvatarLandmarks;
    precomputedHasTwinTails?: boolean;
    /** Optional 1:1 HD Head ROI crop for full-body/small-head portraits (2x sharper facial features!) */
    headRoi?: { imageUrl: string; roiBox: RectNorm };
  },
  onProgress?: (ev: DecomposeProgressEvent) => void
): Promise<{
  parts: RigPart[];
  landmarks: AvatarLandmarks;
  cleanSourceUrl: string;
}> {
  let landmarks = options.precomputedLandmarks;
  let hasTwinTails = Boolean(options.precomputedHasTwinTails);

  const baseRoles: PartRole[] =
    options.mode === 'native-layered'
      ? ['back_hair', 'body', 'head_base', 'eye_closed', 'mouth_open', 'front_hair']
      : [
          'back_hair',
          'body',
          'head_base',
          'eye_l',
          'eye_r',
          'eye_l_pupil',
          'eye_r_pupil',
          'eye_closed',
          'eyebrows',
          'mouth',
          'mouth_open',
          'front_hair',
        ];

  if (!landmarks) {
    onProgress?.({
      step: 1,
      totalSteps: baseRoles.length + 1,
      stage: 'landmarks',
      message: 'Detecting facial landmarks, neck pivot & hair roots...',
    });
    const det = await detectCharacterLandmarks(cfg, imageUrl);
    landmarks = det.landmarks;
    if (options.precomputedHasTwinTails === undefined) {
      hasTwinTails = det.hasTwinTails;
    }
  }

  const roles: PartRole[] =
    options.mode === 'full-parts' && hasTwinTails
      ? ['back_hair', 'twin_tail_l', 'twin_tail_r', ...baseRoles.slice(1)]
      : baseRoles;

  const totalSteps = roles.length + 1;
  const parts: RigPart[] = [];
  const concurrency = 3;
  let completed = 1;

  for (let i = 0; i < roles.length; i += concurrency) {
    const batch = roles.slice(i, i + concurrency);
    const batchParts = await Promise.all(
      batch.map(async (role) => {
        const useRoi = Boolean(options.headRoi && isHeadRoiRole(role));
        const part = await regenerateSinglePartByRole(
          cfg,
          useRoi ? options.headRoi!.imageUrl : imageUrl,
          role,
          landmarks!,
          undefined,
          options.imageSize || '1K',
          useRoi ? '1:1' : (options.aspectRatio || '3:4'),
          useRoi ? options.headRoi!.roiBox : undefined
        );
        completed += 1;
        onProgress?.({
          step: completed,
          totalSteps,
          stage: `part:${role}`,
          message: `Extracted ${part.name} (${completed}/${totalSteps})`,
          part,
        });
        return part;
      })
    );
    parts.push(...batchParts);
  }

  // Bind Stencil clipping automatically for Pro split eyes
  const eyeL = parts.find((p) => p.role === 'eye_l');
  const eyeR = parts.find((p) => p.role === 'eye_r');
  for (const p of parts) {
    if ((p.role === 'eye_l_pupil' || p.role === 'eye_l_starry') && eyeL) p.clipBy = eyeL.id;
    if ((p.role === 'eye_r_pupil' || p.role === 'eye_r_starry') && eyeR) p.clipBy = eyeR.id;
  }

  parts.sort((a, b) => a.zIndex - b.zIndex);

  return {
    parts,
    landmarks,
    cleanSourceUrl: imageUrl,
  };
}
