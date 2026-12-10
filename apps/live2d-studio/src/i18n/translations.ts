import type {
  ArmPoseId,
  CameraPresetId,
  ExpressionId,
  MotionId,
  StageBackground,
  StageLighting,
  StageStickerId,
  VowelId,
  WardrobeSlotId,
} from '@mixel/live2d-engine';
import type { CreatorProviderMode } from '@mixel/live2d-creator';

export type LocaleId = 'en' | 'ja' | 'zh-CN' | 'zh-TW' | 'ko';

export const DEFAULT_STUDIO_LOCALE: LocaleId = 'en';

export const LOCALE_OPTIONS: Array<{ id: LocaleId; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
  { id: 'zh-CN', label: '简体中文' },
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'ko', label: '한국어' },
];

export function resolveStudioLocale(raw?: string | null): LocaleId {
  if (!raw) return DEFAULT_STUDIO_LOCALE;
  const v = raw.trim().toLowerCase();
  if (v === 'en' || v.startsWith('en-')) return 'en';
  if (v === 'zh-cn' || v === 'zh-hans' || v === 'zh') return 'zh-CN';
  if (v === 'zh-tw' || v === 'zh-hant' || v === 'zh-hk') return 'zh-TW';
  if (v === 'ja' || v === 'ja-jp') return 'ja';
  if (v === 'ko' || v === 'ko-kr') return 'ko';
  return DEFAULT_STUDIO_LOCALE;
}

export interface LabelPair {
  label: string;
  sub: string;
}

export interface StylePromptChip {
  label: string;
  prompt: string;
}

export interface ProviderLocaleInfo {
  label: string;
  shortLabel: string;
  badge: string;
  keyUrlLabel: string;
  desc: string;
}

export interface StudioStrings {
  appName: string;
  appTagline: string;
  createBtn: string;
  exportBtn: string;
  vaultBtn: string;
  apiBtn: string;
  recordStart: string;
  recordStop: string;
  modeAuto: string;
  modeCursor: string;
  modeWebcam: string;
  modeManual: string;

  // Rail & Tabs
  railActor: string;
  railLayers: string;
  railPerform: string;
  railWardrobe: string;
  railSculpt: string;
  railStage: string;
  railRig: string;
  tabExpr: string;
  tabParams: string;
  tabWardrobe: string;
  tabPhysics: string;
  tabRig: string;

  // Stage HUD & Director Dock
  layersUnit: string;
  blinkBtn: string;
  blinkTooltip: string;
  slowMoBtn: string;
  slowMoActive: string;
  slowMoTooltip: string;
  resetCameraTooltip: string;
  directorFrameTooltip: string;
  micQuickTooltip: string;
  toggleInspectorTooltip: string;
  stageHint: string;
  directorShowreels: string;
  directorStopReel: string;
  directorLiveCue: string;
  directorExpressions: string;
  directorMotions: string;
  directorProps: string;
  stickers: Record<StageStickerId, string>;
  clearStickers: string;
  cheekReactionLabels: {
    shy: string;
    jito: string;
    puffed: string;
  };
  cameraPresets: Record<CameraPresetId, string>;
  lightingLabel: string;
  lightingPresets: Record<StageLighting, string>;
  patReactionToast: string;

  // Expressions, Vowels, Motions, Idle Acts, Showreels
  expressionsTitle: string;
  expressionIntensity: string;
  expressionGroups: {
    all: string;
    warm: string;
    playful: string;
    dramatic: string;
    calm: string;
  };
  expressions: Record<ExpressionId, LabelPair>;
  vowelsTitle: string;
  vowels: Record<VowelId, string>;
  motionsTitle: string;
  motions: Record<MotionId, LabelPair>;
  idleActs: Record<string, string>;
  showreels: Record<string, string>;

  // Fine Parameters
  resetAll: string;
  paramGroupHead: string;
  paramGroupEyes: string;
  paramGroupMouth: string;
  paramGroupBody: string;
  paramAngleX: string;
  paramAngleY: string;
  paramAngleZ: string;
  paramEyeLOpen: string;
  paramEyeROpen: string;
  paramEyeLSmile: string;
  paramEyeRSmile: string;
  paramEyeBallX: string;
  paramEyeBallY: string;
  paramEyeStarry: string;
  paramBrowY: string;
  paramMouthOpenY: string;
  paramMouthForm: string;
  paramMouthFunnel: string;
  paramMouthPucker: string;
  paramCheekPuff: string;
  paramCheekBlush: string;
  paramBodyAngleX: string;
  paramBodyAngleY: string;
  paramBodyAngleZ: string;
  paramArmL: string;
  paramArmR: string;

  // Wardrobe
  armPose: string;
  armPoseLockedByCoat: string;
  wardrobeEmptyTitle: string;
  wardrobeEmptyDesc: string;
  wardrobeSwitchSerenaBtn: string;
  recolorStudioTitle: string;
  recolorChannels: { hair: string; eyeL: string; eyeR: string; outfit: string; accent: string };
  recolorHue: string;
  recolorSat: string;
  recolorLum: string;
  recolorReset: string;
  savedLooksTitle: string;
  saveLookBtn: string;
  aiWardrobeTitle: string;
  aiWardrobeDesc: string;
  aiWardrobePromptPlaceholder: string;
  aiWardrobeGenerateBtn: string;
  aiWardrobeBusy: string;
  customPropsTitle: string;
  customPropsUploadBtn: string;
  customPropsDragHint: string;
  customPropsPinLabel: string;
  customPropsPinTargets: {
    head_top: string;
    temple_l: string;
    temple_r: string;
    eyes: string;
    body: string;
    stage: string;
  };
  customPropsScale: string;
  customPropsRotate: string;
  customPropsFlip: string;
  wardrobeSlots: Record<WardrobeSlotId, string>;
  armPoses: Record<ArmPoseId, string>;

  // Physics & Stage
  hipWaveToggle: string;
  hipWaveAmp: string;
  hipWaveSpeed: string;
  physicsEnable: string;
  autoBlink: string;
  autoBreath: string;
  animePasses: string;
  directorFrameToggle: string;
  physicsStrength: string;
  hairPhysics: string;
  eyeJellyIntensity: string;
  bustPhysics: string;
  ambientWind: string;
  stageBackdropTitle: string;
  stageBackdrops: Record<StageBackground, string>;
  virtualRoomsTitle: string;
  foregroundDeskToggle: string;
  roomLightBlendLabel: string;
  bgBlurLabel: string;
  customBgUploadBtn: string;
  // Phase A1: Audio Mixer, BGM, Ambience & Voice TTS Director
  bgmQuickTooltip: string;
  audioStudioTitle: string;
  bgmPlayBtn: string;
  bgmPauseBtn: string;
  bgmAutoMatchRoom: string;
  bgmUploadBtn: string;
  ambienceTitle: string;
  ambienceLabels: { none: string; rain: string; breeze_chime: string; cafe_vinyl: string; cosmic: string };
  mixerBgmVol: string;
  mixerAmbVol: string;
  mixerVoiceVol: string;
  mixerSfxVol: string;
  voiceStudioTitle: string;
  voiceModeBrowser: string;
  voiceModeHosted: string;
  voiceModeNeural: string;
  voiceUploadClipBtn: string;
  voiceScriptPlaceholder: string;
  voiceSpeakBtn: string;
  voiceStopBtn: string;
  voiceReplayBtn: string;
  voiceDownloadBtn: string;
  voicePitch: string;
  voiceRate: string;
  voiceSystemVoice: string;
  voiceTagHint: string;
  voiceLangLabel: string;
  voicePersonaLabel: string;
  voiceTeaseOnClick: string;
  voiceIntroBtn: string;
  voiceHostedHint: string;

  // Rig & Tracking
  rigDebugTitle: string;
  calibrateAnchors: string;
  showMesh: string;
  webcamConsoleTitle: string;
  webcamSearching: string;
  privacyMode: string;
  micLipSync: string;
  oneEuroSmoothing: string;
  calibrateNeutral: string;
  vtuberStartCam: string;
  vtuberStopCam: string;
  vtuberAfkBadge: string;
  vtuberCameraLabel: string;
  vtuberMicLabel: string;
  vtuberDefaultDevice: string;
  vtuberPresets: { natural: string; expressive: string; steady: string };
  vtuberHybridLip: string;
  vtuberPositionParallax: string;
  vtuberAfkSleep: string;
  vtuberAutoEmotion: string;
  vtuberMirrorCam: string;
  vtuberInvertYaw: string;
  vtuberHeadSens: string;
  vtuberEyeSens: string;
  vtuberMouthSens: string;
  vtuberDeadzone: string;
  obsPopoutTitle: string;
  obsAspectGuide: string;
  obsPopout16x9: string;
  obsPopout9x16: string;
  obsPopoutHint: string;
  anchorBanner: string;
  webglInitFailed: string;
  webcamStartFailed: string;
  landmarkPins: {
    headPivot: string;
    headCenter: string;
    leftEye: string;
    rightEye: string;
    mouth: string;
    hairRootL: string;
    hairRootR: string;
    bustCenter: string;
  };

  // Left Dock & Lightbox
  layersTitle: string;
  layersHoverHint: string;
  layersSearchPlaceholder: string;
  newSplitBtn: string;
  switchModelBtn: string;
  officialDemoBadge: string;
  activeBadge: string;
  partsUnit: string;
  importArchiveBtn: string;
  assetVaultBtn: string;
  zoomInspectTitle: string;
  moveLayerUp: string;
  moveLayerDown: string;
  aiRegeneratePart: string;
  downloadLayerPng: string;
  hideLayer: string;
  showLayer: string;
  soloLayer: string;
  exitSolo: string;
  layerOpacity: string;
  doubleClickResetHint: string;
  alignmentWarningPrefix: string;

  // Builtin Models
  builtinModels: Record<string, { name: string; subtitle: string }>;

  // Asset Vault Drawer
  vaultTitle: string;
  vaultSubtitle: string;
  vaultOfficialSection: string;
  vaultLocalSection: string;
  vaultExportBackup: string;
  vaultClearAll: string;
  vaultEmptyHint: string;
  vaultRenameTitle: string;
  vaultDeleteTitle: string;
  vaultImportSection: string;
  vaultImportBtn: string;
  vaultImportNote: string;

  // Creator Workbench Modal
  creatorTitle: string;
  creatorSubtitle: string;
  creatorUploadTab: string;
  creatorGenerateTab: string;
  creatorCharNameLabel: string;
  creatorCharNamePlaceholder: string;
  creatorDefaultCharName: string;
  creatorDropTitle: string;
  creatorDropHint: string;
  creatorPromptPlaceholder: string;
  creatorAspectRatio: string;
  creatorResolution: string;
  creatorGeneratingArt: string;
  creatorGenerateCredits: string;
  creatorGenerateByok: string;
  creatorNeedChannelHint: string;
  creatorPreviewEmpty: string;
  creatorChooseTier: string;
  creatorTierLocalTitle: string;
  creatorTierLocalBadge: string;
  creatorTierLocalDesc: string;
  creatorTierFastTitle: string;
  creatorTierFastDesc: string;
  creatorTierProTitle: string;
  creatorTierProDesc: string;
  creatorRemoveBgLabel: string;
  creatorEstimatedChannel: string;
  creatorFreeZeroCredits: string;
  creatorCreditsApprox: string;
  creatorStartSplit: string;
  creatorSplitting: string;
  creatorLocalStep1: string;
  creatorLocalStep2: string;
  creatorConnectingPipeline: string;
  creatorNeedImageError: string;
  creatorStyleChips: StylePromptChip[];

  // Export Modal
  exportTitle: string;
  exportSubtitle: string;
  exportMixelTitle: string;
  exportMixelDesc: string;
  exportAction: string;
  exportPsdTitle: string;
  exportPsdDesc: string;
  exportPsdBadge: string;
  exportShareTitle: string;
  exportShareDesc: string;
  exportNotice: string;
  shareCardBtn: string;
  toastShareCopied: string;
  exportH5Title: string;
  exportH5Desc: string;
  exportH5Badge: string;
  exportPacking: string;
  exportPngTitle: string;
  exportPngDesc: string;
  exportObsTitle: string;
  exportCopy: string;
  exportCopied: string;
  exportCompatPrompt: string;
  exportCompatBtn: string;

  // Provider & Credits Modal
  providerTitle: string;
  providerSubtitle: string;
  providerTabCredits: string;
  providerNoKeyBadge: string;
  providerTabByok: string;
  providerGatewayTitle: string;
  providerStatusConnected: string;
  providerStatusSignIn: string;
  providerStatusStandalone: string;
  providerBalanceLabel: string;
  providerTopUpBtn: string;
  providerSignInBtn: string;
  providerVisitMixel: string;
  providerStandaloneNotice: string;
  providerCostHeader: string;
  providerCostItems: {
    generate: string;
    fast: string;
    pro: string;
    removeBg: string;
    landmarks: string;
    regen: string;
  };
  providerCreditsUnit: string;
  providerSecurityNote: string;
  providerCustomBaseUrl: string;
  providerImageModelLabel: string;
  providerVisionModelLabel: string;
  providerKeyScopeNote: string;
  providerScopeSession: string;
  providerScopeLocal: string;
  providerTestBtn: string;
  providerTestingBtn: string;
  providerCancelBtn: string;
  providerSaveBtn: string;
  providerPillCredits: string;
  providerPillReady: string;
  providerPillSetup: string;
  providerLatencySuffix: string;
  providers: Record<CreatorProviderMode, ProviderLocaleInfo>;

  // Toasts & Common
  closeLabel: string;
  toastSwitchedModel: string;
  toastLoadedLocal: string;
  toastNewModelLoaded: string;
  toastImportedSingle: string;
  toastImportedBatch: string;
  toastImportFailed: string;
  toastRecStarted: string;
  toastRecFailed: string;
  toastRecSaved: string;
  toastRegenDone: string;
  toastRegenFailed: string;
  toastCalibratedNeutral: string;
  toastProviderUpdated: string;
  toastBackupExported: string;
  toastBackupFailed: string;
  toastMicEnabled: string;
  toastMicFailed: string;
  toastShowreelStarted: string;
}

