import React, { useState } from 'react';
import {
  Camera,
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  Loader2,
  Tv,
  X,
} from 'lucide-react';
import { exportRigBundleZip, type AvatarModel } from '@mixel/live2d-engine';
import {
  buildObsOverlayUrl,
  exportCanvasPngSnapshot,
  exportMixelH5StarterZip,
} from '../utils/mixelExporter';

interface ExportModalProps {
  open: boolean;
  model: AvatarModel;
  getCanvas: () => HTMLCanvasElement | null;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ open, model, getCanvas, onClose }) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedObs, setCopiedObs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const obsUrl =
    typeof window !== 'undefined'
      ? buildObsOverlayUrl({ bg: 'chroma', mode: 'webcam' })
      : '?clean=1&bg=chroma&mode=webcam';

  const handleExportMixelZip = async () => {
    setBusy('mixel');
    setError(null);
    try {
      await exportRigBundleZip(model, 'mixel');
    } catch (err: any) {
      setError(err?.message || '导出模型包失败');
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
      setError(err?.message || '导出 H5 互动工程失败');
    } finally {
      setBusy(null);
    }
  };

  const handleSnapshot = () => {
    const canvas = getCanvas();
    if (!canvas) {
      setError('当前舞台画布尚未就绪');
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
      setError(err?.message || '导出兼容归档失败');
    } finally {
      setBusy(null);
    }
  };

  const handleCopyObs = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = obsUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopiedObs(true);
      setTimeout(() => setCopiedObs(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4">
      <div className="mx-glass-dense w-full max-w-xl rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--mx-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--mx-text)]">导出模型与推流嵌入</h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">
                当前模型：{model.name}（{model.parts.length} 图层 · 零密钥纯净打包）
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)]"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Primary: Mixel Official Bundle */}
          <button
            type="button"
            onClick={handleExportMixelZip}
            disabled={busy !== null}
            className="w-full text-left rounded-xl p-4 bg-[var(--mx-surface-raised)] border border-[rgba(228,207,169,0.35)] hover:border-[var(--mx-champagne)] flex items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <FileArchive className="w-5 h-5 text-[var(--mx-champagne)] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-[var(--mx-text)]">
                  导出 Mixel 官方模型包（.mixel2d.zip）
                </div>
                <p className="text-[11px] text-[var(--mx-text-muted)] mt-0.5">
                  包含 `rig.model.json`（v1 规范）、全部分层 WebP/PNG 与帘幕眨眼/物理参数，可直接用于游戏与工坊二次编辑。
                </p>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-lg mx-btn-pearl text-[11px] font-semibold inline-flex items-center gap-1">
              {busy === 'mixel' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>导出</span>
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
                  {busy === 'html' ? '打包中...' : 'ZIP · 零 CDN'}
                </span>
              </div>
              <div className="text-xs font-semibold text-[var(--mx-text)]">Mixel H5 互动模板</div>
              <p className="text-[10.5px] text-[var(--mx-text-muted)] leading-relaxed">
                独立纯净 HTML5 工程包，可直接上传 Mixel 游戏平台。
              </p>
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
              <div className="text-xs font-semibold text-[var(--mx-text)]">高清透明舞台截图</div>
              <p className="text-[10.5px] text-[var(--mx-text-muted)] leading-relaxed">
                截取当前表情、换装与姿态的高清透明 PNG 成片。
              </p>
            </button>
          </div>

          {/* OBS Clean Green-Screen URL */}
          <div className="rounded-xl p-3.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mx-text)]">
              <Tv className="w-4 h-4 text-emerald-400" />
              <span>OBS 直播绿幕纯净源（Browser Source）</span>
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
                <span>{copiedObs ? '已复制' : '复制'}</span>
              </button>
            </div>
          </div>

          {/* Tucked Community Compatibility Export */}
          <div className="pt-2 border-t border-[var(--mx-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--mx-text-faint)]">
              <Code2 className="w-3.5 h-3.5" />
              <span>需要迁移到旧版第三方开源播放器？</span>
            </div>
            <button
              type="button"
              onClick={handleExportCompatZip}
              disabled={busy !== null}
              className="text-[11px] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] underline cursor-pointer"
            >
              {busy === 'compat' ? '打包中...' : '导出第三方兼容归档 (.zip)'}
            </button>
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
