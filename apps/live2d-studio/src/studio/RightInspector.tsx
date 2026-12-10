import React, { useEffect, useState } from 'react';
import {
  Camera,
  Clapperboard,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal2,
  Grid3X3,
  Loader2,
  Mic,
  MonitorPlay,
  Palette,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Shirt,
  Sliders,
  Smile,
  Sparkles,
  Square,
  Sun,
  Timer,
  Trash2,
  Upload,
  Wand2,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_HSL_TINT,
  DEFAULT_RIG_PARAMS,
  EXPRESSION_PRESETS,
  MOTION_PRESETS,
  SHOWREEL_PRESETS,
  UNIVERSAL_COLOR_PRESETS,
  VIRTUAL_ROOM_PRESETS,
  VOWEL_PRESETS,
  type ArmPoseId,
  type AvatarModel,
  type CustomStageProp,
  type ExpressionGroup,
  type ExpressionId,
  type FaceTrackingConfig,
  type HslTint,
  type MotionId,
  type PropPinTarget,
  type RecolorChannelId,
  type RecolorMap,
  type RigParams,
  type SavedLook,
  type StageAspectGuide,
  type StageBackground,
  type StageLighting,
  type TrackingPresetId,
  type TrackingTelemetry,
  type ViewerSettings,
  type VowelId,
  type WardrobeSlotId,
  type WardrobeState,
} from '@mixel/live2d-engine';
import {
  listTrackingDevices,
  TRACKING_PRESETS,
  type TrackingDeviceOption,
} from '@mixel/live2d-tracker';
import type { LocaleId, StudioStrings } from '../i18n/translations';
import {
  BUILTIN_STREAMER_PROPS,
  createPropFromTemplate,
} from './CustomPropsOverlay';
import { AudioMixerSection } from './AudioMixerSection';
import { VoiceDirectorSection } from './VoiceDirectorSection';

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
  onToggleWebcamMode: () => void;
  onOpenObsPopout: (aspect: '16:9' | '9:16', bg: 'chroma' | 'ink' | 'scene') => void;
  onEquipWardrobe: (slot: WardrobeSlotId, itemId: string) => void;
  onSelectArmPose: (pose: ArmPoseId) => void;
  onSwitchToSerena: () => void;
  // V2 Universal Lookbook, Custom Anchor Props & AI Outfit Swap
  savedLooks: SavedLook[];
  customProps: CustomStageProp[];
  selectedPropId: string | null;
  aiWardrobeBusy: boolean;
  onChangeRecolorChannel: (channel: RecolorChannelId, tint: HslTint) => void;
  onApplyRecolorMap: (recolor: RecolorMap) => void;
  onSaveCurrentLook: (name: string) => void;
  onApplySavedLook: (look: SavedLook) => void;
  onDeleteSavedLook: (id: string) => void;
  onAddCustomProp: (prop: CustomStageProp) => void;
  onSelectProp: (id: string | null) => void;
  onUpdateProp: (id: string, patch: Partial<CustomStageProp>) => void;
  onRemoveProp: (id: string) => void;
  onGenerateAiWardrobe: (
    slot: Extract<WardrobeSlotId, 'dress' | 'coat' | 'headwear' | 'hair'>,
    prompt: string,
    label: string
  ) => Promise<void>;
  // V3 Custom Image / MP4 Backdrop upload
  hasCustomBgMedia: boolean;
  onUploadCustomBgMedia: (media: { url: string; kind: 'image' | 'video' }) => void;
  onPlayIntro?: () => void;
  onShowDialogue?: (dialogue: { jaText: string; subtitle?: string } | null) => void;
  onToast?: (msg: string) => void;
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
  onToggleWebcamMode,
  onOpenObsPopout,
  onEquipWardrobe,
  onSelectArmPose,
  onSwitchToSerena,
  savedLooks,
  customProps,
  selectedPropId,
  aiWardrobeBusy,
  onChangeRecolorChannel,
  onApplyRecolorMap,
  onSaveCurrentLook,
  onApplySavedLook,
  onDeleteSavedLook,
  onAddCustomProp,
  onSelectProp,
  onUpdateProp,
  onRemoveProp,
  onGenerateAiWardrobe,
  hasCustomBgMedia,
  onUploadCustomBgMedia,
  onPlayIntro,
  onShowDialogue,
  onToast,
}) => {
  const [exprFilter, setExprFilter] = useState<'all' | ExpressionGroup>('all');
  const [recolorChannel, setRecolorChannel] = useState<RecolorChannelId>('hair');
  const [aiSlot, setAiSlot] = useState<Extract<WardrobeSlotId, 'dress' | 'coat' | 'headwear' | 'hair'>>('dress');
  const [aiPrompt, setAiPrompt] = useState('');
  const [devices, setDevices] = useState<{
    cameras: TrackingDeviceOption[];
    microphones: TrackingDeviceOption[];
  }>({ cameras: [], microphones: [] });
  const [obsBg, setObsBg] = useState<'chroma' | 'ink' | 'scene'>('chroma');
  const propUploadRef = React.useRef<HTMLInputElement>(null);
  const bgUploadRef = React.useRef<HTMLInputElement>(null);

  const refreshDevices = () => {
    void listTrackingDevices().then((d) => setDevices(d));
  };

  useEffect(() => {
    if (activeTab === 'rig') {
      refreshDevices();
    }
  }, [activeTab, settings.trackingMode, trackingConfig.audioLipSync]);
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

            {/* Phase A1/A2: Voice TTS & Emotion Script Director */}
            <VoiceDirectorSection
              t={t}
              locale={locale}
              activeModelId={model.id}
              onSelectExpression={onSelectExpression}
              onTriggerMotion={onTriggerMotion}
              onPlayIntro={onPlayIntro}
              onShowDialogue={onShowDialogue}
              onToast={onToast}
            />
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

        {/* TAB 3: DESIGNER VISUAL WARDROBE, LIVE RECOLOR, CUSTOM PINNED PROPS & AI OUTFIT SWAP */}
        {activeTab === 'wardrobe' && (() => {
          const activeTint = wardrobeState.recolor?.[recolorChannel] || DEFAULT_HSL_TINT;
          const selectedProp = customProps.find((p) => p.id === selectedPropId) || null;
          const AI_CHIPS = [
            { label: 'Cyber Hoodie', slot: 'dress' as const, prompt: 'Cyberpunk black & neon cyan tech hoodie with glowing zipper trim' },
            { label: 'Cozy Knit', slot: 'dress' as const, prompt: 'Cozy cream oversized winter knit sweater with pastel ribbon' },
            { label: 'Gothic Maid', slot: 'dress' as const, prompt: 'Frilly gothic black and white maid dress with lace apron' },
            { label: 'Fox Ears', slot: 'headwear' as const, prompt: 'Fluffy white fox animal ears with cherry blossom hair ribbons' },
          ];
          return (
            <div className="space-y-4">
              {/* 0. Instant Designer Wardrobe Showcase (Mixel-Chan 2.0 6-Style Couture + Serena Lite 9-Slot) */}
              {model.wardrobe ? (
                <div className="space-y-3 pb-3 border-b border-[var(--mx-border)]">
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
                    const hasVisualCards = items.some((it) => Boolean(it.previewUrl));
                    return (
                      <section key={slot} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                            <Shirt className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                            <span>{t.wardrobeSlots[slot]}</span>
                          </div>
                          {slot === 'dress' && items.some((it) => it.recommendedRoom) && (
                            <span className="text-[9.5px] text-[var(--mx-cyan)] font-medium">
                              {isZh ? '点击即换 · 联动 3D 场景光效' : 'Instant swap · Syncs 3D room'}
                            </span>
                          )}
                        </div>
                        {hasVisualCards ? (
                          <div className="grid grid-cols-2 gap-2">
                            {items.map((item) => {
                              const active = currentId === item.id;
                              const label = isZh ? item.name : item.nameEn || item.name;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    onEquipWardrobe(slot, item.id);
                                    if (item.recommendedRoom) {
                                      onSettingsChange({
                                        background: 'room3d',
                                        virtualRoom: item.recommendedRoom,
                                      });
                                    }
                                  }}
                                  className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition cursor-pointer ${
                                    active
                                      ? 'border-[var(--mx-cyan)] ring-1 ring-[var(--mx-cyan)]/50 bg-[var(--mx-surface-raised)]'
                                      : 'border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/80 hover:border-[var(--mx-champagne)]/70'
                                  }`}
                                >
                                  <div className="relative h-24 w-full overflow-hidden bg-gradient-to-b from-[#171c2d] to-[#0b0e18] flex items-center justify-center p-1">
                                    {item.previewUrl ? (
                                      <img
                                        src={item.previewUrl}
                                        alt={label}
                                        loading="lazy"
                                        className="h-full w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                                      />
                                    ) : (
                                      <span
                                        className="w-8 h-8 rounded-full border border-white/20"
                                        style={{ backgroundColor: item.swatch || '#334155' }}
                                      />
                                    )}
                                    {active && (
                                      <span className="absolute top-1.5 right-1.5 rounded-full bg-[var(--mx-cyan)] px-1.5 py-0.5 text-[9px] font-bold text-[#071018]">
                                        ON
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[var(--mx-surface-raised)]/95 border-t border-[var(--mx-border)]">
                                    {item.swatch && (
                                      <span
                                        className="w-2 h-2 rounded-full border border-white/20 shrink-0"
                                        style={{ backgroundColor: item.swatch }}
                                      />
                                    )}
                                    <span className="truncate text-[10.5px] font-semibold text-[var(--mx-text)]">
                                      {label}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {items.map((item) => {
                              const active = currentId === item.id;
                              const label = isZh ? item.name : item.nameEn || item.name;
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
                        )}
                      </section>
                    );
                  })}

                  {model.id !== 'preset-serena-lite' && (
                    <div className="rounded-xl border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)]/40 p-2.5 flex items-center justify-between gap-2">
                      <span className="text-[10.5px] text-[var(--mx-text-muted)]">
                        {isZh ? '体验 9 槽位御姐换装示范' : 'Try 9-slot Onee-San dress-up'}
                      </span>
                      <button
                        type="button"
                        onClick={onSwitchToSerena}
                        className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer shrink-0"
                      >
                        <Shirt className="w-3 h-3" />
                        <span>{t.wardrobeSwitchSerenaBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)]/40 p-3 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-[var(--mx-text-muted)]">
                    9-slot dress-up showcase
                  </span>
                  <button
                    type="button"
                    onClick={onSwitchToSerena}
                    className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer shrink-0"
                  >
                    <Shirt className="w-3 h-3" />
                    <span>{t.wardrobeSwitchSerenaBtn}</span>
                  </button>
                </div>
              )}

              {/* 1. Universal GPU Live Recolor & Heterochromia Studio (Works on 100% of Characters!) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                    <Palette className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                    <span>{t.recolorStudioTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyRecolorMap({})}
                    className="text-[10.5px] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>{t.recolorReset}</span>
                  </button>
                </div>

                {/* 6 One-Click Studio Color Palettes */}
                <div className="grid grid-cols-3 gap-1.5">
                  {UNIVERSAL_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyRecolorMap(preset.recolor)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-champagne)] px-2 py-1.5 text-[10.5px] font-medium transition cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                        style={{ background: preset.swatch }}
                      />
                      <span className="truncate">{isZh ? preset.nameZh : preset.nameEn}</span>
                    </button>
                  ))}
                </div>

                {/* 5 Semantic Channels (Hair / Left Eye / Right Eye Heterochromia / Outfit / Accents) */}
                <div className="grid grid-cols-5 gap-0.5 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
                  {(['hair', 'eyeL', 'eyeR', 'outfit', 'accent'] as RecolorChannelId[]).map((ch) => {
                    const active = recolorChannel === ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setRecolorChannel(ch)}
                        className={`rounded-lg py-1 text-[10px] font-semibold transition cursor-pointer truncate px-1 ${
                          active
                            ? 'mx-chip-active border'
                            : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                        }`}
                      >
                        {t.recolorChannels[ch]}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-2">
                  <SliderRow
                    label={t.recolorHue}
                    value={activeTint.hueShift}
                    defaultValue={0}
                    min={-180}
                    max={180}
                    step={1}
                    unit="°"
                    resetHint={t.doubleClickResetHint}
                    onChange={(v) =>
                      onChangeRecolorChannel(recolorChannel, { ...activeTint, hueShift: v })
                    }
                  />
                  <SliderRow
                    label={t.recolorSat}
                    value={activeTint.satScale}
                    defaultValue={1}
                    min={0}
                    max={2}
                    step={0.02}
                    resetHint={t.doubleClickResetHint}
                    onChange={(v) =>
                      onChangeRecolorChannel(recolorChannel, { ...activeTint, satScale: v })
                    }
                  />
                  <SliderRow
                    label={t.recolorLum}
                    value={activeTint.lumScale}
                    defaultValue={1}
                    min={0.5}
                    max={1.5}
                    step={0.02}
                    resetHint={t.doubleClickResetHint}
                    onChange={(v) =>
                      onChangeRecolorChannel(recolorChannel, { ...activeTint, lumScale: v })
                    }
                  />
                </div>

                {/* Saved Looks Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold text-[var(--mx-text-muted)]">
                      {t.savedLooksTitle} ({savedLooks.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onSaveCurrentLook(`Look #${savedLooks.length + 1}`)}
                      className="inline-flex items-center gap-1 rounded-lg mx-chip-cyan px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                    >
                      <Save className="w-2.5 h-2.5" />
                      <span>{t.saveLookBtn}</span>
                    </button>
                  </div>
                  {savedLooks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {savedLooks.map((look) => (
                        <div
                          key={look.id}
                          className="inline-flex items-center rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => onApplySavedLook(look)}
                            className="px-2 py-1 text-[10.5px] font-medium hover:text-[var(--mx-champagne)] cursor-pointer"
                          >
                            {look.name}
                          </button>
                          <button
                            type="button"
                            aria-label="Delete look"
                            onClick={() => onDeleteSavedLook(look.id)}
                            className="px-1.5 py-1 text-[var(--mx-text-faint)] hover:text-rose-400 border-l border-[var(--mx-border)] cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* 2. Streamer Props & Custom Drag-to-Pin PNG/GIF System */}
              <section className="space-y-2.5 pt-3 border-t border-[var(--mx-border)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                    <Pin className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                    <span>{t.customPropsTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => propUploadRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2 py-1 text-[10px] font-semibold cursor-pointer"
                  >
                    <Upload className="w-2.5 h-2.5" />
                    <span>{t.customPropsUploadBtn}</span>
                  </button>
                  <input
                    ref={propUploadRef}
                    type="file"
                    accept="image/png,image/webp,image/gif,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        onAddCustomProp({
                          id: `custom_prop_${Date.now().toString(36)}`,
                          name: file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Custom Prop',
                          imageUrl: String(reader.result),
                          pinTo: 'head_top',
                          offsetX: 0,
                          offsetY: -0.1,
                          scale: 0.72,
                          rotationDeg: 0,
                          flipX: false,
                          visible: true,
                          opacity: 1,
                        });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </div>

                {/* 6 Built-in VTuber Streamer Props */}
                <div className="grid grid-cols-2 gap-1.5">
                  {BUILTIN_STREAMER_PROPS.map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => onAddCustomProp(createPropFromTemplate(tpl))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-cyan)] px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer"
                    >
                      <span className="text-xs leading-none">{tpl.badge}</span>
                      <span className="truncate">{isZh ? tpl.nameZh : tpl.nameEn}</span>
                      <Plus className="w-2.5 h-2.5 ml-auto opacity-50 shrink-0" />
                    </button>
                  ))}
                </div>

                {/* Active Stage Props List & Selected Prop Transform Inspector */}
                {customProps.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-[var(--mx-text-faint)]">{t.customPropsDragHint}</p>
                    <div className="space-y-1">
                      {customProps.map((prop) => {
                        const sel = prop.id === selectedPropId;
                        return (
                          <div
                            key={prop.id}
                            className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] ${
                              sel
                                ? 'mx-chip-cyan'
                                : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectProp(sel ? null : prop.id)}
                              className="flex-1 text-left font-medium truncate cursor-pointer"
                            >
                              {prop.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateProp(prop.id, { visible: !prop.visible })}
                              className="p-1 text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] cursor-pointer"
                              aria-label="Toggle visibility"
                            >
                              {prop.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-50" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveProp(prop.id)}
                              className="p-1 text-[var(--mx-text-muted)] hover:text-rose-400 cursor-pointer"
                              aria-label="Remove prop"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {selectedProp && (
                      <div className="rounded-xl border border-[rgba(69,224,200,0.3)] bg-[var(--mx-bg-soft)] p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-semibold text-[var(--mx-cyan)] truncate">
                            {selectedProp.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateProp(selectedProp.id, { flipX: !selectedProp.flipX })}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                              selectedProp.flipX
                                ? 'mx-chip-active'
                                : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                            }`}
                          >
                            <FlipHorizontal2 className="w-3 h-3" />
                            <span>{t.customPropsFlip}</span>
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10px] text-[var(--mx-text-muted)]">{t.customPropsPinLabel}</div>
                          <select
                            aria-label={t.customPropsPinLabel}
                            value={selectedProp.pinTo}
                            onChange={(e) => {
                              const nextPin = e.target.value as PropPinTarget;
                              onUpdateProp(selectedProp.id, {
                                pinTo: nextPin,
                                offsetX: nextPin === 'stage' ? 0.5 : 0,
                                offsetY: nextPin === 'stage' ? 0.78 : -0.1,
                                scale: nextPin === 'stage' ? 0.28 : 0.78,
                              });
                            }}
                            className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2 py-1 text-[11px] text-[var(--mx-text)]"
                          >
                            {(['head_top', 'temple_l', 'temple_r', 'eyes', 'body', 'stage'] as PropPinTarget[]).map(
                              (pin) => (
                                <option key={pin} value={pin}>
                                  {t.customPropsPinTargets[pin]}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <SliderRow
                          label={t.customPropsScale}
                          value={selectedProp.scale}
                          defaultValue={0.75}
                          min={0.12}
                          max={2.4}
                          step={0.02}
                          resetHint={t.doubleClickResetHint}
                          onChange={(v) => onUpdateProp(selectedProp.id, { scale: v })}
                        />
                        <SliderRow
                          label={t.customPropsRotate}
                          value={selectedProp.rotationDeg}
                          defaultValue={0}
                          min={-180}
                          max={180}
                          step={1}
                          unit="°"
                          resetHint={t.doubleClickResetHint}
                          onChange={(v) => onUpdateProp(selectedProp.id, { rotationDeg: v })}
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 3. AI 1-Click New Outfit / Headwear Swap (Nano Banana 3 · Mixel Credits / BYOK) */}
              <section className="space-y-2.5 pt-3 border-t border-[var(--mx-border)]">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                  <Wand2 className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <span>{t.aiWardrobeTitle}</span>
                </div>
                <p className="text-[10.5px] leading-relaxed text-[var(--mx-text-muted)]">
                  {t.aiWardrobeDesc}
                </p>
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
                  {(['dress', 'coat', 'headwear', 'hair'] as const).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setAiSlot(slot)}
                      className={`rounded-lg py-1 text-[10px] font-semibold transition cursor-pointer ${
                        aiSlot === slot
                          ? 'mx-chip-active border'
                          : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                      }`}
                    >
                      {t.wardrobeSlots[slot]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {AI_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setAiSlot(chip.slot);
                        setAiPrompt(chip.prompt);
                      }}
                      className="rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-champagne)] px-2 py-0.5 text-[10px] text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={t.aiWardrobePromptPlaceholder}
                  className="w-full rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2.5 py-2 text-[11px] text-[var(--mx-text)] placeholder:text-[var(--mx-text-faint)] resize-none"
                />
                <button
                  type="button"
                  disabled={aiWardrobeBusy || !aiPrompt.trim()}
                  onClick={() => {
                    const label = aiPrompt.trim().split(/[,，.。\n]/)[0].slice(0, 18) || 'AI Outfit';
                    void onGenerateAiWardrobe(aiSlot, aiPrompt.trim(), label);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl mx-btn-pearl py-2 px-3 text-xs font-semibold cursor-pointer disabled:opacity-45"
                >
                  {aiWardrobeBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{aiWardrobeBusy ? t.aiWardrobeBusy : t.aiWardrobeGenerateBtn}</span>
                </button>
              </section>
            </div>
          );
        })()}

        {/* TAB 4: V3 VIRTUAL 3D STREAMING ROOMS, STAGE LIGHTING & PHYSICS3 */}
        {activeTab === 'physics' && (
          <div className="space-y-4">
            {/* V3 Virtual 3D Streaming Rooms */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                  <MonitorPlay className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                  <span>{t.virtualRoomsTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => bgUploadRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg mx-btn-ghost px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                >
                  <Upload className="w-2.5 h-2.5" />
                  <span>{t.customBgUploadBtn}</span>
                </button>
                <input
                  ref={bgUploadRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    const kind = f.type.startsWith('video/') ? 'video' : 'image';
                    const url = URL.createObjectURL(f);
                    onUploadCustomBgMedia({ url, kind });
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {VIRTUAL_ROOM_PRESETS.map((room) => {
                  const active =
                    settings.background === 'room3d' &&
                    (settings.virtualRoom || 'cyber_desk') === room.id;
                  const label =
                    locale === 'ja'
                      ? room.nameJa
                      : locale === 'ko'
                      ? room.nameKo
                      : isZh
                      ? room.nameZh
                      : room.nameEn;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() =>
                        onSettingsChange({
                          background: 'room3d',
                          virtualRoom: room.id,
                        })
                      }
                      className={`group relative aspect-[16/10] w-full overflow-hidden rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'border-[var(--mx-cyan)] ring-1 ring-[var(--mx-cyan)]/55 shadow-[0_0_16px_rgba(69,224,200,0.22)]'
                          : 'border-[var(--mx-border)] hover:border-[var(--mx-champagne)]/75'
                      }`}
                    >
                      <img
                        src={room.backdropUrl}
                        alt={label}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/20 to-transparent" />
                      {active && (
                        <span className="absolute top-1.5 right-1.5 rounded-full bg-[var(--mx-cyan)] px-1.5 py-0.5 text-[8.5px] font-bold text-[#071018]">
                          3D
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                          style={{ background: room.swatch }}
                        />
                        <span className="truncate text-[10.5px] font-semibold text-white drop-shadow">
                          {label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSettingsChange({ background: 'scene' })}
                  className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
                    settings.background === 'scene'
                      ? 'mx-chip-active'
                      : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                    style={{ background: 'linear-gradient(135deg,#292524,#b45309,#fef08a)' }}
                  />
                  <span className="truncate">{t.stageBackdrops.scene}</span>
                </button>
                {hasCustomBgMedia && (
                  <button
                    type="button"
                    onClick={() => onSettingsChange({ background: 'custom' })}
                    className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
                      settings.background === 'custom'
                        ? 'mx-chip-active'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                      style={{ background: 'linear-gradient(135deg,#10b981,#06b6d4)' }}
                    />
                    <span className="truncate">{t.stageBackdrops.custom}</span>
                  </button>
                )}
              </div>

              {/* Foreground Desk Toggle + 2D x 3D Rim Light Harmonization + Bokeh Blur */}
              <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-2 text-xs cursor-pointer">
                <span>{t.foregroundDeskToggle}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.showForegroundDesk)}
                  onChange={(e) => onSettingsChange({ showForegroundDesk: e.target.checked })}
                  className="mx-check w-4 h-4"
                />
              </label>

              <div className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)]/70 p-2.5 space-y-2">
                <SliderRow
                  label={t.roomLightBlendLabel}
                  value={settings.roomLightBlend ?? 0.72}
                  defaultValue={0.72}
                  min={0}
                  max={1.2}
                  step={0.02}
                  resetHint={t.doubleClickResetHint}
                  onChange={(v) => onSettingsChange({ roomLightBlend: v })}
                />
                <SliderRow
                  label={t.bgBlurLabel}
                  value={settings.bgBlur ?? 0}
                  defaultValue={0}
                  min={0}
                  max={18}
                  step={0.5}
                  unit="px"
                  resetHint={t.doubleClickResetHint}
                  onChange={(v) => onSettingsChange({ bgBlur: v })}
                />
              </div>
            </section>

            {/* Phase A1: Studio BGM & Procedural Ambience Mixer */}
            <AudioMixerSection t={t} locale={locale} />

            {/* Clean Studio & OBS Key Backdrops */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.stageBackdropTitle}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {backdrops.filter((b) => b.id !== 'scene').map((bg) => (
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

            {/* Studio Lighting */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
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

            {/* Physics & Life Toggles */}
            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              {[
                { key: 'hipWaveEnabled', label: t.hipWaveToggle },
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
              {settings.hipWaveEnabled && (
                <>
                  <SliderRow
                    label={t.hipWaveAmp}
                    value={settings.hipWaveAmp ?? 0.85}
                    defaultValue={0.85}
                    min={0.2}
                    max={1.6}
                    resetHint={t.doubleClickResetHint}
                    onChange={(v) => onSettingsChange({ hipWaveAmp: v })}
                  />
                  <SliderRow
                    label={t.hipWaveSpeed}
                    value={settings.hipWaveSpeed ?? 1.15}
                    defaultValue={1.15}
                    min={0.4}
                    max={2.2}
                    resetHint={t.doubleClickResetHint}
                    onChange={(v) => onSettingsChange({ hipWaveSpeed: v })}
                  />
                </>
              )}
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

            {/* Pro VTuber Offline MediaPipe ARKit 52 Webcam & Hybrid Mic Console */}
            <section className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--mx-text-muted)]">
                  <Camera className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                  <span>{t.webcamConsoleTitle}</span>
                </div>
                {telemetry?.active && (
                  <span
                    className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded-full ${
                      telemetry.isAfk
                        ? 'bg-amber-500/15 text-amber-300'
                        : telemetry.faceDetected
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/15 text-[var(--mx-text-muted)]'
                    }`}
                  >
                    {telemetry.isAfk
                      ? t.vtuberAfkBadge
                      : telemetry.faceDetected
                      ? `${telemetry.fps} FPS${telemetry.activeVowel && telemetry.activeVowel !== 'REST' ? ` · ${telemetry.activeVowel}` : ''}`
                      : t.webcamSearching}
                  </span>
                )}
              </div>

              {/* Primary Start / Stop Webcam Tracking CTA */}
              <button
                type="button"
                onClick={onToggleWebcamMode}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-semibold transition cursor-pointer ${
                  settings.trackingMode === 'webcam'
                    ? 'bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                    : 'mx-btn-pearl border border-transparent'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{settings.trackingMode === 'webcam' ? t.vtuberStopCam : t.vtuberStartCam}</span>
              </button>

              {/* Live 6DoF Telemetry Pill Bar */}
              {telemetry?.active && telemetry.faceDetected && (
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--mx-border)] bg-[var(--mx-bg-soft)] p-1.5 text-center font-mono-num text-[10px]">
                  <div>
                    <div className="text-[var(--mx-text-faint)]">YAW</div>
                    <div className="font-semibold text-[var(--mx-text)]">{telemetry.headYaw.toFixed(0)}°</div>
                  </div>
                  <div>
                    <div className="text-[var(--mx-text-faint)]">PITCH</div>
                    <div className="font-semibold text-[var(--mx-text)]">{telemetry.headPitch.toFixed(0)}°</div>
                  </div>
                  <div>
                    <div className="text-[var(--mx-text-faint)]">ZOOM Z</div>
                    <div className="font-semibold text-[var(--mx-cyan)]">
                      {`${(telemetry.posZ ?? 0) >= 0 ? '+' : ''}${Math.round((telemetry.posZ ?? 0) * 14)}%`}
                    </div>
                  </div>
                </div>
              )}

              {webcamError && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-[11px] text-rose-400">
                  {webcamError}
                </div>
              )}

              {/* 3 One-Click VTuber Tracking Presets */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
                {(['natural', 'expressive', 'steady'] as TrackingPresetId[]).map((pid) => {
                  const active = (trackingConfig.preset || 'natural') === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() =>
                        onTrackingConfigChange({
                          preset: pid,
                          ...TRACKING_PRESETS[pid],
                        })
                      }
                      className={`rounded-lg py-1 text-[10.5px] font-semibold transition cursor-pointer ${
                        active
                          ? 'mx-chip-active border'
                          : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                      }`}
                    >
                      {t.vtuberPresets[pid]}
                    </button>
                  );
                })}
              </div>

              {/* Camera & Microphone Device Pickers */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px] text-[var(--mx-text-muted)]">
                  <span>{t.vtuberCameraLabel}</span>
                  <button
                    type="button"
                    onClick={refreshDevices}
                    title="Refresh devices"
                    className="inline-flex items-center gap-1 text-[10px] hover:text-[var(--mx-champagne)] cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                  </button>
                </div>
                <select
                  aria-label={t.vtuberCameraLabel}
                  value={trackingConfig.videoDeviceId || ''}
                  onChange={(e) => onTrackingConfigChange({ videoDeviceId: e.target.value || undefined })}
                  className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2.5 py-1.5 text-[11px] text-[var(--mx-text)]"
                >
                  <option value="">{t.vtuberDefaultDevice}</option>
                  {devices.cameras.map((cam) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label}
                    </option>
                  ))}
                </select>

                <div className="text-[10.5px] text-[var(--mx-text-muted)] pt-0.5">{t.vtuberMicLabel}</div>
                <select
                  aria-label={t.vtuberMicLabel}
                  value={trackingConfig.audioDeviceId || ''}
                  onChange={(e) => onTrackingConfigChange({ audioDeviceId: e.target.value || undefined })}
                  className="w-full rounded-lg border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] px-2.5 py-1.5 text-[11px] text-[var(--mx-text)]"
                >
                  <option value="">{t.vtuberDefaultDevice}</option>
                  {devices.microphones.map((mic) => (
                    <option key={mic.deviceId} value={mic.deviceId}>
                      {mic.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pro VTuber Feature Toggles */}
              <div className="space-y-1.5">
                <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-1.5 text-[11.5px] cursor-pointer">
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

                <label className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-1.5 text-[11.5px] cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-pink-400" />
                    {t.vtuberHybridLip}
                  </span>
                  <input
                    type="checkbox"
                    checked={trackingConfig.audioLipSync}
                    onChange={(e) =>
                      onTrackingConfigChange({
                        audioLipSync: e.target.checked,
                        hybridLipSync: true,
                      })
                    }
                    className="mx-check"
                  />
                </label>

                {(
                  [
                    { key: 'positionParallax', label: t.vtuberPositionParallax, fallback: true },
                    { key: 'autoAfkSleep', label: t.vtuberAfkSleep, fallback: true },
                    { key: 'autoEmotionBoost', label: t.vtuberAutoEmotion, fallback: true },
                    { key: 'mirror', label: t.vtuberMirrorCam, fallback: true },
                    { key: 'invertYaw', label: t.vtuberInvertYaw, fallback: false },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)]/60 px-3 py-1.5 text-[11.5px] cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean((trackingConfig as any)[item.key] ?? item.fallback)}
                      onChange={(e) => onTrackingConfigChange({ [item.key]: e.target.checked })}
                      className="mx-check"
                    />
                  </label>
                ))}
              </div>

              {/* Fine Tracking Curve Sliders */}
              <div className="space-y-2 pt-1">
                <SliderRow label={t.oneEuroSmoothing} value={trackingConfig.smoothing} defaultValue={0.66} min={0.1} max={0.95} resetHint={t.doubleClickResetHint} onChange={(v) => onTrackingConfigChange({ smoothing: v })} />
                <SliderRow label={t.vtuberHeadSens} value={trackingConfig.headSensitivity} defaultValue={1.0} min={0.4} max={1.8} resetHint={t.doubleClickResetHint} onChange={(v) => onTrackingConfigChange({ headSensitivity: v })} />
                <SliderRow label={t.vtuberEyeSens} value={trackingConfig.eyeSensitivity} defaultValue={1.0} min={0.5} max={1.8} resetHint={t.doubleClickResetHint} onChange={(v) => onTrackingConfigChange({ eyeSensitivity: v })} />
                <SliderRow label={t.vtuberMouthSens} value={trackingConfig.mouthSensitivity} defaultValue={1.05} min={0.5} max={1.8} resetHint={t.doubleClickResetHint} onChange={(v) => onTrackingConfigChange({ mouthSensitivity: v })} />
                <SliderRow label={t.vtuberDeadzone} value={trackingConfig.deadzone ?? 0.03} defaultValue={0.03} min={0} max={0.15} resetHint={t.doubleClickResetHint} onChange={(v) => onTrackingConfigChange({ deadzone: v })} />
              </div>

              <button
                type="button"
                onClick={onCalibrateNeutral}
                className="w-full rounded-xl mx-btn-ghost py-2 text-xs font-medium cursor-pointer"
              >
                {t.calibrateNeutral}
              </button>
            </section>

            {/* Pop-Out OBS Live Studio Output & Aspect Framing Guide */}
            <section className="space-y-2.5 pt-3 border-t border-[var(--mx-border)]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.obsPopoutTitle}</span>
              </div>
              <p className="text-[10.5px] leading-relaxed text-[var(--mx-text-muted)]">
                {t.obsPopoutHint}
              </p>

              {/* Live Aspect Framing Safe-Area Guide */}
              <div className="space-y-1">
                <div className="text-[10.5px] text-[var(--mx-text-muted)]">{t.obsAspectGuide}</div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5">
                  {(['free', '16:9', '9:16'] as StageAspectGuide[]).map((g) => {
                    const active = (settings.aspectGuide || 'free') === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onSettingsChange({ aspectGuide: g, showDirectorFrame: true })}
                        className={`rounded-lg py-1 text-[10.5px] font-mono-num font-semibold transition cursor-pointer ${
                          active
                            ? 'mx-chip-cyan border'
                            : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                        }`}
                      >
                        {g === 'free' ? 'FREE' : g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pop-out background selector */}
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'chroma' as const, label: t.stageBackdrops.chroma },
                    { id: 'ink' as const, label: t.stageBackdrops.ink },
                    { id: 'scene' as const, label: t.stageBackdrops.scene },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setObsBg(b.id)}
                    className={`rounded-lg border py-1 text-[10.5px] font-medium transition cursor-pointer ${
                      obsBg === b.id
                        ? 'mx-chip-active font-semibold'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] text-[var(--mx-text-muted)]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenObsPopout('16:9', obsBg)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl mx-btn-ghost py-2 px-2 text-[11px] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3 text-emerald-400" />
                  <span>{t.obsPopout16x9}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenObsPopout('9:16', obsBg)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl mx-btn-ghost py-2 px-2 text-[11px] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3 text-[var(--mx-cyan)]" />
                  <span>{t.obsPopout9x16}</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