const EN: StudioStrings = {
  appName: 'Mixel Live2D Studio',
  appTagline: 'Director Stage & Zero-SDK WebGL2 Rig',
  createBtn: 'Create / Split',
  exportBtn: 'Export',
  vaultBtn: 'Vault',
  apiBtn: 'AI Channel',
  recordStart: 'Rec 1080p',
  recordStop: 'Stop Rec',
  modeAuto: 'Auto Show',
  modeCursor: 'Cursor',
  modeWebcam: 'Face Track',
  modeManual: 'Manual',

  railActor: 'Cast',
  railLayers: 'Layers',
  railPerform: 'Perform',
  railWardrobe: 'Wardrobe',
  railSculpt: 'Sculpt',
  railStage: 'Stage',
  railRig: 'Rig',
  tabExpr: 'Perform',
  tabParams: 'Sculpt',
  tabWardrobe: 'Wardrobe',
  tabPhysics: 'Stage',
  tabRig: 'Rig & Cam',

  layersUnit: 'layers',
  blinkBtn: 'Blink',
  blinkTooltip: 'Trigger natural eyelid curtain blink (Space)',
  slowMoBtn: '0.25×',
  slowMoActive: '0.25× Slow',
  slowMoTooltip: 'Inspect eyelid curtain at 0.25× slow motion',
  resetCameraTooltip: 'Reset camera framing (R)',
  directorFrameTooltip: 'Toggle cinema framing guides (F)',
  micQuickTooltip: 'Toggle live microphone lip-sync',
  toggleInspectorTooltip: 'Toggle inspector panel',
  stageHint: 'Pinch cheeks: Pull · Click head: Pat · Drag stage: Look · Wheel: Zoom',
  directorShowreels: 'Showreels',
  directorStopReel: 'Stop',
  directorLiveCue: 'Live Cue',
  directorExpressions: 'Mood',
  directorMotions: 'Action',
  directorProps: 'Props',
  stickers: {
    sweat: 'Sweat Drop',
    anger: 'Anger Vein',
    sparkle: 'Sparkles',
    hearts: 'Hearts',
    question: 'Question',
    blush_lines: 'Blush ///',
    cat_ears: 'Cat Ears',
    shades: 'Cyber Shades',
  },
  clearStickers: 'Clear',
  cheekReactionLabels: {
    shy: 'Squishy · Shy',
    jito: 'Squishy · Jitome',
    puffed: 'Poked Too Much · Puffed!',
  },
  cameraPresets: {
    full: 'Full',
    bust: 'Bust',
    closeup: 'Face',
  },
  lightingLabel: 'Studio Lighting',
  lightingPresets: {
    atelier: 'Atelier Gold',
    prism: 'Prism Rim',
    sunset: 'Golden Hour',
    moonlight: 'Moonlight',
    flat: 'Neutral',
  },
  patReactionToast: 'Head pat reaction triggered',

  expressionsTitle: 'Expressions (16)',
  expressionIntensity: 'Intensity',
  expressionGroups: {
    all: 'All',
    warm: 'Warm',
    playful: 'Playful',
    dramatic: 'Dramatic',
    calm: 'Calm',
  },
  expressions: {
    normal: { label: 'Neutral', sub: 'Balanced' },
    happy: { label: 'Radiant', sub: 'Joyful' },
    wink: { label: 'Wink', sub: 'Charming' },
    blush: { label: 'Flustered', sub: 'Shy Glow' },
    giggle: { label: 'Giggle', sub: 'Crescent Eyes' },
    starstruck: { label: 'Starstruck', sub: 'Adoring' },
    pout: { label: 'Pouty', sub: 'Puffed Cheek' },
    tsun: { label: 'Tsundere', sub: 'Side Glance' },
    smug: { label: 'Smug', sub: 'Confident' },
    curious: { label: 'Curious', sub: 'Raised Brow' },
    surprised: { label: 'Starry Awe', sub: 'Amazed' },
    shock: { label: 'Startled', sub: 'Wide-Eyed' },
    fierce: { label: 'Fierce', sub: 'Determined' },
    melancholy: { label: 'Wistful', sub: 'Teary Plea' },
    daydream: { label: 'Daydream', sub: 'Drifting' },
    sleepy: { label: 'Drowsy', sub: 'Half-Asleep' },
  },
  vowelsTitle: 'AIUEO Lip Shapes',
  vowels: {
    REST: 'Rest',
    A: 'A',
    I: 'I',
    U: 'U',
    E: 'E',
    O: 'O',
  },
  motionsTitle: 'Procedural Actions (16)',
  motions: {
    nod: { label: 'Warm Nod', sub: 'Agree' },
    shake_no: { label: 'Head Shake', sub: 'Decline' },
    greet_bow: { label: 'Stage Bow', sub: 'Salute' },
    talk: { label: 'Live Speech', sub: 'AIUEO' },
    tilt: { label: 'Curious Tilt', sub: 'Inquire' },
    gasp: { label: 'Double-Take', sub: 'Startle' },
    laugh: { label: 'Hearty Laugh', sub: 'Joyful' },
    shy_fidget: { label: 'Shy Fidget', sub: 'Fluster' },
    bounce: { label: 'Joyful Hop', sub: 'Spring' },
    breeze: { label: 'Wind Gust', sub: 'Hair Sway' },
    sigh: { label: 'Deep Sigh', sub: 'Exhale' },
    look_around: { label: 'Scan Stage', sub: 'Eye Lead' },
    hip_sway_groove: { label: 'Hip Sway Dance', sub: 'S-Curve' },
    shy_peek: { label: 'Shy Peek', sub: 'Lean In' },
    runway_turn: { label: 'Runway Glance', sub: '3/4 Turn' },
    wind_bloom: { label: 'Breeze Bloom', sub: 'Skirt & Hair' },
  },
  idleActs: {
    greet_talk: 'Warm Greet',
    curious_wink: 'Playful Wink',
    shy_glance: 'Shy Peek',
    happy_bounce: 'Happy Hop',
    breeze_enjoy: 'Soft Breeze',
    tsun_hmph: 'Tsundere Turn',
    curious_look: 'Curious Glance',
    sweet_nod: 'Sweet Nod',
    starry_wonder: 'Starry Wonder',
    soft_giggle: 'Soft Giggle',
  },
  showreels: {
    stream_intro: 'Stream Intro',
    tsundere_skit: 'Tsundere Skit',
    starry_moment: 'Starry Discovery',
    calm_interlude: 'Calm Interlude',
  },

  resetAll: 'Reset',
  paramGroupHead: 'Head Orientation (Angle X/Y/Z)',
  paramGroupEyes: 'Eyes, Gaze & Brows',
  paramGroupMouth: 'VBridger Mouth & Blush',
  paramGroupBody: 'Torso & Arms',
  paramAngleX: 'Yaw (Left / Right)',
  paramAngleY: 'Pitch (Up / Down)',
  paramAngleZ: 'Roll (Tilt)',
  paramEyeLOpen: 'Left Eye Open',
  paramEyeROpen: 'Right Eye Open',
  paramEyeLSmile: 'Left Eye Smile',
  paramEyeRSmile: 'Right Eye Smile',
  paramEyeBallX: 'Gaze Horizontal X',
  paramEyeBallY: 'Gaze Vertical Y',
  paramEyeStarry: 'Starry Sparkle',
  paramBrowY: 'Brow Height',
  paramMouthOpenY: 'Mouth Open Y',
  paramMouthForm: 'Mouth Smile Form',
  paramMouthFunnel: 'Funnel (O)',
  paramMouthPucker: 'Pucker (U)',
  paramCheekPuff: 'Cheek Puff',
  paramCheekBlush: 'Cheek Blush',
  paramBodyAngleX: 'Body Turn X',
  paramBodyAngleY: 'Body Lean Y',
  paramBodyAngleZ: 'Body Sway Z',
  paramArmL: 'Left Arm Swing',
  paramArmR: 'Right Arm Swing',

  armPose: 'Articulated Arm Pose',
  armPoseLockedByCoat: 'Locked by coat to avoid clipping',
  wardrobeEmptyTitle: 'Multi-Slot Dress-Up Not Enabled',
  wardrobeEmptyDesc: 'Switch to Serena Lite to try 9-slot modular outfits, HSL heterochromia contacts, and 4 articulated arm poses.',
  wardrobeSwitchSerenaBtn: 'Load Serena Lite',
  recolorStudioTitle: 'Universal Live Recolor & Heterochromia',
  recolorChannels: { hair: 'Hair', eyeL: 'Left Eye', eyeR: 'Right Eye', outfit: 'Outfit', accent: 'Accents' },
  recolorHue: 'Hue Shift',
  recolorSat: 'Saturation',
  recolorLum: 'Brightness',
  recolorReset: 'Reset Colors',
  savedLooksTitle: 'Saved Looks',
  saveLookBtn: '+ Save Look',
  aiWardrobeTitle: 'AI 1-Click New Outfit / Headwear',
  aiWardrobeDesc: 'Swap only the garment or headwear via Nano Banana 3 while keeping face, eyes & physics untouched.',
  aiWardrobePromptPlaceholder: 'e.g. Cyberpunk neon tech hoodie with glowing cyan zipper...',
  aiWardrobeGenerateBtn: 'Generate & Equip',
  aiWardrobeBusy: 'Tailoring outfit...',
  customPropsTitle: 'Streamer Props & Custom PNG Pin',
  customPropsUploadBtn: '+ Upload PNG / GIF',
  customPropsDragHint: 'Drag any prop directly on the stage to reposition.',
  customPropsPinLabel: 'Pin To Anchor',
  customPropsPinTargets: {
    head_top: 'Head Crown',
    temple_l: 'Left Temple',
    temple_r: 'Right Temple',
    eyes: 'Eyes',
    body: 'Body / Chest',
    stage: 'Fixed Foreground',
  },
  customPropsScale: 'Size',
  customPropsRotate: 'Rotation',
  customPropsFlip: 'Flip H',
  wardrobeSlots: {
    eyes: 'Gem Contacts / Heterochromia',
    hair: 'Hairstyle & Color',
    dress: 'Dress / Main Outfit',
    coat: 'Mantle / Outer Coat',
    socks: 'Stockings & Legwear',
    shoes: 'Footwear',
    necklace: 'Necklace / Choker',
    headwear: 'Headwear / Horns',
    wings: 'Wings & Back Aura',
  },
  armPoses: {
    default: 'Open Sway',
    behind_back: 'Behind Back',
    hip: 'Hand on Hip',
    collarbone: 'Collarbone',
    queen: 'Regal Dual',
  },

  hipWaveToggle: 'S-Curve Hip Sway Wave',
  hipWaveAmp: 'Hip Sway Amplitude',
  hipWaveSpeed: 'Hip Sway Speed',
  physicsEnable: 'Physics3 Coupled Pendulums',
  autoBlink: 'Natural Double-Blink',
  autoBreath: 'Organic Chest Breathing',
  animePasses: 'Bangs Shadow & Brow-Thru',
  directorFrameToggle: 'Cinema Framing Guides',
  physicsStrength: 'Global Physics',
  hairPhysics: 'Hair / Twin-Tail Inertia',
  eyeJellyIntensity: 'Eye Jelly Specular',
  bustPhysics: 'Torso & Hem Elasticity',
  ambientWind: 'Stage Wind Gust',
  stageBackdropTitle: 'Stage Backdrop & OBS Key',
  stageBackdrops: {
    ink: 'Obsidian Stage',
    paper: 'Gallery Paper',
    grid: 'Alpha Grid',
    chroma: 'OBS Chroma Green',
    scene: '2.5D Sanctuary',
    room3d: '3D Virtual Room',
    custom: 'Custom Media',
  },
  virtualRoomsTitle: '3D Virtual Streaming Rooms',
  foregroundDeskToggle: 'Foreground Streaming Desk',
  roomLightBlendLabel: '2D × 3D Rim Light Harmonize',
  bgBlurLabel: 'Backdrop Bokeh Blur',
  customBgUploadBtn: '+ Custom Image / MP4',
  bgmQuickTooltip: 'Toggle scene BGM (auto-ducks on voice)',
  audioStudioTitle: 'Studio BGM & Ambient Soundscape',
  bgmPlayBtn: 'Play BGM',
  bgmPauseBtn: 'Pause BGM',
  bgmAutoMatchRoom: 'Auto-match BGM & Ambience to Room',
  bgmUploadBtn: '+ Custom MP3',
  ambienceTitle: 'Room Ambience (0 KB Synth)',
  ambienceLabels: { none: 'Off', rain: 'Rain', breeze_chime: 'Chimes', cafe_vinyl: 'Vinyl', cosmic: 'Cosmic' },
  mixerBgmVol: 'BGM Volume (Auto-Duck)',
  mixerAmbVol: 'Ambience Volume',
  mixerVoiceVol: 'Voice Volume',
  mixerSfxVol: 'Touch SFX',
  voiceStudioTitle: 'Voice TTS & Emotion Script',
  voiceModeBrowser: 'Free Voice',
  voiceModeHosted: 'Mixel AI (2✦)',
  voiceModeNeural: 'BYOK / Local',
  voiceUploadClipBtn: '+ Lip-Sync MP3',
  voiceScriptPlaceholder: '[wink] ふふっ、やっと会いに来てくれたね？ Type Japanese or any language with [blush]/[pout]/[nod] cues...',
  voiceSpeakBtn: 'Speak Line',
  voiceStopBtn: 'Stop Voice',
  voiceReplayBtn: 'Replay',
  voiceDownloadBtn: 'Save MP3',
  voicePitch: 'Pitch',
  voiceRate: 'Speed',
  voiceSystemVoice: 'System Voice',
  voiceTagHint: 'Inline cues: [happy] [wink] [blush] [pout] [starstruck] [nod] [tilt] [hop]',
  voiceLangLabel: 'Voice Language',
  voicePersonaLabel: 'Anime Voice Persona',
  voiceTeaseOnClick: 'Click Character to Tease (Random JA Lines)',
  voiceIntroBtn: 'Say Hi (JA)',
  voiceHostedHint: '2 AI Credits/line (auto-refund on error). Tuned cute & teasing Japanese anime voices.',

  rigDebugTitle: 'Rig Calibration & Mesh Debug',
  calibrateAnchors: '8-Pin Anchor Calibration',
  showMesh: 'ArtMesh Wireframe (M)',
  webcamConsoleTitle: 'Offline ARKit 52 Face Tracking',
  webcamSearching: 'Looking for face...',
  privacyMode: 'Privacy Point-Cloud',
  micLipSync: 'Live Mic Lip-Sync',
  oneEuroSmoothing: 'One-Euro Smoothing',
  calibrateNeutral: 'Zero Neutral Pose',
  vtuberStartCam: 'Start Webcam Tracking',
  vtuberStopCam: 'Stop Webcam Tracking',
  vtuberAfkBadge: 'AFK Sleep',
  vtuberCameraLabel: 'Camera Device',
  vtuberMicLabel: 'Microphone Device',
  vtuberDefaultDevice: 'System Default',
  vtuberPresets: { natural: 'Natural', expressive: 'Expressive', steady: 'Steady' },
  vtuberHybridLip: 'Hybrid Cam + Mic 5-Vowel Lip-Sync',
  vtuberPositionParallax: '6DoF Lean-In & Sway Parallax',
  vtuberAfkSleep: 'AFK Auto-Sleep (3s Away)',
  vtuberAutoEmotion: 'Auto Smile Sparkle & Puff',
  vtuberMirrorCam: 'Mirror Camera',
  vtuberInvertYaw: 'Invert Yaw',
  vtuberHeadSens: 'Head Sensitivity',
  vtuberEyeSens: 'Eye Sensitivity',
  vtuberMouthSens: 'Mouth Sensitivity',
  vtuberDeadzone: 'Neutral Deadzone',
  obsPopoutTitle: 'OBS Live Pop-Out Output',
  obsAspectGuide: 'Stream Frame Guide',
  obsPopout16x9: 'Pop-Out 16:9 (OBS)',
  obsPopout9x16: 'Pop-Out 9:16 (TikTok)',
  obsPopoutHint: 'Mirrors live 60 FPS face tracking, expressions & props into a clean frameless window for OBS Window Capture.',
  anchorBanner: 'Anchor Edit Mode: Drag colored pins to align eyes, mouth, neck pivot & hair roots',
  webglInitFailed: 'WebGL2 Renderer Initialization Failed',
  webcamStartFailed: 'Camera failed to start. Check browser permissions or HTTPS.',
  landmarkPins: {
    headPivot: 'Neck Pivot',
    headCenter: 'Head Center',
    leftEye: 'Left Eye',
    rightEye: 'Right Eye',
    mouth: 'Mouth',
    hairRootL: 'Hair Root L',
    hairRootR: 'Hair Root R',
    bustCenter: 'Physics Anchor',
  },

  layersTitle: 'Layer Stack',
  layersHoverHint: 'Hover to highlight ArtMesh',
  layersSearchPlaceholder: 'Filter layers...',
  newSplitBtn: 'New / Split',
  switchModelBtn: 'Cast',
  officialDemoBadge: 'MIT Official',
  activeBadge: 'Active',
  partsUnit: 'parts',
  importArchiveBtn: 'Import',
  assetVaultBtn: 'Vault',
  zoomInspectTitle: 'Inspect transparent layer (50%-500%)',
  moveLayerUp: 'Move layer up',
  moveLayerDown: 'Move layer down',
  aiRegeneratePart: 'AI redraw this part',
  downloadLayerPng: 'Download layer PNG',
  hideLayer: 'Hide layer',
  showLayer: 'Show layer',
  soloLayer: 'Solo layer',
  exitSolo: 'Exit Solo',
  layerOpacity: 'Opacity',
  doubleClickResetHint: 'Double-click any slider to reset',
  alignmentWarningPrefix: 'Alignment drift',

  builtinModels: {
    'preset-hizuki-saya': {
      name: 'Hizuki Saya · 48L',
      subtitle: '48-Layer Full-Body Flagship · Billowing Plaid Skirt / Toggleable Glasses / Dual Arm Poses',
    },
    'preset-kuroha-rin': {
      name: 'Kuroha Rin · 47L',
      subtitle: '47-Layer 2K Flagship · 9-Layer Eyes / Soft Bust Physics / 5 Hourglass Outfits',
    },
    'preset-mixel-chan': {
      name: 'Mixel-Chan 2.0',
      subtitle: '34-layer 2K Lossless · 4K Eyes / 5 Vowel Mouths / Split Hair Tips / Starry Eyes',
    },
    'preset-serena-lite': {
      name: 'Serena Lite',
      subtitle: '9-slot modular dress-up · Heterochromia HSL / 4 Arm Poses / 2.5D Scene',
    },
  },

  vaultTitle: 'Mixel Asset Vault',
  vaultSubtitle: 'Official MIT rigs · Local IndexedDB saves · Archive import',
  vaultOfficialSection: 'Official Built-in Models (MIT)',
  vaultLocalSection: 'Saved Locally',
  vaultExportBackup: 'Backup All',
  vaultClearAll: 'Clear',
  vaultEmptyHint: 'No local avatars yet. Use "Create / Split" or import a rig archive to save locally in your browser.',
  vaultRenameTitle: 'Rename',
  vaultDeleteTitle: 'Delete',
  vaultImportSection: 'Import Rig Package (Multi-Format)',
  vaultImportBtn: 'Choose .mixel2d.zip / rig.json / Community Archive',
  vaultImportNote: 'Auto-detects Mixel .mixel2d.zip, LobeHub manifest.json, LangCore rig.json, and KomaRig bundles — parsed 100% locally.',

  creatorTitle: 'Mixel Live2D Character Forge',
  creatorSubtitle: 'Turn a single illustration or prompt into an animated WebGL2 rig with curtain blink & Physics3',
  creatorUploadTab: 'Upload Artwork',
  creatorGenerateTab: 'AI Text-to-Art',
  creatorCharNameLabel: 'Character Name',
  creatorCharNamePlaceholder: 'Name your character...',
  creatorDefaultCharName: 'Original Live2D Avatar',
  creatorDropTitle: 'Click or drop PNG / WebP / JPG artwork here',
  creatorDropHint: 'Front-facing, symmetrical anime portrait with clean or transparent background yields the highest accuracy.',
  creatorPromptPlaceholder: 'Describe hairstyle, eye color, outfit style, accessories...',
  creatorAspectRatio: 'Aspect Ratio',
  creatorResolution: 'Resolution',
  creatorGeneratingArt: 'Generating front-facing portrait...',
  creatorGenerateCredits: 'Generate Portrait (~{cost} Credits)',
  creatorGenerateByok: 'Generate with {provider}',
  creatorNeedChannelHint: 'Configure an AI Channel (OpenRouter / Google Key) above, or sign in on Mixel to use AI Credits.',
  creatorPreviewEmpty: 'Upload or generate artwork to preview live decomposition here',
  creatorChooseTier: 'Select Rig Decomposition Tier',
  creatorTierLocalTitle: 'Instant Local Split',
  creatorTierLocalBadge: 'No Key · 0 Credits',
  creatorTierLocalDesc: '100% in-browser instant segmentation with immediate head tracking and physics',
  creatorTierFastTitle: 'AI Fast 6-Layer',
  creatorTierFastDesc: 'Front hair, back hair, face, closed eyes, open mouth & body linked automatically',
  creatorTierProTitle: 'AI Pro 12-Layer',
  creatorTierProDesc: 'Split sclera stencil + rigid jelly iris + brow-through-bangs precision rig',
  creatorRemoveBgLabel: 'Remove complex background with AI first (+{cost} Credits)',
  creatorEstimatedChannel: 'Channel',
  creatorFreeZeroCredits: 'Free · 0 Credits',
  creatorCreditsApprox: '~{cost} Credits',
  creatorStartSplit: 'Decompose & Load to Stage',
  creatorSplitting: 'Decomposing & Rigging...',
  creatorLocalStep1: 'Segmenting head, facial landmarks, and body silhouette locally...',
  creatorLocalStep2: 'Completed {count}-layer local rig!',
  creatorConnectingPipeline: 'Connecting to AI decomposition pipeline...',
  creatorNeedImageError: 'Please upload a portrait or generate one with AI first.',
  creatorStyleChips: [
    {
      label: 'Cyber Silver Mascot',
      prompt: 'Anime VTuber upper-body portrait, silver-lavender twin-tails, sapphire jewel eyes, cropped navy techwear jacket with glowing cyan prism charm, symmetrical front-facing pose, clean cel-shaded art on pure white background',
    },
    {
      label: 'Crimson Gothic Lady',
      prompt: 'Gothic anime lady VTuber portrait, long dark-wine straight hair, ruby eyes, velvet lace off-shoulder corset dress with silver cross choker, symmetrical front-facing standing pose, refined cel shading',
    },
    {
      label: 'Sakura Shrine Maiden',
      prompt: 'Japanese fantasy anime maiden portrait, sleek jet-black hime-cut hair, warm amber eyes, crimson-gold embroidered kimono sleeves with spider-lily hairpin, symmetrical front-facing Live2D illustration',
    },
    {
      label: 'Starlight Elf Mage',
      prompt: 'Fantasy elf mage girl portrait, pale gold wavy hair, cerulean starry eyes, ivory-gold translucent gown with starlight circlet, clean front-facing anime Live2D character sheet',
    },
  ],

  exportTitle: 'Export Rig & Stream Embed',
  exportSubtitle: '{name} ({count} layers · Zero-key clean package)',
  exportMixelTitle: 'Export Official Mixel Bundle (.mixel2d.zip)',
  exportMixelDesc: 'Includes rig.model.json (v1), all layered WebP/PNG parts, and blink/physics metadata ready for games or remixing.',
  exportAction: 'Export',
  exportPsdTitle: 'Layered PSD for Live2D / Photoshop (.psd)',
  exportPsdDesc: 'PackBits RLE layered PSD organized in Cubism-ready folders (BackHair, Body, Face, Mouth, Eyes, Brows, FrontHair) with 1:1 pixel coordinates.',
  exportPsdBadge: 'PSD · Cubism Ready',
  exportShareTitle: 'Zero-Login Interactive Share Page',
  exportShareDesc: 'Share a playable link where friends can pinch cheeks, trigger reactions, and try Cat Ears in the browser.',
  exportNotice: 'Zero-Cubism MIT WebGL2 Engine · Not affiliated with Live2D Inc.',
  shareCardBtn: 'Share Card',
  toastShareCopied: 'Interactive share link copied to clipboard',
  exportH5Title: 'Mixel H5 Starter Pack',
  exportH5Desc: 'Self-contained HTML5 interactive package ready to upload directly to Mixel.',
  exportH5Badge: 'ZIP · Zero CDN',
  exportPacking: 'Packing...',
  exportPngTitle: '2K Transparent Snapshot',
  exportPngDesc: 'Save a crisp transparent PNG capturing the current pose, outfit, and expression.',
  exportObsTitle: 'OBS Browser Source (Clean Green-Screen)',
  exportCopy: 'Copy',
  exportCopied: 'Copied',
  exportCompatPrompt: 'Need a legacy third-party open-source player format?',
  exportCompatBtn: 'Export Compat Archive (.zip)',

  providerTitle: 'AI Channel & Credits',
  providerSubtitle: 'Connect via Mixel AI Credits (keyless) or self-hosted BYOK (OpenRouter / Google)',
  providerTabCredits: 'Mixel AI Credits',
  providerNoKeyBadge: 'Keyless',
  providerTabByok: 'Bring Your Own Key',
  providerGatewayTitle: 'Mixel OpenRouter Credits Gateway',
  providerStatusConnected: 'Mixel Account Connected',
  providerStatusSignIn: 'Gateway Ready · Sign In to Use',
  providerStatusStandalone: 'Standalone Open-Source Mode',
  providerBalanceLabel: 'AI Credits Balance',
  providerTopUpBtn: 'Add Credits →',
  providerSignInBtn: 'Sign In to Mixel',
  providerVisitMixel: 'Open mixel.games',
  providerStandaloneNotice: 'Running outside a signed-in Mixel session. Switch to BYOK (OpenRouter / Google) or use the free Instant Local Split.',
  providerCostHeader: 'Estimated AI Credits Usage (Server-Settled · Auto-Refund on Failure)',
  providerCostItems: {
    generate: 'AI Portrait Generation',
    fast: 'AI Fast Split (6 Layers)',
    pro: 'AI Pro Split (12 Layers)',
    removeBg: 'AI Background Removal',
    landmarks: 'Facial Landmark Detection',
    regen: 'Single Part Redraw',
  },
  providerCreditsUnit: 'Cr',
  providerSecurityNote: 'Mixel Open Core isolation: AI Credits are billed separately from Player Coins. Upstream OpenRouter keys remain strictly server-side and never enter your browser or exports.',
  providerCustomBaseUrl: 'HTTPS Base URL (OpenAI-Compatible /v1)',
  providerImageModelLabel: 'Image Generation & Split Model',
  providerVisionModelLabel: 'Vision Landmark Model',
  providerKeyScopeNote: 'C-08 Isolation: Keys are never exported to zips, project files, or server logs.',
  providerScopeSession: 'Session Tab Only (Recommended)',
  providerScopeLocal: 'Remember on Device',
  providerTestBtn: 'Test Connection',
  providerTestingBtn: 'Testing...',
  providerCancelBtn: 'Cancel',
  providerSaveBtn: 'Save & Apply',
  providerPillCredits: 'Mixel Credits',
  providerPillReady: 'Ready',
  providerPillSetup: 'AI Channel',
  providerLatencySuffix: 'ms latency',
  providers: {
    'mixel-credits': {
      label: 'Mixel AI Credits Channel',
      shortLabel: 'Mixel Credits',
      badge: 'Keyless',
      keyUrlLabel: 'Open mixel.games/tools',
      desc: 'Use your Mixel AI Credits directly through our server-side OpenRouter gateway — zero browser keys, automatic refund on failure.',
    },
    openrouter: {
      label: 'OpenRouter (BYOK)',
      shortLabel: 'OpenRouter',
      badge: 'Recommended',
      keyUrlLabel: 'Get OpenRouter Key',
      desc: 'One OpenRouter API key powers both Gemini image decomposition and vision landmark detection with zero middleman markup.',
    },
    google: {
      label: 'Google AI Studio (Direct Gemini)',
      shortLabel: 'Google AI',
      badge: 'Direct',
      keyUrlLabel: 'Get Google AI Key',
      desc: 'Connect directly to Google Gemini endpoints using your own Google AI Studio quota.',
    },
    custom: {
      label: 'Custom HTTPS Endpoint',
      shortLabel: 'Custom API',
      badge: 'OpenAI API',
      keyUrlLabel: '',
      desc: 'Connect any OpenAI-compatible multimodal HTTPS relay with built-in C-08 SSRF protection.',
    },
  },

  closeLabel: 'Close',
  toastSwitchedModel: 'Loaded model: {name}',
  toastLoadedLocal: 'Opened local save: {name}',
  toastNewModelLoaded: 'New character live on stage: {name}',
  toastImportedSingle: 'Imported rig: {name} ({count} layers)',
  toastImportedBatch: 'Imported {count} models into Vault',
  toastImportFailed: 'Import failed',
  toastRecStarted: 'Recording 1080p ({w}×{h} {ext})',
  toastRecFailed: 'Unable to start recording',
  toastRecSaved: 'Saved recording: {file}',
  toastRegenDone: 'Redrew layer: {name}',
  toastRegenFailed: 'Part redraw failed',
  toastCalibratedNeutral: 'Neutral tracking pose calibrated',
  toastProviderUpdated: 'AI channel settings saved',
  toastBackupExported: 'Exported full Vault backup archive',
  toastBackupFailed: 'Backup export failed',
  toastMicEnabled: 'Live microphone lip-sync active',
  toastMicFailed: 'Microphone permission denied or unavailable',
  toastShowreelStarted: 'Playing showreel: {name}',
};

