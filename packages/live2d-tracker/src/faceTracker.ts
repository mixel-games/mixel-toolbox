/**
 * Offline MediaPipe ARKit 52 Blendshape Tracker, Privacy Point-Cloud Visualizer
 * & Web Audio Microphone Lip-Sync Analyzer.
 *
 * Adapted from Misakago/langcore-live2d-studio (MIT) and wired directly to
 * @mixel/live2d-engine unified RigParams.
 * Zero external CDN requests: loads local `./mediapipe/wasm` & `./mediapipe/face_landmarker.task`.
 */

import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  mapCubismParamsToRig,
  OneEuroFilter,
  type CubismParamId,
  type FaceTrackingConfig,
  type RigParams,
  type TrackingTelemetry,
} from '@mixel/live2d-engine';
import { VowelFormantAnalyzer, type LipSyncVowelFrame } from './vowelFormant';
import {
  applyAutoEmotionBoost,
  applySmoothDeadzone,
  extractHead6DoF,
} from './vtuberFusion';

interface CalibrationOffsets {
  yaw: number;
  pitch: number;
  roll: number;
  tx: number;
  ty: number;
  tz: number;
  mouthOpen: number;
  initialized: boolean;
}

export interface TrackingDeviceOption {
  deviceId: string;
  label: string;
}

/** Enumerate available webcams and microphones safely (works before or after permission grant). */
export async function listTrackingDevices(): Promise<{
  cameras: TrackingDeviceOption[];
  microphones: TrackingDeviceOption[];
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return { cameras: [], microphones: [] };
  }
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    const cameras: TrackingDeviceOption[] = [];
    const microphones: TrackingDeviceOption[] = [];
    let camIdx = 1;
    let micIdx = 1;
    for (const d of all) {
      if (!d.deviceId) continue;
      if (d.kind === 'videoinput') {
        cameras.push({ deviceId: d.deviceId, label: d.label || `Camera ${camIdx++}` });
      } else if (d.kind === 'audioinput') {
        microphones.push({ deviceId: d.deviceId, label: d.label || `Microphone ${micIdx++}` });
      }
    }
    return { cameras, microphones };
  } catch {
    return { cameras: [], microphones: [] };
  }
}

