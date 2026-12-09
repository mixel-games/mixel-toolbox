import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  createBlinkDirector,
  createIdleDirector,
  createPhysicsSolver,
  evaluateMotion,
  Live2DWebGL2Renderer,
  MOTION_PRESETS,
  stepBlinkDirector,
  stepIdleDirector,
  stepPhysicsSolver,
  triggerBounceImpulse,
  triggerManualBlink,
  type AvatarLandmarks,
  type AvatarModel,
  type CameraTransform,
  type FaceTrackingConfig,
  type MocapFrame,
  type MotionId,
  type RigParams,
  type RigPart,
  type TrackingTelemetry,
  type ViewerSettings,
} from '@mixel/live2d-engine';
import {
  AudioLipSyncAnalyzer,
  drawPrivacyPointCloud,
  WebcamFaceTracker,
} from '@mixel/live2d-tracker';
import {
  StageVideoRecorder,
  type RecordingResult,
  type RecordingStartInfo,
} from '../utils/stageRecorder';

export interface StageViewportHandle {
  startRecording: () => RecordingStartInfo;
  stopRecording: () => Promise<RecordingResult | null>;
  getCanvas: () => HTMLCanvasElement | null;
  calibrateWebcamNeutral: () => void;
  triggerBlink: (doubleBlink?: boolean) => void;
}

interface StageViewportProps {
  model: AvatarModel;
  activeParts: RigPart[];
  manualParams: RigParams;
  manualExpressionActive: boolean;
  manualSliderCooldownUntil: number;
  settings: ViewerSettings;
  trackingConfig: FaceTrackingConfig;
  activeMotion: { id: MotionId; startedAt: number } | null;
  isRecording?: boolean;
  blinkSlowMo?: boolean;
  highlightedPartId: string | null;
  resetCameraTrigger: number;
  cleanMode?: boolean;
  onFpsUpdate: (fps: number) => void;
  onIdleLabelChange?: (label: string | null) => void;
  onTelemetryUpdate?: (telemetry: TrackingTelemetry) => void;
  onWebcamError?: (err: string | null) => void;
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

const LANDMARK_PINS: Array<{ key: LandmarkPinKey; label: string; color: string }> = [
  { key: 'headPivot', label: '颈部枢纽', color: '#e85d2a' },
  { key: 'headCenter', label: '头部中心', color: '#4355f2' },
  { key: 'leftEye', label: '左眼', color: '#0d9488' },
  { key: 'rightEye', label: '右眼', color: '#0d9488' },
  { key: 'mouth', label: '嘴部', color: '#d97706' },
  { key: 'hairRootL', label: '左发根', color: '#6366f1' },
  { key: 'hairRootR', label: '右发根', color: '#6366f1' },
  { key: 'bustCenter', label: '胸部物理点', color: '#be123c' },
];

export const StageViewport = forwardRef<StageViewportHandle, StageViewportProps>(
  function StageViewport(
    {
      model,
      activeParts,
      manualParams,
      manualExpressionActive,
      manualSliderCooldownUntil,
      settings,
      trackingConfig,
      activeMotion,
      isRecording = false,
      blinkSlowMo = false,
      highlightedPartId,
      resetCameraTrigger,
      cleanMode = false,
      onFpsUpdate,
      onIdleLabelChange,
      onTelemetryUpdate,
      onWebcamError,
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

    const [webglError, setWebglError] = useState<string | null>(null);
    const [camera, setCamera] = useState<CameraTransform>({ panX: 0, panY: 0.01, zoom: 1.0 });
    const [parallax, setParallax] = useState({ x: 0, y: 0 });
    const cameraRef = useRef<CameraTransform>(camera);
    cameraRef.current = camera;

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
    const isRecordingRef = useRef(isRecording);
    isRecordingRef.current = isRecording;
    const blinkSlowMoRef = useRef(blinkSlowMo);
    blinkSlowMoRef.current = blinkSlowMo;
    const highlightedPartRef = useRef(highlightedPartId);
    highlightedPartRef.current = highlightedPartId;

    const solverRef = useRef(createPhysicsSolver());
    const directorRef = useRef(createIdleDirector(performance.now()));
    const blinkDirectorRef = useRef(createBlinkDirector(performance.now()));
    const baseEyeSmoothRef = useRef({ eyeLOpen: 1, eyeROpen: 1 });
    const eyeOverrideRef = useRef<{ eyeL: number; eyeR: number; smile?: number } | null>(null);
    const smoothParamsRef = useRef<RigParams>({ ...manualParams });
    const externalMocapRef = useRef<{ frame: MocapFrame; receivedAt: number } | null>(null);
    const recorderRef = useRef<StageVideoRecorder | null>(null);

    const touchPointersRef = useRef(new Map<number, { x: number; y: number }>());
    const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        startRecording() {
          const canvas = canvasRef.current;
          const renderer = rendererRef.current;
          if (!canvas || !renderer) throw new Error('WebGL2 舞台尚未就绪');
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
      }),
      []
    );

    const pointerTargetRef = useRef({ active: false, nx: 0, ny: 0, lastMovedAt: 0 });
    const lastClientPosRef = useRef({ x: -9999, y: -9999 });
    const dragStateRef = useRef<{
      mode: 'none' | 'look' | 'pan';
      startX: number;
      startY: number;
      moved: boolean;
      origPanX: number;
      origPanY: number;
    }>({ mode: 'none', startX: 0, startY: 0, moved: false, origPanX: 0, origPanY: 0 });

    const [draggingPin, setDraggingPin] = useState<LandmarkPinKey | null>(null);

    useEffect(() => {
      if (resetCameraTrigger > 0) {
        setCamera({ panX: 0, panY: 0.01, zoom: 1.0 });
      }
    }, [resetCameraTrigger]);

    useEffect(() => {
      if (activeMotion?.id === 'bounce') {
        triggerBounceImpulse(solverRef.current.state, 1.15);
      }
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
      };
      return () => {
        delete window.__MIXEL_LIVE2D_BUS__;
      };
    }, []);

