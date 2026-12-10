import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PART_ROLE_META, type AvatarModel, type HistoryRecordMeta, type RigPart } from '@mixel/live2d-engine';
import { BUILTIN_PRESET_MODELS } from '../data/builtinModels';
import type { StudioStrings } from '../i18n/translations';

interface LeftLayerDockProps {
  t: StudioStrings;
  model: AvatarModel;
  historyRecords: HistoryRecordMeta[];
  loadingRecordId: string | null;
  highlightedPartId: string | null;
  soloPartId: string | null;
  hasApiKey: boolean;
  isMobileDrawer?: boolean;
  onTogglePartVisible: (partId: string) => void;
  onTogglePartSolo: (partId: string) => void;
  onChangePartOpacity: (partId: string, opacity: number) => void;
  onMovePartZ: (partId: string, dir: 'up' | 'down') => void;
  onHighlightPart: (partId: string | null) => void;
  onRegeneratePart: (part: RigPart) => Promise<void>;
  onOpenCreator: () => void;
  onSelectHistoryRecord: (id: string) => void;
  onSelectPreset: (presetId: string) => void;
  onOpenHistory: () => void;
  onQuickImport: () => void;
  onCloseDeck?: () => void;
}

export const LeftLayerDock: React.FC<LeftLayerDockProps> = ({
  t,
  model,
  historyRecords,
  loadingRecordId,
  highlightedPartId,
  soloPartId,
  hasApiKey,
  isMobileDrawer = false,
  onTogglePartVisible,
  onTogglePartSolo,
  onChangePartOpacity,
  onMovePartZ,
  onHighlightPart,
  onRegeneratePart,
  onOpenCreator,
  onSelectHistoryRecord,
  onSelectPreset,
  onOpenHistory,
  onQuickImport,
  onCloseDeck,
}) => {
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [showQuickSwitcher, setShowQuickSwitcher] = useState(false);
  const [layerQuery, setLayerQuery] = useState('');
  const [expandedOpacityId, setExpandedOpacityId] = useState<string | null>(null);
  const [lightboxPart, setLightboxPart] = useState<RigPart | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(100);

  const sortedPartsDesc = useMemo(() => {
    const q = layerQuery.trim().toLowerCase();
    return [...model.parts]
      .sort((a, b) => b.zIndex - a.zIndex)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q));
  }, [model.parts, layerQuery]);

  const visibleCount = model.parts.filter((p) => p.visible).length;
  const totalAvailableModels = historyRecords.length + BUILTIN_PRESET_MODELS.length;
  const activeModelTitle = t.builtinModels[model.id]?.name || model.name;

  const handleDownloadPart = (part: RigPart) => {
    const a = document.createElement('a');
    a.href = part.imageUrl;
    a.download = `${part.role}_${part.name}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleRegen = async (part: RigPart) => {
    if (regeneratingId) return;
    setRegeneratingId(part.id);
    try {
      await onRegeneratePart(part);
    } finally {
      setRegeneratingId(null);
    }
  };

  return (
    <>
      <aside
        className={`${
          isMobileDrawer
            ? 'w-full h-full'
            : 'w-[274px] shrink-0 h-full border-r border-[var(--mx-border)]'
        } bg-[var(--mx-surface)] flex flex-col z-20 text-[var(--mx-text)]`}
      >
        {/* Active Model Header & 1-Click Switcher */}
        <div className="p-3 border-b border-[var(--mx-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-12 rounded-lg checker-thumb border border-[var(--mx-border)] overflow-hidden shrink-0 flex items-center justify-center">
              <img
                key={model.sourceImageUrl}
                src={model.sourceImageUrl}
                alt={activeModelTitle}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12.5px] font-bold truncate" title={activeModelTitle}>
                {activeModelTitle}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[var(--mx-text-muted)]">
                <span className="font-mono-num">
                  {model.parts.length} {t.layersUnit}
                </span>
                <span>·</span>
                <span className="text-[var(--mx-champagne)] font-semibold uppercase">
                  {model.tier || 'STD'}
                </span>
              </div>
            </div>
            {onCloseDeck && !isMobileDrawer && (
              <button
                type="button"
                aria-label={t.closeLabel}
                onClick={onCloseDeck}
                className="p-1 rounded-lg text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpenCreator}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl mx-btn-pearl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.newSplitBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQuickSwitcher((v) => !v)}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                showQuickSwitcher
                  ? 'mx-chip-active'
                  : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
              }`}
            >
              <ArrowLeftRight className="w-3 h-3 shrink-0" />
              <span>
                {t.switchModelBtn} ({totalAvailableModels})
              </span>
            </button>
          </div>
        </div>

        {/* Inline Quick Avatar Switcher */}
        {showQuickSwitcher && (
          <div className="border-b border-[var(--mx-border)] bg-[var(--mx-bg-soft)] p-2.5 space-y-2">
            <div className="max-h-[210px] overflow-y-auto studio-scroll space-y-1">
              {BUILTIN_PRESET_MODELS.map((preset) => {
                const active = model.id === preset.id;
                const displayName = t.builtinModels[preset.id]?.name || preset.name;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset.id);
                      setShowQuickSwitcher(false);
                    }}
                    className={`w-full rounded-xl border p-1.5 flex items-center gap-2 text-left transition cursor-pointer ${
                      active
                        ? 'mx-chip-active'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    <div className="w-7 h-9 rounded checker-thumb border border-[var(--mx-border)] overflow-hidden shrink-0">
                      <img src={preset.sourceImageUrl} alt={displayName} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--mx-text)] truncate">{displayName}</div>
                      <div className="flex items-center gap-1 text-[9.5px] text-[var(--mx-champagne)]">
                        <Sparkles className="w-2.5 h-2.5" />
                        {t.officialDemoBadge} · {preset.parts.length} {t.layersUnit}
                      </div>
                    </div>
                    {active && (
                      <span className="rounded-md mx-btn-pearl px-1.5 py-0.5 text-[9px] font-semibold">
                        {t.activeBadge}
                      </span>
                    )}
                  </button>
                );
              })}

              {historyRecords.map((rec) => {
                const active = model.id === rec.id;
                const loading = loadingRecordId === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      onSelectHistoryRecord(rec.id);
                      setShowQuickSwitcher(false);
                    }}
                    className={`w-full rounded-xl border p-1.5 flex items-center gap-2 text-left transition cursor-pointer ${
                      active
                        ? 'mx-chip-active'
                        : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    <div className="relative w-7 h-9 rounded checker-thumb border border-[var(--mx-border)] overflow-hidden shrink-0 flex items-center justify-center">
                      {rec.thumbnailUrl ? (
                        <img src={rec.thumbnailUrl} alt={rec.name} className="w-full h-full object-contain" />
                      ) : (
                        <ImageIcon className="w-3 h-3 opacity-50" />
                      )}
                      {loading && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <Loader2 className="w-3 h-3 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-[var(--mx-text)] truncate">{rec.name}</div>
                      <div className="text-[9.5px] text-[var(--mx-text-muted)] font-mono-num">
                        {rec.partCount} {t.partsUnit}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--mx-border)]">
              <button
                type="button"
                onClick={() => {
                  setShowQuickSwitcher(false);
                  onQuickImport();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg mx-btn-ghost py-1 text-[10.5px] font-medium cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                {t.importArchiveBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickSwitcher(false);
                  onOpenHistory();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg mx-btn-ghost py-1 text-[10.5px] font-medium cursor-pointer"
              >
                <History className="w-3 h-3" />
                {t.assetVaultBtn}
              </button>
            </div>
          </div>
        )}

        {/* Layer Stack Subheader & Search */}
        <div className="px-3 py-2 border-b border-[var(--mx-border)] space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-[var(--mx-champagne)] shrink-0" />
              <span className="text-[11px] font-semibold truncate">{t.layersTitle}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {soloPartId && (
                <button
                  type="button"
                  onClick={() => onTogglePartSolo(soloPartId)}
                  className="rounded-md mx-chip-cyan border px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer"
                >
                  {t.exitSolo}
                </button>
              )}
              <span className="text-[10px] text-[var(--mx-text-muted)] font-mono-num">
                {visibleCount}/{model.parts.length}
              </span>
            </div>
          </div>
          <div className="relative">
            <Search className="w-3 h-3 text-[var(--mx-text-faint)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={layerQuery}
              onChange={(e) => setLayerQuery(e.target.value)}
              placeholder={t.layersSearchPlaceholder}
              className="w-full rounded-lg bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] pl-7 pr-2 py-1 text-[11px] text-[var(--mx-text)] placeholder:text-[var(--mx-text-faint)] focus:outline-none focus:border-[var(--mx-champagne)]"
            />
          </div>
        </div>

        {/* Layer Stack List */}
        <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-1.5">
          {sortedPartsDesc.map((part) => {
            const meta = PART_ROLE_META[part.role];
            const isHighlighted = highlightedPartId === part.id;
            const isSolo = soloPartId === part.id;
            const dimmedBySolo = Boolean(soloPartId && !isSolo);
            const isRegen = regeneratingId === part.id;
            const showOpacityBar = expandedOpacityId === part.id;

            return (
              <div
                key={part.id}
                onMouseEnter={() => onHighlightPart(part.id)}
                onMouseLeave={() => onHighlightPart(null)}
                className={`group relative rounded-xl border px-2 py-1.5 transition overflow-hidden ${
                  isSolo
                    ? 'mx-chip-cyan'
                    : isHighlighted
                    ? 'mx-chip-active'
                    : 'border-[var(--mx-border)] bg-[var(--mx-surface-raised)] hover:border-[var(--mx-border-strong)]'
                } ${!part.visible || dimmedBySolo ? 'opacity-45' : ''}`}
              >
                <div className="flex items-center gap-2 min-h-[38px]">
                  <button
                    type="button"
                    title={t.zoomInspectTitle}
                    onClick={() => {
                      setLightboxPart(part);
                      setLightboxZoom(150);
                    }}
                    className="w-8 h-9 rounded-md checker-thumb border border-[var(--mx-border)] overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in"
                  >
                    <img src={part.imageUrl} alt={part.name} className="w-full h-full object-contain" loading="lazy" />
                  </button>

                  <div
                    className="flex-1 min-w-0 pr-12 cursor-pointer"
                    onClick={() => setExpandedOpacityId((curr) => (curr === part.id ? null : part.id))}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: meta?.color || '#6366f1' }}
                      />
                      <span className="text-[11px] font-medium truncate">{part.name}</span>
                      {part.alignmentWarning && (
                        <span
                          title={`${t.alignmentWarningPrefix}: ${part.alignmentWarning}`}
                          className="text-amber-500 shrink-0"
                        >
                          <AlertTriangle className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[9.5px] text-[var(--mx-text-muted)] font-mono-num">
                      <span>Z{part.zIndex}</span>
                      <span>·</span>
                      <span>D{part.depth >= 0 ? `+${part.depth.toFixed(1)}` : part.depth.toFixed(1)}</span>
                      {part.opacity < 0.99 && (
                        <span className="text-[var(--mx-champagne)]">· {Math.round(part.opacity * 100)}%</span>
                      )}
                      {part.clipBy && <span className="text-[var(--mx-cyan)]">· STENCIL</span>}
                    </div>
                  </div>

                  {/* Hover Quick Actions + Solo + Visibility */}
                  <div className="absolute right-1.5 top-2 flex items-center gap-0.5 rounded-md bg-[var(--mx-surface)]/95 px-0.5 py-0.5">
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        title={t.zoomInspectTitle}
                        onClick={() => {
                          setLightboxPart(part);
                          setLightboxZoom(150);
                        }}
                        className="p-1 rounded hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                      <button
                        title={t.moveLayerUp}
                        onClick={() => onMovePartZ(part.id, 'up')}
                        className="p-1 rounded hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        title={t.moveLayerDown}
                        onClick={() => onMovePartZ(part.id, 'down')}
                        className="p-1 rounded hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {hasApiKey && (
                        <button
                          title={t.aiRegeneratePart}
                          onClick={() => handleRegen(part)}
                          disabled={Boolean(regeneratingId)}
                          className="p-1 rounded hover:bg-[var(--mx-surface-muted)] text-[var(--mx-champagne)] cursor-pointer disabled:opacity-40"
                        >
                          {isRegen ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                        </button>
                      )}
                      <button
                        title={t.downloadLayerPng}
                        onClick={() => handleDownloadPart(part)}
                        className="p-1 rounded hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      title={isSolo ? t.exitSolo : t.soloLayer}
                      onClick={() => onTogglePartSolo(part.id)}
                      className={`w-5 h-5 rounded text-[9.5px] font-bold font-mono-num flex items-center justify-center cursor-pointer transition ${
                        isSolo
                          ? 'bg-[var(--mx-cyan)] text-[#07080a]'
                          : 'text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)]'
                      }`}
                    >
                      S
                    </button>
                    <button
                      title={part.visible ? t.hideLayer : t.showLayer}
                      onClick={() => onTogglePartVisible(part.id)}
                      className="p-1 rounded hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                    >
                      {part.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
                    </button>
                  </div>
                </div>

                {/* Expandable Per-Layer Opacity Slider */}
                {showOpacityBar && (
                  <div
                    className="mt-1.5 pt-1.5 border-t border-[var(--mx-border)] flex items-center gap-2"
                    title={t.doubleClickResetHint}
                    onDoubleClick={() => onChangePartOpacity(part.id, 1)}
                  >
                    <span className="text-[9.5px] text-[var(--mx-text-muted)] shrink-0">{t.layerOpacity}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={part.opacity}
                      onChange={(e) => onChangePartOpacity(part.id, parseFloat(e.target.value))}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onChangePartOpacity(part.id, 1);
                      }}
                      className="flex-1 mx-range cursor-pointer"
                    />
                    <span className="text-[9.5px] font-mono-num text-[var(--mx-text-muted)] w-7 text-right">
                      {Math.round(part.opacity * 100)}%
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Single-Layer 50%-500% Checkerboard Lightbox Inspector */}
      {lightboxPart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setLightboxPart(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[var(--mx-border)] bg-[var(--mx-surface)] text-[var(--mx-text)] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--mx-border)]">
              <div>
                <div className="text-xs font-bold">{lightboxPart.name}</div>
                <div className="text-[10.5px] text-[var(--mx-text-muted)] font-mono-num">
                  role: {lightboxPart.role} · zIndex: {lightboxPart.zIndex} · depth: {lightboxPart.depth}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setLightboxZoom((z) => Math.max(50, z - 25))}
                  className="p-1.5 rounded-lg border border-[var(--mx-border)] hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono-num w-11 text-center">{lightboxZoom}%</span>
                <button
                  onClick={() => setLightboxZoom((z) => Math.min(500, z + 25))}
                  className="p-1.5 rounded-lg border border-[var(--mx-border)] hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDownloadPart(lightboxPart)}
                  className="inline-flex items-center gap-1 rounded-lg mx-btn-pearl px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG
                </button>
                <button
                  aria-label={t.closeLabel}
                  onClick={() => setLightboxPart(null)}
                  className="p-1.5 rounded-lg hover:bg-[var(--mx-surface-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="h-[62vh] overflow-auto checker-thumb flex items-center justify-center p-6">
              <img
                src={lightboxPart.imageUrl}
                alt={lightboxPart.name}
                style={{ width: `${lightboxZoom}%`, maxWidth: 'none' }}
                className="object-contain transition-all duration-150"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
