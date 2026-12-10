/**
 * Universal Live Recolor, Lookbook & Modular Wardrobe Solver (Mixel Phase V2)
 *
 * Works across 100% of models (Mixel-Chan 2.0, Serena Lite, AND user uploads):
 * 1. Universal GPU HSL Recolor channels: Hair, Left Eye, Right Eye (Heterochromia!), Outfit, Accents
 * 2. 6 One-Click Studio Color Palettes + Saved Looks
 * 3. Modular Multi-Slot Wardrobe & Articulated Arm Pose Solver (`blocksArmPose` guard)
 * 4. Pure `appendGeneratedWardrobeItem` helper for AI 1-Click Outfit / Headwear Swaps
 */

import type {
  ArmPoseId,
  AvatarModel,
  HslTint,
  PartRole,
  RecolorChannelId,
  RecolorMap,
  RigPart,
  WardrobeConfig,
  WardrobeSlotId,
} from './types';

export interface WardrobeState {
  equipped: Partial<Record<WardrobeSlotId, string>>;
  armPose: ArmPoseId;
  eyeTintL?: HslTint;
  eyeTintR?: HslTint;
  /** Universal GPU HSL recolor overrides — works on ANY character even without wardrobe slots! */
  recolor?: RecolorMap;
}

export interface SolvedWardrobeResult {
  parts: RigPart[];
  effectiveArmPose: ArmPoseId;
  armPoseBlockedByCoat: boolean;
}

export interface UniversalColorPreset {
  id: string;
  nameEn: string;
  nameZh: string;
  swatch: string;
  recolor: RecolorMap;
}

export const DEFAULT_HSL_TINT: HslTint = {
  hueShift: 0,
  satScale: 1,
  lumScale: 1,
};

export function isNeutralTint(t?: HslTint | null): boolean {
  if (!t) return true;
  return (
    Math.abs(t.hueShift) < 0.5 &&
    Math.abs(t.satScale - 1) < 0.015 &&
    Math.abs(t.lumScale - 1) < 0.015
  );
}

/** Combine two HSL tint adjustments cleanly (e.g., Serena eye contact + user live recolor). */
export function combineHslTints(a?: HslTint, b?: HslTint): HslTint | undefined {
  const hasA = !isNeutralTint(a);
  const hasB = !isNeutralTint(b);
  if (!hasA && !hasB) return undefined;
  if (!hasA) return b;
  if (!hasB) return a;
  let hue = (a!.hueShift + b!.hueShift) % 360;
  if (hue > 180) hue -= 360;
  if (hue < -180) hue += 360;
  return {
    hueShift: hue,
    satScale: Math.max(0, Math.min(2.2, a!.satScale * b!.satScale)),
    lumScale: Math.max(0.5, Math.min(1.5, a!.lumScale * b!.lumScale)),
  };
}

/** Curated 1-click Live Recolor Palettes that immediately restyle ANY character at 60 FPS! */
export const UNIVERSAL_COLOR_PRESETS: UniversalColorPreset[] = [
  {
    id: 'original',
    nameEn: 'Original',
    nameZh: '原版配色',
    swatch: 'linear-gradient(135deg,#cbd5e1,#6366f1)',
    recolor: {},
  },
  {
    id: 'sakura_idol',
    nameEn: 'Sakura Idol',
    nameZh: '樱花偶像',
    swatch: 'linear-gradient(135deg,#fda4af,#f43f5e)',
    recolor: {
      hair: { hueShift: 95, satScale: 1.45, lumScale: 1.04 },
      eyeL: { hueShift: 120, satScale: 1.2, lumScale: 1.05 },
      eyeR: { hueShift: 120, satScale: 1.2, lumScale: 1.05 },
      outfit: { hueShift: 135, satScale: 1.1, lumScale: 1.03 },
      accent: { hueShift: 145, satScale: 1.25, lumScale: 1.04 },
    },
  },
  {
    id: 'cyber_mint',
    nameEn: 'Cyber Mint',
    nameZh: '赛博薄荷',
    swatch: 'linear-gradient(135deg,#45e0c8,#a855f7)',
    recolor: {
      hair: { hueShift: -58, satScale: 1.5, lumScale: 1.03 },
      eyeL: { hueShift: -42, satScale: 1.35, lumScale: 1.08 },
      eyeR: { hueShift: 82, satScale: 1.35, lumScale: 1.06 }, // Heterochromia!
      outfit: { hueShift: -28, satScale: 1.2, lumScale: 0.96 },
      accent: { hueShift: 52, satScale: 1.3, lumScale: 1.05 },
    },
  },
  {
    id: 'crimson_noir',
    nameEn: 'Crimson Noir',
    nameZh: '绯红暗夜',
    swatch: 'linear-gradient(135deg,#e11d48,#f59e0b)',
    recolor: {
      hair: { hueShift: 132, satScale: 1.55, lumScale: 0.88 },
      eyeL: { hueShift: 148, satScale: 1.4, lumScale: 1.06 },
      eyeR: { hueShift: -155, satScale: 1.35, lumScale: 1.08 }, // Ruby + Gold heterochromia
      outfit: { hueShift: 140, satScale: 1.25, lumScale: 0.9 },
      accent: { hueShift: 165, satScale: 1.3, lumScale: 1.02 },
    },
  },
  {
    id: 'golden_seraph',
    nameEn: 'Golden Seraph',
    nameZh: '圣光香槟',
    swatch: 'linear-gradient(135deg,#fde68a,#38bdf8)',
    recolor: {
      hair: { hueShift: -162, satScale: 1.55, lumScale: 1.08 },
      eyeL: { hueShift: -20, satScale: 1.25, lumScale: 1.08 },
      eyeR: { hueShift: -20, satScale: 1.25, lumScale: 1.08 },
      outfit: { hueShift: -148, satScale: 1.05, lumScale: 1.08 },
      accent: { hueShift: -135, satScale: 1.25, lumScale: 1.08 },
    },
  },
  {
    id: 'midnight_prism',
    nameEn: 'Midnight Prism',
    nameZh: '星夜棱镜',
    swatch: 'linear-gradient(135deg,#4f46e5,#2dd4bf)',
    recolor: {
      hair: { hueShift: 18, satScale: 1.45, lumScale: 0.84 },
      eyeL: { hueShift: -70, satScale: 1.4, lumScale: 1.12 },
      eyeR: { hueShift: 95, satScale: 1.4, lumScale: 1.12 },
      outfit: { hueShift: 26, satScale: 1.3, lumScale: 0.92 },
      accent: { hueShift: -55, satScale: 1.35, lumScale: 1.08 },
    },
  },
];

