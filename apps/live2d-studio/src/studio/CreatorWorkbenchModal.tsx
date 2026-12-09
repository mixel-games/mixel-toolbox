import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Cpu,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  type AvatarModel,
  type DecomposeProgressEvent,
  type RigPart,
} from '@mixel/live2d-engine';
import {
  computeNearestAspectRatio,
  localSmartDecompose,
} from '@mixel/live2d-creator';
import {
  decomposeCharacterStreamApi,
  generateCharacterApi,
  getHostBridge,
  getStoredApiConfig,
  isHostedCreditsConnected,
  MIXEL_CREDITS_ESTIMATES,
  PROVIDER_CATALOG,
} from '../services/api';

interface CreatorWorkbenchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenProviderSettings: () => void;
  onModelCreated: (model: AvatarModel) => void;
  initialImageUrl?: string | null;
}

const STYLE_CHIPS = [
  {
    label: '赛博银发看板娘',
    prompt:
      '银紫渐变长双马尾二次元少女，蓝紫宝石大眼，学院机能短夹克配发光折纸挂饰，纯白背景正面居中站姿',
  },
  {
    label: '暗夜哥特蔷薇御姐',
    prompt:
      '暗红长直发哥特御姐，酒红瞳孔，丝绒蕾丝露肩束腰礼服，银十字锁骨链，精致日系赛璐璐插画正面居中',
  },
  {
    label: '绯樱和风巫女',
    prompt:
      '黑长直姬发式和风少女，琥珀金眼眸，赤金刺绣露肩振袖，发间彼岸花发钗，日系高端手办质感正面立绘',
  },
  {
    label: '星海精灵魔法师',
    prompt:
      '浅金波浪卷发精灵少女，碧蓝星光眼眸，白金圣女轻纱礼服与星辰发冠，清透日系二次元立绘正面居中',
  },
];

