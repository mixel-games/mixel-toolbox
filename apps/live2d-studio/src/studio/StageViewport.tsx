import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  applyTouchReactionToParams,
  computeAttachmentAnchors,
  createBlinkDirector,
  createIdleDirector,
  createPhysicsSolver,
  createSoftPartsRig,
  evaluateAttendPointer,
  evaluateMotion,
  evaluateOrganicBreath,
  getVirtualRoomPreset,
  Live2DWebGL2Renderer,
  MOTION_PRESETS,
  resolveSoftPartsForModel,
  scaleRoomEnvironmentLight,
  stepBlinkDirector,
  stepIdleDirector,
  stepPhysicsSolver,
  stepSoftPartsRig,
  touchSoftCheekDown,
  touchSoftCheekMove,
  touchSoftCheekUp,
  triggerBounceImpulse,
  triggerHeadPatImpulse,
  triggerManualBlink,
  type AvatarLandmarks,
  type AvatarModel,
  type CameraPresetId,
  type CameraTransform,
  type CustomStageProp,
  type FaceTrackingConfig,
  type MocapFrame,
  type MotionId,
  type Pseudo3DLayer,
  type RigParams,
  type RigPart,
  type RoomEnvironmentLight,
  type SoftPartsRigState,
  type StageStickerId,
  type TouchReactionMood,
  type TrackingTelemetry,
  type ViewerSettings,
  type VirtualRoomId,
} from '@mixel/live2d-engine';
import {
  AudioLipSyncAnalyzer,
  createAfkSleepState,
  drawPrivacyPointCloud,
  fuseHybridLipSync,
  stepAfkSleepState,
  WebcamFaceTracker,
} from '@mixel/live2d-tracker';
import type { StudioStrings } from '../i18n/translations';
import {
  StageVideoRecorder,
  type RecordingResult,
  type RecordingStartInfo,
} from '../utils/stageRecorder';
import { OBS_CHANNEL_NAME, type ObsSyncMessage } from '../utils/obsBroadcast';
import { studioAudioEngine } from '../utils/studioAudioEngine';
import { CustomPropsOverlay } from './CustomPropsOverlay';
import { ForegroundDeskOverlay } from './ForegroundDeskOverlay';
import { StageStickersOverlay, STICKER_META_BY_ID } from './StageStickersOverlay';
import { Virtual3DRoomCanvas } from './Virtual3DRoomCanvas';

const DEFAULT_SANCTUARY_LAYERS: Pseudo3DLayer[] = [
  { id: 'sky', imageUrl: './models/serena-lite/scene/gothic_l0_sky.webp', parallaxX: 0.012, parallaxY: 0.008 },
  { id: 'arch', imageUrl: './models/serena-lite/scene/gothic_l1_arch.webp', parallaxX: 0.028, parallaxY: 0.016 },
  { id: 'dais', imageUrl: './models/serena-lite/scene/gothic_l2_dais.webp', parallaxX: 0.045, parallaxY: 0.022 },
  { id: 'fg', imageUrl: './models/serena-lite/scene/gothic_l3_fg.webp', parallaxX: 0.068, parallaxY: 0.03 },
];

const SANCTUARY_ENV_LIGHT: RoomEnvironmentLight = {
  ambientRgb: [0.95, 0.82, 0.72],
  ambientStrength: 0.11,
  rimRgb: [0.92, 0.76, 0.54],
  rimStrength: 0.45,
  rimDir: [-0.6, -0.8],
};

export interface StageViewportHandle {
  startRecording: () => RecordingStartInfo;
  stopRecording: () => Promise<RecordingResult | null>;
  getCanvas: () => HTMLCanvasElement | null;
  calibrateWebcamNeutral: () => void;
  triggerBlink: (doubleBlink?: boolean) => void;
  applyCameraPreset: (preset: CameraPresetId) => void;
}

interface StageViewportProps {
  t: StudioStrings;
  model: AvatarModel;
  activeParts: RigPart[];
  manualParams: RigParams;
  manualExpressionActive: boolean;
  manualSliderCooldownUntil: number;
  settings: ViewerSettings;
  trackingConfig: FaceTrackingConfig;
  activeMotion: { id: MotionId; startedAt: number } | null;
  activeStickers?: StageStickerId[];
  customProps?: CustomStageProp[];
  selectedPropId?: string | null;
  customBgMedia?: { url: string; kind: 'image' | 'video' } | null;
  isRecording?: boolean;
  blinkSlowMo?: boolean;
  highlightedPartId: string | null;
  soloPartId?: string | null;
  resetCameraTrigger: number;
  cleanMode?: boolean;
  obsOutMode?: boolean;
  onFpsUpdate: (fps: number) => void;
  onIdleActChange?: (actId: string | null) => void;
  onTelemetryUpdate?: (telemetry: TrackingTelemetry) => void;
  onWebcamError?: (err: string | null) => void;
  onMicError?: (err: string | null) => void;
  onHeadPat?: () => void;
  onBodyTease?: () => void;
  onCheekReaction?: (mood: TouchReactionMood) => void;
  activeDialogue?: { jaText: string; subtitle?: string } | null;
  onSelectProp?: (id: string | null) => void;
  onUpdateProp?: (id: string, patch: Partial<CustomStageProp>) => void;
  onObsSyncState?: (patch: {
    modelId?: string;
    background?: ViewerSettings['background'];
    lighting?: ViewerSettings['lighting'];
    virtualRoom?: VirtualRoomId;
    roomLightBlend?: number;
    showForegroundDesk?: boolean;
    bgBlur?: number;
    stickers?: StageStickerId[];
    customProps?: CustomStageProp[];
  }) => void;
  onLandmarksChange: (next: AvatarLandmarks) => void;
  onMotionComplete: () => void;
}

declare global {
  interface Window {
    __MIXEL_LIVE2D_BUS__?: {
      pushFrame: (frame: MocapFrame) => void;
      clearExternal: () => void;
      getLastParams: () => RigParams;
      triggerBlink: (doubleBlink?: boolean) => void;
      setEyeOpenOverride: (eyeL: number | null, eyeR?: number | null, smile?: number | null) => void;
      pinchCheek?: (side: 'left' | 'right', dxNorm: number, dyNorm: number, releaseAfterMs?: number) => boolean;
    };
  }
}

type LandmarkPinKey =
  | 'headPivot'
  | 'headCenter'
  | 'leftEye'
  | 'rightEye'
  | 'mouth'
  | 'hairRootL'
  | 'hairRootR'
  | 'bustCenter';

const LANDMARK_PIN_COLORS: Record<LandmarkPinKey, string> = {
  headPivot: '#e85d2a',
  headCenter: '#4355f2',
  leftEye: '#0d9488',
  rightEye: '#0d9488',
  mouth: '#d97706',
  hairRootL: '#6366f1',
  hairRootR: '#6366f1',
  bustCenter: '#be123c',
};

const LANDMARK_PIN_KEYS: LandmarkPinKey[] = [
  'headPivot',
  'headCenter',
  'leftEye',
  'rightEye',
  'mouth',
  'hairRootL',
  'hairRootR',
  'bustCenter',
];

function computeCameraForPreset(preset: CameraPresetId, model: AvatarModel): CameraTransform {
  const headY = model.landmarks.headCenter.y;
  if (preset === 'full') {
    return { panX: 0, panY: 0.01, zoom: 1.0 };
  }
  if (preset === 'bust') {
    const zoom = headY < 0.2 ? 1.85 : 1.44;
    const focusY = Math.min(0.42, headY + 0.13);
    const panY = (0.5 - focusY) * 0.88 * zoom;
    return { panX: 0, panY: Math.max(-0.4, Math.min(0.62, panY)), zoom };
  }
  // closeup — frame directly on character's eyes & face
  const zoom = headY < 0.2 ? 2.55 : 2.12;
  const focusY = headY + 0.025;
  const panY = (0.5 - focusY) * 0.9 * zoom;
  return { panX: 0, panY: Math.max(-0.45, Math.min(0.95, panY)), zoom };
}