const HAIR_ROLES = new Set<PartRole>([
  'front_hair',
  'back_hair',
  'back_hair_mid',
  'back_hair_low',
  'twin_tail_l',
  'twin_tail_l_low',
  'twin_tail_r',
  'twin_tail_r_low',
  'side_hair_l',
  'side_hair_r',
  'ahoge',
  'eyebrows',
  'brow_l',
  'brow_r',
]);

const OUTFIT_ROLES = new Set<PartRole>([
  'body',
  'dress',
  'coat',
  'skirt_front',
  'skirt_back',
  'socks',
  'shoes',
]);

const ACCENT_ROLES = new Set<PartRole>([
  'ribbon',
  'necklace',
  'headwear',
  'accessory',
  'wing_back',
]);

export function resolveRecolorChannelForRole(role: PartRole): RecolorChannelId | null {
  if (role === 'eye_l_pupil' || role === 'eye_l') return 'eyeL';
  if (role === 'eye_r_pupil' || role === 'eye_r') return 'eyeR';
  if (HAIR_ROLES.has(role)) return 'hair';
  if (OUTFIT_ROLES.has(role)) return 'outfit';
  if (ACCENT_ROLES.has(role)) return 'accent';
  return null;
}

export function createInitialWardrobeState(config?: WardrobeConfig): WardrobeState {
  return {
    equipped: { ...(config?.defaultEquipped || {}) },
    armPose: config?.defaultArmPose || 'default',
    recolor: {},
  };
}

/**
 * Resolves visible layers, arm pose clipping guards (`blocksArmPose`), heterochromia eye contacts,
 * AND universal GPU HSL recolor channels cleanly without mutating the source AvatarModel.
 */
