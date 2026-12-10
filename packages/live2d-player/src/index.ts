/**
 * @mixel/live2d-player — Lightweight Zero-SDK WebGL2 2.5D Character Player (MIT)
 *
 * Put an interactive breathing, blinking, talking, cheek-pinchable anime character
 * onto any web page or HTML5 game in 4 lines of code.
 *
 * Supports:
 * - `.mixel2d.zip` & `rig.model.json` folders (native 34-layer 2K format + SoftParts)
 * - `.livliv` (`livliv-model` v4 / v3) read-only interoperability
 * - LobeHub `manifest.json`, `komarig/v1`, `langcore` `rig.json`
 * - 1-to-3 image PNGTubers (`loadPngTuber`)
 *
 * Zero-Cubism WebGL2 Engine · Not affiliated with Live2D Inc.
 */

import {
  applyTouchReactionToParams,
  computeAttachmentAnchors,
  createBlinkDirector,
  createIdleDirector,
  createPhysicsSolver,
  createPngTuberModel,
  createSoftPartsRig,
  DEFAULT_RIG_PARAMS,
  evaluateAttendPointer,
  evaluateMotion,
  evaluateOrganicBreath,
  importRigFromBlob,
  Live2DWebGL2Renderer,
  MOTION_PRESETS,
  resolveExpressionOverrides,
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
  VOWEL_PRESETS,
  type AttachmentAnchor,
  type AttachmentAnchorName,
  type AvatarModel,
  type CameraPresetId,
  type CameraTransform,
  type ExpressionId,
  type MotionId,
  type RigParams,
  type SoftPartsRigState,
  type TouchReactionMood,
  type VowelId,
} from '@mixel/live2d-engine';

export type {
  AttachmentAnchor,
  AttachmentAnchorName,
  AvatarModel,
  CameraPresetId,
  CameraTransform,
  ExpressionId,
  MotionId,
  RigParams,
  TouchReactionMood,
  VowelId,
};

export interface PlayerOptions {
  /** Enable automatic Attend cursor follow, cheek pinching, and head-pat on canvas (default: true) */
  autoPointer?: boolean;
  /** Enable automatic idle choreography (default: true) */
  autoIdle?: boolean;
  /** Enable automatic physiological blinking (default: true) */
  autoBlink?: boolean;
  /** Enable organic asymmetric breathing (default: true) */
  autoBreath?: boolean;
  /** Enable Physics3 + SoftParts squishy cheeks & twitching ears (default: true) */
  physics?: boolean;
  /** Enable anime forehead bangs shadow & brow-through-bangs passes (default: true) */
  animePasses?: boolean;
  /** Max devicePixelRatio clamp (default: 2.0) */
  maxDpr?: number;
  /** Deterministic seed for organic ear twitches */
  softPartsSeed?: number;
  /** Callback when tactile cheek reaction changes (`shy` | `jito` | `puffed` | `none`) */
  onReactionChange?: (mood: TouchReactionMood) => void;
}

