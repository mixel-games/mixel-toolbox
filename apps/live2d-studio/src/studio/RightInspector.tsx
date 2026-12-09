import React from 'react';
import {
  Camera,
  Crosshair,
  Eye,
  Grid3X3,
  Mic,
  RotateCcw,
  Shield,
  Shirt,
  Sliders,
  Smile,
  Sparkles,
  Timer,
  Wind,
} from 'lucide-react';
import {
  EXPRESSION_PRESETS,
  MOTION_PRESETS,
  VOWEL_PRESETS,
  type ArmPoseId,
  type AvatarModel,
  type ExpressionId,
  type FaceTrackingConfig,
  type MotionId,
  type RigParams,
  type StageBackground,
  type TrackingTelemetry,
  type ViewerSettings,
  type VowelId,
  type WardrobeSlotId,
  type WardrobeState,
} from '@mixel/live2d-engine';
import type { StudioStrings } from '../i18n/translations';

export type InspectorTab = 'expr' | 'params' | 'wardrobe' | 'physics' | 'rig';

interface RightInspectorProps {
  t: StudioStrings;
  model: AvatarModel;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  params: RigParams;
  activeExpression: ExpressionId;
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
  onSelectVowel: (id: VowelId) => void;
  onTriggerMotion: (id: MotionId) => void;
  onTriggerBlink: (doubleBlink?: boolean) => void;
  onToggleBlinkSlowMo: () => void;
  onParamChange: (key: keyof RigParams, val: number) => void;
  onResetParams: () => void;
  onSettingsChange: (patch: Partial<ViewerSettings>) => void;
  onTrackingConfigChange: (patch: Partial<FaceTrackingConfig>) => void;
  onCalibrateNeutral: () => void;
  onEquipWardrobe: (slot: WardrobeSlotId, itemId: string) => void;
  onSelectArmPose: (pose: ArmPoseId) => void;
}

const SLOT_LABELS: Record<WardrobeSlotId, string> = {
  eyes: '宝石美瞳 / 异色瞳',
  hair: '发型与发色',
  dress: '礼服 / 主装',
  coat: '披肩 / 外套',
  socks: '丝袜 / 腿饰',
  shoes: '高跟鞋履',
  necklace: '颈饰 / 锁骨链',
  headwear: '头饰 / 角冠',
  wings: '光翼 / 背饰',
};

