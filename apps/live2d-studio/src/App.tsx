import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Camera,
  Coins,
  Crosshair,
  Download,
  Eye,
  Globe,
  KeyRound,
  Layers,
  Moon,
  MousePointer2,
  RotateCcw,
  Shirt,
  Sliders,
  Smile,
  Sparkles,
  Square,
  Sun,
  Timer,
  Video,
  Wind,
  X,
} from 'lucide-react';
import {
  createInitialWardrobeState,
  DEFAULT_RIG_PARAMS,
  exportHistoryBackupZip,
  EXPRESSION_PRESETS,
  importRigFromFile,
  solveWardrobeParts,
  VOWEL_PRESETS,
  type ArmPoseId,
  type AvatarLandmarks,
  type AvatarModel,
  type ExpressionId,
  type FaceTrackingConfig,
  type HistoryRecordMeta,
  type MotionId,
  type RigParams,
  type RigPart,
  type StageBackground,
  type TrackingMode,
  type TrackingTelemetry,
  type ViewerSettings,
  type VowelId,
  type WardrobeSlotId,
  type WardrobeState,
} from '@mixel/live2d-engine';
import { BUILTIN_PRESET_MODELS, isBuiltinPresetId, PRESET_MIXEL_CHAN } from './data/builtinModels';
import { LOCALE_OPTIONS, TRANSLATIONS, type LocaleId } from './i18n/translations';
import {
  checkApiHealth,
  getHostBridge,
  getStoredApiConfig,
  initHostBridgeListener,
  isHostedCreditsConnected,
  PROVIDER_CATALOG,
  regeneratePartApi,
} from './services/api';
import {
  clearAllHistory,
  deleteHistoryModel,
  getActiveModelId,
  listHistoryMeta,
  loadAllHistoryModels,
  loadHistoryModel,
  renameHistoryModel,
  saveHistoryModel,
  setActiveModelId,
} from './services/historyStorage';
import { triggerVideoDownload } from './utils/stageRecorder';
import { StageViewport, type StageViewportHandle } from './studio/StageViewport';
import { LeftLayerDock } from './studio/LeftLayerDock';
import { RightInspector, type InspectorTab } from './studio/RightInspector';
import { ExportModal } from './studio/ExportModal';
import { CreatorWorkbenchModal } from './studio/CreatorWorkbenchModal';
import { ProviderCreditsModal } from './studio/ProviderCreditsModal';
import { AssetVaultDrawer } from './studio/AssetVaultDrawer';

type MobileSheetMode = null | 'layers' | InspectorTab;

