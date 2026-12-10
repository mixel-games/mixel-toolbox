import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import type { StudioStrings } from '../i18n/translations';
import {
  getActiveApiConfig,
  getHostBridge,
  getKeyStorageScope,
  getStoredApiProfiles,
  isHostedCreditsConnected,
  MIXEL_CREDITS_ESTIMATES,
  OPENROUTER_IMAGE_MODELS,
  OPENROUTER_VISION_MODELS,
  PROVIDER_CATALOG,
  setKeyStorageScope,
  setStoredApiProfiles,
  testConnectionApi,
  type CreatorProviderMode,
  type KeyStorageScope,
  type StoredApiProfiles,
} from '../services/api';

interface ProviderCreditsModalProps {
  t: StudioStrings;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

type ModalTab = 'credits' | 'byok';
type ByokProvider = 'openrouter' | 'google' | 'custom';

export const ProviderCreditsModal: React.FC<ProviderCreditsModalProps> = ({
  t,
  open,
  onClose,
  onSaved,
}) => {
  const host = getHostBridge();
  const hostedReady = isHostedCreditsConnected();

  const [profiles, setProfiles] = useState<StoredApiProfiles>(() => getStoredApiProfiles());
  const [tab, setTab] = useState<ModalTab>(() =>
    getStoredApiProfiles().activeProvider === 'mixel-credits' ? 'credits' : 'byok'
  );
  const [byokKind, setByokKind] = useState<ByokProvider>(() => {
    const p = getStoredApiProfiles().activeProvider;
    return p === 'google' || p === 'custom' ? p : 'openrouter';
  });
  const [storageScope, setStorageScope] = useState<KeyStorageScope>(() => getKeyStorageScope());
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const loaded = getStoredApiProfiles();
    setProfiles(loaded);
    setTab(loaded.activeProvider === 'mixel-credits' ? 'credits' : 'byok');
    setByokKind(
      loaded.activeProvider === 'google' || loaded.activeProvider === 'custom'
        ? loaded.activeProvider
        : 'openrouter'
    );
    setStorageScope(getKeyStorageScope());
    setTestResult(null);
  }, [open]);

  if (!open) return null;

  const activeProvider: CreatorProviderMode = tab === 'credits' ? 'mixel-credits' : byokKind;
  const catalogMeta = PROVIDER_CATALOG[activeProvider];
  const localeMeta = t.providers[activeProvider];

  const currentByokKey =
    byokKind === 'openrouter'
      ? profiles.openrouter.apiKey
      : byokKind === 'google'
      ? profiles.google.apiKey
      : profiles.custom.apiKey;

  const updateByokField = (field: 'apiKey' | 'baseUrl' | 'imageModel' | 'visionModel', val: string) => {
    setProfiles((prev) => {
      if (byokKind === 'openrouter') {
        return { ...prev, openrouter: { ...prev.openrouter, [field]: val } };
      }
      if (byokKind === 'google') {
        return { ...prev, google: { ...prev.google, [field]: val } };
      }
      return { ...prev, custom: { ...prev.custom, [field]: val } };
    });
  };

  const buildPendingProfiles = (): StoredApiProfiles => ({
    ...profiles,
    activeProvider,
  });

  const handleSave = () => {
    setKeyStorageScope(storageScope);
    setStoredApiProfiles(buildPendingProfiles());
    onSaved();
    onClose();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const cfg = getActiveApiConfig(buildPendingProfiles());
      const res = await testConnectionApi(cfg);
      setTestResult({
        ok: true,
        text: `${res.message} · ${res.latencyMs}${t.providerLatencySuffix}`,
      });
    } catch (err: any) {
      setTestResult({
        ok: false,
        text: err?.message || 'Connection test failed',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="mx-glass-dense w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--mx-border)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--mx-champagne-soft)] border border-[rgba(228,207,169,0.28)] flex items-center justify-center text-[var(--mx-champagne)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--mx-text)]">
                {t.providerTitle}
              </h2>
              <p className="text-[11px] text-[var(--mx-text-muted)]">{t.providerSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mx-text-muted)] hover:bg-[var(--mx-surface-muted)] hover:text-[var(--mx-text)] transition cursor-pointer"
            aria-label={t.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual-Channel Mode Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--mx-bg-soft)] border border-[var(--mx-border)]">
            <button
              onClick={() => {
                setTab('credits');
                setTestResult(null);
              }}
              className={`px-3 py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                tab === 'credits'
                  ? 'mx-btn-pearl shadow-sm'
                  : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>{t.providerTabCredits}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  tab === 'credits'
                    ? 'bg-black/15 text-current'
                    : 'bg-[var(--mx-champagne-soft)] text-[var(--mx-champagne)]'
                }`}
              >
                {t.providerNoKeyBadge}
              </span>
            </button>
            <button
              onClick={() => {
                setTab('byok');
                setTestResult(null);
              }}
              className={`px-3 py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                tab === 'byok'
                  ? 'mx-btn-pearl shadow-sm'
                  : 'text-[var(--mx-text-muted)] hover:text-[var(--mx-text)]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{t.providerTabByok}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  tab === 'byok'
                    ? 'bg-black/15 text-current'
                    : 'bg-[var(--mx-surface-muted)] text-[var(--mx-text-muted)]'
                }`}
              >
                OpenRouter
              </span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto studio-scroll space-y-5">
          {tab === 'credits' ? (
            <>
              <div className="rounded-xl p-4 bg-[var(--mx-surface-raised)] border border-[var(--mx-border-strong)] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--mx-text)]">
                        {t.providerGatewayTitle}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          hostedReady && host?.user
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : 'bg-[var(--mx-champagne-soft)] text-[var(--mx-champagne)] border-[rgba(228,207,169,0.3)]'
                        }`}
                      >
                        {hostedReady
                          ? host?.user
                            ? t.providerStatusConnected
                            : t.providerStatusSignIn
                          : t.providerStatusStandalone}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--mx-text-muted)] mt-1.5 leading-relaxed">
                      {localeMeta.desc}
                    </p>
                  </div>
                  {hostedReady && host?.user ? (
                    <div className="shrink-0 text-right">
                      <div className="text-[10px] text-[var(--mx-text-muted)]">{t.providerBalanceLabel}</div>
                      <div className="text-xl font-semibold font-mono-num text-[var(--mx-champagne)]">
                        {host.user.aiCreditsBalance.toLocaleString()}
                      </div>
                      {host.onOpenTopUp && (
                        <button
                          onClick={host.onOpenTopUp}
                          className="text-[11px] text-[var(--mx-champagne)] hover:underline mt-0.5 cursor-pointer"
                        >
                          {t.providerTopUpBtn}
                        </button>
                      )}
                    </div>
                  ) : hostedReady ? (
                    <button
                      type="button"
                      onClick={() => host?.onOpenTopUp?.()}
                      className="shrink-0 px-3.5 py-2 rounded-xl mx-btn-pearl text-xs font-semibold cursor-pointer"
                    >
                      {t.providerSignInBtn}
                    </button>
                  ) : (
                    <a
                      href="https://mixel.games/tools"
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 px-3 py-1.5 rounded-lg mx-btn-ghost text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <span>{t.providerVisitMixel}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {!hostedReady && (
                  <div className="rounded-lg px-3 py-2.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] text-[11px] text-[var(--mx-text-muted)] leading-relaxed">
                    {t.providerStandaloneNotice}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-medium text-[var(--mx-text-muted)] mb-2 uppercase tracking-wider">
                  {t.providerCostHeader}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: t.providerCostItems.generate, cost: MIXEL_CREDITS_ESTIMATES.generateCharacter },
                    { label: t.providerCostItems.fast, cost: MIXEL_CREDITS_ESTIMATES.decomposeFast },
                    { label: t.providerCostItems.pro, cost: MIXEL_CREDITS_ESTIMATES.decomposePro },
                    { label: t.providerCostItems.removeBg, cost: MIXEL_CREDITS_ESTIMATES.removeBackground },
                    { label: t.providerCostItems.landmarks, cost: MIXEL_CREDITS_ESTIMATES.detectLandmarks },
                    { label: t.providerCostItems.regen, cost: MIXEL_CREDITS_ESTIMATES.regeneratePart },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl px-3 py-2.5 bg-[var(--mx-surface-raised)] border border-[var(--mx-border)] flex items-center justify-between gap-2"
                    >
                      <span className="text-[11px] text-[var(--mx-text-muted)]">{item.label}</span>
                      <span className="text-xs font-semibold font-mono-num text-[var(--mx-champagne)] whitespace-nowrap">
                        {item.cost} {t.providerCreditsUnit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl px-3.5 py-2.5 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] flex items-start gap-2.5 text-[11px] text-[var(--mx-text-muted)]">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{t.providerSecurityNote}</span>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {(['openrouter', 'google', 'custom'] as ByokProvider[]).map((kind) => {
                  const info = PROVIDER_CATALOG[kind];
                  const loc = t.providers[kind];
                  const active = byokKind === kind;
                  return (
                    <button
                      key={kind}
                      onClick={() => {
                        setByokKind(kind);
                        setTestResult(null);
                      }}
                      className={`text-left rounded-xl p-3 border transition cursor-pointer ${
                        active
                          ? 'mx-chip-active'
                          : 'bg-[var(--mx-surface-raised)] border-[var(--mx-border)] text-[var(--mx-text-muted)] hover:border-[var(--mx-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[var(--mx-text)]">
                          {loc.shortLabel}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/15 text-[var(--mx-champagne)]">
                          {loc.badge}
                        </span>
                      </div>
                      <div className="text-[10px] mt-1 opacity-75 truncate">
                        {info.baseUrl.replace('https://', '')}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[var(--mx-text-muted)] leading-relaxed">{localeMeta.desc}</p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--mx-text)]">
                    {byokKind === 'openrouter'
                      ? 'OpenRouter API Key'
                      : byokKind === 'google'
                      ? 'Google AI Studio API Key'
                      : 'API Key'}
                  </label>
                  {catalogMeta.keyUrl && (
                    <a
                      href={catalogMeta.keyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[var(--mx-champagne)] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{localeMeta.keyUrlLabel}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={currentByokKey}
                    onChange={(e) => updateByokField('apiKey', e.target.value)}
                    placeholder={catalogMeta.keyPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-xs font-mono-num bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mx-text-muted)] hover:text-[var(--mx-text)] p-1 cursor-pointer"
                    aria-label="Toggle visibility"
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {byokKind === 'custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--mx-text)]">
                    {t.providerCustomBaseUrl}
                  </label>
                  <input
                    type="url"
                    value={profiles.custom.baseUrl}
                    onChange={(e) => updateByokField('baseUrl', e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full rounded-xl px-3.5 py-2.5 text-xs font-mono-num bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--mx-text)]">
                    {t.providerImageModelLabel}
                  </label>
                  {byokKind === 'openrouter' ? (
                    <select
                      value={profiles.openrouter.imageModel}
                      onChange={(e) => updateByokField('imageModel', e.target.value)}
                      className="w-full rounded-xl px-3 py-2.5 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                    >
                      {OPENROUTER_IMAGE_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={byokKind === 'google' ? profiles.google.imageModel : profiles.custom.imageModel}
                      onChange={(e) => updateByokField('imageModel', e.target.value)}
                      className="w-full rounded-xl px-3 py-2.5 text-xs font-mono-num bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                    />
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--mx-text)]">
                    {t.providerVisionModelLabel}
                  </label>
                  {byokKind === 'openrouter' ? (
                    <select
                      value={profiles.openrouter.visionModel}
                      onChange={(e) => updateByokField('visionModel', e.target.value)}
                      className="w-full rounded-xl px-3 py-2.5 text-xs bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                    >
                      {OPENROUTER_VISION_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={byokKind === 'google' ? profiles.google.visionModel : profiles.custom.visionModel}
                      onChange={(e) => updateByokField('visionModel', e.target.value)}
                      className="w-full rounded-xl px-3 py-2.5 text-xs font-mono-num bg-[var(--mx-bg-soft)] border border-[var(--mx-border-strong)] text-[var(--mx-text)] focus:outline-none focus:border-[var(--mx-champagne)]"
                    />
                  )}
                </div>
              </div>

              <div className="rounded-xl p-3 bg-[var(--mx-bg-soft)] border border-[var(--mx-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] text-[var(--mx-text-muted)]">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t.providerKeyScopeNote}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(['session', 'local'] as KeyStorageScope[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setStorageScope(sc)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition cursor-pointer ${
                        storageScope === sc
                          ? 'mx-chip-active'
                          : 'border-[var(--mx-border)] text-[var(--mx-text-muted)]'
                      }`}
                    >
                      {sc === 'session' ? t.providerScopeSession : t.providerScopeLocal}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {testResult && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border flex items-center gap-2 ${
                testResult.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{testResult.text}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--mx-border)] flex items-center justify-between gap-3 bg-[var(--mx-bg-soft)]/70">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || (tab === 'credits' && !hostedReady)}
            className="px-3.5 py-2 rounded-xl mx-btn-ghost text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wifi className="w-3.5 h-3.5" />}
            <span>{testing ? t.providerTestingBtn : t.providerTestBtn}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl mx-btn-ghost text-xs font-medium cursor-pointer"
            >
              {t.providerCancelBtn}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl mx-btn-pearl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.providerSaveBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
