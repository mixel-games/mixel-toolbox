import React, { useState } from 'react';
import {
  Clapperboard,
  Film,
  Frame,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Sticker,
  X,
} from 'lucide-react';
import {
  EXPRESSION_PRESETS,
  MOTION_PRESETS,
  SHOWREEL_PRESETS,
  type CameraPresetId,
  type ExpressionId,
  type MotionId,
  type StageStickerId,
} from '@mixel/live2d-engine';
import type { StudioStrings } from '../i18n/translations';
import { STAGE_STICKER_LIST } from './StageStickersOverlay';

interface DirectorDockProps {
  t: StudioStrings;
  activeExpression: ExpressionId;
  activeMotionId: MotionId | null;
  activeCameraPreset: CameraPresetId;
  activeShowreelId: string | null;
  activeStickers: StageStickerId[];
  showDirectorFrame: boolean;
  micLipSync: boolean;
  onSelectExpression: (id: ExpressionId) => void;
  onTriggerMotion: (id: MotionId) => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onRunShowreel: (id: string) => void;
  onStopShowreel: () => void;
  onToggleSticker: (id: StageStickerId) => void;
  onClearStickers: () => void;
  onToggleDirectorFrame: () => void;
  onToggleMicLipSync: () => void;
  onResetExpression: () => void;
}

const FEATURED_EXPRESSIONS: ExpressionId[] = [
  'normal',
  'happy',
  'wink',
  'blush',
  'giggle',
  'starstruck',
  'pout',
  'tsun',
  'curious',
  'melancholy',
  'fierce',
  'sleepy',
];

const FEATURED_MOTIONS: MotionId[] = [
  'greet_bow',
  'nod',
  'shake_no',
  'talk',
  'laugh',
  'gasp',
  'shy_fidget',
  'tilt',
  'breeze',
  'sigh',
  'look_around',
  'bounce',
];