export function App() {
  // Parse OBS / Embed URL query params (`?clean=1&embed=1&bg=chroma&mode=webcam`)
  const urlOpts = useMemo(() => {
    const sp = new URLSearchParams(window.location.search);
    const clean = sp.get('clean') === '1';
    const embedded = sp.get('embed') === '1' || getHostBridge()?.mode === 'embedded';
    const rawBg = sp.get('bg');
    const bg: StageBackground =
      rawBg === 'chroma' || rawBg === 'grid' || rawBg === 'ink' || rawBg === 'paper' || rawBg === 'scene'
        ? rawBg
        : 'ink';
    const rawMode = sp.get('mode');
    const mode: TrackingMode =
      rawMode === 'webcam' || rawMode === 'cursor' || rawMode === 'manual' || rawMode === 'auto'
        ? rawMode
        : 'auto';
    return { clean, embedded, bg, mode };
  }, []);

  // Default to Mixel's signature Obsidian Ink dark theme (aligned with mixel.games tokens.css)
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mixel_studio_theme_v2');
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });
  const [locale, setLocale] = useState<LocaleId>('zh-CN');
  const t = TRANSLATIONS[locale];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('mixel_studio_theme_v2', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  const [model, setModel] = useState<AvatarModel>(PRESET_MIXEL_CHAN);
  const [params, setParams] = useState<RigParams>({ ...DEFAULT_RIG_PARAMS });
  const [activeExpression, setActiveExpression] = useState<ExpressionId>('normal');
  const [activeVowel, setActiveVowel] = useState<VowelId>('REST');
  const [activeMotion, setActiveMotion] = useState<{ id: MotionId; startedAt: number } | null>(null);
  const [sliderCooldownUntil, setSliderCooldownUntil] = useState(0);
  const [blinkSlowMo, setBlinkSlowMo] = useState(false);

  const [wardrobeState, setWardrobeState] = useState<WardrobeState>(() =>
    createInitialWardrobeState(PRESET_MIXEL_CHAN.wardrobe)
  );

  const [settings, setSettings] = useState<ViewerSettings>({
    trackingMode: urlOpts.mode,
    autoIdle: true,
    dragFollow: true,
    autoBlink: true,
    autoBreath: true,
    physicsEnabled: true,
    showMesh: false,
    editLandmarks: false,
    background: urlOpts.bg,
    animePassesEnabled: true,
  });

  const [trackingConfig, setTrackingConfig] = useState<FaceTrackingConfig>({
    mirror: true,
    privacyMode: true,
    smoothing: 0.68,
    headSensitivity: 1.0,
    eyeSensitivity: 1.0,
    mouthSensitivity: 1.0,
    audioLipSync: false,
  });

  const [fps, setFps] = useState(60);
  const [idleLabel, setIdleLabel] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<TrackingTelemetry | null>(null);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [highlightedPartId, setHighlightedPartId] = useState<string | null>(null);
  const [resetCameraTrigger, setResetCameraTrigger] = useState(0);

  // Panels & Modals
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('expr');
  const [mobileSheet, setMobileSheet] = useState<MobileSheetMode>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [droppedImageUrl, setDroppedImageUrl] = useState<string | null>(null);

  // Recording & Toast
  const [isRecording, setIsRecording] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Provider Status & IndexedDB Vault
  const [providerTick, setProviderTick] = useState(0);
  const [hasRemoteKey, setHasRemoteKey] = useState(() => {
    const cfg = getStoredApiConfig();
    return cfg.provider === 'mixel-credits' ? isHostedCreditsConnected() : Boolean(cfg.apiKey);
  });
  const [historyRecords, setHistoryRecords] = useState<HistoryRecordMeta[]>([]);
  const [loadingRecordId, setLoadingRecordId] = useState<string | null>(null);

  const stageRef = useRef<StageViewportHandle>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const refreshProviderHealth = useCallback(async () => {
    const cfg = getStoredApiConfig();
    const localReady =
      cfg.provider === 'mixel-credits' ? isHostedCreditsConnected() : Boolean(cfg.apiKey.trim());
    setHasRemoteKey(localReady);
    setProviderTick((n) => n + 1);
    try {
      const h = await checkApiHealth();
      setHasRemoteKey(Boolean(h.hasKey || localReady));
    } catch {
      // Static-only deployment: studio runs 100% offline with local rig & presets
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    const metas = await listHistoryMeta();
    setHistoryRecords(metas);
  }, []);

  useEffect(() => {
    initHostBridgeListener();
    const onHostUpdated = () => {
      void refreshProviderHealth();
    };
    window.addEventListener('mixel:host-updated', onHostUpdated);
    void refreshProviderHealth();
    void refreshHistory().then(async () => {
      const savedId = getActiveModelId();
      if (savedId && !isBuiltinPresetId(savedId)) {
        const restored = await loadHistoryModel(savedId);
        if (restored) setModel(restored);
      }
    });
    return () => {
      window.removeEventListener('mixel:host-updated', onHostUpdated);
    };
  }, [refreshProviderHealth, refreshHistory]);

  const applyModel = useCallback((next: AvatarModel) => {
    setModel(next);
    setActiveModelId(next.id);
    setWardrobeState(createInitialWardrobeState(next.wardrobe));
    setResetCameraTrigger((n) => n + 1);
    if (next.pseudo3DBackdrop?.length) {
      setSettings((s) => ({ ...s, background: 'scene' }));
    } else {
      setSettings((s) => (s.background === 'scene' ? { ...s, background: 'ink' } : s));
    }
  }, []);

  const solvedWardrobe = useMemo(
    () => solveWardrobeParts(model, wardrobeState),
    [model, wardrobeState]
  );

  const activeProviderCfg = useMemo(() => {
    void providerTick;
    return getStoredApiConfig();
  }, [providerTick]);
  const activeProviderMeta = PROVIDER_CATALOG[activeProviderCfg.provider];
  const hostBridge = getHostBridge();
  const hostedConnected = isHostedCreditsConnected();

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const found = BUILTIN_PRESET_MODELS.find((m) => m.id === presetId);
      if (found) {
        applyModel(found);
        showToast(`已切换示范模型：${found.name}`);
      }
    },
    [applyModel, showToast]
  );

  const handleSelectHistoryRecord = useCallback(
    async (id: string) => {
      setLoadingRecordId(id);
      try {
        const loaded = await loadHistoryModel(id);
        if (loaded) {
          applyModel(loaded);
          showToast(`已载入本地作品：${loaded.name}`);
        }
      } finally {
        setLoadingRecordId(null);
      }
    },
    [applyModel, showToast]
  );

  const handleModelCreated = useCallback(
    async (created: AvatarModel) => {
      await saveHistoryModel(created, 'created').catch(() => {});
      await refreshHistory();
      applyModel(created);
      showToast(`新角色已载入舞台：${created.name}`);
    },
    [applyModel, refreshHistory, showToast]
  );

  const handleImportFile = useCallback(
    async (file: File) => {
      const res = await importRigFromFile(file);
      if (res.kind === 'single') {
        await saveHistoryModel(res.model, 'imported').catch(() => {});
        await refreshHistory();
        applyModel(res.model);
        showToast(`已导入模型包：${res.model.name} (${res.model.parts.length} 层)`);
      } else {
        for (const m of res.models) {
          await saveHistoryModel(m, 'imported').catch(() => {});
        }
        await refreshHistory();
        applyModel(res.models[0]);
        showToast(`已批量导入 ${res.models.length} 个模型`);
      }
    },
    [applyModel, refreshHistory, showToast]
  );

  const handleSelectExpression = (id: ExpressionId) => {
    setActiveExpression(id);
    const preset = EXPRESSION_PRESETS.find((e) => e.id === id);
    if (preset) {
      setParams((p) => ({ ...p, ...preset.overrides }));
    }
  };

  const handleSelectVowel = (id: VowelId) => {
    setActiveVowel(id);
    const preset = VOWEL_PRESETS.find((v) => v.id === id);
    if (preset) {
      setParams((p) => ({ ...p, ...preset.params }));
      setSliderCooldownUntil(performance.now() + 3500);
    }
  };

  const handleParamChange = (key: keyof RigParams, val: number) => {
    setSliderCooldownUntil(performance.now() + 3500);
    setParams((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'browY') {
        next.browLY = val;
        next.browRY = val;
      }
      return next;
    });
  };

  const handleToggleRecord = async () => {
    if (!stageRef.current) return;
    if (!isRecording) {
      try {
        const info = stageRef.current.startRecording();
        setIsRecording(true);
        showToast(`开始录制 1080p 成片 (${info.width}×${info.height} ${info.ext.toUpperCase()})`);
      } catch (err: any) {
        showToast(err?.message || '无法开始录制');
      }
    } else {
      const res = await stageRef.current.stopRecording();
      setIsRecording(false);
      if (res) {
        const fname = triggerVideoDownload(res.blob, model.name, res.ext);
        showToast(`录制完成，已保存 ${fname}`);
      }
    }
  };

  const handleRegeneratePart = async (part: RigPart) => {
    try {
      const res = await regeneratePartApi({
        sourceImageUrl: model.sourceImageUrl,
        role: part.role,
        landmarks: model.landmarks,
      });
      const updatedModel: AvatarModel = {
        ...model,
        parts: model.parts.map((p) =>
          p.id === part.id ? { ...p, imageUrl: res.part.imageUrl, alignmentWarning: undefined } : p
        ),
      };
      setModel(updatedModel);
      if (!isBuiltinPresetId(updatedModel.id)) {
        await saveHistoryModel(updatedModel).catch(() => {});
        await refreshHistory();
      }
      showToast(`已精准重绘部件：${part.name}`);
    } catch (err: any) {
      showToast(err?.message || '单部件重绘失败');
    }
  };

  const handleLandmarksChange = (nextLm: AvatarLandmarks) => {
    setModel((curr) => ({ ...curr, landmarks: nextLm }));
  };

  const handleTogglePartVisible = (partId: string) => {
    setModel((curr) => ({
      ...curr,
      parts: curr.parts.map((p) => (p.id === partId ? { ...p, visible: !p.visible } : p)),
    }));
  };

  const handleMovePartZ = (partId: string, dir: 'up' | 'down') => {
    setModel((curr) => ({
      ...curr,
      parts: curr.parts.map((p) =>
        p.id === partId ? { ...p, zIndex: p.zIndex + (dir === 'up' ? 2 : -2) } : p
      ),
    }));
  };

  const trackingModes: Array<{ id: TrackingMode; label: string; icon: React.ReactNode }> = [
    { id: 'auto', label: t.modeAuto, icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'cursor', label: t.modeCursor, icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { id: 'webcam', label: t.modeWebcam, icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'manual', label: t.modeManual, icon: <Sliders className="w-3.5 h-3.5" /> },
  ];

  const providerPillLabel =
    activeProviderCfg.provider === 'mixel-credits'
      ? hostedConnected && hostBridge?.user
        ? `✦ ${hostBridge.user.aiCreditsBalance.toLocaleString()} 积分`
        : 'Mixel 积分'
      : hasRemoteKey
      ? `${activeProviderMeta.shortLabel} · 就绪`
      : 'AI 通道与积分';

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden bg-[var(--mx-bg)] text-[var(--mx-text)]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (!f) return;
        if (f.name.toLowerCase().endsWith('.zip') || f.name.toLowerCase().endsWith('.json')) {
          void handleImportFile(f).catch((err) => showToast(err?.message || '导入失败'));
        } else if (f.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = () => {
            setDroppedImageUrl(String(reader.result));
            setCreatorOpen(true);
          };
          reader.readAsDataURL(f);
        }
      }}
    >
      <input
        ref={importInputRef}
        type="file"
        accept=".zip,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleImportFile(f).catch((err) => showToast(err?.message || '导入失败'));
        }}
      />

      {/* TOP STUDIO BAR (Mixel Obsidian Atelier — streamlined in embedded `/tools` mode) */}
      {!urlOpts.clean && (
        <header className="h-13 shrink-0 px-3 lg:px-4 border-b border-[var(--mx-border)] bg-[var(--mx-surface)]/95 backdrop-blur-md flex items-center justify-between gap-2 z-30">
          {/* Left: Mixel Prism Mark + Quick Showcase Switcher */}
          <div className="flex items-center gap-2.5 min-w-0">
            {!urlOpts.embedded && (
              <>
                <div className="w-7 h-7 rounded-lg bg-[#0c0d0e] border border-[rgba(228,207,169,0.45)] flex items-center justify-center text-[#f5f2ea] font-black text-xs shrink-0 shadow-xs">
                  M
                </div>
                <div className="hidden sm:block leading-tight shrink-0">
                  <div className="text-[13px] font-bold tracking-tight flex items-center gap-1.5 whitespace-nowrap">
                    <span>{t.appName}</span>
                    <span className="rounded-md bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] px-1.5 py-0.5 text-[9px] font-mono-num text-[var(--mx-champagne)]">
                      TOOLBOX
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* 2-Model Built-in Switcher Pill */}
            <div className="hidden xl:flex items-center gap-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5 ml-1 shrink-0">
              {BUILTIN_PRESET_MODELS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    model.id === preset.id
                      ? 'mx-chip-active border'
                      : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] border border-transparent'
                  }`}
                >
                  {preset.name.split(' · ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Center: Tracking Mode Segmented Switcher */}
          <div className="hidden md:flex items-center gap-0.5 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5 shrink-0">
            {trackingModes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, trackingMode: m.id }))}
                className={`whitespace-nowrap inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  settings.trackingMode === m.id
                    ? 'mx-btn-pearl'
                    : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* Right: Primary Creation + Credits/Provider Pill + Recording/Export */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl mx-btn-pearl px-2.5 py-1.5 text-[11.5px] font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.createBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setProviderModalOpen(true)}
              title="AI 通道与积分配置"
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition cursor-pointer ${
                hasRemoteKey
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                  : 'border-[rgba(228,207,169,0.3)] bg-[var(--mx-champagne-soft)] text-[var(--mx-champagne)]'
              }`}
            >
              {activeProviderCfg.provider === 'mixel-credits' ? (
                <Coins className="w-3.5 h-3.5" />
              ) : (
                <KeyRound className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline font-mono-num">{providerPillLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setVaultOpen(true)}
              title="模型资产库"
              className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl mx-btn-ghost px-2 py-1.5 text-[11.5px] font-medium cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">资产库</span>
            </button>

            <button
              type="button"
              onClick={handleToggleRecord}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold transition cursor-pointer ${
                isRecording
                  ? 'border-rose-500 bg-rose-600 text-white animate-pulse'
                  : 'mx-btn-ghost'
              }`}
            >
              {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Video className="w-3.5 h-3.5" />}
              <span className="hidden 2xl:inline">{isRecording ? t.recordStop : t.recordStart}</span>
            </button>

            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl mx-btn-ghost px-2.5 py-1.5 text-[11.5px] font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.exportBtn}</span>
            </button>

            <div className="relative hidden sm:flex items-center">
              <Globe className="w-3.5 h-3.5 text-[var(--mx-text-muted)] absolute left-2 pointer-events-none" />
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleId)}
                className="rounded-xl border border-[var(--mx-border)] bg-[var(--mx-surface-raised)] pl-7 pr-2 py-1.5 text-[11px] font-medium cursor-pointer"
              >
                {LOCALE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {!urlOpts.embedded && (
              <button
                type="button"
                aria-label="Toggle Theme"
                onClick={() => setDark((d) => !d)}
                className="p-1.5 rounded-xl mx-btn-ghost cursor-pointer"
              >
                {dark ? <Sun className="w-4 h-4 text-[var(--mx-champagne)]" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
          </div>
        </header>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {!urlOpts.clean && (
          <div className="hidden lg:flex h-full">
            <LeftLayerDock
              model={model}
              historyRecords={historyRecords}
              loadingRecordId={loadingRecordId}
              highlightedPartId={highlightedPartId}
              hasApiKey={hasRemoteKey}
              onTogglePartVisible={handleTogglePartVisible}
              onMovePartZ={handleMovePartZ}
              onHighlightPart={setHighlightedPartId}
              onRegeneratePart={handleRegeneratePart}
              onOpenCreator={() => setCreatorOpen(true)}
              onSelectHistoryRecord={handleSelectHistoryRecord}
              onSelectPreset={handleSelectPreset}
              onOpenHistory={() => setVaultOpen(true)}
              onQuickImport={() => importInputRef.current?.click()}
            />
          </div>
        )}

        {/* Center WebGL2 Live2D Stage */}
        <main className="flex-1 min-w-0 h-full relative">
          <StageViewport
            ref={stageRef}
            model={model}
            activeParts={solvedWardrobe.parts}
            manualParams={params}
            manualExpressionActive={activeExpression !== 'normal'}
            manualSliderCooldownUntil={sliderCooldownUntil}
            settings={settings}
            trackingConfig={trackingConfig}
            activeMotion={activeMotion}
            isRecording={isRecording}
            blinkSlowMo={blinkSlowMo}
            highlightedPartId={highlightedPartId}
            resetCameraTrigger={resetCameraTrigger}
            cleanMode={urlOpts.clean}
            onFpsUpdate={setFps}
            onIdleLabelChange={setIdleLabel}
            onTelemetryUpdate={setTelemetry}
            onWebcamError={setWebcamError}
            onLandmarksChange={handleLandmarksChange}
            onMotionComplete={() => setActiveMotion(null)}
          />

          {/* Top-Left Obsidian Glass Telemetry Pill */}
          {!urlOpts.clean && (
            <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-1.5 flex-wrap">
              <div className="mx-glass rounded-full px-3 py-1 text-[10.5px] font-mono-num flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{fps} FPS</span>
                <span className="opacity-35">·</span>
                <span>{model.parts.length} 层</span>
                {idleLabel && settings.trackingMode === 'auto' && (
                  <>
                    <span className="opacity-35">·</span>
                    <span className="text-[var(--mx-champagne)] font-sans font-semibold">{idleLabel}</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Top-Right Quick Stage Tools: Test Blink, 0.25x Slow-Mo, Reset Camera */}
          {!urlOpts.clean && (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                title="立即触发一次自然帘幕眨眼"
                onClick={() => stageRef.current?.triggerBlink(false)}
                className="mx-glass rounded-full px-2.5 py-1.5 text-[11px] font-medium inline-flex items-center gap-1.5 hover:border-[var(--mx-champagne)] transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                <span className="hidden sm:inline">眨眼</span>
              </button>
              <button
                type="button"
                title="0.25x 慢放眨眼检视"
                onClick={() => {
                  setBlinkSlowMo((v) => !v);
                  stageRef.current?.triggerBlink(false);
                }}
                className={`rounded-full px-2.5 py-1.5 text-[11px] font-mono-num inline-flex items-center gap-1 transition cursor-pointer border ${
                  blinkSlowMo ? 'mx-chip-active backdrop-blur-md' : 'mx-glass hover:border-[var(--mx-border-strong)]'
                }`}
              >
                <Timer className="w-3 h-3" />
                <span>0.25×</span>
              </button>
              <button
                type="button"
                title="重置镜头"
                onClick={() => setResetCameraTrigger((n) => n + 1)}
                className="mx-glass p-1.5 rounded-full hover:border-[var(--mx-border-strong)] transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </main>

        {/* Desktop Right 5-Tab Inspector */}
        {!urlOpts.clean && (
          <div className="hidden lg:flex h-full">
            <RightInspector
              t={t}
              model={model}
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              params={params}
              activeExpression={activeExpression}
              activeVowel={activeVowel}
              settings={settings}
              trackingConfig={trackingConfig}
              telemetry={telemetry}
              webcamError={webcamError}
              wardrobeState={wardrobeState}
              effectiveArmPose={solvedWardrobe.effectiveArmPose}
              armPoseBlockedByCoat={solvedWardrobe.armPoseBlockedByCoat}
              blinkSlowMo={blinkSlowMo}
              onSelectExpression={handleSelectExpression}
              onSelectVowel={handleSelectVowel}
              onTriggerMotion={(id) => setActiveMotion({ id, startedAt: performance.now() })}
              onTriggerBlink={(dbl) => stageRef.current?.triggerBlink(dbl)}
              onToggleBlinkSlowMo={() => {
                setBlinkSlowMo((v) => !v);
                stageRef.current?.triggerBlink(false);
              }}
              onParamChange={handleParamChange}
              onResetParams={() => {
                setParams({ ...DEFAULT_RIG_PARAMS });
                setActiveExpression('normal');
                setActiveVowel('REST');
              }}
              onSettingsChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              onTrackingConfigChange={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
              onCalibrateNeutral={() => {
                stageRef.current?.calibrateWebcamNeutral();
                showToast('已将当前姿态归零为中性面捕基准');
              }}
              onEquipWardrobe={(slot, itemId) =>
                setWardrobeState((prev) => ({
                  ...prev,
                  equipped: { ...prev.equipped, [slot]: itemId },
                }))
              }
              onSelectArmPose={(pose) => setWardrobeState((prev) => ({ ...prev, armPose: pose }))}
            />
          </div>
        )}

        {/* MOBILE NON-BLOCKING 42dvh GLASS BOTTOM SHEET */}
        {!urlOpts.clean && mobileSheet && (
          <div className="lg:hidden fixed inset-x-0 bottom-14 z-30 h-[42dvh] rounded-t-2xl mx-glass-dense flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--mx-border)] shrink-0">
              <div className="w-8 h-1 rounded-full bg-[var(--mx-border-strong)] mx-auto" />
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setMobileSheet(null)}
                className="absolute right-3 p-1 rounded-lg hover:bg-[var(--mx-surface-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {mobileSheet === 'layers' ? (
                <LeftLayerDock
                  isMobileDrawer
                  model={model}
                  historyRecords={historyRecords}
                  loadingRecordId={loadingRecordId}
                  highlightedPartId={highlightedPartId}
                  hasApiKey={hasRemoteKey}
                  onTogglePartVisible={handleTogglePartVisible}
                  onMovePartZ={handleMovePartZ}
                  onHighlightPart={setHighlightedPartId}
                  onRegeneratePart={handleRegeneratePart}
                  onOpenCreator={() => {
                    setMobileSheet(null);
                    setCreatorOpen(true);
                  }}
                  onSelectHistoryRecord={handleSelectHistoryRecord}
                  onSelectPreset={handleSelectPreset}
                  onOpenHistory={() => {
                    setMobileSheet(null);
                    setVaultOpen(true);
                  }}
                  onQuickImport={() => importInputRef.current?.click()}
                />
              ) : (
                <RightInspector
                  isMobileDrawer
                  t={t}
                  model={model}
                  activeTab={mobileSheet}
                  onTabChange={(tab) => setMobileSheet(tab)}
                  params={params}
                  activeExpression={activeExpression}
                  activeVowel={activeVowel}
                  settings={settings}
                  trackingConfig={trackingConfig}
                  telemetry={telemetry}
                  webcamError={webcamError}
                  wardrobeState={wardrobeState}
                  effectiveArmPose={solvedWardrobe.effectiveArmPose}
                  armPoseBlockedByCoat={solvedWardrobe.armPoseBlockedByCoat}
                  blinkSlowMo={blinkSlowMo}
                  onSelectExpression={handleSelectExpression}
                  onSelectVowel={handleSelectVowel}
                  onTriggerMotion={(id) => setActiveMotion({ id, startedAt: performance.now() })}
                  onTriggerBlink={(dbl) => stageRef.current?.triggerBlink(dbl)}
                  onToggleBlinkSlowMo={() => {
                    setBlinkSlowMo((v) => !v);
                    stageRef.current?.triggerBlink(false);
                  }}
                  onParamChange={handleParamChange}
                  onResetParams={() => {
                    setParams({ ...DEFAULT_RIG_PARAMS });
                    setActiveExpression('normal');
                    setActiveVowel('REST');
                  }}
                  onSettingsChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
                  onTrackingConfigChange={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
                  onCalibrateNeutral={() => stageRef.current?.calibrateWebcamNeutral()}
                  onEquipWardrobe={(slot, itemId) =>
                    setWardrobeState((prev) => ({
                      ...prev,
                      equipped: { ...prev.equipped, [slot]: itemId },
                    }))
                  }
                  onSelectArmPose={(pose) => setWardrobeState((prev) => ({ ...prev, armPose: pose }))}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM NAVIGATION (< lg) */}
      {!urlOpts.clean && (
        <nav className="lg:hidden h-14 shrink-0 border-t border-[var(--mx-border)] bg-[var(--mx-surface)]/95 backdrop-blur-md grid grid-cols-5 px-1 z-30">
          {[
            { id: 'layers' as MobileSheetMode, label: '角色/层', icon: <Layers className="w-4 h-4" /> },
            { id: 'expr' as MobileSheetMode, label: t.tabExpr, icon: <Smile className="w-4 h-4" /> },
            { id: 'wardrobe' as MobileSheetMode, label: t.tabWardrobe, icon: <Shirt className="w-4 h-4" /> },
            { id: 'physics' as MobileSheetMode, label: t.tabPhysics, icon: <Wind className="w-4 h-4" /> },
            { id: 'rig' as MobileSheetMode, label: t.tabRig, icon: <Crosshair className="w-4 h-4" /> },
          ].map((item) => {
            const active = mobileSheet === item.id;
            return (
              <button
                key={String(item.id)}
                type="button"
                onClick={() => setMobileSheet((curr) => (curr === item.id ? null : item.id))}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                  active ? 'text-[var(--mx-champagne)]' : 'text-[var(--mx-text-muted)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full mx-glass-dense px-4 py-2 text-xs font-medium text-[var(--mx-text)]">
          {toast}
        </div>
      )}

      {/* ORIGINAL MIXEL MODALS */}
      <CreatorWorkbenchModal
        open={creatorOpen}
        initialImageUrl={droppedImageUrl}
        onClose={() => {
          setCreatorOpen(false);
          setDroppedImageUrl(null);
        }}
        onOpenProviderSettings={() => setProviderModalOpen(true)}
        onModelCreated={(created) => {
          void handleModelCreated(created);
        }}
      />

      <ProviderCreditsModal
        open={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        onSaved={() => {
          void refreshProviderHealth();
          showToast('AI 通道与积分配置已更新');
        }}
      />

      <ExportModal
        open={exportModalOpen}
        model={model}
        getCanvas={() => stageRef.current?.getCanvas() || null}
        onClose={() => setExportModalOpen(false)}
      />

      <AssetVaultDrawer
        open={vaultOpen}
        activeModelId={model.id}
        history={historyRecords}
        onClose={() => setVaultOpen(false)}
        onSelectPreset={(preset) => handleSelectPreset(preset.id)}
        onSelectHistory={(id) => {
          void handleSelectHistoryRecord(id);
        }}
        onRenameHistory={(id, nextName) => {
          void renameHistoryModel(id, nextName).then(() => {
            if (model.id === id) setModel((m) => ({ ...m, name: nextName }));
            return refreshHistory();
          });
        }}
        onDeleteHistory={(id) => {
          void deleteHistoryModel(id).then(() => refreshHistory());
        }}
        onClearHistory={() => {
          void clearAllHistory().then(() => refreshHistory());
        }}
        onImportRigFile={(file) => {
          void handleImportFile(file).catch((err) => showToast(err?.message || '导入失败'));
        }}
        onExportBackup={() => {
          void loadAllHistoryModels()
            .then((all) => exportHistoryBackupZip(all))
            .then(() => showToast('已导出完整模型资产库备份包'))
            .catch((err) => showToast(err?.message || '备份失败'));
        }}
      />
    </div>
  );
}

export default App;
