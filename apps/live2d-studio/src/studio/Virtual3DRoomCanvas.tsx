import React, { useEffect, useRef } from 'react';
import {
  getVirtualRoomPreset,
  project3DPoint,
  stepAudioEqBars,
  VIRTUAL_ROOM_PRESETS,
  type Camera3D,
  type VirtualRoomId,
} from '@mixel/live2d-engine';

interface Virtual3DRoomCanvasProps {
  roomId: VirtualRoomId;
  /** Shared live ref updated at 60 FPS by StageViewport (zero React re-renders!) */
  liveDriveRef: React.MutableRefObject<{
    yawNorm: number; // -1..1
    pitchNorm: number; // -1..1
    posX: number; // -1..1
    posY: number; // -1..1
    posZ: number; // -1..1
    audioEnergy: number; // 0..1
  }>;
  blurPx?: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  hue: number;
}

interface RainStreak {
  x: number; // 0..1
  y: number; // 0..1
  len: number; // 0.03..0.09
  speed: number; // 0.35..0.9
  alpha: number;
}

function createParticles(count: number): Particle3D[] {
  const arr: Particle3D[] = [];
  let s = 918273;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    arr.push({
      x: (rnd() - 0.5) * 9.5,
      y: (rnd() - 0.5) * 6.0,
      z: 1.4 + rnd() * 7.8,
      vx: (rnd() - 0.5) * 0.25,
      vy: (rnd() - 0.5) * 0.2,
      size: 0.45 + rnd() * 1.15,
      phase: rnd() * Math.PI * 2,
      hue: rnd(),
    });
  }
  return arr;
}

function createRainStreaks(count: number): RainStreak[] {
  const arr: RainStreak[] = [];
  let s = 442911;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    arr.push({
      x: 0.14 + rnd() * 0.72,
      y: rnd(),
      len: 0.03 + rnd() * 0.06,
      speed: 0.22 + rnd() * 0.46,
      alpha: 0.14 + rnd() * 0.24,
    });
  }
  return arr;
}

/** Shared image cache so room switches are instantaneous across re-mounts */
const ROOM_IMAGE_CACHE = new Map<VirtualRoomId, HTMLImageElement>();

function preloadRoomImages(): void {
  for (const preset of VIRTUAL_ROOM_PRESETS) {
    if (ROOM_IMAGE_CACHE.has(preset.id)) continue;
    const img = new Image();
    img.decoding = 'async';
    img.src = preset.backdropUrl;
    ROOM_IMAGE_CACHE.set(preset.id, img);
  }
}

/**
 * Cinema-Grade Hybrid Virtual 3D VTuber Studio Renderer:
 * Combines high-resolution painted anime studio environments with real-time 6DoF perspective
 * parallax, audio-reactive lighting, 3D particle physics (sakura petals, golden dust motes,
 * rain streaks, aurora & starfields), and soft broadcast depth vignetting.
 */