const ARM_POSE_LABELS: Record<ArmPoseId, string> = {
  default: '自然垂臂',
  hip: '女王叉腰',
  collarbone: '轻抚锁骨',
  queen: '高定双姿',
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 0.01, unit = '', onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[var(--mx-text-muted)]">{label}</span>
      <span className="font-mono-num font-semibold">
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
      className="w-full mx-range h-1.5 rounded-lg cursor-pointer"
    />
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = ({
  t,
  model,
  activeTab,
  onTabChange,
  params,
  activeExpression,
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
  onSelectVowel,
  onTriggerMotion,
  onTriggerBlink,
  onToggleBlinkSlowMo,
  onParamChange,
  onResetParams,
  onSettingsChange,
  onTrackingConfigChange,
  onCalibrateNeutral,
  onEquipWardrobe,
  onSelectArmPose,
}) => {
  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode }> = [
    { id: 'expr', label: t.tabExpr, icon: <Smile className="w-3.5 h-3.5" /> },
    { id: 'params', label: t.tabParams, icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'wardrobe', label: t.tabWardrobe, icon: <Shirt className="w-3.5 h-3.5" /> },
    { id: 'physics', label: t.tabPhysics, icon: <Wind className="w-3.5 h-3.5" /> },
    { id: 'rig', label: t.tabRig, icon: <Crosshair className="w-3.5 h-3.5" /> },
  ];

  const backdrops: Array<{ id: StageBackground; label: string }> = [
    { id: 'paper', label: t.stagePaper },
    { id: 'grid', label: t.stageGrid },
    { id: 'chroma', label: t.stageChroma },
    { id: 'ink', label: t.stageInk },
    ...(model.pseudo3DBackdrop?.length ? [{ id: 'scene' as StageBackground, label: '伪3D圣殿' }] : []),
  ];

  return (
    <aside
      className={`${
        isMobileDrawer
          ? 'w-full h-full'
          : 'w-[296px] shrink-0 h-full border-l border-[var(--mx-border)]'
      } bg-[var(--mx-surface)] flex flex-col z-20 text-[var(--mx-text)]`}
    >
      {/* 5-Tab Bar */}
      {!isMobileDrawer && (
        <div className="grid grid-cols-5 border-b border-[var(--mx-border)] p-1 gap-0.5 bg-[var(--mx-bg-soft)]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                activeTab === tab.id
                  ? 'mx-chip-active border'
                  : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-4">
        {/* TAB 1: EXPRESSIONS, AIUEO VOWELS & MOTIONS */}
        {activeTab === 'expr' && (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                  {t.expressions}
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
              <div className="grid grid-cols-2 gap-1.5">
                {EXPRESSION_PRESETS.map((ex) => {
                  const active = activeExpression === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => onSelectExpression(ex.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                        active
                          ? 'mx-chip-active'
                          : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[var(--mx-text)] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ex.accent }} />
                        {ex.label}
                      </div>
                      <div className="text-[10px] text-[var(--mx-text-muted)] mt-0.5">{ex.sublabel}</div>
                    </button>
                  );
                })}
              </div>

              {/* Eyelid Curtain Blink Inspector Bar */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onTriggerBlink(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl mx-btn-ghost py-1.5 px-2 text-[11px] font-medium cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <span>测试帘幕眨眼</span>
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
                  <span>{blinkSlowMo ? '0.25× 慢放中' : '0.25× 慢放检视'}</span>
                </button>
              </div>
            </section>

            {/* AIUEO VBridger Vowel Bar */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.vowels}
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
                      <div className="text-xs font-bold leading-none">{v.label}</div>
                      <div className="text-[9px] opacity-75 mt-0.5">{v.kana}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Procedural Motions */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--mx-text-muted)]">
                {t.motions}
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {MOTION_PRESETS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onTriggerMotion(m.id)}
                    className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-champagne)] py-1.5 px-2 text-center transition cursor-pointer"
                  >
                    <div className="text-[11.5px] font-semibold">{m.label}</div>
                    <div className="text-[9.5px] text-[var(--mx-text-muted)]">{m.sublabel}</div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: FINE PARAMETERS */}
        {activeTab === 'params' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">头部姿态 (Angle X/Y/Z)</div>
              <SliderRow label="左右转头 X" value={params.angleX} min={-30} max={30} step={0.5} unit="°" onChange={(v) => onParamChange('angleX', v)} />
              <SliderRow label="抬头低头 Y" value={params.angleY} min={-30} max={30} step={0.5} unit="°" onChange={(v) => onParamChange('angleY', v)} />
              <SliderRow label="歪头倾斜 Z" value={params.angleZ} min={-30} max={30} step={0.5} unit="°" onChange={(v) => onParamChange('angleZ', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">眼睛与视线</div>
              <SliderRow label="左眼开合" value={params.eyeLOpen} min={0} max={1.25} onChange={(v) => onParamChange('eyeLOpen', v)} />
              <SliderRow label="右眼开合" value={params.eyeROpen} min={0} max={1.25} onChange={(v) => onParamChange('eyeROpen', v)} />
              <SliderRow label="视线水平 X" value={params.eyeBallX} min={-1} max={1} onChange={(v) => onParamChange('eyeBallX', v)} />
              <SliderRow label="视线垂直 Y" value={params.eyeBallY} min={-1} max={1} onChange={(v) => onParamChange('eyeBallY', v)} />
              <SliderRow label="眉位高低" value={params.browY} min={-1} max={1} onChange={(v) => onParamChange('browY', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">VBridger 口型与腮红</div>
              <SliderRow label="张口幅度 OpenY" value={params.mouthOpenY} min={0} max={1} onChange={(v) => onParamChange('mouthOpenY', v)} />
              <SliderRow label="嘴角弧度 Form" value={params.mouthForm} min={-1} max={1} onChange={(v) => onParamChange('mouthForm', v)} />
              <SliderRow label="圆唇 Funnel (O)" value={params.mouthFunnel} min={0} max={1} onChange={(v) => onParamChange('mouthFunnel', v)} />
              <SliderRow label="嘟嘴 Pucker (U)" value={params.mouthPucker} min={0} max={1} onChange={(v) => onParamChange('mouthPucker', v)} />
              <SliderRow label="鼓腮 CheekPuff" value={params.cheekPuff} min={0} max={1} onChange={(v) => onParamChange('cheekPuff', v)} />
              <SliderRow label="脸颊红晕 Blush" value={params.cheekBlush} min={0} max={1} onChange={(v) => onParamChange('cheekBlush', v)} />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">身体与手臂</div>
              <SliderRow label="身体左右转" value={params.bodyAngleX} min={-15} max={15} step={0.5} unit="°" onChange={(v) => onParamChange('bodyAngleX', v)} />
              <SliderRow label="身体倾斜 Z" value={params.bodyAngleZ} min={-12} max={12} step={0.5} unit="°" onChange={(v) => onParamChange('bodyAngleZ', v)} />
              <SliderRow label="左臂微摆" value={params.armL} min={-1} max={1} onChange={(v) => onParamChange('armL', v)} />
              <SliderRow label="右臂微摆" value={params.armR} min={-1} max={1} onChange={(v) => onParamChange('armR', v)} />
            </div>
          </div>
        )}

        {/* TAB 3: MODULAR DRESS-UP & ARM POSES */}
        {activeTab === 'wardrobe' && (
          <div className="space-y-4">
            {!model.wardrobe ? (
              <div className="rounded-xl border border-dashed border-[var(--mx-border)] p-4 text-center space-y-2">
                <Sparkles className="w-5 h-5 mx-auto text-[var(--mx-champagne)]" />
                <div className="text-xs font-bold">当前模型未启用多槽位换装</div>
                <p className="text-[11px] text-[var(--mx-text-muted)] leading-relaxed">
                  切换左上角示范模型为 <strong>Serena Lite · 塞蕾娜</strong> 即可体验 9 槽位自由混搭、异色美瞳 HSL 染色与 4 种可动手臂姿态！
                </p>
              </div>
            ) : (
              <>
                {model.wardrobe.armPoses && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-bold text-[var(--mx-text-muted)]">{t.armPose}</h3>
                      {armPoseBlockedByCoat && (
                        <span className="text-[10px] text-amber-500 font-medium">外套防穿模锁臂中</span>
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
                            {ARM_POSE_LABELS[pose]}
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
                        {SLOT_LABELS[slot]}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item) => {
                          const active = currentId === item.id;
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
                              <span>{item.name}</span>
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

        {/* TAB 4: PHYSICS3 & ANIME PASSES */}
        {activeTab === 'physics' && (
          <div className="space-y-3.5">
            <div className="space-y-2">
              {[
                { key: 'physicsEnabled', label: '启用 Physics3 级联物理' },
                { key: 'autoBlink', label: '自然双连眨眼 (Auto Blink)' },
                { key: 'autoBreath', label: '胸腔律动呼吸 (Auto Breath)' },
                { key: 'animePassesEnabled', label: t.animePasses },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between rounded-xl border border-[var(--mx-border)] px-3 py-2 text-xs cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean((settings as any)[item.key])}
                    onChange={(e) => onSettingsChange({ [item.key]: e.target.checked })}
                    className="mx-range w-4 h-4"
                  />
                </label>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--mx-border)]">
              <SliderRow label="全局物理强度" value={params.physicsStrength} min={0} max={2} onChange={(v) => onParamChange('physicsStrength', v)} />
              <SliderRow label="头发 / 双马尾惯性" value={params.hairPhysics} min={0} max={1.5} onChange={(v) => onParamChange('hairPhysics', v)} />
              <SliderRow label="眼部果冻高光晃动" value={params.eyeJellyIntensity} min={0} max={2} onChange={(v) => onParamChange('eyeJellyIntensity', v)} />
              <SliderRow label="胸部 / 衣摆弹性" value={params.bustPhysics} min={0} max={1} onChange={(v) => onParamChange('bustPhysics', v)} />
              <SliderRow label="环境微风 Wind" value={params.wind} min={0} max={2} onChange={(v) => onParamChange('wind', v)} />
            </div>
          </div>
        )}

        {/* TAB 5: RIG CALIBRATION, STAGE BACKDROP & WEBCAM TRACKING */}
        {activeTab === 'rig' && (
          <div className="space-y-4">
            <section className="space-y-2">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">舞台背景与 OBS 绿幕</div>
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

            <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] font-bold text-[var(--mx-text-muted)]">可视化绑骨与网格调试</div>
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
                  <Camera className="w-3.5 h-3.5 text-cyan-500" />
                  离线 ARKit 52 面捕控制台
                </div>
                {telemetry?.active && (
                  <span className="text-[10px] font-mono-num text-emerald-500">
                    {telemetry.faceDetected ? `${telemetry.fps} FPS` : '寻找人脸...'}
                  </span>
                )}
              </div>

              {webcamError && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-[11px] text-rose-500">
                  {webcamError}
                </div>
              )}

              <label className="flex items-center justify-between rounded-lg border border-[var(--mx-border)] px-2.5 py-1.5 text-xs cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-500" />
                  {t.privacyMode}
                </span>
                <input
                  type="checkbox"
                  checked={trackingConfig.privacyMode}
                  onChange={(e) => onTrackingConfigChange({ privacyMode: e.target.checked })}
                  className="mx-range"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-[var(--mx-border)] px-2.5 py-1.5 text-xs cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-pink-400" />
                  {t.micLipSync}
                </span>
                <input
                  type="checkbox"
                  checked={trackingConfig.audioLipSync}
                  onChange={(e) => onTrackingConfigChange({ audioLipSync: e.target.checked })}
                  className="mx-range"
                />
              </label>

              <SliderRow
                label="One-Euro 平滑度"
                value={trackingConfig.smoothing}
                min={0.1}
                max={0.95}
                onChange={(v) => onTrackingConfigChange({ smoothing: v })}
              />

              <button
                type="button"
                onClick={onCalibrateNeutral}
                className="w-full rounded-xl mx-btn-ghost py-1.5 text-xs font-medium cursor-pointer"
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