export const CreatorWorkbenchModal: React.FC<CreatorWorkbenchModalProps> = ({
  open,
  onClose,
  onOpenProviderSettings,
  onModelCreated,
  initialImageUrl,
}) => {
  const [sourceTab, setSourceTab] = useState<'upload' | 'generate'>('upload');
  const [prompt, setPrompt] = useState(STYLE_CHIPS[0].prompt);
  const [aspectRatio, setAspectRatio] = useState<'3:4' | '2:3' | '1:1'>('3:4');
  const [imageSize, setImageSize] = useState<'1K' | '2K'>('1K');
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(initialImageUrl || null);
  const [charName, setCharName] = useState('原创 Live2D 角色');
  const [rigMode, setRigMode] = useState<'local' | 'fast-ai' | 'pro-ai'>('local');
  const [removeBgFirst, setRemoveBgFirst] = useState(false);

  const [generatingArt, setGeneratingArt] = useState(false);
  const [decomposing, setDecomposing] = useState(false);
  const [progress, setProgress] = useState<{ step: number; total: number; message: string } | null>(null);
  const [previewParts, setPreviewParts] = useState<RigPart[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && initialImageUrl) {
      setSourceImageUrl(initialImageUrl);
      setSourceTab('upload');
    }
    if (!open) {
      abortRef.current?.abort();
    }
  }, [open, initialImageUrl]);

  if (!open) return null;

  const cfg = getStoredApiConfig();
  const providerMeta = PROVIDER_CATALOG[cfg.provider];
  const hostedReady = isHostedCreditsConnected();
  const host = getHostBridge();
  const hasRemoteReady =
    cfg.provider === 'mixel-credits' ? hostedReady : Boolean(cfg.apiKey.trim());

  const handleUploadFile = (file: File) => {
    setError(null);
    const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 28);
    if (baseName) setCharName(baseName);
    const reader = new FileReader();
    reader.onload = () => {
      setSourceImageUrl(String(reader.result));
      setPreviewParts([]);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateArt = async () => {
    if (!prompt.trim()) return;
    setError(null);
    setGeneratingArt(true);
    try {
      const res = await generateCharacterApi({
        prompt: prompt.trim(),
        aspectRatio,
        imageSize,
      });
      setSourceImageUrl(res.imageUrl);
      setPreviewParts([]);
    } catch (err: any) {
      setError(err?.message || 'AI 生图失败，请检查通道与积分配置');
    } finally {
      setGeneratingArt(false);
    }
  };

  const handleRunDecompose = async () => {
    if (!sourceImageUrl) {
      setError('请先上传角色立绘，或用左侧 AI 生成一张正面角色立绘。');
      return;
    }

    setError(null);
    setDecomposing(true);
    setPreviewParts([]);

    try {
      // 1) Zero-Key / Zero-Credit Instant Local Decomposer
      if (rigMode === 'local') {
        setProgress({ step: 1, total: 2, message: '本地零成本视觉引擎正在切分头部、五官与身体轮廓...' });
        const model = await localSmartDecompose(sourceImageUrl, charName.trim() || '本地快拆角色');
        model.tier = 'quick';
        model.subtitle = `${model.parts.length}层零成本本地快拆 · 实时 2.5D 物理`;
        setProgress({ step: 2, total: 2, message: `已完成 ${model.parts.length} 层本地拆件！` });
        onModelCreated(model);
        onClose();
        return;
      }

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('无法读取源图像尺寸'));
        el.src = sourceImageUrl;
      });
      const w = img.naturalWidth || 864;
      const h = img.naturalHeight || 1152;

      // 2) Cloud AI Decomposition (Mixel Credits Gateway or OpenRouter/Google BYOK)
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const detectedRatio = computeNearestAspectRatio(w, h);
      const apiMode = rigMode === 'fast-ai' ? 'native-layered' : 'full-parts';

      setProgress({
        step: 0,
        total: apiMode === 'native-layered' ? 7 : 13,
        message: '正在连接 AI 拆层管线...',
      });

      const res = await decomposeCharacterStreamApi(
        {
          imageUrl: sourceImageUrl,
          mode: apiMode,
          imageSize,
          removeBgFirst,
          aspectRatio: detectedRatio,
        },
        (ev: DecomposeProgressEvent & { parts?: RigPart[] }) => {
          setProgress({
            step: ev.step || 0,
            total: ev.totalSteps || (apiMode === 'native-layered' ? 7 : 13),
            message: ev.message || '处理中...',
          });
          if (ev.part) {
            setPreviewParts((prev) => [...prev, ev.part!]);
          }
        },
        ctrl.signal
      );

      const model: AvatarModel = {
        id: `mixel_ai_${Date.now().toString(36)}`,
        name: charName.trim() || 'AI 精雕角色',
        subtitle: `${res.parts.length}层 AI 拆件 · ${providerMeta.shortLabel}`,
        sourceImageUrl: res.cleanSourceUrl || sourceImageUrl,
        width: w,
        height: h,
        tier: rigMode === 'pro-ai' ? 'pro' : 'standard',
        createdWith: 'nano-banana-3',
        createdAt: Date.now(),
        landmarks: res.landmarks,
        parts: res.parts,
      };
      onModelCreated(model);
      onClose();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || '拆层失败，请重试或切换为「本地零成本快拆」');
      }
    } finally {
      setDecomposing(false);
      abortRef.current = null;
    }
  };

  const activeCostLabel =
    rigMode === 'local'
      ? '免费 · 0 积分'
      : cfg.provider === 'mixel-credits'
      ? `约 ${
          (rigMode === 'fast-ai'
            ? MIXEL_CREDITS_ESTIMATES.decomposeFast
            : MIXEL_CREDITS_ESTIMATES.decomposePro) +
          (removeBgFirst ? MIXEL_CREDITS_ESTIMATES.removeBackground : 0)
        } 积分`
      : `${providerMeta.shortLabel} BYOK`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-5">
      <div className="mx-glass-dense w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[var(--mx-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--mx-text)]">
                Mixel Live2D 角色工坊
              </h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">
                单张静态立绘或提示词，一键拆解为支持帘幕眨眼、果冻眼与 2.5D 物理的可动模型
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenProviderSettings}
              className="px-2.5 py-1.5 rounded-lg mx-btn-ghost text-[11px] font-medium inline-flex items-center gap-1.5"
            >
              {cfg.provider === 'mixel-credits' ? (
                <Coins className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
              )}
              <span>
                {cfg.provider === 'mixel-credits'
                  ? hostedReady && host?.user
                    ? `Mixel 积分 · ${host.user.aiCreditsBalance}`
                    : 'Mixel 积分（未挂载）'
                  : hasRemoteReady
                  ? `${providerMeta.shortLabel} 已就绪`
                  : '配置 AI 通道'}
              </span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)]"
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split Workbench Body */}
        <div className="flex-1 overflow-y-auto studio-scroll grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--mx-border)]">
          {/* Left Column: Source Input */}
          <div className="lg:col-span-5 p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)]">
              <button
                type="button"
                onClick={() => setSourceTab('upload')}
                className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition ${
                  sourceTab === 'upload'
                    ? 'mx-btn-pearl'
                    : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>上传本地立绘</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('generate')}
                className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition ${
                  sourceTab === 'generate'
                    ? 'mx-btn-pearl'
                    : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI 文生立绘</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--mx-text-muted)]">角色名称</label>
              <input
                type="text"
                value={charName}
                onChange={(e) => setCharName(e.target.value)}
                placeholder="给新角色起个名字..."
                className="w-full rounded-xl px-3 py-2 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
              />
            </div>

            {sourceTab === 'upload' ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f && f.type.startsWith('image/')) handleUploadFile(f);
                }}
                className="rounded-2xl border border-dashed border-[var(--mx-border-strong)] bg-[var(--mx-bg-soft)]/70 hover:border-[var(--mx-champagne)] p-6 text-center cursor-pointer transition space-y-2.5"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadFile(f);
                  }}
                />
                <div className="w-11 h-11 mx-auto rounded-2xl bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] flex items-center justify-center text-[var(--mx-champagne)]">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-[var(--mx-text)]">
                  点击或拖拽 PNG / WebP / JPG 立绘到这里
                </div>
                <p className="text-[11px] text-[var(--mx-text-muted)] leading-relaxed">
                  推荐正面居中、平视镜头、纯色或透明背景的二次元角色立绘，拆层精度最高。
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setPrompt(chip.prompt);
                        setCharName(chip.label);
                      }}
                      className="px-2.5 py-1 rounded-full text-[10px] bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:text-[var(--mx-champagne)] hover:border-[rgba(228,207,169,0.4)] transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="描述发型、瞳色、服装风格、配件..."
                  className="w-full rounded-xl p-3 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)] resize-none leading-relaxed"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] text-[var(--mx-text-muted)]">画幅比例</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['3:4', '2:3', '1:1'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAspectRatio(r)}
                          className={`py-1.5 rounded-lg text-[11px] font-mono-num border ${
                            aspectRatio === r
                              ? 'mx-chip-active'
                              : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-[var(--mx-text-muted)]">分辨率</span>
                    <div className="grid grid-cols-2 gap-1">
                      {(['1K', '2K'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setImageSize(sz)}
                          className={`py-1.5 rounded-lg text-[11px] font-mono-num border ${
                            imageSize === sz
                              ? 'mx-chip-active'
                              : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateArt}
                  disabled={generatingArt || !hasRemoteReady}
                  className="w-full py-2.5 rounded-xl mx-btn-pearl text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45"
                >
                  {generatingArt ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {generatingArt
                      ? '正在生成正面标准立绘...'
                      : cfg.provider === 'mixel-credits'
                      ? `AI 生成立绘（约 ${MIXEL_CREDITS_ESTIMATES.generateCharacter} 积分）`
                      : `使用 ${providerMeta.shortLabel} 生成立绘`}
                  </span>
                </button>
                {!hasRemoteReady && (
                  <p className="text-[11px] text-[var(--mx-champagne)]">
                    需先点击右上角「配置 AI 通道」接入 OpenRouter / Google Key，或在 mixel.games/tools 登录使用积分。
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Preview & Rigging Pipeline */}
          <div className="lg:col-span-7 p-5 flex flex-col gap-4">
            {/* Live Preview Canvas */}
            <div className="relative rounded-2xl border border-[var(--mx-border)] checker-thumb h-56 sm:h-64 flex items-center justify-center overflow-hidden">
              {sourceImageUrl ? (
                <img
                  src={sourceImageUrl}
                  alt="角色源图预览"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-center space-y-1.5 px-6">
                  <Layers className="w-7 h-7 mx-auto text-[var(--mx-text-faint)]" />
                  <div className="text-xs text-[var(--mx-text-muted)]">
                    上传或生成角色立绘后，将在此显示实时预览与拆层结果
                  </div>
                </div>
              )}
              {decomposing && progress && (
                <div className="absolute inset-0 bg-black/72 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-3">
                  <Loader2 className="w-7 h-7 animate-spin text-[var(--mx-champagne)]" />
                  <div className="text-xs font-medium text-white">{progress.message}</div>
                  <div className="w-full max-w-xs h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[var(--mx-champagne)] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round(((progress.step || 0) / Math.max(1, progress.total)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Extracted Parts Strip */}
            {previewParts.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1 studio-scroll">
                {previewParts.map((p) => (
                  <div
                    key={p.id}
                    className="shrink-0 w-14 rounded-lg border border-[var(--mx-border)] bg-[var(--mx-bg-soft)] p-1 text-center"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-12 h-12 object-contain mx-auto checker-thumb rounded"
                    />
                    <div className="text-[9px] text-[var(--mx-text-muted)] truncate mt-0.5">
                      {p.name}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 3-Tier Decomposition Strategy Cards */}
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[var(--mx-text-muted)]">
                选择 Live2D 拆层档位
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'local' as const,
                    icon: Cpu,
                    title: '零成本本地快拆',
                    badge: '免 Key · 0 积分',
                    desc: '纯前端浏览器即时切分，立即可动体验物理与转头',
                  },
                  {
                    id: 'fast-ai' as const,
                    icon: Zap,
                    title: 'AI 极速 6 层',
                    badge: `约 ${MIXEL_CREDITS_ESTIMATES.decomposeFast} 积分`,
                    desc: '前发/后发/素脸/闭眼/开口/身体 6 层完整联动',
                  },
                  {
                    id: 'pro-ai' as const,
                    icon: Sparkles,
                    title: 'AI 精雕 12 层',
                    badge: `约 ${MIXEL_CREDITS_ESTIMATES.decomposePro} 积分`,
                    desc: '独立左右眼白 Stencil + 刚性果冻虹膜 + 透眉',
                  },
                ].map((tier) => {
                  const Icon = tier.icon;
                  const active = rigMode === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setRigMode(tier.id)}
                      className={`text-left rounded-xl p-3 border transition ${
                        active
                          ? 'mx-chip-active'
                          : 'bg-[var(--mx-surface-raised)] border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Icon className="w-3.5 h-3.5 text-[var(--mx-champagne)]" />
                        <span className="text-[9px] font-mono-num px-1.5 py-0.5 rounded bg-black/15">
                          {tier.badge}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[var(--mx-text)] mt-1.5">
                        {tier.title}
                      </div>
                      <p className="text-[10px] mt-1 opacity-80 leading-relaxed">{tier.desc}</p>
                    </button>
                  );
                })}
              </div>

              {rigMode !== 'local' && (
                <label className="flex items-center gap-2 text-[11px] text-[var(--mx-text-muted)] pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={removeBgFirst}
                    onChange={(e) => setRemoveBgFirst(e.target.checked)}
                    className="rounded"
                  />
                  <span>若原图带复杂背景，先用 AI 隔离透明背景（+{MIXEL_CREDITS_ESTIMATES.removeBackground} 积分）</span>
                </label>
              )}
            </div>

            {error && (
              <div className="rounded-xl px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="mt-auto flex items-center justify-between gap-3 pt-2 border-t border-[var(--mx-border)]">
              <div className="text-[11px] text-[var(--mx-text-muted)]">
                预计通道：<span className="font-semibold text-[var(--mx-champagne)]">{activeCostLabel}</span>
              </div>
              <button
                type="button"
                onClick={handleRunDecompose}
                disabled={decomposing || !sourceImageUrl || (rigMode !== 'local' && !hasRemoteReady)}
                className="px-5 py-2.5 rounded-xl mx-btn-pearl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-45"
              >
                {decomposing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Layers className="w-4 h-4" />
                )}
                <span>{decomposing ? '正在拆解组装...' : '开始拆层并载入舞台'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