const WASM_LOCAL = './mediapipe/wasm';
const MODEL_LOCAL = './mediapipe/face_landmarker.task';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class WebcamFaceTracker {
  private landmarker: FaceLandmarker | null = null;
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private running = false;
  private lastVideoTime = -1;
  private lastStepMs = performance.now();
  private frameCounter = 0;
  private fpsTimestamp = performance.now();
  private currentFps = 0;

  private calibration: CalibrationOffsets = {
    yaw: 0,
    pitch: 0,
    roll: 0,
    tx: 0,
    ty: 0,
    tz: -55,
    mouthOpen: 0,
    initialized: false,
  };
  private lastRawPose = { yaw: 0, pitch: 0, roll: 0, tx: 0, ty: 0, tz: -55, mouthOpen: 0 };
  private smoothPos = { x: 0, y: 0, z: 0 };
  private filters = new Map<CubismParamId, OneEuroFilter>();
  private smoothedCubism: Partial<Record<CubismParamId, number>> = {};
  private latestLandmarks: Array<{ x: number; y: number; z: number }> = [];

  public async start(videoEl: HTMLVideoElement, videoDeviceId?: string): Promise<void> {
    this.stop();
    this.video = videoEl;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Webcam access is unavailable in this browser context (HTTPS or localhost required).');
    }

    const videoConstraints: MediaTrackConstraints = {
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 30 },
      ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : { facingMode: 'user' }),
    };

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: false,
    });

    videoEl.srcObject = this.stream;
    await videoEl.play();

    if (!this.landmarker) {
      const fileset = await FilesetResolver.forVisionTasks(WASM_LOCAL);
      try {
        this.landmarker = await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_LOCAL, delegate: 'GPU' },
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      } catch {
        // Fallback cleanly to CPU delegate if GPU delegate is unavailable
        this.landmarker = await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_LOCAL, delegate: 'CPU' },
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      }
    }

    this.running = true;
    this.lastVideoTime = -1;
    this.lastStepMs = performance.now();
    this.fpsTimestamp = performance.now();
    this.frameCounter = 0;
    this.filters.clear();
  }

  public stop(): void {
    this.running = false;
    this.latestLandmarks = [];
    this.filters.clear();
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }
  }

  public calibrateNeutral(): void {
    this.calibration = { ...this.lastRawPose, initialized: true };
  }

  public getLandmarks(): Array<{ x: number; y: number; z: number }> {
    return this.latestLandmarks;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public step(
    config: FaceTrackingConfig
  ): { params: Partial<RigParams> | null; telemetry: TrackingTelemetry } {
    if (!this.running || !this.video || !this.landmarker || this.video.readyState < 2) {
      return {
        params: null,
        telemetry: {
          active: this.running,
          fps: this.currentFps,
          faceDetected: false,
          confidence: 0,
          headYaw: 0,
          headPitch: 0,
          headRoll: 0,
          jawOpen: 0,
          eyeBlinkL: 0,
          eyeBlinkR: 0,
        },
      };
    }

    const now = performance.now();
    if (this.video.currentTime === this.lastVideoTime) {
      const hasAny = Object.keys(this.smoothedCubism).length > 0;
      return {
        params: hasAny ? mapCubismParamsToRig(this.smoothedCubism) : null,
        telemetry: {
          active: true,
          fps: this.currentFps,
          faceDetected: this.latestLandmarks.length > 0,
          confidence: this.latestLandmarks.length > 0 ? 0.96 : 0,
          headYaw: this.smoothedCubism.ParamAngleX ?? 0,
          headPitch: this.smoothedCubism.ParamAngleY ?? 0,
          headRoll: this.smoothedCubism.ParamAngleZ ?? 0,
          jawOpen: this.smoothedCubism.ParamMouthOpenY ?? 0,
          eyeBlinkL: 1 - (this.smoothedCubism.ParamEyeLOpen ?? 1),
          eyeBlinkR: 1 - (this.smoothedCubism.ParamEyeROpen ?? 1),
        },
      };
    }

    const dt = Math.min(Math.max((now - this.lastStepMs) / 1000, 0.004), 0.1);
    this.lastStepMs = now;
    this.lastVideoTime = this.video.currentTime;
    this.frameCounter++;
    if (now - this.fpsTimestamp >= 1000) {
      this.currentFps = Math.round((this.frameCounter * 1000) / (now - this.fpsTimestamp));
      this.frameCounter = 0;
      this.fpsTimestamp = now;
    }

    const result = this.landmarker.detectForVideo(this.video, now);
    const hasFace = result.faceLandmarks && result.faceLandmarks.length > 0;

    if (!hasFace) {
      this.latestLandmarks = [];
      return {
        params: null,
        telemetry: {
          active: true,
          fps: this.currentFps,
          faceDetected: false,
          confidence: 0,
          headYaw: 0,
          headPitch: 0,
          headRoll: 0,
          jawOpen: 0,
          eyeBlinkL: 0,
          eyeBlinkR: 0,
        },
      };
    }

    this.latestLandmarks = result.faceLandmarks[0];
    const bs: Record<string, number> = {};
    if (result.faceBlendshapes && result.faceBlendshapes[0]) {
      for (const cat of result.faceBlendshapes[0].categories) {
        bs[cat.categoryName] = cat.score;
      }
    }

    let rawYaw = 0;
    let rawPitch = 0;
    let rawRoll = 0;
    let rawTx = 0;
    let rawTy = 0;
    let rawTz = -55;
    if (result.facialTransformationMatrixes && result.facialTransformationMatrixes[0]) {
      const pose6 = extractHead6DoF(result.facialTransformationMatrixes[0].data);
      rawYaw = pose6.yaw;
      rawPitch = pose6.pitch;
      rawRoll = pose6.roll;
      rawTx = pose6.tx;
      rawTy = pose6.ty;
      rawTz = pose6.tz;
    }

    const rawJaw = bs.jawOpen ?? 0;
    this.lastRawPose = { yaw: rawYaw, pitch: rawPitch, roll: rawRoll, tx: rawTx, ty: rawTy, tz: rawTz, mouthOpen: rawJaw };

    // Auto-anchor initial position depth on first face lock so 6DoF lean-in starts centered at 0
    if (!this.calibration.initialized) {
      this.calibration = {
        ...this.calibration,
        tx: rawTx,
        ty: rawTy,
        tz: rawTz,
        initialized: true,
      };
    }

    const mirrorSign = config.mirror ? -1 : 1;
    const yawInv = config.invertYaw ? -1 : 1;
    const pitchInv = config.invertPitch ? -1 : 1;
    const headSens = config.headSensitivity;
    const eyeSens = config.eyeSensitivity;
    const mouthSens = config.mouthSensitivity;
    const deadzone = config.deadzone ?? 0.03;

    const yawDeg = applySmoothDeadzone(
      clamp((rawYaw - this.calibration.yaw) * 1.18 * headSens * mirrorSign * yawInv, -30, 30),
      deadzone,
      30
    );
    const pitchDeg = applySmoothDeadzone(
      clamp(-(rawPitch - this.calibration.pitch) * 1.28 * headSens * pitchInv, -30, 30),
      deadzone,
      30
    );
    const rollDeg = applySmoothDeadzone(
      clamp((rawRoll - this.calibration.roll) * 1.08 * headSens * mirrorSign, -30, 30),
      deadzone,
      30
    );

    // 6DoF normalized translation deltas (-1..1): leaning closer (tz less negative) yields positive posZ!
    const rawPosX = clamp(((rawTx - this.calibration.tx) / 14) * mirrorSign, -1, 1);
    const rawPosY = clamp(-((rawTy - this.calibration.ty) / 12), -1, 1);
    const rawPosZ = clamp((rawTz - this.calibration.tz) / 18, -1, 1);
    const posAlpha = 1 - Math.exp(-7.5 * dt);
    this.smoothPos.x += (applySmoothDeadzone(rawPosX, deadzone * 1.2, 1) - this.smoothPos.x) * posAlpha;
    this.smoothPos.y += (applySmoothDeadzone(rawPosY, deadzone * 1.2, 1) - this.smoothPos.y) * posAlpha;
    this.smoothPos.z += (applySmoothDeadzone(rawPosZ, deadzone * 1.4, 1) - this.smoothPos.z) * posAlpha;

    const blinkL = bs.eyeBlinkLeft ?? 0;
    const blinkR = bs.eyeBlinkRight ?? 0;
    const wideL = bs.eyeWideLeft ?? 0;
    const wideR = bs.eyeWideRight ?? 0;
    const squintL = bs.eyeSquintLeft ?? 0;
    const squintR = bs.eyeSquintRight ?? 0;

    const rawEyeOpenL = clamp(1 - blinkL * 1.38 * eyeSens + wideL * 0.42, 0, 1.25);
    const rawEyeOpenR = clamp(1 - blinkR * 1.38 * eyeSens + wideR * 0.42, 0, 1.25);
    const mappedEyeLOpen = config.mirror ? rawEyeOpenR : rawEyeOpenL;
    const mappedEyeROpen = config.mirror ? rawEyeOpenL : rawEyeOpenR;

    const smileScoreL = clamp((bs.mouthSmileLeft ?? 0) * 0.72 + squintL * 0.65, 0, 1);
    const smileScoreR = clamp((bs.mouthSmileRight ?? 0) * 0.72 + squintR * 0.65, 0, 1);

    const lookOutL = bs.eyeLookOutLeft ?? 0;
    const lookInL = bs.eyeLookInLeft ?? 0;
    const lookOutR = bs.eyeLookOutRight ?? 0;
    const lookInR = bs.eyeLookInRight ?? 0;
    const gazeX = clamp(((lookOutR - lookInR) + (lookInL - lookOutL)) * 0.95 * eyeSens * mirrorSign, -1, 1);

    const lookUp = ((bs.eyeLookUpLeft ?? 0) + (bs.eyeLookUpRight ?? 0)) * 0.5;
    const lookDown = ((bs.eyeLookDownLeft ?? 0) + (bs.eyeLookDownRight ?? 0)) * 0.5;
    const gazeY = clamp((lookUp - lookDown) * 1.35 * eyeSens, -1, 1);

    const browUpInner = bs.browInnerUp ?? 0;
    const browUpL = bs.browOuterUpLeft ?? 0;
    const browUpR = bs.browOuterUpRight ?? 0;
    const browDownL = bs.browDownLeft ?? 0;
    const browDownR = bs.browDownRight ?? 0;
    const rawBrowLY = clamp((browUpL * 0.72 + browUpInner * 0.52 - browDownL * 1.15) * 1.28, -1, 1);
    const rawBrowRY = clamp((browUpR * 0.72 + browUpInner * 0.52 - browDownR * 1.15) * 1.28, -1, 1);
    const rawBrowLAngle = clamp((browUpInner - browDownL) * 0.95, -1, 1);
    const rawBrowRAngle = clamp((browUpInner - browDownR) * 0.95, -1, 1);

    const mouthOpenY = clamp((rawJaw - this.calibration.mouthOpen * 0.5) * 1.78 * mouthSens, 0, 1);
    const smileAvg = ((bs.mouthSmileLeft ?? 0) + (bs.mouthSmileRight ?? 0)) * 0.5;
    const frownAvg = ((bs.mouthFrownLeft ?? 0) + (bs.mouthFrownRight ?? 0)) * 0.5;
    const pucker = clamp((bs.mouthPucker ?? 0) * 1.45 * mouthSens, 0, 1);
    const funnel = clamp((bs.mouthFunnel ?? 0) * 1.55 * mouthSens, 0, 1);
    const mouthSide = ((bs.mouthRight ?? 0) - (bs.mouthLeft ?? 0)) * 1.5 * mirrorSign;
    const mouthForm = clamp(smileAvg * 1.4 - frownAvg * 1.15 - pucker * 0.55, -1, 1);
    const cheekPuff = clamp((bs.cheekPuff ?? 0) * 1.5, 0, 1);
    const cheek = clamp(0.2 + smileAvg * 0.72 + cheekPuff * 0.35 + (bs.cheekSquintLeft ?? 0) * 0.25, 0, 1);

    const target: Partial<Record<CubismParamId, number>> = {
      ParamAngleX: yawDeg,
      ParamAngleY: pitchDeg,
      ParamAngleZ: rollDeg,
      ParamBodyAngleX: clamp(yawDeg * 0.36, -15, 15),
      ParamBodyAngleY: clamp(pitchDeg * 0.22, -10, 10),
      ParamBodyAngleZ: clamp(rollDeg * 0.4, -12, 12),
      ParamEyeLOpen: mappedEyeLOpen,
      ParamEyeROpen: mappedEyeROpen,
      ParamEyeLSmile: config.mirror ? smileScoreR : smileScoreL,
      ParamEyeRSmile: config.mirror ? smileScoreL : smileScoreR,
      ParamEyeBallX: gazeX,
      ParamEyeBallY: gazeY,
      ParamBrowLY: config.mirror ? rawBrowRY : rawBrowLY,
      ParamBrowRY: config.mirror ? rawBrowLY : rawBrowRY,
      ParamBrowLAngle: config.mirror ? rawBrowRAngle : rawBrowLAngle,
      ParamBrowRAngle: config.mirror ? rawBrowLAngle : rawBrowRAngle,
      ParamMouthOpenY: mouthOpenY,
      ParamMouthForm: mouthForm,
      ParamMouthFunnel: funnel,
      ParamMouthPucker: pucker,
      ParamMouthX: clamp(mouthSide, -1, 1),
      ParamCheekPuff: cheekPuff,
      ParamCheek: cheek,
    };

    const baseMinCutoff = 0.65 + (1 - config.smoothing) * 3.8;
    const baseBeta = 0.02 + (1 - config.smoothing) * 0.14;

    for (const key of Object.keys(target) as CubismParamId[]) {
      const val = target[key]!;
      let f = this.filters.get(key);
      const isSnappy = key.includes('Eye') || key.includes('Mouth');
      const minC = isSnappy ? baseMinCutoff * 1.65 : baseMinCutoff;
      const beta = isSnappy ? baseBeta * 1.8 : baseBeta;
      if (!f) {
        f = new OneEuroFilter(minC, beta);
        this.filters.set(key, f);
      } else {
        f.setParams(minC, beta);
      }
      this.smoothedCubism[key] = f.filter(val, dt);
    }

    const rigOut = mapCubismParamsToRig(this.smoothedCubism);
    applyAutoEmotionBoost(rigOut, smileAvg, cheekPuff, config.autoEmotionBoost !== false);

    return {
      params: rigOut,
      telemetry: {
        active: true,
        fps: this.currentFps,
        faceDetected: true,
        confidence: 0.97,
        headYaw: yawDeg,
        headPitch: pitchDeg,
        headRoll: rollDeg,
        jawOpen: mouthOpenY,
        eyeBlinkL: blinkL,
        eyeBlinkR: blinkR,
        posX: this.smoothPos.x,
        posY: this.smoothPos.y,
        posZ: this.smoothPos.z,
      },
    };
  }
}