const ZH_CN: StudioStrings = {
  appName: 'Mixel Live2D Studio',
  appTagline: '导演级 WebGL2 零 SDK 互动工坊',
  createBtn: 'AI 拆件 / 上传',
  exportBtn: '导出',
  vaultBtn: '资产库',
  apiBtn: 'AI 通道',
  recordStart: '录制 1080p',
  recordStop: '停止录制',
  modeAuto: 'AUTO 演出',
  modeCursor: '鼠标追视',
  modeWebcam: '离线面捕',
  modeManual: '手动精调',

  railActor: '角色',
  railLayers: '图层',
  railPerform: '表演',
  railWardrobe: '换装',
  railSculpt: '微调',
  railStage: '舞台',
  railRig: '绑定',
  tabExpr: '表演',
  tabParams: '微调',
  tabWardrobe: '换装',
  tabPhysics: '舞台',
  tabRig: '绑定面捕',

  layersUnit: '层',
  blinkBtn: '眨眼',
  blinkTooltip: '触发自然上眼睑帘幕眨眼 (空格)',
  slowMoBtn: '0.25×',
  slowMoActive: '0.25× 慢放',
  slowMoTooltip: '以 0.25× 慢放检视帘幕眨眼细节',
  resetCameraTooltip: '重置镜头景别 (R)',
  directorFrameTooltip: '切换电影取景构图框 (F)',
  micQuickTooltip: '一键开启/关闭麦克风实时口型',
  toggleInspectorTooltip: '折叠/展开右侧控制台',
  stageHint: '捏脸颊：弹性拉扯 · 点头顶：摸头杀 · 拖拽：视线跟随 · 滚轮：缩放',
  directorShowreels: '剧目连招',
  directorStopReel: '停止',
  directorLiveCue: '实时剧目',
  directorExpressions: '表情',
  directorMotions: '动作',
  directorProps: '贴纸配饰',
  stickers: {
    sweat: '汗滴',
    anger: '井字怒',
    sparkle: '星芒',
    hearts: '爱心',
    question: '问号',
    blush_lines: '红晕斜线',
    cat_ears: '会动猫耳',
    shades: '赛博墨镜',
  },
  clearStickers: '清空',
  cheekReactionLabels: {
    shy: '捏脸 · 害羞',
    jito: '捏脸 · 半眯眼盯',
    puffed: '戳太多次 · 鼓脸抗议!',
  },
  cameraPresets: {
    full: '全身',
    bust: '半身',
    closeup: '特写',
  },
  lightingLabel: '摄影棚布光氛围',
  lightingPresets: {
    atelier: '香槟主光',
    prism: '棱镜青光',
    sunset: '落日暖阳',
    moonlight: '冷月清辉',
    flat: '自然平光',
  },
  patReactionToast: '触发摸头互动反应',

  expressionsTitle: '逼真表情库 (16)',
  expressionIntensity: '情绪强度',
  expressionGroups: {
    all: '全部',
    warm: '温暖',
    playful: '俏皮',
    dramatic: '戏剧',
    calm: '舒缓',
  },
  expressions: {
    normal: { label: '自然默认', sub: 'Neutral' },
    happy: { label: '元气绽笑', sub: 'Radiant' },
    wink: { label: '俏皮眨眼', sub: 'Wink' },
    blush: { label: '害羞微醺', sub: 'Flustered' },
    giggle: { label: '眯眼甜笑', sub: 'Giggle' },
    starstruck: { label: '星眸憧憬', sub: 'Starstruck' },
    pout: { label: '鼓腮嘟嘴', sub: 'Pouty' },
    tsun: { label: '傲娇斜睨', sub: 'Tsundere' },
    smug: { label: '得意轻笑', sub: 'Smug' },
    curious: { label: '疑惑挑眉', sub: 'Curious' },
    surprised: { label: '星芒惊喜', sub: 'Starry Awe' },
    shock: { label: '大吃一惊', sub: 'Startled' },
    fierce: { label: '凛然专注', sub: 'Fierce' },
    melancholy: { label: '楚楚委屈', sub: 'Wistful' },
    daydream: { label: '放空遐想', sub: 'Daydream' },
    sleepy: { label: '慵懒半阖', sub: 'Drowsy' },
  },
  vowelsTitle: 'AIUEO 元音口型',
  vowels: {
    REST: '闭',
    A: 'A',
    I: 'I',
    U: 'U',
    E: 'E',
    O: 'O',
  },
  motionsTitle: '程序化演出动作 (16)',
  motions: {
    nod: { label: '温柔点头', sub: 'Agree' },
    shake_no: { label: '轻轻摇头', sub: 'Shake' },
    greet_bow: { label: '优雅致意', sub: 'Bow' },
    talk: { label: '自然对话', sub: 'AIUEO' },
    tilt: { label: '俏皮歪头', sub: 'Tilt' },
    gasp: { label: '惊呼一跳', sub: 'Gasp' },
    laugh: { label: '开心大笑', sub: 'Laugh' },
    shy_fidget: { label: '害羞扭捏', sub: 'Fidget' },
    bounce: { label: '元气小跳', sub: 'Hop' },
    breeze: { label: '微风拂发', sub: 'Breeze' },
    sigh: { label: '长舒一口气', sub: 'Sigh' },
    look_around: { label: '灵动环顾', sub: 'Scan' },
    hip_sway_groove: { label: '甜酷摇摆舞', sub: 'S 曲线' },
    shy_peek: { label: '娇羞探身', sub: '贴近' },
    runway_turn: { label: '转腰回眸', sub: '3/4 侧身' },
    wind_bloom: { label: '微风绽裙', sub: '发丝翻飞' },
  },
  idleActs: {
    greet_talk: '元气打招呼',
    curious_wink: '歪头 Wink',
    shy_glance: '害羞偷看',
    happy_bounce: '元气小跳',
    breeze_enjoy: '微风拂发',
    tsun_hmph: '傲娇撇头',
    curious_look: '好奇张望',
    sweet_nod: '开心点头',
    starry_wonder: '星芒憧憬',
    soft_giggle: '眯眼轻笑',
  },
  showreels: {
    stream_intro: '直播开场秀',
    tsundere_skit: '傲娇小剧场',
    starry_moment: '惊喜发现',
    calm_interlude: '治愈休憩',
  },

  resetAll: '重置',
  paramGroupHead: '头部姿态 (Angle X/Y/Z)',
  paramGroupEyes: '眼睛、视线与眉眼',
  paramGroupMouth: 'VBridger 口型与腮红',
  paramGroupBody: '身体与手臂',
  paramAngleX: '左右转头 X',
  paramAngleY: '抬头低头 Y',
  paramAngleZ: '歪头倾斜 Z',
  paramEyeLOpen: '左眼开合',
  paramEyeROpen: '右眼开合',
  paramEyeLSmile: '左眼笑弧',
  paramEyeRSmile: '右眼笑弧',
  paramEyeBallX: '视线水平 X',
  paramEyeBallY: '视线垂直 Y',
  paramEyeStarry: '眼中星芒',
  paramBrowY: '眉位高低',
  paramMouthOpenY: '张口幅度 OpenY',
  paramMouthForm: '嘴角弧度 Form',
  paramMouthFunnel: '圆唇 Funnel (O)',
  paramMouthPucker: '嘟嘴 Pucker (U)',
  paramCheekPuff: '鼓腮 CheekPuff',
  paramCheekBlush: '脸颊红晕 Blush',
  paramBodyAngleX: '身体左右转 X',
  paramBodyAngleY: '身体前倾后仰 Y',
  paramBodyAngleZ: '身体倾斜 Z',
  paramArmL: '左臂微摆',
  paramArmR: '右臂微摆',

  armPose: '可动手臂姿态',
  armPoseLockedByCoat: '外套防穿模锁臂中',
  wardrobeEmptyTitle: '当前模型未启用多槽位换装',
  wardrobeEmptyDesc: '切换至 Serena Lite 示范模型即可体验 9 槽位自由混搭、异色美瞳 HSL 染色与 4 种可动手臂姿态。',
  wardrobeSwitchSerenaBtn: '切换到 Serena Lite',
  recolorStudioTitle: '全角色实时染发 & 异色瞳调色盘',
  recolorChannels: { hair: '发色', eyeL: '左瞳', eyeR: '右瞳', outfit: '服装', accent: '配饰' },
  recolorHue: '色相偏移',
  recolorSat: '饱和度',
  recolorLum: '明度',
  recolorReset: '重置配色',
  savedLooksTitle: '已保存穿搭方案',
  saveLookBtn: '+ 保存穿搭',
  aiWardrobeTitle: 'AI 一键换新衣 / 头饰',
  aiWardrobeDesc: '锁定原脸部与骨骼，调用 Nano Banana 3 只重绘替换服饰/头饰并自动加入可切换衣柜。',
  aiWardrobePromptPlaceholder: '例如：赛博霓虹机能卫衣，带青色发光拉链...',
  aiWardrobeGenerateBtn: '生成并试穿',
  aiWardrobeBusy: 'AI 裁缝生成中...',
  customPropsTitle: '主播挂件 & 自定义 PNG 锚点道具',
  customPropsUploadBtn: '+ 上传 PNG / GIF',
  customPropsDragHint: '点击道具后可直接在舞台画布上自由拖拽定位。',
  customPropsPinLabel: '绑定随动部位',
  customPropsPinTargets: {
    head_top: '跟随头顶',
    temple_l: '左太阳穴',
    temple_r: '右太阳穴',
    eyes: '跟随眼部',
    body: '跟随躯干',
    stage: '固定前景桌面',
  },
  customPropsScale: '大小',
  customPropsRotate: '旋转',
  customPropsFlip: '水平翻转',
  wardrobeSlots: {
    eyes: '宝石美瞳 / 异色瞳',
    hair: '发型与发色',
    dress: '礼服 / 主装',
    coat: '披肩 / 外套',
    socks: '丝袜 / 腿饰',
    shoes: '高跟鞋履',
    necklace: '颈饰 / 锁骨链',
    headwear: '头饰 / 角冠',
    wings: '光翼 / 背饰',
  },
  armPoses: {
    default: '轻摆双臂',
    behind_back: '娇羞背手',
    hip: '女王叉腰',
    collarbone: '轻抚锁骨',
    queen: '高定双姿',
  },

  hipWaveToggle: 'S 曲线腰身律动（连续摆胯）',
  hipWaveAmp: '腰身摆动幅度',
  hipWaveSpeed: '腰身律动速度',
  physicsEnable: '启用 Physics3 级联物理',
  autoBlink: '自然双连眨眼',
  autoBreath: '胸腔律动呼吸',
  animePasses: '二次元刘海投影与透眉',
  directorFrameToggle: '电影取景构图辅助线',
  physicsStrength: '全局物理强度',
  hairPhysics: '头发 / 双马尾惯性',
  eyeJellyIntensity: '眼部果冻高光晃动',
  bustPhysics: '胸部 / 衣摆弹性',
  ambientWind: '舞台微风 Wind',
  stageBackdropTitle: '舞台背景与 OBS 绿幕',
  stageBackdrops: {
    ink: '曜石暗夜台',
    paper: '画廊暖纸',
    grid: '透明棋盘',
    chroma: 'OBS 绿幕',
    scene: '伪 3D 圣殿',
    room3d: '3D 虚拟直播间',
    custom: '自定义图/视频',
  },
  virtualRoomsTitle: '3D 虚拟直播间场景',
  foregroundDeskToggle: '前景主播书桌与键鼠层',
  roomLightBlendLabel: '2D × 3D 环境轮廓光融合',
  bgBlurLabel: '背景景深虚化 (Bokeh)',
  customBgUploadBtn: '+ 上传背景图 / MP4',
  bgmQuickTooltip: '一键播放/静音场景 BGM（说话自动压低）',
  audioStudioTitle: '场景 BGM 与氛围白噪混音台',
  bgmPlayBtn: '播放 BGM',
  bgmPauseBtn: '暂停 BGM',
  bgmAutoMatchRoom: '切换直播间自动匹配配乐与白噪',
  bgmUploadBtn: '+ 自选 MP3',
  ambienceTitle: '环境氛围音（零体积实时合成）',
  ambienceLabels: { none: '关闭', rain: '雨声', breeze_chime: '风铃', cafe_vinyl: '黑胶', cosmic: '星空' },
  mixerBgmVol: 'BGM 音量（说话自动避让）',
  mixerAmbVol: '环境白噪音',
  mixerVoiceVol: '角色语音音量',
  mixerSfxVol: '摸头/捏脸微音效',
  voiceStudioTitle: '语音 TTS 与情绪台词导演',
  voiceModeBrowser: '免费语音',
  voiceModeHosted: 'Mixel AI (2✦)',
  voiceModeNeural: '自带 / 本地',
  voiceUploadClipBtn: '+ 导入配音对口型',
  voiceScriptPlaceholder: '[wink] ふふっ、やっと会いに来てくれたね？ 支持日语/多语种及 [blush]/[pout]/[nod] 标签...',
  voiceSpeakBtn: '让角色开口说话',
  voiceStopBtn: '停止发声',
  voiceReplayBtn: '重播',
  voiceDownloadBtn: '保存配音',
  voicePitch: '音高 Pitch',
  voiceRate: '语速 Speed',
  voiceSystemVoice: '系统音色',
  voiceTagHint: '支持行内导演标签：[happy] [wink] [blush] [pout] [starstruck] [nod] [tilt] [hop]',
  voiceLangLabel: '配音语种',
  voicePersonaLabel: '二次元挑逗声线',
  voiceTeaseOnClick: '鼠标点击人物随机触发日语挑逗语音',
  voiceIntroBtn: '日语打招呼',
  voiceHostedHint: '每句仅消耗 2 积分（失败自动全额退还），内置可爱/御姐挑逗日语声线。',

  rigDebugTitle: '可视化绑骨与网格调试',
  calibrateAnchors: '8 点画布锚点校准',
  showMesh: '显示变形网格 (M)',
  webcamConsoleTitle: '离线 ARKit 52 面捕控制台',
  webcamSearching: '寻找人脸...',
  privacyMode: '隐私点云模式',
  micLipSync: '麦克风实时口型',
  oneEuroSmoothing: 'One-Euro 平滑度',
  calibrateNeutral: '归零中性基准',
  vtuberStartCam: '开启摄像头实时动捕',
  vtuberStopCam: '停止摄像头动捕',
  vtuberAfkBadge: '离席休眠',
  vtuberCameraLabel: '摄像头设备',
  vtuberMicLabel: '麦克风设备',
  vtuberDefaultDevice: '系统默认设备',
  vtuberPresets: { natural: '自然流畅', expressive: '元气夸张', steady: '稳重防抖' },
  vtuberHybridLip: '摄像头 + 5 元音麦混合口型',
  vtuberPositionParallax: '6DoF 靠近缩放与平移视差',
  vtuberAfkSleep: '离席自动休眠（3 秒无人脸）',
  vtuberAutoEmotion: '大笑星芒 & 鼓腮自动联动',
  vtuberMirrorCam: '镜像画面',
  vtuberInvertYaw: '反转左右转头',
  vtuberHeadSens: '头部灵敏度',
  vtuberEyeSens: '眼部灵敏度',
  vtuberMouthSens: '嘴型灵敏度',
  vtuberDeadzone: '中心防抖死区',
  obsPopoutTitle: 'OBS 独立纯净输出窗',
  obsAspectGuide: '直播画幅安全框',
  obsPopout16x9: '弹出 16:9 横屏 (OBS)',
  obsPopout9x16: '弹出 9:16 竖屏 (抖音/Shorts)',
  obsPopoutHint: '通过本地高速通道 60 FPS 实时镜像当前面捕、表情与贴纸到无 UI 纯净窗口，OBS 窗口采集即刻开播。',
  anchorBanner: '锚点校准模式：直接拖拽彩色控制点对齐双眼、嘴部、颈部枢纽与发根',
  webglInitFailed: 'WebGL2 渲染器初始化失败',
  webcamStartFailed: '摄像头启动失败，请确认权限或 HTTPS 环境',
  landmarkPins: {
    headPivot: '颈部枢纽',
    headCenter: '头部中心',
    leftEye: '左眼',
    rightEye: '右眼',
    mouth: '嘴部',
    hairRootL: '左发根',
    hairRootR: '右发根',
    bustCenter: '胸部物理点',
  },

  layersTitle: '部件图层栈',
  layersHoverHint: '悬停高亮网格',
  layersSearchPlaceholder: '筛选图层...',
  newSplitBtn: '新建 / 拆层',
  switchModelBtn: '切换',
  officialDemoBadge: 'MIT 官方示范',
  activeBadge: '当前',
  partsUnit: '部件',
  importArchiveBtn: '导入归档',
  assetVaultBtn: '资产库',
  zoomInspectTitle: '点击放大检视单层透明资产 (50%-500%)',
  moveLayerUp: '上移层级',
  moveLayerDown: '下移层级',
  aiRegeneratePart: 'AI 精准重绘此部件',
  downloadLayerPng: '下载单层 PNG',
  hideLayer: '隐藏图层',
  showLayer: '显示图层',
  soloLayer: '独显此层 (Solo)',
  exitSolo: '退出独显',
  layerOpacity: '不透明度',
  doubleClickResetHint: '双击任意滑块可快速复位',
  alignmentWarningPrefix: '对齐偏差',

  builtinModels: {
    'preset-hizuki-saya': {
      name: '绯月纱夜 · 48层全能旗舰',
      subtitle: '48 层 2K 超模身材旗舰 · 飘动格纹短裙 / 可摘玫瑰金眼镜 / S 曲线腰身律动 / 双臂姿',
    },
    'preset-kuroha-rin': {
      name: '黑羽凛音 · 47层旗舰',
      subtitle: '47 层 2K 黄金沙漏旗舰 · 单眼 9 层 / 软体胸动物理 / 5 套秒换高定穿搭',
    },
    'preset-mixel-chan': {
      name: 'Mixel-Chan 2.0 · 米可酱',
      subtitle: '34 层 2K 无损旗舰 · 4K 宝石眼 / 5 元音嘴型 / 双段发梢 / 手绘星芒眼',
    },
    'preset-serena-lite': {
      name: 'Serena Lite · 塞蕾娜',
      subtitle: '9 槽位换装御姐 · 异色美瞳 HSL / 4 臂姿 / 伪 3D 圣殿',
    },
  },

  vaultTitle: 'Mixel 模型资产库',
  vaultSubtitle: '官方示范模型 · 本机 IndexedDB 作品 · 外部归档导入',
  vaultOfficialSection: '官方原创示范模型（MIT 开源）',
  vaultLocalSection: '本地保存的作品',
  vaultExportBackup: '整库备份',
  vaultClearAll: '清空',
  vaultEmptyHint: '暂无本地作品。使用「AI 拆件 / 上传」创作或导入模型包后会自动保存于浏览器本地。',
  vaultRenameTitle: '重命名',
  vaultDeleteTitle: '删除',
  vaultImportSection: '导入模型包（兼容多格式）',
  vaultImportBtn: '选择 .mixel2d.zip / rig.json / 社区兼容归档',
  vaultImportNote: '自动识别 Mixel .mixel2d.zip、LobeHub manifest.json、LangCore rig.json 与 KomaRig 归档，100% 本地解析。',

  creatorTitle: 'Mixel Live2D 角色工坊',
  creatorSubtitle: '单张静态立绘或提示词，一键拆解为支持帘幕眨眼、果冻眼与 2.5D 物理的可动模型',
  creatorUploadTab: '上传本地立绘',
  creatorGenerateTab: 'AI 文生立绘',
  creatorCharNameLabel: '角色名称',
  creatorCharNamePlaceholder: '给新角色起个名字...',
  creatorDefaultCharName: '原创 Live2D 角色',
  creatorDropTitle: '点击或拖拽 PNG / WebP / JPG 立绘到这里',
  creatorDropHint: '推荐正面居中、平视镜头、纯色或透明背景的二次元角色立绘，拆层精度最高。',
  creatorPromptPlaceholder: '描述发型、瞳色、服装风格、配件...',
  creatorAspectRatio: '画幅比例',
  creatorResolution: '分辨率',
  creatorGeneratingArt: '正在生成正面标准立绘...',
  creatorGenerateCredits: 'AI 生成立绘（约 {cost} 积分）',
  creatorGenerateByok: '使用 {provider} 生成立绘',
  creatorNeedChannelHint: '需先点击右上角「AI 通道」接入 OpenRouter / Google Key，或在 mixel.games 登录使用积分。',
  creatorPreviewEmpty: '上传或生成角色立绘后，将在此显示实时预览与拆层结果',
  creatorChooseTier: '选择 Live2D 拆层档位',
  creatorTierLocalTitle: '零成本本地快拆',
  creatorTierLocalBadge: '免 Key · 0 积分',
  creatorTierLocalDesc: '纯前端浏览器即时切分，立即可动体验物理与转头',
  creatorTierFastTitle: 'AI 极速 6 层',
  creatorTierFastDesc: '前发/后发/素脸/闭眼/开口/身体 6 层完整联动',
  creatorTierProTitle: 'AI 精雕 12 层',
  creatorTierProDesc: '独立左右眼白 Stencil + 刚性果冻虹膜 + 透眉',
  creatorRemoveBgLabel: '若原图带复杂背景，先用 AI 隔离透明背景（+{cost} 积分）',
  creatorEstimatedChannel: '预计通道',
  creatorFreeZeroCredits: '免费 · 0 积分',
  creatorCreditsApprox: '约 {cost} 积分',
  creatorStartSplit: '开始拆层并载入舞台',
  creatorSplitting: '正在拆解组装...',
  creatorLocalStep1: '本地视觉引擎正在切分头部、五官与身体轮廓...',
  creatorLocalStep2: '已完成 {count} 层本地拆件！',
  creatorConnectingPipeline: '正在连接 AI 拆层管线...',
  creatorNeedImageError: '请先上传角色立绘，或用左侧 AI 生成一张正面角色立绘。',
  creatorStyleChips: [
    {
      label: '赛博银发看板娘',
      prompt: '银紫渐变长双马尾二次元少女，蓝紫宝石大眼，学院机能短夹克配发光折纸挂饰，纯白背景正面居中站姿',
    },
    {
      label: '暗夜哥特蔷薇御姐',
      prompt: '暗红长直发哥特御姐，酒红瞳孔，丝绒蕾丝露肩束腰礼服，银十字锁骨链，精致日系赛璐璐插画正面居中',
    },
    {
      label: '绯樱和风巫女',
      prompt: '黑长直姬发式和风少女，琥珀金眼眸，赤金刺绣露肩振袖，发间彼岸花发钗，日系高端手办质感正面立绘',
    },
    {
      label: '星海精灵魔法师',
      prompt: '浅金波浪卷发精灵少女，碧蓝星光眼眸，白金圣女轻纱礼服与星辰发冠，清透日系二次元立绘正面居中',
    },
  ],

  exportTitle: '导出模型与推流嵌入',
  exportSubtitle: '{name}（{count} 图层 · 零密钥纯净打包）',
  exportMixelTitle: '导出 Mixel 官方模型包（.mixel2d.zip）',
  exportMixelDesc: '包含 rig.model.json（v1 规范）、全部分层 WebP/PNG 与帘幕眨眼/物理参数，可直接用于游戏与二次编辑。',
  exportAction: '导出',
  exportPsdTitle: 'Live2D / Photoshop 标准分层 PSD（.psd）',
  exportPsdDesc: '自动按 Cubism 规范编组（后发/身体/素脸/嘴/眼/眉/前发），PackBits 压缩 + 1:1 像素对齐，可直接拖入 Live2D Cubism 或 PS 精修。',
  exportPsdBadge: 'PSD · 专业分层',
  exportShareTitle: '零登录可捏脸分享页',
  exportShareDesc: '生成专属角色互动卡片链接，发给好友免登录即可捏脸、戴猫耳、测试表情。',
  exportNotice: '零 Cubism SDK 开源 WebGL2 引擎 · 与 Live2D Inc. 无关联',
  shareCardBtn: '分享角色页',
  toastShareCopied: '互动角色分享链接已复制到剪贴板',
  exportH5Title: 'Mixel H5 互动模板',
  exportH5Desc: '独立纯净 HTML5 工程包，可直接上传 Mixel 游戏平台。',
  exportH5Badge: 'ZIP · 零 CDN',
  exportPacking: '打包中...',
  exportPngTitle: '高清透明舞台截图',
  exportPngDesc: '截取当前表情、换装与姿态的高清透明 PNG 成片。',
  exportObsTitle: 'OBS 直播绿幕纯净源（Browser Source）',
  exportCopy: '复制',
  exportCopied: '已复制',
  exportCompatPrompt: '需要迁移到旧版第三方开源播放器？',
  exportCompatBtn: '导出第三方兼容归档 (.zip)',

  providerTitle: 'AI 通道与积分配置',
  providerSubtitle: '支持 Mixel 站内 AI 积分直连（免 Key）与开源自托管 BYOK（OpenRouter / Google）',
  providerTabCredits: 'Mixel AI 积分通道',
  providerNoKeyBadge: '免 Key',
  providerTabByok: '自带 API Key（BYOK）',
  providerGatewayTitle: 'Mixel OpenRouter 积分网关',
  providerStatusConnected: '已连接 Mixel 账号',
  providerStatusSignIn: '网关就绪 · 登录后启用',
  providerStatusStandalone: '独立开源预览模式',
  providerBalanceLabel: 'AI 创作积分余额',
  providerTopUpBtn: '补充积分 →',
  providerSignInBtn: '登录 Mixel 账号',
  providerVisitMixel: '前往 mixel.games',
  providerStandaloneNotice: '当前运行在本地/独立开源环境，尚未挂载 Mixel 主站登录会话。可切换右侧自带 API Key 或使用免 Key 本地快拆。',
  providerCostHeader: '站内 AI 积分参考消耗（以服务端实际结算为准 · 失败自动退回）',
  providerCostItems: {
    generate: 'AI 生成标准立绘',
    fast: 'AI 极速拆层（6 层）',
    pro: 'AI 精雕拆层（12 层）',
    removeBg: '背景隔离抠图',
    landmarks: '五官锚点识别',
    regen: '单部件精准重绘',
  },
  providerCreditsUnit: '积分',
  providerSecurityNote: '严格遵守 Mixel Open Core 隔离规范：AI 创作积分与玩家平台币分账独立管理，真实上游 OpenRouter 密钥仅驻留服务端，永不下发客户端或导出包。',
  providerCustomBaseUrl: 'HTTPS Base URL（OpenAI 兼容 /v1）',
  providerImageModelLabel: '图像生成与拆层模型',
  providerVisionModelLabel: '视觉锚点识别模型',
  providerKeyScopeNote: 'C-08 凭据隔离：Key 绝不写入导出包、工程文件或服务端日志',
  providerScopeSession: '仅本次标签页（推荐）',
  providerScopeLocal: '本机持久记住',
  providerTestBtn: '测试连通性',
  providerTestingBtn: '测试中...',
  providerCancelBtn: '取消',
  providerSaveBtn: '保存并应用',
  providerPillCredits: 'Mixel 积分',
  providerPillReady: '就绪',
  providerPillSetup: 'AI 通道',
  providerLatencySuffix: 'ms 延迟',
  providers: {
    'mixel-credits': {
      label: 'Mixel AI 积分通道',
      shortLabel: 'Mixel 积分',
      badge: '免 Key',
      keyUrlLabel: '前往 mixel.games/tools 开通',
      desc: '登录 Mixel 账号后直接使用平台 AI 创作积分，由服务端 OpenRouter 网关安全代理生成与拆层，失败自动退回。',
    },
    openrouter: {
      label: 'OpenRouter（自带 Key）',
      shortLabel: 'OpenRouter',
      badge: '开源推荐',
      keyUrlLabel: '获取 OpenRouter Key',
      desc: '一个 OpenRouter API Key 即可直接调用 Gemini 图像生成与视觉锚点识别模型，开源自托管零中间商抽成。',
    },
    google: {
      label: 'Google AI Studio（直连 Gemini）',
      shortLabel: 'Google AI',
      badge: '官方直连',
      keyUrlLabel: '获取 Google AI Studio Key',
      desc: '直连 Google Gemini 官方接口，适合已有 Google AI Studio 额度的创作者。',
    },
    custom: {
      label: '自定义 HTTPS 兼容端点',
      shortLabel: '自定义端点',
      badge: 'OpenAI 协议',
      keyUrlLabel: '',
      desc: '接入任意支持 OpenAI 兼容多模态协议的 HTTPS 网关（内置 C-08 SSRF 拦截与凭据隔离）。',
    },
  },

  closeLabel: '关闭',
  toastSwitchedModel: '已切换示范模型：{name}',
  toastLoadedLocal: '已载入本地作品：{name}',
  toastNewModelLoaded: '新角色已载入舞台：{name}',
  toastImportedSingle: '已导入模型包：{name}（{count} 层）',
  toastImportedBatch: '已批量导入 {count} 个模型',
  toastImportFailed: '导入失败',
  toastRecStarted: '开始录制 1080p（{w}×{h} {ext}）',
  toastRecFailed: '无法开始录制',
  toastRecSaved: '录制完成，已保存 {file}',
  toastRegenDone: '已精准重绘部件：{name}',
  toastRegenFailed: '单部件重绘失败',
  toastCalibratedNeutral: '已将当前姿态归零为中性面捕基准',
  toastProviderUpdated: 'AI 通道与积分配置已更新',
  toastBackupExported: '已导出完整模型资产库备份包',
  toastBackupFailed: '备份失败',
  toastMicEnabled: '麦克风实时口型已开启',
  toastMicFailed: '无法访问麦克风，请检查浏览器权限',
  toastShowreelStarted: '正在演绎剧目：{name}',
};

