/**
 * Anti-Lock-In Multi-Target Exporter for Mixel Live2D Studio
 *
 * Exports cleanly to:
 * 1. `.mixel2d.zip` (`mixel.live2d.rig.v1`)
 * 2. `komarig/v1` compatible `*_parts.zip`
 * 3. Crisp 2K Transparent PNG Snapshot
 * 4. OBS Browser Source URL (`?bg=chroma&mode=webcam&clean=1` or `?bg=grid&clean=1`)
 * 5. Standalone Mixel H5 Interactive Game Starter ZIP (zero external CDN, passes static scan)
 */

import JSZip from 'jszip';
import {
  encodeLayeredPsd,
  resolveLive2DPsdGroup,
  writeModelToZipFolder,
  type AvatarModel,
  type CameraPresetId,
  type PartRole,
  type PsdRasterLayerInput,
  type StageStickerId,
} from '@mixel/live2d-engine';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function safeSlug(name: string): string {
  return (
    (name || 'mixel_avatar')
      .trim()
      .replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'mixel_avatar'
  );
}

export function exportCanvasPngSnapshot(canvas: HTMLCanvasElement, modelName: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerDownload(blob, `${safeSlug(modelName)}_snapshot.png`);
  }, 'image/png');
}

export function buildObsOverlayUrl(opts: {
  bg: 'transparent' | 'chroma';
  mode: 'webcam' | 'auto' | 'cursor';
}): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    clean: '1',
    bg: opts.bg === 'chroma' ? 'chroma' : 'grid',
    mode: opts.mode,
  });
  return `${base}?${params.toString()}`;
}

export function resolveShareSlugForModel(modelId: string): string | null {
  if (modelId === 'preset-hizuki-saya') return 'hizuki-saya';
  if (modelId === 'preset-kuroha-rin') return 'kuroha-rin';
  if (modelId === 'preset-mixel-chan') return 'mixel-chan';
  if (modelId === 'preset-serena-lite') return 'serena-lite';
  return null;
}

export function buildShowcaseShareUrl(
  modelId: string,
  opts: { stickers?: StageStickerId[]; cam?: CameraPresetId } = {}
): string {
  const slug = resolveShareSlugForModel(modelId);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mixel.games';
  if (slug) {
    const url = new URL(`${origin}/tools/live2d/c/${slug}`);
    if (opts.stickers?.length) url.searchParams.set('stickers', opts.stickers.join(','));
    if (opts.cam && opts.cam !== 'full') url.searchParams.set('cam', opts.cam);
    return url.toString();
  }
  return `${origin}/tools/live2d`;
}

const ALTERNATE_EXPRESSION_ROLES = new Set<PartRole>([
  'eye_closed',
  'eye_closed_l',
  'eye_closed_r',
  'eye_smile_l',
  'eye_smile_r',
  'eye_l_starry',
  'eye_r_starry',
  'mouth_open',
  'mouth_a',
  'mouth_i',
  'mouth_o',
  'mouth_smile',
  'mouth_pout',
  'mouth_cavity',
  'mouth_tongue',
  'mouth_teeth',
  'mouth_lip_open',
]);

function loadPartImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load part image: ${src.slice(0, 64)}`));
    img.src = src;
  });
}

function trimTransparentRgba(
  rgba: Uint8ClampedArray,
  w: number,
  h: number
): { left: number; top: number; width: number; height: number; rgba: Uint8ClampedArray } | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (rgba[row + x * 4 + 3] > 2) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  if (tw === w && th === h) {
    return { left: 0, top: 0, width: w, height: h, rgba };
  }
  const out = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) {
    const srcOff = ((minY + y) * w + minX) * 4;
    out.set(rgba.subarray(srcOff, srcOff + tw * 4), y * tw * 4);
  }
  return { left: minX, top: minY, width: tw, height: th, rgba: out };
}

/**
 * Export all character layers as a standard Adobe Photoshop / Live2D Cubism Layered PSD (`.psd`)
 * organized in Live2D-ready folders with PackBits RLE compression, exact 1:1 canvas placement,
 * UTF-16 Unicode layer names, and a clean merged RGBA composite thumbnail.
 */
export async function exportLayeredPsd(
  model: AvatarModel
): Promise<{ layerCount: number; bytes: number; filename: string }> {
  const W = Math.max(64, Math.min(4096, Math.round(model.width || 1024)));
  const H = Math.max(64, Math.min(4096, Math.round(model.height || 1536)));
  const sorted = [...model.parts]
    .filter((p) => Boolean(p.imageUrl))
    .sort((a, b) => a.zIndex - b.zIndex);

  const loaded = await Promise.all(
    sorted.map(async (part) => {
      try {
        const img = await loadPartImage(part.imageUrl);
        return { part, img };
      } catch {
        return null;
      }
    })
  );

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable for PSD export.');

  // Full composite preview canvas (renders default visible pose without alternate expressions overlapping)
  const compCanvas = document.createElement('canvas');
  compCanvas.width = W;
  compCanvas.height = H;
  const compCtx = compCanvas.getContext('2d', { willReadFrequently: true });
  if (!compCtx) throw new Error('Composite canvas context unavailable for PSD export.');
  compCtx.clearRect(0, 0, W, H);

  const psdLayers: PsdRasterLayerInput[] = [];

  for (const item of loaded) {
    if (!item) continue;
    const { part, img } = item;
    const b = part.bounds || { x: 0, y: 0, w: 1, h: 1 };
    const dstLeft = Math.round(b.x * W);
    const dstTop = Math.round(b.y * H);
    const dstW = Math.max(1, Math.round(b.w * W));
    const dstH = Math.max(1, Math.round(b.h * H));

    canvas.width = dstW;
    canvas.height = dstH;
    ctx.clearRect(0, 0, dstW, dstH);
    ctx.drawImage(img, 0, 0, dstW, dstH);
    const rawRgba = ctx.getImageData(0, 0, dstW, dstH).data;
    const trimmed = trimTransparentRgba(rawRgba, dstW, dstH);
    if (!trimmed) continue;

    // Keep alternate expression layers tucked cleanly hidden inside the PSD so the artist's default view is crystal clear
    const isAltExpr = ALTERNATE_EXPRESSION_ROLES.has(part.role);
    const psdVisible = part.visible && !isAltExpr;

    if (psdVisible && part.opacity > 0.004) {
      compCtx.save();
      compCtx.globalAlpha = Math.max(0, Math.min(1, part.opacity));
      compCtx.drawImage(img, dstLeft, dstTop, dstW, dstH);
      compCtx.restore();
    }

    psdLayers.push({
      name: `${part.name} [${part.role}]`,
      group: resolveLive2DPsdGroup(part.role),
      left: dstLeft + trimmed.left,
      top: dstTop + trimmed.top,
      width: trimmed.width,
      height: trimmed.height,
      rgba: trimmed.rgba,
      opacity: part.opacity,
      visible: psdVisible,
    });
  }

  if (psdLayers.length === 0) {
    throw new Error('No renderable image layers available to export as PSD.');
  }

  const compositeRgba = compCtx.getImageData(0, 0, W, H).data;
  const psdBytes = encodeLayeredPsd({
    width: W,
    height: H,
    layers: psdLayers,
    compositeRgba,
  });

  const filename = `${safeSlug(model.name)}_live2d_layers.psd`;
  const blob = new Blob([psdBytes.buffer as ArrayBuffer], { type: 'image/vnd.adobe.photoshop' });
  triggerDownload(blob, filename);

  return {
    layerCount: psdLayers.length,
    bytes: psdBytes.byteLength,
    filename,
  };
}

/**
 * Exports a self-contained, zero-CDN Mixel HTML5 starter ZIP (`index.html` + `model/rig.model.json` + `model/parts/*`)
 * that obeys Mixel platform static security rules (no external CDN, no sensitive browser APIs).
 */
