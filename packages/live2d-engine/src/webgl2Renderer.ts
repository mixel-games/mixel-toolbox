/**
 * Unified Zero-SDK WebGL2 Live2D ArtMesh Renderer
 *
 * Unifies the best rendering primitives from:
 * - haskaomni/koma-rig (MIT): Tight alpha-pruned ArtMesh (3x3 dilation), unified 3x3
 *   Head Warp Cage with Synthesize-Corners damping, isotropic aspect-correct rotation,
 *   2-texture sclera clipping, soft cheek blush shader, live hover wireframe highlight.
 * - Misakago/langcore-live2d-studio (MIT): WebGL2 Hardware Stencil clipping (sclera,
 *   mouth cavity, dynamic bangs forehead shadow u_mode==3, brow-through-bangs 68%,
 *   lash-through-bangs 28%), 1D Bezier lashes/brows, 4x4 Cubic Bezier FFD, Eye Jelly
 *   liquid highlights, reverse-parallax ears, +1.24 nose depth.
 * - Mixel Velvet Atelier V2: Crown-Weld anti-hair-split temple lock, HSL heterochromia
 *   recoloring shader, sub-bbox HD facial textures (`bounds` support), articulated arms.
 */

import {
  buildHeadWarpCage,
  evalBezierPath1D,
  evalCubicWarpDelta,
  evalHeadWarpCage,
  rotateIsotropic,
  type HeadWarpCage,
} from './bezierWarp';
import {
  evaluateSoftPartsDisplacement,
  type SoftPartsRigState,
} from './softParts';
import type {
  AttachmentAnchor,
  AttachmentAnchorName,
  AvatarLandmarks,
  AvatarModel,
  PhysicsState,
  RectNorm,
  RigParams,
  RigPart,
  RoomEnvironmentLight,
} from './types';

interface LoadedPartGPU {
  partId: string;
  role: RigPart['role'];
  imageUrl: string;
  texture: WebGLTexture;
  imgWidth: number;
  imgHeight: number;
  /** Local non-transparent UV sub-rect within the part's texture [0..1] */
  texBounds: RectNorm;
  /** Canvas-space placement rect [0..1] (supports sub-bbox HD textures like HEAD_HD_BBOX) */
  canvasBounds: RectNorm;
  cols: number;
  rows: number;
  uvs: Float32Array;
  basePos: Float32Array;
  deformedPos: Float32Array;
  vertexAlphas: Float32Array;
  triIndices: Uint16Array;
  lineIndices: Uint16Array;
  posBuffer: WebGLBuffer;
  uvBuffer: WebGLBuffer;
  alphaBuffer: WebGLBuffer;
  triIndexBuffer: WebGLBuffer;
  lineIndexBuffer: WebGLBuffer;
}

export interface CameraTransform {
  panX: number;
  panY: number;
  zoom: number;
}

const VERT_SRC = `#version 300 es
  in vec2 a_pos;
  in vec2 a_uv;
  in float a_alpha;

  uniform vec2 u_resolution;
  uniform vec2 u_modelSize;
  uniform vec2 u_pan;
  uniform float u_zoom;

  out vec2 v_uv;
  out float v_alpha;

  void main() {
    float scale = min(u_resolution.x / u_modelSize.x, u_resolution.y / u_modelSize.y) * 0.92 * u_zoom;
    vec2 centered = (a_pos - vec2(0.5, 0.5)) * u_modelSize * scale;
    vec2 px = centered + u_resolution * 0.5 + u_pan * u_resolution;
    vec2 clip = (px / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    v_uv = a_uv;
    v_alpha = a_alpha;
  }
`;

const FRAG_SRC = `#version 300 es
  precision highp float;

  uniform sampler2D u_tex;
  uniform sampler2D u_maskTex;
  uniform int u_useMask;
  uniform vec2 u_maskOffset;
  uniform float u_opacity;
  uniform int u_mode; // 0 = textured, 1 = wireframe, 2 = cheek blush glow, 3 = cast shadow tint, 4 = procedural starry eye sparkle
  uniform vec4 u_color;
  uniform vec3 u_hsl; // x=hueShiftRad, y=satScale, z=lumScale
  uniform int u_useHsl;
  uniform float u_spark; // eye jewel / highlight sparkle boost
  uniform float u_glow; // subtle emissive accent glow (prism hairpins / neon accessories)
  uniform float u_cut; // alpha cutout threshold when writing hardware stencil masks
  uniform vec3 u_envTint; // V3 3D room ambient color tint
  uniform float u_envStrength; // ambient tint blend strength (0..0.35)
  uniform vec4 u_rimColor; // V3 directional silhouette rim light (rgb + intensity)
  uniform vec2 u_rimDir; // normalized UV light direction
  uniform vec2 u_texelSize; // 1.0 / textureSize for smooth directional edge rim sampling

  in vec2 v_uv;
  in float v_alpha;
  out vec4 outColor;

  vec3 applyHsl(vec3 rgb, float hueRad, float satScale, float lumScale) {
    float y = dot(rgb, vec3(0.299, 0.587, 0.114));
    float i = dot(rgb, vec3(0.596, -0.275, -0.321));
    float q = dot(rgb, vec3(0.212, -0.523, 0.311));
    float c = cos(hueRad);
    float s = sin(hueRad);
    float ni = (i * c - q * s) * satScale;
    float nq = (i * s + q * c) * satScale;
    float ny = clamp(y * lumScale, 0.0, 1.0);
    return clamp(vec3(
      ny + 0.956 * ni + 0.621 * nq,
      ny - 0.272 * ni - 0.647 * nq,
      ny - 1.106 * ni + 1.703 * nq
    ), 0.0, 1.0);
  }

  void main() {
    if (u_mode == 1) {
      float a = u_color.a * v_alpha;
      outColor = vec4(u_color.rgb * a, a);
      return;
    }
    if (u_mode == 2) {
      float d = length(v_uv * 2.0 - 1.0);
      float glow = smoothstep(1.0, 0.0, d);
      glow = glow * glow;
      float a = u_color.a * glow * u_opacity;
      outColor = vec4(u_color.rgb * a, a);
      return;
    }
    if (u_mode == 4) {
      vec2 p = v_uv * 2.0 - 1.0;
      float r = length(p);
      float crossH = exp(-abs(p.y) * 9.5) * exp(-abs(p.x) * 2.1);
      float crossV = exp(-abs(p.x) * 9.5) * exp(-abs(p.y) * 2.1);
      float core = exp(-r * 4.2);
      float diag = exp(-abs(p.x + p.y) * 10.0) * exp(-r * 3.8) + exp(-abs(p.x - p.y) * 10.0) * exp(-r * 3.8);
      float star = clamp(core * 0.95 + (crossH + crossV) * 0.85 + diag * 0.35, 0.0, 1.0);
      float fade = smoothstep(1.0, 0.25, r);
      float alpha = star * fade * u_opacity;
      if (alpha < 0.01) discard;
      vec3 sparkleRgb = mix(u_color.rgb, vec3(1.0, 0.99, 0.96), clamp(core * 1.15, 0.0, 1.0));
      float a = alpha * u_color.a;
      outColor = vec4(sparkleRgb * a, a);
      return;
    }
    vec4 texColor = texture(u_tex, v_uv);
    float finalAlpha = texColor.a * u_opacity * v_alpha;
    if (u_useMask == 1) {
      vec2 maskUv = v_uv + u_maskOffset;
      float maskAlpha = texture(u_maskTex, maskUv).a;
      finalAlpha *= smoothstep(0.05, 0.28, maskAlpha);
    }
    if (finalAlpha < max(0.004, u_cut)) discard;
    if (u_mode == 3) {
      float sa = finalAlpha * u_color.a;
      outColor = vec4(u_color.rgb * sa, sa);
      return;
    }
    // Premultiplied texture unwrap (eliminates dark bilinear edge fringing cleanly)
    vec3 straight = texColor.rgb / max(texColor.a, 0.0001);
    if (u_useHsl == 1) {
      straight = applyHsl(straight, u_hsl.x, u_hsl.y, u_hsl.z);
    }
    if (u_spark > 0.001) {
      straight = min(vec3(1.0), straight * (1.0 + u_spark * 0.28));
    }
    if (u_glow > 0.001) {
      float cyanAccent = smoothstep(0.32, 0.85, straight.b) * smoothstep(0.30, 0.85, straight.g) * (1.0 - smoothstep(0.42, 0.82, straight.r));
      straight = min(vec3(1.0), straight + vec3(0.06, 0.22, 0.32) * cyanAccent * u_glow);
    }
    // V3 Real-Time 2D x 3D Virtual Room Ambient & Silhouette Rim Light Harmonization
    if (u_envStrength > 0.001) {
      vec3 tinted = straight * mix(vec3(1.0), u_envTint * 1.12, u_envStrength);
      straight = mix(straight, clamp(tinted, 0.0, 1.0), 0.9);
    }
    if (u_rimColor.a > 0.002) {
      vec2 stepUv = u_rimDir * u_texelSize;
      // Guard against cropped part texture boundaries (eliminates 1px glowing crop box lines!)
      vec2 borderFade = smoothstep(vec2(0.0), u_texelSize * 4.0, v_uv) * smoothstep(vec2(0.0), u_texelSize * 4.0, vec2(1.0) - v_uv);
      float n1 = texture(u_tex, clamp(v_uv + stepUv * 2.2, vec2(0.0), vec2(1.0))).a;
      float n2 = texture(u_tex, clamp(v_uv + stepUv * 5.2, vec2(0.0), vec2(1.0))).a;
      float edgeMask = smoothstep(0.72, 0.06, min(n1, n2)) * smoothstep(0.18, 0.85, texColor.a) * borderFade.x * borderFade.y;
      straight = min(vec3(1.0), straight + u_rimColor.rgb * edgeMask * u_rimColor.a * 0.72);
    }
    outColor = vec4(straight * finalAlpha, finalAlpha);
  }
`;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL2 shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function analyzePartTexture(
  img: HTMLImageElement,
  cols: number,
  rows: number
): { bounds: RectNorm; activeCells: Uint8Array } {
  const sampleW = 192;
  const sampleH = Math.max(64, Math.round((img.height / Math.max(1, img.width)) * sampleW));
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      bounds: { x: 0, y: 0, w: 1, h: 1 },
      activeCells: new Uint8Array(cols * rows).fill(1),
    };
  }
  ctx.clearRect(0, 0, sampleW, sampleH);
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

  let minX = sampleW;
  let minY = sampleH;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      if (data[(y * sampleW + x) * 4 + 3] > 12) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found) {
    return {
      bounds: { x: 0, y: 0, w: 1, h: 1 },
      activeCells: new Uint8Array(cols * rows),
    };
  }

  const padX = Math.max(2, Math.round(sampleW * 0.015));
  const padY = Math.max(2, Math.round(sampleH * 0.015));
  minX = Math.max(0, minX - padX);
  minY = Math.max(0, minY - padY);
  maxX = Math.min(sampleW - 1, maxX + padX);
  maxY = Math.min(sampleH - 1, maxY + padY);

  const bounds: RectNorm = {
    x: minX / sampleW,
    y: minY / sampleH,
    w: Math.max(0.02, (maxX - minX + 1) / sampleW),
    h: Math.max(0.02, (maxY - minY + 1) / sampleH),
  };

  const rawCells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const sy0 = Math.floor((bounds.y + (r / rows) * bounds.h) * sampleH);
    const sy1 = Math.min(sampleH, Math.ceil((bounds.y + ((r + 1) / rows) * bounds.h) * sampleH));
    for (let col = 0; col < cols; col++) {
      const sx0 = Math.floor((bounds.x + (col / cols) * bounds.w) * sampleW);
      const sx1 = Math.min(sampleW, Math.ceil((bounds.x + ((col + 1) / cols) * bounds.w) * sampleW));
      let hasPixel = false;
      for (let py = sy0; py < sy1 && !hasPixel; py++) {
        for (let px = sx0; px < sx1; px++) {
          if (data[(py * sampleW + px) * 4 + 3] > 8) {
            hasPixel = true;
            break;
          }
        }
      }
      if (hasPixel) rawCells[r * cols + col] = 1;
    }
  }

  // 3x3 dilation for crisp anti-aliased edge coverage
  const activeCells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      let on = 0;
      for (let dr = -1; dr <= 1 && !on; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = col + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && rawCells[nr * cols + nc]) {
            on = 1;
            break;
          }
        }
      }
      activeCells[r * cols + col] = on;
    }
  }

  return { bounds, activeCells };
}