export function solveWardrobeParts(
  model: AvatarModel,
  state?: WardrobeState | null
): SolvedWardrobeResult {
  const recolor = state?.recolor;
  const hasAnyRecolor = Boolean(
    recolor &&
      (Object.values(recolor) as Array<HslTint | undefined>).some((t) => !isNeutralTint(t))
  );

  if (!model.wardrobe && !hasAnyRecolor && !state?.eyeTintL && !state?.eyeTintR) {
    return {
      parts: model.parts,
      effectiveArmPose: 'default',
      armPoseBlockedByCoat: false,
    };
  }

  const equipped = state?.equipped || {};
  const itemsById = new Map((model.wardrobe?.items || []).map((it) => [it.id, it]));

  let armPoseBlockedByCoat = false;
  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const item = itemsById.get(itemId);
    if (item?.blocksArmPose) {
      armPoseBlockedByCoat = true;
      break;
    }
  }

  const effectiveArmPose: ArmPoseId = armPoseBlockedByCoat
    ? 'default'
    : state?.armPose || model.wardrobe?.defaultArmPose || 'default';

  const equippedEyeItem = equipped.eyes ? itemsById.get(equipped.eyes) : undefined;
  const baseEyeTintL = state?.eyeTintL ?? equippedEyeItem?.tintL;
  const baseEyeTintR = state?.eyeTintR ?? equippedEyeItem?.tintR ?? baseEyeTintL;

  const resolvedParts: RigPart[] = model.parts.map((part) => {
    let visible = part.visible;
    let tint = part.tint;

    if (model.wardrobe && part.wardrobeSlot && part.wardrobeItemId) {
      const selectedId = equipped[part.wardrobeSlot];
      if (selectedId !== undefined) {
        visible = part.visible && selectedId === part.wardrobeItemId;
      }
    }

    if (model.wardrobe && part.armPose) {
      const matchesArmPose =
        (part.role === 'arm_l' &&
          ((effectiveArmPose === 'default' && part.armPose === 'default') ||
            (effectiveArmPose === 'hip' && part.armPose === 'default') ||
            (effectiveArmPose === 'collarbone' && part.armPose === 'queen') ||
            (effectiveArmPose === 'queen' && part.armPose === 'queen'))) ||
        (part.role === 'arm_r' &&
          ((effectiveArmPose === 'default' && part.armPose === 'default') ||
            (effectiveArmPose === 'collarbone' && part.armPose === 'default') ||
            (effectiveArmPose === 'hip' && part.armPose === 'queen') ||
            (effectiveArmPose === 'queen' && part.armPose === 'queen'))) ||
        part.armPose === effectiveArmPose;
      visible = part.visible && matchesArmPose;
    }

    // Apply modular eye contact tints + universal channel recolor
    const channel = resolveRecolorChannelForRole(part.role);
    const channelTint = channel && recolor ? recolor[channel] : undefined;

    if (channel === 'eyeL') {
      tint = combineHslTints(combineHslTints(tint, baseEyeTintL), channelTint);
    } else if (channel === 'eyeR') {
      tint = combineHslTints(combineHslTints(tint, baseEyeTintR), channelTint);
    } else if (channelTint) {
      tint = combineHslTints(tint, channelTint);
    }

    if (visible === part.visible && tint === part.tint) return part;
    return { ...part, visible, tint };
  });

  return {
    parts: resolvedParts,
    effectiveArmPose,
    armPoseBlockedByCoat,
  };
}

/**
 * Pure helper for AI 1-Click Outfit / Headwear Swap:
 * Appends a newly generated RigPart into `model.wardrobe` for the requested slot,
 * preserving existing base layers as an "Original" toggleable option so the user can
 * flip between Original and every AI-generated look with zero destructive loss.
 */
export function appendGeneratedWardrobeItem(
  model: AvatarModel,
  slot: Extract<WardrobeSlotId, 'dress' | 'coat' | 'headwear' | 'hair'>,
  itemLabel: string,
  generatedPart: RigPart
): { model: AvatarModel; itemId: string } {
  const itemId = `ai_${slot}_${Date.now().toString(36)}`;
  const origId = `orig_${slot}`;

  const existingWardrobe: WardrobeConfig = model.wardrobe
    ? {
        ...model.wardrobe,
        slots: [...model.wardrobe.slots],
        items: [...model.wardrobe.items],
        defaultEquipped: { ...model.wardrobe.defaultEquipped },
      }
    : {
        slots: [],
        items: [],
        defaultEquipped: {},
      };

  const parts = model.parts.map((p) => ({ ...p }));

  if (!existingWardrobe.slots.includes(slot)) {
    existingWardrobe.slots.push(slot);
  }

  // Ensure an Original / None option exists for this slot so the user can always switch back!
  const hasSlotItems = existingWardrobe.items.some((it) => it.slot === slot);
  if (!hasSlotItems) {
    const slotMatchRoles: Record<typeof slot, PartRole[]> = {
      dress: ['dress', 'body', 'skirt_front'],
      coat: ['coat'],
      headwear: ['headwear', 'accessory'],
      hair: ['front_hair'],
    };
    const matchSet = new Set<PartRole>(slotMatchRoles[slot]);
    let taggedExisting = false;
    for (const p of parts) {
      if (matchSet.has(p.role) && !p.wardrobeSlot) {
        p.wardrobeSlot = slot;
        p.wardrobeItemId = origId;
        taggedExisting = true;
      }
    }
    existingWardrobe.items.push({
      id: origId,
      slot,
      name: taggedExisting ? '原版默认' : '无',
      nameEn: taggedExisting ? 'Original' : 'None',
    });
    existingWardrobe.defaultEquipped[slot] = origId;
  }

  existingWardrobe.items.push({
    id: itemId,
    slot,
    name: itemLabel,
    nameEn: itemLabel,
    swatch: '#45e0c8',
  });

  const taggedNewPart: RigPart = {
    ...generatedPart,
    id: `${generatedPart.id}_${itemId}`,
    name: `${itemLabel} (AI)`,
    wardrobeSlot: slot,
    wardrobeItemId: itemId,
    visible: true,
    // Position coat/headwear cleanly on top of body/bangs
    zIndex:
      slot === 'headwear'
        ? 76
        : slot === 'coat'
        ? 31
        : slot === 'hair'
        ? 70
        : 26,
  };

  parts.push(taggedNewPart);

  return {
    itemId,
    model: {
      ...model,
      wardrobe: existingWardrobe,
      parts,
    },
  };
}