export class AudioLipSyncAnalyzer {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private timeData: Uint8Array<ArrayBuffer> | null = null;
  private freqDbData: Float32Array<ArrayBuffer> | null = null;
  private powerBuf: Float32Array | null = null;
  private formant = new VowelFormantAnalyzer();
  private smoothVol = 0;

  public async start(audioDeviceId?: string): Promise<void> {
    this.stop();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true,
      video: false,
    });
    this.ctx = new AudioContext();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.45;
    src.connect(this.analyser);
    this.timeData = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
    this.freqDbData = new Float32Array(new ArrayBuffer(this.analyser.frequencyBinCount * 4));
    this.powerBuf = new Float32Array(this.analyser.frequencyBinCount);
    this.formant.reset();
  }

  public stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.analyser = null;
    this.timeData = null;
    this.freqDbData = null;
    this.powerBuf = null;
    this.formant.reset();
    this.smoothVol = 0;
  }

  public getMouthOpen(): number {
    if (!this.analyser || !this.timeData) return 0;
    this.analyser.getByteTimeDomainData(this.timeData);
    let sum = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const n = (this.timeData[i] - 128) / 128;
      sum += n * n;
    }
    const rms = Math.sqrt(sum / this.timeData.length);
    const raw = clamp((rms - 0.016) * 6.8, 0, 1);
    this.smoothVol += (raw - this.smoothVol) * 0.4;
    return this.smoothVol;
  }

  /** Full formant-driven 5-vowel lip-sync frame (auto-calibrated to the speaker's voice). */
  public getLipSyncFrame(dtSec = 1 / 60): LipSyncVowelFrame {
    const open = this.getMouthOpen();
    if (!this.analyser || !this.ctx || !this.freqDbData || !this.powerBuf) {
      return {
        mouthOpenY: open,
        mouthForm: 0,
        mouthFunnel: 0,
        mouthPucker: 0,
        vowelCue: 0,
        vowel: open > 0.12 ? 'A' : 'REST',
      };
    }
    this.analyser.getFloatFrequencyData(this.freqDbData);
    for (let i = 0; i < this.freqDbData.length; i++) {
      const db = this.freqDbData[i];
      this.powerBuf[i] = Number.isFinite(db) && db > -140 ? Math.pow(10, db / 10) : 0;
    }
    const binHz = this.ctx.sampleRate / this.analyser.fftSize;
    return this.formant.pushPowerSpectrum(this.powerBuf, binHz, open, dtSec);
  }
}