const FACE_FEATURE_ROLES = new Set<RigPart['role']>([
  'eye_l',
  'eye_r',
  'eye_l_sclera',
  'eye_r_sclera',
  'eye_l_pupil',
  'eye_r_pupil',
  'eye_l_highlight',
  'eye_r_highlight',
  'eye_l_starry',
  'eye_r_starry',
  'eye_l_lashes_lower',
  'eye_r_lashes_lower',
  'eye_l_lashes_upper',
  'eye_r_lashes_upper',
  'eye_l_crease',
  'eye_r_crease',
  'eye_closed',
  'eye_closed_l',
  'eye_closed_r',
  'eye_smile_l',
  'eye_smile_r',
  'eyebrows',
  'brow_l',
  'brow_r',
  'mouth',
  'mouth_open',
  'mouth_a',
  'mouth_i',
  'mouth_o',
  'mouth_smile',
  'mouth_cavity',
  'mouth_tongue',
  'mouth_teeth',
  'mouth_lip_open',
  'mouth_pout',
]);

export function computeAttachmentAnchors(
  model: Pick<AvatarModel, 'landmarks' | 'width' | 'height'>,
  params: RigParams,
  physics: PhysicsState
): Record<AttachmentAnchorName, AttachmentAnchor> {
  const lm = model.landmarks;
  const mw = model.width || 864;
  const mh = model.height || 1152;
  const aspect = mw / Math.max(1, mh);

  const ax = params.angleX / 30.0;
  const ay = params.angleY / 30.0;
  const headCage = buildHeadWarpCage(lm, ax, ay, 0.64);
  const azRad = ((params.angleZ * Math.PI) / 180.0) * 0.78;
  const bodyZRad = ((params.bodyAngleZ * Math.PI) / 180.0) * 0.52;
  const cosH = Math.cos(azRad);
  const sinH = Math.sin(azRad);
  const cosB = Math.cos(bodyZRad);
  const sinB = Math.sin(bodyZRad);
  const bounceY = physics.bounce.offsetY * 0.042;
  const bounceSquash = 1.0 + physics.bounce.offsetY * 0.032;

  const projectHeadPoint = (px: number, py: number, depthParallax = 0.045): [number, number] => {
    const cageDelta: [number, number] = [0, 0];
    evalHeadWarpCage(headCage, px, py, cageDelta);
    const cornerDamp = 1.0 - 0.18 * Math.abs(ax * ay);
    let x = px + cageDelta[0] + ax * depthParallax * lm.faceRadius.rx * cornerDamp;
    let y = py + cageDelta[1] - ay * depthParallax * 0.65 * lm.faceRadius.ry * cornerDamp;

    const [rhx, rhy] = rotateIsotropic(x, y, lm.headPivot.x, lm.headPivot.y, cosH, sinH, aspect);
    x = rhx;
    y = rhy - params.breath * 0.0075;

    const liftFactor = Math.max(0, 1.0 - py);
    const [bx, by] = rotateIsotropic(x, y, 0.5, 0.98, cosB, sinB, aspect);
    x = bx + (params.bodyAngleX / 12.0) * 0.036 * liftFactor;
    y = by - (params.bodyAngleY / 10.0) * 0.028 * liftFactor;
    y = 0.98 + (y - 0.98) * bounceSquash + bounceY;
    return [x, y];
  };

  const makeAnchor = (cx: number, cy: number, depthParallax = 0.045): AttachmentAnchor => {
    const halfSpan = Math.max(0.02, lm.faceRadius.rx);
    const [x0, y0] = projectHeadPoint(cx, cy, depthParallax);
    const [x1, y1] = projectHeadPoint(cx + halfSpan, cy, depthParallax);
    const dx = (x1 - x0) * aspect;
    const dy = y1 - y0;
    const scale = (Math.hypot(dx, dy) / aspect) * 2;
    return {
      x: x0,
      y: y0,
      rotationRad: Math.atan2(dy, dx),
      scale,
    };
  };

  const hc = lm.headCenter;
  const rx = lm.faceRadius.rx;
  const ry = lm.faceRadius.ry;
  const eyesMidX = (lm.leftEye.x + lm.rightEye.x) * 0.5;
  const eyesMidY = (lm.leftEye.y + lm.rightEye.y) * 0.5;
  const browMidX = (lm.leftBrow.x + lm.rightBrow.x) * 0.5;
  const browMidY = (lm.leftBrow.y + lm.rightBrow.y) * 0.5;

  // Body anchor follows torso sway, breath & bounce without head rotation
  const bodyRefX = lm.bustCenter.x;
  const bodyRefY = lm.bustCenter.y;
  const bodyLift = Math.max(0, 1.0 - bodyRefY);
  const [b0x, b0y] = rotateIsotropic(bodyRefX, bodyRefY - params.breath * 0.008, 0.5, 0.98, cosB, sinB, aspect);
  const bodyAnchor: AttachmentAnchor = {
    x: b0x + (params.bodyAngleX / 12.0) * 0.036 * bodyLift,
    y: 0.98 + (b0y - (params.bodyAngleY / 10.0) * 0.028 * bodyLift - 0.98) * bounceSquash + bounceY,
    rotationRad: bodyZRad,
    scale: Math.max(0.08, rx * 2),
  };

  return {
    head_top: makeAnchor(hc.x, Math.max(0.03, lm.bangsRoot.y - ry * 0.12), 0.055),
    temple_l: makeAnchor(hc.x - rx * 0.96, lm.leftBrow.y - ry * 0.16, 0.058),
    temple_r: makeAnchor(hc.x + rx * 0.96, lm.rightBrow.y - ry * 0.16, 0.058),
    cheek_l: makeAnchor(lm.leftCheek.x, lm.leftCheek.y, 0.038),
    cheek_r: makeAnchor(lm.rightCheek.x, lm.rightCheek.y, 0.038),
    eyes: makeAnchor(eyesMidX, eyesMidY, 0.052),
    brow_center: makeAnchor(browMidX, browMidY, 0.052),
    body: bodyAnchor,
  };
}

