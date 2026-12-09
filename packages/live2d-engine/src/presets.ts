import type {
  AvatarLandmarks,
  ExpressionId,
  MotionId,
  PartRole,
  RigParams,
  VowelId,
} from './types';

export const DEFAULT_RIG_PARAMS: RigParams = {
  angleX: 0,
  angleY: 0,
  angleZ: 0,
  eyeLOpen: 1,
  eyeROpen: 1,
  eyeLSmile: 0,
  eyeRSmile: 0,
  eyeBallX: 0,
  eyeBallY: 0,
  eyeStarry: 0,
  browY: 0,
  browLY: 0,
  browRY: 0,
  browLAngle: 0,
  browRAngle: 0,
  mouthOpenY: 0,
  mouthForm: 0.25,
  mouthFunnel: 0,
  mouthPucker: 0,
  mouthX: 0,
  cheekPuff: 0,
  cheekBlush: 0.2,
  bodyAngleX: 0,
  bodyAngleY: 0,
  bodyAngleZ: 0,
  armL: 0,
  armR: 0,
  breath: 0,
  physicsStrength: 1.0,
  bustPhysics: 0.35,
  hairPhysics: 0.7,
  eyeJellyIntensity: 1.0,
  wind: 0.32,
};

export interface ExpressionPreset {
  id: ExpressionId;
  label: string;
  sublabel: string;
  accent: string;
  overrides: Partial<RigParams>;
}

export const EXPRESSION_PRESETS: ExpressionPreset[] = [
  {
    id: 'normal',
    label: '默认',
    sublabel: 'Neutral',
    accent: '#4f46e5',
    overrides: {
      eyeLOpen: 1.0,
      eyeROpen: 1.0,
      eyeLSmile: 0,
      eyeRSmile: 0,
      eyeStarry: 0,
      browY: 0,
      browLY: 0,
      browRY: 0,
      browLAngle: 0,
      browRAngle: 0,
      mouthOpenY: 0,
      mouthForm: 0.25,
      mouthFunnel: 0,
      mouthPucker: 0,
      mouthX: 0,
      cheekPuff: 0,
      cheekBlush: 0.2,
      angleZ: 0,
    },
  },
  {
    id: 'happy',
    label: '开心',
    sublabel: 'Happy',
    accent: '#0ea5e9',
    overrides: {
      eyeLOpen: 0.94,
      eyeROpen: 0.94,
      eyeLSmile: 0.72,
      eyeRSmile: 0.72,
      eyeStarry: 0.35,
      browY: 0.45,
      browLY: 0.45,
      browRY: 0.45,
      mouthOpenY: 0.76,
      mouthForm: 1.0,
      cheekBlush: 0.72,
    },
  },
  {
    id: 'wink',
    label: '俏皮眨眼',
    sublabel: 'Wink',
    accent: '#10b981',
    overrides: {
      eyeLOpen: 0.0,
      eyeROpen: 1.02,
      eyeLSmile: 1.0,
      eyeRSmile: 0.4,
      eyeStarry: 0.25,
      browY: 0.32,
      browLY: 0.2,
      browRY: 0.45,
      mouthOpenY: 0.46,
      mouthForm: 0.9,
      mouthX: 0.35,
      cheekBlush: 0.55,
      angleZ: 8,
      angleX: 6,
    },
  },
  {
    id: 'blush',
    label: '害羞微醺',
    sublabel: 'Shy',
    accent: '#f43f5e',
    overrides: {
      eyeLOpen: 0.82,
      eyeROpen: 0.82,
      browY: 0.3,
      browLY: 0.3,
      browRY: 0.3,
      browLAngle: 0.45,
      browRAngle: 0.45,
      mouthOpenY: 0.14,
      mouthForm: -0.35,
      mouthPucker: 0.82,
      cheekPuff: 0.65,
      cheekBlush: 0.92,
      angleY: -7,
      angleZ: 6,
      eyeBallX: -0.28,
      eyeBallY: -0.22,
    },
  },
  {
    id: 'tsun',
    label: '傲娇',
    sublabel: 'Tsun',
    accent: '#f59e0b',
    overrides: {
      eyeLOpen: 0.84,
      eyeROpen: 0.84,
      browY: -0.72,
      browLY: -0.72,
      browRY: -0.72,
      browLAngle: -0.5,
      browRAngle: -0.5,
      mouthOpenY: 0.0,
      mouthForm: -0.45,
      cheekBlush: 0.52,
      angleX: -9,
      angleY: -4,
      angleZ: -5,
      eyeBallX: 0.45,
      eyeBallY: 0.1,
    },
  },
  {
    id: 'surprised',
    label: '星芒惊喜',
    sublabel: 'Starry',
    accent: '#06b6d4',
    overrides: {
      eyeLOpen: 1.18,
      eyeROpen: 1.18,
      eyeStarry: 1.0,
      browY: 0.9,
      browLY: 0.9,
      browRY: 0.9,
      mouthOpenY: 0.82,
      mouthFunnel: 0.9,
      mouthPucker: 0.42,
      cheekBlush: 0.45,
      angleY: 6,
    },
  },
  {
    id: 'sleepy',
    label: '慵懒半阖',
    sublabel: 'Sleepy',
    accent: '#6366f1',
    overrides: {
      eyeLOpen: 0.0,
      eyeROpen: 0.0,
      browY: -0.22,
      browLY: -0.22,
      browRY: -0.22,
      mouthOpenY: 0.18,
      mouthFunnel: 0.45,
      cheekBlush: 0.35,
      angleY: -8,
      angleZ: -6,
    },
  },
  {
    id: 'smug',
    label: '得意轻笑',
    sublabel: 'Smug',
    accent: '#a855f7',
    overrides: {
      eyeLOpen: 0.72,
      eyeROpen: 0.66,
      eyeLSmile: 0.45,
      eyeRSmile: 0.45,
      browLY: 0.3,
      browRY: -0.22,
      browY: 0.05,
      mouthOpenY: 0,
      mouthForm: 0.85,
      mouthX: 0.65,
      cheekBlush: 0.32,
    },
  },
];

