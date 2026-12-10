import React, { useState } from 'react';
import {
  Camera,
  Clapperboard,
  Crosshair,
  Eye,
  Film,
  Grid3X3,
  Mic,
  Play,
  RotateCcw,
  Shield,
  Shirt,
  Sliders,
  Smile,
  Sparkles,
  Square,
  Sun,
  Timer,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_RIG_PARAMS,
  EXPRESSION_PRESETS,
  MOTION_PRESETS,
  SHOWREEL_PRESETS,
  VOWEL_PRESETS,
  type ArmPoseId,
  type AvatarModel,
  type ExpressionGroup,
  type ExpressionId,
  type FaceTrackingConfig,
  type MotionId,
  type RigParams,
  type StageBackground,
  type StageLighting,
  type TrackingTelemetry,
  type ViewerSettings,
  type VowelId,
  type WardrobeSlotId,
  type WardrobeState,
} from '@mixel/live2d-engine';
import type { LocaleId, StudioStrings } from '../i18n/translations';

export type InspectorTab = 'expr' | 'params' | 'wardrobe' | 'physics' | 'rig';

interface RightInspectorProps {
  t: StudioStrings;
  locale: LocaleId;
  model: AvatarModel;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  params: RigParams;
  activeExpression: ExpressionId;
  expressionIntensity: number;
  activeMotionId: MotionId | null;
  activeShowreelId: string | null;
  activeVowel: VowelId;
  settings: ViewerSettings;
  trackingConfig: FaceTrackingConfig;
  telemetry: TrackingTelemetry | null;
  webcamError: string | null;
  wardrobeState: WardrobeState;
  effectiveArmPose: ArmPoseId;
  armPoseBlockedByCoat: boolean;
  blinkSlowMo: boolean;
  isMobileDrawer?: boolean;
  onSelectExpression: (id: ExpressionId) => void;
  onExpressionIntensityChange: (val: number) => void;
  onSelectVowel: (id: VowelId) => void;
  onTriggerMotion: (id: MotionId) => void;
  onRunShowreel: (id: string) => void;
  onStopShowreel: () => void;
  onTriggerBlink: (doubleBlink?: boolean) => void;
  onToggleBlinkSlowMo: () => void;
  onParamChange: (key: keyof RigParams, val: number) => void;
  onResetParams: () => void;
  onSettingsChange: (patch: Partial<ViewerSettings>) => void;
  onTrackingConfigChange: (patch: Partial<FaceTrackingConfig>) => void;
  onCalibrateNeutral: () => void;
  onEquipWardrobe: (slot: WardrobeSlotId, itemId: string) => void;
  onSelectArmPose: (pose: ArmPoseId) => void;
  onSwitchToSerena: () => void;
}

const LIGHTING_OPTIONS: Array<{ id: StageLighting; swatch: string }> = [
  { id: 'atelier', swatch: 'linear-gradient(135deg,#e6cb99,#3f3729)' },
  { id: 'prism', swatch: 'linear-gradient(135deg,#45e0c8,#a855f7)' },
  { id: 'sunset', swatch: 'linear-gradient(135deg,#fb923c,#f43f5e)' },
  { id: 'moonlight', swatch: 'linear-gradient(135deg,#7dd3fc,#1d4ed8)' },
  { id: 'flat', swatch: 'linear-gradient(135deg,#475569,#1e293b)' },
];

