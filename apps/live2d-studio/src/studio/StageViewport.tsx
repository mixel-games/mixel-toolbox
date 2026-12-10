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
  Live2DWebGL2Renderer,
  MOTION_PRESETS,
  resolveSoftPartsForModel,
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
  type FaceTrackingConfig,
  type MocapFrame,
  type MotionId,
  type RigParams,
  type RigPart,
  type SoftPartsRigState,
  type StageStickerId,
  type TouchReactionMood,
  type TrackingTelemetry,
  type ViewerSettings,
} from '@mixel/live2d-engine';
import {
  AudioLipSyncAnalyzer,
  drawPrivacyPointCloud,
  WebcamFaceTracker,
} from '@mixel/live2d-tracker';
import type { StudioStrings } from '../i18n/translations';
import {
  StageVideoRecorder,
  type RecordingResult,
  type RecordingStartInfo,
} from '../utils/stageRecorder';
import { StageStickersOverlay, STICKER_META_BY_ID } from './StageStickersOverlay';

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
  isRecording?: boolean;
  blinkSlowMo?: boolean;
  highlightedPartId: string | null;
  soloPartId?: string | null;
  resetCameraTrigger: number;
  cleanMode?: boolean;
  onFpsUpdate: (fps: number) => void;
  onIdleActChange?: (actId: string | null) => void;
  onTelemetryUpdate?: (telemetry: TrackingTelemetry) => void;
  onWebcamError?: (err: string | null) => void;
  onMicError?: (err: string | null) => void;
  onHeadPat?: () => void;
  onCheekReaction?: (mood: TouchReactionMood) => void;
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
      isRecording = false,
      blinkSlowMo = false,
      highlightedPartId,
      soloPartId = null,
      resetCameraTrigger,
      cleanMode = false,
      onFpsUpdate,
      onIdleActChange,
      onTelemetryUpdate,
      onWebcamError,
      onMicError,
      onHeadPat,
      onCheekReaction,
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
    const motionBounceFiredRef = useRef<number>(0);
    const isRecordingRef = useRef(isRecording);
    isRecordingRef.current = isRecording;
    const blinkSlowMoRef = useRef(blinkSlowMo);
    blinkSlowMoRef.current = blinkSlowMo;
    const highlightedPartRef = useRef(highlightedPartId);
    highlightedPartRef.current = highlightedPartId;
    const soloPartRef = useRef(soloPartId);
    soloPartRef.current = soloPartId;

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
            settingsRef.current.background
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

    // Webcam tracker lifecycle
    useEffect(() => {
      let cancelled = false;
      const startWebcam = async () => {
        if (settings.trackingMode !== 'webcam') {
          trackerRef.current?.stop();
          onWebcamError?.(null);
          return;
        }
        const videoEl = videoRef.current;
        if (!videoEl) return;
        try {
          onWebcamError?.(null);
          if (!trackerRef.current) trackerRef.current = new WebcamFaceTracker();
          await trackerRef.current.start(videoEl);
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
    }, [settings.trackingMode, onWebcamError]);

    // Independent live microphone lip-sync lifecycle (works in ANY tracking mode!)
    useEffect(() => {
      let cancelled = false;
      const syncMic = async () => {
        if (!trackingConfig.audioLipSync) {
          audioRef.current?.stop();
          onMicError?.(null);
          return;
        }
        try {
          onMicError?.(null);
          if (!audioRef.current) audioRef.current = new AudioLipSyncAnalyzer();
          await audioRef.current.start();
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
    }, [trackingConfig.audioLipSync, onMicError]);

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
        if (s.trackingMode === 'webcam' && trackerRef.current?.isRunning()) {
          const stepRes = trackerRef.current.step(trackingCfgRef.current);
          if (stepRes.params) {
            Object.assign(target, stepRes.params);
            webcamApplied = true;
          }
          if (trackingCfgRef.current.privacyMode && privacyCanvasRef.current) {
            drawPrivacyPointCloud(
              privacyCanvasRef.current,
              trackerRef.current.getLandmarks(),
              trackingCfgRef.current.mirror
            );
          }
          if (onTelemetryUpdate && now - lastTelemetryAt > 120) {
            lastTelemetryAt = now;
            onTelemetryUpdate(stepRes.telemetry);
          }
        }

        // Live microphone 5-vowel FFT formant lip-sync (active in any mode!)
        if (trackingCfgRef.current.audioLipSync && audioRef.current) {
          const lip = audioRef.current.getLipSyncFrame(dt);
          if (lip.mouthOpenY > 0.02) {
            target.mouthOpenY = Math.max(target.mouthOpenY, lip.mouthOpenY);
            target.mouthForm = Math.max(-1, Math.min(1, target.mouthForm + lip.mouthForm * 0.85));
            target.mouthFunnel = Math.max(target.mouthFunnel, lip.mouthFunnel);
            target.mouthPucker = Math.max(target.mouthPucker, lip.mouthPucker);
          }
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
            }
            if (react.activeMood !== 'none') {
              onCheekReaction?.(react.activeMood);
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
            if (ov.breath !== undefined) target.breath = Math.max(target.breath, Math.min(1, ov.breath));
            if (ov.wind !== undefined) target.wind = Math.max(target.wind, ov.wind);
          }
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

        if (renderer.isAllLoaded(activePartsRef.current)) {
          renderer.render(
            modelRef.current,
            activePartsRef.current,
            sp,
            solverRef.current.state,
            cameraRef.current,
            {
              showMesh: s.showMesh,
              highlightedPartId: recorderRef.current ? null : highlightedPartRef.current,
              soloPartId: recorderRef.current ? null : soloPartRef.current,
              animePassesEnabled: s.animePassesEnabled,
              softRig: softRigRef.current,
            }
          );
        }

        // 60 FPS GPU-composited anchor projection for active stage stickers & twitching props (zero React re-renders!)
        if (stickerElsRef.current.size > 0) {
          const rect = container.getBoundingClientRect();
          const curModel = modelRef.current;
          const curCam = cameraRef.current;
          const anchors = computeAttachmentAnchors(curModel, sp, solverRef.current.state);
          const mw = curModel.width || 864;
          const mh = curModel.height || 1152;
          const fitScale = Math.min(rect.width / mw, rect.height / mh) * 0.92 * curCam.zoom;
          const earDeg = (softRigRef.current.primaryEarAngleRad * 180) / Math.PI;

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

    const clientToNorm = (clientX: number, clientY: number): { x: number; y: number } => {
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
      return { x: Math.max(0.03, Math.min(0.97, nx)), y: Math.max(0.03, Math.min(0.97, ny)) };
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

    const handlePointerDown = (e: React.PointerEvent) => {
      if (draggingPin) return;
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
      if (draggingPin) {
        setDraggingPin(null);
        return;
      }
      const ds = dragStateRef.current;
      if (ds.mode === 'cheek') {
        touchSoftCheekUp(softRigRef.current);
        setIsPinchingCheek(false);
        dragStateRef.current.mode = 'none';
        if ((e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }
        return;
      }
      if (ds.mode === 'look' && !ds.moved && !settings.editLandmarks) {
        const normPt = clientToNorm(e.clientX, e.clientY);
        const hc = model.landmarks.headCenter;
        const fr = model.landmarks.faceRadius;
        const inHeadZone =
          Math.abs(normPt.x - hc.x) < fr.rx * 1.45 &&
          normPt.y < hc.y + fr.ry * 0.65 &&
          normPt.y > hc.y - fr.ry * 1.6;
        if (inHeadZone) {
          triggerHeadPatImpulse(solverRef.current.state, 0.85);
          headPatUntilRef.current = {
            startedAt: performance.now(),
            durationMs: 1350,
            dir: normPt.x >= hc.x ? 1 : -1,
          };
          flashAutoSticker('hearts', 1550);
          const el = containerRef.current;
          if (el) {
            const rect = el.getBoundingClientRect();
            const key = Date.now();
            setPatRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, key });
            setTimeout(() => setPatRipple((curr) => (curr?.key === key ? null : curr)), 720);
          }
          onHeadPat?.();
        } else {
          triggerBounceImpulse(solverRef.current.state, 1.0);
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
        : settings.background === 'ink' || settings.background === 'scene'
        ? 'bg-stage-ink'
        : 'bg-stage-paper';

    const lighting = settings.lighting ?? 'atelier';
    const showLighting =
      lighting !== 'flat' &&
      settings.background !== 'chroma' &&
      settings.background !== 'grid';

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

    const showPseudo3D = settings.background === 'scene' && Boolean(model.pseudo3DBackdrop?.length);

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
        {showPseudo3D &&
          model.pseudo3DBackdrop!.map((layer) => (
            <img
              key={layer.id}
              src={layer.imageUrl}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-300 ease-out"
              style={{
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

        {/* Live tactile cheek reaction indicator pill */}
        {!cleanMode && activeCheekMood !== 'none' && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-full border border-[var(--mx-champagne)]/45 bg-[var(--mx-glass-dense)] px-3 py-1 text-[11px] font-semibold text-[var(--mx-champagne)] backdrop-blur-md shadow-lg">
            {t.cheekReactionLabels[activeCheekMood]}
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