const ZH_TW: StudioStrings = {
  ...ZH_CN,
  appTagline: '導演級 WebGL2 零 SDK 互動工坊',
  createBtn: 'AI 拆件 / 上傳',
  exportBtn: '匯出',
  vaultBtn: '資產庫',
  apiBtn: 'AI 通道',
  recordStart: '錄製 1080p',
  recordStop: '停止錄製',
  modeAuto: 'AUTO 演出',
  modeCursor: '游標追視',
  modeWebcam: '離線面捕',
  modeManual: '手動精調',
  railLayers: '圖層',
  railWardrobe: '換裝',
  railSculpt: '微調',
  railRig: '綁定',
  tabParams: '微調',
  tabWardrobe: '換裝',
  tabRig: '綁定面捕',
  layersUnit: '層',
  blinkTooltip: '觸發自然上眼瞼簾幕眨眼（空白鍵）',
  slowMoActive: '0.25× 慢放',
  slowMoTooltip: '以 0.25× 慢放檢視簾幕眨眼細節',
  resetCameraTooltip: '重設鏡頭景別 (R)',
  directorFrameTooltip: '切換電影取景構圖框 (F)',
  micQuickTooltip: '一鍵開啟/關閉麥克風即時口型',
  toggleInspectorTooltip: '收合/展開右側控制台',
  stageHint: '捏臉頰：彈性拉扯 · 點頭頂：摸頭互動 · 拖曳：視線跟隨 · 滾輪：縮放',
  directorShowreels: '劇目連招',
  directorLiveCue: '即時劇目',
  directorMotions: '動作',
  directorProps: '貼紙配飾',
  stickers: {
    sweat: '汗滴',
    anger: '井字怒',
    sparkle: '星芒',
    hearts: '愛心',
    question: '問號',
    blush_lines: '紅暈斜線',
    cat_ears: '會動貓耳',
    shades: '賽博墨鏡',
  },
  clearStickers: '清空',
  cheekReactionLabels: {
    shy: '捏臉 · 害羞',
    jito: '捏臉 · 半瞇眼盯',
    puffed: '戳太多次 · 鼓臉抗議!',
  },
  cameraPresets: { full: '全身', bust: '半身', closeup: '特寫' },
  lightingLabel: '攝影棚燈光氛圍',
  lightingPresets: {
    atelier: '香檳主光',
    prism: '稜鏡青光',
    sunset: '落日暖陽',
    moonlight: '冷月清輝',
    flat: '自然平光',
  },
  patReactionToast: '已觸發摸頭互動反應',
  expressionsTitle: '逼真表情庫 (16)',
  expressionIntensity: '情緒強度',
  expressionGroups: { all: '全部', warm: '溫暖', playful: '俏皮', dramatic: '戲劇', calm: '舒緩' },
  expressions: {
    normal: { label: '自然預設', sub: 'Neutral' },
    happy: { label: '元氣綻笑', sub: 'Radiant' },
    wink: { label: '俏皮眨眼', sub: 'Wink' },
    blush: { label: '害羞微醺', sub: 'Flustered' },
    giggle: { label: '瞇眼甜笑', sub: 'Giggle' },
    starstruck: { label: '星眸憧憬', sub: 'Starstruck' },
    pout: { label: '鼓腮嘟嘴', sub: 'Pouty' },
    tsun: { label: '傲嬌斜睨', sub: 'Tsundere' },
    smug: { label: '得意輕笑', sub: 'Smug' },
    curious: { label: '疑惑挑眉', sub: 'Curious' },
    surprised: { label: '星芒驚喜', sub: 'Starry Awe' },
    shock: { label: '大吃一驚', sub: 'Startled' },
    fierce: { label: '凜然專注', sub: 'Fierce' },
    melancholy: { label: '楚楚委屈', sub: 'Wistful' },
    daydream: { label: '放空遐想', sub: 'Daydream' },
    sleepy: { label: '慵懶半闔', sub: 'Drowsy' },
  },
  vowelsTitle: 'AIUEO 母音口型',
  vowels: { REST: '閉', A: 'A', I: 'I', U: 'U', E: 'E', O: 'O' },
  motionsTitle: '程序化演出動作 (16)',
  motions: {
    nod: { label: '溫柔點頭', sub: 'Agree' },
    shake_no: { label: '輕輕搖頭', sub: 'Shake' },
    greet_bow: { label: '優雅致意', sub: 'Bow' },
    talk: { label: '自然對話', sub: 'AIUEO' },
    tilt: { label: '俏皮歪頭', sub: 'Tilt' },
    gasp: { label: '驚呼一跳', sub: 'Gasp' },
    laugh: { label: '開心大笑', sub: 'Laugh' },
    shy_fidget: { label: '害羞扭捏', sub: 'Fidget' },
    bounce: { label: '元氣小跳', sub: 'Hop' },
    breeze: { label: '微風拂髮', sub: 'Breeze' },
    sigh: { label: '長舒一口氣', sub: 'Sigh' },
    look_around: { label: '靈動環顧', sub: 'Scan' },
    hip_sway_groove: { label: '甜酷搖擺舞', sub: 'S 曲線' },
    shy_peek: { label: '嬌羞探身', sub: '貼近' },
    runway_turn: { label: '轉腰回眸', sub: '3/4 側身' },
    wind_bloom: { label: '微風綻裙', sub: '髮絲翻飛' },
  },
  idleActs: {
    greet_talk: '元氣打招呼',
    curious_wink: '歪頭 Wink',
    shy_glance: '害羞偷看',
    happy_bounce: '元氣小跳',
    breeze_enjoy: '微風拂髮',
    tsun_hmph: '傲嬌撇頭',
    curious_look: '好奇張望',
    sweet_nod: '開心點頭',
    starry_wonder: '星芒憧憬',
    soft_giggle: '瞇眼輕笑',
  },
  showreels: {
    stream_intro: '直播開場秀',
    tsundere_skit: '傲嬌小劇場',
    starry_moment: '驚喜發現',
    calm_interlude: '治癒休憩',
  },
  resetAll: '重設',
  paramGroupHead: '頭部姿態 (Angle X/Y/Z)',
  paramGroupEyes: '眼睛、視線與眉眼',
  paramGroupMouth: 'VBridger 口型與腮紅',
  paramGroupBody: '身體與手臂',
  paramAngleX: '左右轉頭 X',
  paramAngleY: '抬頭低頭 Y',
  paramAngleZ: '歪頭傾斜 Z',
  paramEyeLOpen: '左眼開合',
  paramEyeROpen: '右眼開合',
  paramEyeLSmile: '左眼笑弧',
  paramEyeRSmile: '右眼笑弧',
  paramEyeBallX: '視線水平 X',
  paramEyeBallY: '視線垂直 Y',
  paramEyeStarry: '眼中星芒',
  paramBrowY: '眉位高低',
  paramMouthOpenY: '張口幅度 OpenY',
  paramMouthForm: '嘴角弧度 Form',
  paramMouthFunnel: '圓唇 Funnel (O)',
  paramMouthPucker: '嘟嘴 Pucker (U)',
  paramCheekPuff: '鼓腮 CheekPuff',
  paramCheekBlush: '臉頰紅暈 Blush',
  paramBodyAngleX: '身體左右轉 X',
  paramBodyAngleY: '身體前傾後仰 Y',
  paramBodyAngleZ: '身體傾斜 Z',
  paramArmL: '左臂微擺',
  paramArmR: '右臂微擺',
  armPose: '可動手臂姿態',
  armPoseLockedByCoat: '外套防穿模鎖臂中',
  wardrobeEmptyTitle: '目前模型未啟用多槽位換裝',
  wardrobeEmptyDesc: '切換至 Serena Lite 示範模型即可體驗 9 槽位自由混搭、異色美瞳 HSL 染色與 4 種可動手臂姿態。',
  wardrobeSwitchSerenaBtn: '切換到 Serena Lite',
  recolorStudioTitle: '全角色即時染髮 & 異色瞳調色盤',
  recolorChannels: { hair: '髮色', eyeL: '左瞳', eyeR: '右瞳', outfit: '服裝', accent: '配飾' },
  recolorHue: '色相偏移',
  recolorSat: '飽和度',
  recolorLum: '明度',
  recolorReset: '重設配色',
  savedLooksTitle: '已儲存穿搭方案',
  saveLookBtn: '+ 儲存穿搭',
  aiWardrobeTitle: 'AI 一鍵換新衣 / 頭飾',
  aiWardrobeDesc: '鎖定原臉部與骨骼，呼叫 Nano Banana 3 只重繪替換服飾/頭飾並自動加入可切換衣櫃。',
  aiWardrobePromptPlaceholder: '例如：賽博霓虹機能連帽外套，帶青色發光拉鍊...',
  aiWardrobeGenerateBtn: '生成並試穿',
  aiWardrobeBusy: 'AI 裁縫生成中...',
  customPropsTitle: '主播掛件 & 自訂 PNG 錨點道具',
  customPropsUploadBtn: '+ 上傳 PNG / GIF',
  customPropsDragHint: '點擊道具後可直接在舞台畫布上自由拖曳定位。',
  customPropsPinLabel: '綁定隨動部位',
  customPropsPinTargets: {
    head_top: '跟隨頭頂',
    temple_l: '左太陽穴',
    temple_r: '右太陽穴',
    eyes: '跟隨眼部',
    body: '跟隨軀幹',
    stage: '固定前景桌面',
  },
  customPropsScale: '大小',
  customPropsRotate: '旋轉',
  customPropsFlip: '水平翻轉',
  wardrobeSlots: {
    eyes: '寶石美瞳 / 異色瞳',
    hair: '髮型與髮色',
    dress: '禮服 / 主裝',
    coat: '披肩 / 外套',
    socks: '絲襪 / 腿飾',
    shoes: '高跟鞋履',
    necklace: '頸飾 / 鎖骨鏈',
    headwear: '頭飾 / 角冠',
    wings: '光翼 / 背飾',
  },
  armPoses: { default: '輕擺雙臂', behind_back: '嬌羞背手', hip: '女王叉腰', collarbone: '輕撫鎖骨', queen: '高定雙姿' },
  hipWaveToggle: 'S 曲線腰身律動（連續擺胯）',
  hipWaveAmp: '腰身擺動幅度',
  hipWaveSpeed: '腰身律動速度',
  physicsEnable: '啟用 Physics3 級聯物理',
  autoBlink: '自然雙連眨眼',
  autoBreath: '胸腔律動呼吸',
  animePasses: '二次元瀏海投影與透眉',
  directorFrameToggle: '電影取景構圖輔助線',
  physicsStrength: '全域物理強度',
  hairPhysics: '頭髮 / 雙馬尾慣性',
  eyeJellyIntensity: '眼部果凍高光晃動',
  bustPhysics: '胸部 / 衣擺彈性',
  ambientWind: '舞台微風 Wind',
  stageBackdropTitle: '舞台背景與 OBS 綠幕',
  stageBackdrops: { ink: '曜石暗夜台', paper: '畫廊暖紙', grid: '透明棋盤', chroma: 'OBS 綠幕', scene: '偽 3D 聖殿', room3d: '3D 虛擬直播間', custom: '自訂圖/影片' },
  virtualRoomsTitle: '3D 虛擬直播間場景',
  foregroundDeskToggle: '前景主播書桌與鍵鼠層',
  roomLightBlendLabel: '2D × 3D 環境輪廓光融合',
  bgBlurLabel: '背景景深虛化 (Bokeh)',
  customBgUploadBtn: '+ 上傳背景圖 / MP4',
  bgmQuickTooltip: '一鍵播放/靜音場景 BGM（說話自動壓低）',
  audioStudioTitle: '場景 BGM 與氛圍白噪混音台',
  bgmPlayBtn: '播放 BGM',
  bgmPauseBtn: '暫停 BGM',
  bgmAutoMatchRoom: '切換直播間自動配對配樂與白噪',
  bgmUploadBtn: '+ 自選 MP3',
  ambienceTitle: '環境氛圍音（零體積即時合成）',
  ambienceLabels: { none: '關閉', rain: '雨聲', breeze_chime: '風鈴', cafe_vinyl: '黑膠', cosmic: '星空' },
  mixerBgmVol: 'BGM 音量（說話自動避讓）',
  mixerAmbVol: '環境白噪音',
  mixerVoiceVol: '角色語音音量',
  mixerSfxVol: '摸頭/捏臉微音效',
  voiceStudioTitle: '語音 TTS 與情緒台詞導演',
  voiceModeBrowser: '免費語音',
  voiceModeHosted: 'Mixel AI (2✦)',
  voiceModeNeural: '自帶 / 本機',
  voiceUploadClipBtn: '+ 匯入配音對口型',
  voiceScriptPlaceholder: '[wink] ふふっ、やっと会いに来てくれたね？ 支援日語/多語種與 [blush]/[pout]/[nod] 標籤...',
  voiceSpeakBtn: '讓角色開口說話',
  voiceStopBtn: '停止發聲',
  voiceReplayBtn: '重播',
  voiceDownloadBtn: '儲存配音',
  voicePitch: '音高 Pitch',
  voiceRate: '語速 Speed',
  voiceSystemVoice: '系統音色',
  voiceTagHint: '支援行內導演標籤：[happy] [wink] [blush] [pout] [starstruck] [nod] [tilt] [hop]',
  voiceLangLabel: '配音語種',
  voicePersonaLabel: '二次元挑逗聲線',
  voiceTeaseOnClick: '滑鼠點擊人物隨機觸發日語挑逗語音',
  voiceIntroBtn: '日語打招呼',
  voiceHostedHint: '每句僅消耗 2 積分（失敗自動全額退還），內建可愛/御姐挑逗日語聲線。',
  rigDebugTitle: '視覺化綁骨與網格除錯',
  calibrateAnchors: '8 點畫布錨點校準',
  showMesh: '顯示變形網格 (M)',
  webcamConsoleTitle: '離線 ARKit 52 面捕控制台',
  webcamSearching: '尋找人臉...',
  privacyMode: '隱私點雲模式',
  micLipSync: '麥克風即時口型',
  oneEuroSmoothing: 'One-Euro 平滑度',
  calibrateNeutral: '歸零中性基準',
  vtuberStartCam: '開啟攝影機即時動捕',
  vtuberStopCam: '停止攝影機動捕',
  vtuberAfkBadge: '離席休眠',
  vtuberCameraLabel: '攝影機裝置',
  vtuberMicLabel: '麥克風裝置',
  vtuberDefaultDevice: '系統預設裝置',
  vtuberPresets: { natural: '自然流暢', expressive: '元氣誇張', steady: '穩重防抖' },
  vtuberHybridLip: '攝影機 + 5 母音麥混合口型',
  vtuberPositionParallax: '6DoF 靠近縮放與平移視差',
  vtuberAfkSleep: '離席自動休眠（3 秒無人臉）',
  vtuberAutoEmotion: '大笑星芒 & 鼓腮自動連動',
  vtuberMirrorCam: '鏡像畫面',
  vtuberInvertYaw: '反轉左右轉頭',
  vtuberHeadSens: '頭部靈敏度',
  vtuberEyeSens: '眼部靈敏度',
  vtuberMouthSens: '嘴型靈敏度',
  vtuberDeadzone: '中心防抖死區',
  obsPopoutTitle: 'OBS 獨立純淨輸出窗',
  obsAspectGuide: '直播畫幅安全框',
  obsPopout16x9: '彈出 16:9 橫屏 (OBS)',
  obsPopout9x16: '彈出 9:16 豎屏 (Shorts)',
  obsPopoutHint: '透過本機通道 60 FPS 即時鏡像面捕、表情與貼紙至無 UI 純淨視窗，OBS 視窗擷取即刻開播。',
  anchorBanner: '錨點校準模式：直接拖曳彩色控制點對齊雙眼、嘴部、頸部樞紐與髮根',
  webglInitFailed: 'WebGL2 渲染器初始化失敗',
  webcamStartFailed: '攝影機啟動失敗，請確認權限或 HTTPS 環境',
  landmarkPins: {
    headPivot: '頸部樞紐',
    headCenter: '頭部中心',
    leftEye: '左眼',
    rightEye: '右眼',
    mouth: '嘴部',
    hairRootL: '左髮根',
    hairRootR: '右髮根',
    bustCenter: '胸部物理點',
  },
  layersTitle: '部件圖層棧',
  layersHoverHint: '懸停高亮網格',
  layersSearchPlaceholder: '篩選圖層...',
  newSplitBtn: '新建 / 拆層',
  switchModelBtn: '切換',
  officialDemoBadge: 'MIT 官方示範',
  activeBadge: '目前',
  importArchiveBtn: '匯入歸檔',
  assetVaultBtn: '資產庫',
  zoomInspectTitle: '點擊放大檢視單層透明資產 (50%-500%)',
  moveLayerUp: '上移層級',
  moveLayerDown: '下移層級',
  aiRegeneratePart: 'AI 精準重繪此部件',
  downloadLayerPng: '下載單層 PNG',
  hideLayer: '隱藏圖層',
  showLayer: '顯示圖層',
  soloLayer: '獨顯此層 (Solo)',
  exitSolo: '退出獨顯',
  layerOpacity: '不透明度',
  doubleClickResetHint: '雙擊任意滑桿可快速重設',
  alignmentWarningPrefix: '對齊偏差',
  builtinModels: {
    'preset-hizuki-saya': {
      name: '緋月紗夜 · 48層全能旗艦',
      subtitle: '48 層 2K 超模身材旗艦 · 飄動格紋短裙 / 可摘玫瑰金眼鏡 / S 曲線腰身律動 / 雙臂姿',
    },
    'preset-kuroha-rin': {
      name: '黑羽凜音 · 47層旗艦',
      subtitle: '47 層 2K 黃金沙漏旗艦 · 單眼 9 層 / 軟體胸動物理 / 5 套秒換高訂穿搭',
    },
    'preset-mixel-chan': {
      name: 'Mixel-Chan 2.0 · 米可醬',
      subtitle: '34 層 2K 無損旗艦 · 4K 寶石眼 / 5 母音嘴型 / 雙段髮梢 / 手繪星芒眼',
    },
    'preset-serena-lite': {
      name: 'Serena Lite · 塞蕾娜',
      subtitle: '9 槽位換裝御姐 · 異色美瞳 HSL / 4 臂姿 / 偽 3D 聖殿',
    },
  },
  vaultTitle: 'Mixel 模型資產庫',
  vaultSubtitle: '官方示範模型 · 本機 IndexedDB 作品 · 外部歸檔匯入',
  vaultOfficialSection: '官方原創示範模型（MIT 開源）',
  vaultLocalSection: '本機儲存的作品',
  vaultExportBackup: '整庫備份',
  vaultEmptyHint: '尚無本機作品。使用「AI 拆件 / 上傳」創作或匯入模型包後會自動儲存於瀏覽器本機。',
  vaultRenameTitle: '重新命名',
  vaultDeleteTitle: '刪除',
  vaultImportSection: '匯入模型包（相容多格式）',
  vaultImportBtn: '選擇 .mixel2d.zip / rig.json / 社群相容歸檔',
  vaultImportNote: '自動辨識 Mixel 官方 .mixel2d.zip、LangCore rig.json 與舊版開源歸檔，100% 本機解析。',
  creatorTitle: 'Mixel Live2D 角色工坊',
  creatorSubtitle: '單張靜態立繪或提示詞，一鍵拆解為支援簾幕眨眼、果凍眼與 2.5D 物理的可動模型',
  creatorUploadTab: '上傳本機立繪',
  creatorGenerateTab: 'AI 文生立繪',
  creatorCharNameLabel: '角色名稱',
  creatorCharNamePlaceholder: '幫新角色取個名字...',
  creatorDefaultCharName: '原創 Live2D 角色',
  creatorDropTitle: '點擊或拖曳 PNG / WebP / JPG 立繪到這裡',
  creatorDropHint: '建議正面居中、平視鏡頭、純色或透明背景的二次元角色立繪，拆層精度最高。',
  creatorPromptPlaceholder: '描述髮型、瞳色、服裝風格、配件...',
  creatorAspectRatio: '畫幅比例',
  creatorResolution: '解析度',
  creatorGeneratingArt: '正在生成正面標準立繪...',
  creatorGenerateCredits: 'AI 生成立繪（約 {cost} 積分）',
  creatorGenerateByok: '使用 {provider} 生成立繪',
  creatorNeedChannelHint: '請先點擊右上角「AI 通道」接入 OpenRouter / Google Key，或在 mixel.games 登入使用積分。',
  creatorPreviewEmpty: '上傳或生成角色立繪後，將在此顯示即時預覽與拆層結果',
  creatorChooseTier: '選擇 Live2D 拆層檔位',
  creatorTierLocalTitle: '零成本本機快拆',
  creatorTierLocalDesc: '純前端瀏覽器即時切分，立即可動體驗物理與轉頭',
  creatorTierFastTitle: 'AI 極速 6 層',
  creatorTierFastDesc: '前髮/後髮/素臉/閉眼/開口/身體 6 層完整聯動',
  creatorTierProTitle: 'AI 精雕 12 層',
  creatorTierProDesc: '獨立左右眼白 Stencil + 剛性果凍虹膜 + 透眉',
  creatorRemoveBgLabel: '若原圖帶複雜背景，先用 AI 隔離透明背景（+{cost} 積分）',
  creatorEstimatedChannel: '預計通道',
  creatorFreeZeroCredits: '免費 · 0 積分',
  creatorCreditsApprox: '約 {cost} 積分',
  creatorStartSplit: '開始拆層並載入舞台',
  creatorSplitting: '正在拆解組裝...',
  creatorLocalStep1: '本機視覺引擎正在切分頭部、五官與身體輪廓...',
  creatorLocalStep2: '已完成 {count} 層本機拆件！',
  creatorConnectingPipeline: '正在連線 AI 拆層管線...',
  creatorNeedImageError: '請先上傳角色立繪，或用左側 AI 生成一張正面角色立繪。',
  exportTitle: '匯出模型與推流嵌入',
  exportSubtitle: '{name}（{count} 圖層 · 零金鑰純淨打包）',
  exportMixelTitle: '匯出 Mixel 官方模型包（.mixel2d.zip）',
  exportMixelDesc: '包含 rig.model.json（v1 規範）、全部分層 WebP/PNG 與簾幕眨眼/物理參數，可直接用於遊戲與二次編輯。',
  exportAction: '匯出',
  exportPsdTitle: 'Live2D / Photoshop 標準分層 PSD（.psd）',
  exportPsdDesc: '自動依 Cubism 規範編組（後髮/身體/素臉/嘴/眼/眉/前髮），PackBits 壓縮 + 1:1 像素對齊，可直接拖入 Live2D Cubism 或 PS 精修。',
  exportPsdBadge: 'PSD · 專業分層',
  exportShareTitle: '零登入可捏臉分享頁',
  exportShareDesc: '產生專屬角色互動卡片連結，分享給好友免登入即可捏臉、戴貓耳、試玩表情。',
  exportNotice: '零 Cubism SDK 開源 WebGL2 引擎 · 與 Live2D Inc. 無關聯',
  shareCardBtn: '分享角色頁',
  toastShareCopied: '互動角色分享連結已複製到剪貼簿',
  exportH5Title: 'Mixel H5 互動範本',
  exportH5Desc: '獨立純淨 HTML5 專案包，可直接上傳 Mixel 遊戲平台。',
  exportPngTitle: '高畫質透明舞台截圖',
  exportPngDesc: '擷取目前表情、換裝與姿態的高畫質透明 PNG 成片。',
  exportObsTitle: 'OBS 直播綠幕純淨源（Browser Source）',
  exportCopy: '複製',
  exportCopied: '已複製',
  exportCompatPrompt: '需要遷移到舊版第三方開源播放器？',
  exportCompatBtn: '匯出第三方相容歸檔 (.zip)',
  providerTitle: 'AI 通道與積分設定',
  providerSubtitle: '支援 Mixel 站內 AI 積分直連（免 Key）與開源自託管 BYOK（OpenRouter / Google）',
  providerTabByok: '自備 API Key（BYOK）',
  providerGatewayTitle: 'Mixel OpenRouter 積分閘道',
  providerStatusConnected: '已連線 Mixel 帳號',
  providerStatusSignIn: '閘道就緒 · 登入後啟用',
  providerStatusStandalone: '獨立開源預覽模式',
  providerBalanceLabel: 'AI 創作積分餘額',
  providerTopUpBtn: '補充積分 →',
  providerSignInBtn: '登入 Mixel 帳號',
  providerStandaloneNotice: '目前執行於本機/獨立開源環境，尚未掛載 Mixel 主站登入工作階段。可切換右側自備 API Key 或使用免 Key 本機快拆。',
  providerCostHeader: '站內 AI 積分參考消耗（以伺服器端實際結算為準 · 失敗自動退回）',
  providerCostItems: {
    generate: 'AI 生成標準立繪',
    fast: 'AI 極速拆層（6 層）',
    pro: 'AI 精雕拆層（12 層）',
    removeBg: '背景隔離去背',
    landmarks: '五官錨點辨識',
    regen: '單部件精準重繪',
  },
  providerSecurityNote: '嚴格遵守 Mixel Open Core 隔離規範：AI 創作積分與玩家平台幣分帳獨立管理，真實上游 OpenRouter 金鑰僅駐留伺服器端。',
  providerImageModelLabel: '圖像生成與拆層模型',
  providerVisionModelLabel: '視覺錨點辨識模型',
  providerKeyScopeNote: 'C-08 憑證隔離：Key 絕不寫入匯出包、專案檔或伺服器日誌',
  providerScopeSession: '僅本次分頁（建議）',
  providerScopeLocal: '本機持久記住',
  providerTestBtn: '測試連線',
  providerTestingBtn: '測試中...',
  providerSaveBtn: '儲存並套用',
  providerLatencySuffix: 'ms 延遲',
  providers: {
    'mixel-credits': {
      label: 'Mixel AI 積分通道',
      shortLabel: 'Mixel 積分',
      badge: '免 Key',
      keyUrlLabel: '前往 mixel.games/tools 開通',
      desc: '登入 Mixel 帳號後直接使用平台 AI 創作積分，由伺服器端 OpenRouter 閘道安全代理生成與拆層，失敗自動退回。',
    },
    openrouter: {
      label: 'OpenRouter（自備 Key）',
      shortLabel: 'OpenRouter',
      badge: '開源推薦',
      keyUrlLabel: '取得 OpenRouter Key',
      desc: '單一 OpenRouter API Key 即可直接呼叫 Gemini 圖像生成與視覺錨點辨識模型，開源自託管零抽成。',
    },
    google: {
      label: 'Google AI Studio（直連 Gemini）',
      shortLabel: 'Google AI',
      badge: '官方直連',
      keyUrlLabel: '取得 Google AI Studio Key',
      desc: '直連 Google Gemini 官方介面，適合已有 Google AI Studio 額度的創作者。',
    },
    custom: {
      label: '自訂 HTTPS 相容端點',
      shortLabel: '自訂端點',
      badge: 'OpenAI 協定',
      keyUrlLabel: '',
      desc: '接入任意支援 OpenAI 相容多模態協定的 HTTPS 閘道（內建 C-08 SSRF 攔截與憑證隔離）。',
    },
  },
  closeLabel: '關閉',
  toastSwitchedModel: '已切換示範模型：{name}',
  toastLoadedLocal: '已載入本機作品：{name}',
  toastNewModelLoaded: '新角色已載入舞台：{name}',
  toastImportedSingle: '已匯入模型包：{name}（{count} 層）',
  toastImportedBatch: '已批次匯入 {count} 個模型',
  toastImportFailed: '匯入失敗',
  toastRecStarted: '開始錄製 1080p（{w}×{h} {ext}）',
  toastRecFailed: '無法開始錄製',
  toastRecSaved: '錄製完成，已儲存 {file}',
  toastRegenDone: '已精準重繪部件：{name}',
  toastRegenFailed: '單部件重繪失敗',
  toastCalibratedNeutral: '已將目前姿態歸零為中性面捕基準',
  toastProviderUpdated: 'AI 通道與積分設定已更新',
  toastBackupExported: '已匯出完整模型資產庫備份包',
  toastBackupFailed: '備份失敗',
  toastMicEnabled: '麥克風即時口型已開啟',
  toastMicFailed: '無法存取麥克風，請檢查瀏覽器權限',
  toastShowreelStarted: '正在演繹劇目：{name}',
};

