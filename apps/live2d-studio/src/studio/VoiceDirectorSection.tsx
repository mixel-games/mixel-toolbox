import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  MessageSquareText,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  getTeasePool,
  parseVoiceScript,
  QUICK_VOICE_LINES,
  resolveVoiceProfileForModel,
  type ExpressionId,
  type HostedAnimeVoiceId,
  type MotionId,
} from '@mixel/live2d-engine';
import type { LocaleId, StudioStrings } from '../i18n/translations';
import {
  loadStoredTtsSettings,
  saveStoredTtsSettings,
  studioAudioEngine,
  type StudioMixerState,
  type TtsSettings,
} from '../utils/studioAudioEngine';

interface VoiceDirectorSectionProps {
  t: StudioStrings;
  locale: LocaleId;
  activeModelId: string;
  onSelectExpression: (id: ExpressionId) => void;
  onTriggerMotion: (id: MotionId) => void;
  onPlayIntro?: () => void;
  onShowDialogue?: (dialogue: { jaText: string; subtitle?: string } | null) => void;
  onToast?: (msg: string) => void;
}

const HOSTED_VOICE_OPTIONS: { id: HostedAnimeVoiceId; labelEn: string; labelZh: string; labelJa: string }[] = [
  {
    id: 'mixel_cute_ja',
    labelEn: 'Mixel-Chan · Cute Tease (JA)',
    labelZh: 'Mixel-Chan · 元气挑逗日语',
    labelJa: 'Mixel-Chan · 甘え小悪魔 (JA)',
  },
  {
    id: 'serena_tease_ja',
    labelEn: 'Serena · Velvet Tease (JA)',
    labelZh: 'Serena · 魅惑御姐挑逗日语',
    labelJa: 'Serena · 艶お姉さん挑発 (JA)',
  },
  {
    id: 'tsundere_ja',
    labelEn: 'Tsundere Idol (JA)',
    labelZh: '傲娇元气偶像 (JA)',
    labelJa: 'ツンデレアイドル (JA)',
  },
  {
    id: 'cozy_whisper_ja',
    labelEn: 'Midnight Whisper (JA)',
    labelZh: '深夜轻语电台 (JA)',
    labelJa: '深夜ささやきラジオ (JA)',
  },
];

const VOICE_LANG_OPTIONS: { id: TtsSettings['voiceLang']; label: string }[] = [
  { id: 'ja-JP', label: '日本語 (JA)' },
  { id: 'en-US', label: 'English (EN)' },
  { id: 'zh-CN', label: '中文 (ZH)' },
  { id: 'ko-KR', label: '한국어 (KO)' },
];

