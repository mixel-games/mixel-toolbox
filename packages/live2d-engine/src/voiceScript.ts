/**
 * Voice Script Emotion Director & Scene-Matched BGM Catalog (Mixel Phase A1)
 *
 * Pure-TypeScript parser for inline `[happy]` / `[wink]` / `[nod]` director cues,
 * multilingual syllable-to-vowel heuristic fallback (EN/JA/ZH/KO), and room-to-BGM/ambience presets.
 */

import type { ExpressionId, MotionId, StageBackground, VirtualRoomId, VowelId } from './types';

export type AmbienceId = 'none' | 'rain' | 'breeze_chime' | 'cafe_vinyl' | 'cosmic';

export interface BgmTrackSpec {
  id: string;
  nameEn: string;
  nameZh: string;
  nameJa: string;
  nameKo: string;
  /** Primary hosted MP3 path (served by mixel.games /mixel-radio/*) */
  url: string;
  /** Procedural Web Audio fallback mood when running standalone without /mixel-radio MP3s */
  synthStyle: 'synthwave' | 'lofi' | 'guofeng' | 'arcade' | 'boss';
  bpm: number;
}

export const BGM_TRACKS: BgmTrackSpec[] = [
  {
    id: 'lofi-1',
    nameEn: 'Lo-fi Study Glow',
    nameZh: '落日 Lo-fi 轻律',
    nameJa: '夕暮れ Lo-fi',
    nameKo: '노을 로파이',
    url: '/mixel-radio/lofi-1.mp3',
    synthStyle: 'lofi',
    bpm: 78,
  },
  {
    id: 'lofi-2',
    nameEn: 'Midnight Rain Jazz',
    nameZh: '午夜雨声爵士',
    nameJa: '雨夜のジャズ',
    nameKo: '비 오는 밤 재즈',
    url: '/mixel-radio/lofi-2.mp3',
    synthStyle: 'lofi',
    bpm: 74,
  },
  {
    id: 'synthwave-1',
    nameEn: 'Cyber Neon Pulse',
    nameZh: '赛博霓虹电音',
    nameJa: 'サイバーシンセ',
    nameKo: '사이버 네온 신스',
    url: '/mixel-radio/synthwave-1.mp3',
    synthStyle: 'synthwave',
    bpm: 112,
  },
  {
    id: 'synthwave-2',
    nameEn: 'Starlight Horizon',
    nameZh: '星海漫游合成器',
    nameJa: '星空シンセウェーブ',
    nameKo: '별빛 호라이즌',
    url: '/mixel-radio/synthwave-2.mp3',
    synthStyle: 'synthwave',
    bpm: 104,
  },
  {
    id: 'guofeng-1',
    nameEn: 'Sakura Shrine Breeze',
    nameZh: '夜樱和风清韵',
    nameJa: '夜桜の雅楽',
    nameKo: '밤벚꽃 신사 선율',
    url: '/mixel-radio/guofeng-1.mp3',
    synthStyle: 'guofeng',
    bpm: 88,
  },
  {
    id: 'arcade-1',
    nameEn: 'Pastel Idol Pop',
    nameZh: '元气偶像甜心曲',
    nameJa: 'パステルアイドル',
    nameKo: '파스텔 아이돌 팝',
    url: '/mixel-radio/arcade-1.mp3',
    synthStyle: 'arcade',
    bpm: 124,
  },
  {
    id: 'boss-1',
    nameEn: 'Gothic Sanctuary Nocturne',
    nameZh: '哥特圣殿夜曲',
    nameJa: 'ゴシック聖堂ノクターン',
    nameKo: '고딕 성당 야상곡',
    url: '/mixel-radio/boss-1.mp3',
    synthStyle: 'boss',
    bpm: 96,
  },
];

export const ROOM_AUDIO_PRESET: Record<
  VirtualRoomId | 'scene',
  { trackId: string; ambience: AmbienceId }
> = {
  cyber_desk: { trackId: 'synthwave-1', ambience: 'none' },
  sunset_lofi: { trackId: 'lofi-1', ambience: 'cafe_vinyl' },
  rainy_cafe: { trackId: 'lofi-2', ambience: 'rain' },
  sakura_shrine: { trackId: 'guofeng-1', ambience: 'breeze_chime' },
  pastel_atelier: { trackId: 'arcade-1', ambience: 'breeze_chime' },
  starry_loft: { trackId: 'synthwave-2', ambience: 'cosmic' },
  scene: { trackId: 'boss-1', ambience: 'breeze_chime' },
};