const JA: StudioStrings = {
  ...EN,
  appName: 'Mixel Live2D Studio',
  appTagline: 'WebGL2 ゼロSDK 演出＆リグスタジオ',
  createBtn: 'AI 分割 / 読込',
  exportBtn: '書き出し',
  vaultBtn: '保管庫',
  apiBtn: 'AI 接続',
  recordStart: '1080p 録画',
  recordStop: '録画停止',
  modeAuto: 'AUTO 演出',
  modeCursor: 'カーソル追従',
  modeWebcam: 'オフライン顔認識',
  modeManual: '手動調整',

  railActor: 'モデル',
  railLayers: 'レイヤー',
  railPerform: '演技',
  railWardrobe: '着せ替え',
  railSculpt: '微調整',
  railStage: 'ステージ',
  railRig: 'リグ',
  tabExpr: '演技',
  tabParams: '微調整',
  tabWardrobe: '着せ替え',
  tabPhysics: 'ステージ',
  tabRig: 'リグ/認識',

  layersUnit: '層',
  blinkBtn: 'まばたき',
  blinkTooltip: '自然な上まぶたカーテン瞬きを再生 (Space)',
  slowMoBtn: '0.25×',
  slowMoActive: '0.25× スロー',
  slowMoTooltip: '0.25倍速でまばたき詳細を確認',
  resetCameraTooltip: 'カメラをリセット (R)',
  directorFrameTooltip: 'シネマ構図ガイド切替 (F)',
  micQuickTooltip: 'マイクリップシンク ON/OFF',
  toggleInspectorTooltip: 'インスペクター開閉',
  stageHint: '頬つまみ：ぷにぷに伸縮 · 頭クリック：なでなで · ドラッグ：視線追従 · ホイール：ズーム',
  directorShowreels: '演出セット',
  directorStopReel: '停止',
  directorLiveCue: '上演中',
  directorExpressions: '表情',
  directorMotions: '動作',
  directorProps: 'アクセ・漫符',
  stickers: {
    sweat: '焦り汗',
    anger: '怒りマーク',
    sparkle: 'キラキラ',
    hearts: 'ハート',
    question: 'ハテナ',
    blush_lines: '照れ線 ///',
    cat_ears: '動くネコミミ',
    shades: 'サングラス',
  },
  clearStickers: '解除',
  cheekReactionLabels: {
    shy: 'ぷにぷに · 照れ',
    jito: 'ぷにぷに · ジト目',
    puffed: 'つつきすぎ · ぷくーっ！',
  },
  cameraPresets: { full: '全身', bust: 'バスト', closeup: '顔アップ' },
  lightingLabel: 'スタジオ照明',
  lightingPresets: {
    atelier: 'アトリエ金光',
    prism: 'プリズム光',
    sunset: 'サンセット',
    moonlight: 'ムーンライト',
    flat: 'フラット',
  },
  patReactionToast: 'なでなでリアクション発動',

  expressionsTitle: '表情プリセット (16)',
  expressionIntensity: '表情の強さ',
  expressionGroups: { all: 'すべて', warm: '温か', playful: 'お茶目', dramatic: 'ドラマ', calm: '穏やか' },
  expressions: {
    normal: { label: 'ニュートラル', sub: '通常' },
    happy: { label: '満面の笑み', sub: '元気' },
    wink: { label: 'ウィンク', sub: 'お茶目' },
    blush: { label: '照れ赤面', sub: '恥ずかしい' },
    giggle: { label: 'くすくす笑い', sub: '笑顔弧' },
    starstruck: { label: 'きらきら憧れ', sub: '星瞳' },
    pout: { label: 'むすっと膨れ', sub: 'ぷく顔' },
    tsun: { label: 'ツンデレ', sub: '流し目' },
    smug: { label: 'ドヤ顔', sub: '得意げ' },
    curious: { label: 'きょとん疑問', sub: '片眉上げ' },
    surprised: { label: '星芒びっくり', sub: '感動' },
    shock: { label: '驚愕ショック', sub: '見開き' },
    fierce: { label: '凛々しい決意', sub: '真剣' },
    melancholy: { label: 'うるうる切ない', sub: '困り眉' },
    daydream: { label: 'うっとり夢想', sub: 'リラックス' },
    sleepy: { label: 'うとうと眠気', sub: '半目' },
  },
  vowelsTitle: 'AIUEO 母音リップ',
  vowels: { REST: '閉', A: 'あ', I: 'い', U: 'う', E: 'え', O: 'お' },
  motionsTitle: 'モーション演出 (16)',
  motions: {
    nod: { label: 'うなずく', sub: '賛成' },
    shake_no: { label: '首を振る', sub: 'いやいや' },
    greet_bow: { label: '優雅にお辞儀', sub: 'あいさつ' },
    talk: { label: 'おしゃべり', sub: 'AIUEO' },
    tilt: { label: '首をかしげる', sub: '疑問' },
    gasp: { label: 'ハッと驚く', sub: 'リアクション' },
    laugh: { label: '楽しく笑う', sub: '笑顔' },
    shy_fidget: { label: '照れもじもじ', sub: 'はにかみ' },
    bounce: { label: 'ぴょんと跳ねる', sub: '元気' },
    breeze: { label: 'そよ風', sub: '髪ゆれ' },
    sigh: { label: 'ほっとため息', sub: '深呼吸' },
    look_around: { label: 'きょろきょろ', sub: '視線先行' },
    hip_sway_groove: { label: '腰くねくねダンス', sub: 'S字リズム' },
    shy_peek: { label: 'てれ覗き込み', sub: '前傾' },
    runway_turn: { label: '振り返りポーズ', sub: '3/4回転' },
    wind_bloom: { label: 'そよ風なびき', sub: '髪・スカート' },
  },
  idleActs: {
    greet_talk: '元気にあいさつ',
    curious_wink: '小首ウィンク',
    shy_glance: '照れチラ見',
    happy_bounce: 'ぴょんジャンプ',
    breeze_enjoy: 'そよ風ゆれ',
    tsun_hmph: 'ツンぷいっ',
    curious_look: 'きょろきょろ',
    sweet_nod: 'にっこり頷き',
    starry_wonder: 'きらめき仰ぎ',
    soft_giggle: 'くすくす笑い',
  },
  showreels: {
    stream_intro: '配信オープニング',
    tsundere_skit: 'ツンデレ小劇場',
    starry_moment: 'きらめく発見',
    calm_interlude: 'まったり休憩',
  },

  resetAll: 'リセット',
  paramGroupHead: '頭部角度 (Angle X/Y/Z)',
  paramGroupEyes: '目・視線・眉',
  paramGroupMouth: 'VBridger 口型・チーク',
  paramGroupBody: '体・腕',
  paramAngleX: '左右回転 X',
  paramAngleY: '上下チルト Y',
  paramAngleZ: '傾き Z',
  paramEyeLOpen: '左目 開閉',
  paramEyeROpen: '右目 開閉',
  paramEyeLSmile: '左目 笑顔',
  paramEyeRSmile: '右目 笑顔',
  paramEyeBallX: '視線 X',
  paramEyeBallY: '視線 Y',
  paramEyeStarry: '瞳の星光',
  paramBrowY: '眉の高さ',
  paramMouthOpenY: '口の開き Y',
  paramMouthForm: '口角カーブ',
  paramMouthFunnel: 'すぼめ (O)',
  paramMouthPucker: '突き出し (U)',
  paramCheekPuff: '頬ふくらみ',
  paramCheekBlush: 'チーク赤み',
  paramBodyAngleX: '体 左右回転',
  paramBodyAngleY: '体 前後傾',
  paramBodyAngleZ: '体 傾き',
  paramArmL: '左腕スイング',
  paramArmR: '右腕スイング',

  armPose: '腕ポーズ切替',
  armPoseLockedByCoat: 'コート貫通防止のため腕固定中',
  wardrobeEmptyTitle: '着せ替えスロット未対応モデル',
  wardrobeEmptyDesc: 'Serena Lite に切り替えると 9 スロット着せ替え、オッドアイ HSL 染色、4 種類の腕ポーズを体験できます。',
  wardrobeSwitchSerenaBtn: 'Serena Lite を開く',
  recolorStudioTitle: '全キャラ対応カラー＆オッドアイ調整',
  recolorChannels: { hair: '髪色', eyeL: '左瞳', eyeR: '右瞳', outfit: '衣装', accent: 'アクセ' },
  recolorHue: '色相',
  recolorSat: '彩度',
  recolorLum: '明るさ',
  recolorReset: '色を戻す',
  savedLooksTitle: '保存済みコーデ',
  saveLookBtn: '+ コーデ保存',
  aiWardrobeTitle: 'AI ワンクリック新衣装 / 髪飾り',
  aiWardrobeDesc: '顔・目・物理を維持したまま Nano Banana 3 で衣装や髪飾りだけを生成して着せ替えます。',
  aiWardrobePromptPlaceholder: '例：ネオンシアン発光ジッパー付きサイバーパーカー...',
  aiWardrobeGenerateBtn: '生成して着替える',
  aiWardrobeBusy: '新衣装を生成中...',
  customPropsTitle: '配信小物 & カスタム PNG ピン留め',
  customPropsUploadBtn: '+ PNG / GIF 追加',
  customPropsDragHint: 'ステージ上で小物を直接ドラッグして位置調整できます。',
  customPropsPinLabel: '追従アンカー',
  customPropsPinTargets: {
    head_top: '頭頂に追従',
    temple_l: '左こめかみ',
    temple_r: '右こめかみ',
    eyes: '目元に追従',
    body: '体に追従',
    stage: '手前固定（デスク）',
  },
  customPropsScale: 'サイズ',
  customPropsRotate: '回転',
  customPropsFlip: '左右反転',
  wardrobeSlots: {
    eyes: '宝石カラコン / オッドアイ',
    hair: 'ヘアスタイル＆カラー',
    dress: 'ドレス / メイン衣装',
    coat: 'マント / アウター',
    socks: 'タイツ / ソックス',
    shoes: 'シューズ',
    necklace: 'ネックレス',
    headwear: 'ヘッドドレス / 角',
    wings: '翼 / 背面装飾',
  },
  armPoses: { default: '自然おろし', behind_back: '後ろ手', hip: '腰に手', collarbone: '鎖骨添え', queen: 'クイーン双姿' },
  hipWaveToggle: '腰くねくね運動（S字ウェーブ）',
  hipWaveAmp: '腰振りの幅',
  hipWaveSpeed: '腰振り速度',

  physicsEnable: 'Physics3 連動物理演算',
  autoBlink: '自然な自動まばたき',
  autoBreath: '自然な胸郭呼吸',
  animePasses: '前髪影＆透け眉パス',
  directorFrameToggle: 'シネマ構図ガイド',
  physicsStrength: '全体物理強度',
  hairPhysics: '髪・ツインテール慣性',
  eyeJellyIntensity: '瞳ハイライト揺れ',
  bustPhysics: '体・衣装の弾性',
  ambientWind: 'ステージの風',
  stageBackdropTitle: 'ステージ背景＆OBS 透過',
  stageBackdrops: { ink: 'オブシディアン', paper: 'スタジオ紙', grid: '透過グリッド', chroma: 'OBS 緑幕', scene: '2.5D 聖堂', room3d: '3D 仮想部屋', custom: 'カスタム背景' },
  virtualRoomsTitle: '3D バーチャル配信部屋',
  foregroundDeskToggle: '手前配信デスクを表示',
  roomLightBlendLabel: '2D × 3D 環境リムライト融合',
  bgBlurLabel: '背景ボケ量 (Bokeh)',
  customBgUploadBtn: '+ 画像 / MP4 背景',
  bgmQuickTooltip: 'BGM 再生／ミュート（発話時は自動ダッキング）',
  audioStudioTitle: 'スタジオ BGM ＆ 環境音ミキサー',
  bgmPlayBtn: 'BGM 再生',
  bgmPauseBtn: 'BGM 停止',
  bgmAutoMatchRoom: '部屋に合わせて BGM・環境音を自動切替',
  bgmUploadBtn: '+ MP3 追加',
  ambienceTitle: '環境サウンド（リアルタイム合成）',
  ambienceLabels: { none: 'オフ', rain: '雨音', breeze_chime: '風鈴', cafe_vinyl: 'レコード', cosmic: '宇宙' },
  mixerBgmVol: 'BGM 音量（自動ダッキング）',
  mixerAmbVol: '環境音音量',
  mixerVoiceVol: 'ボイス音量',
  mixerSfxVol: 'タッチ効果音',
  voiceStudioTitle: '音声 TTS ＆ 感情台本ディレクター',
  voiceModeBrowser: '無料ボイス',
  voiceModeHosted: 'Mixel AI (2✦)',
  voiceModeNeural: 'BYOK / ローカル',
  voiceUploadClipBtn: '+ 音声で口パク',
  voiceScriptPlaceholder: '[wink] ふふっ、やっと会いに来てくれたね？ [blush]/[pout]/[nod] タグで表情連動...',
  voiceSpeakBtn: 'セリフを話す',
  voiceStopBtn: '発話停止',
  voiceReplayBtn: '再再生',
  voiceDownloadBtn: 'MP3 保存',
  voicePitch: '声の高さ',
  voiceRate: '話す速さ',
  voiceSystemVoice: 'システム音声',
  voiceTagHint: '対応タグ：[happy] [wink] [blush] [pout] [starstruck] [nod] [tilt] [hop]',
  voiceLangLabel: '発話言語',
  voicePersonaLabel: 'キャラクター声質',
  voiceTeaseOnClick: 'キャラをクリックしてランダム挑発ボイス',
  voiceIntroBtn: '自己紹介 (JA)',
  voiceHostedHint: '1セリフ 2 クレジット（失敗時全額返金）。甘え・小悪魔系の日本語アニメ声質。',

  rigDebugTitle: 'リグ調整＆メッシュ表示',
  calibrateAnchors: '8点アンカー編集',
  showMesh: 'メッシュ表示 (M)',
  webcamConsoleTitle: 'オフライン ARKit 52 顔認識',
  webcamSearching: '顔を検出中...',
  privacyMode: 'プライバシー点群モード',
  micLipSync: 'マイクリップシンク',
  oneEuroSmoothing: 'One-Euro スムージング',
  calibrateNeutral: 'ニュートラル補正',
  vtuberStartCam: 'Webカメラ顔認識を開始',
  vtuberStopCam: '顔認識を停止',
  vtuberAfkBadge: '離席スリープ',
  vtuberCameraLabel: 'カメラデバイス',
  vtuberMicLabel: 'マイクデバイス',
  vtuberDefaultDevice: 'システム既定',
  vtuberPresets: { natural: '自然', expressive: '豊か', steady: '安定' },
  vtuberHybridLip: 'カメラ＋5母音マイク融合口パク',
  vtuberPositionParallax: '6DoF 顔近づきズーム＆移動視差',
  vtuberAfkSleep: '離席自動スリープ（3秒不在）',
  vtuberAutoEmotion: '笑顔キラキラ＆頬ふくらみ連動',
  vtuberMirrorCam: '左右ミラー',
  vtuberInvertYaw: '左右向きを反転',
  vtuberHeadSens: '頭の感度',
  vtuberEyeSens: '目の感度',
  vtuberMouthSens: '口の感度',
  vtuberDeadzone: 'ニュートラルデッドゾーン',
  obsPopoutTitle: 'OBS 独立クリーン出力ウィンドウ',
  obsAspectGuide: '配信画角ガイド',
  obsPopout16x9: '16:9 出力 (OBS)',
  obsPopout9x16: '9:16 縦型出力 (Shorts)',
  obsPopoutHint: '現在の顔認識・表情・アクセを 60 FPS で枠なしウィンドウへ同期出力。OBS ウィンドウキャプチャですぐ配信可能。',
  anchorBanner: 'アンカー編集モード：色付きピンをドラッグして目・口・首支点・髪根元を合わせます',
  webglInitFailed: 'WebGL2 レンダラーの初期化に失敗しました',
  webcamStartFailed: 'カメラを起動できませんでした。権限または HTTPS を確認してください。',
  landmarkPins: {
    headPivot: '首の支点',
    headCenter: '顔の中心',
    leftEye: '左目',
    rightEye: '右目',
    mouth: '口',
    hairRootL: '左髪根元',
    hairRootR: '右髪根元',
    bustCenter: '物理支点',
  },

  layersTitle: 'パーツレイヤー',
  layersHoverHint: 'ホバーでメッシュ強調',
  layersSearchPlaceholder: 'レイヤー検索...',
  newSplitBtn: '新規 / AI分割',
  switchModelBtn: '切替',
  officialDemoBadge: 'MIT 公式',
  activeBadge: '使用中',
  partsUnit: 'パーツ',
  importArchiveBtn: '読込',
  assetVaultBtn: '保管庫',
  zoomInspectTitle: '単体透過アセット拡大表示 (50%-500%)',
  moveLayerUp: '上へ移動',
  moveLayerDown: '下へ移動',
  aiRegeneratePart: 'AI でこのパーツを再描画',
  downloadLayerPng: '単体 PNG を保存',
  hideLayer: '非表示',
  showLayer: '表示',
  soloLayer: '単独表示 (Solo)',
  exitSolo: '単独解除',
  layerOpacity: '不透明度',
  doubleClickResetHint: 'スライダーをダブルクリックで初期化',
  alignmentWarningPrefix: '位置ずれ警告',

  builtinModels: {
    'preset-hizuki-saya': {
      name: '緋月 紗夜 · 48層全身',
      subtitle: '48層2K全身フラッグシップ · ふわり揺れるチェック柄スカート / 眼鏡ON・OFF / S字腰ウェーブ',
    },
    'preset-kuroha-rin': {
      name: '黒羽 凛音 · 47層',
      subtitle: '47層 2K フラッグシップ · 片目9層 / バスト揺れ物理 / 5種クイック着せ替え',
    },
    'preset-mixel-chan': {
      name: 'Mixel-Chan 2.0 · ミクセルちゃん',
      subtitle: '34層 2K ロスレス · 4K瞳 / 5母音口型 / 2段ツインテ物理 / 星芒アイ',
    },
    'preset-serena-lite': {
      name: 'Serena Lite · セレーナ',
      subtitle: '9スロット着せ替え · オッドアイ HSL / 4腕ポーズ / 2.5D 聖堂',
    },
  },

  vaultTitle: 'Mixel アセット保管庫',
  vaultSubtitle: '公式デモモデル · ローカル IndexedDB 保存 · アーカイブ読込',
  vaultOfficialSection: '公式オリジナルモデル（MIT）',
  vaultLocalSection: 'ローカル保存済み',
  vaultExportBackup: '一括バックアップ',
  vaultClearAll: 'すべて削除',
  vaultEmptyHint: 'ローカル作品はまだありません。「AI 分割 / 読込」で作成するか下からモデルをインポートしてください。',
  vaultRenameTitle: '名前を変更',
  vaultDeleteTitle: '削除',
  vaultImportSection: 'モデルパック読込（マルチ形式対応）',
  vaultImportBtn: '.mixel2d.zip / rig.json / コミュニティ形式を選択',
  vaultImportNote: 'Mixel .mixel2d.zip、LangCore rig.json、互換アーカイブを自動判別しローカル解析します。',

  creatorTitle: 'Mixel Live2D キャラクター工房',
  creatorSubtitle: '1枚のイラストやプロンプトから、まばたき・物理演算対応の Live2D モデルを生成',
  creatorUploadTab: '画像をアップロード',
  creatorGenerateTab: 'AI イラスト生成',
  creatorCharNameLabel: 'キャラクター名',
  creatorCharNamePlaceholder: 'キャラクター名を入力...',
  creatorDefaultCharName: 'オリジナル Live2D キャラ',
  creatorDropTitle: 'PNG / WebP / JPG 立ち絵をクリックまたはドロップ',
  creatorDropHint: '正面向き・対称構図・単色または透過背景のイラストが最も高精度に分割できます。',
  creatorPromptPlaceholder: '髪型・瞳色・衣装スタイル・小物を入力...',
  creatorAspectRatio: 'アスペクト比',
  creatorResolution: '解像度',
  creatorGeneratingArt: '正面立ち絵を生成中...',
  creatorGenerateCredits: 'AI で立ち絵を生成（約 {cost} Cr）',
  creatorGenerateByok: '{provider} で生成',
  creatorNeedChannelHint: '右上の「AI 接続」で OpenRouter / Google キーを設定するか、Mixel にログインしてください。',
  creatorPreviewEmpty: '画像をアップロードまたは生成すると、ここにリアルタイムプレビューが表示されます',
  creatorChooseTier: '分割グレードを選択',
  creatorTierLocalTitle: 'ゼロコスト即時分割',
  creatorTierLocalBadge: 'キー不要 · 0 Cr',
  creatorTierLocalDesc: 'ブラウザ内で即座に顔と体を分離し、すぐ物理・首振りを体験',
  creatorTierFastTitle: 'AI 高速 6 層',
  creatorTierFastDesc: '前髪・後髪・顔・閉目・開口・体の 6 層を高速生成',
  creatorTierProTitle: 'AI 精細 12 層',
  creatorTierProDesc: '左右白目ステンシル＋ぷるん虹彩＋透け眉の高精度リグ',
  creatorRemoveBgLabel: '背景が複雑な場合、先に AI 背景透過を実行（+{cost} Cr）',
  creatorEstimatedChannel: '使用チャネル',
  creatorFreeZeroCredits: '無料 · 0 Cr',
  creatorCreditsApprox: '約 {cost} Cr',
  creatorStartSplit: '分割してステージへ読込',
  creatorSplitting: '分割・リギング中...',
  creatorLocalStep1: 'ローカルエンジンで顔・パーツ輪郭を解析中...',
  creatorLocalStep2: '{count} 層ローカル分割が完了しました！',
  creatorConnectingPipeline: 'AI 分割パイプラインに接続中...',
  creatorNeedImageError: '先に立ち絵をアップロードするか AI 生成してください。',

  exportTitle: '書き出し＆配信埋め込み',
  exportSubtitle: '{name}（{count} 層 · キー非含有クリーン出力）',
  exportMixelTitle: 'Mixel 公式パックを書き出し（.mixel2d.zip）',
  exportMixelDesc: 'rig.model.json (v1)、全レイヤー画像、物理・まばたき設定を同梱。ゲームや再編集に即利用可能。',
  exportAction: '書き出し',
  exportPsdTitle: 'Live2D / Photoshop 用レイヤー PSD（.psd）',
  exportPsdDesc: 'Cubism 対応フォルダ構成（後ろ髪・体・素体・口・目・眉・前髪）と 1:1 座標を保持した PackBits 圧縮 PSD を即座に書き出し。',
  exportPsdBadge: 'PSD · Cubism対応',
  exportShareTitle: 'ログイン不要の共有インタラクティブページ',
  exportShareDesc: 'URL を共有するだけで、ブラウザ上から誰でも頬つまみ・ネコミミ・表情遊びが体験できます。',
  exportNotice: '独自 MIT WebGL2 エンジン · Live2D Inc. とは提携していません',
  shareCardBtn: 'キャラ共有',
  toastShareCopied: 'インタラクティブ共有リンクをコピーしました',
  exportH5Title: 'Mixel H5 スターター',
  exportH5Desc: '外部 CDN なしの独立 HTML5 パッケージ。そのまま Mixel に公開できます。',
  exportH5Badge: 'ZIP · ゼロCDN',
  exportPacking: '作成中...',
  exportPngTitle: '2K 透過スナップショット',
  exportPngDesc: '現在の表情・衣装・ポーズを高解像度透過 PNG で保存。',
  exportObsTitle: 'OBS ブラウザソース（グリーンバック）',
  exportCopy: 'コピー',
  exportCopied: 'コピー済',
  exportCompatPrompt: '旧サードパーティ製プレイヤー向け形式が必要ですか？',
  exportCompatBtn: '互換アーカイブ (.zip) を書き出し',

  providerTitle: 'AI チャネル＆クレジット設定',
  providerSubtitle: 'Mixel AI クレジット直結（キー不要）または OpenRouter / Google BYOK に対応',
  providerTabCredits: 'Mixel AI クレジット',
  providerNoKeyBadge: 'キー不要',
  providerTabByok: '自前 API キー (BYOK)',
  providerGatewayTitle: 'Mixel OpenRouter クレジットゲートウェイ',
  providerStatusConnected: 'Mixel アカウント接続済',
  providerStatusSignIn: '準備完了 · ログインで有効化',
  providerStatusStandalone: 'スタンドアロンモード',
  providerBalanceLabel: 'AI クレジット残高',
  providerTopUpBtn: 'チャージ →',
  providerSignInBtn: 'Mixel にログイン',
  providerVisitMixel: 'mixel.games を開く',
  providerStandaloneNotice: '現在はスタンドアロン動作中です。右の BYOK タブでキーを設定するか、無料の即時ローカル分割をご利用ください。',
  providerCostHeader: 'AI クレジット消費目安（サーバー実計算 · 失敗時は自動返金）',
  providerCostItems: {
    generate: 'AI 立ち絵生成',
    fast: 'AI 高速分割（6層）',
    pro: 'AI 精細分割（12層）',
    removeBg: 'AI 背景透過',
    landmarks: '顔アンカー認識',
    regen: '単パーツ再描画',
  },
  providerCreditsUnit: 'Cr',
  providerSecurityNote: 'Mixel Open Core 隔離基準に準拠：クレジットは独立管理され、サーバー側キーはブラウザや書き出しファイルに出ません。',
  providerCustomBaseUrl: 'HTTPS Base URL（OpenAI 互換 /v1）',
  providerImageModelLabel: '画像生成・分割モデル',
  providerVisionModelLabel: '視覚アンカー認識モデル',
  providerKeyScopeNote: 'C-08 隔離：キーは書き出し ZIP やログへ一切保存されません。',
  providerScopeSession: 'このタブのみ（推奨）',
  providerScopeLocal: 'この端末に保存',
  providerTestBtn: '接続テスト',
  providerTestingBtn: 'テスト中...',
  providerCancelBtn: 'キャンセル',
  providerSaveBtn: '保存して適用',
  providerPillCredits: 'Mixel Cr',
  providerPillReady: '準備完了',
  providerPillSetup: 'AI 接続',
  providerLatencySuffix: 'ms 応答',
  providers: {
    'mixel-credits': {
      label: 'Mixel AI クレジット',
      shortLabel: 'Mixel Cr',
      badge: 'キー不要',
      keyUrlLabel: 'mixel.games/tools を開く',
      desc: 'Mixel アカウントの AI クレジットでサーバー側 OpenRouter ゲートウェイを安全に利用。失敗時は自動返金されます。',
    },
    openrouter: {
      label: 'OpenRouter（自前キー）',
      shortLabel: 'OpenRouter',
      badge: 'おすすめ',
      keyUrlLabel: 'OpenRouter キーを取得',
      desc: '1 つの OpenRouter API キーで Gemini 画像分割と顔アンカー認識を直接実行できます。',
    },
    google: {
      label: 'Google AI Studio（直接接続）',
      shortLabel: 'Google AI',
      badge: '公式直結',
      keyUrlLabel: 'Google AI キーを取得',
      desc: 'Google Gemini 公式 API に直接接続します。ご自身の AI Studio 枠を活用できます。',
    },
    custom: {
      label: 'カスタム HTTPS エンドポイント',
      shortLabel: 'カスタム API',
      badge: 'OpenAI 互換',
      keyUrlLabel: '',
      desc: 'OpenAI 互換マルチモーダル HTTPS リレーに接続します（C-08 SSRF 保護内蔵）。',
    },
  },
  closeLabel: '閉じる',
  toastSwitchedModel: 'モデルを切替ました：{name}',
  toastLoadedLocal: 'ローカル作品を読込みました：{name}',
  toastNewModelLoaded: '新モデルをステージに配置：{name}',
  toastImportedSingle: 'インポート完了：{name}（{count} 層）',
  toastImportedBatch: '{count} 件のモデルを保管庫へ追加しました',
  toastImportFailed: 'インポート失敗',
  toastRecStarted: '1080p 録画開始（{w}×{h} {ext}）',
  toastRecFailed: '録画を開始できませんでした',
  toastRecSaved: '録画を保存しました：{file}',
  toastRegenDone: 'パーツを再描画しました：{name}',
  toastRegenFailed: 'パーツ再描画に失敗しました',
  toastCalibratedNeutral: '現在の姿勢をニュートラル基準に設定しました',
  toastProviderUpdated: 'AI 接続設定を保存しました',
  toastBackupExported: '保管庫バックアップを書き出しました',
  toastBackupFailed: 'バックアップに失敗しました',
  toastMicEnabled: 'マイクリップシンクを有効にしました',
  toastMicFailed: 'マイク権限が拒否されたか利用できません',
  toastShowreelStarted: '演出セット再生中：{name}',
};