export const StageViewport = forwardRef<StageViewportHandle, StageViewportProps>(
  function StageViewport(
    {
      t,
      model,
      activeParts,
      manualParams,
      manualExpressionActive,
      manualSliderCooldownUntil,
      settings,
      trackingConfig,
      activeMotion,
      activeStickers = [],
      customProps = [],
      selectedPropId = null,
      customBgMedia = null,
      isRecording = false,
      blinkSlowMo = false,
      highlightedPartId,
      soloPartId = null,
      resetCameraTrigger,
      cleanMode = false,
      obsOutMode = false,
      onFpsUpdate,
      onIdleActChange,
      onTelemetryUpdate,
      onWebcamError,
      onMicError,
      onHeadPat,
      onBodyTease,
      onCheekReaction,
      activeDialogue = null,
      onSelectProp,
      onUpdateProp,
      onObsSyncState,
      onLandmarksChange,
      onMotionComplete,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const privacyCanvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<Live2DWebGL2Renderer | null>(null);
    const trackerRef = useRef<WebcamFaceTracker | null>(null);
    const audioRef = useRef<AudioLipSyncAnalyzer | null>(null);
    const stickerElsRef = useRef<Map<StageStickerId, HTMLDivElement>>(new Map());
    const propElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
    const customPropsRef = useRef<CustomStageProp[]>(customProps);
    customPropsRef.current = customProps;
    const propDragRef = useRef<{
      id: string;
      startX: number;
      startY: number;
      origOffsetX: number;
      origOffsetY: number;
      pinTo: CustomStageProp['pinTo'];
      facePx: number;
      rotRad: number;
    } | null>(null);
    const lastFacePxRef = useRef(200);
    const lastAnchorsRef = useRef<ReturnType<typeof computeAttachmentAnchors> | null>(null);
    const hipWavePhaseRef = useRef(0);

    const [webglError, setWebglError] = useState<string | null>(null);
    const [camera, setCamera] = useState<CameraTransform>({ panX: 0, panY: 0.01, zoom: 1.0 });
    const [parallax, setParallax] = useState({ x: 0, y: 0 });
    const [patRipple, setPatRipple] = useState<{ x: number; y: number; key: number } | null>(null);
    const [autoSticker, setAutoSticker] = useState<StageStickerId | null>(null);
    const [activeCheekMood, setActiveCheekMood] = useState<TouchReactionMood>('none');
    const [isPinchingCheek, setIsPinchingCheek] = useState(false);

    const cameraRef = useRef<CameraTransform>(camera);
    cameraRef.current = camera;
    const cameraAnimTargetRef = useRef<CameraTransform | null>(null);

    const tRef = useRef(t);
    tRef.current = t;
    const modelRef = useRef(model);
    modelRef.current = model;
    const activePartsRef = useRef(activeParts);
    activePartsRef.current = activeParts;
    const manualParamsRef = useRef(manualParams);
    manualParamsRef.current = manualParams;
    const manualExprRef = useRef(manualExpressionActive);
    manualExprRef.current = manualExpressionActive;
    const sliderCooldownRef = useRef(manualSliderCooldownUntil);
    sliderCooldownRef.current = manualSliderCooldownUntil;
    const settingsRef = useRef(settings);
    settingsRef.current = settings;
    const trackingCfgRef = useRef(trackingConfig);
    trackingCfgRef.current = trackingConfig;
    const activeMotionRef = useRef(activeMotion);
    activeMotionRef.current = activeMotion;
    const onCheekReactionRef = useRef(onCheekReaction);
    onCheekReactionRef.current = onCheekReaction;
    const cheekMoodFiredInGestureRef = useRef(false);
    const bodyStickerCycleRef = useRef(0);
    const motionBounceFiredRef = useRef<number>(0);
    const isRecordingRef = useRef(isRecording);
    isRecordingRef.current = isRecording;
    const blinkSlowMoRef = useRef(blinkSlowMo);
    blinkSlowMoRef.current = blinkSlowMo;
    const highlightedPartRef = useRef(highlightedPartId);
    highlightedPartRef.current = highlightedPartId;
    const soloPartRef = useRef(soloPartId);
    soloPartRef.current = soloPartId;
    const activeStickersRef = useRef<StageStickerId[]>(activeStickers);
    activeStickersRef.current = activeStickers;
    const obsOutModeRef = useRef(obsOutMode);
    obsOutModeRef.current = obsOutMode;
    const obsChannelRef = useRef<BroadcastChannel | null>(null);
    const obsLastPeerAtRef = useRef(0);
    const onObsSyncStateRef = useRef(onObsSyncState);
    onObsSyncStateRef.current = onObsSyncState;
    const afkStateRef = useRef(createAfkSleepState(performance.now() * 0.001));
    const camParallaxRef = useRef({ panX: 0, panY: 0, zoomMul: 1 });
    const roomDriveRef = useRef({
      yawNorm: 0,
      pitchNorm: 0,
      posX: 0,
      posY: 0,
      posZ: 0,
      audioEnergy: 0,
    });

    const solverRef = useRef(createPhysicsSolver());
    const softRigRef = useRef<SoftPartsRigState>(
      createSoftPartsRig(resolveSoftPartsForModel(model), model.landmarks)
    );
    const directorRef = useRef(createIdleDirector(performance.now()));
    const blinkDirectorRef = useRef(createBlinkDirector(performance.now()));
    const baseEyeSmoothRef = useRef({ eyeLOpen: 1, eyeROpen: 1 });
    const eyeOverrideRef = useRef<{ eyeL: number; eyeR: number; smile?: number } | null>(null);
    const headPatUntilRef = useRef<{ startedAt: number; durationMs: number; dir: 1 | -1 } | null>(null);
    const smoothParamsRef = useRef<RigParams>({ ...manualParams });
    const externalMocapRef = useRef<{ frame: MocapFrame; receivedAt: number } | null>(null);
    const recorderRef = useRef<StageVideoRecorder | null>(null);
    const autoStickerTimerRef = useRef<number | null>(null);

    // Keep SoftParts rig aligned whenever model or calibrated landmarks change
    useEffect(() => {
      softRigRef.current = createSoftPartsRig(resolveSoftPartsForModel(model), model.landmarks);
      setActiveCheekMood('none');
      setIsPinchingCheek(false);
    }, [model.id, model.softParts, model.landmarks]);

    const flashAutoSticker = (sticker: StageStickerId, durationMs: number) => {
      setAutoSticker(sticker);
      if (autoStickerTimerRef.current !== null) {
        window.clearTimeout(autoStickerTimerRef.current);
      }
      autoStickerTimerRef.current = window.setTimeout(() => {
        setAutoSticker(null);
        autoStickerTimerRef.current = null;
      }, durationMs);
    };

    const touchPointersRef = useRef(new Map<number, { x: number; y: number }>());
    const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        startRecording() {
          const canvas = canvasRef.current;
          const renderer = rendererRef.current;
          if (!canvas || !renderer) throw new Error(tRef.current.webglInitFailed);
          if (recorderRef.current) return recorderRef.current.getInfo();
          renderer.render(
            modelRef.current,
            activePartsRef.current,
            smoothParamsRef.current,
            solverRef.current.state,
            cameraRef.current,
            {
              showMesh: settingsRef.current.showMesh,
              highlightedPartId: null,
              animePassesEnabled: settingsRef.current.animePassesEnabled,
            }
          );
          const rec = new StageVideoRecorder(
            canvas,
            modelRef.current,
            cameraRef.current,
            settingsRef.current.background,
            studioAudioEngine.getRecordableAudioStream()
          );
          recorderRef.current = rec;
          return rec.getInfo();
        },
        async stopRecording() {
          const rec = recorderRef.current;
          recorderRef.current = null;
          if (!rec) return null;
          return rec.stop();
        },
        getCanvas() {
          return canvasRef.current;
        },
        calibrateWebcamNeutral() {
          trackerRef.current?.calibrateNeutral();
        },
        triggerBlink(doubleBlink = false) {
          triggerManualBlink(blinkDirectorRef.current, doubleBlink);
        },
        applyCameraPreset(preset: CameraPresetId) {
          cameraAnimTargetRef.current = computeCameraForPreset(preset, modelRef.current);
        },
      }),
      []
    );

    const pointerTargetRef = useRef({
      active: false,
      nx: 0,
      ny: 0,
      speed: 0,
      faceLingerSec: 0,
      lastMovedAt: 0,
      lastGazeBlinkAt: 0,
    });
    const lastClientPosRef = useRef({ x: -9999, y: -9999 });
    const dragStateRef = useRef<{
      mode: 'none' | 'look' | 'pan' | 'cheek';
      startX: number;
      startY: number;
      moved: boolean;
      origPanX: number;
      origPanY: number;
    }>({ mode: 'none', startX: 0, startY: 0, moved: false, origPanX: 0, origPanY: 0 });

    const [draggingPin, setDraggingPin] = useState<LandmarkPinKey | null>(null);

    useEffect(() => {
      if (resetCameraTrigger > 0) {
        cameraAnimTargetRef.current = { panX: 0, panY: 0.01, zoom: 1.0 };
      }
    }, [resetCameraTrigger]);

    useEffect(() => {
      motionBounceFiredRef.current = 0;
    }, [activeMotion]);

    useEffect(() => {
      window.__MIXEL_LIVE2D_BUS__ = {
        pushFrame(frame: MocapFrame) {
          externalMocapRef.current = { frame, receivedAt: performance.now() };
        },
        clearExternal() {
          externalMocapRef.current = null;
        },
        getLastParams() {
          return { ...smoothParamsRef.current };
        },
        triggerBlink(doubleBlink = false) {
          triggerManualBlink(blinkDirectorRef.current, doubleBlink);
        },
        setEyeOpenOverride(eyeL: number | null, eyeR?: number | null, smile?: number | null) {
          if (eyeL === null) {
            eyeOverrideRef.current = null;
          } else {
            eyeOverrideRef.current = {
              eyeL,
              eyeR: eyeR ?? eyeL,
              ...(smile !== null && smile !== undefined ? { smile } : {}),
            };
          }
        },
        pinchCheek(side: 'left' | 'right', dxNorm: number, dyNorm: number, releaseAfterMs = 0) {
          const lm = modelRef.current.landmarks;
          const pt = side === 'left' ? lm.leftCheek : lm.rightCheek;
          const hit = touchSoftCheekDown(softRigRef.current, pt.x, pt.y, lm);
          if (!hit.grabbed) return false;
          touchSoftCheekMove(softRigRef.current, pt.x + dxNorm, pt.y + dyNorm, lm);
          if (releaseAfterMs > 0) {
            window.setTimeout(() => touchSoftCheekUp(softRigRef.current), releaseAfterMs);
          }
          return true;
        },
      };
      return () => {
        delete window.__MIXEL_LIVE2D_BUS__;
      };
    }, []);

    // Webcam tracker lifecycle (supports multi-camera switching & skipped in OBS Pop-Out mirror mode)
    useEffect(() => {
      let cancelled = false;
      const startWebcam = async () => {
        if (obsOutMode || settings.trackingMode !== 'webcam') {
          trackerRef.current?.stop();
          onWebcamError?.(null);
          return;
        }
        const videoEl = videoRef.current;
        if (!videoEl) return;
        try {
          onWebcamError?.(null);
          if (!trackerRef.current) trackerRef.current = new WebcamFaceTracker();
          await trackerRef.current.start(videoEl, trackingConfig.videoDeviceId);
          if (cancelled) {
            trackerRef.current.stop();
          }
        } catch (err: any) {
          if (!cancelled) {
            onWebcamError?.(err?.message || tRef.current.webcamStartFailed);
          }
        }
      };
      void startWebcam();
      return () => {
        cancelled = true;
      };
    }, [obsOutMode, settings.trackingMode, trackingConfig.videoDeviceId, onWebcamError]);

    // Independent live microphone lip-sync lifecycle (works in ANY tracking mode, supports device picker!)
    useEffect(() => {
      let cancelled = false;
      const syncMic = async () => {
        if (obsOutMode || !trackingConfig.audioLipSync) {
          audioRef.current?.stop();
          onMicError?.(null);
          return;
        }
        try {
          onMicError?.(null);
          if (!audioRef.current) audioRef.current = new AudioLipSyncAnalyzer();
          await audioRef.current.start(trackingConfig.audioDeviceId);
          if (cancelled) audioRef.current.stop();
        } catch (err: any) {
          if (!cancelled) {
            onMicError?.(err?.message || tRef.current.toastMicFailed);
          }
        }
      };
      void syncMic();
      return () => {
        cancelled = true;
      };
    }, [obsOutMode, trackingConfig.audioLipSync, trackingConfig.audioDeviceId, onMicError]);

    // BroadcastChannel zero-latency mirroring for Pop-Out OBS Studio Output Window
    useEffect(() => {
      if (typeof BroadcastChannel === 'undefined') return;
      const ch = new BroadcastChannel(OBS_CHANNEL_NAME);
      obsChannelRef.current = ch;

      let helloTimer: number | null = null;
      let lastSyncedMeta = '';

      if (obsOutMode) {
        const sendHello = () => {
          try {
            ch.postMessage({ type: 'obs-hello', at: Date.now() } satisfies ObsSyncMessage);
          } catch {
            // ignore
          }
        };
        sendHello();
        helloTimer = window.setInterval(sendHello, 2200);

        ch.onmessage = (ev: MessageEvent<ObsSyncMessage>) => {
          const msg = ev.data;
          if (!msg || msg.type !== 'obs-frame') return;
          externalMocapRef.current = {
            frame: { timestamp: msg.at, source: 'custom', params: msg.params },
            receivedAt: performance.now(),
          };
          cameraRef.current = msg.camera;
          const metaKey = `${msg.modelId}|${msg.background}|${msg.lighting}|${msg.virtualRoom || ''}|${msg.roomLightBlend ?? ''}|${msg.showForegroundDesk ? 1 : 0}|${msg.bgBlur ?? 0}|${msg.stickers.join(',')}|${(msg.customProps || []).map((p) => `${p.id}:${p.visible}:${p.offsetX.toFixed(2)}:${p.offsetY.toFixed(2)}:${p.scale.toFixed(2)}:${p.rotationDeg}:${p.flipX}:${p.pinTo}`).join(';')}`;
          if (metaKey !== lastSyncedMeta) {
            lastSyncedMeta = metaKey;
            onObsSyncStateRef.current?.({
              modelId: msg.modelId,
              background: msg.background,
              lighting: msg.lighting,
              virtualRoom: msg.virtualRoom,
              roomLightBlend: msg.roomLightBlend,
              showForegroundDesk: msg.showForegroundDesk,
              bgBlur: msg.bgBlur,
              stickers: msg.stickers,
              customProps: msg.customProps,
            });
          }
        };
      } else {
        ch.onmessage = (ev: MessageEvent<ObsSyncMessage>) => {
          if (ev.data?.type === 'obs-hello') {
            obsLastPeerAtRef.current = performance.now();
          }
        };
      }

      return () => {
        if (helloTimer !== null) window.clearInterval(helloTimer);
        ch.close();
        obsChannelRef.current = null;
      };
    }, [obsOutMode]);

    useEffect(() => {
      return () => {
        trackerRef.current?.stop();
        audioRef.current?.stop();
      };
    }, []);

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      let renderer: Live2DWebGL2Renderer;
      try {
        renderer = new Live2DWebGL2Renderer(canvas);
        rendererRef.current = renderer;
        setWebglError(null);
      } catch (err: any) {
        setWebglError(err?.message || tRef.current.webglInitFailed);
        return;
      }

      renderer.syncParts(activePartsRef.current);

      let rafId = 0;
      let lastTime = performance.now();
      let fpsFrames = 0;
      let fpsLastReport = performance.now();
      let lastTelemetryAt = 0;
      let lastIdleActId: string | null = null;
      let lastCheekMood: TouchReactionMood = 'none';

      const handleResize = () => {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        renderer.resize(rect.width, rect.height, dpr);
      };
      handleResize();
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      const tick = (now: number) => {
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // Smooth camera preset easing
        if (cameraAnimTargetRef.current) {
          const tgt = cameraAnimTargetRef.current;
          const cur = cameraRef.current;
          const k = 1 - Math.exp(-9.5 * dt);
          const next: CameraTransform = {
            panX: cur.panX + (tgt.panX - cur.panX) * k,
            panY: cur.panY + (tgt.panY - cur.panY) * k,
            zoom: cur.zoom + (tgt.zoom - cur.zoom) * k,
          };
          const done =
            Math.abs(next.panX - tgt.panX) < 0.001 &&
            Math.abs(next.panY - tgt.panY) < 0.001 &&
            Math.abs(next.zoom - tgt.zoom) < 0.003;
          const applied = done ? tgt : next;
          cameraRef.current = applied;
          setCamera(applied);
          if (done) cameraAnimTargetRef.current = null;
        }

        const s = settingsRef.current;
        const base = manualParamsRef.current;
        const target: RigParams = { ...base };

        if (s.autoBreath) {
          const breathWave = evaluateOrganicBreath(now * 0.001);
          target.breath = Math.min(1, Math.max(0, base.breath + breathWave * 0.68));
        }

        // Subtle organic eye micro-saccade when alive
        if (s.trackingMode !== 'manual' && !s.editLandmarks) {
          const microSec = now * 0.001;
          const saccadeX = Math.sin(microSec * 1.9) * Math.sin(microSec * 0.41) * 0.045;
          const saccadeY = Math.cos(microSec * 1.45) * Math.sin(microSec * 0.37) * 0.03;
          target.eyeBallX = Math.max(-1, Math.min(1, target.eyeBallX + saccadeX));
          target.eyeBallY = Math.max(-1, Math.min(1, target.eyeBallY + saccadeY));
        }

        let webcamApplied = false;
        let camTelemetry: TrackingTelemetry | null = null;
        let camMouthSample: { mouthOpenY: number; mouthForm: number; mouthFunnel: number; mouthPucker: number } | null = null;
        let targetParX = 0;
        let targetParY = 0;
        let targetParZoom = 1;

        if (!obsOutModeRef.current && s.trackingMode === 'webcam' && trackerRef.current?.isRunning()) {
          const stepRes = trackerRef.current.step(trackingCfgRef.current);
          camTelemetry = stepRes.telemetry;
          if (stepRes.params) {
            Object.assign(target, stepRes.params);
            webcamApplied = true;
            camMouthSample = {
              mouthOpenY: stepRes.params.mouthOpenY ?? 0,
              mouthForm: stepRes.params.mouthForm ?? 0,
              mouthFunnel: stepRes.params.mouthFunnel ?? 0,
              mouthPucker: stepRes.params.mouthPucker ?? 0,
            };
            if (trackingCfgRef.current.positionParallax !== false) {
              targetParX = (stepRes.telemetry.posX ?? 0) * 0.055;
              targetParY = (stepRes.telemetry.posY ?? 0) * 0.036;
              targetParZoom = 1 + (stepRes.telemetry.posZ ?? 0) * 0.14;
            }
          }
          // Smooth AFK Auto-Sleep when streamer steps away from webcam for >2.8s
          const afkRes = stepAfkSleepState(
            afkStateRef.current,
            target,
            stepRes.telemetry.faceDetected,
            now * 0.001,
            dt,
            trackingCfgRef.current.autoAfkSleep !== false
          );
          camTelemetry = { ...camTelemetry, isAfk: afkRes.isAfk, afkWeight: afkRes.afkWeight };
          if (afkRes.afkWeight > 0.05) {
            webcamApplied = true;
          }

          if (trackingCfgRef.current.privacyMode && privacyCanvasRef.current) {
            drawPrivacyPointCloud(
              privacyCanvasRef.current,
              trackerRef.current.getLandmarks(),
              trackingCfgRef.current.mirror
            );
          }
        }

        // Smooth 6DoF lean-in zoom & sway parallax camera offset
        const parK = 1 - Math.exp(-6.5 * dt);
        const cp = camParallaxRef.current;
        cp.panX += (targetParX - cp.panX) * parK;
        cp.panY += (targetParY - cp.panY) * parK;
        cp.zoomMul += (targetParZoom - cp.zoomMul) * parK;

        // Hybrid Webcam + 4 KB FFT 5-Vowel Microphone Lip-Sync Fusion
        if (!obsOutModeRef.current && trackingCfgRef.current.audioLipSync && audioRef.current) {
          const micLip = audioRef.current.getLipSyncFrame(dt);
          const fused = fuseHybridLipSync(
            camMouthSample,
            micLip,
            trackingCfgRef.current.hybridLipSync !== false
          );
          if (fused.mouthOpenY > 0.02 || camMouthSample) {
            target.mouthOpenY = camMouthSample ? fused.mouthOpenY : Math.max(target.mouthOpenY, fused.mouthOpenY);
            target.mouthForm = camMouthSample
              ? fused.mouthForm
              : Math.max(-1, Math.min(1, target.mouthForm + fused.mouthForm * 0.85));
            target.mouthFunnel = camMouthSample ? fused.mouthFunnel : Math.max(target.mouthFunnel, fused.mouthFunnel);
            target.mouthPucker = camMouthSample ? fused.mouthPucker : Math.max(target.mouthPucker, fused.mouthPucker);
          }
          if (camTelemetry) {
            camTelemetry = { ...camTelemetry, activeVowel: fused.vowel, lipSyncSource: fused.source };
          }
        } else if (camTelemetry && camMouthSample) {
          const camOnly = fuseHybridLipSync(camMouthSample, null, false);
          camTelemetry = { ...camTelemetry, activeVowel: camOnly.vowel, lipSyncSource: 'camera' };
        }

        // Phase A1: Live TTS / Uploaded Voice Clip 5-Vowel FFT Lip-Sync!
        if (!obsOutModeRef.current) {
          const ttsLip = studioAudioEngine.getLiveVoiceLipSync(dt);
          if (ttsLip && ttsLip.mouthOpenY > 0.015) {
            target.mouthOpenY = Math.max(target.mouthOpenY, ttsLip.mouthOpenY);
            target.mouthForm = Math.max(-1, Math.min(1, target.mouthForm * 0.4 + ttsLip.mouthForm * 0.88));
            target.mouthFunnel = Math.max(target.mouthFunnel, ttsLip.mouthFunnel);
            target.mouthPucker = Math.max(target.mouthPucker, ttsLip.mouthPucker);
          }
        }

        if (camTelemetry && onTelemetryUpdate && now - lastTelemetryAt > 120) {
          lastTelemetryAt = now;
          onTelemetryUpdate(camTelemetry);
        }

        const isDraggingLook = dragStateRef.current.mode === 'look';
        const isHoldingCheek = Boolean(softRigRef.current.grabbedCheekId);
        const pointerFresh =
          !isHoldingCheek &&
          pointerTargetRef.current.active &&
          (isDraggingLook ||
            (!isRecordingRef.current && now - pointerTargetRef.current.lastMovedAt < 2200));
        const allowPointer =
          !webcamApplied &&
          !s.editLandmarks &&
          (s.trackingMode === 'cursor' || (s.trackingMode === 'auto' && s.dragFollow)) &&
          pointerFresh;

        if (allowPointer) {
          const pt = pointerTargetRef.current;
          pt.speed *= Math.exp(-7 * dt);
          const nearFace = Math.hypot(pt.nx, pt.ny + 0.15) < 0.72;
          pt.faceLingerSec = nearFace ? Math.min(4, pt.faceLingerSec + dt) : Math.max(0, pt.faceLingerSec - dt * 2.5);
          const att = evaluateAttendPointer(pt.nx, pt.ny, pt.speed, pt.faceLingerSec);
          target.angleX = Math.max(-30, Math.min(30, base.angleX + att.angleX));
          target.angleY = Math.max(-30, Math.min(30, base.angleY + att.angleY));
          target.angleZ = Math.max(-30, Math.min(30, base.angleZ + att.angleZ));
          target.eyeBallX = Math.max(-1, Math.min(1, base.eyeBallX + att.eyeBallX));
          target.eyeBallY = Math.max(-1, Math.min(1, base.eyeBallY + att.eyeBallY));
          target.bodyAngleX = Math.max(-15, Math.min(15, base.bodyAngleX + att.bodyAngleX));
          target.bodyAngleZ = Math.max(-12, Math.min(12, base.bodyAngleZ + att.bodyAngleZ));
          if (!manualExprRef.current) {
            target.browLY = Math.max(-1, Math.min(1, target.browLY + att.browLift));
            target.browRY = Math.max(-1, Math.min(1, target.browRY + att.browLift));
            target.browY = (target.browLY + target.browRY) * 0.5;
            if (att.warmSquint > 0.02) {
              target.eyeLSmile = Math.max(target.eyeLSmile, att.warmSquint);
              target.eyeRSmile = Math.max(target.eyeRSmile, att.warmSquint);
              target.cheekBlush = Math.min(1, target.cheekBlush + att.warmSquint * 0.45);
            }
          }
        } else {
          pointerTargetRef.current.faceLingerSec = Math.max(0, pointerTargetRef.current.faceLingerSec - dt * 2);
        }

        const idleEnabled =
          !webcamApplied &&
          !s.editLandmarks &&
          (s.trackingMode === 'auto' || isRecordingRef.current) &&
          s.autoIdle;
        const idleRes = stepIdleDirector(directorRef.current, target, now, dt, {
          enabled: idleEnabled,
          pointerActive: allowPointer || isHoldingCheek,
          manualMotionActive: Boolean(activeMotionRef.current) || Boolean(headPatUntilRef.current),
          manualExpressionActive: manualExprRef.current,
          manualSliderCooldownUntil: sliderCooldownRef.current,
        });
        if (idleRes.triggerBounceStrength) {
          triggerBounceImpulse(solverRef.current.state, idleRes.triggerBounceStrength);
        }
        if (onIdleActChange && idleRes.activeActId !== lastIdleActId) {
          lastIdleActId = idleRes.activeActId;
          onIdleActChange(idleRes.activeActId);
        }

        // P3 Tactile Cheek Reaction overlay (shy -> jitome -> puffed, zero neutral-face flicker)
        if (!manualExprRef.current) {
          const react = applyTouchReactionToParams(
            softRigRef.current,
            target,
            modelRef.current.landmarks
          );
          if (react.activeMood !== lastCheekMood) {
            lastCheekMood = react.activeMood;
            setActiveCheekMood(react.activeMood);
            if (react.activeMood === 'puffed') {
              flashAutoSticker('anger', 2300);
              studioAudioEngine.playSfx('puffed');
            }
            if (react.activeMood !== 'none') {
              cheekMoodFiredInGestureRef.current = true;
              onCheekReactionRef.current?.(react.activeMood);
            }
          }
        }

        // Interactive head-pat warm reaction
        const pat = headPatUntilRef.current;
        if (pat) {
          const pt = (now - pat.startedAt) / pat.durationMs;
          if (pt >= 1) {
            headPatUntilRef.current = null;
          } else {
            const env = Math.sin(pt * Math.PI);
            target.eyeLOpen = Math.max(0, target.eyeLOpen * (1 - 0.86 * env));
            target.eyeROpen = Math.max(0, target.eyeROpen * (1 - 0.86 * env));
            target.eyeLSmile = Math.min(1, Math.max(target.eyeLSmile, 0.95 * env));
            target.eyeRSmile = Math.min(1, Math.max(target.eyeRSmile, 0.95 * env));
            target.cheekBlush = Math.min(1, target.cheekBlush + 0.58 * env);
            target.angleZ = Math.max(-30, Math.min(30, target.angleZ + pat.dir * 9 * env));
            target.angleY = Math.max(-30, Math.min(30, target.angleY - 5 * env));
            target.mouthForm = Math.min(1, target.mouthForm + 0.55 * env);
          }
        }

        // Full-channel Procedural Motion blending (all 12 motions!)
        const motion = activeMotionRef.current;
        if (motion) {
          const preset = MOTION_PRESETS.find((m) => m.id === motion.id);
          const dur = preset?.durationMs || 1500;
          const mt = (now - motion.startedAt) / dur;
          if (mt >= 1) {
            onMotionComplete();
          } else {
            if (
              preset?.bounceAt !== undefined &&
              motionBounceFiredRef.current !== motion.startedAt &&
              mt >= preset.bounceAt
            ) {
              motionBounceFiredRef.current = motion.startedAt;
              triggerBounceImpulse(solverRef.current.state, preset.bounceStrength ?? 1.0);
            }
            const ov = evaluateMotion(motion.id, mt);
            if (ov.angleX !== undefined) target.angleX = Math.max(-30, Math.min(30, target.angleX + ov.angleX));
            if (ov.angleY !== undefined) target.angleY = Math.max(-30, Math.min(30, target.angleY + ov.angleY));
            if (ov.angleZ !== undefined) target.angleZ = Math.max(-30, Math.min(30, target.angleZ + ov.angleZ));
            if (ov.bodyAngleX !== undefined) target.bodyAngleX = Math.max(-15, Math.min(15, target.bodyAngleX + ov.bodyAngleX));
            if (ov.bodyAngleY !== undefined) target.bodyAngleY = Math.max(-10, Math.min(10, target.bodyAngleY + ov.bodyAngleY));
            if (ov.bodyAngleZ !== undefined) target.bodyAngleZ = Math.max(-12, Math.min(12, target.bodyAngleZ + ov.bodyAngleZ));
            if (ov.eyeLOpen !== undefined) target.eyeLOpen = Math.max(0, Math.min(1.25, target.eyeLOpen * ov.eyeLOpen));
            if (ov.eyeROpen !== undefined) target.eyeROpen = Math.max(0, Math.min(1.25, target.eyeROpen * ov.eyeROpen));
            if (ov.eyeLSmile !== undefined) target.eyeLSmile = Math.max(target.eyeLSmile, Math.min(1, ov.eyeLSmile));
            if (ov.eyeRSmile !== undefined) target.eyeRSmile = Math.max(target.eyeRSmile, Math.min(1, ov.eyeRSmile));
            if (ov.eyeBallX !== undefined) target.eyeBallX = Math.max(-1, Math.min(1, target.eyeBallX + ov.eyeBallX));
            if (ov.eyeBallY !== undefined) target.eyeBallY = Math.max(-1, Math.min(1, target.eyeBallY + ov.eyeBallY));
            if (ov.eyeStarry !== undefined) target.eyeStarry = Math.max(target.eyeStarry, Math.min(1, ov.eyeStarry));
            if (ov.mouthOpenY !== undefined) target.mouthOpenY = Math.max(target.mouthOpenY, Math.min(1, ov.mouthOpenY));
            if (ov.mouthForm !== undefined) target.mouthForm = Math.max(-1, Math.min(1, target.mouthForm + ov.mouthForm));
            if (ov.mouthFunnel !== undefined) target.mouthFunnel = Math.max(target.mouthFunnel, Math.min(1, ov.mouthFunnel));
            if (ov.mouthPucker !== undefined) target.mouthPucker = Math.max(target.mouthPucker, Math.min(1, ov.mouthPucker));
            if (ov.cheekPuff !== undefined) target.cheekPuff = Math.max(target.cheekPuff, Math.min(1, ov.cheekPuff));
            if (ov.cheekBlush !== undefined) target.cheekBlush = Math.max(0, Math.min(1, target.cheekBlush + ov.cheekBlush));
            if (ov.browLY !== undefined || ov.browRY !== undefined) {
              if (ov.browLY !== undefined) target.browLY = Math.max(-1, Math.min(1, target.browLY + ov.browLY));
              if (ov.browRY !== undefined) target.browRY = Math.max(-1, Math.min(1, target.browRY + ov.browRY));
              target.browY = (target.browLY + target.browRY) * 0.5;
            } else if (ov.browY !== undefined) {
              target.browY = Math.max(-1, Math.min(1, target.browY + ov.browY));
              target.browLY = target.browY;
              target.browRY = target.browY;
            }
            if (ov.browLAngle !== undefined) target.browLAngle = Math.max(-1, Math.min(1, target.browLAngle + ov.browLAngle));
            if (ov.browRAngle !== undefined) target.browRAngle = Math.max(-1, Math.min(1, target.browRAngle + ov.browRAngle));
            if (ov.armL !== undefined) target.armL = Math.max(-1, Math.min(1, target.armL + ov.armL));
            if (ov.armR !== undefined) target.armR = Math.max(-1, Math.min(1, target.armR + ov.armR));
            if (ov.hipSway !== undefined) {
              target.hipSway = Math.max(-1.2, Math.min(1.2, (target.hipSway ?? 0) + ov.hipSway));
            }
            if (ov.breath !== undefined) target.breath = Math.max(target.breath, Math.min(1, ov.breath));
            if (ov.wind !== undefined) target.wind = Math.max(target.wind, ov.wind);
          }
        }

        // Japanese S-Curve Contrapposto Hip Sway Wave ("腰くねくね" mode + subtle organic idle weight-shift)
        if (s.hipWaveEnabled) {
          const waveSpeed = s.hipWaveSpeed ?? 1.15;
          const waveAmp = s.hipWaveAmp ?? 0.85;
          hipWavePhaseRef.current += dt * (2.6 * waveSpeed);
          const wave = Math.sin(hipWavePhaseRef.current);
          const cosWave = Math.cos(hipWavePhaseRef.current);
          target.hipSway = Math.max(-1.4, Math.min(1.4, (target.hipSway ?? 0) + wave * 0.88 * waveAmp));
          target.bodyAngleX = Math.max(-15, Math.min(15, target.bodyAngleX - wave * 4.2 * waveAmp));
          target.bodyAngleZ = Math.max(-12, Math.min(12, target.bodyAngleZ - wave * 4.0 * waveAmp));
          target.bodyAngleY = Math.max(-10, Math.min(10, target.bodyAngleY + Math.abs(cosWave) * 1.4 * waveAmp));
          if (!webcamApplied) {
            target.angleZ = Math.max(-30, Math.min(30, target.angleZ + wave * 6.5 * waveAmp));
            target.angleX = Math.max(-30, Math.min(30, target.angleX + wave * 5.2 * waveAmp));
          }
          target.armL = Math.max(-1, Math.min(1, target.armL + wave * 0.35 * waveAmp));
          target.armR = Math.max(-1, Math.min(1, target.armR + wave * 0.35 * waveAmp));
        } else if (idleEnabled && !activeMotionRef.current) {
          // Subtle living weight-shift contrapposto during Auto Show so characters never feel like stiff cutouts
          const gentleShift = Math.sin(now * 0.00085) * 0.16;
          target.hipSway = (target.hipSway ?? 0) + gentleShift;
        }

        // Mixel Commercial Asymmetric Blink Envelope
        const blinkSample = !webcamApplied
          ? stepBlinkDirector(blinkDirectorRef.current, now, dt, {
              enabled: s.autoBlink,
              slowMoScale: blinkSlowMoRef.current ? 0.25 : 1.0,
            })
          : { eyeLMul: 1, eyeRMul: 1, isBlinking: false };

        if (externalMocapRef.current && now - externalMocapRef.current.receivedAt < 250) {
          Object.assign(target, externalMocapRef.current.frame.params);
        }

        const lerpFast = 1 - Math.exp(-18 * dt);
        const lerpMed = 1 - Math.exp(-11 * dt);
        const lerpHead = 1 - Math.exp(-8.5 * dt);
        const sp = smoothParamsRef.current;

        sp.angleX += (target.angleX - sp.angleX) * lerpHead;
        sp.angleY += (target.angleY - sp.angleY) * lerpHead;
        sp.angleZ += (target.angleZ - sp.angleZ) * lerpHead;

        if (eyeOverrideRef.current) {
          sp.eyeLOpen = eyeOverrideRef.current.eyeL;
          sp.eyeROpen = eyeOverrideRef.current.eyeR;
          if (eyeOverrideRef.current.smile !== undefined) {
            sp.eyeLSmile = eyeOverrideRef.current.smile;
            sp.eyeRSmile = eyeOverrideRef.current.smile;
          }
        } else if (webcamApplied) {
          const kL = target.eyeLOpen < sp.eyeLOpen ? 52 : 34;
          const kR = target.eyeROpen < sp.eyeROpen ? 52 : 34;
          sp.eyeLOpen += (target.eyeLOpen - sp.eyeLOpen) * (1 - Math.exp(-kL * dt));
          sp.eyeROpen += (target.eyeROpen - sp.eyeROpen) * (1 - Math.exp(-kR * dt));
        } else {
          const baseEye = baseEyeSmoothRef.current;
          baseEye.eyeLOpen += (target.eyeLOpen - baseEye.eyeLOpen) * lerpFast;
          baseEye.eyeROpen += (target.eyeROpen - baseEye.eyeROpen) * lerpFast;
          sp.eyeLOpen = Math.max(0, Math.min(1.25, baseEye.eyeLOpen * blinkSample.eyeLMul));
          sp.eyeROpen = Math.max(0, Math.min(1.25, baseEye.eyeROpen * blinkSample.eyeRMul));
        }

        if (!eyeOverrideRef.current || eyeOverrideRef.current.smile === undefined) {
          sp.eyeLSmile += (target.eyeLSmile - sp.eyeLSmile) * lerpMed;
          sp.eyeRSmile += (target.eyeRSmile - sp.eyeRSmile) * lerpMed;
        }
        sp.eyeBallX += (target.eyeBallX - sp.eyeBallX) * lerpFast;
        sp.eyeBallY += (target.eyeBallY - sp.eyeBallY) * lerpFast;
        sp.eyeStarry += (target.eyeStarry - sp.eyeStarry) * lerpMed;
        sp.browY += (target.browY - sp.browY) * lerpMed;
        sp.browLY += (target.browLY - sp.browLY) * lerpMed;
        sp.browRY += (target.browRY - sp.browRY) * lerpMed;
        sp.browLAngle += (target.browLAngle - sp.browLAngle) * lerpMed;
        sp.browRAngle += (target.browRAngle - sp.browRAngle) * lerpMed;
        sp.mouthOpenY += (target.mouthOpenY - sp.mouthOpenY) * lerpFast;
        sp.mouthForm += (target.mouthForm - sp.mouthForm) * lerpMed;
        sp.mouthFunnel += (target.mouthFunnel - sp.mouthFunnel) * lerpMed;
        sp.mouthPucker += (target.mouthPucker - sp.mouthPucker) * lerpMed;
        sp.mouthX += (target.mouthX - sp.mouthX) * lerpMed;
        sp.cheekPuff += (target.cheekPuff - sp.cheekPuff) * lerpMed;
        sp.cheekBlush += (target.cheekBlush - sp.cheekBlush) * lerpMed;
        sp.bodyAngleX += (target.bodyAngleX - sp.bodyAngleX) * lerpHead;
        sp.bodyAngleY += (target.bodyAngleY - sp.bodyAngleY) * lerpHead;
        sp.bodyAngleZ += (target.bodyAngleZ - sp.bodyAngleZ) * lerpHead;
        sp.hipSway = (sp.hipSway ?? 0) + ((target.hipSway ?? 0) - (sp.hipSway ?? 0)) * lerpMed;
        sp.armL += (target.armL - sp.armL) * lerpMed;
        sp.armR += (target.armR - sp.armR) * lerpMed;
        sp.breath += (target.breath - sp.breath) * lerpMed;
        sp.physicsStrength = target.physicsStrength;
        sp.bustPhysics = target.bustPhysics;
        sp.hairPhysics = target.hairPhysics;
        sp.eyeJellyIntensity = target.eyeJellyIntensity;
        sp.wind += (target.wind - sp.wind) * lerpMed;

        stepPhysicsSolver(solverRef.current, sp, dt, s.physicsEnabled);
        stepSoftPartsRig(softRigRef.current, sp, dt, s.physicsEnabled ? sp.physicsStrength : 0);

        const effectiveCamera: CameraTransform = {
          panX: cameraRef.current.panX + cp.panX,
          panY: cameraRef.current.panY + cp.panY,
          zoom: Math.max(0.45, Math.min(3.0, cameraRef.current.zoom * cp.zoomMul)),
        };

        // Feed real-time 6DoF head parallax + voice/BGM energy to the 3D Virtual Streaming Room
        roomDriveRef.current.yawNorm = sp.angleX / 30;
        roomDriveRef.current.pitchNorm = sp.angleY / 30;
        roomDriveRef.current.posX = cp.panX / 0.055;
        roomDriveRef.current.posY = cp.panY / 0.036;
        roomDriveRef.current.posZ = (cp.zoomMul - 1) / 0.14;
        roomDriveRef.current.audioEnergy = Math.max(
          sp.mouthOpenY,
          studioAudioEngine.getBgmEnergy() * 0.72
        );

        // Compute 2D x 3D Ambient & Directional Silhouette Rim Light Harmonization
        const blendAmt = s.roomLightBlend ?? 0.72;
        const activeEnvLight: RoomEnvironmentLight | null =
          blendAmt <= 0.01 || s.background === 'chroma' || s.background === 'grid'
            ? null
            : s.background === 'room3d'
            ? scaleRoomEnvironmentLight(getVirtualRoomPreset(s.virtualRoom).envLight, blendAmt)
            : s.background === 'scene'
            ? scaleRoomEnvironmentLight(SANCTUARY_ENV_LIGHT, blendAmt)
            : null;

        if (renderer.isAllLoaded(activePartsRef.current)) {
          renderer.render(
            modelRef.current,
            activePartsRef.current,
            sp,
            solverRef.current.state,
            effectiveCamera,
            {
              showMesh: s.showMesh,
              highlightedPartId: recorderRef.current ? null : highlightedPartRef.current,
              soloPartId: recorderRef.current ? null : soloPartRef.current,
              animePassesEnabled: s.animePassesEnabled,
              softRig: softRigRef.current,
              envLight: activeEnvLight,
            }
          );
        }

        // Publish live 60 FPS mirror frame if a Pop-Out OBS Output Window is open
        if (!obsOutModeRef.current && obsChannelRef.current && now - obsLastPeerAtRef.current < 6500) {
          try {
            obsChannelRef.current.postMessage({
              type: 'obs-frame',
              at: now,
              modelId: modelRef.current.id,
              params: sp,
              camera: effectiveCamera,
              background: s.background,
              lighting: s.lighting ?? 'atelier',
              virtualRoom: s.virtualRoom,
              roomLightBlend: s.roomLightBlend,
              showForegroundDesk: s.showForegroundDesk,
              bgBlur: s.bgBlur,
              stickers: activeStickersRef.current,
              customProps: customPropsRef.current,
            } satisfies ObsSyncMessage);
          } catch {
            // ignore
          }
        }

        // 60 FPS GPU-composited anchor projection for active stage stickers & custom pinned props (zero React re-renders!)
        if (stickerElsRef.current.size > 0 || propElsRef.current.size > 0) {
          const rect = container.getBoundingClientRect();
          const curModel = modelRef.current;
          const curCam = effectiveCamera;
          const anchors = computeAttachmentAnchors(curModel, sp, solverRef.current.state);
          lastAnchorsRef.current = anchors;
          const mw = curModel.width || 864;
          const mh = curModel.height || 1152;
          const fitScale = Math.min(rect.width / mw, rect.height / mh) * 0.92 * curCam.zoom;
          const earDeg = (softRigRef.current.primaryEarAngleRad * 180) / Math.PI;
          const refFacePx = Math.max(24, anchors.eyes.scale * mw * fitScale);
          lastFacePxRef.current = refFacePx;

          stickerElsRef.current.forEach((el, stickerId) => {
            const meta = STICKER_META_BY_ID[stickerId];
            if (!meta) return;
            const anchor = anchors[meta.anchor];
            if (!anchor) return;
            const facePx = Math.max(24, anchor.scale * mw * fitScale);
            const c = Math.cos(anchor.rotationRad);
            const sRot = Math.sin(anchor.rotationRad);
            const ox = meta.offsetXFactor * facePx;
            const oy = meta.offsetYFactor * facePx;
            const px =
              (anchor.x - 0.5) * mw * fitScale +
              rect.width * 0.5 +
              curCam.panX * rect.width +
              ox * c -
              oy * sRot;
            const py =
              (anchor.y - 0.5) * mh * fitScale +
              rect.height * 0.5 +
              curCam.panY * rect.height +
              ox * sRot +
              oy * c;
            const widthPx = Math.max(18, meta.sizeFactor * facePx);
            el.style.width = `${widthPx.toFixed(1)}px`;
            el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${anchor.rotationRad.toFixed(4)}rad)`;

            if (stickerId === 'cat_ears') {
              const earL = el.querySelector<SVGGElement>('[data-ear-l]');
              const earR = el.querySelector<SVGGElement>('[data-ear-r]');
              if (earL) earL.style.transform = `rotate(${(-earDeg * 1.35).toFixed(2)}deg)`;
              if (earR) earR.style.transform = `rotate(${(earDeg * 1.35).toFixed(2)}deg)`;
            }
          });

          // Project user-pinned & built-in draggable streamer props
          for (const prop of customPropsRef.current) {
            if (!prop.visible) continue;
            const el = propElsRef.current.get(prop.id);
            if (!el) continue;
            const extraRot = (prop.rotationDeg * Math.PI) / 180;
            if (prop.pinTo === 'stage') {
              const px = prop.offsetX * rect.width;
              const py = prop.offsetY * rect.height;
              const widthPx = Math.max(28, prop.scale * Math.min(rect.width, rect.height));
              el.style.width = `${widthPx.toFixed(1)}px`;
              el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${extraRot.toFixed(4)}rad)`;
            } else {
              const anchor = anchors[prop.pinTo];
              if (!anchor) continue;
              const facePx = Math.max(24, anchor.scale * mw * fitScale);
              const c = Math.cos(anchor.rotationRad);
              const sRot = Math.sin(anchor.rotationRad);
              const ox = prop.offsetX * facePx;
              const oy = prop.offsetY * facePx;
              const px =
                (anchor.x - 0.5) * mw * fitScale +
                rect.width * 0.5 +
                curCam.panX * rect.width +
                ox * c -
                oy * sRot;
              const py =
                (anchor.y - 0.5) * mh * fitScale +
                rect.height * 0.5 +
                curCam.panY * rect.height +
                ox * sRot +
                oy * c;
              const widthPx = Math.max(22, prop.scale * facePx);
              const totalRot = anchor.rotationRad + extraRot;
              el.style.width = `${widthPx.toFixed(1)}px`;
              el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${totalRot.toFixed(4)}rad)`;
            }
          }
        }

        if (recorderRef.current) {
          recorderRef.current.captureFrame(canvas, now);
        }

        fpsFrames++;
        if (now - fpsLastReport >= 480) {
          onFpsUpdate(Math.round((fpsFrames * 1000) / (now - fpsLastReport)));
          fpsFrames = 0;
          fpsLastReport = now;
          if (modelRef.current.pseudo3DBackdrop?.length) {
            setParallax({ x: sp.angleX / 30, y: sp.angleY / 30 });
          }
        }
      };

      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        if (recorderRef.current) {
          void recorderRef.current.stop();
          recorderRef.current = null;
        }
        renderer.dispose();
        rendererRef.current = null;
      };
    }, []);

    useEffect(() => {
      rendererRef.current?.syncParts(activeParts);
    }, [activeParts]);

    const normToStagePercent = (nx: number, ny: number): { left: string; top: string } => {
      const el = containerRef.current;
      if (!el) return { left: `${nx * 100}%`, top: `${ny * 100}%` };
      const rect = el.getBoundingClientRect();
      const mw = model.width || 864;
      const mh = model.height || 1152;
      const scale = Math.min(rect.width / mw, rect.height / mh) * 0.92 * camera.zoom;
      const px = (nx - 0.5) * mw * scale + rect.width * 0.5 + camera.panX * rect.width;
      const py = (ny - 0.5) * mh * scale + rect.height * 0.5 + camera.panY * rect.height;
      return {
        left: `${(px / Math.max(1, rect.width)) * 100}%`,
        top: `${(py / Math.max(1, rect.height)) * 100}%`,
      };
    };

    const clientToRawNorm = (clientX: number, clientY: number): { x: number; y: number } => {
      const el = containerRef.current;
      if (!el) return { x: 0.5, y: 0.5 };
      const rect = el.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const mw = model.width || 864;
      const mh = model.height || 1152;
      const scale = Math.min(rect.width / mw, rect.height / mh) * 0.92 * camera.zoom;
      const nx = (px - rect.width * 0.5 - camera.panX * rect.width) / (mw * scale) + 0.5;
      const ny = (py - rect.height * 0.5 - camera.panY * rect.height) / (mh * scale) + 0.5;
      return { x: nx, y: ny };
    };

    const clientToNorm = (clientX: number, clientY: number): { x: number; y: number } => {
      const raw = clientToRawNorm(clientX, clientY);
      return { x: Math.max(0.03, Math.min(0.97, raw.x)), y: Math.max(0.03, Math.min(0.97, raw.y)) };
    };

    const updatePointerLook = (clientX: number, clientY: number, forceActivate = false) => {
      const el = containerRef.current;
      if (!el) return;
      const dist = Math.hypot(clientX - lastClientPosRef.current.x, clientY - lastClientPosRef.current.y);
      if (!forceActivate && dist < 2.5) return;
      lastClientPosRef.current = { x: clientX, y: clientY };
      const rect = el.getBoundingClientRect();
      const nx = Math.max(-1.8, Math.min(1.8, (((clientX - rect.left) / rect.width) * 2 - 1) * 1.2));
      const ny = Math.max(-1.8, Math.min(1.8, (((clientY - rect.top) / rect.height) * 2 - 1) * 1.2));
      const now = performance.now();
      const prev = pointerTargetRef.current;
      const jump = prev.active ? Math.hypot(nx - prev.nx, ny - prev.ny) : 0;
      const elapsedSec = Math.max(0.016, (now - prev.lastMovedAt) / 1000);
      const speed = Math.min(4.0, jump / elapsedSec);

      // Large gaze jumps trigger a realistic synchronized blink (rate-limited to 1.2s)
      if (jump > 0.72 && settingsRef.current.autoBlink && now - prev.lastGazeBlinkAt > 1200) {
        triggerManualBlink(blinkDirectorRef.current, false);
        prev.lastGazeBlinkAt = now;
      }

      pointerTargetRef.current = {
        ...prev,
        active: true,
        nx,
        ny,
        speed,
        lastMovedAt: now,
      };
    };

    const handleStartDragProp = (propId: string, e: React.PointerEvent) => {
      const prop = customPropsRef.current.find((p) => p.id === propId);
      if (!prop) return;
      const anchorRot =
        prop.pinTo === 'stage' ? 0 : lastAnchorsRef.current?.[prop.pinTo]?.rotationRad ?? 0;
      propDragRef.current = {
        id: prop.id,
        startX: e.clientX,
        startY: e.clientY,
        origOffsetX: prop.offsetX,
        origOffsetY: prop.offsetY,
        pinTo: prop.pinTo,
        facePx: lastFacePxRef.current || 180,
        rotRad: anchorRot,
      };
      containerRef.current?.setPointerCapture?.(e.pointerId);
    };

    const handlePointerDown = (e: React.PointerEvent) => {
      if (draggingPin) return;
      onSelectProp?.(null);
      if (e.pointerType === 'touch') {
        touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touchPointersRef.current.size === 2) {
          const pts = [...touchPointersRef.current.values()];
          pinchStartRef.current = {
            dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
            zoom: camera.zoom,
          };
          return;
        }
      }
      if (e.button === 2) {
        cameraAnimTargetRef.current = null;
        dragStateRef.current = {
          mode: 'pan',
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          origPanX: camera.panX,
          origPanY: camera.panY,
        };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } else {
        // Priority 1: Tactile squishy cheek pinch / poke capture!
        if (!settings.editLandmarks && settings.physicsEnabled) {
          const normPt = clientToNorm(e.clientX, e.clientY);
          const hit = touchSoftCheekDown(softRigRef.current, normPt.x, normPt.y, model.landmarks);
          if (hit.grabbed) {
            dragStateRef.current = {
              mode: 'cheek',
              startX: e.clientX,
              startY: e.clientY,
              moved: false,
              origPanX: camera.panX,
              origPanY: camera.panY,
            };
            setIsPinchingCheek(true);
            cheekMoodFiredInGestureRef.current = false;
            studioAudioEngine.playSfx('pinch');
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            const el = containerRef.current;
            if (el) {
              const rect = el.getBoundingClientRect();
              const key = Date.now();
              setPatRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, key });
              setTimeout(() => setPatRipple((curr) => (curr?.key === key ? null : curr)), 620);
            }
            return;
          }
        }

        dragStateRef.current = {
          mode: 'look',
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          origPanX: camera.panX,
          origPanY: camera.panY,
        };
        updatePointerLook(e.clientX, e.clientY, true);
      }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
        touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touchPointersRef.current.size === 2 && pinchStartRef.current) {
          cameraAnimTargetRef.current = null;
          const pts = [...touchPointersRef.current.values()];
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const ratio = dist / Math.max(10, pinchStartRef.current.dist);
          setCamera((c) => ({
            ...c,
            zoom: Math.max(0.5, Math.min(2.8, pinchStartRef.current!.zoom * ratio)),
          }));
          return;
        }
      }

      if (propDragRef.current) {
        const pd = propDragRef.current;
        const dxPx = e.clientX - pd.startX;
        const dyPx = e.clientY - pd.startY;
        if (pd.pinTo === 'stage') {
          const rect = containerRef.current?.getBoundingClientRect();
          if (rect && rect.width > 0 && rect.height > 0) {
            onUpdateProp?.(pd.id, {
              offsetX: Math.max(0.02, Math.min(0.98, pd.origOffsetX + dxPx / rect.width)),
              offsetY: Math.max(0.02, Math.min(0.98, pd.origOffsetY + dyPx / rect.height)),
            });
          }
        } else {
          // Rotate screen drag vector into the anchor's local coordinate frame
          const c = Math.cos(-pd.rotRad);
          const s = Math.sin(-pd.rotRad);
          const localDx = (dxPx * c - dyPx * s) / Math.max(24, pd.facePx);
          const localDy = (dxPx * s + dyPx * c) / Math.max(24, pd.facePx);
          onUpdateProp?.(pd.id, {
            offsetX: Math.max(-2.5, Math.min(2.5, Number((pd.origOffsetX + localDx).toFixed(3)))),
            offsetY: Math.max(-2.5, Math.min(2.5, Number((pd.origOffsetY + localDy).toFixed(3)))),
          });
        }
        return;
      }

      if (draggingPin && settings.editLandmarks) {
        const pt = clientToNorm(e.clientX, e.clientY);
        const next: AvatarLandmarks = { ...model.landmarks };
        if (draggingPin === 'leftEye') {
          next.leftEye = { ...next.leftEye, x: pt.x, y: pt.y };
          next.leftBrow = { ...next.leftBrow, x: pt.x, y: Math.max(0.05, pt.y - 0.045) };
          next.leftCheek = { x: pt.x - 0.01, y: Math.min(0.95, pt.y + 0.036) };
        } else if (draggingPin === 'rightEye') {
          next.rightEye = { ...next.rightEye, x: pt.x, y: pt.y };
          next.rightBrow = { ...next.rightBrow, x: pt.x, y: Math.max(0.05, pt.y - 0.045) };
          next.rightCheek = { x: pt.x + 0.01, y: Math.min(0.95, pt.y + 0.036) };
        } else if (draggingPin === 'mouth') {
          next.mouth = { ...next.mouth, x: pt.x, y: pt.y };
        } else if (draggingPin === 'bustCenter') {
          next.bustCenter = { ...next.bustCenter, x: pt.x, y: pt.y };
        } else {
          next[draggingPin] = { x: pt.x, y: pt.y };
        }
        onLandmarksChange(next);
        return;
      }

      const ds = dragStateRef.current;
      if (ds.mode === 'cheek') {
        const normPt = clientToNorm(e.clientX, e.clientY);
        touchSoftCheekMove(softRigRef.current, normPt.x, normPt.y, model.landmarks);
        ds.moved = true;
        return;
      }

      if (ds.mode === 'pan') {
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        ds.moved = true;
        setCamera((c) => ({
          ...c,
          panX: ds.origPanX + (e.clientX - ds.startX) / rect.width,
          panY: ds.origPanY + (e.clientY - ds.startY) / rect.height,
        }));
        return;
      }

      if (ds.mode === 'look') {
        if (Math.hypot(e.clientX - ds.startX, e.clientY - ds.startY) > 6) ds.moved = true;
        updatePointerLook(e.clientX, e.clientY, true);
      } else if (settings.dragFollow && !settings.editLandmarks) {
        updatePointerLook(e.clientX, e.clientY, true);
      }
    };

    const handlePointerUp = (e: React.PointerEvent) => {
      if (e.pointerType === 'touch') {
        touchPointersRef.current.delete(e.pointerId);
        if (touchPointersRef.current.size < 2) pinchStartRef.current = null;
      }
      if (propDragRef.current) {
        propDragRef.current = null;
        if ((e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
        return;
      }
      if (draggingPin) {
        setDraggingPin(null);
        return;
      }
      const ds = dragStateRef.current;
      if (ds.mode === 'cheek') {
        touchSoftCheekUp(softRigRef.current);
        setIsPinchingCheek(false);
        dragStateRef.current.mode = 'none';
        if (!cheekMoodFiredInGestureRef.current) {
          onCheekReactionRef.current?.('shy');
        }
        cheekMoodFiredInGestureRef.current = false;
        if ((e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
        return;
      }
      if (ds.mode === 'look' && !ds.moved && !settings.editLandmarks) {
        const rawPt = clientToRawNorm(e.clientX, e.clientY);
        const onCharacter = rawPt.x >= 0.14 && rawPt.x <= 0.86 && rawPt.y >= 0.06 && rawPt.y <= 0.99;
        if (onCharacter) {
          const normPt = clientToNorm(e.clientX, e.clientY);
          const hc = model.landmarks.headCenter;
          const fr = model.landmarks.faceRadius;
          const inHeadZone =
            Math.abs(normPt.x - hc.x) < fr.rx * 1.45 &&
            normPt.y < hc.y + fr.ry * 0.65 &&
            normPt.y > hc.y - fr.ry * 1.6;
          const el = containerRef.current;
          if (el) {
            const rect = el.getBoundingClientRect();
            const key = Date.now();
            setPatRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, key });
            setTimeout(() => setPatRipple((curr) => (curr?.key === key ? null : curr)), 720);
          }
          if (inHeadZone) {
            triggerHeadPatImpulse(solverRef.current.state, 0.85);
            headPatUntilRef.current = {
              startedAt: performance.now(),
              durationMs: 1350,
              dir: normPt.x >= hc.x ? 1 : -1,
            };
            flashAutoSticker('hearts', 1550);
            studioAudioEngine.playSfx('pat');
            onHeadPat?.();
          } else {
            triggerBounceImpulse(solverRef.current.state, 1.0);
            const stickers: StageStickerId[] = ['blush_lines', 'question', 'hearts', 'sparkle', 'sweat'];
            const nextSticker = stickers[bodyStickerCycleRef.current % stickers.length];
            bodyStickerCycleRef.current++;
            flashAutoSticker(nextSticker, 1350);
            studioAudioEngine.playSfx('pinch');
            onBodyTease?.();
          }
        }
      }
      dragStateRef.current.mode = 'none';
      if ((e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }
    };

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        cameraAnimTargetRef.current = null;
        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        setCamera((c) => ({
          ...c,
          zoom: Math.max(0.45, Math.min(2.8, Number((c.zoom * factor).toFixed(3)))),
        }));
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const bgClass =
      settings.background === 'chroma'
        ? 'bg-stage-chroma'
        : settings.background === 'grid'
        ? 'bg-stage-grid'
        : settings.background === 'ink' ||
          settings.background === 'scene' ||
          settings.background === 'room3d' ||
          settings.background === 'custom'
        ? 'bg-stage-ink'
        : 'bg-stage-paper';

    const lighting = settings.lighting ?? 'atelier';
    const showLighting =
      lighting !== 'flat' &&
      settings.background !== 'chroma' &&
      settings.background !== 'grid' &&
      settings.background !== 'room3d';

    const lightingClass =
      lighting === 'prism'
        ? 'stage-light-prism'
        : lighting === 'sunset'
        ? 'stage-light-sunset'
        : lighting === 'moonlight'
        ? 'stage-light-moonlight'
        : 'stage-light-atelier';

    const getPinCoord = (key: LandmarkPinKey) => {
      const lm = model.landmarks;
      if (key === 'leftEye') return { x: lm.leftEye.x, y: lm.leftEye.y };
      if (key === 'rightEye') return { x: lm.rightEye.x, y: lm.rightEye.y };
      if (key === 'mouth') return { x: lm.mouth.x, y: lm.mouth.y };
      if (key === 'bustCenter') return { x: lm.bustCenter.x, y: lm.bustCenter.y };
      return lm[key];
    };

    const sanctuaryLayers = model.pseudo3DBackdrop?.length ? model.pseudo3DBackdrop : DEFAULT_SANCTUARY_LAYERS;
    const showPseudo3D = settings.background === 'scene';
    const showVirtualRoom = settings.background === 'room3d';
    const showCustomMedia = settings.background === 'custom' && Boolean(customBgMedia?.url);
    const bgBlurPx = Math.max(0, Math.min(24, settings.bgBlur ?? 0));

    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden select-none touch-none transition-colors duration-300 ${bgClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (dragStateRef.current.mode === 'none') {
            pointerTargetRef.current = {
              ...pointerTargetRef.current,
              active: false,
              nx: 0,
              ny: 0,
              speed: 0,
              faceLingerSec: 0,
              lastMovedAt: 0,
            };
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* V3 Real-Time 3D Perspective Virtual Streaming Room Backdrop */}
        {showVirtualRoom && (
          <Virtual3DRoomCanvas
            roomId={settings.virtualRoom || 'cyber_desk'}
            liveDriveRef={roomDriveRef}
            blurPx={bgBlurPx}
          />
        )}

        {/* V3 Custom Uploaded Image / Looping MP4·WebM Video Backdrop */}
        {showCustomMedia && customBgMedia && (
          customBgMedia.kind === 'video' ? (
            <video
              src={customBgMedia.url}
              autoPlay
              loop
              muted
              playsInline
              className="pointer-events-none absolute inset-0 z-[1] w-full h-full object-cover"
              style={{
                filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
                transform: `scale(${bgBlurPx > 0 ? 1.08 : 1.04}) translate(${-parallax.x * 16}px, ${parallax.y * 10}px)`,
              }}
            />
          ) : (
            <img
              src={customBgMedia.url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 z-[1] w-full h-full object-cover transition-transform duration-300 ease-out"
              style={{
                filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
                transform: `scale(${bgBlurPx > 0 ? 1.08 : 1.04}) translate(${-parallax.x * 18}px, ${parallax.y * 12}px)`,
              }}
            />
          )
        )}

        {showPseudo3D &&
          sanctuaryLayers.map((layer) => (
            <img
              key={layer.id}
              src={layer.imageUrl}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 z-[1] w-full h-full object-cover scale-105 transition-transform duration-300 ease-out"
              style={{
                filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
                transform: `scale(1.08) translate(${-parallax.x * layer.parallaxX * 420}px, ${parallax.y * layer.parallaxY * 260}px)`,
                opacity: layer.opacity ?? 0.92,
              }}
            />
          ))}

        {/* Studio Atmospheric Lighting Layer */}
        {showLighting && (
          <>
            <div className={`pointer-events-none absolute inset-0 z-[2] transition-opacity duration-500 ${lightingClass}`} />
            <div className="pointer-events-none absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[56%] h-[18%] z-[3] stage-floor-glow blur-2xl" />
          </>
        )}

        {/* Director Cinema Framing Guides (Toggleable) */}
        {settings.showDirectorFrame && !cleanMode && settings.background !== 'chroma' && (
          <div className="pointer-events-none absolute inset-5 z-[15]">
            <div className="absolute top-0 left-0 w-5 h-5 border-t border-l border-[var(--mx-champagne)]/45" />
            <div className="absolute top-0 right-0 w-5 h-5 border-t border-r border-[var(--mx-champagne)]/45" />
            <div className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-[var(--mx-champagne)]/45" />
            <div className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-[var(--mx-champagne)]/45" />
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/[0.04]" />
            <div className="absolute inset-y-0 right-1/3 w-px bg-white/[0.04]" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/[0.04]" />
            <div className="absolute inset-x-0 bottom-1/3 h-px bg-white/[0.04]" />
            <div className="absolute top-10 left-2 text-[9px] font-mono-num tracking-widest uppercase text-[var(--mx-text-faint)]">
              ZOOM {Math.round(camera.zoom * 100)}%
            </div>
            {settings.aspectGuide && settings.aspectGuide !== 'free' && (
              <div
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-dashed border-[var(--mx-cyan)]/55 rounded-lg ${
                  settings.aspectGuide === '9:16'
                    ? 'h-[86%] aspect-[9/16]'
                    : 'w-[88%] max-h-[82%] aspect-[16/9]'
                }`}
              >
                <span className="absolute top-1.5 right-2 text-[9px] font-mono-num font-semibold text-[var(--mx-cyan)] bg-black/50 px-1.5 py-0.5 rounded">
                  {settings.aspectGuide} LIVE
                </span>
              </div>
            )}
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={`relative z-10 w-full h-full block ${
            isPinchingCheek ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
          }`}
        />

        {/* P3 Live Head-Anchored Emotion Stickers & Twitching Props (60 FPS GPU-composited) */}
        <StageStickersOverlay
          activeStickers={activeStickers}
          autoSticker={autoSticker}
          stickerElsRef={stickerElsRef}
        />

        {/* V2 Custom Drag-to-Pin Streamer Props Overlay (60 FPS Head / Body / Stage tracking) */}
        <CustomPropsOverlay
          props={customProps}
          selectedPropId={selectedPropId}
          cleanMode={cleanMode}
          propElsRef={propElsRef}
          onSelectProp={(id) => onSelectProp?.(id)}
          onStartDragProp={handleStartDragProp}
        />

        {/* V3 Foreground VTuber Streaming Desk Overlay (in front of character waist!) */}
        <ForegroundDeskOverlay
          visible={Boolean(settings.showForegroundDesk) && settings.background !== 'chroma'}
          roomId={settings.virtualRoom || 'cyber_desk'}
        />

        {/* Live tactile cheek reaction indicator pill */}
        {!cleanMode && activeCheekMood !== 'none' && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-full border border-[var(--mx-champagne)]/45 bg-[var(--mx-glass-dense)] px-3 py-1 text-[11px] font-semibold text-[var(--mx-champagne)] backdrop-blur-md shadow-lg">
            {t.cheekReactionLabels[activeCheekMood]}
          </div>
        )}

        {/* Phase A2: Floating Anime Teasing Speech Bubble (Japanese + Localized Subtitle) */}
        {!cleanMode && activeDialogue && (
          <div
            data-dialogue-bubble="1"
            className="pointer-events-none absolute bottom-[126px] left-1/2 -translate-x-1/2 z-20 w-[min(92%,520px)] rounded-2xl border border-[rgba(230,203,153,0.42)] bg-[var(--mx-glass-dense)] px-4 py-2.5 text-center shadow-2xl backdrop-blur-xl"
          >
            <div className="text-[13px] font-semibold leading-snug text-[var(--mx-text)]">
              「{activeDialogue.jaText}」
            </div>
            {activeDialogue.subtitle && activeDialogue.subtitle !== activeDialogue.jaText && (
              <div className="mt-1 text-[11px] leading-snug text-[var(--mx-champagne)]">
                {activeDialogue.subtitle}
              </div>
            )}
          </div>
        )}

        {/* Subtle warm ripple when patting character head */}
        {patRipple && (
          <div
            key={patRipple.key}
            style={{ left: patRipple.x, top: patRipple.y }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-[var(--mx-champagne)]/75 bg-[var(--mx-champagne)]/15 animate-ping"
          />
        )}

        <video
          ref={videoRef}
          muted
          playsInline
          className={`fixed z-30 rounded-xl border border-white/20 shadow-xl object-cover transition-opacity ${
            settings.trackingMode === 'webcam' && !trackingConfig.privacyMode && !cleanMode
              ? 'bottom-24 left-16 w-40 h-28 opacity-100 pointer-events-auto'
              : 'w-1 h-1 opacity-0 pointer-events-none -left-96'
          } ${trackingConfig.mirror ? '-scale-x-100' : ''}`}
        />

        {settings.trackingMode === 'webcam' && trackingConfig.privacyMode && !cleanMode && (
          <div className="fixed z-30 bottom-24 left-16 w-44 rounded-xl overflow-hidden border border-cyan-400/35 shadow-xl bg-slate-950/90 backdrop-blur-md">
            <canvas ref={privacyCanvasRef} width={220} height={140} className="w-full h-28 block" />
            <div className="px-2 py-1 text-[10px] font-medium text-cyan-300 flex items-center justify-between">
              <span>{t.privacyMode}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        )}

        {webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
            <div className="max-w-md rounded-2xl border border-rose-500/40 bg-[var(--mx-surface)] p-5 text-center shadow-xl">
              <p className="text-rose-500 font-semibold mb-1">{t.webglInitFailed}</p>
              <p className="text-xs opacity-75">{webglError}</p>
            </div>
          </div>
        )}

        {settings.editLandmarks && !cleanMode && (
          <div className="absolute inset-0 pointer-events-none z-30">
            <div className="absolute top-14 left-1/2 -translate-x-1/2 rounded-full border border-[var(--mx-champagne)]/45 bg-[var(--mx-glass-dense)] px-4 py-1.5 text-xs font-medium text-[var(--mx-champagne)] backdrop-blur-md shadow-md whitespace-nowrap max-w-[92%] truncate">
              {t.anchorBanner}
            </div>
            {LANDMARK_PIN_KEYS.map((key) => {
              const pt = getPinCoord(key);
              const pos = normToStagePercent(pt.x, pt.y);
              const isActive = draggingPin === key;
              return (
                <div
                  key={key}
                  style={{ left: pos.left, top: pos.top }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingPin(key);
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group cursor-move"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 border-white shadow-md transition-transform ${
                      isActive ? 'scale-135' : 'group-hover:scale-125'
                    }`}
                    style={{ backgroundColor: LANDMARK_PIN_COLORS[key] }}
                  />
                  <span
                    className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-medium text-white shadow ${
                      key === 'headCenter' ? '-top-6' : 'top-5'
                    }`}
                  >
                    {t.landmarkPins[key]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);
