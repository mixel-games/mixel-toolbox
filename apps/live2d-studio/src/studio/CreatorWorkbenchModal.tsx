import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Cpu,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  type AvatarModel,
  type DecomposeProgressEvent,
  type RigPart,
} from '@mixel/live2d-engine';
import {
  buildHeadRoiCrop,
  computeNearestAspectRatio,
  localSmartDecompose,
  postProcessExtractedPartInBrowser,
  shouldUseHeadRoi,
} from '@mixel/live2d-creator';
import { fmt, type StudioStrings } from '../i18n/translations';
import {
  decomposeCharacterStreamApi,
  detectLandmarksApi,
  generateCharacterApi,
  getHostBridge,
  getStoredApiConfig,
  isHostedCreditsConnected,
  MIXEL_CREDITS_ESTIMATES,
} from '../services/api';

interface CreatorWorkbenchModalProps {
  t: StudioStrings;
  open: boolean;
  onClose: () => void;
  onOpenProviderSettings: () => void;
  onModelCreated: (model: AvatarModel) => void;
  initialImageUrl?: string | null;
}

export const CreatorWorkbenchModal: React.FC<CreatorWorkbenchModalProps> = ({
  t,
  open,
  onClose,
  onOpenProviderSettings,
  onModelCreated,
  initialImageUrl,
}) => {
  const [sourceTab, setSourceTab] = useState<'upload' | 'generate'>('upload');
  const [prompt, setPrompt] = useState(t.creatorStyleChips[0]?.prompt || '');
  const [aspectRatio, setAspectRatio] = useState<'3:4' | '2:3' | '1:1'>('3:4');
  const [imageSize, setImageSize] = useState<'1K' | '2K'>('1K');
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(initialImageUrl || null);
  const [charName, setCharName] = useState(t.creatorDefaultCharName);
  const [rigMode, setRigMode] = useState<'local' | 'fast-ai' | 'pro-ai'>('local');
  const [removeBgFirst, setRemoveBgFirst] = useState(false);

  const [generatingArt, setGeneratingArt] = useState(false);
  const [decomposing, setDecomposing] = useState(false);
  const [progress, setProgress] = useState<{ step: number; total: number; message: string } | null>(null);
  const [previewParts, setPreviewParts] = useState<RigPart[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && initialImageUrl) {
      setSourceImageUrl(initialImageUrl);
      setSourceTab('upload');
    }
    if (open && !sourceImageUrl) {
      setPrompt((curr) => curr || t.creatorStyleChips[0]?.prompt || '');
      setCharName((curr) => curr || t.creatorDefaultCharName);
    }
    if (!open) {
      abortRef.current?.abort();
    }
  }, [open, initialImageUrl, sourceImageUrl, t.creatorDefaultCharName, t.creatorStyleChips]);

  if (!open) return null;

  const cfg = getStoredApiConfig();
  const providerMeta = t.providers[cfg.provider];
  const hostedReady = isHostedCreditsConnected();
  const host = getHostBridge();
  const hasRemoteReady =
    cfg.provider === 'mixel-credits' ? hostedReady : Boolean(cfg.apiKey.trim());

  const handleUploadFile = (file: File) => {
    setError(null);
    const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 28);
    if (baseName) setCharName(baseName);
    const reader = new FileReader();
    reader.onload = () => {
      setSourceImageUrl(String(reader.result));
      setPreviewParts([]);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateArt = async () => {
    if (!prompt.trim()) return;
    setError(null);
    setGeneratingArt(true);
    try {
      const res = await generateCharacterApi({
        prompt: prompt.trim(),
        aspectRatio,
        imageSize,
      });
      setSourceImageUrl(res.imageUrl);
      setPreviewParts([]);
    } catch (err: any) {
      setError(err?.message || t.toastImportFailed);
    } finally {
      setGeneratingArt(false);
    }
  };

  const handleRunDecompose = async () => {
    if (!sourceImageUrl) {
      setError(t.creatorNeedImageError);
      return;
    }

    setError(null);
    setDecomposing(true);
    setPreviewParts([]);

    try {
      if (rigMode === 'local') {
        setProgress({ step: 1, total: 2, message: t.creatorLocalStep1 });
        const model = await localSmartDecompose(sourceImageUrl, charName.trim() || t.creatorDefaultCharName);
        model.tier = 'quick';
        model.subtitle = `${model.parts.length} ${t.layersUnit} · ${t.creatorTierLocalTitle}`;
        setProgress({ step: 2, total: 2, message: fmt(t.creatorLocalStep2, { count: model.parts.length }) });
        onModelCreated(model);
        onClose();
        return;
      }

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Unable to read image dimensions'));
        el.src = sourceImageUrl;
      });
      const w = img.naturalWidth || 864;
      const h = img.naturalHeight || 1152;

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const detectedRatio = computeNearestAspectRatio(w, h);
      const apiMode = rigMode === 'fast-ai' ? 'native-layered' : 'full-parts';

      setProgress({
        step: 0,
        total: apiMode === 'native-layered' ? 7 : 13,
        message: t.creatorConnectingPipeline,
      });

      // For Pro BYOK full-body/small-head portraits, auto-crop a 1:1 HD Head ROI for 2x sharper eyes & mouth!
      let precomputedLandmarks: AvatarModel['landmarks'] | undefined;
      let precomputedHasTwinTails: boolean | undefined;
      let headRoi: { imageUrl: string; roiBox: { x: number; y: number; w: number; h: number } } | undefined;
      if (apiMode === 'full-parts' && cfg.provider !== 'mixel-credits' && !removeBgFirst) {
        try {
          const det = await detectLandmarksApi({ imageUrl: sourceImageUrl }, ctrl.signal);
          precomputedLandmarks = det.landmarks;
          precomputedHasTwinTails = det.hasTwinTails;
          if (shouldUseHeadRoi(det.landmarks, det.isFallback)) {
            const crop = await buildHeadRoiCrop(sourceImageUrl, det.landmarks);
            headRoi = { imageUrl: crop.roiImageUrl, roiBox: crop.roiBox };
          }
        } catch {
          // Non-fatal: fall back to full-canvas landmark detection inside /decompose
        }
      }

      const res = await decomposeCharacterStreamApi(
        {
          imageUrl: sourceImageUrl,
          mode: apiMode,
          imageSize,
          removeBgFirst,
          aspectRatio: detectedRatio,
          ...(precomputedLandmarks ? { precomputedLandmarks, precomputedHasTwinTails } : {}),
          ...(headRoi ? { headRoi } : {}),
        },
        (ev: DecomposeProgressEvent & { parts?: RigPart[] }) => {
          setProgress({
            step: ev.step || 0,
            total: ev.totalSteps || (apiMode === 'native-layered' ? 7 : 13),
            message: ev.message || t.creatorSplitting,
          });
          if (ev.part) {
            setPreviewParts((prev) => [...prev, ev.part!]);
          }
        },
        ctrl.signal
      );

      // Run client-side matte cleanup: narrow-hue cyan-safe chroma key + despill + back-hair crown shrink + 2-stage twin-tail split + QA
      setProgress({
        step: res.parts.length,
        total: res.parts.length + 1,
        message: 'Refining alpha mattes, crown locks & registration QA...',
      });
      const processedGroups = await Promise.all(
        res.parts.map((part) =>
          postProcessExtractedPartInBrowser(part, res.landmarks, {
            splitTwinTails: rigMode === 'pro-ai',
          })
        )
      );
      const cleanedParts = processedGroups.flat().sort((a, b) => a.zIndex - b.zIndex);

      const model: AvatarModel = {
        id: `mixel_ai_${Date.now().toString(36)}`,
        name: charName.trim() || t.creatorDefaultCharName,
        subtitle: `${cleanedParts.length} ${t.layersUnit} · ${providerMeta.shortLabel}`,
        sourceImageUrl: res.cleanSourceUrl || sourceImageUrl,
        width: w,
        height: h,
        tier: rigMode === 'pro-ai' ? 'pro' : 'standard',
        createdWith: 'nano-banana-3',
        createdAt: Date.now(),
        landmarks: res.landmarks,
        animePasses: {
          bangsShadow: {
            sourcePartRole: 'front_hair',
            clipToPartRole: 'head_base',
            opacity: 0.18,
            tint: [0.24, 0.19, 0.42],
          },
          browThroughBangs: { opacity: 0.65 },
          lashThroughBangs: { opacity: 0.25 },
        },
        parts: cleanedParts,
      };
      onModelCreated(model);
      onClose();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || t.toastImportFailed);
      }
    } finally {
      setDecomposing(false);
      abortRef.current = null;
    }
  };

  const estimatedCredits =
    (rigMode === 'fast-ai'
      ? MIXEL_CREDITS_ESTIMATES.decomposeFast
      : MIXEL_CREDITS_ESTIMATES.decomposePro) +
    (removeBgFirst ? MIXEL_CREDITS_ESTIMATES.removeBackground : 0);

  const activeCostLabel =
    rigMode === 'local'
      ? t.creatorFreeZeroCredits
      : cfg.provider === 'mixel-credits'
      ? fmt(t.creatorCreditsApprox, { cost: estimatedCredits })
      : `${providerMeta.shortLabel} BYOK`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="mx-glass-dense w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[var(--mx-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--mx-text)]">{t.creatorTitle}</h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">{t.creatorSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenProviderSettings}
              className="px-2.5 py-1.5 rounded-lg mx-btn-ghost text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {cfg.provider === 'mixel-credits' ? (
                <Coins className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
              )}
              <span>
                {cfg.provider === 'mixel-credits'
                  ? hostedReady && host?.user
                    ? `${t.providerPillCredits} · ${host.user.aiCreditsBalance}`
                    : t.providerPillCredits
                  : hasRemoteReady
                  ? `${providerMeta.shortLabel} · ${t.providerPillReady}`
                  : t.providerPillSetup}
              </span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)] cursor-pointer"
              aria-label={t.closeLabel}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split Workbench Body */}
        <div className="flex-1 overflow-y-auto studio-scroll grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--mx-border)]">
          {/* Left Column: Source Input */}
          <div className="lg:col-span-5 p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)]">
              <button
                type="button"
                onClick={() => setSourceTab('upload')}
                className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sourceTab === 'upload'
                    ? 'mx-btn-pearl'
                    : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.creatorUploadTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('generate')}
                className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sourceTab === 'generate'
                    ? 'mx-btn-pearl'
                    : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.creatorGenerateTab}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--mx-text-muted)]">
                {t.creatorCharNameLabel}
              </label>
              <input
                type="text"
                value={charName}
                onChange={(e) => setCharName(e.target.value)}
                placeholder={t.creatorCharNamePlaceholder}
                className="w-full rounded-xl px-3 py-2 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
              />
            </div>

            {sourceTab === 'upload' ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f && f.type.startsWith('image/')) handleUploadFile(f);
                }}
                className="rounded-2xl border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)]/70 hover:border-[var(--mx-champagne)] p-6 text-center cursor-pointer transition space-y-2.5"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadFile(f);
                  }}
                />
                <div className="w-11 h-11 mx-auto rounded-2xl bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] flex items-center justify-center text-[var(--mx-champagne)]">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-[var(--mx-text)]">{t.creatorDropTitle}</div>
                <p className="text-[11px] text-[var(--mx-text-muted)] leading-relaxed">{t.creatorDropHint}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {t.creatorStyleChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setPrompt(chip.prompt);
                        setCharName(chip.label);
                      }}
                      className="px-2.5 py-1 rounded-full text-[10px] bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] hover:border-[rgba(228,207,169,0.4)] transition cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={t.creatorPromptPlaceholder}
                  className="w-full rounded-xl p-3 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)] resize-none leading-relaxed"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] text-[var(--mx-text-muted)]">{t.creatorAspectRatio}</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['3:4', '2:3', '1:1'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAspectRatio(r)}
                          className={`py-1.5 rounded-lg text-[11px] font-mono-num border cursor-pointer ${
                            aspectRatio === r
                              ? 'mx-chip-active'
                              : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-[var(--mx-text-muted)]">{t.creatorResolution}</span>
                    <div className="grid grid-cols-2 gap-1">
                      {(['1K', '2K'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setImageSize(sz)}
                          className={`py-1.5 rounded-lg text-[11px] font-mono-num border cursor-pointer ${
                            imageSize === sz
                              ? 'mx-chip-active'
                              : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateArt}
                  disabled={generatingArt || !hasRemoteReady}
                  className="w-full py-2.5 rounded-xl mx-btn-pearl text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  {generatingArt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>
                    {generatingArt
                      ? t.creatorGeneratingArt
                      : cfg.provider === 'mixel-credits'
                      ? fmt(t.creatorGenerateCredits, { cost: MIXEL_CREDITS_ESTIMATES.generateCharacter })
                      : fmt(t.creatorGenerateByok, { provider: providerMeta.shortLabel })}
                  </span>
                </button>
                {!hasRemoteReady && (
                  <p className="text-[11px] text-[var(--mx-champagne)]">{t.creatorNeedChannelHint}</p>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Preview & Rigging Pipeline */}
          <div className="lg:col-span-7 p-5 flex flex-col gap-4">
            <div className="relative rounded-2xl border border-[var(--mx-border)] checker-thumb h-56 sm:h-64 flex items-center justify-center overflow-hidden">
              {sourceImageUrl ? (
                <img
                  src={sourceImageUrl}
                  alt={charName}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-center space-y-1.5 px-6">
                  <Layers className="w-7 h-7 mx-auto text-[var(--mx-text-faint)]" />
                  <div className="text-xs text-[var(--mx-text-muted)]">{t.creatorPreviewEmpty}</div>
                </div>
              )}
              {decomposing && progress && (
                <div className="absolute inset-0 bg-black/72 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-3">
                  <Loader2 className="w-7 h-7 animate-spin text-[var(--mx-champagne)]" />
                  <div className="text-xs font-medium text-white">{progress.message}</div>
                  <div className="w-full max-w-xs h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[var(--mx-champagne)] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round(((progress.step || 0) / Math.max(1, progress.total)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {previewParts.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1 studio-scroll">
                {previewParts.map((p) => (
                  <div
                    key={p.id}
                    className="shrink-0 w-14 rounded-lg border border-[var(--mx-border)] bg-[var(--mx-bg-soft)] p-1 text-center"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 object-contain mx-auto checker-thumb rounded"
                    />
                    <div className="text-[9px] text-[var(--mx-text-muted)] truncate mt-0.5">{p.name}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[var(--mx-text-muted)]">
                {t.creatorChooseTier}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'local' as const,
                    icon: Cpu,
                    title: t.creatorTierLocalTitle,
                    badge: t.creatorTierLocalBadge,
                    desc: t.creatorTierLocalDesc,
                  },
                  {
                    id: 'fast-ai' as const,
                    icon: Zap,
                    title: t.creatorTierFastTitle,
                    badge: fmt(t.creatorCreditsApprox, { cost: MIXEL_CREDITS_ESTIMATES.decomposeFast }),
                    desc: t.creatorTierFastDesc,
                  },
                  {
                    id: 'pro-ai' as const,
                    icon: Sparkles,
                    title: t.creatorTierProTitle,
                    badge: fmt(t.creatorCreditsApprox, { cost: MIXEL_CREDITS_ESTIMATES.decomposePro }),
                    desc: t.creatorTierProDesc,
                  },
                ].map((tier) => {
                  const Icon = tier.icon;
                  const active = rigMode === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setRigMode(tier.id)}
                      className={`text-left rounded-xl p-3 border transition cursor-pointer ${
                        active
                          ? 'mx-chip-active'
                          : 'bg-[var(--mx-surface-raised)] border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Icon className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                        <span className="text-[9px] font-mono-num px-1.5 py-0.5 rounded bg-black/15">
                          {tier.badge}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[var(--mx-text)] mt-1.5">{tier.title}</div>
                      <p className="text-[10px] mt-1 opacity-80 leading-relaxed">{tier.desc}</p>
                    </button>
                  );
                })}
              </div>

              {rigMode !== 'local' && (
                <label className="flex items-center gap-2 text-[11px] text-[var(--mx-text-muted)] pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={removeBgFirst}
                    onChange={(e) => setRemoveBgFirst(e.target.checked)}
                    className="mx-check rounded"
                  />
                  <span>
                    {fmt(t.creatorRemoveBgLabel, { cost: MIXEL_CREDITS_ESTIMATES.removeBackground })}
                  </span>
                </label>
              )}
            </div>

            {error && (
              <div className="rounded-xl px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="mt-auto flex items-center justify-between gap-3 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] text-[var(--mx-text-muted)]">
                {t.creatorEstimatedChannel}:{' '}
                <span className="font-semibold text-[var(--mx-champagne)]">{activeCostLabel}</span>
              </div>
              <button
                type="button"
                onClick={handleRunDecompose}
                disabled={decomposing || !sourceImageUrl || (rigMode !== 'local' && !hasRemoteReady)}
                className="px-5 py-2.5 rounded-xl mx-btn-pearl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                {decomposing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                <span>{decomposing ? t.creatorSplitting : t.creatorStartSplit}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