const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
  148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10,
];
const LEFT_EYE_INDICES = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33];
const RIGHT_EYE_INDICES = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398, 362];
const LIPS_INDICES = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61];

/**
 * Render the Privacy Point-Cloud Canvas (hides raw RGB camera video while showing live
 * cyan/emerald facial contour feedback for VTuber/stream privacy).
 */
export function drawPrivacyPointCloud(
  canvas: HTMLCanvasElement,
  landmarks: Array<{ x: number; y: number; z: number }>,
  mirror = true
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (!landmarks || landmarks.length < 400) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Privacy Point-Cloud · Waiting for face...', w / 2, h / 2);
    return;
  }

  const px = (idx: number) => (mirror ? 1 - landmarks[idx].x : landmarks[idx].x) * w;
  const py = (idx: number) => landmarks[idx].y * h;

  // Sparse glowing cyan dots
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  for (let i = 0; i < landmarks.length; i += 4) {
    const x = (mirror ? 1 - landmarks[i].x : landmarks[i].x) * w;
    const y = landmarks[i].y * h;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  const strokePath = (indices: number[], color: string, width = 1.6) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    indices.forEach((idx, i) => {
      const x = px(idx);
      const y = py(idx);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  strokePath(FACE_OVAL_INDICES, 'rgba(56, 189, 248, 0.75)', 1.5);
  strokePath(LEFT_EYE_INDICES, '#34d399', 1.8);
  strokePath(RIGHT_EYE_INDICES, '#34d399', 1.8);
  strokePath(LIPS_INDICES, '#f472b6', 1.8);
}
