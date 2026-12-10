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
  Music,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Shirt,
  Sliders,
  Smile,
  Sparkles,
  Square,
  Sun,
  Timer,
  Video,
  Volume2,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import {
  appendGeneratedWardrobeItem,
  createInitialWardrobeState,
  DEFAULT_RIG_PARAMS,
  exportHistoryBackupZip,
  EXPRESSION_PRESETS,
  importRigFromFile,
  parseVoiceScript,
  resolveExpressionOverrides,
  resolveRoomAudioDefaults,
  resolveVoiceProfileForModel,
  SHOWREEL_PRESETS,
  solveWardrobeParts,
  TeaseDialoguePicker,
  VOWEL_PRESETS,
  type AvatarLandmarks,
  type AvatarModel,
  type CameraPresetId,
  type CustomStageProp,
  type ExpressionId,
  type FaceTrackingConfig,
  type HistoryRecordMeta,
  type HslTint,
  type MotionId,
  type PartRole,
  type RecolorChannelId,
  type RecolorMap,
  type RigParams,
  type RigPart,
  type SavedLook,
  type StageBackground,
  type StageLighting,
  type StageStickerId,
  type TeaseZone,
  type TrackingMode,
  type TrackingTelemetry,
  type ViewerSettings,
  type VowelId,
  type WardrobeSlotId,
  type WardrobeState,
} from '@mixel/live2d-engine';
import { postProcessExtractedPartInBrowser } from '@mixel/live2d-creator';
import { BUILTIN_PRESET_MODELS, isBuiltinPresetId, PRESET_HIZUKI_SAYA } from './data/builtinModels';
import {
  DEFAULT_STUDIO_LOCALE,
  fmt,
  LOCALE_OPTIONS,
  resolveStudioLocale,
  TRANSLATIONS,
  type LocaleId,
} from './i18n/translations';
import {
  checkApiHealth,
  getHostBridge,
  getStoredApiConfig,
  initHostBridgeListener,
  isHostedCreditsConnected,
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
import { exportCanvasPngSnapshot } from './utils/mixelExporter';
import { openObsPopoutWindow } from './utils/obsBroadcast';
import { loadStoredTtsSettings, studioAudioEngine } from './utils/studioAudioEngine';
import { StageViewport, type StageViewportHandle } from './studio/StageViewport';
import { DirectorDock } from './studio/DirectorDock';
import { LeftLayerDock } from './studio/LeftLayerDock';
import { RightInspector, type InspectorTab } from './studio/RightInspector';
import { ExportModal } from './studio/ExportModal';
import { CreatorWorkbenchModal } from './studio/CreatorWorkbenchModal';
import { ProviderCreditsModal } from './studio/ProviderCreditsModal';
import { AssetVaultDrawer } from './studio/AssetVaultDrawer';

type MobileSheetMode = null | 'layers' | InspectorTab;
const LOCALE_STORAGE_KEY = 'mixel_studio_locale_v2';
const LIGHTING_CYCLE: StageLighting[] = ['atelier', 'prism', 'sunset', 'moonlight', 'flat'];

const VALID_STICKER_IDS = new Set<StageStickerId>([
  'sweat',
  'anger',
  'sparkle',
  'hearts',
  'question',
  'blush_lines',
  'cat_ears',
  'shades',
]);

function resolvePresetByQuery(raw: string | null): AvatarModel | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (key === 'hizuki-saya' || key === 'preset-hizuki-saya' || key === 'saya' || key === 'hizuki') {
    return BUILTIN_PRESET_MODELS.find((m) => m.id === 'preset-hizuki-saya') || null;
  }
  if (key === 'kuroha-rin' || key === 'preset-kuroha-rin' || key === 'kuroha') {
    return BUILTIN_PRESET_MODELS.find((m) => m.id === 'preset-kuroha-rin') || null;
  }
  if (key === 'mixel-chan' || key === 'preset-mixel-chan' || key === 'mixel-chan-neko') {
    return BUILTIN_PRESET_MODELS.find((m) => m.id === 'preset-mixel-chan') || null;
  }
  if (key === 'serena-lite' || key === 'preset-serena-lite' || key === 'serena') {
    return BUILTIN_PRESET_MODELS.find((m) => m.id === 'preset-serena-lite') || null;
  }
  return BUILTIN_PRESET_MODELS.find((m) => m.id.toLowerCase() === key) || null;
}

