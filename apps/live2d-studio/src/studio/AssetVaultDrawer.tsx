import React, { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Download,
  FolderOpen,
  Pencil,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AvatarModel, HistoryRecordMeta } from '@mixel/live2d-engine';
import { BUILTIN_PRESET_MODELS } from '../data/builtinModels';
import type { StudioStrings } from '../i18n/translations';

interface AssetVaultDrawerProps {
  t: StudioStrings;
  open: boolean;
  activeModelId: string;
  history: HistoryRecordMeta[];
  onClose: () => void;
  onSelectPreset: (model: AvatarModel) => void;
  onSelectHistory: (id: string) => void;
  onRenameHistory: (id: string, name: string) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onImportRigFile: (file: File) => void;
  onExportBackup: () => void;
}

export const AssetVaultDrawer: React.FC<AssetVaultDrawerProps> = ({
  t,
  open,
  activeModelId,
  history,
  onClose,
  onSelectPreset,
  onSelectHistory,
  onRenameHistory,
  onDeleteHistory,
  onClearHistory,
  onImportRigFile,
  onExportBackup,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) onRenameHistory(id, trimmed);
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mx-glass-dense w-full max-w-md h-full flex flex-col border-l border-[var(--mx-border-strong)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--mx-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Archive className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--mx-text)]">{t.vaultTitle}</h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">{t.vaultSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)] cursor-pointer"
            aria-label={t.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
          {/* Official Built-in Demos */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--mx-text-muted)] uppercase tracking-wider">
                {t.vaultOfficialSection}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {BUILTIN_PRESET_MODELS.map((preset) => {
                const isActive = preset.id === activeModelId;
                const copy = t.builtinModels[preset.id];
                const displayName = copy?.name || preset.name;
                const displaySub = copy?.subtitle || preset.subtitle;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      onClose();
                    }}
                    className={`w-full text-left rounded-xl p-2.5 border flex items-center gap-3 transition cursor-pointer ${
                      isActive
                        ? 'mx-chip-active'
                        : 'bg-[var(--mx-surface-raised)] border-[var(--mx-border)] hover:border-[var(--mx-border-strong)]'
                    }`}
                  >
                    <img
                      src={preset.sourceImageUrl}
                      alt={displayName}
                      className="w-12 h-14 object-cover rounded-lg checker-thumb shrink-0 border border-[var(--mx-border)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--mx-text)] truncate">
                          {displayName}
                        </span>
                        <Sparkles className="w-3 h-3 text-[var(--mx-champagne)] shrink-0" />
                      </div>
                      <p className="text-[10px] text-[var(--mx-text-muted)] line-clamp-2 mt-0.5">
                        {displaySub}
                      </p>
                      <div className="text-[10px] font-mono-num text-[var(--mx-text-faint)] mt-1">
                        {preset.parts.length} {t.layersUnit} · {preset.width}×{preset.height}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Local Saved Models */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--mx-text-muted)] uppercase tracking-wider">
                {t.vaultLocalSection} ({history.length})
              </span>
              {history.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="text-[11px] text-[var(--mx-champagne)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>{t.vaultExportBackup}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                  >
                    {t.vaultClearAll}
                  </button>
                </div>
              )}
            </div>

            {history.length === 0 ? (
              <div className="rounded-xl p-5 border border-dashed border-[var(--mx-border)] text-center text-xs text-[var(--mx-text-muted)]">
                {t.vaultEmptyHint}
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((item) => {
                  const isActive = item.id === activeModelId;
                  const isEditing = editingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl p-2.5 border flex items-center gap-3 transition ${
                        isActive
                          ? 'mx-chip-active'
                          : 'bg-[var(--mx-surface-raised)] border-[var(--mx-border)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectHistory(item.id);
                          onClose();
                        }}
                        className="shrink-0 cursor-pointer"
                      >
                        <img
                          src={item.thumbnailUrl}
                          alt={item.name}
                          className="w-12 h-14 object-cover rounded-lg checker-thumb border border-[var(--mx-border)]"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(item.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="w-full rounded px-2 py-0.5 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-champagne)] text-[var(--mx-text)]"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(item.id)}
                              className="p-1 text-emerald-400 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectHistory(item.id);
                              onClose();
                            }}
                            className="text-left block w-full cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[var(--mx-text)] truncate">
                              {item.name}
                            </div>
                            <div className="text-[10px] font-mono-num text-[var(--mx-text-muted)] mt-0.5">
                              {item.partCount} {t.layersUnit} · {new Date(item.updatedAt).toLocaleDateString()}
                            </div>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingName(item.name);
                          }}
                          className="p-1.5 rounded-lg text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)] cursor-pointer"
                          title={t.vaultRenameTitle}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHistory(item.id)}
                          className="p-1.5 rounded-lg text-[var(--mx-text-muted)] hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                          title={t.vaultDeleteTitle}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Import External / Third-Party Rig Archives */}
          <section className="space-y-2 pt-2 border-t border-[var(--mx-border)]">
            <span className="text-[11px] font-medium text-[var(--mx-text-muted)] uppercase tracking-wider">
              {t.vaultImportSection}
            </span>
            <input
              ref={importRef}
              type="file"
              accept=".zip,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportRigFile(f);
                  onClose();
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="w-full rounded-xl p-3.5 border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)] hover:border-[var(--mx-champagne)] flex items-center justify-center gap-2 text-xs text-[var(--mx-text)] transition cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[var(--mx-champagne)]" />
              <span>{t.vaultImportBtn}</span>
            </button>
            <p className="text-[10px] text-[var(--mx-text-faint)] leading-relaxed flex items-start gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{t.vaultImportNote}</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
