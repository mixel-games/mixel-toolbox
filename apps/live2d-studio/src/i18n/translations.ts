export type LocaleId = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';

export const LOCALE_OPTIONS: Array<{ id: LocaleId; label: string }> = [
  { id: 'zh-CN', label: '简体中文' },
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
  { id: 'ko', label: '한국어' },
];

export interface StudioStrings {
  appName: string;
  createBtn: string;
  exportBtn: string;
  apiBtn: string;
  recordStart: string;
  recordStop: string;
  modeAuto: string;
  modeCursor: string;
  modeWebcam: string;
  modeManual: string;
  layersTitle: string;
  tabExpr: string;
  tabParams: string;
  tabWardrobe: string;
  tabPhysics: string;
  tabRig: string;
  expressions: string;
  vowels: string;
  motions: string;
  armPose: string;
  calibrateAnchors: string;
  showMesh: string;
  animePasses: string;
  privacyMode: string;
  calibrateNeutral: string;
  micLipSync: string;
  resetAll: string;
  stagePaper: string;
  stageGrid: string;
  stageChroma: string;
  stageInk: string;
}

const ZH_CN: StudioStrings = {
  appName: 'Mixel Live2D Studio',
  createBtn: 'AI 拆件 / 上传',
  exportBtn: '导出',
  apiBtn: 'API 设置',
  recordStart: '录制 1080p',
  recordStop: '停止录制',
  modeAuto: 'AUTO 演出',
  modeCursor: '鼠标追视',
  modeWebcam: '离线面捕',
  modeManual: '手动精调',
  layersTitle: '部件图层栈',
  tabExpr: '表情',
  tabParams: '参数',
  tabWardrobe: '换装',
  tabPhysics: '物理',
  tabRig: '绑定',
  expressions: '表情预设',
  vowels: 'AIUEO 元音口型',
  motions: '一键演出动作',
  armPose: '可动手臂姿态',
  calibrateAnchors: '8点画布锚点校准',
  showMesh: '显示变形网格',
  animePasses: '二次元刘海阴影/透眉',
  privacyMode: '隐私点云模式',
  calibrateNeutral: '归零中性基准',
  micLipSync: '麦克风口型',
  resetAll: '重置参数',
  stagePaper: '暖纸',
  stageGrid: '透明格',
  stageChroma: 'OBS 绿幕',
  stageInk: '暗夜舞台',
};

const ZH_TW: StudioStrings = {
  ...ZH_CN,
  createBtn: 'AI 拆件 / 上傳',
  exportBtn: '匯出',
  apiBtn: 'API 設定',
  recordStart: '錄製 1080p',
  recordStop: '停止錄製',
  modeAuto: 'AUTO 演出',
  modeCursor: '游標追視',
  modeWebcam: '離線面捕',
  modeManual: '手動精調',
  layersTitle: '部件圖層棧',
  tabExpr: '表情',
  tabParams: '參數',
  tabWardrobe: '換裝',
  tabPhysics: '物理',
  tabRig: '綁定',
  expressions: '表情預設',
  vowels: 'AIUEO 母音口型',
  motions: '一鍵演出動作',
  armPose: '可動手臂姿態',
  calibrateAnchors: '8點畫布錨點校準',
  showMesh: '顯示變形網格',
  animePasses: '二次元瀏海陰影/透眉',
  privacyMode: '隱私點雲模式',
  calibrateNeutral: '歸零中性基準',
  micLipSync: '麥克風口型',
  resetAll: '重設參數',
  stagePaper: '暖紙',
  stageGrid: '透明格',
  stageChroma: 'OBS 綠幕',
  stageInk: '暗夜舞台',
};

const EN: StudioStrings = {
  appName: 'Mixel Live2D Studio',
  createBtn: 'Create / Split',
  exportBtn: 'Export',
  apiBtn: 'API Setup',
  recordStart: 'Rec 1080p',
  recordStop: 'Stop Rec',
  modeAuto: 'AUTO',
  modeCursor: 'Cursor',
  modeWebcam: 'Face Track',
  modeManual: 'Manual',
  layersTitle: 'Layer Stack',
  tabExpr: 'Expr',
  tabParams: 'Params',
  tabWardrobe: 'Dress-Up',
  tabPhysics: 'Physics',
  tabRig: 'Rig',
  expressions: 'Expressions',
  vowels: 'AIUEO Vowels',
  motions: 'Procedural Motions',
  armPose: 'Articulated Arm Pose',
  calibrateAnchors: '8-Pin Canvas Anchor Edit',
  showMesh: 'ArtMesh Wireframe',
  animePasses: 'Bangs Shadow & Brow-Thru',
  privacyMode: 'Privacy Point-Cloud',
  calibrateNeutral: 'Zero Neutral',
  micLipSync: 'Mic Lip-Sync',
  resetAll: 'Reset Params',
  stagePaper: 'Paper',
  stageGrid: 'Alpha',
  stageChroma: 'OBS Green',
  stageInk: 'Dark Ink',
};

const JA: StudioStrings = {
  ...EN,
  createBtn: 'AI 分割 / 読込',
  exportBtn: '書き出し',
  apiBtn: 'API 設定',
  recordStart: '1080p 録画',
  recordStop: '録画停止',
  modeAuto: 'AUTO 演出',
  modeCursor: 'カーソル追従',
  modeWebcam: 'オフライン顔認識',
  modeManual: '手動調整',
  layersTitle: 'パーツレイヤー',
  tabExpr: '表情',
  tabParams: 'パラメータ',
  tabWardrobe: '着せ替え',
  tabPhysics: '物理演算',
  tabRig: 'リグ調整',
  expressions: '表情プリセット',
  vowels: 'AIUEO 母音リップ',
  motions: 'モーション演出',
  armPose: '腕ポーズ切替',
  calibrateAnchors: '8点アンカー編集',
  showMesh: 'メッシュ表示',
  animePasses: '前髪影・透け眉',
  privacyMode: 'プライバシー点群',
  calibrateNeutral: 'ニュートラル補正',
  micLipSync: 'マイクリップシンク',
  resetAll: 'リセット',
  stagePaper: 'スタジオ',
  stageGrid: '透過',
  stageChroma: 'OBS 緑背景',
  stageInk: 'ダーク',
};

const KO: StudioStrings = {
  ...EN,
  createBtn: 'AI 분리 / 업로드',
  exportBtn: '내보내기',
  apiBtn: 'API 설정',
  recordStart: '1080p 녹화',
  recordStop: '녹화 중지',
  modeAuto: 'AUTO 연출',
  modeCursor: '마우스 추적',
  modeWebcam: '오프라인 페이스트랙',
  modeManual: '수동 조정',
  layersTitle: '파츠 레이어',
  tabExpr: '표정',
  tabParams: '파라미터',
  tabWardrobe: '코디',
  tabPhysics: '물리',
  tabRig: '리깅',
  expressions: '표정 프리셋',
  vowels: 'AIUEO 모음 립싱크',
  motions: '모션 연출',
  armPose: '팔 포즈 전환',
  calibrateAnchors: '8점 앵커 보정',
  showMesh: '메시 와이어프레임',
  animePasses: '앞머리 그림자/투과 눈썹',
  privacyMode: '프라이버시 포인트클라우드',
  calibrateNeutral: '중립 기준 보정',
  micLipSync: '마이크 립싱크',
  resetAll: '초기화',
  stagePaper: '스튜디오',
  stageGrid: '투명',
  stageChroma: 'OBS 크로마키',
  stageInk: '다크',
};

export const TRANSLATIONS: Record<LocaleId, StudioStrings> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
};