export function App() {
  // Parse OBS / Embed / Showcase URL query params (`?clean=1&embed=1&showcase=1&model=mixel-chan&cam=bust&stickers=cat_ears,sparkle&create=1`)
  const urlOpts = useMemo(() => {
    const sp = new URLSearchParams(window.location.search);
    const clean = sp.get('clean') === '1';
    const obsOut = sp.get('obs_out') === '1';
    const showcase = sp.get('showcase') === '1';
    const openCreate = sp.get('create') === '1';
    const embedded = sp.get('embed') === '1' || getHostBridge()?.mode === 'embedded';
    const modelParam = sp.get('model');
    const rawCam = sp.get('cam');
    const cam: CameraPresetId =
      rawCam === 'bust' || rawCam === 'closeup' || rawCam === 'full' ? rawCam : 'full';
    const rawStickers = (sp.get('stickers') || '')
      .split(',')
      .map((x) => x.trim() as StageStickerId)
      .filter((x) => VALID_STICKER_IDS.has(x));
    const rawBg = sp.get('bg');
    const presetFromUrl = resolvePresetByQuery(modelParam);
    const defaultBg: StageBackground = presetFromUrl?.pseudo3DBackdrop?.length ? 'scene' : 'ink';
    const bg: StageBackground =
      rawBg === 'chroma' || rawBg === 'grid' || rawBg === 'ink' || rawBg === 'paper' || rawBg === 'scene'
        ? rawBg
        : defaultBg;
    const rawMode = sp.get('mode');
    const mode: TrackingMode =
      rawMode === 'webcam' || rawMode === 'cursor' || rawMode === 'manual' || rawMode === 'auto'
        ? rawMode
        : 'auto';
    const langParam = sp.get('lang');
    return { clean, obsOut, showcase, openCreate, embedded, modelParam, cam, stickers: rawStickers, bg, mode, langParam };
  }, []);

  const initialModel = useMemo(
    () => resolvePresetByQuery(urlOpts.modelParam) || PRESET_HIZUKI_SAYA,
    [urlOpts.modelParam]
  );

  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mixel_studio_theme_v2');
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  // Default strictly to English ('en'), honoring explicit ?lang= or user's saved Studio language
  const [locale, setLocale] = useState<LocaleId>(() => {
    if (urlOpts.langParam) return resolveStudioLocale(urlOpts.langParam);
    try {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved) return resolveStudioLocale(saved);
    } catch {
      // ignore
    }
    return DEFAULT_STUDIO_LOCALE;
  });
  const userPickedLocaleRef = useRef(false);
  const t = TRANSLATIONS[locale];

  const handleLocaleChange = useCallback((next: LocaleId) => {
    userPickedLocaleRef.current = true;
    setLocale(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('mixel_studio_theme_v2', dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  const [model, setModel] = useState<AvatarModel>(initialModel);
  const [params, setParams] = useState<RigParams>({ ...DEFAULT_RIG_PARAMS });
  const [activeExpression, setActiveExpression] = useState<ExpressionId>('normal');
  const [expressionIntensity, setExpressionIntensity] = useState<number>(1.0);
  const [activeVowel, setActiveVowel] = useState<VowelId>('REST');
  const [activeMotion, setActiveMotion] = useState<{ id: MotionId; startedAt: number } | null>(null);
  const [activeCameraPreset, setActiveCameraPreset] = useState<CameraPresetId>(urlOpts.cam);
  const [activeShowreelId, setActiveShowreelId] = useState<string | null>(null);
  const [activeStickers, setActiveStickers] = useState<StageStickerId[]>(urlOpts.stickers);
  const [customProps, setCustomProps] = useState<CustomStageProp[]>([]);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [customBgMedia, setCustomBgMedia] = useState<{ url: string; kind: 'image' | 'video' } | null>(null);
  const [aiWardrobeBusy, setAiWardrobeBusy] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(() => studioAudioEngine.getState().bgmPlaying);

  useEffect(() => {
    return studioAudioEngine.subscribe(() => {
      setBgmPlaying(studioAudioEngine.getState().bgmPlaying);
    });
  }, []);
  const [savedLooksByModel, setSavedLooksByModel] = useState<Record<string, SavedLook[]>>(() => {
    try {
      const raw = localStorage.getItem('mixel_live2d_saved_looks_v2');
      return raw ? (JSON.parse(raw) as Record<string, SavedLook[]>) : {};
    } catch {
      return {};
    }
  });
  const [sliderCooldownUntil, setSliderCooldownUntil] = useState(0);
  const [blinkSlowMo, setBlinkSlowMo] = useState(false);

  const [wardrobeState, setWardrobeState] = useState<WardrobeState>(() =>
    createInitialWardrobeState(initialModel.wardrobe)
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
    lighting: 'atelier',
    virtualRoom: 'cyber_desk',
    roomLightBlend: 0.72,
    showForegroundDesk: false,
    bgBlur: 0,
    showDirectorFrame: true,
    animePassesEnabled: true,
  });

  // Phase A1: Auto-match BGM track & procedural room ambience when switching 3D rooms (respects muted-by-default!)
  useEffect(() => {
    if (urlOpts.obsOut) return;
    const st = studioAudioEngine.getState();
    if (!st.autoMatchRoom) return;
    const defaults = resolveRoomAudioDefaults(settings.background, settings.virtualRoom);
    if (st.bgmPlaying && st.bgmTrackId !== 'custom' && st.bgmTrackId !== defaults.trackId) {
      void studioAudioEngine.playBgm(defaults.trackId);
    }
    if ((st.bgmPlaying || st.ambience !== 'none') && st.ambience !== defaults.ambience) {
      studioAudioEngine.setAmbience(defaults.ambience);
    }
  }, [settings.background, settings.virtualRoom, urlOpts.obsOut]);

  const [trackingConfig, setTrackingConfig] = useState<FaceTrackingConfig>({
    mirror: true,
    privacyMode: true,
    smoothing: 0.66,
    headSensitivity: 1.0,
    eyeSensitivity: 1.0,
    mouthSensitivity: 1.05,
    audioLipSync: false,
    preset: 'natural',
    hybridLipSync: true,
    positionParallax: true,
    autoAfkSleep: true,
    autoEmotionBoost: true,
    deadzone: 0.03,
    invertYaw: false,
    invertPitch: false,
  });

  const [fps, setFps] = useState(60);
  const [idleActId, setIdleActId] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<TrackingTelemetry | null>(null);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [highlightedPartId, setHighlightedPartId] = useState<string | null>(null);
  const [soloPartId, setSoloPartId] = useState<string | null>(null);
  const [resetCameraTrigger, setResetCameraTrigger] = useState(0);

  // Panels & Modals (distinct from KomaRig 3-column: Left Layers Deck is slide-out on demand, Right Inspector open on md+)
  const [leftDeckOpen, setLeftDeckOpen] = useState(false);
  const [rightInspectorOpen, setRightInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('expr');
  const [mobileSheet, setMobileSheet] = useState<MobileSheetMode>(null);
  const [creatorOpen, setCreatorOpen] = useState(() => urlOpts.openCreate && !urlOpts.showcase);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [droppedImageUrl, setDroppedImageUrl] = useState<string | null>(null);

  // Recording, Toast & Phase A2 Interactive Japanese Teasing Dialogue
  const [isRecording, setIsRecording] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{ jaText: string; subtitle?: string } | null>(null);
  const teasePickerRef = useRef(new TeaseDialoguePicker());
  const dialogueClearTimerRef = useRef<number | null>(null);
  const teaseExprResetTimerRef = useRef<number | null>(null);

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
  const showreelTimersRef = useRef<number[]>([]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3000);
  }, []);

  const stopShowreel = useCallback(() => {
    for (const tid of showreelTimersRef.current) {
      window.clearTimeout(tid);
    }
    showreelTimersRef.current = [];
    setActiveShowreelId(null);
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
      const host = getHostBridge();
      if (host?.locale && !userPickedLocaleRef.current) {
        setLocale(resolveStudioLocale(host.locale));
      }
      void refreshProviderHealth();
    };
    window.addEventListener('mixel:host-updated', onHostUpdated);
    void refreshProviderHealth();
    void refreshHistory().then(async () => {
      if (urlOpts.modelParam || urlOpts.showcase) return;
      const savedId = getActiveModelId();
      if (savedId && !isBuiltinPresetId(savedId)) {
        const restored = await loadHistoryModel(savedId);
        if (restored) setModel(restored);
      }
    });
    if (urlOpts.cam !== 'full') {
      window.setTimeout(() => {
        stageRef.current?.applyCameraPreset(urlOpts.cam);
      }, 120);
    }
    return () => {
      window.removeEventListener('mixel:host-updated', onHostUpdated);
      stopShowreel();
    };
  }, [refreshProviderHealth, refreshHistory, stopShowreel, urlOpts.cam, urlOpts.modelParam, urlOpts.showcase]);

  const applyModel = useCallback((next: AvatarModel) => {
    setModel(next);
    setActiveModelId(next.id);
    setWardrobeState(createInitialWardrobeState(next.wardrobe));
    studioAudioEngine.stopVoice();
    teasePickerRef.current.reset();
    setActiveDialogue(null);
    setSoloPartId(null);
    setActiveCameraPreset('full');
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
  const activeProviderMeta = t.providers[activeProviderCfg.provider];
  const hostBridge = getHostBridge();
  const hostedConnected = isHostedCreditsConnected();

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const found = BUILTIN_PRESET_MODELS.find((m) => m.id === presetId);
      if (found) {
        applyModel(found);
        const name = t.builtinModels[found.id]?.name || found.name;
        showToast(fmt(t.toastSwitchedModel, { name }));
      }
    },
    [applyModel, showToast, t]
  );

  const handleSelectHistoryRecord = useCallback(
    async (id: string) => {
      setLoadingRecordId(id);
      try {
        const loaded = await loadHistoryModel(id);
        if (loaded) {
          applyModel(loaded);
          showToast(fmt(t.toastLoadedLocal, { name: loaded.name }));
        }
      } finally {
        setLoadingRecordId(null);
      }
    },
    [applyModel, showToast, t]
  );

  const handleModelCreated = useCallback(
    async (created: AvatarModel) => {
      await saveHistoryModel(created, 'created').catch(() => {});
      await refreshHistory();
      applyModel(created);
      showToast(fmt(t.toastNewModelLoaded, { name: created.name }));
    },
    [applyModel, refreshHistory, showToast, t]
  );

  const handleImportFile = useCallback(
    async (file: File) => {
      const res = await importRigFromFile(file);
      if (res.kind === 'single') {
        await saveHistoryModel(res.model, 'imported').catch(() => {});
        await refreshHistory();
        applyModel(res.model);
        showToast(fmt(t.toastImportedSingle, { name: res.model.name, count: res.model.parts.length }));
      } else {
        for (const m of res.models) {
          await saveHistoryModel(m, 'imported').catch(() => {});
        }
        await refreshHistory();
        applyModel(res.models[0]);
        showToast(fmt(t.toastImportedBatch, { count: res.models.length }));
      }
    },
    [applyModel, refreshHistory, showToast, t]
  );

  const handleSelectExpression = useCallback(
    (id: ExpressionId, customIntensity?: number) => {
      const nextInt = customIntensity ?? expressionIntensity;
      setActiveExpression(id);
      const overrides = resolveExpressionOverrides(id, nextInt);
      setParams((p) => ({ ...p, ...overrides }));
    },
    [expressionIntensity]
  );

  const handleExpressionIntensityChange = useCallback(
    (val: number) => {
      setExpressionIntensity(val);
      if (activeExpression !== 'normal') {
        const overrides = resolveExpressionOverrides(activeExpression, val);
        setParams((p) => ({ ...p, ...overrides }));
      }
    },
    [activeExpression]
  );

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

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setActiveCameraPreset(preset);
    stageRef.current?.applyCameraPreset(preset);
  }, []);

  const handleRunShowreel = useCallback(
    (reelId: string) => {
      stopShowreel();
      const reel = SHOWREEL_PRESETS.find((r) => r.id === reelId);
      if (!reel) return;
      setActiveShowreelId(reel.id);
      showToast(fmt(t.toastShowreelStarted, { name: t.showreels[reel.id] || reel.label }));

      let elapsed = 0;
      reel.cues.forEach((cue) => {
        const tid = window.setTimeout(() => {
          handleSelectExpression(cue.expression, 1.0);
          setActiveMotion({ id: cue.motion, startedAt: performance.now() });
        }, elapsed);
        showreelTimersRef.current.push(tid);
        elapsed += cue.delayMs;
      });

      const endTid = window.setTimeout(() => {
        setActiveShowreelId(null);
        handleSelectExpression('normal', 1.0);
      }, elapsed + 300);
      showreelTimersRef.current.push(endTid);
    },
    [handleSelectExpression, showToast, stopShowreel, t]
  );

  const showDialogueTimed = useCallback((dialogue: { jaText: string; subtitle?: string } | null, maxMs = 6800) => {
    if (dialogueClearTimerRef.current) {
      window.clearTimeout(dialogueClearTimerRef.current);
      dialogueClearTimerRef.current = null;
    }
    setActiveDialogue(dialogue);
    if (dialogue && maxMs > 0) {
      dialogueClearTimerRef.current = window.setTimeout(() => {
        setActiveDialogue(null);
        dialogueClearTimerRef.current = null;
      }, maxMs);
    }
  }, []);

  // Phase A2: Interactive Japanese Teasing Voice & Emotion Reactions when clicking/poking/patting the character
  const triggerTeaseLine = useCallback(
    async (zone: TeaseZone, forceSpeak = false) => {
      if (urlOpts.obsOut) return;
      const ttsCfg = loadStoredTtsSettings();
      if (!forceSpeak && ttsCfg.teaseOnClick === false) {
        if (zone === 'head_pat') showToast(t.patReactionToast);
        return;
      }

      const line = teasePickerRef.current.pick(model.id, zone);
      if (!line) return;

      const profile = resolveVoiceProfileForModel(model.id);
      const parsed = parseVoiceScript(line.jaScript);
      const subtitle = line.subtitles[locale] || line.subtitles.en;

      if (teaseExprResetTimerRef.current) {
        window.clearTimeout(teaseExprResetTimerRef.current);
        teaseExprResetTimerRef.current = null;
      }

      showDialogueTimed({ jaText: parsed.plainText, subtitle }, 7200);

      let setExprByTease = false;
      const scheduleRelax = (delayMs: number) => {
        if (dialogueClearTimerRef.current) window.clearTimeout(dialogueClearTimerRef.current);
        dialogueClearTimerRef.current = window.setTimeout(() => {
          setActiveDialogue(null);
          dialogueClearTimerRef.current = null;
        }, delayMs);
        if (setExprByTease) {
          if (teaseExprResetTimerRef.current) window.clearTimeout(teaseExprResetTimerRef.current);
          teaseExprResetTimerRef.current = window.setTimeout(() => {
            handleSelectExpression('normal', 1.0);
            teaseExprResetTimerRef.current = null;
          }, delayMs + 250);
        }
      };

      try {
        await studioAudioEngine.speakScript(
          line.jaScript,
          ttsCfg,
          locale,
          {
            onExpression: (id) => {
              setExprByTease = true;
              handleSelectExpression(id, 1.0);
            },
            onMotion: (id) => setActiveMotion({ id, startedAt: performance.now() }),
            onEnd: () => scheduleRelax(1700),
          },
          {
            fallbackToBrowserOnError: true,
            overrideLang: 'ja-JP',
            overrideHostedVoice: profile.hostedVoiceId,
            overridePitch: profile.browserPitch,
            overrideRate: profile.browserRate,
          }
        );
      } catch {
        // Silent environments (e.g. headless browsers) still show the interactive bubble & expression!
        parsed.cues.forEach((cue) => {
          if (cue.kind === 'expression') {
            setExprByTease = true;
            handleSelectExpression(cue.id as ExpressionId, 1.0);
          } else {
            setActiveMotion({ id: cue.id as MotionId, startedAt: performance.now() });
          }
        });
        scheduleRelax(3200);
      }
    },
    [handleSelectExpression, locale, model.id, showDialogueTimed, showToast, t.patReactionToast, urlOpts.obsOut]
  );

  const handleToggleMicLipSync = useCallback(() => {
    setTrackingConfig((curr) => {
      const next = !curr.audioLipSync;
      if (next) showToast(t.toastMicEnabled);
      return { ...curr, audioLipSync: next };
    });
  }, [showToast, t]);

  const handleCycleLighting = useCallback(() => {
    setSettings((s) => {
      const curr = s.lighting ?? 'atelier';
      const idx = LIGHTING_CYCLE.indexOf(curr);
      const next = LIGHTING_CYCLE[(idx + 1) % LIGHTING_CYCLE.length];
      return { ...s, lighting: next };
    });
  }, []);

  const handleToggleRecord = async () => {
    if (!stageRef.current) return;
    if (!isRecording) {
      try {
        const info = stageRef.current.startRecording();
        setIsRecording(true);
        showToast(fmt(t.toastRecStarted, { w: info.width, h: info.height, ext: info.ext.toUpperCase() }));
      } catch (err: any) {
        showToast(err?.message || t.toastRecFailed);
      }
    } else {
      const res = await stageRef.current.stopRecording();
      setIsRecording(false);
      if (res) {
        const fname = triggerVideoDownload(res.blob, model.name, res.ext);
        showToast(fmt(t.toastRecSaved, { file: fname }));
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
      const [polished] = await postProcessExtractedPartInBrowser(
        { ...part, imageUrl: res.part.imageUrl, alignmentWarning: undefined },
        model.landmarks
      );
      const updatedModel: AvatarModel = {
        ...model,
        parts: model.parts.map((p) => (p.id === part.id ? polished : p)),
      };
      setModel(updatedModel);
      if (!isBuiltinPresetId(updatedModel.id)) {
        await saveHistoryModel(updatedModel).catch(() => {});
        await refreshHistory();
      }
      showToast(fmt(t.toastRegenDone, { name: part.name }));
    } catch (err: any) {
      showToast(err?.message || t.toastRegenFailed);
    }
  };

  // V2 Lookbook, Saved Looks, Custom Props & AI 1-Click Outfit Swap handlers
  const persistSavedLooks = useCallback((nextMap: Record<string, SavedLook[]>) => {
    setSavedLooksByModel(nextMap);
    try {
      localStorage.setItem('mixel_live2d_saved_looks_v2', JSON.stringify(nextMap));
    } catch {
      // ignore quota errors
    }
  }, []);

  const currentModelLooks = savedLooksByModel[model.id] || [];

  const handleChangeRecolorChannel = useCallback((channel: RecolorChannelId, tint: HslTint) => {
    setWardrobeState((prev) => ({
      ...prev,
      recolor: { ...(prev.recolor || {}), [channel]: tint },
    }));
  }, []);

  const handleApplyRecolorMap = useCallback((recolor: RecolorMap) => {
    setWardrobeState((prev) => ({ ...prev, recolor: { ...recolor } }));
  }, []);

  const handleSaveCurrentLook = useCallback(
    (name: string) => {
      const look: SavedLook = {
        id: `look_${Date.now().toString(36)}`,
        name,
        recolor: { ...(wardrobeState.recolor || {}) },
        equipped: { ...wardrobeState.equipped },
        armPose: wardrobeState.armPose,
        stickers: [...activeStickers],
      };
      const existing = savedLooksByModel[model.id] || [];
      persistSavedLooks({
        ...savedLooksByModel,
        [model.id]: [look, ...existing].slice(0, 12),
      });
      showToast(`Saved ${name}`);
    },
    [activeStickers, model.id, persistSavedLooks, savedLooksByModel, showToast, wardrobeState]
  );

  const handleApplySavedLook = useCallback(
    (look: SavedLook) => {
      setWardrobeState((prev) => ({
        ...prev,
        recolor: { ...(look.recolor || {}) },
        equipped: look.equipped ? { ...prev.equipped, ...look.equipped } : prev.equipped,
        armPose: look.armPose || prev.armPose,
      }));
      if (look.stickers) setActiveStickers([...look.stickers]);
      showToast(`Equipped ${look.name}`);
    },
    [showToast]
  );

  const handleDeleteSavedLook = useCallback(
    (lookId: string) => {
      const existing = savedLooksByModel[model.id] || [];
      persistSavedLooks({
        ...savedLooksByModel,
        [model.id]: existing.filter((l) => l.id !== lookId),
      });
    },
    [model.id, persistSavedLooks, savedLooksByModel]
  );

  const handleAddCustomProp = useCallback((prop: CustomStageProp) => {
    setCustomProps((prev) => [...prev, prop]);
    setSelectedPropId(prop.id);
  }, []);

  const handleUpdateProp = useCallback((id: string, patch: Partial<CustomStageProp>) => {
    setCustomProps((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const handleRemoveProp = useCallback((id: string) => {
    setCustomProps((prev) => prev.filter((p) => p.id !== id));
    setSelectedPropId((curr) => (curr === id ? null : curr));
  }, []);

  const handleGenerateAiWardrobe = useCallback(
    async (
      slot: Extract<WardrobeSlotId, 'dress' | 'coat' | 'headwear' | 'hair'>,
      prompt: string,
      label: string
    ) => {
      setAiWardrobeBusy(true);
      try {
        const roleMap: Record<typeof slot, PartRole> = {
          dress: 'dress',
          coat: 'coat',
          headwear: 'headwear',
          hair: 'front_hair',
        };
        const targetRole = roleMap[slot];
        const instruction =
          slot === 'headwear'
            ? `Design and draw ONLY this new headwear/accessory fitted cleanly onto the character's head in exact 1:1 canvas alignment: ${prompt}. REMOVE face, eyes, hair, and body completely. Solid flat #00FF00 chroma green background.`
            : slot === 'hair'
            ? `Redesign ONLY the character's front hair bangs & cheek locks in exact 1:1 alignment: ${prompt}. REMOVE face skin, eyes, body, and back hair. Solid flat #00FF00 chroma green background.`
            : `Redesign ONLY the character's ${slot === 'coat' ? 'outer coat/jacket layer' : 'outfit/dress with extended cylindrical neck plug'} fitted cleanly onto the character's exact torso silhouette and pose: ${prompt}. REMOVE head, face, and hair completely. Solid flat #00FF00 chroma green background.`;

        const res = await regeneratePartApi({
          sourceImageUrl: model.sourceImageUrl,
          role: targetRole,
          landmarks: model.landmarks,
          customInstruction: instruction,
        });
        const [polished] = await postProcessExtractedPartInBrowser(res.part, model.landmarks);
        const { model: nextModel, itemId } = appendGeneratedWardrobeItem(model, slot, label, polished);
        setModel(nextModel);
        setWardrobeState((prev) => ({
          ...prev,
          equipped: {
            ...(nextModel.wardrobe?.defaultEquipped || {}),
            ...prev.equipped,
            [slot]: itemId,
          },
        }));
        if (!isBuiltinPresetId(nextModel.id)) {
          await saveHistoryModel(nextModel).catch(() => {});
          await refreshHistory();
        }
        showToast(fmt(t.toastRegenDone, { name: label }));
      } catch (err: any) {
        showToast(err?.message || t.toastRegenFailed);
      } finally {
        setAiWardrobeBusy(false);
      }
    },
    [model, refreshHistory, showToast, t.toastRegenDone, t.toastRegenFailed]
  );

  const handleLandmarksChange = (nextLm: AvatarLandmarks) => {
    setModel((curr) => ({ ...curr, landmarks: nextLm }));
  };

  const handleTogglePartVisible = (partId: string) => {
    setModel((curr) => ({
      ...curr,
      parts: curr.parts.map((p) => (p.id === partId ? { ...p, visible: !p.visible } : p)),
    }));
  };

  const handleTogglePartSolo = (partId: string) => {
    setSoloPartId((curr) => (curr === partId ? null : partId));
  };

  const handleChangePartOpacity = (partId: string, opacity: number) => {
    setModel((curr) => ({
      ...curr,
      parts: curr.parts.map((p) => (p.id === partId ? { ...p, opacity: Math.max(0, Math.min(1, opacity)) } : p)),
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

  // Studio keyboard shortcuts (1-8 expressions, Space blink, R reset camera, F director frame, M wireframe)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        stageRef.current?.triggerBlink(false);
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'r') {
        setActiveCameraPreset('full');
        setResetCameraTrigger((n) => n + 1);
      } else if (key === 'f') {
        setSettings((s) => ({ ...s, showDirectorFrame: !s.showDirectorFrame }));
      } else if (key === 'm') {
        setSettings((s) => ({ ...s, showMesh: !s.showMesh }));
      } else if (/^[1-8]$/.test(key)) {
        const matched = EXPRESSION_PRESETS.find((ex) => ex.hotkey === key);
        if (matched) handleSelectExpression(matched.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectExpression]);

  const trackingModes: Array<{ id: TrackingMode; label: string; icon: React.ReactNode }> = [
    { id: 'auto', label: t.modeAuto, icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'cursor', label: t.modeCursor, icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { id: 'webcam', label: t.modeWebcam, icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'manual', label: t.modeManual, icon: <Sliders className="w-3.5 h-3.5" /> },
  ];

  const providerPillLabel =
    activeProviderCfg.provider === 'mixel-credits'
      ? hostedConnected && hostBridge?.user
        ? `✦ ${hostBridge.user.aiCreditsBalance.toLocaleString()} ${t.providerCreditsUnit}`
        : t.providerPillCredits
      : hasRemoteKey
      ? `${activeProviderMeta.shortLabel} · ${t.providerPillReady}`
      : t.providerPillSetup;

  const localizedIdleLabel = idleActId ? t.idleActs[idleActId] || idleActId : null;
  const currentLighting: StageLighting = settings.lighting ?? 'atelier';

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden bg-[var(--mx-bg)] text-[var(--mx-text)]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (!f) return;
        if (
          f.name.toLowerCase().endsWith('.zip') ||
          f.name.toLowerCase().endsWith('.livliv') ||
          f.name.toLowerCase().endsWith('.json')
        ) {
          void handleImportFile(f).catch((err) => showToast(err?.message || t.toastImportFailed));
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
        accept=".zip,.livliv,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleImportFile(f).catch((err) => showToast(err?.message || t.toastImportFailed));
        }}
      />

      {/* COMPACT DIRECTOR TOP BAR */}
      {!urlOpts.clean && !urlOpts.showcase && (
        <header className="h-12 shrink-0 px-2.5 lg:px-3.5 border-b border-[var(--mx-border)] bg-[var(--mx-surface)]/95 backdrop-blur-md flex items-center justify-between gap-2 z-30">
          {/* Left: Brand (standalone) + Cast Model Switcher */}
          <div className="flex items-center gap-2 min-w-0">
            {!urlOpts.embedded && (
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-7 h-7 rounded-lg bg-[#0c0d0e] border border-[rgba(230,203,153,0.45)] flex items-center justify-center text-[#f5f2ea] font-black text-xs shrink-0">
                  M
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[12.5px] font-bold tracking-tight whitespace-nowrap">
                  <span>{t.appName}</span>
                </div>
              </div>
            )}

            {/* Quick Cast Switcher */}
            <div className="hidden sm:flex items-center gap-0.5 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] p-0.5 shrink-0">
              {BUILTIN_PRESET_MODELS.map((preset) => {
                const label = t.builtinModels[preset.id]?.name || preset.name;
                return (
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
                    {label.split(' · ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center: 4 Tracking Modes */}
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

          {/* Right: Create, AI Channel, Record, Export, Locale, Inspector Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl mx-btn-pearl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.createBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setProviderModalOpen(true)}
              title={t.providerTitle}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                hasRemoteKey
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                  : 'border-[rgba(230,203,153,0.3)] bg-[var(--mx-champagne-soft)] text-[var(--mx-champagne)]'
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
              onClick={() => {
                const st = studioAudioEngine.getState();
                if (!st.bgmPlaying && st.autoMatchRoom) {
                  const defaults = resolveRoomAudioDefaults(settings.background, settings.virtualRoom);
                  void studioAudioEngine.playBgm(defaults.trackId);
                  if (defaults.ambience !== 'none') studioAudioEngine.setAmbience(defaults.ambience);
                } else {
                  studioAudioEngine.toggleBgm();
                }
              }}
              title={t.bgmQuickTooltip}
              className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                bgmPlaying ? 'mx-chip-cyan' : 'mx-btn-ghost'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              {bgmPlaying && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
            </button>

            <button
              type="button"
              onClick={handleToggleRecord}
              title={isRecording ? t.recordStop : t.recordStart}
              className={`whitespace-nowrap inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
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
              title={t.exportBtn}
              className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl mx-btn-ghost px-2 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.exportBtn}</span>
            </button>

            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-[var(--mx-text-muted)] absolute left-2 pointer-events-none" />
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => handleLocaleChange(e.target.value as LocaleId)}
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
                {dark ? <Sun className="w-3.5 h-3.5 text-[var(--mx-champagne)]" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            )}

            <button
              type="button"
              title={t.toggleInspectorTooltip}
              onClick={() => setRightInspectorOpen((v) => !v)}
              className="hidden md:inline-flex p-1.5 rounded-xl mx-btn-ghost cursor-pointer text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]"
            >
              {rightInspectorOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>
      )}

      {/* MAIN CINEMA STUDIO WORKSPACE */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* LEFT VERTICAL STUDIO TOOL RAIL (md+) — Distinct from KomaRig 3-column & LangCore bottom bar */}
        {!urlOpts.clean && !urlOpts.showcase && (
          <nav
            aria-label="Studio Rail"
            className="hidden md:flex w-[52px] shrink-0 h-full border-r border-[var(--mx-border)] bg-[var(--mx-bg-soft)] flex-col items-center py-2.5 gap-1.5 z-25"
          >
            <button
              type="button"
              title={t.railLayers}
              onClick={() => setLeftDeckOpen((v) => !v)}
              className={`w-9 h-9 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                leftDeckOpen
                  ? 'mx-chip-active'
                  : 'border-transparent text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-raised)] hover:text-[var(--mx-text)]'
              }`}
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              type="button"
              title={t.vaultBtn}
              onClick={() => setVaultOpen(true)}
              className="w-9 h-9 rounded-xl border border-transparent text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-raised)] hover:text-[var(--mx-text)] flex items-center justify-center transition cursor-pointer"
            >
              <Archive className="w-4 h-4" />
            </button>
            <button
              type="button"
              title={t.createBtn}
              onClick={() => setCreatorOpen(true)}
              className="w-9 h-9 rounded-xl border border-transparent text-[var(--mx-champagne)] hover:bg-[var(--mx-champagne-soft)] flex items-center justify-center transition cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
            </button>

            <div className="w-5 h-px bg-[var(--mx-border)] my-1" />

            {(
              [
                { id: 'expr' as InspectorTab, label: t.railPerform, icon: <Smile className="w-4 h-4" /> },
                { id: 'wardrobe' as InspectorTab, label: t.railWardrobe, icon: <Shirt className="w-4 h-4" /> },
                { id: 'params' as InspectorTab, label: t.railSculpt, icon: <Sliders className="w-4 h-4" /> },
                { id: 'physics' as InspectorTab, label: t.railStage, icon: <Wind className="w-4 h-4" /> },
                { id: 'rig' as InspectorTab, label: t.railRig, icon: <Crosshair className="w-4 h-4" /> },
              ] as const
            ).map((item) => {
              const active = rightInspectorOpen && inspectorTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    setInspectorTab(item.id);
                    setRightInspectorOpen(true);
                  }}
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                    active
                      ? 'mx-chip-cyan'
                      : 'border-transparent text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-raised)] hover:text-[var(--mx-text)]'
                  }`}
                >
                  {item.icon}
                </button>
              );
            })}
          </nav>
        )}

        {/* COLLAPSIBLE LEFT LAYER & CAST DECK (slides open cleanly on demand) */}
        {!urlOpts.clean && !urlOpts.showcase && leftDeckOpen && (
          <div className="hidden md:flex h-full z-20">
            <LeftLayerDock
              t={t}
              model={model}
              historyRecords={historyRecords}
              loadingRecordId={loadingRecordId}
              highlightedPartId={highlightedPartId}
              soloPartId={soloPartId}
              hasApiKey={hasRemoteKey}
              onTogglePartVisible={handleTogglePartVisible}
              onTogglePartSolo={handleTogglePartSolo}
              onChangePartOpacity={handleChangePartOpacity}
              onMovePartZ={handleMovePartZ}
              onHighlightPart={setHighlightedPartId}
              onRegeneratePart={handleRegeneratePart}
              onOpenCreator={() => setCreatorOpen(true)}
              onSelectHistoryRecord={handleSelectHistoryRecord}
              onSelectPreset={handleSelectPreset}
              onOpenHistory={() => setVaultOpen(true)}
              onQuickImport={() => importInputRef.current?.click()}
              onCloseDeck={() => setLeftDeckOpen(false)}
            />
          </div>
        )}

        {/* CENTER CINEMA LIVE2D STAGE */}
        <main className="flex-1 min-w-0 h-full relative">
          <StageViewport
            ref={stageRef}
            t={t}
            model={model}
            activeParts={solvedWardrobe.parts}
            manualParams={params}
            manualExpressionActive={activeExpression !== 'normal'}
            manualSliderCooldownUntil={sliderCooldownUntil}
            settings={settings}
            trackingConfig={trackingConfig}
            activeMotion={activeMotion}
            activeStickers={activeStickers}
            customProps={customProps}
            selectedPropId={selectedPropId}
            customBgMedia={customBgMedia}
            isRecording={isRecording}
            blinkSlowMo={blinkSlowMo}
            highlightedPartId={highlightedPartId}
            soloPartId={soloPartId}
            resetCameraTrigger={resetCameraTrigger}
            cleanMode={urlOpts.clean}
            obsOutMode={urlOpts.obsOut}
            onFpsUpdate={setFps}
            onIdleActChange={setIdleActId}
            onTelemetryUpdate={setTelemetry}
            onWebcamError={setWebcamError}
            onMicError={(err) => {
              if (err) {
                showToast(err);
                setTrackingConfig((c) => ({ ...c, audioLipSync: false }));
              }
            }}
            activeDialogue={activeDialogue}
            onHeadPat={() => {
              void triggerTeaseLine('head_pat');
            }}
            onBodyTease={() => {
              void triggerTeaseLine('body_tease');
            }}
            onCheekReaction={(mood) => {
              if (mood === 'shy') void triggerTeaseLine('cheek_pinch');
              else if (mood === 'jito') void triggerTeaseLine('cheek_jito');
              else if (mood === 'puffed') void triggerTeaseLine('cheek_puffed');
            }}
            onSelectProp={setSelectedPropId}
            onUpdateProp={handleUpdateProp}
            onObsSyncState={(patch) => {
              if (patch.modelId && patch.modelId !== model.id) {
                const matched = BUILTIN_PRESET_MODELS.find((m) => m.id === patch.modelId);
                if (matched) setModel(matched);
              }
              if (
                patch.background ||
                patch.lighting ||
                patch.virtualRoom ||
                patch.roomLightBlend !== undefined ||
                patch.showForegroundDesk !== undefined ||
                patch.bgBlur !== undefined
              ) {
                setSettings((s) => ({
                  ...s,
                  ...(patch.background ? { background: patch.background } : {}),
                  ...(patch.lighting ? { lighting: patch.lighting } : {}),
                  ...(patch.virtualRoom ? { virtualRoom: patch.virtualRoom } : {}),
                  ...(patch.roomLightBlend !== undefined ? { roomLightBlend: patch.roomLightBlend } : {}),
                  ...(patch.showForegroundDesk !== undefined ? { showForegroundDesk: patch.showForegroundDesk } : {}),
                  ...(patch.bgBlur !== undefined ? { bgBlur: patch.bgBlur } : {}),
                }));
              }
              if (patch.stickers) {
                setActiveStickers(patch.stickers);
              }
              if (patch.customProps) {
                setCustomProps(patch.customProps);
              }
            }}
            onLandmarksChange={handleLandmarksChange}
            onMotionComplete={() => setActiveMotion(null)}
          />

          {/* Top Cinema Telemetry + Quick Stage Tools (flex wrap prevents overlap on narrow split stages) */}
          {!urlOpts.clean && (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2 flex-wrap">
              <div className="mx-glass rounded-full px-2.5 py-1 text-[10.5px] font-mono-num flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${isRecording ? 'bg-rose-500 animate-pulse' : 'bg-emerald-400'}`} />
                <span>{fps} FPS</span>
                <span className="opacity-35">·</span>
                <span>
                  {model.parts.length} {t.layersUnit}
                </span>
                {activeShowreelId ? (
                  <>
                    <span className="opacity-35">·</span>
                    <span className="text-[var(--mx-cyan)] font-sans font-semibold">
                      {t.directorLiveCue}: {t.showreels[activeShowreelId] || activeShowreelId}
                    </span>
                  </>
                ) : localizedIdleLabel && settings.trackingMode === 'auto' ? (
                  <>
                    <span className="opacity-35">·</span>
                    <span className="text-[var(--mx-champagne)] font-sans font-semibold">{localizedIdleLabel}</span>
                  </>
                ) : null}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  title={t.voiceIntroBtn}
                  onClick={() => void triggerTeaseLine('intro_greeting', true)}
                  className="mx-glass rounded-full px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:border-[var(--mx-cyan)] transition cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--mx-cyan)]" />
                  <span>{t.voiceIntroBtn}</span>
                </button>
                {urlOpts.showcase && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          trackingMode: s.trackingMode === 'webcam' ? 'auto' : 'webcam',
                        }))
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1.5 transition cursor-pointer border ${
                        settings.trackingMode === 'webcam'
                          ? 'mx-chip-cyan backdrop-blur-md'
                          : 'mx-glass hover:border-[var(--mx-champagne)]'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.modeWebcam}</span>
                    </button>
                    <button
                      type="button"
                      title={t.exportPngTitle}
                      onClick={() => {
                        const c = stageRef.current?.getCanvas();
                        if (c) exportCanvasPngSnapshot(c, model.name);
                      }}
                      className="mx-glass rounded-full px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1.5 hover:border-[var(--mx-champagne)] transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                      <span className="hidden sm:inline">PNG</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  title={t.lightingLabel}
                  onClick={handleCycleLighting}
                  className="mx-glass rounded-full px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1.5 hover:border-[var(--mx-champagne)] transition cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <span className="hidden xl:inline">{t.lightingPresets[currentLighting]}</span>
                </button>
                <button
                  type="button"
                  title={t.blinkTooltip}
                  onClick={() => stageRef.current?.triggerBlink(false)}
                  className="mx-glass rounded-full px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1.5 hover:border-[var(--mx-champagne)] transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                  <span className="hidden sm:inline">{t.blinkBtn}</span>
                </button>
                <button
                  type="button"
                  title={t.slowMoTooltip}
                  onClick={() => {
                    setBlinkSlowMo((v) => !v);
                    stageRef.current?.triggerBlink(false);
                  }}
                  className={`rounded-full px-2 py-1 text-[11px] font-mono-num inline-flex items-center gap-1 transition cursor-pointer border ${
                    blinkSlowMo ? 'mx-chip-active backdrop-blur-md' : 'mx-glass hover:border-[var(--mx-border-strong)]'
                  }`}
                >
                  <Timer className="w-3 h-3" />
                  <span>{t.slowMoBtn}</span>
                </button>
                <button
                  type="button"
                  title={t.resetCameraTooltip}
                  onClick={() => {
                    setActiveCameraPreset('full');
                    setResetCameraTrigger((n) => n + 1);
                  }}
                  className="mx-glass p-1.5 rounded-full hover:border-[var(--mx-border-strong)] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* BOTTOM FLOATING DIRECTOR PERFORMANCE DOCK */}
          {!urlOpts.clean && !mobileSheet && (
            <DirectorDock
              t={t}
              activeExpression={activeExpression}
              activeMotionId={activeMotion?.id ?? null}
              activeCameraPreset={activeCameraPreset}
              activeShowreelId={activeShowreelId}
              activeStickers={activeStickers}
              showDirectorFrame={Boolean(settings.showDirectorFrame)}
              micLipSync={trackingConfig.audioLipSync}
              onSelectExpression={(id) => handleSelectExpression(id)}
              onTriggerMotion={(id) => setActiveMotion({ id, startedAt: performance.now() })}
              onSelectCameraPreset={handleSelectCameraPreset}
              onRunShowreel={handleRunShowreel}
              onStopShowreel={stopShowreel}
              onToggleSticker={(id) =>
                setActiveStickers((curr) =>
                  curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]
                )
              }
              onClearStickers={() => setActiveStickers([])}
              onToggleDirectorFrame={() =>
                setSettings((s) => ({ ...s, showDirectorFrame: !s.showDirectorFrame }))
              }
              onToggleMicLipSync={handleToggleMicLipSync}
              onResetExpression={() => {
                stopShowreel();
                setParams({ ...DEFAULT_RIG_PARAMS });
                setActiveExpression('normal');
                setExpressionIntensity(1.0);
                setActiveVowel('REST');
              }}
            />
          )}
        </main>

        {/* DESKTOP/TABLET RIGHT INSPECTOR (md+ visible when toggled open) */}
        {!urlOpts.clean && !urlOpts.showcase && rightInspectorOpen && (
          <div className="hidden md:flex h-full">
            <RightInspector
              t={t}
              locale={locale}
              model={model}
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              params={params}
              activeExpression={activeExpression}
              expressionIntensity={expressionIntensity}
              activeMotionId={activeMotion?.id ?? null}
              activeShowreelId={activeShowreelId}
              activeVowel={activeVowel}
              settings={settings}
              trackingConfig={trackingConfig}
              telemetry={telemetry}
              webcamError={webcamError}
              wardrobeState={wardrobeState}
              effectiveArmPose={solvedWardrobe.effectiveArmPose}
              armPoseBlockedByCoat={solvedWardrobe.armPoseBlockedByCoat}
              blinkSlowMo={blinkSlowMo}
              onSelectExpression={(id) => handleSelectExpression(id)}
              onExpressionIntensityChange={handleExpressionIntensityChange}
              onSelectVowel={handleSelectVowel}
              onTriggerMotion={(id) => setActiveMotion({ id, startedAt: performance.now() })}
              onRunShowreel={handleRunShowreel}
              onStopShowreel={stopShowreel}
              onTriggerBlink={(dbl) => stageRef.current?.triggerBlink(dbl)}
              onToggleBlinkSlowMo={() => {
                setBlinkSlowMo((v) => !v);
                stageRef.current?.triggerBlink(false);
              }}
              onParamChange={handleParamChange}
              onResetParams={() => {
                stopShowreel();
                setParams({ ...DEFAULT_RIG_PARAMS });
                setActiveExpression('normal');
                setExpressionIntensity(1.0);
                setActiveVowel('REST');
              }}
              onSettingsChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              onTrackingConfigChange={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
              onCalibrateNeutral={() => {
                stageRef.current?.calibrateWebcamNeutral();
                showToast(t.toastCalibratedNeutral);
              }}
              onToggleWebcamMode={() =>
                setSettings((s) => ({
                  ...s,
                  trackingMode: s.trackingMode === 'webcam' ? 'auto' : 'webcam',
                }))
              }
              onOpenObsPopout={(aspect, bg) => {
                const win = openObsPopoutWindow({ aspect, bg, modelId: model.id });
                if (!win) {
                  showToast('Popup blocked — allow popups for OBS Live Output window.');
                }
              }}
              onEquipWardrobe={(slot, itemId) =>
                setWardrobeState((prev) => ({
                  ...prev,
                  equipped: { ...prev.equipped, [slot]: itemId },
                }))
              }
              onSelectArmPose={(pose) => setWardrobeState((prev) => ({ ...prev, armPose: pose }))}
              onSwitchToSerena={() => handleSelectPreset('preset-serena-lite')}
              savedLooks={currentModelLooks}
              customProps={customProps}
              selectedPropId={selectedPropId}
              aiWardrobeBusy={aiWardrobeBusy}
              onChangeRecolorChannel={handleChangeRecolorChannel}
              onApplyRecolorMap={handleApplyRecolorMap}
              onSaveCurrentLook={handleSaveCurrentLook}
              onApplySavedLook={handleApplySavedLook}
              onDeleteSavedLook={handleDeleteSavedLook}
              onAddCustomProp={handleAddCustomProp}
              onSelectProp={setSelectedPropId}
              onUpdateProp={handleUpdateProp}
              onRemoveProp={handleRemoveProp}
              onGenerateAiWardrobe={handleGenerateAiWardrobe}
              hasCustomBgMedia={Boolean(customBgMedia)}
              onUploadCustomBgMedia={(media) => {
                setCustomBgMedia((prev) => {
                  if (prev?.url?.startsWith('blob:')) URL.revokeObjectURL(prev.url);
                  return media;
                });
                setSettings((s) => ({ ...s, background: 'custom' }));
              }}
              onPlayIntro={() => void triggerTeaseLine('intro_greeting', true)}
              onShowDialogue={(d) => showDialogueTimed(d, 7200)}
              onToast={showToast}
            />
          </div>
        )}

        {/* MOBILE GLASS BOTTOM SHEET (< md) */}
        {!urlOpts.clean && !urlOpts.showcase && mobileSheet && (
          <div className="md:hidden fixed inset-x-0 bottom-14 z-30 h-[46dvh] rounded-t-2xl mx-glass-dense flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--mx-border)] shrink-0">
              <div className="w-8 h-1 rounded-full bg-[var(--mx-border-strong)] mx-auto" />
              <button
                type="button"
                aria-label={t.closeLabel}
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
                  t={t}
                  model={model}
                  historyRecords={historyRecords}
                  loadingRecordId={loadingRecordId}
                  highlightedPartId={highlightedPartId}
                  soloPartId={soloPartId}
                  hasApiKey={hasRemoteKey}
                  onTogglePartVisible={handleTogglePartVisible}
                  onTogglePartSolo={handleTogglePartSolo}
                  onChangePartOpacity={handleChangePartOpacity}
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
                  locale={locale}
                  model={model}
                  activeTab={mobileSheet}
                  onTabChange={(tab) => setMobileSheet(tab)}
                  params={params}
                  activeExpression={activeExpression}
                  expressionIntensity={expressionIntensity}
                  activeMotionId={activeMotion?.id ?? null}
                  activeShowreelId={activeShowreelId}
                  activeVowel={activeVowel}
                  settings={settings}
                  trackingConfig={trackingConfig}
                  telemetry={telemetry}
                  webcamError={webcamError}
                  wardrobeState={wardrobeState}
                  effectiveArmPose={solvedWardrobe.effectiveArmPose}
                  armPoseBlockedByCoat={solvedWardrobe.armPoseBlockedByCoat}
                  blinkSlowMo={blinkSlowMo}
                  onSelectExpression={(id) => handleSelectExpression(id)}
                  onExpressionIntensityChange={handleExpressionIntensityChange}
                  onSelectVowel={handleSelectVowel}
                  onTriggerMotion={(id) => setActiveMotion({ id, startedAt: performance.now() })}
                  onRunShowreel={handleRunShowreel}
                  onStopShowreel={stopShowreel}
                  onTriggerBlink={(dbl) => stageRef.current?.triggerBlink(dbl)}
                  onToggleBlinkSlowMo={() => {
                    setBlinkSlowMo((v) => !v);
                    stageRef.current?.triggerBlink(false);
                  }}
                  onParamChange={handleParamChange}
                  onResetParams={() => {
                    stopShowreel();
                    setParams({ ...DEFAULT_RIG_PARAMS });
                    setActiveExpression('normal');
                    setExpressionIntensity(1.0);
                    setActiveVowel('REST');
                  }}
                  onSettingsChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
                  onTrackingConfigChange={(patch) => setTrackingConfig((c) => ({ ...c, ...patch }))}
                  onCalibrateNeutral={() => {
                    stageRef.current?.calibrateWebcamNeutral();
                    showToast(t.toastCalibratedNeutral);
                  }}
                  onToggleWebcamMode={() =>
                    setSettings((s) => ({
                      ...s,
                      trackingMode: s.trackingMode === 'webcam' ? 'auto' : 'webcam',
                    }))
                  }
                  onOpenObsPopout={(aspect, bg) => {
                    const win = openObsPopoutWindow({ aspect, bg, modelId: model.id });
                    if (!win) {
                      showToast('Popup blocked — allow popups for OBS Live Output window.');
                    }
                  }}
                  onEquipWardrobe={(slot, itemId) =>
                    setWardrobeState((prev) => ({
                      ...prev,
                      equipped: { ...prev.equipped, [slot]: itemId },
                    }))
                  }
                  onSelectArmPose={(pose) => setWardrobeState((prev) => ({ ...prev, armPose: pose }))}
                  onSwitchToSerena={() => handleSelectPreset('preset-serena-lite')}
                  savedLooks={currentModelLooks}
                  customProps={customProps}
                  selectedPropId={selectedPropId}
                  aiWardrobeBusy={aiWardrobeBusy}
                  onChangeRecolorChannel={handleChangeRecolorChannel}
                  onApplyRecolorMap={handleApplyRecolorMap}
                  onSaveCurrentLook={handleSaveCurrentLook}
                  onApplySavedLook={handleApplySavedLook}
                  onDeleteSavedLook={handleDeleteSavedLook}
                  onAddCustomProp={handleAddCustomProp}
                  onSelectProp={setSelectedPropId}
                  onUpdateProp={handleUpdateProp}
                  onRemoveProp={handleRemoveProp}
                  onGenerateAiWardrobe={handleGenerateAiWardrobe}
                  hasCustomBgMedia={Boolean(customBgMedia)}
                  onUploadCustomBgMedia={(media) => {
                    setCustomBgMedia((prev) => {
                      if (prev?.url?.startsWith('blob:')) URL.revokeObjectURL(prev.url);
                      return media;
                    });
                    setSettings((s) => ({ ...s, background: 'custom' }));
                  }}
                  onPlayIntro={() => void triggerTeaseLine('intro_greeting', true)}
                  onShowDialogue={(d) => showDialogueTimed(d, 7200)}
                  onToast={showToast}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM NAVIGATION (< md) */}
      {!urlOpts.clean && !urlOpts.showcase && (
        <nav className="md:hidden h-14 shrink-0 border-t border-[var(--mx-border)] bg-[var(--mx-surface)]/95 backdrop-blur-md grid grid-cols-5 px-1 z-30">
          {[
            { id: 'layers' as MobileSheetMode, label: t.railLayers, icon: <Layers className="w-4 h-4" /> },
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
        <div className="fixed top-[96px] left-1/2 -translate-x-1/2 z-50 rounded-full mx-glass-dense px-4 py-1.5 text-xs font-medium text-[var(--mx-text)] border border-[var(--mx-champagne)]/35 shadow-xl">
          {toast}
        </div>
      )}

      {/* MODALS & DRAWERS */}
      <CreatorWorkbenchModal
        t={t}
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
        t={t}
        open={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        onSaved={() => {
          void refreshProviderHealth();
          showToast(t.toastProviderUpdated);
        }}
      />

      <ExportModal
        t={t}
        open={exportModalOpen}
        model={model}
        activeStickers={activeStickers}
        activeCameraPreset={activeCameraPreset}
        getCanvas={() => stageRef.current?.getCanvas() || null}
        onClose={() => setExportModalOpen(false)}
      />

      <AssetVaultDrawer
        t={t}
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
          void handleImportFile(file).catch((err) => showToast(err?.message || t.toastImportFailed));
        }}
        onExportBackup={() => {
          void loadAllHistoryModels()
            .then((all) => exportHistoryBackupZip(all))
            .then(() => showToast(t.toastBackupExported))
            .catch((err) => showToast(err?.message || t.toastBackupFailed));
        }}
      />
    </div>
  );
}

export default App;