    useEffect(() => {
      let cancelled = false;
      const startWebcam = async () => {
        if (settings.trackingMode !== 'webcam') {
          trackerRef.current?.stop();
          audioRef.current?.stop();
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
            return;
          }
          if (trackingConfig.audioLipSync) {
            if (!audioRef.current) audioRef.current = new AudioLipSyncAnalyzer();
            await audioRef.current.start().catch(() => {});
          }
        } catch (err: any) {
          if (!cancelled) {
            onWebcamError?.(err?.message || '摄像头启动失败，请确认权限或 HTTPS 环境');
          }
        }
      };
      void startWebcam();
      return () => {
        cancelled = true;
      };
    }, [settings.trackingMode, trackingConfig.audioLipSync, onWebcamError]);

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
        setWebglError(err?.message || 'WebGL2 初始化失败');
        return;
      }

      renderer.syncParts(activePartsRef.current);

      let rafId = 0;
      let lastTime = performance.now();
      let fpsFrames = 0;
      let fpsLastReport = performance.now();
      let lastTelemetryAt = 0;
      let lastIdleLabel: string | null = null;

      const handleResize = () => {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.resize(rect.width, rect.height, dpr);
      };
      handleResize();
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      const tick = (now: number) => {
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const s = settingsRef.current;
        const base = manualParamsRef.current;
        const target: RigParams = { ...base };

        if (s.autoBreath) {
          const breathWave = 0.5 + 0.5 * Math.sin(now * 0.0021);
          target.breath = Math.min(1, Math.max(0, base.breath + breathWave * 0.65));
        }

        let webcamApplied = false;
        if (s.trackingMode === 'webcam' && trackerRef.current?.isRunning()) {
          const stepRes = trackerRef.current.step(trackingCfgRef.current);
          if (stepRes.params) {
            Object.assign(target, stepRes.params);
            webcamApplied = true;
          }
          if (trackingCfgRef.current.audioLipSync && audioRef.current) {
            const micMouth = audioRef.current.getMouthOpen();
            target.mouthOpenY = Math.max(target.mouthOpenY, micMouth);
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

        const isDraggingLook = dragStateRef.current.mode === 'look';
        const pointerFresh =
          pointerTargetRef.current.active &&
          (isDraggingLook ||
            (!isRecordingRef.current && now - pointerTargetRef.current.lastMovedAt < 1800));
        const allowPointer =
          !webcamApplied &&
          !s.editLandmarks &&
          (s.trackingMode === 'cursor' || (s.trackingMode === 'auto' && s.dragFollow)) &&
          pointerFresh;

        if (allowPointer) {
          const { nx, ny } = pointerTargetRef.current;
          const r = Math.hypot(nx, ny);
          const softScale = r > 1e-4 ? Math.tanh(r * 1.05) / r : 0;
          const mx = nx * softScale;
          const my = ny * softScale;
          target.angleX = Math.max(-30, Math.min(30, base.angleX + mx * 20));
          target.angleY = Math.max(-30, Math.min(30, base.angleY - my * 16));
          target.angleZ = Math.max(-30, Math.min(30, base.angleZ + mx * 6.5));
          target.eyeBallX = Math.max(-1, Math.min(1, base.eyeBallX + mx * 0.95));
          target.eyeBallY = Math.max(-1, Math.min(1, base.eyeBallY - my * 0.85));
          target.bodyAngleX = Math.max(-15, Math.min(15, base.bodyAngleX + mx * 3.8));
          target.bodyAngleZ = Math.max(-12, Math.min(12, base.bodyAngleZ + mx * 2.0));
        }

        const idleEnabled =
          !webcamApplied &&
          !s.editLandmarks &&
          (s.trackingMode === 'auto' || isRecordingRef.current) &&
          s.autoIdle;
        const idleRes = stepIdleDirector(directorRef.current, target, now, dt, {
          enabled: idleEnabled,
          pointerActive: allowPointer,
          manualMotionActive: Boolean(activeMotionRef.current),
          manualExpressionActive: manualExprRef.current,
          manualSliderCooldownUntil: sliderCooldownRef.current,
        });
        if (idleRes.triggerBounceStrength) {
          triggerBounceImpulse(solverRef.current.state, idleRes.triggerBounceStrength);
        }
        if (onIdleLabelChange && idleRes.activeLabel !== lastIdleLabel) {
          lastIdleLabel = idleRes.activeLabel;
          onIdleLabelChange(idleRes.activeLabel);
        }

        const motion = activeMotionRef.current;
        if (motion) {
          const preset = MOTION_PRESETS.find((m) => m.id === motion.id);
          const dur = preset?.durationMs || 1500;
          const t = (now - motion.startedAt) / dur;
          if (t >= 1) {
            onMotionComplete();
          } else {
            const ov = evaluateMotion(motion.id, t);
            if (ov.angleX !== undefined) target.angleX = Math.max(-30, Math.min(30, target.angleX + ov.angleX));
            if (ov.angleY !== undefined) target.angleY = Math.max(-30, Math.min(30, target.angleY + ov.angleY));
            if (ov.angleZ !== undefined) target.angleZ = Math.max(-30, Math.min(30, target.angleZ + ov.angleZ));
            if (ov.bodyAngleX !== undefined) target.bodyAngleX = Math.max(-15, Math.min(15, target.bodyAngleX + ov.bodyAngleX));
            if (ov.bodyAngleZ !== undefined) target.bodyAngleZ = Math.max(-12, Math.min(12, target.bodyAngleZ + ov.bodyAngleZ));
            if (ov.eyeLOpen !== undefined) target.eyeLOpen = Math.max(0, Math.min(1.25, target.eyeLOpen * ov.eyeLOpen));
            if (ov.eyeROpen !== undefined) target.eyeROpen = Math.max(0, Math.min(1.25, target.eyeROpen * ov.eyeROpen));
            if (ov.mouthOpenY !== undefined) target.mouthOpenY = Math.max(target.mouthOpenY, ov.mouthOpenY);
            if (ov.browY !== undefined) {
              target.browY = Math.max(-1, Math.min(1, target.browY + ov.browY));
              target.browLY = target.browY;
              target.browRY = target.browY;
            }
            if (ov.wind !== undefined) target.wind = Math.max(target.wind, ov.wind);
          }
        }

        // Mixel Commercial Asymmetric Blink Envelope (fast snap shut -> 48ms crisp 0.0 hold -> silky reopen)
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

        // Keep base expression eye-open smooth while applying the C1-smooth asymmetric blink
        // envelope with ZERO low-pass clipping so sp.eyeLOpen cleanly reaches exact 0.000!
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
              animePassesEnabled: s.animePassesEnabled,
            }
          );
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
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
      pointerTargetRef.current = {
        active: true,
        nx: Math.max(-1.8, Math.min(1.8, nx * 1.2)),
        ny: Math.max(-1.8, Math.min(1.8, ny * 1.2)),
        lastMovedAt: performance.now(),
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
          const pts = [...touchPointersRef.current.values()];
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const ratio = dist / Math.max(10, pinchStartRef.current.dist);
          setCamera((c) => ({
            ...c,
            zoom: Math.max(0.5, Math.min(2.6, pinchStartRef.current!.zoom * ratio)),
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
      if (ds.mode === 'look' && !ds.moved && !settings.editLandmarks) {
        triggerBounceImpulse(solverRef.current.state, 1.0);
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
        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        setCamera((c) => ({
          ...c,
          zoom: Math.max(0.45, Math.min(2.6, Number((c.zoom * factor).toFixed(3)))),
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
        onPointerLeave={() => {
          if (dragStateRef.current.mode === 'none') {
            pointerTargetRef.current = { active: false, nx: 0, ny: 0, lastMovedAt: 0 };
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

        <canvas ref={canvasRef} className="relative z-10 w-full h-full block cursor-grab active:cursor-grabbing" />

        <video
          ref={videoRef}
          muted
          playsInline
          className={`fixed z-30 rounded-xl border border-white/20 shadow-xl object-cover transition-opacity ${
            settings.trackingMode === 'webcam' && !trackingConfig.privacyMode && !cleanMode
              ? 'bottom-20 lg:bottom-5 left-4 lg:left-[288px] w-40 h-28 opacity-100 pointer-events-auto'
              : 'w-1 h-1 opacity-0 pointer-events-none -left-96'
          } ${trackingConfig.mirror ? '-scale-x-100' : ''}`}
        />

        {settings.trackingMode === 'webcam' && trackingConfig.privacyMode && !cleanMode && (
          <div className="fixed z-30 bottom-20 lg:bottom-5 left-4 lg:left-[288px] w-44 rounded-xl overflow-hidden border border-cyan-400/35 shadow-xl bg-slate-950/90 backdrop-blur-md">
            <canvas ref={privacyCanvasRef} width={220} height={140} className="w-full h-28 block" />
            <div className="px-2 py-1 text-[10px] font-medium text-cyan-300 flex items-center justify-between">
              <span>Privacy Point-Cloud</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        )}

        {webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
            <div className="max-w-md rounded-2xl border border-rose-500/40 bg-white dark:bg-slate-900 p-5 text-center shadow-xl">
              <p className="text-rose-500 font-semibold mb-1">WebGL2 渲染器初始化失败</p>
              <p className="text-xs opacity-75">{webglError}</p>
            </div>
          </div>
        )}

        {settings.editLandmarks && !cleanMode && (
          <div className="absolute inset-0 pointer-events-none z-30">
            <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full border border-indigo-500/35 bg-white/95 dark:bg-slate-900/95 px-4 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 backdrop-blur-md shadow-md whitespace-nowrap">
              锚点校准模式：直接拖拽彩色控制点对齐双眼、嘴部、颈部枢纽与发根
            </div>
            {LANDMARK_PINS.map((pin) => {
              const pt = getPinCoord(pin.key);
              const pos = normToStagePercent(pt.x, pt.y);
              const isActive = draggingPin === pin.key;
              return (
                <div
                  key={pin.key}
                  style={{ left: pos.left, top: pos.top }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingPin(pin.key);
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group cursor-move"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 border-white shadow-md transition-transform ${
                      isActive ? 'scale-135' : 'group-hover:scale-125'
                    }`}
                    style={{ backgroundColor: pin.color }}
                  />
                  <span
                    className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-medium text-white shadow ${
                      pin.key === 'headCenter' ? '-top-6' : 'top-5'
                    }`}
                  >
                    {pin.label}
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