export interface VowelPreset {
  id: VowelId;
  label: string;
  kana: string;
  params: Partial<RigParams>;
}

export const VOWEL_PRESETS: VowelPreset[] = [
  { id: 'REST', label: '闭', kana: '–', params: { mouthOpenY: 0, mouthForm: 0.25, mouthFunnel: 0, mouthPucker: 0, mouthX: 0 } },
  { id: 'A', label: 'A', kana: 'あ', params: { mouthOpenY: 0.92, mouthForm: 0.45, mouthFunnel: 0.15, mouthPucker: 0, mouthX: 0 } },
  { id: 'I', label: 'I', kana: 'い', params: { mouthOpenY: 0.34, mouthForm: 1.0, mouthFunnel: 0, mouthPucker: 0, mouthX: 0 } },
  { id: 'U', label: 'U', kana: 'う', params: { mouthOpenY: 0.42, mouthForm: -0.45, mouthFunnel: 0.55, mouthPucker: 0.92, mouthX: 0 } },
  { id: 'E', label: 'E', kana: 'え', params: { mouthOpenY: 0.62, mouthForm: 0.65, mouthFunnel: 0.05, mouthPucker: 0, mouthX: 0 } },
  { id: 'O', label: 'O', kana: 'お', params: { mouthOpenY: 0.82, mouthForm: -0.35, mouthFunnel: 0.95, mouthPucker: 0.48, mouthX: 0 } },
];

export interface MotionPreset {
  id: MotionId;
  label: string;
  sublabel: string;
  durationMs: number;
}

export const MOTION_PRESETS: MotionPreset[] = [
  { id: 'nod', label: '点头', sublabel: 'Nod', durationMs: 1350 },
  { id: 'tilt', label: '歪头', sublabel: 'Tilt', durationMs: 1800 },
  { id: 'talk', label: '说话', sublabel: 'Talk', durationMs: 2600 },
  { id: 'breeze', label: '微风', sublabel: 'Breeze', durationMs: 2800 },
  { id: 'bounce', label: '跳跃', sublabel: 'Bounce', durationMs: 1100 },
];