export interface PngTuberInput {
  name?: string;
  idleUrl: string;
  talkUrl?: string;
  blinkUrl?: string;
  width?: number;
  height?: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class MixelLive2DPlayer {
  private canvas: HTMLCanvasElement;
  private renderer: Live2DWebGL2Renderer;
  private opts: Required<Omit<PlayerOptions, 'onReactionChange'>> & {
    onReactionChange?: (mood: TouchReactionMood) => void;
  };

  private model: AvatarModel | null = null;
  private manualParams: RigParams = { ...DEFAULT_RIG_PARAMS };
  private smoothParams: RigParams = { ...DEFAULT_RIG_PARAMS };
  private baseEyeSmooth = { eyeLOpen: 1, eyeROpen: 1 };
  private activeExpression: ExpressionId = 'normal';
  private activeMotion: { id: MotionId; startedAt: number; bounceFired: boolean } | null = null;
  private headPat: { startedAt: number; durationMs: number; dir: 1 | -1 } | null = null;

  private solver = createPhysicsSolver();
  private softRig: SoftPartsRigState | null = null;
  private idleDirector = createIdleDirector(typeof performance !== 'undefined' ? performance.now() : 0);
  private blinkDirector = createBlinkDirector(typeof performance !== 'undefined' ? performance.now() : 0);

  private camera: CameraTransform = { panX: 0, panY: 0.01, zoom: 1.0 };
  private cameraTarget: CameraTransform | null = null;

  private pointer = {
    active: false,
    nx: 0,
    ny: 0,
    speed: 0,
    faceLingerSec: 0,
    lastMovedAt: 0,
    lastGazeBlinkAt: 0,
    grabbingCheek: false,
    downX: 0,
    downY: 0,
    moved: false,
  };
  private lastMood: TouchReactionMood = 'none';

  private rafId = 0;
  private lastTickAt = 0;
  private running = false;
  private disposed = false;
  private resizeObs: ResizeObserver | null = null;
  private boundCleanup: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement, options: PlayerOptions = {}) {
    this.canvas = canvas;
    this.opts = {
      autoPointer: options.autoPointer ?? true,
      autoIdle: options.autoIdle ?? true,
      autoBlink: options.autoBlink ?? true,
      autoBreath: options.autoBreath ?? true,
      physics: options.physics ?? true,
      animePasses: options.animePasses ?? true,
      maxDpr: options.maxDpr ?? 2.0,
      softPartsSeed: options.softPartsSeed ?? 1337,
      onReactionChange: options.onReactionChange,
    };
    this.renderer = new Live2DWebGL2Renderer(canvas);
    this.syncSize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.syncSize());
      this.resizeObs.observe(canvas);
    }
    if (this.opts.autoPointer) {
      this.attachPointerListeners();
    }
  }

  /** Returns true if the current browser supports WebGL2 required by MixelLive2DPlayer. */
  public static isSupported(): boolean {
    if (typeof document === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      return Boolean(c.getContext('webgl2'));
    } catch {
      return false;
    }
  }

  /**
   * Load a character from:
   * - A URL to `.mixel2d.zip`, `.livliv`, or `rig.model.json`
   * - A `File` or `Blob` archive (`.mixel2d.zip`, `.livliv`, LobeHub, KomaRig, LangCore)
   * - An already-parsed `AvatarModel` object
   */
  public async load(source: string | File | Blob | AvatarModel): Promise<AvatarModel> {
    let loaded: AvatarModel;
    if (typeof source === 'string') {
      if (source.toLowerCase().endsWith('.json')) {
        const res = await fetch(source);
        if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status})`);
        const raw = await res.json();
        const base = new URL('.', new URL(source, window.location.href)).href;
        const parts = (raw.parts || []).map((p: any) => ({
          ...p,
          imageUrl:
            p.imageUrl && /^(data:|https?:|blob:)/.test(p.imageUrl)
              ? p.imageUrl
              : new URL(p.file || p.imageUrl, base).href,
        }));
        loaded = {
          ...raw,
          parts,
          sourceImageUrl: raw.sourceImageUrl ? new URL(raw.sourceImageUrl, base).href : parts[0]?.imageUrl || '',
        } as AvatarModel;
      } else {
        const res = await fetch(source);
        if (!res.ok) throw new Error(`Failed to fetch model package (${res.status})`);
        const blob = await res.blob();
        const imported = await importRigFromBlob(blob, source.split('/').pop() || 'avatar.zip');
        loaded = imported.kind === 'single' ? imported.model : imported.models[0];
      }
    } else if (source instanceof Blob) {
      const name = 'name' in source && typeof source.name === 'string' ? source.name : 'avatar.zip';
      const imported = await importRigFromBlob(source, name);
      loaded = imported.kind === 'single' ? imported.model : imported.models[0];
    } else {
      loaded = source;
    }

    this.setModel(loaded);
    if (!this.running) this.start();
    return loaded;
  }

  /** Load a lightweight 1-to-3 image PNGTuber onto the exact same Player API. */
  public loadPngTuber(input: PngTuberInput): AvatarModel {
    const model = createPngTuberModel(input);
    this.setModel(model);
    if (!this.running) this.start();
    return model;
  }

  public setModel(model: AvatarModel): void {
    this.model = model;
    this.softRig = createSoftPartsRig(
      resolveSoftPartsForModel(model),
      model.landmarks,
      this.opts.softPartsSeed
    );
    this.renderer.syncParts(model.parts);
  }

  public getModel(): AvatarModel | null {
    return this.model;
  }

  public setExpression(id: ExpressionId, intensity = 1.0): void {
    this.activeExpression = id;
    const ov = resolveExpressionOverrides(id, intensity);
    this.manualParams = { ...DEFAULT_RIG_PARAMS, ...ov };
  }

  public resetExpression(): void {
    this.setExpression('normal', 1.0);
  }

  public playMotion(id: MotionId): void {
    this.activeMotion = { id, startedAt: performance.now(), bounceFired: false };
  }

  public triggerBlink(doubleBlink = false): void {
    triggerManualBlink(this.blinkDirector, doubleBlink);
  }

  public setVowel(vowel: VowelId, opennessScale = 1.0): void {
    const preset = VOWEL_PRESETS.find((v) => v.id === vowel);
    if (!preset) return;
    this.manualParams = {
      ...this.manualParams,
      mouthOpenY: clamp((preset.params.mouthOpenY ?? 0) * opennessScale, 0, 1),
      mouthForm: preset.params.mouthForm ?? 0,
      mouthFunnel: preset.params.mouthFunnel ?? 0,
      mouthPucker: preset.params.mouthPucker ?? 0,
    };
  }

  public setParams(patch: Partial<RigParams>): void {
    this.manualParams = { ...this.manualParams, ...patch };
  }

  public getParams(): RigParams {
    return { ...this.smoothParams };
  }

  public setCamera(patch: Partial<CameraTransform>): void {
    this.cameraTarget = null;
    this.camera = { ...this.camera, ...patch };
  }

  public setCameraPreset(preset: CameraPresetId): void {
    if (!this.model) return;
    const headY = this.model.landmarks.headCenter.y;
    if (preset === 'full') {
      this.cameraTarget = { panX: 0, panY: 0.01, zoom: 1.0 };
    } else if (preset === 'bust') {
      const zoom = headY < 0.2 ? 1.85 : 1.44;
      const focusY = Math.min(0.42, headY + 0.13);
      this.cameraTarget = { panX: 0, panY: clamp((0.5 - focusY) * 0.88 * zoom, -0.4, 0.62), zoom };
    } else {
      const zoom = headY < 0.2 ? 2.55 : 2.12;
      const focusY = headY + 0.025;
      this.cameraTarget = { panX: 0, panY: clamp((0.5 - focusY) * 0.9 * zoom, -0.45, 0.95), zoom };
    }
  }

  public pinchCheek(side: 'left' | 'right', dxNorm: number, dyNorm: number, releaseAfterMs = 600): boolean {
    if (!this.model || !this.softRig) return false;
    const lm = this.model.landmarks;
    const pt = side === 'left' ? lm.leftCheek : lm.rightCheek;
    const hit = touchSoftCheekDown(this.softRig, pt.x, pt.y, lm);
    if (!hit.grabbed) return false;
    touchSoftCheekMove(this.softRig, pt.x + dxNorm, pt.y + dyNorm, lm);
    if (releaseAfterMs > 0) {
      window.setTimeout(() => {
        if (this.softRig) touchSoftCheekUp(this.softRig);
      }, releaseAfterMs);
    }
    return true;
  }

  public patHead(dir: 1 | -1 = 1): void {
    triggerHeadPatImpulse(this.solver.state, 0.85);
    this.headPat = { startedAt: performance.now(), durationMs: 1300, dir };
  }

  public hop(strength = 1.0): void {
    triggerBounceImpulse(this.solver.state, strength);
  }

  /** Live projected 2D canvas attachment points (`head_top`, `temple_l/r`, `cheek_l/r`, `eyes`, `brow_center`). */
  public getAnchors(): Record<AttachmentAnchorName, AttachmentAnchor> | null {
    if (!this.model) return null;
    return computeAttachmentAnchors(this.model, this.smoothParams, this.solver.state);
  }

  public snapshot(): string {
    return this.canvas.toDataURL('image/png');
  }

  public start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.lastTickAt = performance.now();
    const loop = (now: number) => {
      if (!this.running || this.disposed) return;
      this.rafId = requestAnimationFrame(loop);
      this.step(now);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public dispose(): void {
    this.stop();
    this.disposed = true;
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.boundCleanup.forEach((fn) => fn());
    this.boundCleanup = [];
    this.renderer.dispose();
  }

  private syncSize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.canvas.clientWidth || 512;
    const h = rect.height || this.canvas.clientHeight || 512;
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.maxDpr);
    this.renderer.resize(w, h, dpr);
  }

  private clientToNorm(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const mw = this.model?.width || 864;
    const mh = this.model?.height || 1152;
    const scale = Math.min(rect.width / mw, rect.height / mh) * 0.92 * this.camera.zoom;
    const nx = (px - rect.width * 0.5 - this.camera.panX * rect.width) / (mw * scale) + 0.5;
    const ny = (py - rect.height * 0.5 - this.camera.panY * rect.height) / (mh * scale) + 0.5;
    return { x: clamp(nx, 0.02, 0.98), y: clamp(ny, 0.02, 0.98) };
  }

  private attachPointerListeners(): void {
    const onDown = (e: PointerEvent) => {
      if (!this.model) return;
      this.pointer.downX = e.clientX;
      this.pointer.downY = e.clientY;
      this.pointer.moved = false;
      if (this.opts.physics && this.softRig) {
        const pt = this.clientToNorm(e.clientX, e.clientY);
        const hit = touchSoftCheekDown(this.softRig, pt.x, pt.y, this.model.landmarks);
        if (hit.grabbed) {
          this.pointer.grabbingCheek = true;
          this.canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (this.pointer.grabbingCheek && this.model && this.softRig) {
        const pt = this.clientToNorm(e.clientX, e.clientY);
        touchSoftCheekMove(this.softRig, pt.x, pt.y, this.model.landmarks);
        this.pointer.moved = true;
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp((((e.clientX - rect.left) / rect.width) * 2 - 1) * 1.2, -1.8, 1.8);
      const ny = clamp((((e.clientY - rect.top) / rect.height) * 2 - 1) * 1.2, -1.8, 1.8);
      const now = performance.now();
      const jump = this.pointer.active ? Math.hypot(nx - this.pointer.nx, ny - this.pointer.ny) : 0;
      const elapsedSec = Math.max(0.016, (now - this.pointer.lastMovedAt) / 1000);
      if (jump > 0.72 && this.opts.autoBlink && now - this.pointer.lastGazeBlinkAt > 1200) {
        triggerManualBlink(this.blinkDirector, false);
        this.pointer.lastGazeBlinkAt = now;
      }
      this.pointer.active = true;
      this.pointer.nx = nx;
      this.pointer.ny = ny;
      this.pointer.speed = Math.min(4, jump / elapsedSec);
      this.pointer.lastMovedAt = now;
      if (Math.hypot(e.clientX - this.pointer.downX, e.clientY - this.pointer.downY) > 6) {
        this.pointer.moved = true;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (this.pointer.grabbingCheek && this.softRig) {
        touchSoftCheekUp(this.softRig);
        this.pointer.grabbingCheek = false;
        this.canvas.releasePointerCapture?.(e.pointerId);
        return;
      }
      if (!this.pointer.moved && this.model) {
        const pt = this.clientToNorm(e.clientX, e.clientY);
        const hc = this.model.landmarks.headCenter;
        const fr = this.model.landmarks.faceRadius;
        if (Math.abs(pt.x - hc.x) < fr.rx * 1.45 && pt.y < hc.y + fr.ry * 0.65 && pt.y > hc.y - fr.ry * 1.6) {
          this.patHead(pt.x >= hc.x ? 1 : -1);
        } else {
          this.hop(1.0);
        }
      }
    };

    const onLeave = () => {
      if (!this.pointer.grabbingCheek) {
        this.pointer.active = false;
      }
    };

    this.canvas.addEventListener('pointerdown', onDown);
    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('pointercancel', onUp);
    this.canvas.addEventListener('pointerleave', onLeave);
    this.boundCleanup.push(() => {
      this.canvas.removeEventListener('pointerdown', onDown);
      this.canvas.removeEventListener('pointermove', onMove);
      this.canvas.removeEventListener('pointerup', onUp);
      this.canvas.removeEventListener('pointercancel', onUp);
      this.canvas.removeEventListener('pointerleave', onLeave);
    });
  }

  private step(now: number): void {
    const dt = clamp((now - this.lastTickAt) / 1000, 0.001, 0.05);
    this.lastTickAt = now;

    if (this.cameraTarget) {
      const k = 1 - Math.exp(-9.5 * dt);
      const t = this.cameraTarget;
      this.camera = {
        panX: this.camera.panX + (t.panX - this.camera.panX) * k,
        panY: this.camera.panY + (t.panY - this.camera.panY) * k,
        zoom: this.camera.zoom + (t.zoom - this.camera.zoom) * k,
      };
      if (
        Math.abs(this.camera.panX - t.panX) < 0.001 &&
        Math.abs(this.camera.panY - t.panY) < 0.001 &&
        Math.abs(this.camera.zoom - t.zoom) < 0.003
      ) {
        this.camera = t;
        this.cameraTarget = null;
      }
    }

    const model = this.model;
    if (!model) return;

    const base = this.manualParams;
    const target: RigParams = { ...base };

    if (this.opts.autoBreath) {
      target.breath = clamp(base.breath + evaluateOrganicBreath(now * 0.001) * 0.68, 0, 1);
    }

    const pointerFresh =
      !this.pointer.grabbingCheek &&
      this.pointer.active &&
      now - this.pointer.lastMovedAt < 2200;

    if (pointerFresh) {
      this.pointer.speed *= Math.exp(-7 * dt);
      const nearFace = Math.hypot(this.pointer.nx, this.pointer.ny + 0.15) < 0.72;
      this.pointer.faceLingerSec = nearFace
        ? Math.min(4, this.pointer.faceLingerSec + dt)
        : Math.max(0, this.pointer.faceLingerSec - dt * 2.5);
      const att = evaluateAttendPointer(
        this.pointer.nx,
        this.pointer.ny,
        this.pointer.speed,
        this.pointer.faceLingerSec
      );
      target.angleX = clamp(base.angleX + att.angleX, -30, 30);
      target.angleY = clamp(base.angleY + att.angleY, -30, 30);
      target.angleZ = clamp(base.angleZ + att.angleZ, -30, 30);
      target.eyeBallX = clamp(base.eyeBallX + att.eyeBallX, -1, 1);
      target.eyeBallY = clamp(base.eyeBallY + att.eyeBallY, -1, 1);
      target.bodyAngleX = clamp(base.bodyAngleX + att.bodyAngleX, -15, 15);
      target.bodyAngleZ = clamp(base.bodyAngleZ + att.bodyAngleZ, -12, 12);
    }

    const idleRes = stepIdleDirector(this.idleDirector, target, now, dt, {
      enabled: this.opts.autoIdle,
      pointerActive: pointerFresh || this.pointer.grabbingCheek,
      manualMotionActive: Boolean(this.activeMotion) || Boolean(this.headPat),
      manualExpressionActive: this.activeExpression !== 'normal',
      manualSliderCooldownUntil: 0,
    });
    if (idleRes.triggerBounceStrength) {
      triggerBounceImpulse(this.solver.state, idleRes.triggerBounceStrength);
    }

    if (this.softRig && this.activeExpression === 'normal') {
      const react = applyTouchReactionToParams(this.softRig, target, model.landmarks);
      if (react.activeMood !== this.lastMood) {
        this.lastMood = react.activeMood;
        this.opts.onReactionChange?.(react.activeMood);
      }
    }

    if (this.headPat) {
      const pt = (now - this.headPat.startedAt) / this.headPat.durationMs;
      if (pt >= 1) {
        this.headPat = null;
      } else {
        const env = Math.sin(pt * Math.PI);
        target.eyeLOpen = Math.max(0, target.eyeLOpen * (1 - 0.86 * env));
        target.eyeROpen = Math.max(0, target.eyeROpen * (1 - 0.86 * env));
        target.eyeLSmile = Math.min(1, Math.max(target.eyeLSmile, 0.95 * env));
        target.eyeRSmile = Math.min(1, Math.max(target.eyeRSmile, 0.95 * env));
        target.cheekBlush = Math.min(1, target.cheekBlush + 0.58 * env);
        target.angleZ = clamp(target.angleZ + this.headPat.dir * 9 * env, -30, 30);
      }
    }

    if (this.activeMotion) {
      const preset = MOTION_PRESETS.find((m) => m.id === this.activeMotion!.id);
      const dur = preset?.durationMs || 1500;
      const mt = (now - this.activeMotion.startedAt) / dur;
      if (mt >= 1) {
        this.activeMotion = null;
      } else {
        if (preset?.bounceAt !== undefined && !this.activeMotion.bounceFired && mt >= preset.bounceAt) {
          this.activeMotion.bounceFired = true;
          triggerBounceImpulse(this.solver.state, preset.bounceStrength ?? 1.0);
        }
        const ov = evaluateMotion(this.activeMotion.id, mt);
        if (ov.angleX !== undefined) target.angleX = clamp(target.angleX + ov.angleX, -30, 30);
        if (ov.angleY !== undefined) target.angleY = clamp(target.angleY + ov.angleY, -30, 30);
        if (ov.angleZ !== undefined) target.angleZ = clamp(target.angleZ + ov.angleZ, -30, 30);
        if (ov.bodyAngleX !== undefined) target.bodyAngleX = clamp(target.bodyAngleX + ov.bodyAngleX, -15, 15);
        if (ov.bodyAngleZ !== undefined) target.bodyAngleZ = clamp(target.bodyAngleZ + ov.bodyAngleZ, -12, 12);
        if (ov.eyeLOpen !== undefined) target.eyeLOpen = clamp(target.eyeLOpen * ov.eyeLOpen, 0, 1.25);
        if (ov.eyeROpen !== undefined) target.eyeROpen = clamp(target.eyeROpen * ov.eyeROpen, 0, 1.25);
        if (ov.mouthOpenY !== undefined) target.mouthOpenY = Math.max(target.mouthOpenY, ov.mouthOpenY);
        if (ov.cheekBlush !== undefined) target.cheekBlush = clamp(target.cheekBlush + ov.cheekBlush, 0, 1);
      }
    }

    const blink = stepBlinkDirector(this.blinkDirector, now, dt, { enabled: this.opts.autoBlink });
    const kFast = 1 - Math.exp(-18 * dt);
    const kMed = 1 - Math.exp(-11 * dt);
    const kHead = 1 - Math.exp(-8.5 * dt);
    const sp = this.smoothParams;

    sp.angleX += (target.angleX - sp.angleX) * kHead;
    sp.angleY += (target.angleY - sp.angleY) * kHead;
    sp.angleZ += (target.angleZ - sp.angleZ) * kHead;
    this.baseEyeSmooth.eyeLOpen += (target.eyeLOpen - this.baseEyeSmooth.eyeLOpen) * kFast;
    this.baseEyeSmooth.eyeROpen += (target.eyeROpen - this.baseEyeSmooth.eyeROpen) * kFast;
    sp.eyeLOpen = clamp(this.baseEyeSmooth.eyeLOpen * blink.eyeLMul, 0, 1.25);
    sp.eyeROpen = clamp(this.baseEyeSmooth.eyeROpen * blink.eyeRMul, 0, 1.25);
    sp.eyeLSmile += (target.eyeLSmile - sp.eyeLSmile) * kMed;
    sp.eyeRSmile += (target.eyeRSmile - sp.eyeRSmile) * kMed;
    sp.eyeBallX += (target.eyeBallX - sp.eyeBallX) * kFast;
    sp.eyeBallY += (target.eyeBallY - sp.eyeBallY) * kFast;
    sp.eyeStarry += (target.eyeStarry - sp.eyeStarry) * kMed;
    sp.browY += (target.browY - sp.browY) * kMed;
    sp.browLY += (target.browLY - sp.browLY) * kMed;
    sp.browRY += (target.browRY - sp.browRY) * kMed;
    sp.browLAngle += (target.browLAngle - sp.browLAngle) * kMed;
    sp.browRAngle += (target.browRAngle - sp.browRAngle) * kMed;
    sp.mouthOpenY += (target.mouthOpenY - sp.mouthOpenY) * kFast;
    sp.mouthForm += (target.mouthForm - sp.mouthForm) * kMed;
    sp.mouthFunnel += (target.mouthFunnel - sp.mouthFunnel) * kMed;
    sp.mouthPucker += (target.mouthPucker - sp.mouthPucker) * kMed;
    sp.mouthX += (target.mouthX - sp.mouthX) * kMed;
    sp.cheekPuff += (target.cheekPuff - sp.cheekPuff) * kMed;
    sp.cheekBlush += (target.cheekBlush - sp.cheekBlush) * kMed;
    sp.bodyAngleX += (target.bodyAngleX - sp.bodyAngleX) * kHead;
    sp.bodyAngleY += (target.bodyAngleY - sp.bodyAngleY) * kHead;
    sp.bodyAngleZ += (target.bodyAngleZ - sp.bodyAngleZ) * kHead;
    sp.breath += (target.breath - sp.breath) * kMed;
    sp.wind += (target.wind - sp.wind) * kMed;

    stepPhysicsSolver(this.solver, sp, dt, this.opts.physics);
    if (this.softRig) {
      stepSoftPartsRig(this.softRig, sp, dt, this.opts.physics ? sp.physicsStrength : 0);
    }

    if (this.renderer.isAllLoaded(model.parts)) {
      this.renderer.render(model, model.parts, sp, this.solver.state, this.camera, {
        showMesh: false,
        highlightedPartId: null,
        animePassesEnabled: this.opts.animePasses,
        softRig: this.softRig,
      });
    }
  }
}

export function createPlayer(canvas: HTMLCanvasElement, options?: PlayerOptions): MixelLive2DPlayer {
  return new MixelLive2DPlayer(canvas, options);
}
