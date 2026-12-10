import React, { useState } from 'react';
import {
  Camera,
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  Layers,
  Loader2,
  Share2,
  Tv,
  X,
} from 'lucide-react';
import {
  exportRigBundleZip,
  type AvatarModel,
  type CameraPresetId,
  type StageStickerId,
} from '@mixel/live2d-engine';
import { fmt, type StudioStrings } from '../i18n/translations';
import {
  buildObsOverlayUrl,
  buildShowcaseShareUrl,
  exportCanvasPngSnapshot,
  exportLayeredPsd,
  exportMixelH5StarterZip,
  resolveShareSlugForModel,
} from '../utils/mixelExporter';
import { openObsPopoutWindow } from '../utils/obsBroadcast';

interface ExportModalProps {
  t: StudioStrings;
  open: boolean;
  model: AvatarModel;
  activeStickers?: StageStickerId[];
  activeCameraPreset?: CameraPresetId;
  getCanvas: () => HTMLCanvasElement | null;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  t,
  open,
  model,
  activeStickers = [],
  activeCameraPreset = 'full',
  getCanvas,
  onClose,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedObs, setCopiedObs] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [psdStatus, setPsdStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const displayName = t.builtinModels[model.id]?.name || model.name;
  const obsUrl =
    typeof window !== 'undefined'
      ? buildObsOverlayUrl({ bg: 'chroma', mode: 'webcam' })
      : '?clean=1&bg=chroma&mode=webcam';
  const hasShareCard = Boolean(resolveShareSlugForModel(model.id));
  const shareUrl = buildShowcaseShareUrl(model.id, {
    stickers: activeStickers,
    cam: activeCameraPreset,
  });
  const sdkSnippet = `import { createPlayer } from '@mixel/live2d-player';\nconst player = createPlayer(document.querySelector('canvas'));\nawait player.load('${model.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mixel2d.zip'); // also reads .livliv & PNGTuber\nplayer.setExpression('happy');`;

  const handleExportPsd = async () => {
    setBusy('psd');
    setError(null);
    setPsdStatus(null);
    try {
      const res = await exportLayeredPsd(model);
      const mb = (res.bytes / (1024 * 1024)).toFixed(2);
      setPsdStatus(`${res.layerCount} layers · ${mb} MB`);
    } catch (err: any) {
      setError(err?.message || t.toastBackupFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleExportMixelZip = async () => {
    setBusy('mixel');
    setError(null);
    try {
      await exportRigBundleZip(model, 'mixel');
    } catch (err: any) {
      setError(err?.message || t.toastBackupFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleExportH5Starter = async () => {
    setBusy('html');
    setError(null);
    try {
      await exportMixelH5StarterZip(model);
    } catch (err: any) {
      setError(err?.message || t.toastBackupFailed);
    } finally {
      setBusy(null);
    }
  };

  const handleSnapshot = () => {
    const canvas = getCanvas();
    if (!canvas) {
      setError(t.webglInitFailed);
      return;
    }
    exportCanvasPngSnapshot(canvas, model.name);
  };

  const handleExportCompatZip = async () => {
    setBusy('compat');
    setError(null);
    try {
      await exportRigBundleZip(model, 'komarig');
    } catch (err: any) {
      setError(err?.message || t.toastBackupFailed);
    } finally {
      setBusy(null);
    }
  };

  const copyText = (text: string, onOk: () => void) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      onOk();
    } catch {
      // ignore
    }
  };

  const handleCopyObs = () => {
    copyText(obsUrl, () => {
      setCopiedObs(true);
      setTimeout(() => setCopiedObs(false), 1800);
    });
  };

  const handleCopyShare = () => {
    copyText(shareUrl, () => {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    });
  };

  const handleCopyEmbed = () => {
    copyText(sdkSnippet, () => {
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="mx-glass-dense w-full max-w-xl max-h-[92vh] rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--mx-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--mx-text)]">{t.exportTitle}</h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">
                {fmt(t.exportSubtitle, { name: displayName, count: model.parts.length })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] cursor-pointer"
            aria-label={t.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto studio-scroll">
          {/* Pro Production Export: Layered PSD for Live2D Cubism / Photoshop */}
          <button
            type="button"
            onClick={handleExportPsd}
            disabled={busy !== null}
            className="w-full text-left rounded-xl p-4 bg-[var(--mx-surface-raised)] border border-[rgba(69,224,200,0.38)] hover:border-[var(--mx-cyan)] flex items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <Layers className="w-5 h-5 text-[var(--mx-cyan)] shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[var(--mx-text)]">{t.exportPsdTitle}</span>
                  <span className="text-[9.5px] font-mono-num px-1.5 py-0.5 rounded bg-[var(--mx-cyan-soft)] text-[var(--mx-cyan)]">
                    {psdStatus || t.exportPsdBadge}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--mx-text-muted)] mt-0.5 leading-relaxed">{t.exportPsdDesc}</p>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-lg mx-btn-pearl text-[11px] font-semibold inline-flex items-center gap-1">
              {busy === 'psd' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{busy === 'psd' ? t.exportPacking : '.psd'}</span>
            </span>
          </button>

          {/* Primary: Mixel Official Bundle */}
          <button
            type="button"
            onClick={handleExportMixelZip}
            disabled={busy !== null}
            className="w-full text-left rounded-xl p-3.5 bg-[var(--mx-surface-raised)] border border-[rgba(228,207,169,0.35)] hover:border-[var(--mx-champagne)] flex items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <FileArchive className="w-5 h-5 text-[var(--mx-champagne)] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-[var(--mx-text)]">{t.exportMixelTitle}</div>
                <p className="text-[11px] text-[var(--mx-text-muted)] mt-0.5">{t.exportMixelDesc}</p>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-lg mx-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1">
              {busy === 'mixel' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{t.exportAction}</span>
            </span>
          </button>

          {/* Standalone HTML5 Starter + PNG Snapshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportH5Starter}
              disabled={busy !== null}
              className="text-left rounded-xl p-3.5 bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] hover:border-[var(--mx-border-strong)] space-y-1.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <FileCode2 className="w-4 h-4 text-emerald-400" />
                <span className="text-[10px] font-mono-num text-[var(--mx-text-muted)]">
                  {busy === 'html' ? t.exportPacking : t.exportH5Badge}
                </span>
              </div>
              <div className="text-xs font-semibold text-[var(--mx-text)]">{t.exportH5Title}</div>
              <p className="text-[10.5px] text-[var(--mx-text-muted)] leading-relaxed">{t.exportH5Desc}</p>
            </button>

            <button
              type="button"
              onClick={handleSnapshot}
              className="text-left rounded-xl p-3.5 bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] hover:border-[var(--mx-border-strong)] space-y-1.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <Camera className="w-4 h-4 text-[var(--mx-champagne)]" />
                <span className="text-[10px] font-mono-num text-[var(--mx-text-muted)]">2K PNG</span>
              </div>
              <div className="text-xs font-semibold text-[var(--mx-text)]">{t.exportPngTitle}</div>
              <p className="text-[10.5px] text-[var(--mx-text-muted)] leading-relaxed">{t.exportPngDesc}</p>
            </button>
          </div>

          {/* Zero-Login Interactive Character Share Page */}
          {hasShareCard && (
            <div className="rounded-xl p-3.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mx-text)]">
                <Share2 className="w-4 h-4 text-[var(--mx-champagne)]" />
                <span>{t.exportShareTitle}</span>
              </div>
              <p className="text-[10.5px] text-[var(--mx-text-muted)]">{t.exportShareDesc}</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-mono-num bg-[var(--mx-surface)] border border-[var(--mx-border)] text-[var(--mx-text-muted)]"
                />
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="px-3 py-1.5 rounded-lg mx-btn-ghost text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedShare ? t.exportCopied : t.exportCopy}</span>
                </button>
              </div>
            </div>
          )}

          {/* Lightweight @mixel/live2d-player JS SDK Snippet */}
          <div className="rounded-xl p-3.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mx-text)]">
                <Code2 className="w-4 h-4 text-[var(--mx-cyan)]" />
                <span>@mixel/live2d-player (Zero-React WebGL2 SDK)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyEmbed}
                className="px-2.5 py-1 rounded-lg mx-btn-ghost text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedEmbed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEmbed ? t.exportCopied : t.exportCopy}</span>
              </button>
            </div>
            <pre className="rounded-lg p-2.5 text-[10.5px] leading-relaxed font-mono-num bg-[var(--mx-surface)] border border-[var(--mx-border)] text-[var(--mx-text-muted)] overflow-x-auto m-0">
              {sdkSnippet}
            </pre>
          </div>

          {/* OBS Clean Green-Screen URL + 1-Click Pop-Out Studio Output */}
          <div className="rounded-xl p-3.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mx-text)]">
                <Tv className="w-4 h-4 text-emerald-400" />
                <span>{t.exportObsTitle}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openObsPopoutWindow({ aspect: '16:9', bg: 'chroma', modelId: model.id })}
                  className="px-2 py-1 rounded-lg mx-btn-ghost text-[10.5px] font-semibold cursor-pointer"
                >
                  {t.obsPopout16x9}
                </button>
                <button
                  type="button"
                  onClick={() => openObsPopoutWindow({ aspect: '9:16', bg: 'chroma', modelId: model.id })}
                  className="px-2 py-1 rounded-lg mx-btn-ghost text-[10.5px] font-semibold cursor-pointer"
                >
                  {t.obsPopout9x16}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={obsUrl}
                className="flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-mono-num bg-[var(--mx-surface)] border border-[var(--mx-border)] text-[var(--mx-text-muted)]"
              />
              <button
                type="button"
                onClick={handleCopyObs}
                className="px-3 py-1.5 rounded-lg mx-btn-ghost text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedObs ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedObs ? t.exportCopied : t.exportCopy}</span>
              </button>
            </div>
          </div>

          {/* Community Compatibility Export + Zero-Cubism Notice */}
          <div className="pt-2 border-t border-[var(--mx-border)] flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--mx-text-faint)]">
                <Code2 className="w-3.5 h-3.5" />
                <span>{t.exportCompatPrompt}</span>
              </div>
              <button
                type="button"
                onClick={handleExportCompatZip}
                disabled={busy !== null}
                className="text-[11px] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] underline cursor-pointer"
              >
                {busy === 'compat' ? t.exportPacking : t.exportCompatBtn}
              </button>
            </div>
            <p className="text-[10px] text-[var(--mx-text-faint)]">{t.exportNotice}</p>
          </div>

          {error && (
            <div className="rounded-lg px-3 py-2 bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