const SliderRow: React.FC<{
  label: string;
  value: number;
  defaultValue?: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  resetHint?: string;
  onChange: (v: number) => void;
}> = ({ label, value, defaultValue = 0, min, max, step = 0.01, unit = '', resetHint, onChange }) => (
  <div
    className="space-y-1.5 select-none"
    title={resetHint}
    onDoubleClick={() => onChange(defaultValue)}
  >
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[var(--mx-text-muted)] cursor-pointer hover:text-[var(--mx-text)] transition-colors">
        {label}
      </span>
      <span className="font-mono-num font-semibold text-[var(--mx-text)]">
        {value.toFixed(step >= 0.5 ? 1 : 2)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onChange(defaultValue);
      }}
      className="w-full mx-range cursor-pointer"
    />
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = ({
  t,
  locale,
  model,
  activeTab,
  onTabChange,
  params,
  activeExpression,
  expressionIntensity,
  activeMotionId,
  activeShowreelId,
  activeVowel,
  settings,
  trackingConfig,
  telemetry,
  webcamError,
  wardrobeState,
  effectiveArmPose,
  armPoseBlockedByCoat,
  blinkSlowMo,
  isMobileDrawer = false,
  onSelectExpression,
  onExpressionIntensityChange,
  onSelectVowel,
  onTriggerMotion,
  onRunShowreel,
  onStopShowreel,
  onTriggerBlink,
  onToggleBlinkSlowMo,
  onParamChange,
  onResetParams,
  onSettingsChange,
  onTrackingConfigChange,
  onCalibrateNeutral,
  onEquipWardrobe,
  onSelectArmPose,
  onSwitchToSerena,
}) => {
  const [exprFilter, setExprFilter] = useState<'all' | ExpressionGroup>('all');
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode }> = [
    { id: 'expr', label: t.tabExpr, icon: <Smile className="w-3.5 h-3.5" /> },
    { id: 'wardrobe', label: t.tabWardrobe, icon: <Shirt className="w-3.5 h-3.5" /> },
    { id: 'params', label: t.tabParams, icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'physics', label: t.tabPhysics, icon: <Wind className="w-3.5 h-3.5" /> },
    { id: 'rig', label: t.tabRig, icon: <Crosshair className="w-3.5 h-3.5" /> },
  ];

  const backdrops: Array<{ id: StageBackground; label: string }> = [
    { id: 'ink', label: t.stageBackdrops.ink },
    { id: 'paper', label: t.stageBackdrops.paper },
    { id: 'grid', label: t.stageBackdrops.grid },
    { id: 'chroma', label: t.stageBackdrops.chroma },
    ...(model.pseudo3DBackdrop?.length ? [{ id: 'scene' as StageBackground, label: t.stageBackdrops.scene }] : []),
  ];

  const filteredExpressions =
    exprFilter === 'all'
      ? EXPRESSION_PRESETS
      : EXPRESSION_PRESETS.filter((ex) => ex.group === exprFilter);

  const activeLighting: StageLighting = settings.lighting ?? 'atelier';

  return (
    <aside
      className={`${
        isMobileDrawer
          ? 'w-full h-full'
          : 'w-[310px] shrink-0 h-full border-l border-[var(--mx-border)]'
      } bg-[var(--mx-surface)] flex flex-col z-20 text-[var(--mx-text)]`}
    >
      {/* 5-Tab Studio Bar */}
      {!isMobileDrawer && (
        <div className="grid grid-cols-5 border-b border-[var(--mx-border)] p-1.5 gap-1 bg-[var(--mx-bg-soft)]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                activeTab === tab.id
                  ? 'mx-chip-active border'
                  : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
              }`}
            >
              {tab.icon}
              <span className="truncate max-w-full px-0.5">{tab.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto studio-scroll p-3.5 pb-14 space-y-4">
        {/* TAB 1: PERFORMANCE — 16 EXPRESSIONS, INTENSITY, 12 MOTIONS, SHOWREELS & AIUEO */}
        {activeTab === 'expr' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                  {t.expressionsTitle}
                </h3>
                <button
                  type="button"
                  onClick={onResetParams}
                  className="inline-flex items-center gap-1 text-[10.5px] text-[var(--mx-champagne)] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.resetAll}
                </button>
              </div>

              {/* Mood Category Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(['all', 'warm', 'playful', 'dramatic', 'calm'] as const).map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setExprFilter(grp)}
                    className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold border transition cursor-pointer ${
                      exprFilter === grp
                        ? 'mx-btn-pearl border-transparent'
                        : 'border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                    }`}
                  >
                    {t.expressionGroups[grp]}
                  </button>
                ))}
              </div>

              {/* 16 Expression Cards */}
              <div className="grid grid-cols-2 gap-1.5">
                {filteredExpressions.map((ex) => {
                  const active = activeExpression === ex.id;
                  const copy = t.expressions[ex.id];
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => onSelectExpression(ex.id)}
                      className={`relative rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                        active
                          ? 'mx-chip-active'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="text-[11.5px] font-semibold text-[var(--mx-text)] flex items-center gap-1.5 pr-4">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: ex.accent }}
                        />
                        <span className="truncate">{copy.label}</span>
                      </div>
                      <div className="text-[9.5px] text-[var(--mx-text-muted)] mt-0.5 truncate">
                        {copy.sub}
                      </div>
                      {ex.hotkey && (
                        <span className="absolute top-1.5 right-2 text-[9px] font-mono-num text-[var(--mx-text-faint)]">
                          {ex.hotkey}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Expression Intensity Slider */}
              <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 px-3 py-2 space-y-1">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-[var(--mx-text-muted)] font-medium">{t.expressionIntensity}</span>
                  <span className="font-mono-num font-semibold text-[var(--mx-champagne)]">
                    {Math.round(expressionIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.45}
                  step={0.05}
                  value={expressionIntensity}
                  onChange={(e) => onExpressionIntensityChange(parseFloat(e.target.value))}
                  className="w-full mx-range cursor-pointer"
                />
              </div>

              {/* Eyelid Curtain Blink Inspector Bar */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onTriggerBlink(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl mx-btn-ghost py-1.5 px-2 text-[11px] font-medium cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <span>{t.blinkBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBlinkSlowMo}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-1.5 px-2 text-[11px] font-medium transition cursor-pointer ${
                    blinkSlowMo
                      ? 'mx-chip-active'
                      : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>{blinkSlowMo ? t.slowMoActive : t.slowMoBtn}</span>
                </button>
              </div>
            </section>

            {/* Procedural Motions (12) */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <div className="flex items-center gap-1.5">
                <Clapperboard className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                  {t.motionsTitle}
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MOTION_PRESETS.map((m) => {
                  const copy = t.motions[m.id];
                  const active = activeMotionId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onTriggerMotion(m.id)}
                      className={`rounded-xl border py-1.5 px-1.5 text-center transition cursor-pointer ${
                        active
                          ? 'mx-chip-cyan'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-champagne)]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{copy.label}</div>
                      <div className="text-[9px] text-[var(--mx-text-muted)] truncate">{copy.sub}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Showreel Sequencer Cues */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                    {t.directorShowreels}
                  </h3>
                </div>
                {activeShowreelId && (
                  <button
                    type="button"
                    onClick={onStopShowreel}
                    className="text-[10px] font-semibold text-rose-400 hover:underline cursor-pointer"
                  >
                    {t.directorStopReel}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SHOWREEL_PRESETS.map((reel) => {
                  const running = activeShowreelId === reel.id;
                  return (
                    <button
                      key={reel.id}
                      type="button"
                      onClick={() => (running ? onStopShowreel() : onRunShowreel(reel.id))}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        running
                          ? 'mx-chip-cyan'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-champagne)]'
                      }`}
                    >
                      {running ? (
                        <Square className="w-3 h-3 fill-current shrink-0" />
                      ) : (
                        <Play className="w-3 h-3 fill-current shrink-0 text-[var(--mx-champagne)]" />
                      )}
                      <span className="truncate">{t.showreels[reel.id] || reel.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* AIUEO VBridger Vowel Bar */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.vowelsTitle}
              </h3>
              <div className="grid grid-cols-6 gap-1">
                {VOWEL_PRESETS.map((v) => {
                  const active = activeVowel === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVowel(v.id)}
                      className={`rounded-lg border py-1.5 text-center transition cursor-pointer ${
                        active
                          ? 'mx-btn-pearl border-transparent'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="text-xs font-bold leading-none">{t.vowels[v.id]}</div>
                      <div className="text-[9px] opacity-70 mt-0.5">{v.kana}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: FINE PARAMETERS (SCULPT) */}
        {activeTab === 'params' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.paramGroupHead}
              </div>
              <button
                type="button"
                onClick={onResetParams}
                className="inline-flex items-center gap-1 text-[10.5px] text-[var(--mx-champagne)] hover:underline cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                {t.resetAll}
              </button>
            </div>
            <div className="text-[10px] text-[var(--mx-text-faint)] -mt-2.5">{t.doubleClickResetHint}</div>
            <div className="space-y-2.5">
              <SliderRow label={t.paramAngleX} value={params.angleX} defaultValue={DEFAULT_RIG_PARAMS.angleX} min={-30} max={30} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('angleX', v)} />
              <SliderRow label={t.paramAngleY} value={params.angleY} defaultValue={DEFAULT_RIG_PARAMS.angleY} min={-30} max={30} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('angleY', v)} />
              <SliderRow label={t.paramAngleZ} value={params.angleZ} defaultValue={DEFAULT_RIG_PARAMS.angleZ} min={-30} max={30} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('angleZ', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">{t.paramGroupEyes}</div>
              <SliderRow label={t.paramEyeLOpen} value={params.eyeLOpen} defaultValue={DEFAULT_RIG_PARAMS.eyeLOpen} min={0} max={1.25} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeLOpen', v)} />
              <SliderRow label={t.paramEyeROpen} value={params.eyeROpen} defaultValue={DEFAULT_RIG_PARAMS.eyeROpen} min={0} max={1.25} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeROpen', v)} />
              <SliderRow label={t.paramEyeLSmile} value={params.eyeLSmile} defaultValue={DEFAULT_RIG_PARAMS.eyeLSmile} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeLSmile', v)} />
              <SliderRow label={t.paramEyeRSmile} value={params.eyeRSmile} defaultValue={DEFAULT_RIG_PARAMS.eyeRSmile} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeRSmile', v)} />
              <SliderRow label={t.paramEyeBallX} value={params.eyeBallX} defaultValue={DEFAULT_RIG_PARAMS.eyeBallX} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeBallX', v)} />
              <SliderRow label={t.paramEyeBallY} value={params.eyeBallY} defaultValue={DEFAULT_RIG_PARAMS.eyeBallY} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeBallY', v)} />
              <SliderRow label={t.paramEyeStarry} value={params.eyeStarry} defaultValue={DEFAULT_RIG_PARAMS.eyeStarry} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeStarry', v)} />
              <SliderRow label={t.paramBrowY} value={params.browY} defaultValue={DEFAULT_RIG_PARAMS.browY} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('browY', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">{t.paramGroupMouth}</div>
              <SliderRow label={t.paramMouthOpenY} value={params.mouthOpenY} defaultValue={DEFAULT_RIG_PARAMS.mouthOpenY} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('mouthOpenY', v)} />
              <SliderRow label={t.paramMouthForm} value={params.mouthForm} defaultValue={DEFAULT_RIG_PARAMS.mouthForm} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('mouthForm', v)} />
              <SliderRow label={t.paramMouthFunnel} value={params.mouthFunnel} defaultValue={DEFAULT_RIG_PARAMS.mouthFunnel} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('mouthFunnel', v)} />
              <SliderRow label={t.paramMouthPucker} value={params.mouthPucker} defaultValue={DEFAULT_RIG_PARAMS.mouthPucker} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('mouthPucker', v)} />
              <SliderRow label={t.paramCheekPuff} value={params.cheekPuff} defaultValue={DEFAULT_RIG_PARAMS.cheekPuff} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('cheekPuff', v)} />
              <SliderRow label={t.paramCheekBlush} value={params.cheekBlush} defaultValue={DEFAULT_RIG_PARAMS.cheekBlush} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('cheekBlush', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">{t.paramGroupBody}</div>
              <SliderRow label={t.paramBodyAngleX} value={params.bodyAngleX} defaultValue={DEFAULT_RIG_PARAMS.bodyAngleX} min={-15} max={15} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('bodyAngleX', v)} />
              <SliderRow label={t.paramBodyAngleY} value={params.bodyAngleY} defaultValue={DEFAULT_RIG_PARAMS.bodyAngleY} min={-10} max={10} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('bodyAngleY', v)} />
              <SliderRow label={t.paramBodyAngleZ} value={params.bodyAngleZ} defaultValue={DEFAULT_RIG_PARAMS.bodyAngleZ} min={-12} max={12} step={0.5} unit="°" resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('bodyAngleZ', v)} />
              <SliderRow label={t.paramArmL} value={params.armL} defaultValue={DEFAULT_RIG_PARAMS.armL} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('armL', v)} />
              <SliderRow label={t.paramArmR} value={params.armR} defaultValue={DEFAULT_RIG_PARAMS.armR} min={-1} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('armR', v)} />
            </div>
          </div>
        )}

        {/* TAB 3: MODULAR DRESS-UP & ARM POSES */}
        {activeTab === 'wardrobe' && (
          <div className="space-y-4">
            {!model.wardrobe ? (
              <div className="rounded-2xl border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)]/50 p-5 text-center space-y-3">
                <Sparkles className="w-6 h-6 mx-auto text-[var(--mx-champagne)]" />
                <div className="text-xs font-bold">{t.wardrobeEmptyTitle}</div>
                <p className="text-[11px] text-[var(--mx-text-muted)] leading-relaxed">
                  {t.wardrobeEmptyDesc}
                </p>
                <button
                  type="button"
                  onClick={onSwitchToSerena}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl mx-btn-pearl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Shirt className="w-3.5 h-3.5" />
                  <span>{t.wardrobeSwitchSerenaBtn}</span>
                </button>
              </div>
            ) : (
              <>
                {model.wardrobe.armPoses && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                        {t.armPose}
                      </h3>
                      {armPoseBlockedByCoat && (
                        <span className="text-[10px] text-amber-400 font-medium">
                          {t.armPoseLockedByCoat}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {model.wardrobe.armPoses.map((pose) => {
                        const active = effectiveArmPose === pose;
                        return (
                          <button
                            key={pose}
                            type="button"
                            disabled={armPoseBlockedByCoat && pose !== 'default'}
                            onClick={() => onSelectArmPose(pose)}
                            className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
                              active
                                ? 'mx-btn-pearl border-transparent'
                                : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                            }`}
                          >
                            {t.armPoses[pose]}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {model.wardrobe.slots.map((slot) => {
                  const items = model.wardrobe!.items.filter((it) => it.slot === slot);
                  const currentId = wardrobeState.equipped[slot];
                  return (
                    <section key={slot} className="space-y-1.5 pt-2 border-t border-[var(--mx-border)]">
                      <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">
                        {t.wardrobeSlots[slot]}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item) => {
                          const active = currentId === item.id;
                          const label = isZh ? item.name : (item.nameEn || item.name);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onEquipWardrobe(slot, item.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                                active
                                  ? 'mx-chip-active font-semibold'
                                  : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                              }`}
                            >
                              {item.swatch && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: item.swatch }}
                                />
                              )}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* TAB 4: STAGE LIGHTING, BACKDROPS & PHYSICS3 */}
        {activeTab === 'physics' && (
          <div className="space-y-4">
            {/* Studio Lighting */}
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                <Sun className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                <span>{t.lightingLabel}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LIGHTING_OPTIONS.map((opt) => {
                  const active = activeLighting === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSettingsChange({ lighting: opt.id })}
                      className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'mx-chip-active'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                        style={{ background: opt.swatch }}
                      />
                      <span className="truncate">{t.lightingPresets[opt.id]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Stage Backdrops */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.stageBackdropTitle}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {backdrops.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onSettingsChange({ background: bg.id })}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      settings.background === bg.id
                        ? 'mx-btn-pearl border-transparent'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Physics & Life Toggles */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              {[
                { key: 'physicsEnabled', label: t.physicsEnable },
                { key: 'autoBlink', label: t.autoBlink },
                { key: 'autoBreath', label: t.autoBreath },
                { key: 'animePassesEnabled', label: t.animePasses },
                { key: 'showDirectorFrame', label: t.directorFrameToggle },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-2 text-xs cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean((settings as any)[item.key])}
                    onChange={(e) => onSettingsChange({ [item.key]: e.target.checked })}
                    className="mx-check w-4 h-4"
                  />
                </label>
              ))}
            </section>

            <section className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <SliderRow label={t.physicsStrength} value={params.physicsStrength} defaultValue={DEFAULT_RIG_PARAMS.physicsStrength} min={0} max={2} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('physicsStrength', v)} />
              <SliderRow label={t.hairPhysics} value={params.hairPhysics} defaultValue={DEFAULT_RIG_PARAMS.hairPhysics} min={0} max={1.5} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('hairPhysics', v)} />
              <SliderRow label={t.eyeJellyIntensity} value={params.eyeJellyIntensity} defaultValue={DEFAULT_RIG_PARAMS.eyeJellyIntensity} min={0} max={2} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('eyeJellyIntensity', v)} />
              <SliderRow label={t.bustPhysics} value={params.bustPhysics} defaultValue={DEFAULT_RIG_PARAMS.bustPhysics} min={0} max={1} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('bustPhysics', v)} />
              <SliderRow label={t.ambientWind} value={params.wind} defaultValue={DEFAULT_RIG_PARAMS.wind} min={0} max={2} resetHint={t.doubleClickResetHint} onChange={(v) => onParamChange('wind', v)} />
            </section>
          </div>
        )}

        {/* TAB 5: RIG CALIBRATION & OFFLINE ARKIT 52 TRACKING */}
        {activeTab === 'rig' && (
          <div className="space-y-4">
            <section className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.rigDebugTitle}
              </div>
              <button
                type="button"
                onClick={() => onSettingsChange({ editLandmarks: !settings.editLandmarks })}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  settings.editLandmarks
                    ? 'mx-btn-pearl border-transparent'
                    : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                {t.calibrateAnchors}
              </button>
              <button
                type="button"
                onClick={() => onSettingsChange({ showMesh: !settings.showMesh })}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  settings.showMesh
                    ? 'mx-chip-active'
                    : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                {t.showMesh}
              </button>
            </section>

            {/* Offline MediaPipe ARKit 52 Webcam Settings */}
            <section className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mx-text-muted)]">
                  <Camera className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                  {t.webcamConsoleTitle}
                </div>
                {telemetry?.active && (
                  <span className="text-[10px] font-mono-num text-emerald-400">
                    {telemetry.faceDetected ? `${telemetry.fps} FPS` : t.webcamSearching}
                  </span>
                )}
              </div>

              {webcamError && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-[11px] text-rose-400">
                  {webcamError}
                </div>
              )}

              <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-2 text-xs cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                  {t.privacyMode}
                </span>
                <input
                  type="checkbox"
                  checked={trackingConfig.privacyMode}
                  onChange={(e) => onTrackingConfigChange({ privacyMode: e.target.checked })}
                  className="mx-check"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-2 text-xs cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-pink-400" />
                  {t.micLipSync}
                </span>
                <input
                  type="checkbox"
                  checked={trackingConfig.audioLipSync}
                  onChange={(e) => onTrackingConfigChange({ audioLipSync: e.target.checked })}
                  className="mx-check"
                />
              </label>

              <SliderRow
                label={t.oneEuroSmoothing}
                value={trackingConfig.smoothing}
                min={0.1}
                max={0.95}
                onChange={(v) => onTrackingConfigChange({ smoothing: v })}
              />

              <button
                type="button"
                onClick={onCalibrateNeutral}
                className="w-full rounded-xl mx-btn-ghost py-2 text-xs font-medium cursor-pointer"
              >
                {t.calibrateNeutral}
              </button>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