export const DEFAULT_LANDMARKS: AvatarLandmarks = {
  headPivot: { x: 0.5, y: 0.54 },
  headCenter: { x: 0.5, y: 0.37 },
  faceRadius: { rx: 0.145, ry: 0.155 },
  leftEye: { x: 0.425, y: 0.375, w: 0.088, h: 0.056 },
  rightEye: { x: 0.575, y: 0.375, w: 0.088, h: 0.056 },
  mouth: { x: 0.5, y: 0.468, w: 0.062, h: 0.038 },
  leftBrow: { x: 0.425, y: 0.328, w: 0.082 },
  rightBrow: { x: 0.575, y: 0.328, w: 0.082 },
  leftCheek: { x: 0.395, y: 0.425 },
  rightCheek: { x: 0.605, y: 0.425 },
  bustCenter: { x: 0.5, y: 0.69, w: 0.3, h: 0.2 },
  hairRootL: { x: 0.33, y: 0.19 },
  hairRootR: { x: 0.67, y: 0.19 },
  bangsRoot: { x: 0.5, y: 0.16 },
};

export interface PartRoleMeta {
  label: string;
  color: string;
  defaultZ: number;
  defaultDepth: number;
  defaultFollowHead: number;
  defaultPhysics: number;
}

export const PART_ROLE_META: Record<PartRole, PartRoleMeta> = {
  back_hair: { label: '后发', color: '#8b5cf6', defaultZ: 10, defaultDepth: -0.68, defaultFollowHead: 0.85, defaultPhysics: 0.65 },
  back_hair_mid: { label: '后发中层', color: '#7c3aed', defaultZ: 12, defaultDepth: -0.58, defaultFollowHead: 0.88, defaultPhysics: 0.7 },
  wing_back: { label: '背翼/光环', color: '#ec4899', defaultZ: 8, defaultDepth: -0.75, defaultFollowHead: 0.05, defaultPhysics: 0.65 },
  skirt_back: { label: '后裙摆', color: '#6366f1', defaultZ: 14, defaultDepth: -0.35, defaultFollowHead: 0.0, defaultPhysics: 0.95 },
  twin_tail_l: { label: '左双马尾', color: '#a855f7', defaultZ: 15, defaultDepth: -0.48, defaultFollowHead: 0.9, defaultPhysics: 1.0 },
  twin_tail_r: { label: '右双马尾', color: '#a855f7', defaultZ: 16, defaultDepth: -0.48, defaultFollowHead: 0.9, defaultPhysics: 1.0 },
  body: { label: '身体/服装', color: '#ec4899', defaultZ: 25, defaultDepth: -0.15, defaultFollowHead: 0.08, defaultPhysics: 0.35 },
  neck: { label: '颈部柱体', color: '#f97316', defaultZ: 28, defaultDepth: -0.08, defaultFollowHead: 0.42, defaultPhysics: 0.0 },
  neck_shadow: { label: '颈影', color: '#9a3412', defaultZ: 29, defaultDepth: -0.06, defaultFollowHead: 0.65, defaultPhysics: 0.0 },
  arm_l: { label: '左臂', color: '#db2777', defaultZ: 26, defaultDepth: 0.06, defaultFollowHead: 0.04, defaultPhysics: 0.25 },
  arm_r: { label: '右臂', color: '#db2777', defaultZ: 27, defaultDepth: 0.06, defaultFollowHead: 0.04, defaultPhysics: 0.25 },
  socks: { label: '丝袜/腿饰', color: '#475569', defaultZ: 26, defaultDepth: -0.1, defaultFollowHead: 0.0, defaultPhysics: 0.05 },
  shoes: { label: '鞋履', color: '#334155', defaultZ: 27, defaultDepth: -0.08, defaultFollowHead: 0.0, defaultPhysics: 0.0 },
  dress: { label: '礼服/主装', color: '#e11d48', defaultZ: 30, defaultDepth: 0.04, defaultFollowHead: 0.05, defaultPhysics: 0.55 },
  coat: { label: '外套/披风', color: '#be185d', defaultZ: 32, defaultDepth: 0.08, defaultFollowHead: 0.06, defaultPhysics: 0.6 },
  necklace: { label: '项链/领结', color: '#f59e0b', defaultZ: 33, defaultDepth: 0.1, defaultFollowHead: 0.16, defaultPhysics: 0.35 },
  skirt_front: { label: '前裙摆', color: '#254edb', defaultZ: 31, defaultDepth: 0.12, defaultFollowHead: 0.0, defaultPhysics: 0.85 },
  ribbon: { label: '飘带', color: '#06b6d4', defaultZ: 34, defaultDepth: 0.14, defaultFollowHead: 0.15, defaultPhysics: 0.9 },
  ear_l: { label: '左耳', color: '#fbbf24', defaultZ: 38, defaultDepth: -0.45, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  ear_r: { label: '右耳', color: '#fbbf24', defaultZ: 39, defaultDepth: -0.45, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  head_base: { label: '脸部基底', color: '#f59e0b', defaultZ: 40, defaultDepth: 0.02, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  cheek_blush: { label: '腮红', color: '#fb7185', defaultZ: 42, defaultDepth: 0.15, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  nose: { label: '鼻尖', color: '#ea580c', defaultZ: 48, defaultDepth: 0.85, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l: { label: '左眼', color: '#38bdf8', defaultZ: 50, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r: { label: '右眼', color: '#38bdf8', defaultZ: 51, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_sclera: { label: '左眼白', color: '#7dd3fc', defaultZ: 49, defaultDepth: 0.3, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_sclera: { label: '右眼白', color: '#7dd3fc', defaultZ: 50, defaultDepth: 0.3, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_pupil: { label: '左瞳孔/虹膜', color: '#0ea5e9', defaultZ: 52, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_pupil: { label: '右瞳孔/虹膜', color: '#0ea5e9', defaultZ: 53, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_highlight: { label: '左果冻高光', color: '#e0f2fe', defaultZ: 53, defaultDepth: 0.45, defaultFollowHead: 1.0, defaultPhysics: 0.4 },
  eye_r_highlight: { label: '右果冻高光', color: '#e0f2fe', defaultZ: 54, defaultDepth: 0.45, defaultFollowHead: 1.0, defaultPhysics: 0.4 },
  eye_l_starry: { label: '左星芒眼', color: '#22d3ee', defaultZ: 54, defaultDepth: 0.46, defaultFollowHead: 1.0, defaultPhysics: 0.3 },
  eye_r_starry: { label: '右星芒眼', color: '#22d3ee', defaultZ: 55, defaultDepth: 0.46, defaultFollowHead: 1.0, defaultPhysics: 0.3 },
  eye_l_lashes_lower: { label: '左下睫毛', color: '#0284c7', defaultZ: 55, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_lashes_lower: { label: '右下睫毛', color: '#0284c7', defaultZ: 55, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_l_lashes_upper: { label: '左上睫毛', color: '#0369a1', defaultZ: 56, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  eye_r_lashes_upper: { label: '右上睫毛', color: '#0369a1', defaultZ: 56, defaultDepth: 0.42, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  eye_l_crease: { label: '左双眼皮', color: '#38bdf8', defaultZ: 56, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_r_crease: { label: '右双眼皮', color: '#38bdf8', defaultZ: 56, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed: { label: '闭眼图层', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed_l: { label: '左闭眼', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_closed_r: { label: '右闭眼', color: '#60a5fa', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_smile_l: { label: '左笑眼弧线', color: '#93c5fd', defaultZ: 58, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eye_smile_r: { label: '右笑眼弧线', color: '#93c5fd', defaultZ: 58, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  eyebrows: { label: '眉毛', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  brow_l: { label: '左眉', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  brow_r: { label: '右眉', color: '#fb923c', defaultZ: 60, defaultDepth: 0.4, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth: { label: '嘴巴(闭)', color: '#f43f5e', defaultZ: 56, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_open: { label: '嘴巴(张)', color: '#fb7185', defaultZ: 57, defaultDepth: 0.36, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_cavity: { label: '口腔内壁', color: '#be123c', defaultZ: 55, defaultDepth: 0.32, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_tongue: { label: '舌头', color: '#fb7185', defaultZ: 56, defaultDepth: 0.34, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_teeth: { label: '牙齿', color: '#f8fafc', defaultZ: 56, defaultDepth: 0.35, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_lip_open: { label: '开口唇线', color: '#e11d48', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  mouth_pout: { label: '嘟嘴唇', color: '#f43f5e', defaultZ: 57, defaultDepth: 0.38, defaultFollowHead: 1.0, defaultPhysics: 0.0 },
  side_hair_l: { label: '左侧鬓发', color: '#a855f7', defaultZ: 68, defaultDepth: 0.48, defaultFollowHead: 1.0, defaultPhysics: 0.6 },
  side_hair_r: { label: '右侧鬓发', color: '#a855f7', defaultZ: 69, defaultDepth: 0.48, defaultFollowHead: 1.0, defaultPhysics: 0.6 },
  front_hair: { label: '前刘海/鬓角', color: '#c084fc', defaultZ: 70, defaultDepth: 0.56, defaultFollowHead: 1.0, defaultPhysics: 0.45 },
  ahoge: { label: '呆毛', color: '#d8b4fe', defaultZ: 72, defaultDepth: 0.6, defaultFollowHead: 1.0, defaultPhysics: 0.9 },
  headwear: { label: '头饰/角冠', color: '#f472b6', defaultZ: 78, defaultDepth: 0.65, defaultFollowHead: 1.0, defaultPhysics: 0.25 },
  accessory: { label: '配饰/蝴蝶结', color: '#f472b6', defaultZ: 80, defaultDepth: 0.65, defaultFollowHead: 1.0, defaultPhysics: 0.5 },
  custom: { label: '自定义部件', color: '#94a3b8', defaultZ: 60, defaultDepth: 0.1, defaultFollowHead: 0.6, defaultPhysics: 0.25 },
};

export const CHARACTER_PROMPT_PRESETS = [
  {
    title: 'Mixel 星棱银发看板娘',
    tag: '官方风格',
    prompt:
      '日系高清 Live2D 商用 VTuber 半身立绘，银薰衣草色柔顺双马尾配靛蓝青色棱镜发卡，蓝紫宝石质感大眼，身穿白色荷叶边衬衫配深蓝短款机能小外套与青金领结，正面平视镜头，对称构图，自然闭嘴微笑，手臂自然垂放身体两侧，精致赛璐璐插画，线条锐利干净',
  },
  {
    title: '哥特双马尾少女',
    tag: 'Live2D 经典',
    prompt:
      '哥特萝莉风二次元美少女VTuber半身立绘，炭黑色光泽双马尾配黑色丝带蝴蝶结，柔顺齐刘海，绯红色闪亮大眼睛，右眼下方有可爱泪痣，身穿藕粉色荷叶边蕾丝衬衫配黑色爱心领结和颈环，正面平视镜头，对称构图，自然闭嘴中性表情，手臂自然垂放身体两侧不遮挡服装，高清日系赛璐璐插画',
  },
  {
    title: '樱花和风狐耳巫女',
    tag: '古风和风',
    prompt:
      '和风二次元狐耳少女VTuber半身立绘，浅粉色长直发配毛茸茸白粉渐变狐狸耳朵与金色铃铛红丝带发饰，琥珀金色温柔大眼睛，身穿改良红白巫女服配金色流苏蝴蝶结，正面平视镜头，对称构图，温柔中性表情，高清日系Live2D立绘质感',
  },
  {
    title: '星辰学院魔法少年',
    tag: '少年风',
    prompt:
      '日系二次元奇幻学院风美少年VTuber半身立绘，深蓝星空色微卷短发配金色星芒耳坠，翡翠绿色清澈眼睛，身穿深蓝金边学院风披风与白色立领衬衣配蓝宝石领针，正面平视镜头，标准Live2D对称半身构图，清爽中性表情，高清赛璐璐画风',
  },
];
