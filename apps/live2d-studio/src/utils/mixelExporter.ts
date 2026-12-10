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
import { writeModelToZipFolder, type AvatarModel } from '@mixel/live2d-engine';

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
