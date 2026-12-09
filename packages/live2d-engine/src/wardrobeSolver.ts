/**
 * Modular Multi-Slot Wardrobe & Articulated Arm Pose Solver
 * Generalized from Velvet Atelier V2 (`games/velvet-atelier/src/wardrobe/solver.ts`).
 */

import type {
  ArmPoseId,
  AvatarModel,
  HslTint,
  RigPart,
  WardrobeConfig,
  WardrobeSlotId,
} from './types';

export interface WardrobeState {
  equipped: Partial<Record<WardrobeSlotId, string>>;
  armPose: ArmPoseId;
  eyeTintL?: HslTint;
  eyeTintR?: HslTint;
}

export interface SolvedWardrobeResult {
  parts: RigPart[];
  effectiveArmPose: ArmPoseId;
  armPoseBlockedByCoat: boolean;
}

export function createInitialWardrobeState(config?: WardrobeConfig): WardrobeState {
  return {
    equipped: { ...(config?.defaultEquipped || {}) },
    armPose: config?.defaultArmPose || 'default',
  };
}

/**
 * Resolves visible layers, arm pose clipping guards (`blocksArmPose`), and heterochromia
 * eye tints cleanly without mutating the source AvatarModel.
 */
export function solveWardrobeParts(
  model: AvatarModel,
  state?: WardrobeState | null
): SolvedWardrobeResult {
  if (!model.wardrobe || !state) {
    return {
      parts: model.parts,
      effectiveArmPose: 'default',
      armPoseBlockedByCoat: false,
    };
  }

  const equipped = state.equipped;
  const itemsById = new Map(model.wardrobe.items.map((it) => [it.id, it]));

  // Check if any currently equipped coat/dress blocks custom arm poses
  let armPoseBlockedByCoat = false;
  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const item = itemsById.get(itemId);
    if (item?.blocksArmPose) {
      armPoseBlockedByCoat = true;
      break;
    }
  }

  const effectiveArmPose: ArmPoseId = armPoseBlockedByCoat ? 'default' : state.armPose;

  // Eye contact tint overrides (supports heterochromia!)
  const equippedEyeItem = equipped.eyes ? itemsById.get(equipped.eyes) : undefined;
  const eyeTintL = state.eyeTintL ?? equippedEyeItem?.tintL;
  const eyeTintR = state.eyeTintR ?? equippedEyeItem?.tintR ?? eyeTintL;

  const resolvedParts: RigPart[] = model.parts.map((part) => {
    let visible = part.visible;
    let tint = part.tint;

    if (part.wardrobeSlot && part.wardrobeItemId) {
      const selectedId = equipped[part.wardrobeSlot];
      visible = part.visible && selectedId === part.wardrobeItemId;
    }

    if (part.armPose) {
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

    if ((part.role === 'eye_l_pupil' || part.role === 'eye_l') && eyeTintL) {
      tint = eyeTintL;
    } else if ((part.role === 'eye_r_pupil' || part.role === 'eye_r') && eyeTintR) {
      tint = eyeTintR;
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