export class Live2DWebGL2Renderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private anisoExt: EXT_texture_filter_anisotropic | null = null;
  private maxAniso = 1;
  private program: WebGLProgram;
  private locPos: number;
  private locUv: number;
  private locAlpha: number;
  private uResolution: WebGLUniformLocation | null;
  private uModelSize: WebGLUniformLocation | null;
  private uPan: WebGLUniformLocation | null;
  private uZoom: WebGLUniformLocation | null;
  private uOpacity: WebGLUniformLocation | null;
  private uMode: WebGLUniformLocation | null;
  private uColor: WebGLUniformLocation | null;
  private uTex: WebGLUniformLocation | null;
  private uMaskTex: WebGLUniformLocation | null;
  private uUseMask: WebGLUniformLocation | null;
  private uMaskOffset: WebGLUniformLocation | null;
  private uHsl: WebGLUniformLocation | null;
  private uUseHsl: WebGLUniformLocation | null;
  private uSpark: WebGLUniformLocation | null;
  private uGlow: WebGLUniformLocation | null;
  private uCut: WebGLUniformLocation | null;
  private uEnvTint: WebGLUniformLocation | null;
  private uEnvStrength: WebGLUniformLocation | null;
  private uRimColor: WebGLUniformLocation | null;
  private uRimDir: WebGLUniformLocation | null;
  private uTexelSize: WebGLUniformLocation | null;

  private partCache = new Map<string, LoadedPartGPU>();
  private loadingKeys = new Set<string>();

  private blushPosBuf: WebGLBuffer;
  private blushUvBuf: WebGLBuffer;
  private blushAlphaBuf: WebGLBuffer;
  private blushIdxBuf: WebGLBuffer;

  private ffdDx = new Float32Array(16);
  private ffdDy = new Float32Array(16);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      stencil: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      throw new Error('WebGL2 is not supported in this browser.');
    }
    this.gl = gl;
    this.anisoExt =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
    if (this.anisoExt) {
      const cap = gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      this.maxAniso = typeof cap === 'number' && cap > 1 ? Math.min(4, cap) : 1;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(program)}`);
    }
    this.program = program;
    gl.useProgram(program);

    this.locPos = gl.getAttribLocation(program, 'a_pos');
    this.locUv = gl.getAttribLocation(program, 'a_uv');
    this.locAlpha = gl.getAttribLocation(program, 'a_alpha');

    this.uResolution = gl.getUniformLocation(program, 'u_resolution');
    this.uModelSize = gl.getUniformLocation(program, 'u_modelSize');
    this.uPan = gl.getUniformLocation(program, 'u_pan');
    this.uZoom = gl.getUniformLocation(program, 'u_zoom');
    this.uOpacity = gl.getUniformLocation(program, 'u_opacity');
    this.uMode = gl.getUniformLocation(program, 'u_mode');
    this.uColor = gl.getUniformLocation(program, 'u_color');
    this.uTex = gl.getUniformLocation(program, 'u_tex');
    this.uMaskTex = gl.getUniformLocation(program, 'u_maskTex');
    this.uUseMask = gl.getUniformLocation(program, 'u_useMask');
    this.uMaskOffset = gl.getUniformLocation(program, 'u_maskOffset');
    this.uHsl = gl.getUniformLocation(program, 'u_hsl');
    this.uUseHsl = gl.getUniformLocation(program, 'u_useHsl');
    this.uSpark = gl.getUniformLocation(program, 'u_spark');
    this.uGlow = gl.getUniformLocation(program, 'u_glow');
    this.uCut = gl.getUniformLocation(program, 'u_cut');
    this.uEnvTint = gl.getUniformLocation(program, 'u_envTint');
    this.uEnvStrength = gl.getUniformLocation(program, 'u_envStrength');
    this.uRimColor = gl.getUniformLocation(program, 'u_rimColor');
    this.uRimDir = gl.getUniformLocation(program, 'u_rimDir');
    this.uTexelSize = gl.getUniformLocation(program, 'u_texelSize');

    this.blushPosBuf = gl.createBuffer()!;
    this.blushUvBuf = gl.createBuffer()!;
    this.blushAlphaBuf = gl.createBuffer()!;
    this.blushIdxBuf = gl.createBuffer()!;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushUvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushAlphaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.blushIdxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 1, 3, 2]), gl.STATIC_DRAW);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private partCacheKey(part: RigPart): string {
    const b = part.bounds || { x: 0, y: 0, w: 1, h: 1 };
    return `${part.id}::${part.imageUrl}::${b.x.toFixed(4)},${b.y.toFixed(4)},${b.w.toFixed(4)},${b.h.toFixed(4)}`;
  }

  public syncParts(parts: RigPart[]): void {
    const neededKeys = new Set(parts.map((p) => this.partCacheKey(p)));

    for (const [key, gpu] of this.partCache.entries()) {
      if (!neededKeys.has(key)) {
        this.disposePartGPU(gpu);
        this.partCache.delete(key);
      }
    }

    for (const part of parts) {
      if (!part.imageUrl) continue;
      const key = this.partCacheKey(part);
      if (this.partCache.has(key) || this.loadingKeys.has(key)) continue;
      this.loadingKeys.add(key);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.loadingKeys.delete(key);
        const gpu = this.createPartGPU(part, img);
        this.partCache.set(key, gpu);
      };
      img.onerror = () => {
        this.loadingKeys.delete(key);
      };
      img.src = part.imageUrl;
    }
  }

  private createPartGPU(part: RigPart, img: HTMLImageElement): LoadedPartGPU {
    const gl = this.gl;
    const cols = Math.max(4, Math.min(28, part.meshCols || 14));
    const rows = Math.max(4, Math.min(28, part.meshRows || 14));
    const { bounds: texBounds, activeCells } = analyzePartTexture(img, cols, rows);
    const canvasBounds: RectNorm = part.bounds || { x: 0, y: 0, w: 1, h: 1 };

    const numVerts = (cols + 1) * (rows + 1);
    const basePos = new Float32Array(numVerts * 2);
    const deformedPos = new Float32Array(numVerts * 2);
    const uvs = new Float32Array(numVerts * 2);
    const vertexAlphas = new Float32Array(numVerts);
    vertexAlphas.fill(1.0);

    let vi = 0;
    for (let r = 0; r <= rows; r++) {
      const tv = texBounds.y + (r / rows) * texBounds.h;
      const cy = canvasBounds.y + tv * canvasBounds.h;
      for (let c = 0; c <= cols; c++) {
        const tu = texBounds.x + (c / cols) * texBounds.w;
        const cx = canvasBounds.x + tu * canvasBounds.w;
        basePos[vi * 2] = cx;
        basePos[vi * 2 + 1] = cy;
        deformedPos[vi * 2] = cx;
        deformedPos[vi * 2 + 1] = cy;
        uvs[vi * 2] = tu;
        uvs[vi * 2 + 1] = tv;
        vi++;
      }
    }

    const triList: number[] = [];
    const lineList: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!activeCells[r * cols + c]) continue;
        const tl = r * (cols + 1) + c;
        const tr = tl + 1;
        const bl = (r + 1) * (cols + 1) + c;
        const br = bl + 1;
        triList.push(tl, tr, bl, tr, br, bl);
        lineList.push(tl, tr, tr, br, br, bl, bl, tl, tl, br);
      }
    }

    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.anisoExt && this.maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
    }

    const posBuffer = gl.createBuffer()!;
    const uvBuffer = gl.createBuffer()!;
    const alphaBuffer = gl.createBuffer()!;
    const triIndexBuffer = gl.createBuffer()!;
    const lineIndexBuffer = gl.createBuffer()!;

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

    const triIndices = new Uint16Array(triList);
    const lineIndices = new Uint16Array(lineList);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triIndexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triIndices, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineIndexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, lineIndices, gl.STATIC_DRAW);

    return {
      partId: part.id,
      role: part.role,
      imageUrl: part.imageUrl,
      texture,
      imgWidth: img.naturalWidth || 864,
      imgHeight: img.naturalHeight || 1152,
      texBounds,
      canvasBounds,
      cols,
      rows,
      uvs,
      basePos,
      deformedPos,
      vertexAlphas,
      triIndices,
      lineIndices,
      posBuffer,
      uvBuffer,
      alphaBuffer,
      triIndexBuffer,
      lineIndexBuffer,
    };
  }

  private disposePartGPU(gpu: LoadedPartGPU): void {
    const gl = this.gl;
    gl.deleteTexture(gpu.texture);
    gl.deleteBuffer(gpu.posBuffer);
    gl.deleteBuffer(gpu.uvBuffer);
    gl.deleteBuffer(gpu.alphaBuffer);
    gl.deleteBuffer(gpu.triIndexBuffer);
    gl.deleteBuffer(gpu.lineIndexBuffer);
  }

  public resize(width: number, height: number, dpr: number): void {
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.gl.viewport(0, 0, targetW, targetH);
  }

  private bindAndUploadMesh(gpu: LoadedPartGPU): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, gpu.deformedPos, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.uvBuffer);
    gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.alphaBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, gpu.vertexAlphas, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.locAlpha, 1, gl.FLOAT, false, 0, 0);
  }

  public isAllLoaded(parts: RigPart[]): boolean {
    if (this.loadingKeys.size > 0) return false;
    let hasAnyRenderable = false;
    for (const part of parts) {
      if (!part.visible || !part.imageUrl) continue;
      if (this.partCache.has(this.partCacheKey(part))) {
        hasAnyRenderable = true;
      }
    }
    return hasAnyRenderable;
  }

  public render(
    model: AvatarModel,
    activeParts: RigPart[],
    params: RigParams,
    physics: PhysicsState,
    camera: CameraTransform,
    options: {
      showMesh: boolean;
      highlightedPartId: string | null;
      soloPartId?: string | null;
      animePassesEnabled?: boolean;
      softRig?: SoftPartsRigState | null;
      envLight?: RoomEnvironmentLight | null;
    }
  ): void {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.STENCIL_TEST);
    gl.useProgram(this.program);

    const w = this.canvas.width;
    const h = this.canvas.height;
    const mw = model.width || 864;
    const mh = model.height || 1152;
    const aspect = mw / Math.max(1, mh);

    gl.uniform2f(this.uResolution, w, h);
    gl.uniform2f(this.uModelSize, mw, mh);
    gl.uniform2f(this.uPan, camera.panX, camera.panY);
    gl.uniform1f(this.uZoom, camera.zoom);
    gl.uniform1i(this.uTex, 0);
    gl.uniform1i(this.uMaskTex, 1);

    gl.enableVertexAttribArray(this.locPos);
    gl.enableVertexAttribArray(this.locUv);
    gl.enableVertexAttribArray(this.locAlpha);

    // Lookup texture-based & stencil-based masks
    let eyeLTex: WebGLTexture | null = null;
    let eyeRTex: WebGLTexture | null = null;
    for (const part of activeParts) {
      if (!part.visible) continue;
      const gpu = this.partCache.get(this.partCacheKey(part));
      if (!gpu) continue;
      if (part.role === 'eye_l_sclera' || (part.role === 'eye_l' && !eyeLTex)) eyeLTex = gpu.texture;
      else if (part.role === 'eye_r_sclera' || (part.role === 'eye_r' && !eyeRTex)) eyeRTex = gpu.texture;
    }

    const ax = params.angleX / 30.0;
    const ay = params.angleY / 30.0;
    const headCage = buildHeadWarpCage(model.landmarks, ax, ay, 0.64);
    const sortedParts = [...activeParts].sort((a, b) => a.zIndex - b.zIndex);

    const hasSmileL = activeParts.some((p) => p.visible && p.role === 'eye_smile_l');
    const hasSmileR = activeParts.some((p) => p.visible && p.role === 'eye_smile_r');
    const mouthCaps = {
      hasA: activeParts.some((p) => p.visible && p.role === 'mouth_a'),
      hasI: activeParts.some((p) => p.visible && p.role === 'mouth_i'),
      hasO: activeParts.some((p) => p.visible && p.role === 'mouth_o'),
      hasSmile: activeParts.some((p) => p.visible && p.role === 'mouth_smile'),
    };
    const soloId = options.soloPartId || null;
    const soloPart = soloId ? activeParts.find((p) => p.id === soloId) || null : null;
    const soloMaskId = soloPart?.clipBy || null;

    // Pre-compute deformations so anime shadow/through-bangs passes can reuse exact deformed vertices!
    const computed = new Map<
      string,
      { part: RigPart; gpu: LoadedPartGPU; opacity: number; maskOffset: [number, number] }
    >();
    for (const part of sortedParts) {
      if (!part.visible || part.opacity <= 0.005) continue;
      if (soloId && part.id !== soloId && part.id !== soloMaskId) continue;
      const gpu = this.partCache.get(this.partCacheKey(part));
      if (!gpu || gpu.triIndices.length === 0) continue;
      const { opacity, maskOffset } = this.computePartDeformation(
        gpu,
        part,
        model.landmarks,
        params,
        physics,
        headCage,
        aspect,
        hasSmileL,
        hasSmileR,
        mouthCaps,
        options.softRig || null
      );
      if (opacity <= 0.004) continue;
      computed.set(part.id, { part, gpu, opacity, maskOffset });
    }

    // Assign hardware stencil IDs (1..6) for parts referenced via `clipBy` or anime passes
    const stencilIdByPartId = new Map<string, number>();
    let nextStencil = 1;
    const ensureStencilId = (partId: string): number => {
      let id = stencilIdByPartId.get(partId);
      if (!id && nextStencil <= 15) {
        id = nextStencil++;
        stencilIdByPartId.set(partId, id);
      }
      return id || 0;
    };

    const headBaseEntry = [...computed.values()].find((e) => e.part.role === 'head_base');
    const bangsEntry = [...computed.values()].find((e) => e.part.role === 'front_hair');
    const animeOn = options.animePassesEnabled !== false;

    for (const entry of computed.values()) {
      if (entry.part.clipBy && computed.has(entry.part.clipBy)) {
        ensureStencilId(entry.part.clipBy);
      }
    }
    if (animeOn && headBaseEntry && bangsEntry) {
      ensureStencilId(headBaseEntry.part.id);
      ensureStencilId(bangsEntry.part.id);
    }

    let blushDrawn = false;
    let bangsShadowDrawn = false;
    let starryDrawn = false;
    const hasCustomBlushLayer = [...computed.values()].some((e) => e.part.role === 'cheek_blush');
    const hasCustomStarryLayer = [...computed.values()].some(
      (e) => e.part.role === 'eye_l_starry' || e.part.role === 'eye_r_starry'
    );
    const scleraLPart = [...computed.values()].find((e) => e.part.role === 'eye_l_sclera');
    const scleraRPart = [...computed.values()].find((e) => e.part.role === 'eye_r_sclera');
    if (!hasCustomStarryLayer && params.eyeStarry > 0.04) {
      if (scleraLPart) ensureStencilId(scleraLPart.part.id);
      if (scleraRPart) ensureStencilId(scleraRPart.part.id);
    }

    const glowPulse = 0.55 + 0.45 * Math.sin(physics.windPhase * 0.9);
    const eyeSparkBoost = Math.min(1, params.eyeStarry * 0.85 + Math.max(0, (params.eyeLSmile + params.eyeRSmile) * 0.25));

    for (const part of sortedParts) {
      const shouldDrawBlush =
        !soloId &&
        !hasCustomBlushLayer &&
        (model.createdWith === 'local-smart' ? params.cheekBlush > 0.25 : params.cheekBlush > 0.02);
      if (!blushDrawn && part.zIndex > 45 && shouldDrawBlush) {
        gl.disable(gl.STENCIL_TEST);
        this.drawCheekBlush(model.landmarks, params, physics, headCage, aspect, options.softRig || null);
        blushDrawn = true;
      }

      if (!soloId && !starryDrawn && !hasCustomStarryLayer && params.eyeStarry > 0.04 && part.zIndex >= 55) {
        this.drawProceduralStarryEyes(
          model.landmarks,
          params,
          physics,
          headCage,
          aspect,
          scleraLPart ? stencilIdByPartId.get(scleraLPart.part.id) || 0 : 0,
          scleraRPart ? stencilIdByPartId.get(scleraRPart.part.id) || 0 : 0
        );
        starryDrawn = true;
      }

      // Dynamic Anime Bangs Forehead Cast Shadow (LangCore pass u_mode == 3)
      // Drawn right after face_base / facial layers and right before front_hair, clipped cleanly to face_base stencil!
      if (
        !soloId &&
        animeOn &&
        !bangsShadowDrawn &&
        headBaseEntry &&
        bangsEntry &&
        part.zIndex >= bangsEntry.part.zIndex
      ) {
        const faceStencil = stencilIdByPartId.get(headBaseEntry.part.id);
        if (faceStencil) {
          bangsShadowDrawn = true;
          const tint = model.animePasses?.bangsShadow?.tint ?? [0.24, 0.19, 0.42];
          const shadowOpacity = model.animePasses?.bangsShadow?.opacity ?? 0.18;
          this.drawBangsForeheadShadow(bangsEntry.gpu, faceStencil, ax, ay, tint, shadowOpacity);
        }
      }

      const entry = computed.get(part.id);
      if (!entry) continue;
      const { gpu, opacity: partOpacity, maskOffset } = entry;

      const writeStencilId = stencilIdByPartId.get(part.id) || 0;
      const clipStencilId = part.clipBy ? stencilIdByPartId.get(part.clipBy) || 0 : 0;
      const stencilOnlyForSolo = Boolean(soloId && part.id !== soloId && part.id === soloMaskId);

      if (writeStencilId > 0) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, writeStencilId, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.stencilMask(0xff);
      } else if (clipStencilId > 0) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, clipStencilId, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.stencilMask(0x00);
      } else {
        gl.disable(gl.STENCIL_TEST);
      }

      if (stencilOnlyForSolo) {
        gl.colorMask(false, false, false, false);
      }

      this.bindAndUploadMesh(gpu);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gpu.texture);

      // 2-texture alpha clipping fallback for KomaRig models that don't use explicit stencil clipBy
      const useAlphaMask =
        clipStencilId === 0 &&
        ((part.role === 'eye_l_pupil' && eyeLTex !== null) ||
          (part.role === 'eye_r_pupil' && eyeRTex !== null));

      if (useAlphaMask) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, part.role === 'eye_l_pupil' ? eyeLTex : eyeRTex);
        gl.uniform1i(this.uUseMask, 1);
        gl.uniform2f(this.uMaskOffset, maskOffset[0], maskOffset[1]);
      } else {
        gl.uniform1i(this.uUseMask, 0);
        gl.uniform2f(this.uMaskOffset, 0, 0);
      }

      if (part.tint) {
        gl.uniform1i(this.uUseHsl, 1);
        gl.uniform3f(
          this.uHsl,
          (part.tint.hueShift * Math.PI) / 180,
          part.tint.satScale,
          part.tint.lumScale
        );
      } else {
        gl.uniform1i(this.uUseHsl, 0);
      }

      const isEyeSparkRole =
        part.role === 'eye_l_pupil' ||
        part.role === 'eye_r_pupil' ||
        part.role === 'eye_l_highlight' ||
        part.role === 'eye_r_highlight';
      const isGlowAccentRole =
        part.role === 'twin_tail_l' ||
        part.role === 'twin_tail_r' ||
        part.role === 'accessory' ||
        part.role === 'ribbon';
      const isOuterRimRole =
        part.role === 'back_hair' ||
        part.role === 'back_hair_mid' ||
        part.role === 'back_hair_low' ||
        part.role === 'twin_tail_l' ||
        part.role === 'twin_tail_l_low' ||
        part.role === 'twin_tail_r' ||
        part.role === 'twin_tail_r_low' ||
        part.role === 'front_hair' ||
        part.role === 'side_hair_l' ||
        part.role === 'side_hair_r' ||
        part.role === 'body' ||
        part.role === 'dress' ||
        part.role === 'coat' ||
        part.role === 'skirt_front' ||
        part.role === 'head_base' ||
        part.role === 'wing_back';
      const envL = options.envLight;

      gl.uniform1i(this.uMode, 0);
      gl.uniform1f(this.uOpacity, partOpacity);
      gl.uniform1f(this.uSpark, isEyeSparkRole ? eyeSparkBoost : 0);
      gl.uniform1f(this.uGlow, animeOn && isGlowAccentRole ? 0.32 * glowPulse : 0);
      gl.uniform1f(this.uCut, writeStencilId > 0 ? 0.08 : 0);
      if (envL && (envL.ambientStrength > 0.001 || envL.rimStrength > 0.001)) {
        gl.uniform3f(this.uEnvTint, envL.ambientRgb[0], envL.ambientRgb[1], envL.ambientRgb[2]);
        gl.uniform1f(this.uEnvStrength, isEyeSparkRole ? envL.ambientStrength * 0.45 : envL.ambientStrength);
        gl.uniform4f(
          this.uRimColor,
          envL.rimRgb[0],
          envL.rimRgb[1],
          envL.rimRgb[2],
          isOuterRimRole ? envL.rimStrength : 0
        );
        gl.uniform2f(this.uRimDir, envL.rimDir[0], envL.rimDir[1]);
        gl.uniform2f(this.uTexelSize, 1 / Math.max(16, gpu.imgWidth), 1 / Math.max(16, gpu.imgHeight));
      } else {
        gl.uniform1f(this.uEnvStrength, 0);
        gl.uniform4f(this.uRimColor, 0, 0, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.triIndexBuffer);
      gl.drawElements(gl.TRIANGLES, gpu.triIndices.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(this.uSpark, 0);
      gl.uniform1f(this.uGlow, 0);
      gl.uniform1f(this.uCut, 0);
      gl.uniform1f(this.uEnvStrength, 0);
      gl.uniform4f(this.uRimColor, 0, 0, 0, 0);

      if (stencilOnlyForSolo) {
        gl.colorMask(true, true, true, true);
        continue;
      }

      // Wireframe & hover mesh highlight overlay
      const isHighlighted = options.highlightedPartId === part.id;
      if (options.showMesh || isHighlighted) {
        gl.disable(gl.STENCIL_TEST);
        gl.uniform1i(this.uUseMask, 0);
        gl.uniform1i(this.uUseHsl, 0);
        gl.uniform1i(this.uMode, 1);
        gl.uniform1f(this.uOpacity, 1.0);
        if (isHighlighted) {
          gl.uniform4f(this.uColor, 0.96, 0.36, 0.16, 0.9);
        } else if (part.depth < -0.25) {
          gl.uniform4f(this.uColor, 0.05, 0.62, 0.56, 0.38);
        } else if (part.role === 'body' || part.role === 'dress') {
          gl.uniform4f(this.uColor, 0.9, 0.42, 0.2, 0.34);
        } else {
          gl.uniform4f(this.uColor, 0.26, 0.42, 0.96, 0.42);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.lineIndexBuffer);
        gl.drawElements(gl.LINES, gpu.lineIndices.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    // Authentic Anime Translucent Brow-Through-Bangs (68%) & Lash-Through-Bangs (28%)
    if (!soloId && animeOn && bangsEntry) {
      const bangsStencil = stencilIdByPartId.get(bangsEntry.part.id);
      if (bangsStencil) {
        const browAlpha = model.animePasses?.browThroughBangs?.opacity ?? 0.62;
        const lashAlpha = model.animePasses?.lashThroughBangs?.opacity ?? 0.24;
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, bangsStencil, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.stencilMask(0x00);
        gl.uniform1i(this.uUseMask, 0);
        gl.uniform1i(this.uUseHsl, 0);
        gl.uniform1i(this.uMode, 0);

        for (const entry of computed.values()) {
          const r = entry.part.role;
          let passAlpha = 0;
          if (r === 'eyebrows' || r === 'brow_l' || r === 'brow_r' || entry.part.animePass === 'brow_over_bangs') {
            passAlpha = entry.opacity * browAlpha;
          } else if (
            r === 'eye_l_lashes_upper' ||
            r === 'eye_r_lashes_upper' ||
            r === 'eye_l_crease' ||
            r === 'eye_r_crease' ||
            r === 'eye_closed_l' ||
            r === 'eye_closed_r' ||
            r === 'eye_smile_l' ||
            r === 'eye_smile_r' ||
            entry.part.animePass === 'lash_over_bangs'
          ) {
            passAlpha = entry.opacity * lashAlpha;
          }
          if (passAlpha > 0.01) {
            this.bindAndUploadMesh(entry.gpu);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, entry.gpu.texture);
            gl.uniform1f(this.uOpacity, passAlpha);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, entry.gpu.triIndexBuffer);
            gl.drawElements(gl.TRIANGLES, entry.gpu.triIndices.length, gl.UNSIGNED_SHORT, 0);
          }
        }
      }
    }

    gl.disable(gl.STENCIL_TEST);
    if (
      !soloId &&
      !blushDrawn &&
      !hasCustomBlushLayer &&
      (model.createdWith === 'local-smart' ? params.cheekBlush > 0.25 : params.cheekBlush > 0.02)
    ) {
      this.drawCheekBlush(model.landmarks, params, physics, headCage, aspect, options.softRig || null);
    }
  }

  private drawBangsForeheadShadow(
    bangsGpu: LoadedPartGPU,
    faceStencilId: number,
    ax: number,
    ay: number,
    tint: [number, number, number],
    opacity: number
  ): void {
    const gl = this.gl;
    const count = bangsGpu.deformedPos.length / 2;
    const shifted = new Float32Array(bangsGpu.deformedPos.length);
    const offX = -ax * 0.0045;
    const offY = 0.0085 + ay * 0.003;
    for (let i = 0; i < count; i++) {
      shifted[i * 2] = bangsGpu.deformedPos[i * 2] + offX;
      shifted[i * 2 + 1] = bangsGpu.deformedPos[i * 2 + 1] + offY;
    }

    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, faceStencilId, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.stencilMask(0x00);

    gl.bindBuffer(gl.ARRAY_BUFFER, bangsGpu.posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, shifted, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bangsGpu.uvBuffer);
    gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bangsGpu.alphaBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, bangsGpu.vertexAlphas, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.locAlpha, 1, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, bangsGpu.texture);
    gl.uniform1i(this.uUseMask, 0);
    gl.uniform1i(this.uUseHsl, 0);
    gl.uniform1i(this.uMode, 3);
    gl.uniform1f(this.uOpacity, 1.0);
    gl.uniform4f(this.uColor, tint[0], tint[1], tint[2], opacity);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bangsGpu.triIndexBuffer);
    gl.drawElements(gl.TRIANGLES, bangsGpu.triIndices.length, gl.UNSIGNED_SHORT, 0);
  }

  private computePartDeformation(
    gpu: LoadedPartGPU,
    part: RigPart,
    lm: AvatarLandmarks,
    p: RigParams,
    phys: PhysicsState,
    headCage: HeadWarpCage,
    aspect: number,
    hasSmileL: boolean,
    hasSmileR: boolean,
    mouthCaps: { hasA: boolean; hasI: boolean; hasO: boolean; hasSmile: boolean },
    softRig: SoftPartsRigState | null
  ): { opacity: number; maskOffset: [number, number] } {
    const base = gpu.basePos;
    const out = gpu.deformedPos;
    const vAlpha = gpu.vertexAlphas;
    const count = base.length / 2;

    const ax = p.angleX / 30.0;
    const ay = p.angleY / 30.0;
    const azRad = ((p.angleZ * Math.PI) / 180.0) * 0.78;
    const bodyX = p.bodyAngleX / 12.0;
    const bodyZRad = ((p.bodyAngleZ * Math.PI) / 180.0) * 0.52;

    const headBlend = part.followHead;
    const sinH = Math.sin(azRad * headBlend);
    const cosH = Math.cos(azRad * headBlend);
    const sinB = Math.sin(bodyZRad);
    const cosB = Math.cos(bodyZRad);

    let hairAngle = 0;
    let isSkirt = false;
    if (part.role === 'twin_tail_l' || part.role === 'side_hair_l') hairAngle = phys.hairL.angle;
    else if (part.role === 'twin_tail_l_low') hairAngle = phys.hairL.angle * 1.15 + phys.hairSide2 * 0.65;
    else if (part.role === 'twin_tail_r' || part.role === 'side_hair_r') hairAngle = phys.hairR.angle;
    else if (part.role === 'twin_tail_r_low') hairAngle = phys.hairR.angle * 1.15 + phys.hairSide2 * 0.65;
    else if (part.role === 'front_hair') hairAngle = phys.bangs.angle;
    else if (part.role === 'back_hair' || part.role === 'back_hair_mid') hairAngle = phys.backHair.angle;
    else if (part.role === 'back_hair_low') hairAngle = phys.backHair.angle * 1.18 + phys.hairBack2 * 0.7;
    else if (part.role === 'accessory' || part.role === 'ribbon' || part.role === 'necklace') hairAngle = phys.accessory.angle;
    else if (part.role === 'ahoge') hairAngle = phys.ahoge;
    else if (part.role === 'skirt_front' || part.role === 'dress' || part.role === 'coat') {
      hairAngle = phys.skirtFront.angle;
      isSkirt = true;
    } else if (part.role === 'skirt_back' || part.role === 'wing_back') {
      hairAngle = phys.skirtBack.angle;
      isSkirt = part.role === 'skirt_back';
    }

    // Visibility / expression crossfades (Mixel Curtain-Synced Eye Handoff + 5-Vowel Mouth Patch Blend)
    let layerOpacity = part.opacity;
    const openVisL = smoothstep(0.06, 0.19, p.eyeLOpen);
    const openVisR = smoothstep(0.06, 0.19, p.eyeROpen);
    const closedVisL = 1.0 - smoothstep(0.06, 0.17, p.eyeLOpen);
    const closedVisR = 1.0 - smoothstep(0.06, 0.17, p.eyeROpen);
    const smileMixL = hasSmileL ? smoothstep(0.28, 0.68, p.eyeLSmile) : 0;
    const smileMixR = hasSmileR ? smoothstep(0.28, 0.68, p.eyeRSmile) : 0;

    // 5-vowel mouth patch weights (active when model supplies mouth_a/i/o/smile layers; seamlessly backward-compatible)
    const mOpen = Math.max(0, Math.min(1, p.mouthOpenY));
    const roundBias = Math.max(0, Math.min(1, Math.max((p.mouthPucker - 0.3) * 2.1, (p.mouthFunnel - 0.42) * 2.0)));
    const openGate = smoothstep(0.06, 0.22, mOpen);
    const oAmt = mouthCaps.hasO ? openGate * roundBias : 0;
    const aAmt = mouthCaps.hasA ? smoothstep(0.58, 0.85, mOpen) * (1 - roundBias) : 0;
    const iAmt = mouthCaps.hasI
      ? smoothstep(0.48, 0.82, p.mouthForm) * smoothstep(0.1, 0.24, mOpen) * (1 - smoothstep(0.56, 0.74, mOpen)) * (1 - roundBias)
      : 0;
    const midOpenAmt = openGate * (1 - oAmt * 0.96) * (1 - aAmt) * (1 - iAmt);
    const smileClosedAmt = mouthCaps.hasSmile
      ? smoothstep(0.45, 0.88, p.mouthForm) * (1 - Math.max(midOpenAmt, oAmt, aAmt, iAmt))
      : 0;

    if (part.role === 'mouth') {
      layerOpacity *= (1.0 - smoothstep(0.05, 0.16, mOpen)) * (1 - smileClosedAmt);
      if (p.mouthPucker > 0.45) layerOpacity *= 1.0 - smoothstep(0.45, 0.75, p.mouthPucker) * 0.4;
    } else if (part.role === 'mouth_smile') {
      layerOpacity *= smileClosedAmt;
    } else if (part.role === 'mouth_a') {
      layerOpacity *= aAmt;
    } else if (part.role === 'mouth_i') {
      layerOpacity *= iAmt;
    } else if (part.role === 'mouth_o') {
      layerOpacity *= oAmt;
    } else if (
      part.role === 'mouth_open' ||
      part.role === 'mouth_cavity' ||
      part.role === 'mouth_tongue' ||
      part.role === 'mouth_teeth' ||
      part.role === 'mouth_lip_open'
    ) {
      layerOpacity *= midOpenAmt;
    } else if (part.role === 'mouth_pout') {
      layerOpacity *= smoothstep(0.35, 0.75, p.mouthPucker) * (1.0 - smoothstep(0.2, 0.45, p.mouthOpenY));
    } else if (part.role === 'eye_l_pupil' || part.role === 'eye_l_highlight') {
      layerOpacity *= smoothstep(0.08, 0.2, p.eyeLOpen);
    } else if (part.role === 'eye_r_pupil' || part.role === 'eye_r_highlight') {
      layerOpacity *= smoothstep(0.08, 0.2, p.eyeROpen);
    } else if (part.role === 'eye_l_starry') {
      layerOpacity *= smoothstep(0.08, 0.2, p.eyeLOpen) * p.eyeStarry;
    } else if (part.role === 'eye_r_starry') {
      layerOpacity *= smoothstep(0.08, 0.2, p.eyeROpen) * p.eyeStarry;
    } else if (
      part.role === 'eye_l' ||
      part.role === 'eye_l_sclera' ||
      part.role === 'eye_l_lashes_upper' ||
      part.role === 'eye_l_lashes_lower' ||
      part.role === 'eye_l_crease'
    ) {
      layerOpacity *= openVisL;
    } else if (
      part.role === 'eye_r' ||
      part.role === 'eye_r_sclera' ||
      part.role === 'eye_r_lashes_upper' ||
      part.role === 'eye_r_lashes_lower' ||
      part.role === 'eye_r_crease'
    ) {
      layerOpacity *= openVisR;
    } else if (part.role === 'eye_closed_l') {
      layerOpacity *= closedVisL * (1.0 - smileMixL);
    } else if (part.role === 'eye_closed_r') {
      layerOpacity *= closedVisR * (1.0 - smileMixR);
    } else if (part.role === 'eye_smile_l') {
      layerOpacity *= closedVisL * smileMixL;
    } else if (part.role === 'eye_smile_r') {
      layerOpacity *= closedVisR * smileMixR;
    } else if (part.role === 'cheek_blush') {
      layerOpacity *= Math.max(0, Math.min(1, p.cheekBlush));
    }

    if (layerOpacity <= 0.004) return { opacity: 0, maskOffset: [0, 0] };

    const bounceY = phys.bounce.offsetY * 0.042;
    const bounceSquash = 1.0 + phys.bounce.offsetY * 0.032;
    const headScale = Math.max(0.28, Math.min(1.25, lm.faceRadius.rx / 0.15));
    const neckRadiusX = Math.max(0.035, lm.faceRadius.rx * 1.15);
    const neckRadiusY = Math.max(0.04, lm.faceRadius.ry * 0.95);

    const lidFollowDown = Math.max(0, -p.eyeBallY) * 0.14;
    const effEyeLOpen = Math.max(0, Math.min(1.22, p.eyeLOpen * (1 - lidFollowDown)));
    const effEyeROpen = Math.max(0, Math.min(1.22, p.eyeROpen * (1 - lidFollowDown)));

    let maskOffset: [number, number] = [0, 0];
    if (part.role === 'eye_l_pupil') {
      maskOffset = [p.eyeBallX * lm.leftEye.w * 0.17, -p.eyeBallY * lm.leftEye.h * 0.13];
    } else if (part.role === 'eye_r_pupil') {
      maskOffset = [p.eyeBallX * lm.rightEye.w * 0.17, -p.eyeBallY * lm.rightEye.h * 0.13];
    }

    // Prepare 4x4 Cubic Bezier FFD grid for cheek puff on head_base
    const useCheekFfd = part.role === 'head_base' && p.cheekPuff > 0.01;
    if (useCheekFfd) {
      this.ffdDx.fill(0);
      this.ffdDy.fill(0);
      const puff = p.cheekPuff * lm.faceRadius.rx * 0.14;
      // Row 2 (cheeks) outward flare
      this.ffdDx[8] = -puff;
      this.ffdDx[11] = puff;
      this.ffdDy[8] = puff * 0.2;
      this.ffdDy[11] = puff * 0.2;
    }

    const cageDelta: [number, number] = [0, 0];
    const softDelta: [number, number] = [0, 0];
    const Rx = Math.max(0.04, lm.faceRadius.rx);
    const Ry = Math.max(0.045, lm.faceRadius.ry);
    const cornerDamp = 1.0 - 0.18 * Math.abs(ax * ay);
    const isFaceFeature = FACE_FEATURE_ROLES.has(part.role);

    const bMinX = gpu.canvasBounds.x + gpu.texBounds.x * gpu.canvasBounds.w;
    const bMinY = gpu.canvasBounds.y + gpu.texBounds.y * gpu.canvasBounds.h;
    const bW = Math.max(0.001, gpu.texBounds.w * gpu.canvasBounds.w);
    const bH = Math.max(0.001, gpu.texBounds.h * gpu.canvasBounds.h);

    for (let i = 0; i < count; i++) {
      const ux = base[i * 2];
      const uy = base[i * 2 + 1];
      let x = ux;
      let y = uy;
      let alphaMul = 1.0;

      const lu = Math.max(0, Math.min(1, (ux - bMinX) / bW));
      const lv = Math.max(0, Math.min(1, (uy - bMinY) / bH));

      // 1) Local expression deformations
      // Mixel Original Top-Down Eyelid Curtain Kinematics:
      // - Sclera top edge, upper lashes, and crease share one exact landmark-space Bezier curtain
      //   so the upper lid sweeps smoothly down onto the stationary lower eyelid with zero detachment.
      // - Stencil-clipped iris & highlights remain 100% rigid/un-squashed while being naturally
      //   curtained by the descending sclera aperture (authentic Cubism Live2D quality).
      const evalEyeCurtain = (eye: RectNorm, openVal: number, smileVal: number) => {
        const eu = Math.max(0, Math.min(1, (ux - (eye.x - eye.w * 0.54)) / Math.max(0.001, eye.w * 1.08)));
        const topY = eye.y - eye.h * 0.38;
        const bottomY = eye.y + eye.h * 0.36;
        const apertureH = Math.max(0.002, bottomY - topY);
        const closeAmt = Math.max(0, Math.min(1, 1.0 - openVal));
        const wideAmt = Math.max(0, openVal - 1.0);
        const dropProfile = evalBezierPath1D(eu, 0.56, 1.06, 1.06, 0.56);
        const smileProfile = evalBezierPath1D(eu, 0.06, 1.0, 1.0, 0.06);
        const curtainDrop =
          closeAmt * apertureH * dropProfile -
          wideAmt * eye.h * 0.2 * dropProfile -
          smileVal * eye.h * 0.1 * smileProfile * (1.0 - closeAmt * 0.7);
        const lowerArchLift = smileVal * eye.h * 0.22 * smileProfile;
        return { eu, bottomY, apertureH, closeAmt, curtainDrop, lowerArchLift };
      };

      if (part.role === 'eye_l' || part.role === 'eye_l_sclera' || part.role === 'eye_r' || part.role === 'eye_r_sclera') {
        const isL = part.role === 'eye_l' || part.role === 'eye_l_sclera';
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? effEyeLOpen : effEyeROpen;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const { bottomY, apertureH, curtainDrop, lowerArchLift } = evalEyeCurtain(eye, open, smile);
        const tTop = Math.max(0, Math.min(1.18, (bottomY - uy) / apertureH));
        const tBot = 1.0 - Math.min(1.0, tTop);
        y += tTop * curtainDrop - tBot * lowerArchLift;
      } else if (
        part.role === 'eye_l_pupil' ||
        part.role === 'eye_l_starry' ||
        part.role === 'eye_r_pupil' ||
        part.role === 'eye_r_starry'
      ) {
        const isL = part.role === 'eye_l_pupil' || part.role === 'eye_l_starry';
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? effEyeLOpen : effEyeROpen;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const gazeX = p.eyeBallX * eye.w * 0.17 + phys.eyeJellyX * eye.w * 0.04;
        const gazeY = -p.eyeBallY * eye.h * 0.14 + phys.eyeJellyY * eye.h * 0.04;
        if (part.clipBy) {
          // Rigid, crystal-sharp iris clipped cleanly by hardware Stencil sclera!
          const closeSettle = Math.max(0, 1.0 - open) * eye.h * 0.05;
          const wideShrink = open > 1.04 ? 1.0 - (open - 1.04) * 0.16 : 1.0;
          x = eye.x + (x - eye.x) * wideShrink + gazeX;
          y = eye.y + (y - eye.y) * wideShrink + gazeY + closeSettle;
        } else {
          // Legacy 2-texture alpha-mask fallback (KomaRig imports without explicit Stencil clipBy)
          const { bottomY, apertureH, curtainDrop, lowerArchLift } = evalEyeCurtain(eye, open, smile);
          const tTop = Math.max(0, Math.min(1.15, (bottomY - uy) / apertureH));
          const tBot = 1.0 - Math.min(1.0, tTop);
          x += gazeX;
          y += gazeY + tTop * curtainDrop - tBot * lowerArchLift;
        }
      } else if (part.role === 'eye_l_highlight' || part.role === 'eye_r_highlight') {
        const isL = part.role === 'eye_l_highlight';
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? effEyeLOpen : effEyeROpen;
        const closeAmt = Math.max(0, Math.min(1, 1.0 - open));
        // Lively Eye Jelly specular wobble — never squashed into a flat pancake
        const hlSquishY = 1.0 - closeAmt * 0.14;
        const hlSpreadX = 1.0 + closeAmt * 0.1;
        x = eye.x + (x - eye.x) * hlSpreadX + p.eyeBallX * eye.w * 0.19 + phys.eyeJellyX * eye.w * 0.11;
        y = eye.y + (y - eye.y) * hlSquishY - p.eyeBallY * eye.h * 0.15 + phys.eyeJellyY * eye.h * 0.11 + closeAmt * eye.h * 0.04;
      } else if (
        part.role === 'eye_l_lashes_upper' ||
        part.role === 'eye_r_lashes_upper' ||
        part.role === 'eye_l_crease' ||
        part.role === 'eye_r_crease'
      ) {
        const isL = part.role.startsWith('eye_l');
        const isCrease = part.role.endsWith('crease');
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? effEyeLOpen : effEyeROpen;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const { eu, curtainDrop } = evalEyeCurtain(eye, open, smile);
        const wingWeight = isL ? Math.pow(1 - eu, 2.0) : Math.pow(eu, 2.0);
        const outerWiggle = phys.lashWiggle * eye.h * 0.1 * wingWeight;
        y += curtainDrop * (isCrease ? 0.78 : 1.0) + outerWiggle;
      } else if (part.role === 'eye_l_lashes_lower' || part.role === 'eye_r_lashes_lower') {
        const isL = part.role.startsWith('eye_l');
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? effEyeLOpen : effEyeROpen;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const { lowerArchLift } = evalEyeCurtain(eye, open, smile);
        // Locked 1:1 to sclera lower arch — rock-steady during normal blink!
        y -= lowerArchLift;
      } else if (part.role === 'eye_closed_l' || part.role === 'eye_closed_r') {
        const isL = part.role === 'eye_closed_l';
        const eye = isL ? lm.leftEye : lm.rightEye;
        const open = isL ? p.eyeLOpen : p.eyeROpen;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const eu = Math.max(0, Math.min(1, (ux - (eye.x - eye.w * 0.54)) / Math.max(0.001, eye.w * 1.08)));
        // Gentle follow-through settle as eyelid lands at 0.0
        const settle = (1.0 - Math.min(1.0, open / 0.2)) * eye.h * 0.04;
        const smileArch = !hasSmileL && !hasSmileR ? smile * eye.h * 0.14 * evalBezierPath1D(eu, 0.05, 1.0, 1.0, 0.05) : 0;
        y += settle - smileArch;
      } else if (part.role === 'eye_smile_l' || part.role === 'eye_smile_r') {
        const isL = part.role === 'eye_smile_l';
        const eye = isL ? lm.leftEye : lm.rightEye;
        const smile = isL ? p.eyeLSmile : p.eyeRSmile;
        const eu = Math.max(0, Math.min(1, (ux - (eye.x - eye.w * 0.54)) / Math.max(0.001, eye.w * 1.08)));
        y -= smile * eye.h * 0.08 * evalBezierPath1D(eu, 0.1, 1.0, 1.0, 0.1);
      } else if (part.role === 'eye_closed') {
        const isLeft = ux < lm.headCenter.x;
        const openVal = isLeft ? p.eyeLOpen : p.eyeROpen;
        alphaMul = 1.0 - smoothstep(0.06, 0.18, openVal);
        y += (1.0 - openVal) * 0.0025 * headScale;
      } else if (part.role === 'eyebrows' || part.role === 'brow_l' || part.role === 'brow_r') {
        const isLeft = part.role === 'brow_l' || (part.role === 'eyebrows' && ux < lm.headCenter.x);
        const browCenter = isLeft ? lm.leftBrow : lm.rightBrow;
        const bY = isLeft ? (p.browLY || p.browY) : (p.browRY || p.browY);
        const bAng = isLeft ? (p.browLAngle || p.browY * 0.6) : (p.browRAngle || p.browY * 0.6);
        const localX = ux - browCenter.x;
        y -= bY * 0.015 * headScale;
        y += localX * bAng * 0.22 * (isLeft ? -1 : 1);
      } else if (
        part.role === 'mouth_a' ||
        part.role === 'mouth_i' ||
        part.role === 'mouth_o' ||
        part.role === 'mouth_smile'
      ) {
        // Dedicated drawn mouth variants only apply subtle scale modulation so hand-drawn lineart stays crisp
        const my = lm.mouth.y;
        const sy = part.role === 'mouth_o' ? 0.92 + 0.14 * p.mouthOpenY : part.role === 'mouth_a' ? 0.88 + 0.18 * p.mouthOpenY : 1.0;
        x += p.mouthX * lm.mouth.w * 0.16;
        y = my + (y - my) * sy;
      } else if (
        part.role === 'mouth_open' ||
        part.role === 'mouth_cavity' ||
        part.role === 'mouth_tongue' ||
        part.role === 'mouth_teeth' ||
        part.role === 'mouth_lip_open'
      ) {
        const my = lm.mouth.y;
        const openT = smoothstep(0.08, 1.0, p.mouthOpenY);
        const scaleY = 0.45 + 0.72 * openT + p.mouthFunnel * 0.16;
        const scaleX = (0.94 + 0.14 * openT + p.mouthForm * 0.14) * (1.0 - p.mouthPucker * 0.28 - p.mouthFunnel * 0.18);
        x = lm.mouth.x + (x - lm.mouth.x) * scaleX + p.mouthX * lm.mouth.w * 0.22;
        y = my + (y - my) * scaleY;
      } else if (part.role === 'mouth' || part.role === 'mouth_pout') {
        const cornerCurve = evalBezierPath1D(lu, -p.mouthForm * 0.005, 0, 0, -p.mouthForm * 0.005) * headScale;
        x += p.mouthX * lm.mouth.w * 0.18;
        y += p.mouthOpenY * 0.002 * headScale + cornerCurve;
      } else if (useCheekFfd) {
        const [fdx, fdy] = evalCubicWarpDelta(lu, lv, this.ffdDx, this.ffdDy);
        x += fdx;
        y += fdy;
      }

      // 1.5) P3 Cross-Layer SoftParts Displacement (squishy cheeks, twitching ears/ribbons, soft mass)
      // Evaluated identically from rest coords (ux, uy) across all overlapping layers so nothing separates or exposes under-paint!
      if (softRig) {
        evaluateSoftPartsDisplacement(softRig, part.role, ux, uy, lm, aspect, softDelta);
        x += softDelta[0];
        y += softDelta[1];
      }

      // 2) Secondary Physics: Hair / Twin-tails / Skirt / Wings / Ribbons + Crown-Weld Guard
      if (part.physicsWeight > 0.01 && (Math.abs(hairAngle) > 0.0001 || (isSkirt && p.wind > 0.04))) {
        const dyRoot = Math.max(0, y - part.pivot.y);
        // For skirts/mini-skirts, normalize vertical bend against the part's ACTUAL height `bH`
        // so short pleated micro-skirts reach full 1.0 billowing amplitude right at their hem!
        const span = isSkirt ? Math.max(0.08, bH * 0.92) : Math.max(0.2, 0.85 - part.pivot.y);
        const tLen = Math.min(1.25, dyRoot / span);
        // Crown-Weld: lock top 35% of front hair rigidly to the crown/temples so it never separates!
        const crownLock =
          part.crownWeld || part.role === 'front_hair'
            ? smoothstep(lm.bangsRoot.y + Ry * 0.25, lm.headCenter.y + Ry * 0.7, uy)
            : 1.0;
        const bend = isSkirt ? Math.pow(tLen, 1.55) * crownLock : tLen * tLen * crownLock;

        if (isSkirt) {
          const sideDist = x - part.pivot.x;
          const sideNorm = sideDist / Math.max(0.06, bW * 0.5);
          const phaseOff = part.role === 'skirt_back' ? 1.55 : 0.0;
          const hemWaveX =
            Math.sin(phys.windPhase * 2.4 + sideNorm * 5.2 + phaseOff) *
            (0.0045 + 0.011 * p.wind + Math.abs(hairAngle) * 0.005) *
            bend;
          const hemWaveY =
            Math.cos(phys.windPhase * 2.7 + sideNorm * 6.2 + phaseOff) *
            (0.0028 + 0.0068 * p.wind + Math.abs(hairAngle) * 0.004) *
            bend;
          // SkirtBillow V2: True multi-pleat cloth wave + wide asymmetric fan-flare + trailing wing lift over amodal thighs!
          const hipAmt = Math.abs(p.hipSway ?? 0);
          const windEff = Math.tanh(p.wind * 0.72) * 1.18;
          const swayEff = Math.tanh(hairAngle * 1.15) * 0.88;
          const gustLift = Math.max(0, windEff - 0.25) * 0.013 * bend;
          const flare =
            Math.min(
              0.24,
              Math.abs(swayEff) * 0.135 +
                hipAmt * 0.082 +
                Math.max(0, -phys.bounce.velY) * 0.038 +
                windEff * 0.036
            ) * bend;
          const trailingLift =
            Math.min(
              0.026,
              (Math.max(0, -sideNorm * swayEff) * 0.02 + Math.abs(sideNorm) * Math.abs(swayEff) * 0.01 + gustLift) *
                bend
            );
          // Keep inner back-lining slightly inside the front skirt wing so it adds 3D depth without poking out sideways
          const backFactor = part.role === 'skirt_back' ? 0.86 : 1.0;
          x += (swayEff * 0.084 * bend * backFactor + hemWaveX * backFactor + sideDist * flare * backFactor) * part.physicsWeight;
          y += (-Math.min(0.014, Math.abs(swayEff) * 0.014 * bend) - trailingLift * backFactor + hemWaveY) * part.physicsWeight;
        } else {
          const swayScale = 0.45 + 0.55 * headScale;
          const stage2Lag =
            part.role === 'twin_tail_l' || part.role === 'twin_tail_r' || part.role === 'side_hair_l' || part.role === 'side_hair_r'
              ? phys.hairSide2 * 0.025 * Math.pow(tLen, 3)
              : part.role === 'twin_tail_l_low' || part.role === 'twin_tail_r_low'
              ? phys.hairSide2 * 0.048 * Math.pow(tLen, 2.4)
              : part.role === 'back_hair' || part.role === 'back_hair_mid'
              ? phys.hairBack2 * 0.028 * Math.pow(tLen, 3)
              : part.role === 'back_hair_low'
              ? phys.hairBack2 * 0.052 * Math.pow(tLen, 2.4)
              : 0;
          const windRipple =
            p.wind > 0.05
              ? Math.sin(phys.windPhase * 1.9 + y * 9.0 + (part.role === 'twin_tail_r' ? 1.1 : 0)) *
                0.0055 *
                p.wind *
                bend *
                swayScale
              : 0;
          const isTwinTail =
            part.role === 'twin_tail_l' ||
            part.role === 'twin_tail_r' ||
            part.role === 'twin_tail_l_low' ||
            part.role === 'twin_tail_r_low';
          // Sweeping wind-billow arc for twin-tails (gentle horizontal lift when blowing/swaying!)
          const sweepMul = isTwinTail ? 0.128 : 0.092;
          const tailLift = isTwinTail ? Math.abs(hairAngle) * 0.036 * bend * swayScale : Math.abs(hairAngle) * 0.016 * bend * swayScale;
          x += ((hairAngle * sweepMul * bend + stage2Lag) * swayScale + windRipple) * part.physicsWeight;
          y -= tailLift * part.physicsWeight;
        }
      }

      // 3) Unified 3x3 Head Warp Cage + 2.5D Micro-Parallax (Ears Reverse, Nose +1.24) + Isotropic Roll
      // For independent cylindrical `neck` layers, taper head follow smoothly from 0 at collarbone to ~0.9 at chin
      // so the collarbone stays 100% welded to the torso and raised collarbone hands never clip!
      const effectiveHeadBlend =
        part.role === 'neck'
          ? headBlend * smoothstep(lm.headPivot.y + 0.032, lm.headPivot.y - 0.004, uy)
          : headBlend;

      if (effectiveHeadBlend > 0.001) {
        evalHeadWarpCage(headCage, x, y, cageDelta);
        x += cageDelta[0] * effectiveHeadBlend;
        y += cageDelta[1] * effectiveHeadBlend;

        const microScale = 0.55;
        if (part.role === 'nose') {
          // LangCore +1.24 nose stereo parallax
          x += ax * 0.145 * Rx * cornerDamp * effectiveHeadBlend;
          y += -ay * 0.08 * Ry * cornerDamp * effectiveHeadBlend;
        } else if (part.role === 'ear_l' || part.role === 'ear_r') {
          // Reverse parallax: ears tuck behind cheeks on head yaw
          x -= ax * 0.13 * Rx * cornerDamp * effectiveHeadBlend;
          y += ay * 0.05 * Ry * cornerDamp * effectiveHeadBlend;
        } else if (part.role === 'front_hair' || part.role === 'accessory' || part.role === 'headwear') {
          x += ax * 0.055 * Rx * cornerDamp * microScale * effectiveHeadBlend;
          y += -ay * 0.032 * Ry * cornerDamp * microScale * effectiveHeadBlend;
        } else if (part.role === 'back_hair' || part.role === 'back_hair_mid') {
          const upperWeight = smoothstep(lm.headPivot.y + 0.35, lm.headCenter.y - 0.02, uy);
          x -= ax * 0.17 * Rx * cornerDamp * microScale * (0.35 + 0.65 * upperWeight);
          y += ay * 0.09 * Ry * cornerDamp * microScale * upperWeight;
        } else if (isFaceFeature) {
          x += ax * 0.028 * Rx * cornerDamp * microScale * effectiveHeadBlend;
          y += -ay * 0.018 * Ry * cornerDamp * microScale * effectiveHeadBlend;
        }

        const cRot = part.role === 'neck' ? Math.cos(azRad * effectiveHeadBlend) : cosH;
        const sRot = part.role === 'neck' ? Math.sin(azRad * effectiveHeadBlend) : sinH;
        const [rx, ry] = rotateIsotropic(x, y, lm.headPivot.x, lm.headPivot.y, cRot, sRot, aspect);
        x = rx;
        y = ry;
      }

      // 4) Neck Taper, Articulated Arm Swing, Bust Physics, Breathing
      const torsoWeight = smoothstep(lm.headPivot.y - 0.04, lm.headPivot.y + 0.12, uy);
      if (part.role === 'arm_l' || part.role === 'arm_r') {
        const isL = part.role === 'arm_l';
        const shoulder = isL ? (lm.shoulderL || { x: 0.38, y: lm.headPivot.y + 0.05 }) : (lm.shoulderR || { x: 0.62, y: lm.headPivot.y + 0.05 });
        const isBodyContactPose = Boolean(part.armPose && part.armPose !== 'default');
        const hipLag = (p.hipSway ?? 0) * (isL ? -0.065 : 0.065);
        // 2-Joint FK Arm Swing: upper arm rotates gently around shoulder, forearm/wrist curves softly with delayed inertia!
        const armAngle = isBodyContactPose
          ? (isL ? p.armL : p.armR) * 0.025 + (isL ? -1 : 1) * p.breath * 0.008 + hipLag * 0.35
          : (isL ? p.armL : p.armR) * 0.16 + (isL ? -1 : 1) * p.breath * 0.022 + hipLag;
        const [arx, ary] = rotateIsotropic(x, y, shoulder.x, shoulder.y, Math.cos(armAngle), Math.sin(armAngle), aspect);
        x = arx;
        y = ary;
        if (!isBodyContactPose) {
          const armDown = Math.max(0, (uy - shoulder.y) / Math.max(0.18, bH));
          const forearmBend = smoothstep(0.32, 1.0, armDown);
          x += (-phys.skirtFront.angle * 0.018 + (isL ? -1 : 1) * p.breath * 0.006) * forearmBend * forearmBend;
        }
        y -= p.breath * 0.0085 * torsoWeight;
      } else if (part.role === 'body' || part.role === 'dress' || part.role === 'coat') {
        const ndx = (ux - lm.headPivot.x) / neckRadiusX;
        const ndy = (uy - (lm.headPivot.y - neckRadiusY * 0.15)) / neckRadiusY;
        const nDist2 = ndx * ndx + ndy * ndy;
        if (nDist2 < 2.6 && uy < lm.headPivot.y + neckRadiusY * 0.65) {
          const neckInf =
            Math.exp(-nDist2 * 1.35) *
            smoothstep(lm.headPivot.y + neckRadiusY * 0.6, lm.headPivot.y - neckRadiusY * 0.35, uy);
          x += ax * 0.009 * headScale * neckInf * 0.65;
          y -= ay * 0.007 * headScale * neckInf * 0.65;
        }

        // BustPhysics V2: Anchored upper collarbone + weighty lower-contour gravity lag & natural breath fullness
        const bx = (ux - lm.bustCenter.x) / Math.max(0.06, lm.bustCenter.w * 0.64);
        const by = (uy - lm.bustCenter.y) / Math.max(0.05, lm.bustCenter.h * 0.64);
        const bDist2 = bx * bx + by * by;
        if (bDist2 < 2.6) {
          const topCollarAnchor = smoothstep(
            lm.bustCenter.y - lm.bustCenter.h * 0.56,
            lm.bustCenter.y - lm.bustCenter.h * 0.08,
            uy
          );
          const bInf = Math.exp(-bDist2 * 1.5) * topCollarAnchor;
          x += phys.bust.offsetX * 0.065 * bInf + bx * (p.breath - 0.5) * 0.0045 * bInf;
          y += phys.bust.offsetY * 0.072 * bInf;
        }
        x += (ux - 0.5) * p.breath * 0.014 * torsoWeight;
        y -= p.breath * 0.0085 * torsoWeight;
      } else {
        y -= p.breath * 0.0075;
      }

      // 5) 3-Zone Japanese S-Curve Contrapposto Spine + Global Body Sway
      //    Pelvis shifts laterally around waist/hips, upper torso counter-tilts gracefully, feet stay grounded!
      {
        const spineX = 0.5;
        const spineY = 0.98;
        const liftFactor = Math.max(0, 1.0 - uy);
        const hipSway = p.hipSway ?? 0;
        if (Math.abs(hipSway) > 0.0005) {
          // Pelvis peak sits below bust (full-body ~0.58, half-body ~0.72)
          const pelvisY = lm.headCenter.y < 0.18 ? 0.56 : 0.72;
          const hipBell = Math.exp(-Math.pow((uy - pelvisY) / 0.24, 2));
          // Grounded ankles/feet stay planted near y >= 0.94
          const footGround = smoothstep(0.99, 0.82, uy);
          // Upper torso counter-sways slightly opposite the pelvis for an authentic S-curve silhouette!
          const upperCounter = smoothstep(pelvisY + 0.04, lm.headPivot.y, uy);
          x += (hipSway * 0.036 * hipBell * footGround) - (hipSway * 0.011 * upperCounter);
          // Subtle hip drop on unweighted side (contrapposto vertical tilt)
          y += hipSway * (ux - 0.5) * 0.055 * hipBell * footGround;
        }
        const leanX = bodyX * 0.036 * liftFactor;
        const pitchY = -(p.bodyAngleY / 10.0) * 0.028 * liftFactor;
        const [bx, by] = rotateIsotropic(x, y, spineX, spineY, cosB, sinB, aspect);
        x = bx + leanX;
        y = by + pitchY;
      }

      // 6) Click Bounce ("ぴょん") global hop & elastic stretch
      y = 0.98 + (y - 0.98) * bounceSquash + bounceY;

      out[i * 2] = x;
      out[i * 2 + 1] = y;
      vAlpha[i] = alphaMul;
    }

    return { opacity: layerOpacity, maskOffset };
  }

  private drawCheekBlush(
    lm: AvatarLandmarks,
    p: RigParams,
    phys: PhysicsState,
    headCage: HeadWarpCage,
    aspect: number,
    softRig: SoftPartsRigState | null = null
  ): void {
    const gl = this.gl;
    const azRad = ((p.angleZ * Math.PI) / 180.0) * 0.78;
    const bodyZRad = ((p.bodyAngleZ * Math.PI) / 180.0) * 0.52;
    const cosH = Math.cos(azRad);
    const sinH = Math.sin(azRad);
    const cosB = Math.cos(bodyZRad);
    const sinB = Math.sin(bodyZRad);

    const cheeks = [lm.leftCheek, lm.rightCheek];
    const rx = Math.max(0.015, Math.min(0.052, lm.faceRadius.rx * 0.29));
    const ry = Math.max(0.008, Math.min(0.028, lm.faceRadius.ry * 0.17));

    gl.uniform1i(this.uUseMask, 0);
    gl.uniform1i(this.uUseHsl, 0);
    gl.uniform1i(this.uMode, 2);
    gl.uniform1f(this.uOpacity, Math.min(1, p.cheekBlush * 0.52));
    gl.uniform4f(this.uColor, 1.0, 0.44, 0.56, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushUvBuf);
    gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushAlphaBuf);
    gl.vertexAttribPointer(this.locAlpha, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.blushIdxBuf);

    const cageDelta: [number, number] = [0, 0];
    const softDelta: [number, number] = [0, 0];
    for (const c of cheeks) {
      let sx = c.x;
      let sy = c.y;
      if (softRig) {
        evaluateSoftPartsDisplacement(softRig, 'cheek_blush', sx, sy, lm, aspect, softDelta);
        sx += softDelta[0];
        sy += softDelta[1];
      }
      evalHeadWarpCage(headCage, sx, sy, cageDelta);
      let cx = sx + cageDelta[0];
      let cy = sy + cageDelta[1];

      const [rxH, ryH] = rotateIsotropic(cx, cy, lm.headPivot.x, lm.headPivot.y, cosH, sinH, aspect);
      cx = rxH;
      cy = ryH - p.breath * 0.0075;

      const [bx, by] = rotateIsotropic(cx, cy, 0.5, 0.98, cosB, sinB, aspect);
      const liftFactor = Math.max(0, 1 - cy);
      cx = bx + (p.bodyAngleX / 12.0) * 0.036 * liftFactor;
      cy = by - (p.bodyAngleY / 10.0) * 0.028 * liftFactor + phys.bounce.offsetY * 0.042;

      const quad = new Float32Array([
        cx - rx, cy - ry,
        cx + rx, cy - ry,
        cx - rx, cy + ry,
        cx + rx, cy + ry,
      ]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.blushPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
  }

  private drawProceduralStarryEyes(
    lm: AvatarLandmarks,
    p: RigParams,
    phys: PhysicsState,
    headCage: HeadWarpCage,
    aspect: number,
    stencilL: number,
    stencilR: number
  ): void {
    const gl = this.gl;
    const azRad = ((p.angleZ * Math.PI) / 180.0) * 0.78;
    const bodyZRad = ((p.bodyAngleZ * Math.PI) / 180.0) * 0.52;
    const cosH = Math.cos(azRad);
    const sinH = Math.sin(azRad);
    const cosB = Math.cos(bodyZRad);
    const sinB = Math.sin(bodyZRad);
    const shimmer = 0.88 + 0.12 * Math.sin(phys.windPhase * 3.4);

    gl.uniform1i(this.uUseMask, 0);
    gl.uniform1i(this.uUseHsl, 0);
    gl.uniform1i(this.uMode, 4);
    gl.uniform4f(this.uColor, 1.0, 0.94, 0.74, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushUvBuf);
    gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.blushAlphaBuf);
    gl.vertexAttribPointer(this.locAlpha, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.blushIdxBuf);

    const eyes = [
      { eye: lm.leftEye, open: p.eyeLOpen, stencil: stencilL, offsetSign: -1 },
      { eye: lm.rightEye, open: p.eyeROpen, stencil: stencilR, offsetSign: 1 },
    ];
    const cageDelta: [number, number] = [0, 0];

    for (const item of eyes) {
      const vis = smoothstep(0.18, 0.45, item.open) * p.eyeStarry * shimmer;
      if (vis <= 0.01) continue;

      if (item.stencil > 0) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, item.stencil, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.stencilMask(0x00);
      } else {
        gl.disable(gl.STENCIL_TEST);
      }

      const gx = p.eyeBallX * item.eye.w * 0.17 + phys.eyeJellyX * item.eye.w * 0.08;
      const gy = -p.eyeBallY * item.eye.h * 0.14 + phys.eyeJellyY * item.eye.h * 0.08;

      // Primary 4-point diamond star in iris center + subtle secondary upper-corner glint
      const stars = [
        { dx: gx, dy: gy + item.eye.h * 0.02, rx: item.eye.w * 0.28, ry: item.eye.h * 0.46, op: vis * 0.94 },
        {
          dx: gx + item.offsetSign * item.eye.w * 0.16,
          dy: gy - item.eye.h * 0.14,
          rx: item.eye.w * 0.14,
          ry: item.eye.h * 0.24,
          op: vis * 0.65,
        },
      ];

      for (const st of stars) {
        const sx = item.eye.x + st.dx;
        const sy = item.eye.y + st.dy;
        evalHeadWarpCage(headCage, sx, sy, cageDelta);
        let cx = sx + cageDelta[0];
        let cy = sy + cageDelta[1];

        const [rxH, ryH] = rotateIsotropic(cx, cy, lm.headPivot.x, lm.headPivot.y, cosH, sinH, aspect);
        cx = rxH;
        cy = ryH - p.breath * 0.0075;

        const [bx, by] = rotateIsotropic(cx, cy, 0.5, 0.98, cosB, sinB, aspect);
        const liftFactor = Math.max(0, 1 - cy);
        cx = bx + (p.bodyAngleX / 12.0) * 0.036 * liftFactor;
        cy = by - (p.bodyAngleY / 10.0) * 0.028 * liftFactor + phys.bounce.offsetY * 0.042;

        gl.uniform1f(this.uOpacity, st.op);
        const quad = new Float32Array([
          cx - st.rx, cy - st.ry,
          cx + st.rx, cy - st.ry,
          cx - st.rx, cy + st.ry,
          cx + st.rx, cy + st.ry,
        ]);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.blushPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.disable(gl.STENCIL_TEST);
  }

  public dispose(): void {
    for (const gpu of this.partCache.values()) {
      this.disposePartGPU(gpu);
    }
    this.partCache.clear();
    this.gl.deleteBuffer(this.blushPosBuf);
    this.gl.deleteBuffer(this.blushUvBuf);
    this.gl.deleteBuffer(this.blushAlphaBuf);
    this.gl.deleteBuffer(this.blushIdxBuf);
    this.gl.deleteProgram(this.program);
  }
}