export function resolveRoomAudioDefaults(
  background: StageBackground,
  virtualRoom?: VirtualRoomId
): { trackId: string; ambience: AmbienceId } {
  if (background === 'room3d') {
    const key = virtualRoom && virtualRoom in ROOM_AUDIO_PRESET ? virtualRoom : 'cyber_desk';
    return ROOM_AUDIO_PRESET[key];
  }
  if (background === 'scene') {
    return ROOM_AUDIO_PRESET.scene;
  }
  return { trackId: 'lofi-1', ambience: 'none' };
}

export interface VoiceScriptCue {
  /** Character index inside `plainText` where the cue should fire */
  charIndex: number;
  /** Normalized progress [0..1] across `plainText` for timed audio playback */
  progress: number;
  kind: 'expression' | 'motion';
  id: ExpressionId | MotionId;
}

export interface ParsedVoiceScript {
  plainText: string;
  cues: VoiceScriptCue[];
}

const EXPRESSION_ALIASES: Record<string, ExpressionId> = {
  normal: 'normal',
  neutral: 'normal',
  happy: 'happy',
  smile: 'happy',
  radiant: 'happy',
  wink: 'wink',
  blush: 'blush',
  shy: 'blush',
  giggle: 'giggle',
  laugh_face: 'giggle',
  starstruck: 'starstruck',
  starry: 'starstruck',
  pout: 'pout',
  puffed: 'pout',
  tsun: 'tsun',
  tsundere: 'tsun',
  smug: 'smug',
  curious: 'curious',
  surprised: 'surprised',
  sleepy: 'sleepy',
  melancholy: 'melancholy',
  sad: 'melancholy',
  fierce: 'fierce',
  angry: 'fierce',
  daydream: 'daydream',
  shock: 'shock',
};

const MOTION_ALIASES: Record<string, MotionId> = {
  nod: 'nod',
  tilt: 'tilt',
  talk: 'talk',
  breeze: 'breeze',
  hop: 'bounce',
  bounce: 'bounce',
  shake: 'shake_no',
  shake_no: 'shake_no',
  gasp: 'gasp',
  laugh: 'laugh',
  shy_fidget: 'shy_fidget',
  sigh: 'sigh',
  bow: 'greet_bow',
  greet_bow: 'greet_bow',
  look_around: 'look_around',
};

/**
 * Parse inline `[expression]` and `[motion]` director cues from a TTS script.
 * Example: `"[happy] Welcome back! [wink] Did you pinch my cheeks?"`
 */
export function parseVoiceScript(raw: string): ParsedVoiceScript {
  const input = String(raw || '');
  const cuesRaw: Array<{ charIndex: number; kind: 'expression' | 'motion'; id: ExpressionId | MotionId }> = [];
  let plain = '';

  const tagRe = /\[([a-zA-Z0-9_-]+)\]/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(input)) !== null) {
    plain += input.slice(lastIdx, match.index);
    lastIdx = match.index + match[0].length;
    const token = match[1].toLowerCase();
    if (token in EXPRESSION_ALIASES) {
      cuesRaw.push({ charIndex: plain.length, kind: 'expression', id: EXPRESSION_ALIASES[token] });
    } else if (token in MOTION_ALIASES) {
      cuesRaw.push({ charIndex: plain.length, kind: 'motion', id: MOTION_ALIASES[token] });
    }
  }
  plain += input.slice(lastIdx);

  // Normalize extra whitespace introduced by stripped tags while keeping indices accurate
  const trimmed = plain.replace(/\s{2,}/g, ' ').trim();
  const len = Math.max(1, trimmed.length);
  const scale = trimmed.length / Math.max(1, plain.length);

  const cues: VoiceScriptCue[] = cuesRaw.map((c) => {
    const idx = Math.min(trimmed.length, Math.round(c.charIndex * scale));
    return {
      charIndex: idx,
      progress: Math.max(0, Math.min(1, idx / len)),
      kind: c.kind,
      id: c.id,
    };
  });

  return { plainText: trimmed, cues };
}

/**
 * Lightweight syllable-to-vowel heuristic for zero-key Web Speech API fallback
 * when no raw PCM AnalyserNode is available (handles EN, JA kana, and CJK cadence).
 */