export async function exportMixelH5StarterZip(model: AvatarModel): Promise<void> {
  const zip = new JSZip();
  const modelFolder = zip.folder('model')!;
  await writeModelToZipFolder(modelFolder, model, 'mixel.live2d.rig.v1');

  const safeTitle = model.name.replace(/[<>]/g, '');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} · Mixel Live2D Interactive</title>
  <style>
    html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:radial-gradient(circle at 50% 40%, #1d2438 0%, #0d1018 100%); font-family:system-ui,sans-serif; color:#f3f5fa; }
    canvas { display:block; width:100%; height:100%; cursor:grab; }
    .hud { position:fixed; bottom:16px; left:50%; transform:translateX(-50%); background:rgba(20,24,36,0.78); backdrop-filter:blur(10px); border:1px solid rgba(255,255,255,0.14); border-radius:999px; padding:8px 18px; font-size:13px; display:flex; gap:12px; align-items:center; }
    .badge { color:#e4cfa9; font-weight:700; }
  </style>
</head>
<body>
  <canvas id="stage"></canvas>
  <div class="hud"><span class="badge">${safeTitle}</span><span>Move cursor to interact · Click to hop · Built with Mixel Live2D Studio</span></div>
  <script>
  (async function(){
    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const manifest = await (await fetch('./model/rig.model.json')).json();
    const parts = (await Promise.all(manifest.parts.filter(p => p.visible !== false).sort((a,b) => a.zIndex - b.zIndex).map(p => new Promise(res => {
      const img = new Image();
      img.onload = () => res({ ...p, img });
      img.onerror = () => res(null);
      img.src = './model/' + p.file;
    })))).filter(Boolean);

    let mx = 0, my = 0, sx = 0, sy = 0, bounce = 0, bvel = 0;
    window.addEventListener('pointermove', e => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    });
    window.addEventListener('pointerdown', () => { bvel = -18; });

    function resize(){ canvas.width = window.innerWidth * devicePixelRatio; canvas.height = window.innerHeight * devicePixelRatio; }
    resize(); window.addEventListener('resize', resize);

    let last = performance.now();
    function loop(now){
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      sx += (mx - sx) * (1 - Math.exp(-8 * dt));
      sy += (my - sy) * (1 - Math.exp(-8 * dt));
      bvel += (-180 * bounce - 14 * bvel) * dt;
      bounce += bvel * dt;
      const breath = Math.sin(now * 0.0022) * 3;
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      const scale = Math.min(W / manifest.width, H / manifest.height) * 0.9;
      const dw = manifest.width * scale, dh = manifest.height * scale;
      const ox = (W - dw) * 0.5, oy = (H - dh) * 0.5 + bounce * devicePixelRatio + breath;
      for (const p of parts) {
        if (p.role === 'eye_closed' || p.role === 'eye_closed_l' || p.role === 'eye_closed_r' || p.role === 'mouth_open') continue;
        const b = p.bounds || { x:0, y:0, w:1, h:1 };
        const px = ox + b.x * dw + sx * (p.depth || 0) * 14 * devicePixelRatio;
        const py = oy + b.y * dh + sy * (p.depth || 0) * 10 * devicePixelRatio;
        ctx.save();
        ctx.globalAlpha = p.opacity ?? 1;
        ctx.drawImage(p.img, px, py, b.w * dw, b.h * dh);
        ctx.restore();
      }
    }
    requestAnimationFrame(loop);
  })();
  </script>
</body>
</html>`;

  zip.file('index.html', html);
  zip.file(
    'mixel.manifest.json',
    JSON.stringify(
      {
        name: safeTitle,
        entry: 'index.html',
        engine: '@mixel/live2d-engine',
        orientation: 'any',
        exportedBy: 'Mixel Live2D Studio',
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${safeSlug(model.name)}_mixel_h5.zip`);
}
