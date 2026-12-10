import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Upload, Volume2 } from 'lucide-react';
import { BGM_TRACKS, type AmbienceId } from '@mixel/live2d-engine';
import type { LocaleId, StudioStrings } from '../i18n/translations';
import { studioAudioEngine, type StudioMixerState } from '../utils/studioAudioEngine';

interface AudioMixerSectionProps {
  t: StudioStrings;
  locale: LocaleId;
}

const AMBIENCE_LIST: AmbienceId[] = ['none', 'rain', 'breeze_chime', 'cafe_vinyl', 'cosmic'];

export const AudioMixerSection: React.FC<AudioMixerSectionProps> = ({ t, locale }) => {
  const [mixer, setMixer] = useState<StudioMixerState>(() => studioAudioEngine.getState());
  const bgmUploadRef = useRef<HTMLInputElement>(null);
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';

  useEffect(() => studioAudioEngine.subscribe(() => setMixer(studioAudioEngine.getState())), []);

  return (
    <section className="space-y-2.5 pt-2.5 border-t border-[var(--mx-border)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
          <Music className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
          <span>{t.audioStudioTitle}</span>
        </div>
        <button
          type="button"
          onClick={() => bgmUploadRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
        >
          <Upload className="w-2.5 h-2.5" />
          <span>{t.bgmUploadBtn}</span>
        </button>
        <input
          ref={bgmUploadRef}
          type="file"
          accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm,.mp3,.wav,.ogg,.m4a"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void studioAudioEngine.setCustomBgmFile(f);
          }}
        />
      </div>

      {/* Play/Pause + Track Selector */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => studioAudioEngine.toggleBgm()}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
            mixer.bgmPlaying
              ? 'mx-chip-cyan border'
              : 'mx-btn-pearl border border-transparent'
          }`}
        >
          {mixer.bgmPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
          <span>{mixer.bgmPlaying ? t.bgmPauseBtn : t.bgmPlayBtn}</span>
        </button>

        <select
          aria-label="BGM Track"
          value={mixer.bgmTrackId}
          onChange={(e) => void studioAudioEngine.playBgm(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1.5 text-[11px] text-[var(--mx-text)]"
        >
          {BGM_TRACKS.map((tr) => {
            const name =
              locale === 'ja' ? tr.nameJa : locale === 'ko' ? tr.nameKo : isZh ? tr.nameZh : tr.nameEn;
            return (
              <option key={tr.id} value={tr.id}>
                {name} ({tr.bpm} BPM)
              </option>
            );
          })}
          {mixer.customBgmName && <option value="custom">♫ {mixer.customBgmName}</option>}
        </select>
      </div>

      {/* Auto-Match Room Toggle */}
      <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-1.5 text-[11.5px] cursor-pointer">
        <span>{t.bgmAutoMatchRoom}</span>
        <input
          type="checkbox"
          checked={mixer.autoMatchRoom}
          onChange={(e) => studioAudioEngine.setAutoMatchRoom(e.target.checked)}
          className="mx-check"
        />
      </label>

      {/* 0 KB Procedural Ambience Pills */}
      <div className="space-y-1">
        <div className="text-[10.5px] font-semibold text-[var(--mx-text-muted)]">{t.ambienceTitle}</div>
        <div className="grid grid-cols-5 gap-1">
          {AMBIENCE_LIST.map((amb) => {
            const active = mixer.ambience === amb;
            return (
              <button
                key={amb}
                type="button"
                onClick={() => studioAudioEngine.setAmbience(amb)}
                className={`rounded-lg border py-1 text-[10px] font-semibold transition cursor-pointer truncate px-1 ${
                  active
                    ? 'mx-chip-active'
                    : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                {t.ambienceLabels[amb]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 4-Track Mixer Volumes */}
      <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-2">
        {(
          [
            { label: t.mixerBgmVol, val: mixer.bgmVolume, set: (v: number) => studioAudioEngine.setBgmVolume(v) },
            { label: t.mixerAmbVol, val: mixer.ambienceVolume, set: (v: number) => studioAudioEngine.setAmbienceVolume(v) },
            { label: t.mixerVoiceVol, val: mixer.voiceVolume, set: (v: number) => studioAudioEngine.setVoiceVolume(v) },
            { label: t.mixerSfxVol, val: mixer.sfxVolume, set: (v: number) => studioAudioEngine.setSfxVolume(v) },
          ] as const
        ).map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="inline-flex items-center gap-1 text-[var(--mx-text-muted)]">
                <Volume2 className="w-2.5 h-2.5 opacity-60" />
                {row.label}
              </span>
              <span className="font-mono-num font-semibold text-[var(--mx-text)]">
                {Math.round(row.val * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={row.val}
              onChange={(e) => row.set(parseFloat(e.target.value))}
              className="w-full mx-range cursor-pointer"
            />
          </div>
        ))}
      </div>
    </section>
  );
};