export const Virtual3DRoomCanvas: React.FC<Virtual3DRoomCanvasProps> = ({
  roomId,
  liveDriveRef,
  blurPx = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<VirtualRoomId>(roomId);
  roomRef.current = roomId;

  useEffect(() => {
    preloadRoomImages();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const eqBars = new Float32Array(16);
    const particles = createParticles(56);
    const rainStreaks = createRainStreaks(46);
    let rafId = 0;
    let lastMs = performance.now();
    const smoothCam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const tw = Math.max(2, Math.round(rect.width * dpr));
      const th = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    /** Draw the painted anime studio backdrop with 6DoF parallax pan, subtle depth zoom & micro-tilt */
    const drawPaintedBackdrop = (
      activeRoom: VirtualRoomId,
      t: number,
      W: number,
      H: number
    ): boolean => {
      const img = ROOM_IMAGE_CACHE.get(activeRoom);
      if (!img || !img.complete || img.naturalWidth <= 0) {
        // Fallback atmospheric studio gradient while decoding first frame
        const g = ctx.createLinearGradient(0, 0, 0, H);
        if (activeRoom === 'pastel_atelier') {
          g.addColorStop(0, '#fdf2f8');
          g.addColorStop(1, '#ede9fe');
        } else if (activeRoom === 'sunset_lofi') {
          g.addColorStop(0, '#3b1510');
          g.addColorStop(1, '#1a0c08');
        } else if (activeRoom === 'rainy_cafe') {
          g.addColorStop(0, '#16110e');
          g.addColorStop(1, '#0c0907');
        } else {
          g.addColorStop(0, '#090d1c');
          g.addColorStop(1, '#050711');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        return false;
      }

      // 1.13x overscan gives generous margin for smooth 6DoF camera parallax without ever exposing edges
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const viewAspect = W / H;
      const breathZoom = 1.0 + Math.sin(t * 0.45) * 0.006;
      const depthZoom = 1.13 * breathZoom * (1.0 + smoothCam.z * 0.06);

      let drawW: number;
      let drawH: number;
      if (viewAspect > imgAspect) {
        drawW = W * depthZoom;
        drawH = drawW / imgAspect;
      } else {
        drawH = H * depthZoom;
        drawW = drawH * imgAspect;
      }

      // Clamped reverse-parallax offset driven by head yaw/pitch & 6DoF webcam translation
      const maxShiftX = Math.max(0, (drawW - W) * 0.46);
      const maxShiftY = Math.max(0, (drawH - H) * 0.46);
      const shiftX = Math.max(-maxShiftX, Math.min(maxShiftX, -smoothCam.x * W * 0.055));
      const shiftY = Math.max(-maxShiftY, Math.min(maxShiftY, smoothCam.y * H * 0.045));
      const microRoll = smoothCam.yaw * 0.045;

      ctx.save();
      ctx.translate(W * 0.5 + shiftX, H * 0.5 + shiftY);
      ctx.rotate(microRoll);
      ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
      return true;
    };

    const drawCyberFx = (t: number, cam: Camera3D, W: number, H: number, energy: number) => {
      // Subtle translucent audio-reactive 16-band studio EQ light glow along the obsidian wall center
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const barCount = eqBars.length;
      const eqSpanW = W * 0.34;
      const startX = W * 0.5 - eqSpanW * 0.5 - smoothCam.x * W * 0.04;
      const baseY = H * 0.72 + smoothCam.y * H * 0.03;
      const slotW = eqSpanW / barCount;

      for (let i = 0; i < barCount; i++) {
        const amp = eqBars[i];
        const barH = Math.max(4, amp * H * 0.24);
        const bx = startX + i * slotW + slotW * 0.22;
        const bw = Math.max(2, slotW * 0.56);
        const mix = i / (barCount - 1);
        const r = Math.round(56 + (232 - 56) * mix);
        const g = Math.round(212 + (121 - 212) * mix);
        const b = Math.round(238 + (249 - 238) * mix);
        const grad = ctx.createLinearGradient(bx, baseY - barH, bx, baseY);
        grad.addColorStop(0, `rgba(${r},${g},${b},${(0.18 + amp * 0.32).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0.02)`);
        ctx.fillStyle = grad;
        ctx.fillRect(bx, baseY - barH, bw, barH);
      }

      // Reactive dual cyan/magenta monitor bloom pulse
      const pulse = 0.08 + energy * 0.14 + Math.sin(t * 2.1) * 0.025;
      const lg = ctx.createRadialGradient(W * 0.12, H * 0.55, 8, W * 0.12, H * 0.55, W * 0.32);
      lg.addColorStop(0, `rgba(69, 224, 200, ${pulse.toFixed(3)})`);
      lg.addColorStop(1, 'transparent');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);

      const rg = ctx.createRadialGradient(W * 0.88, H * 0.55, 8, W * 0.88, H * 0.55, W * 0.32);
      rg.addColorStop(0, `rgba(232, 121, 249, ${pulse.toFixed(3)})`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Floating 3D neon dust bokeh
      for (const p of particles) {
        const py = p.y + Math.sin(t * 0.7 + p.phase) * 0.32;
        const px = p.x + Math.cos(t * 0.45 + p.phase) * 0.28;
        const pr = project3DPoint(px, py, p.z, cam, W, H);
        if (!pr.visible) continue;
        const rad = Math.max(1.2, pr.scale * 0.032 * p.size);
        const a = Math.min(0.42, (0.14 + 0.14 * Math.sin(t * 1.9 + p.phase)) * (3.2 / pr.depth));
        ctx.fillStyle =
          p.hue > 0.5 ? `rgba(69, 224, 200, ${a.toFixed(2)})` : `rgba(232, 121, 249, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawSunsetLofiFx = (t: number, cam: Camera3D, W: number, H: number) => {
      // Sweeping diagonal golden-hour volumetric sunbeams
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const drift = Math.sin(t * 0.38) * W * 0.018 - smoothCam.x * W * 0.03;
      for (let i = 0; i < 3; i++) {
        const x0 = W * (0.16 + i * 0.16) + drift;
        const rayW = W * (0.09 + i * 0.02);
        const g = ctx.createLinearGradient(x0, 0, x0 + W * 0.28, H * 0.92);
        g.addColorStop(0, 'rgba(255, 226, 150, 0.13)');
        g.addColorStop(0.55, 'rgba(251, 176, 92, 0.06)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + rayW, 0);
        ctx.lineTo(x0 + rayW + W * 0.34, H);
        ctx.lineTo(x0 + W * 0.24, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Floating sunlit dust motes in 3D space
      for (const p of particles) {
        const py = p.y + Math.sin(t * 0.55 + p.phase) * 0.35;
        const px = p.x + Math.cos(t * 0.32 + p.phase) * 0.25;
        const pr = project3DPoint(px, py, p.z, cam, W, H);
        if (!pr.visible) continue;
        const r = Math.max(1.2, pr.scale * 0.028 * p.size);
        const a = Math.min(0.65, (0.25 + 0.3 * Math.sin(t * 1.5 + p.phase)) * (3.0 / pr.depth));
        ctx.fillStyle = `rgba(255, 232, 168, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawSakuraShrineFx = (t: number, cam: Camera3D, W: number, H: number) => {
      // Gentle warm paper-lantern breathing glow on left & right eaves
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const flicker = 0.09 + Math.sin(t * 2.4) * 0.02;
      for (const lx of [0.17, 0.83]) {
        const lg = ctx.createRadialGradient(
          W * lx - smoothCam.x * W * 0.04,
          H * 0.39,
          4,
          W * lx - smoothCam.x * W * 0.04,
          H * 0.39,
          W * 0.16
        );
        lg.addColorStop(0, `rgba(255, 196, 152, ${flicker.toFixed(3)})`);
        lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();

      // 56 Real-time 3D tumbling sakura petals drifting gently across the veranda
      for (const p of particles) {
        const fallY = ((p.y - t * (0.48 + p.hue * 0.32) + 3.2) % 6.4 + 6.4) % 6.4 - 3.2;
        const driftX = p.x + Math.sin(t * 1.15 + p.phase) * 0.58 + t * 0.14;
        const wrappedX = ((driftX + 4.8) % 9.6 + 9.6) % 9.6 - 4.8;
        const pr = project3DPoint(wrappedX, fallY, p.z, cam, W, H);
        if (!pr.visible) continue;
        const r = Math.max(2.2, pr.scale * 0.046 * p.size);
        const rot = t * 1.8 + p.phase;
        const squash = 0.42 + 0.52 * Math.abs(Math.cos(t * 2.2 + p.phase));
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(rot);
        ctx.scale(1, squash);
        ctx.fillStyle =
          p.hue > 0.35
            ? 'rgba(255, 206, 226, 0.84)'
            : 'rgba(251, 154, 196, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.28, r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawStarryLoftFx = (t: number, cam: Camera3D, W: number, H: number) => {
      // Shimmering translucent aurora veil gently waving over the observatory dome
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let band = 0; band < 2; band++) {
        ctx.beginPath();
        const yBase = H * (0.22 + band * 0.11);
        for (let sx = 0; sx <= W; sx += Math.max(28, Math.round(W / 24))) {
          const u = sx / W;
          const wy =
            yBase +
            Math.sin(u * 4.8 + t * (0.42 + band * 0.18) + band * 1.8) * H * 0.045 +
            Math.cos(u * 2.4 - t * 0.28) * H * 0.025;
          if (sx === 0) ctx.moveTo(sx, wy);
          else ctx.lineTo(sx, wy);
        }
        ctx.lineTo(W, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, H * 0.04, 0, H * 0.48);
        ag.addColorStop(0, 'transparent');
        ag.addColorStop(0.55, band === 0 ? 'rgba(69, 224, 200, 0.11)' : 'rgba(139, 92, 246, 0.10)');
        ag.addColorStop(1, 'transparent');
        ctx.fillStyle = ag;
        ctx.fill();
      }
      ctx.restore();

      // Delicate slow-orbiting champagne-gold celestial ring behind the avatar
      ctx.save();
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 56; i++) {
        const ang = (i / 56) * Math.PI * 2 + t * 0.16;
        const wx = Math.cos(ang) * 2.35;
        const wy = Math.sin(ang) * 2.35 * Math.cos(0.32) + 0.18;
        const wz = 5.4 + Math.sin(ang) * 2.35 * Math.sin(0.32);
        const pr = project3DPoint(wx, wy, wz, cam, W, H);
        if (!pr.visible) continue;
        if (!started) {
          ctx.moveTo(pr.x, pr.y);
          started = true;
        } else {
          ctx.lineTo(pr.x, pr.y);
        }
      }
      ctx.strokeStyle = 'rgba(230, 203, 153, 0.22)';
      ctx.lineWidth = Math.max(1.2, W * 0.0014);
      ctx.stroke();
      ctx.restore();

      // Twinkling 3D starlight motes
      for (const p of particles) {
        const pr = project3DPoint(p.x * 1.15, p.y * 1.05, p.z, cam, W, H);
        if (!pr.visible) continue;
        const twinkle = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.phase));
        const r = Math.max(1.0, pr.scale * 0.02 * p.size);
        ctx.fillStyle =
          p.hue > 0.7
            ? `rgba(253, 230, 138, ${twinkle.toFixed(2)})`
            : `rgba(224, 242, 254, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawRainyCafeFx = (t: number, cam: Camera3D, W: number, H: number) => {
      // Soft glistening raindrops sliding down the rainy arched café windows
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.26)';
      ctx.lineCap = 'round';
      for (const st of rainStreaks) {
        const yHead = ((st.y + t * st.speed) % 1.15) * H * 0.66 + H * 0.08;
        const xPos = st.x * W - smoothCam.x * W * 0.04;
        const lenPx = st.len * H;
        ctx.globalAlpha = st.alpha;
        ctx.lineWidth = Math.max(1, W * 0.0011);
        ctx.beginPath();
        ctx.moveTo(xPos, yHead - lenPx);
        ctx.lineTo(xPos - lenPx * 0.06, yHead);
        ctx.stroke();
      }
      ctx.restore();

      // Warm Edison-bulb ambient shimmer & cozy golden bokeh dust
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const warmPulse = 0.09 + Math.sin(t * 1.8) * 0.02;
      const wg = ctx.createRadialGradient(W * 0.5, H * 0.28, 6, W * 0.5, H * 0.28, W * 0.36);
      wg.addColorStop(0, `rgba(251, 191, 36, ${warmPulse.toFixed(3)})`);
      wg.addColorStop(1, 'transparent');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      for (let i = 0; i < 24; i++) {
        const p = particles[i];
        const py = p.y + Math.sin(t * 0.45 + p.phase) * 0.22;
        const pr = project3DPoint(p.x, py, p.z, cam, W, H);
        if (!pr.visible) continue;
        const r = Math.max(1.4, pr.scale * 0.028 * p.size);
        const a = Math.min(0.38, (0.14 + 0.16 * Math.sin(t * 1.6 + p.phase)) * (3.0 / pr.depth));
        ctx.fillStyle = `rgba(253, 211, 128, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawPastelAtelierFx = (t: number, cam: Camera3D, W: number, H: number) => {
      // Soft pearlescent morning sunlight wash
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createLinearGradient(W * 0.72, 0, W * 0.22, H);
      g.addColorStop(0, 'rgba(255, 240, 246, 0.16)');
      g.addColorStop(0.5, 'rgba(254, 243, 199, 0.08)');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Floating dreamy pearl & champagne starlight sparkles
      for (const p of particles) {
        const py = p.y + Math.sin(t * 0.65 + p.phase) * 0.36;
        const px = p.x + Math.cos(t * 0.38 + p.phase) * 0.28;
        const pr = project3DPoint(px, py, p.z, cam, W, H);
        if (!pr.visible) continue;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.8 + p.phase));
        const r = Math.max(1.5, pr.scale * 0.028 * p.size);
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.fillStyle =
          p.hue > 0.5
            ? `rgba(255, 250, 240, ${(twinkle * 0.72).toFixed(2)})`
            : `rgba(251, 207, 232, ${(twinkle * 0.68).toFixed(2)})`;
        // 4-point diamond sparkle
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.45);
        ctx.lineTo(r * 0.38, -r * 0.38);
        ctx.lineTo(r * 1.45, 0);
        ctx.lineTo(r * 0.38, r * 0.38);
        ctx.lineTo(0, r * 1.45);
        ctx.lineTo(-r * 0.38, r * 0.38);
        ctx.lineTo(-r * 1.45, 0);
        ctx.lineTo(-r * 0.38, -r * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const drawBroadcastVignette = (activeRoom: VirtualRoomId, W: number, H: number) => {
      // Gentle studio edge vignette so the Live2D character in center always stands out cleanly
      const preset = getVirtualRoomPreset(activeRoom);
      const isLightRoom = activeRoom === 'pastel_atelier';
      const vg = ctx.createRadialGradient(
        W * 0.5,
        H * 0.48,
        Math.min(W, H) * 0.24,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.72
      );
      vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vg.addColorStop(1, isLightRoom ? 'rgba(42, 26, 38, 0.26)' : 'rgba(4, 6, 14, 0.44)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      // Subtle top/bottom ambient color grading kiss from the room's palette
      const topRim = ctx.createLinearGradient(0, 0, 0, H * 0.22);
      topRim.addColorStop(0, preset.deskGlowRgba.replace(/[\d.]+\)$/, '0.09)'));
      topRim.addColorStop(1, 'transparent');
      ctx.fillStyle = topRim;
      ctx.fillRect(0, 0, W, H * 0.22);
    };

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.004, (now - lastMs) / 1000));
      lastMs = now;
      const t = now * 0.001;

      const drive = liveDriveRef.current;
      const k = 1 - Math.exp(-5.5 * dt);
      smoothCam.x += (drive.yawNorm * 0.42 + drive.posX * 0.48 - smoothCam.x) * k;
      smoothCam.y += (drive.pitchNorm * 0.24 - drive.posY * 0.3 - smoothCam.y) * k;
      smoothCam.z += (drive.posZ * 0.42 - smoothCam.z) * k;
      smoothCam.yaw += (-drive.yawNorm * 0.08 - smoothCam.yaw) * k;
      smoothCam.pitch += (-drive.pitchNorm * 0.045 - smoothCam.pitch) * k;

      stepAudioEqBars(eqBars, drive.audioEnergy, t, dt);

      const W = canvas.width;
      const H = canvas.height;
      const cam: Camera3D = {
        x: smoothCam.x,
        y: smoothCam.y,
        z: smoothCam.z,
        yawRad: smoothCam.yaw,
        pitchRad: smoothCam.pitch,
        fovScale: 0.92,
      };

      const activeRoom = roomRef.current;
      drawPaintedBackdrop(activeRoom, t, W, H);

      if (activeRoom === 'sunset_lofi') drawSunsetLofiFx(t, cam, W, H);
      else if (activeRoom === 'sakura_shrine') drawSakuraShrineFx(t, cam, W, H);
      else if (activeRoom === 'starry_loft') drawStarryLoftFx(t, cam, W, H);
      else if (activeRoom === 'rainy_cafe') drawRainyCafeFx(t, cam, W, H);
      else if (activeRoom === 'pastel_atelier') drawPastelAtelierFx(t, cam, W, H);
      else drawCyberFx(t, cam, W, H, drive.audioEnergy);

      drawBroadcastVignette(activeRoom, W, H);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [liveDriveRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] w-full h-full block transition-[filter] duration-200"
      style={{
        filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        transform: blurPx > 0 ? 'scale(1.04)' : undefined,
      }}
    />
  );
};