const KO: StudioStrings = {
  ...EN,
  appName: 'Mixel Live2D Studio',
  appTagline: 'WebGL2 제로-SDK 디렉터 스테이지',
  createBtn: 'AI 분리 / 업로드',
  exportBtn: '내보내기',
  vaultBtn: '보관함',
  apiBtn: 'AI 채널',
  recordStart: '1080p 녹화',
  recordStop: '녹화 중지',
  modeAuto: 'AUTO 연출',
  modeCursor: '마우스 추적',
  modeWebcam: '오프라인 페이스트랙',
  modeManual: '수동 조정',

  railActor: '모델',
  railLayers: '레이어',
  railPerform: '연출',
  railWardrobe: '코디',
  railSculpt: '미세조정',
  railStage: '스테이지',
  railRig: '리깅',
  tabExpr: '연출',
  tabParams: '파라미터',
  tabWardrobe: '코디',
  tabPhysics: '스테이지',
  tabRig: '리깅/추적',

  layersUnit: '레이어',
  blinkBtn: '깜빡임',
  blinkTooltip: '자연스러운 눈꺼풀 커튼 깜빡임 (Space)',
  slowMoBtn: '0.25×',
  slowMoActive: '0.25× 슬로우',
  slowMoTooltip: '0.25배속 슬로우 모션으로 깜빡임 확인',
  resetCameraTooltip: '카메라 초기화 (R)',
  directorFrameTooltip: '시네마 프레이밍 가이드 (F)',
  micQuickTooltip: '실시간 마이크 립싱크 켜기/끄기',
  toggleInspectorTooltip: '오른쪽 패널 접기/펼치기',
  stageHint: '볼 꼬집기: 쫀득 신축 · 머리 클릭: 쓰다듬기 · 드래그: 시선 추적 · 휠: 확대/축소',
  directorShowreels: '쇼릴 시퀀스',
  directorStopReel: '정지',
  directorLiveCue: '연출 중',
  directorExpressions: '표정',
  directorMotions: '동작',
  directorProps: '스티커·소품',
  stickers: {
    sweat: '땀방울',
    anger: '화남 마크',
    sparkle: '반짝임',
    hearts: '하트',
    question: '물음표',
    blush_lines: '홍조 ///',
    cat_ears: '움직이는 고양이 귀',
    shades: '사이버 선글라스',
  },
  clearStickers: '초기화',
  cheekReactionLabels: {
    shy: '볼 꼬집기 · 부끄럼',
    jito: '볼 꼬집기 · 지토메',
    puffed: '너무 많이 찔렀어요 · 삐짐!',
  },
  cameraPresets: { full: '전신', bust: '상반신', closeup: '클로즈업' },
  lightingLabel: '스튜디오 조명',
  lightingPresets: {
    atelier: '아틀리에 골드',
    prism: '프리즘 림',
    sunset: '선셋 글로우',
    moonlight: '문라이트',
    flat: '플랫',
  },
  patReactionToast: '쓰다듬기 반응 실행',

  expressionsTitle: '표정 프리셋 (16)',
  expressionIntensity: '표정 강도',
  expressionGroups: { all: '전체', warm: '따뜻함', playful: '발랄함', dramatic: '극적', calm: '차분함' },
  expressions: {
    normal: { label: '기본', sub: 'Neutral' },
    happy: { label: '환한 미소', sub: 'Radiant' },
    wink: { label: '윙크', sub: 'Wink' },
    blush: { label: '수줍은 홍조', sub: 'Flustered' },
    giggle: { label: '눈웃음', sub: 'Giggle' },
    starstruck: { label: '반짝 동경', sub: 'Starstruck' },
    pout: { label: '볼빵빵 삐짐', sub: 'Pouty' },
    tsun: { label: '츤데레', sub: 'Tsundere' },
    smug: { label: '으쓱 미소', sub: 'Smug' },
    curious: { label: '갸우뚱 호기심', sub: 'Curious' },
    surprised: { label: '별빛 놀람', sub: 'Starry Awe' },
    shock: { label: '깜짝 경악', sub: 'Startled' },
    fierce: { label: '단호한 집중', sub: 'Fierce' },
    melancholy: { label: '글썽 아련', sub: 'Wistful' },
    daydream: { label: '몽환 공상', sub: 'Daydream' },
    sleepy: { label: '나른 졸림', sub: 'Drowsy' },
  },
  vowelsTitle: 'AIUEO 모음 립싱크',
  vowels: { REST: '닫힘', A: '아', I: '이', U: '우', E: '에', O: '오' },
  motionsTitle: '프로시저럴 동작 (16)',
  motions: {
    nod: { label: '끄덕임', sub: 'Agree' },
    shake_no: { label: '도리도리', sub: 'Shake' },
    greet_bow: { label: '우아한 인사', sub: 'Bow' },
    talk: { label: '대화하기', sub: 'AIUEO' },
    tilt: { label: '고개 갸웃', sub: 'Tilt' },
    gasp: { label: '화들짝', sub: 'Gasp' },
    laugh: { label: '활짝 웃기', sub: 'Laugh' },
    shy_fidget: { label: '수줍게 꼼지락', sub: 'Fidget' },
    bounce: { label: '통통 점프', sub: 'Hop' },
    breeze: { label: '산들바람', sub: 'Breeze' },
    sigh: { label: '깊은 한숨', sub: 'Sigh' },
    look_around: { label: '주위 살피기', sub: 'Scan' },
    hip_sway_groove: { label: '골반 웨이브 댄스', sub: 'S커브' },
    shy_peek: { label: '수줍은 인사', sub: '다가가기' },
    runway_turn: { label: '런웨이 뒤돌기', sub: '3/4 턴' },
    wind_bloom: { label: '산들바람 플레어', sub: '헤어·치마' },
  },
  idleActs: {
    greet_talk: '반갑게 인사',
    curious_wink: '갸웃 윙크',
    shy_glance: '수줍게 힐끔',
    happy_bounce: '통통 점프',
    breeze_enjoy: '산들바람',
    tsun_hmph: '츤데레 휙',
    curious_look: '두리번 살피기',
    sweet_nod: '미소 끄덕임',
    starry_wonder: '별빛 감탄',
    soft_giggle: '잔잔한 웃음',
  },
  showreels: {
    stream_intro: '방송 오프닝',
    tsundere_skit: '츤데레 스킷',
    starry_moment: '별빛 발견',
    calm_interlude: '휴식 인터루드',
  },

  resetAll: '초기화',
  paramGroupHead: '머리 각도 (Angle X/Y/Z)',
  paramGroupEyes: '눈 · 시선 · 눈썹',
  paramGroupMouth: 'VBridger 입모양 · 홍조',
  paramGroupBody: '상체 · 팔',
  paramAngleX: '좌우 회전 X',
  paramAngleY: '상하 끄덕임 Y',
  paramAngleZ: '기울기 Z',
  paramEyeLOpen: '왼쪽 눈 열림',
  paramEyeROpen: '오른쪽 눈 열림',
  paramEyeLSmile: '왼쪽 눈웃음',
  paramEyeRSmile: '오른쪽 눈웃음',
  paramEyeBallX: '시선 수평 X',
  paramEyeBallY: '시선 수직 Y',
  paramEyeStarry: '별빛 하이라이트',
  paramBrowY: '눈썹 높이',
  paramMouthOpenY: '입 벌림 OpenY',
  paramMouthForm: '입꼬리 Form',
  paramMouthFunnel: '동그란 입 (O)',
  paramMouthPucker: '내밀기 (U)',
  paramCheekPuff: '볼 부풀리기',
  paramCheekBlush: '볼 홍조',
  paramBodyAngleX: '상체 좌우 X',
  paramBodyAngleY: '상체 숙임 Y',
  paramBodyAngleZ: '상체 기울기 Z',
  paramArmL: '왼팔 스윙',
  paramArmR: '오른팔 스윙',

  armPose: '팔 포즈 전환',
  armPoseLockedByCoat: '코트 겹침 방지로 팔 고정됨',
  wardrobeEmptyTitle: '멀티 슬롯 코디 미지원 모델',
  wardrobeEmptyDesc: 'Serena Lite 모델로 전환하면 9슬롯 의상 교체, 오드아이 HSL 염색, 4가지 팔 포즈를 체험할 수 있습니다.',
  wardrobeSwitchSerenaBtn: 'Serena Lite 열기',
  recolorStudioTitle: '범용 실시간 염색 & 오드아이 팔레트',
  recolorChannels: { hair: '머리색', eyeL: '왼쪽 눈', eyeR: '오른쪽 눈', outfit: '의상', accent: '소품' },
  recolorHue: '색조 이동',
  recolorSat: '채도',
  recolorLum: '밝기',
  recolorReset: '색상 초기화',
  savedLooksTitle: '저장된 코디',
  saveLookBtn: '+ 코디 저장',
  aiWardrobeTitle: 'AI 원클릭 새 의상 / 머리장식',
  aiWardrobeDesc: '얼굴과 물리는 그대로 두고 Nano Banana 3로 의상·머리장식만 생성해 즉시 갈아입힙니다.',
  aiWardrobePromptPlaceholder: '예: 사이버 네온 테크 후디, 발광 시안 지퍼...',
  aiWardrobeGenerateBtn: '생성 후 착용',
  aiWardrobeBusy: '의상 생성 중...',
  customPropsTitle: '방송 소품 & 커스텀 PNG 핀 고정',
  customPropsUploadBtn: '+ PNG / GIF 업로드',
  customPropsDragHint: '무대 위에서 소품을 직접 드래그해 위치를 조절하세요.',
  customPropsPinLabel: '고정 앵커',
  customPropsPinTargets: {
    head_top: '머리 위',
    temple_l: '왼쪽 관자놀이',
    temple_r: '오른쪽 관자놀이',
    eyes: '눈 위치',
    body: '몸통 추종',
    stage: '전경 고정(데스크)',
  },
  customPropsScale: '크기',
  customPropsRotate: '회전',
  customPropsFlip: '좌우 반전',
  wardrobeSlots: {
    eyes: '보석 렌즈 / 오드아이',
    hair: '헤어스타일 & 컬러',
    dress: '드레스 / 메인 의상',
    coat: '망토 / 아우터',
    socks: '스타킹 / 레그웨어',
    shoes: '슈즈',
    necklace: '네크리스',
    headwear: '헤드웨어 / 뿔',
    wings: '날개 / 등 장식',
  },
  armPoses: { default: '자연 스웨이', behind_back: '뒷짐 포즈', hip: '허리 손', collarbone: '쇄골 포즈', queen: '퀸 듀얼' },
  hipWaveToggle: 'S커브 골반 웨이브 (연속 흔들기)',
  hipWaveAmp: '골반 웨이브 폭',
  hipWaveSpeed: '골반 웨이브 속도',

  physicsEnable: 'Physics3 다단 물리 시뮬레이션',
  autoBlink: '자연 자동 깜빡임',
  autoBreath: '흉곽 호흡 리듬',
  animePasses: '앞머리 그림자 & 투과 눈썹',
  directorFrameToggle: '시네마 프레이밍 가이드',
  physicsStrength: '전체 물리 강도',
  hairPhysics: '헤어 / 트윈테일 관성',
  eyeJellyIntensity: '눈동자 젤리 흔들림',
  bustPhysics: '상체 / 의상 탄성',
  ambientWind: '스테이지 바람',
  stageBackdropTitle: '스테이지 배경 & OBS 크로마키',
  stageBackdrops: { ink: '옵시디언 다크', paper: '갤러리 페이퍼', grid: '투명 그리드', chroma: 'OBS 크로마키', scene: '2.5D 성전', room3d: '3D 가상 스튜디오', custom: '커스텀 배경' },
  virtualRoomsTitle: '3D 가상 방송 스튜디오',
  foregroundDeskToggle: '전경 방송 데스크 표시',
  roomLightBlendLabel: '2D × 3D 림라이트 환경 융합',
  bgBlurLabel: '배경 보케 블러',
  customBgUploadBtn: '+ 이미지 / MP4 배경',
  bgmQuickTooltip: '장면 BGM 재생/음소거 (말할 때 자동 볼륨 낮춤)',
  audioStudioTitle: '스튜디오 BGM & 앰비언스 믹서',
  bgmPlayBtn: 'BGM 재생',
  bgmPauseBtn: 'BGM 정지',
  bgmAutoMatchRoom: '스튜디오 방에 맞춰 BGM·환경음 자동 전환',
  bgmUploadBtn: '+ MP3 업로드',
  ambienceTitle: '환경 사운드 (실시간 합성)',
  ambienceLabels: { none: '끄기', rain: '빗소리', breeze_chime: '풍경소리', cafe_vinyl: '바이닐', cosmic: '우주' },
  mixerBgmVol: 'BGM 볼륨 (자동 더킹)',
  mixerAmbVol: '환경음 볼륨',
  mixerVoiceVol: '음성 볼륨',
  mixerSfxVol: '터치 효과음',
  voiceStudioTitle: '음성 TTS & 감정 대본 디렉터',
  voiceModeBrowser: '무료 음성',
  voiceModeHosted: 'Mixel AI (2✦)',
  voiceModeNeural: 'BYOK / 로컬',
  voiceUploadClipBtn: '+ 음성 립싱크',
  voiceScriptPlaceholder: '[wink] ふふっ、やっと会いに来てくれたね？ [blush]/[pout]/[nod] 태그 지원...',
  voiceSpeakBtn: '대사 말하기',
  voiceStopBtn: '음성 중지',
  voiceReplayBtn: '다시 듣기',
  voiceDownloadBtn: 'MP3 저장',
  voicePitch: '음높이',
  voiceRate: '속도',
  voiceSystemVoice: '시스템 음성',
  voiceTagHint: '인라인 태그: [happy] [wink] [blush] [pout] [starstruck] [nod] [tilt] [hop]',
  voiceLangLabel: '음성 언어',
  voicePersonaLabel: '애니 캐릭터 보이스',
  voiceTeaseOnClick: '캐릭터 클릭 시 랜덤 일본어 장난 보이스',
  voiceIntroBtn: '일본어 인사',
  voiceHostedHint: '대사당 2 크레딧(오류 시 전액 환불). 귀엽고 장난스러운 일본어 애니 보이스.',

  rigDebugTitle: '리깅 보정 & 메시 디버그',
  calibrateAnchors: '8점 앵커 보정',
  showMesh: '메시 와이어프레임 (M)',
  webcamConsoleTitle: '오프라인 ARKit 52 페이스트랙',
  webcamSearching: '얼굴 인식 중...',
  privacyMode: '프라이버시 포인트클라우드',
  micLipSync: '마이크 실시간 립싱크',
  oneEuroSmoothing: 'One-Euro 스무딩',
  calibrateNeutral: '중립 자세 보정',
  vtuberStartCam: '웹캠 실시간 트래킹 시작',
  vtuberStopCam: '웹캠 트래킹 중지',
  vtuberAfkBadge: '자리비움 수면',
  vtuberCameraLabel: '카메라 장치',
  vtuberMicLabel: '마이크 장치',
  vtuberDefaultDevice: '시스템 기본값',
  vtuberPresets: { natural: '자연스러움', expressive: '풍부함', steady: '안정적' },
  vtuberHybridLip: '웹캠 + 5모음 마이크 하이브리드 립싱크',
  vtuberPositionParallax: '6DoF 근접 줌 & 이동 시차',
  vtuberAfkSleep: '자리비움 자동 수면 (3초 부재)',
  vtuberAutoEmotion: '미소 별빛 & 볼빵빵 자동 연동',
  vtuberMirrorCam: '카메라 좌우 반전',
  vtuberInvertYaw: '좌우 회전 반전',
  vtuberHeadSens: '머리 감도',
  vtuberEyeSens: '눈 감도',
  vtuberMouthSens: '입 감도',
  vtuberDeadzone: '중립 데드존',
  obsPopoutTitle: 'OBS 독립 클린 출력 창',
  obsAspectGuide: '방송 프레임 가이드',
  obsPopout16x9: '16:9 팝아웃 (OBS)',
  obsPopout9x16: '9:16 세로 팝아웃 (쇼츠)',
  obsPopoutHint: '실시간 60 FPS 페이스트랙·표정·소품을 UI 없는 창으로 미러링합니다. OBS 윈도우 캡처로 바로 방송하세요.',
  anchorBanner: '앵커 보정 모드: 컬러 핀을 드래그해 눈·입·목 축·머리 뿌리를 맞추세요',
  webglInitFailed: 'WebGL2 렌더러 초기화 실패',
  webcamStartFailed: '카메라를 시작할 수 없습니다. 권한 또는 HTTPS 환경을 확인하세요.',
  landmarkPins: {
    headPivot: '목 축',
    headCenter: '머리 중심',
    leftEye: '왼쪽 눈',
    rightEye: '오른쪽 눈',
    mouth: '입',
    hairRootL: '왼쪽 머리뿌리',
    hairRootR: '오른쪽 머리뿌리',
    bustCenter: '물리 기준점',
  },

  layersTitle: '파츠 레이어',
  layersHoverHint: '호버 시 메시 강조',
  layersSearchPlaceholder: '레이어 검색...',
  newSplitBtn: '새로 분리',
  switchModelBtn: '전환',
  officialDemoBadge: 'MIT 공식',
  activeBadge: '현재',
  partsUnit: '파츠',
  importArchiveBtn: '가져오기',
  assetVaultBtn: '보관함',
  zoomInspectTitle: '단일 투명 레이어 확대 보기 (50%-500%)',
  moveLayerUp: '위로 이동',
  moveLayerDown: '아래로 이동',
  aiRegeneratePart: 'AI로 이 파츠 다시 그리기',
  downloadLayerPng: 'PNG 다운로드',
  hideLayer: '숨기기',
  showLayer: '표시',
  soloLayer: '단독 표시 (Solo)',
  exitSolo: '단독 해제',
  layerOpacity: '불투명도',
  doubleClickResetHint: '슬라이더를 더블클릭하면 초기화됩니다',
  alignmentWarningPrefix: '정렬 편차',

  builtinModels: {
    'preset-hizuki-saya': {
      name: '히즈키 사야 · 48레이어',
      subtitle: '48레이어 2K 전신 플래그십 · 바람에 흩날리는 체크 스커트 / 안경 탈착 / S커브 골반 웨이브',
    },
    'preset-kuroha-rin': {
      name: '쿠로하 린 · 47레이어',
      subtitle: '47레이어 2K 플래그십 · 한쪽 눈 9레이어 / 바스트 소프트 물리 / 5종 코디',
    },
    'preset-mixel-chan': {
      name: 'Mixel-Chan 2.0 · 믹셀쨩',
      subtitle: '34레이어 2K 무손실 · 4K 눈 / 5모음 입모양 / 2단 트윈테일 / 별빛 눈',
    },
    'preset-serena-lite': {
      name: 'Serena Lite · 세레나',
      subtitle: '9슬롯 모듈러 코디 · 오드아이 HSL / 4 팔 포즈 / 2.5D 배경',
    },
  },

  vaultTitle: 'Mixel 에셋 보관함',
  vaultSubtitle: '공식 MIT 모델 · 로컬 IndexedDB 저장 · 외부 아카이브 가져오기',
  vaultOfficialSection: '공식 오리지널 모델 (MIT)',
  vaultLocalSection: '로컬 저장 모델',
  vaultExportBackup: '전체 백업',
  vaultClearAll: '모두 비우기',
  vaultEmptyHint: '로컬 모델이 없습니다. "AI 분리 / 업로드"로 생성하거나 아래에서 아카이브를 불러오세요.',
  vaultRenameTitle: '이름 변경',
  vaultDeleteTitle: '삭제',
  vaultImportSection: '모델 패키지 가져오기 (멀티 포맷)',
  vaultImportBtn: '.mixel2d.zip / rig.json / 커뮤니티 아카이브 선택',
  vaultImportNote: 'Mixel .mixel2d.zip, LangCore rig.json 및 호환 번들을 자동 감지하여 100% 로컬 처리합니다.',

  creatorTitle: 'Mixel Live2D 캐릭터 포지',
  creatorSubtitle: '단일 일러스트나 프롬프트로 깜빡임·물리 연산이 적용된 WebGL2 Live2D 모델을 생성',
  creatorUploadTab: '이미지 업로드',
  creatorGenerateTab: 'AI 일러스트 생성',
  creatorCharNameLabel: '캐릭터 이름',
  creatorCharNamePlaceholder: '캐릭터 이름을 입력하세요...',
  creatorDefaultCharName: '오리지널 Live2D 아바타',
  creatorDropTitle: 'PNG / WebP / JPG 일러스트를 클릭하거나 드롭',
  creatorDropHint: '정면 대칭 구도와 깔끔하거나 투명한 배경의 캐릭터 일러스트에서 가장 높은 정확도를 얻습니다.',
  creatorPromptPlaceholder: '헤어스타일, 눈동자 색, 의상 스타일, 소품을 설명하세요...',
  creatorAspectRatio: '화면 비율',
  creatorResolution: '해상도',
  creatorGeneratingArt: '정면 일러스트 생성 중...',
  creatorGenerateCredits: 'AI 일러스트 생성 (약 {cost} Cr)',
  creatorGenerateByok: '{provider}로 생성',
  creatorNeedChannelHint: '오른쪽 상단 "AI 채널"에서 키를 설정하거나 Mixel에 로그인해 크레딧을 사용하세요.',
  creatorPreviewEmpty: '이미지를 업로드하거나 생성하면 여기에 실시간 미리보기가 표시됩니다',
  creatorChooseTier: '분리 등급 선택',
  creatorTierLocalTitle: '무료 즉시 로컬 분리',
  creatorTierLocalBadge: '키 불필요 · 0 Cr',
  creatorTierLocalDesc: '브라우저에서 즉시 분할하여 바로 물리 및 머리 회전 체험',
  creatorTierFastTitle: 'AI 고속 6레이어',
  creatorTierFastDesc: '앞머리·뒷머리·얼굴·감은눈·열린입·상체 6레이어 자동 연동',
  creatorTierProTitle: 'AI 정밀 12레이어',
  creatorTierProDesc: '독립 흰자 스텐실 + 젤리 홍채 + 투과 눈썹 정밀 리깅',
  creatorRemoveBgLabel: '복잡한 배경이 있다면 먼저 AI 배경 제거 (+{cost} Cr)',
  creatorEstimatedChannel: '예상 채널',
  creatorFreeZeroCredits: '무료 · 0 Cr',
  creatorCreditsApprox: '약 {cost} Cr',
  creatorStartSplit: '분리 후 스테이지에 불러오기',
  creatorSplitting: '분리 및 리깅 중...',
  creatorLocalStep1: '로컬 엔진으로 머리·이목구비·윤곽을 분할 중...',
  creatorLocalStep2: '{count}레이어 로컬 분리가 완료되었습니다!',
  creatorConnectingPipeline: 'AI 분리 파이프라인에 연결 중...',
  creatorNeedImageError: '먼저 일러스트를 업로드하거나 AI로 생성하세요.',

  exportTitle: '내보내기 및 방송 임베드',
  exportSubtitle: '{name} ({count} 레이어 · 키 없는 클린 패키지)',
  exportMixelTitle: 'Mixel 공식 번들 내보내기 (.mixel2d.zip)',
  exportMixelDesc: 'rig.model.json (v1), 모든 분리 레이어 및 물리/깜빡임 메타데이터를 포함합니다.',
  exportAction: '내보내기',
  exportPsdTitle: 'Live2D / Photoshop 레이어 PSD (.psd)',
  exportPsdDesc: 'Cubism 호환 폴더(뒷머리/몸/얼굴/입/눈/눈썹/앞머리)와 1:1 픽셀 좌표가 유지되는 PackBits 압축 PSD를 브라우저에서 즉시 생성합니다.',
  exportPsdBadge: 'PSD · Cubism 호환',
  exportShareTitle: '무로그인 인터랙티브 공유 페이지',
  exportShareDesc: '링크를 공유하면 친구들이 브라우저에서 바로 볼 꼬집기, 고양이 귀, 표정 반응을 체험할 수 있습니다.',
  exportNotice: '독자 MIT WebGL2 엔진 · Live2D Inc.와 무관합니다',
  shareCardBtn: '캐릭터 공유',
  toastShareCopied: '인터랙티브 공유 링크가 복사되었습니다',
  exportH5Title: 'Mixel H5 스타터 팩',
  exportH5Desc: '외부 CDN 없는 독립 실행형 HTML5 패키지. 바로 Mixel에 업로드할 수 있습니다.',
  exportH5Badge: 'ZIP · 제로CDN',
  exportPacking: '패키징 중...',
  exportPngTitle: '2K 투명 스냅샷',
  exportPngDesc: '현재 표정·코디·포즈를 선명한 투명 PNG로 저장합니다.',
  exportObsTitle: 'OBS 브라우저 소스 (그린스크린)',
  exportCopy: '복사',
  exportCopied: '복사됨',
  exportCompatPrompt: '구형 서드파티 오픈소스 플레이어 포맷이 필요하신가요?',
  exportCompatBtn: '호환 아카이브 내보내기 (.zip)',

  providerTitle: 'AI 채널 & 크레딧 설정',
  providerSubtitle: 'Mixel AI 크레딧 직결(키 불필요) 또는 OpenRouter / Google BYOK 지원',
  providerTabCredits: 'Mixel AI 크레딧',
  providerNoKeyBadge: '키 불필요',
  providerTabByok: '직접 API 키 입력 (BYOK)',
  providerGatewayTitle: 'Mixel OpenRouter 크레딧 게이트웨이',
  providerStatusConnected: 'Mixel 계정 연결됨',
  providerStatusSignIn: '게이트웨이 준비 · 로그인 필요',
  providerStatusStandalone: '독립 오픈소스 모드',
  providerBalanceLabel: 'AI 크레딧 잔액',
  providerTopUpBtn: '충전하기 →',
  providerSignInBtn: 'Mixel 로그인',
  providerVisitMixel: 'mixel.games 열기',
  providerStandaloneNotice: '독립 실행 환경입니다. 오른쪽 BYOK 탭에서 키를 설정하거나 무료 즉시 로컬 분리를 사용하세요.',
  providerCostHeader: '예상 AI 크레딧 소모량 (서버 정산 · 실패 시 자동 환불)',
  providerCostItems: {
    generate: 'AI 일러스트 생성',
    fast: 'AI 고속 분리 (6레이어)',
    pro: 'AI 정밀 분리 (12레이어)',
    removeBg: 'AI 배경 제거',
    landmarks: '얼굴 앵커 인식',
    regen: '단일 파츠 다시 그리기',
  },
  providerCreditsUnit: 'Cr',
  providerSecurityNote: 'Mixel Open Core 격리 원칙 준수: 크레딧은 별도 정산되며 서버 키는 브라우저나 내보내기 파일에 절대 노출되지 않습니다.',
  providerCustomBaseUrl: 'HTTPS Base URL (OpenAI 호환 /v1)',
  providerImageModelLabel: '이미지 생성 및 분리 모델',
  providerVisionModelLabel: '비전 앵커 인식 모델',
  providerKeyScopeNote: 'C-08 격리: 키는 ZIP·프로젝트·서버 로그에 절대 저장되지 않습니다.',
  providerScopeSession: '현재 탭에서만 유지 (권장)',
  providerScopeLocal: '기기에 저장',
  providerTestBtn: '연결 테스트',
  providerTestingBtn: '테스트 중...',
  providerCancelBtn: '취소',
  providerSaveBtn: '저장 및 적용',
  providerPillCredits: 'Mixel Cr',
  providerPillReady: '준비됨',
  providerPillSetup: 'AI 채널',
  providerLatencySuffix: 'ms 지연',
  providers: {
    'mixel-credits': {
      label: 'Mixel AI 크레딧 채널',
      shortLabel: 'Mixel Cr',
      badge: '키 불필요',
      keyUrlLabel: 'mixel.games/tools 열기',
      desc: 'Mixel 계정 크레딧으로 서버 측 OpenRouter 게이트웨이를 안전하게 이용하며 실패 시 자동 환불됩니다.',
    },
    openrouter: {
      label: 'OpenRouter (BYOK)',
      shortLabel: 'OpenRouter',
      badge: '추천',
      keyUrlLabel: 'OpenRouter 키 발급',
      desc: '하나의 OpenRouter API 키로 Gemini 이미지 분리와 비전 앵커 인식을 모두 실행합니다.',
    },
    google: {
      label: 'Google AI Studio (직접 연결)',
      shortLabel: 'Google AI',
      badge: '공식 직결',
      keyUrlLabel: 'Google AI 키 발급',
      desc: 'Google Gemini 공식 엔드포인트에 직접 연결하여 보유 할당량을 사용합니다.',
    },
    custom: {
      label: '사용자 지정 HTTPS 엔드포인트',
      shortLabel: '커스텀 API',
      badge: 'OpenAI 호환',
      keyUrlLabel: '',
      desc: 'C-08 SSRF 보호가 내장된 OpenAI 호환 멀티모달 HTTPS 게이트웨이에 연결합니다.',
    },
  },
  closeLabel: '닫기',
  toastSwitchedModel: '모델 전환됨: {name}',
  toastLoadedLocal: '로컬 작품 불러옴: {name}',
  toastNewModelLoaded: '새 캐릭터 스테이지 배치: {name}',
  toastImportedSingle: '모델 가져옴: {name} ({count} 레이어)',
  toastImportedBatch: '{count}개 모델을 보관함에 가져왔습니다',
  toastImportFailed: '가져오기 실패',
  toastRecStarted: '1080p 녹화 시작 ({w}×{h} {ext})',
  toastRecFailed: '녹화를 시작할 수 없습니다',
  toastRecSaved: '녹화 저장 완료: {file}',
  toastRegenDone: '파츠 다시 그리기 완료: {name}',
  toastRegenFailed: '파츠 다시 그리기 실패',
  toastCalibratedNeutral: '현재 자세를 중립 기준으로 보정했습니다',
  toastProviderUpdated: 'AI 채널 설정이 저장되었습니다',
  toastBackupExported: '전체 보관함 백업을 내보냈습니다',
  toastBackupFailed: '백업 실패',
  toastMicEnabled: '마이크 실시간 립싱크 활성화됨',
  toastMicFailed: '마이크 권한이 없거나 사용할 수 없습니다',
  toastShowreelStarted: '쇼릴 재생 중: {name}',
};

export const TRANSLATIONS: Record<LocaleId, StudioStrings> = {
  en: EN,
  ja: JA,
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  ko: KO,
};

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}