export function estimateSyllableVowel(fragment: string): VowelId {
  const s = (fragment || '').trim().toLowerCase();
  if (!s) return 'REST';

  // Scan left-to-right so the leading spoken kana/vowel governs mouth shape cleanly
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[あかさたなはまやらわぁアカサタナハマヤラワァaâáà]/.test(ch)) return 'A';
    if (/[いきしちにひみりぃイキシチニヒミリィiîíìy]/.test(ch)) return 'I';
    if (/[うくすつぬふむゆるぅウクスツヌフムユルゥuûúùü]/.test(ch)) return 'U';
    if (/[えけせてねへめれぇエケセテネヘメレェeêéè]/.test(ch)) return 'E';
    if (/[おこそとのほもよろをぉオコソトノホモヨロヲォoôóòö]/.test(ch)) return 'O';
  }

  // Deterministic CJK character hash across natural Japanese/Chinese vowel distribution
  const code = s.charCodeAt(0);
  const table: VowelId[] = ['A', 'I', 'E', 'O', 'A', 'U', 'E', 'A'];
  return table[code % table.length];
}

export interface QuickVoiceLine {
  id: string;
  label: string;
  script: string;
}

export const QUICK_VOICE_LINES: Record<'en' | 'zh-CN' | 'zh-TW' | 'ja' | 'ko', QuickVoiceLine[]> = {
  en: [
    { id: 'greet', label: 'Stream Greet', script: '[happy][nod] Welcome back everyone! Ready to hang out in the studio today?' },
    { id: 'cheek', label: 'Cheek Tease', script: '[wink][tilt] Hey! Did you just try to pinch my cheeks again? [blush] That tickles!' },
    { id: 'pout', label: 'Tsundere Pout', script: '[pout][shake] Hmph! Stop poking me so much or I am going to puff my cheeks!' },
    { id: 'wow', label: 'New Room Awe', script: '[starstruck][hop] Whoa! This new 3D room and outfit look absolutely amazing!' },
  ],
  'zh-CN': [
    { id: 'greet', label: '元气开播', script: '[happy][nod] 大家晚上好呀！欢迎来到我的专属直播间，今天也一起开心聊天吧！' },
    { id: 'cheek', label: '捏脸互动', script: '[wink][tilt] 诶嘿，刚刚是不是又偷偷捏我脸颊了？[blush] 好痒呀！' },
    { id: 'pout', label: '傲娇抗议', script: '[pout][shake] 哼！不准一直戳我啦，不然我要鼓起脸颊生气咯！' },
    { id: 'wow', label: '新衣惊叹', script: '[starstruck][hop] 哇——这件新衣服配上新房间也太好看了吧！' },
  ],
  'zh-TW': [
    { id: 'greet', label: '元氣開播', script: '[happy][nod] 大家晚安呀！歡迎來到我的專屬直播間，今天也一起開心聊天吧！' },
    { id: 'cheek', label: '捏臉互動', script: '[wink][tilt] 嘿嘿，剛剛是不是又偷偷捏我臉頰了？[blush] 好癢呀！' },
    { id: 'pout', label: '傲嬌抗議', script: '[pout][shake] 哼！不准一直戳我啦，不然我要鼓起臉頰生氣囉！' },
    { id: 'wow', label: '新衣驚嘆', script: '[starstruck][hop] 哇——這件新衣服配上新房間也太好看了吧！' },
  ],
  ja: [
    { id: 'greet', label: '配信あいさつ', script: '[happy][nod] みんなこんばんは！今日もスタジオでゆっくりおしゃべりしようね！' },
    { id: 'cheek', label: '頬つまみ反応', script: '[wink][tilt] ねぇ、いままたほっぺつまんだでしょ？[blush] くすぐったいよ〜！' },
    { id: 'pout', label: 'ぷくーっ抗議', script: '[pout][shake] もう！あんまりつつくと本当にぷくーって怒っちゃうからね！' },
    { id: 'wow', label: '新衣装わくわく', script: '[starstruck][hop] わぁー！新しいお部屋と新衣装、すっごく可愛いね！' },
  ],
  ko: [
    { id: 'greet', label: '방송 인사', script: '[happy][nod] 여러분 안녕하세요! 오늘도 스튜디오에서 같이 즐겁게 놀아요!' },
    { id: 'cheek', label: '볼 꼬집기', script: '[wink][tilt] 어라, 방금 또 내 볼 꼬집었죠? [blush] 간지러워요!' },
    { id: 'pout', label: '새침 삐짐', script: '[pout][shake] 흥! 자꾸 찌르면 정말 볼 빵빵하게 삐질 거예요!' },
    { id: 'wow', label: '신상 감탄', script: '[starstruck][hop] 와아! 새 3D 스튜디오랑 새 의상 진짜 예쁘다!' },
  ],
};