export const DirectorDock: React.FC<DirectorDockProps> = ({
  t,
  activeExpression,
  activeMotionId,
  activeCameraPreset,
  activeShowreelId,
  activeStickers,
  showDirectorFrame,
  micLipSync,
  onSelectExpression,
  onTriggerMotion,
  onSelectCameraPreset,
  onRunShowreel,
  onStopShowreel,
  onToggleSticker,
  onClearStickers,
  onToggleDirectorFrame,
  onToggleMicLipSync,
  onResetExpression,
}) => {
  const [stripMode, setStripMode] = useState<'mood' | 'action' | 'props' | 'reel'>('mood');

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-1.5">
      {/* Subtle interactive gesture hint */}
      <div className="hidden md:flex items-center gap-2 text-[10px] tracking-wide text-[var(--mx-text-faint)] bg-black/25 backdrop-blur-md px-3 py-0.5 rounded-full border border-white/[0.06]">
        <span>{t.stageHint}</span>
      </div>

      {/* Director's Floating Console */}
      <div className="pointer-events-auto mx-director-dock w-full max-w-[760px] rounded-2xl p-2 flex flex-col gap-1.5">
        {/* Top Row: Mode Deck Switcher + Camera Framing + Stage Quick Toggles */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Deck tabs: Mood / Action / Props / Showreels */}
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
            {(
              [
                { id: 'mood' as const, label: t.directorExpressions, icon: <Sparkles className="w-3 h-3" /> },
                { id: 'action' as const, label: t.directorMotions, icon: <Clapperboard className="w-3 h-3" /> },
                { id: 'props' as const, label: t.directorProps, icon: <Sticker className="w-3 h-3" /> },
                { id: 'reel' as const, label: t.directorShowreels, icon: <Film className="w-3 h-3" /> },
              ] as const
            ).map((item) => {
              const active = stripMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStripMode(item.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'mx-btn-pearl'
                      : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.id === 'props' && activeStickers.length > 0 && (
                    <span className="text-[9.5px] font-mono-num px-1 rounded bg-[var(--mx-cyan-soft)] text-[var(--mx-cyan)]">
                      {activeStickers.length}
                    </span>
                  )}
                  {item.id === 'reel' && activeShowreelId && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Cinema Framing Presets (Full / Bust / Face Close-Up) + Mic + Guide */}
          <div className="flex items-center gap-1">
            <div className="inline-flex items-center gap-0.5 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
              {(['full', 'bust', 'closeup'] as CameraPresetId[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSelectCameraPreset(preset)}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition cursor-pointer ${
                    activeCameraPreset === preset
                      ? 'mx-chip-active border'
                      : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                  }`}
                >
                  {t.cameraPresets[preset]}
                </button>
              ))}
            </div>

            <button
              type="button"
              title={t.micQuickTooltip}
              onClick={onToggleMicLipSync}
              className={`p-1.5 rounded-xl border transition cursor-pointer ${
                micLipSync
                  ? 'mx-chip-cyan'
                  : 'border-[var(--mx-border)] bg-[var(--mx-bg-soft)] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
              }`}
            >
              {micLipSync ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              title={t.directorFrameTooltip}
              onClick={onToggleDirectorFrame}
              className={`p-1.5 rounded-xl border transition cursor-pointer ${
                showDirectorFrame
                  ? 'mx-chip-active'
                  : 'border-[var(--mx-border)] bg-[var(--mx-bg-soft)] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
              }`}
            >
              <Frame className="w-3.5 h-3.5" />
            </button>

            {activeExpression !== 'normal' && (
              <button
                type="button"
                title={t.resetAll}
                onClick={onResetExpression}
                className="p-1.5 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Rapid Performance Cue Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {stripMode === 'mood' &&
            FEATURED_EXPRESSIONS.map((id) => {
              const preset = EXPRESSION_PRESETS.find((e) => e.id === id);
              if (!preset) return null;
              const active = activeExpression === id;
              const copy = t.expressions[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectExpression(id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'mx-chip-active font-semibold'
                      : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/80 text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] hover:border-[var(--mx-border-strong)]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.accent }}
                  />
                  <span>{copy.label}</span>
                </button>
              );
            })}

          {stripMode === 'action' &&
            FEATURED_MOTIONS.map((id) => {
              const preset = MOTION_PRESETS.find((m) => m.id === id);
              if (!preset) return null;
              const active = activeMotionId === id;
              const copy = t.motions[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTriggerMotion(id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'mx-chip-cyan font-semibold'
                      : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/80 text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] hover:border-[var(--mx-border-strong)]'
                  }`}
                >
                  <Play className="w-2.5 h-2.5 opacity-75" />
                  <span>{copy.label}</span>
                </button>
              );
            })}

          {stripMode === 'props' && (
            <>
              {STAGE_STICKER_LIST.map((item) => {
                const active = activeStickers.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleSticker(item.id)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10.5px] font-medium transition cursor-pointer ${
                      active
                        ? 'mx-chip-cyan font-semibold'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/80 text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    <span className="text-[12px] leading-none">{item.badge}</span>
                    <span>{t.stickers[item.id]}</span>
                  </button>
                );
              })}
              {activeStickers.length > 0 && (
                <button
                  type="button"
                  onClick={onClearStickers}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)] px-2.5 py-1 text-[11px] text-[var(--mx-text-muted)] hover:text-rose-400 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{t.clearStickers}</span>
                </button>
              )}
            </>
          )}

          {stripMode === 'reel' && (
            <>
              {SHOWREEL_PRESETS.map((reel) => {
                const running = activeShowreelId === reel.id;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => (running ? onStopShowreel() : onRunShowreel(reel.id))}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      running
                        ? 'mx-chip-cyan'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/80 text-[var(--mx-text)] hover:border-[var(--mx-champagne)]'
                    }`}
                  >
                    {running ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Play className="w-2.5 h-2.5 fill-current" />
                    )}
                    <span>{t.showreels[reel.id] || reel.label}</span>
                  </button>
                );
              })}
              {activeShowreelId && (
                <button
                  type="button"
                  onClick={onStopShowreel}
                  className="shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-300 cursor-pointer"
                >
                  {t.directorStopReel}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