export const VoiceDirectorSection: React.FC<VoiceDirectorSectionProps> = ({
  t,
  locale,
  activeModelId,
  onSelectExpression,
  onTriggerMotion,
  onPlayIntro,
  onShowDialogue,
  onToast,
}) => {
  const [mixer, setMixer] = useState<StudioMixerState>(() => studioAudioEngine.getState());
  const [ttsCfg, setTtsCfg] = useState<TtsSettings>(() => loadStoredTtsSettings());
  const [script, setScript] = useState<string>(() => {
    const intro = getTeasePool(activeModelId, 'intro_greeting')[0];
    return intro?.jaScript || QUICK_VOICE_LINES.ja[0].script;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const clipInputRef = useRef<HTMLInputElement>(null);
  const lastModelIdRef = useRef(activeModelId);

  useEffect(() => studioAudioEngine.subscribe(() => setMixer(studioAudioEngine.getState())), []);

  // Sync character persona voice defaults smoothly when switching between Mixel-Chan 2.0 & Serena Lite
  useEffect(() => {
    if (lastModelIdRef.current === activeModelId) return;
    lastModelIdRef.current = activeModelId;
    const profile = resolveVoiceProfileForModel(activeModelId);
    const intro = getTeasePool(activeModelId, 'intro_greeting')[0];
    if (intro) setScript(intro.jaScript);
    setTtsCfg((prev) => {
      const next: TtsSettings = {
        ...prev,
        hostedVoiceId: profile.hostedVoiceId,
        pitch: profile.browserPitch,
        rate: profile.browserRate,
      };
      saveStoredTtsSettings(next);
      return next;
    });
  }, [activeModelId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      setBrowserVoices(all);
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const updateTtsCfg = (patch: Partial<TtsSettings>) => {
    setTtsCfg((prev) => {
      const next = { ...prev, ...patch };
      saveStoredTtsSettings(next);
      return next;
    });
  };

  // Prioritize voices matching the chosen voice language (Japanese female voices on top!)
  const sortedBrowserVoices = useMemo(() => {
    const prefix = (ttsCfg.voiceLang || 'ja-JP').slice(0, 2).toLowerCase();
    const score = (v: SpeechSynthesisVoice) => {
      let s = 0;
      if (v.lang.toLowerCase().startsWith(prefix)) s += 100;
      if (/nanami|google 日本語|kyoko|haruka|o-ren|ayumi|sayaka|shiori|xiaoxiao|aria|samantha|female/i.test(v.name)) {
        s += 25;
      }
      return s;
    };
    return [...browserVoices].sort((a, b) => score(b) - score(a));
  }, [browserVoices, ttsCfg.voiceLang]);

  // Character-specific cute/teasing Japanese quick lines when voiceLang === 'ja-JP'
  const quickLines = useMemo(() => {
    if (ttsCfg.voiceLang === 'ja-JP') {
      const intro = getTeasePool(activeModelId, 'intro_greeting')[0];
      const pat = getTeasePool(activeModelId, 'head_pat')[0];
      const cheek = getTeasePool(activeModelId, 'cheek_pinch')[0];
      const tease = getTeasePool(activeModelId, 'body_tease')[0];
      const isZh = locale === 'zh-CN' || locale === 'zh-TW';
      const isJa = locale === 'ja';
      return [
        {
          id: 'ja_intro',
          label: isJa ? '挨拶 ♪' : isZh ? '元气问候 ♪' : 'Cute Greet ♪',
          script: intro?.jaScript || QUICK_VOICE_LINES.ja[0].script,
          subtitle: intro?.subtitles[locale],
        },
        {
          id: 'ja_tease',
          label: isJa ? '小悪魔挑発' : isZh ? '小恶魔挑逗' : 'Playful Tease',
          script: tease?.jaScript || QUICK_VOICE_LINES.ja[1].script,
          subtitle: tease?.subtitles[locale],
        },
        {
          id: 'ja_cheek',
          label: isJa ? 'ほっぺぷに' : isZh ? '捏脸撒娇' : 'Cheek Squish',
          script: cheek?.jaScript || QUICK_VOICE_LINES.ja[2].script,
          subtitle: cheek?.subtitles[locale],
        },
        {
          id: 'ja_pat',
          label: isJa ? 'なでなで甘え' : isZh ? '摸头害羞' : 'Head-Pat Shy',
          script: pat?.jaScript || QUICK_VOICE_LINES.ja[3].script,
          subtitle: pat?.subtitles[locale],
        },
      ];
    }
    return (QUICK_VOICE_LINES[locale] || QUICK_VOICE_LINES.en).map((l) => ({
      ...l,
      subtitle: undefined as string | undefined,
    }));
  }, [activeModelId, locale, ttsCfg.voiceLang]);

  const callbacks = {
    onExpression: (id: ExpressionId) => onSelectExpression(id),
    onMotion: (id: MotionId) => onTriggerMotion(id),
    onEnd: () => {
      setTimeout(() => onShowDialogue?.(null), 1600);
    },
    onError: (msg: string) => {
      setError(msg);
      onToast?.(msg);
    },
  };

  const handleSpeak = async (overrideScript?: string, subtitle?: string) => {
    const text = (overrideScript ?? script).trim();
    if (!text) return;
    setError(null);
    setBusy(true);
    const plain = parseVoiceScript(text).plainText;
    if (plain) {
      onShowDialogue?.({ jaText: plain, subtitle });
    }
    try {
      await studioAudioEngine.speakScript(text, ttsCfg, locale, callbacks);
    } catch (err: any) {
      const msg = err?.message || 'Voice synthesis failed';
      setError(msg);
      onToast?.(msg);
      onShowDialogue?.(null);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadClip = async (file: File) => {
    setError(null);
    try {
      await studioAudioEngine.playVoiceBlob(file, [], callbacks);
    } catch (err: any) {
      const msg = err?.message || 'Unable to decode audio file';
      setError(msg);
      onToast?.(msg);
    }
  };

  const voiceLabel = (opt: (typeof HOSTED_VOICE_OPTIONS)[number]) => {
    if (locale === 'ja') return opt.labelJa;
    if (locale === 'zh-CN' || locale === 'zh-TW') return opt.labelZh;
    return opt.labelEn;
  };

  return (
    <section className="space-y-2.5 pt-2.5 border-t border-[var(--mx-border)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MessageSquareText className="w-3.5 h-3.5 text-[var(--mx-cyan)] shrink-0" />
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)] truncate">
            {t.voiceStudioTitle}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => clipInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2 py-0.5 text-[10px] font-semibold cursor-pointer shrink-0"
        >
          <Upload className="w-2.5 h-2.5" />
          <span>{t.voiceUploadClipBtn}</span>
        </button>
        <input
          ref={clipInputRef}
          type="file"
          accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm,.mp3,.wav,.ogg,.m4a"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleUploadClip(f);
          }}
        />
      </div>

      {/* Phase A2: Interactive Click-to-Tease Toggle + 1-Click Japanese Intro */}
      <div className="rounded-xl border border-[rgba(230,203,153,0.28)] bg-[var(--mx-champagne-soft)]/50 px-2.5 py-2 space-y-1.5">
        <label className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--mx-text)] cursor-pointer">
          <span className="leading-snug">{t.voiceTeaseOnClick}</span>
          <input
            type="checkbox"
            checked={ttsCfg.teaseOnClick !== false}
            onChange={(e) => updateTtsCfg({ teaseOnClick: e.target.checked })}
            className="mx-check w-4 h-4 shrink-0"
          />
        </label>
        <div className="flex items-center justify-between gap-1.5">
          <select
            aria-label={t.voiceLangLabel}
            value={ttsCfg.voiceLang || 'ja-JP'}
            onChange={(e) => updateTtsCfg({ voiceLang: e.target.value as TtsSettings['voiceLang'], browserVoiceUri: '' })}
            className="flex-1 rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] font-medium text-[var(--mx-text)]"
          >
            {VOICE_LANG_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {onPlayIntro && (
            <button
              type="button"
              onClick={onPlayIntro}
              className="inline-flex items-center gap-1 rounded-lg mx-chip-active border px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>{t.voiceIntroBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Way Mode Switcher: Free Browser Voice · Mixel AI (2 Credits) · BYOK / Local Neural TTS */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
        <button
          type="button"
          onClick={() => updateTtsCfg({ mode: 'browser' })}
          className={`rounded-lg py-1 px-1 text-[10px] font-semibold transition cursor-pointer truncate ${
            ttsCfg.mode === 'browser'
              ? 'mx-chip-active border'
              : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
          }`}
        >
          {t.voiceModeBrowser}
        </button>
        <button
          type="button"
          onClick={() => updateTtsCfg({ mode: 'mixel-credits' })}
          className={`rounded-lg py-1 px-1 text-[10px] font-semibold transition cursor-pointer truncate ${
            ttsCfg.mode === 'mixel-credits'
              ? 'mx-chip-cyan border'
              : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
          }`}
        >
          {t.voiceModeHosted}
        </button>
        <button
          type="button"
          onClick={() => updateTtsCfg({ mode: 'openai-compat' })}
          className={`rounded-lg py-1 px-1 text-[10px] font-semibold transition cursor-pointer truncate ${
            ttsCfg.mode === 'openai-compat'
              ? 'mx-chip-cyan border'
              : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
          }`}
        >
          {t.voiceModeNeural}
        </button>
      </div>

      {/* 4 Character-Tuned Emotion-Tagged Quick Lines */}
      <div className="grid grid-cols-2 gap-1">
        {quickLines.map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => {
              setScript(line.script);
              void handleSpeak(line.script, line.subtitle);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-cyan)] px-2 py-1 text-[10.5px] font-medium text-[var(--mx-text)] transition cursor-pointer truncate"
          >
            <Volume2 className="w-3 h-3 text-[var(--mx-cyan)] shrink-0" />
            <span className="truncate">{line.label}</span>
          </button>
        ))}
      </div>

      {/* Emotion-Tagged Script Textarea */}
      <textarea
        rows={2}
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder={t.voiceScriptPlaceholder}
        className="w-full rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2.5 py-2 text-[11px] text-[var(--mx-text)] placeholder:text-[var(--mx-text-faint)] resize-none"
      />
      <p className="text-[9.5px] text-[var(--mx-text-faint)] leading-snug -mt-1">{t.voiceTagHint}</p>

      {/* Speak / Stop + Replay + Download Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy || (!mixer.speaking && !script.trim())}
          onClick={() => (mixer.speaking ? studioAudioEngine.stopVoice() : void handleSpeak())}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold transition cursor-pointer disabled:opacity-45 ${
            mixer.speaking
              ? 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
              : 'mx-btn-pearl border border-transparent'
          }`}
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : mixer.speaking ? (
            <Square className="w-3 h-3 fill-current" />
          ) : (
            <Play className="w-3 h-3 fill-current" />
          )}
          <span>{mixer.speaking ? t.voiceStopBtn : t.voiceSpeakBtn}</span>
        </button>

        {mixer.hasLastVoiceBlob && (
          <>
            <button
              type="button"
              title={t.voiceReplayBtn}
              onClick={() => void studioAudioEngine.replayLastVoice(callbacks)}
              className="p-2 rounded-xl mx-btn-ghost cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={t.voiceDownloadBtn}
              onClick={() => studioAudioEngine.downloadLastVoice()}
              className="p-2 rounded-xl mx-btn-ghost cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Mode-Specific Compact Tuning */}
      {ttsCfg.mode === 'browser' ? (
        <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-2">
          {sortedBrowserVoices.length > 0 && (
            <select
              aria-label={t.voiceSystemVoice}
              value={ttsCfg.browserVoiceUri}
              onChange={(e) => updateTtsCfg({ browserVoiceUri: e.target.value })}
              className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] text-[var(--mx-text)]"
            >
              <option value="">Auto Cute ({ttsCfg.voiceLang || 'ja-JP'})</option>
              {sortedBrowserVoices.slice(0, 40).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[10px] text-[var(--mx-text-muted)]">
              <div className="flex justify-between">
                <span>{t.voicePitch}</span>
                <span className="font-mono-num text-[var(--mx-text)]">{ttsCfg.pitch.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.02}
                value={ttsCfg.pitch}
                onChange={(e) => updateTtsCfg({ pitch: parseFloat(e.target.value) })}
                className="w-full mx-range cursor-pointer"
              />
            </label>
            <label className="space-y-1 text-[10px] text-[var(--mx-text-muted)]">
              <div className="flex justify-between">
                <span>{t.voiceRate}</span>
                <span className="font-mono-num text-[var(--mx-text)]">{ttsCfg.rate.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.02}
                value={ttsCfg.rate}
                onChange={(e) => updateTtsCfg({ rate: parseFloat(e.target.value) })}
                className="w-full mx-range cursor-pointer"
              />
            </label>
          </div>
        </div>
      ) : ttsCfg.mode === 'mixel-credits' ? (
        <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-2 text-[10.5px]">
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-[var(--mx-text-muted)]">{t.voicePersonaLabel}</div>
            <select
              aria-label={t.voicePersonaLabel}
              value={ttsCfg.hostedVoiceId || 'mixel_cute_ja'}
              onChange={(e) => updateTtsCfg({ hostedVoiceId: e.target.value as HostedAnimeVoiceId })}
              className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] text-[var(--mx-text)]"
            >
              {HOSTED_VOICE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {voiceLabel(opt)}
                </option>
              ))}
            </select>
          </div>
          <label className="block space-y-1 text-[10px] text-[var(--mx-text-muted)]">
            <div className="flex justify-between">
              <span>{t.voiceRate}</span>
              <span className="font-mono-num text-[var(--mx-text)]">{ttsCfg.rate.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.35}
              step={0.02}
              value={ttsCfg.rate}
              onChange={(e) => updateTtsCfg({ rate: parseFloat(e.target.value) })}
              className="w-full mx-range cursor-pointer"
            />
          </label>
          <p className="text-[9.5px] text-[var(--mx-text-faint)] leading-snug">{t.voiceHostedHint}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-1.5 text-[10.5px]">
          <input
            type="text"
            value={ttsCfg.apiBaseUrl}
            onChange={(e) => updateTtsCfg({ apiBaseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1 or http://127.0.0.1:8880/v1"
            className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] font-mono-num text-[var(--mx-text)]"
          />
          <input
            type="password"
            value={ttsCfg.apiKey}
            onChange={(e) => updateTtsCfg({ apiKey: e.target.value })}
            placeholder="API Key (optional for local Kokoro / Voicebox)"
            className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] font-mono-num text-[var(--mx-text)]"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={ttsCfg.model}
              onChange={(e) => updateTtsCfg({ model: e.target.value })}
              placeholder="gpt-4o-mini-tts"
              className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] font-mono-num text-[var(--mx-text)]"
            />
            <input
              type="text"
              value={ttsCfg.voice}
              onChange={(e) => updateTtsCfg({ voice: e.target.value })}
              placeholder="coral / shimmer / jf_alpha"
              className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[10.5px] font-mono-num text-[var(--mx-text)]"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[10.5px] text-rose-300">
          {error}
        </div>
      )}
    </section>
  );
};
