/**
 * Mixel Live2D Studio — Dual-Channel Provider & Hosted Credits Client
 *
 * Open Core Architecture:
 * - Hosted inside `mixel.games/tools`: connects via `MixelToolboxHostBridge` to Mixel's
 *   server-side OpenRouter + `credit-wallet.ts` gateway (zero API key in browser).
 * - Standalone Open Source / BYOK: OpenRouter (first-class), Google AI Studio, or any
 *   C-08 validated custom HTTPS OpenAI-compatible relay. Keys default to `sessionStorage`.
 */

import type { AvatarLandmarks, DecomposeProgressEvent, PartRole, RectNorm, RigPart } from '@mixel/live2d-engine';
import {
  DEFAULT_GOOGLE_BASE_URL,
  DEFAULT_MODELS,
  DEFAULT_OPENROUTER_BASE_URL,
  MIXEL_CREDITS_ESTIMATES,
  type CreatorProviderMode,
} from '@mixel/live2d-creator';

export { MIXEL_CREDITS_ESTIMATES, type CreatorProviderMode };

export interface MixelToolboxHostBridge {
  /** 'embedded' hides standalone marketing chrome and inherits Mixel site header/theme */
  mode?: 'standalone' | 'embedded';
  /** Active host locale tag, e.g. 'en', 'zh-cn', 'ja' */
  locale?: string;
  /** Base path of Mixel server-side OpenRouter credits gateway, e.g. '/api/toolbox/live2d' */
  creditsGatewayUrl?: string;
  /** Signed-in Mixel user display info */
  user?: {
    id: string;
    displayName?: string;
    aiCreditsBalance: number;
  } | null;
  /** Optional auth headers provider for Mixel hosted requests */
  getAuthHeaders?: () => Promise<Record<string, string>> | Record<string, string>;
  /** Callback to open Mixel's AI credits top-up / login modal */
  onOpenTopUp?: () => void;
  /** Callback when Mixel backend returns an updated credit balance */
  onBalanceChange?: (nextBalance: number) => void;
}

declare global {
  interface Window {
    __MIXEL_TOOLBOX_HOST__?: MixelToolboxHostBridge;
  }
}

export function getHostBridge(): MixelToolboxHostBridge | null {
  if (typeof window === 'undefined') return null;
  return window.__MIXEL_TOOLBOX_HOST__ || null;
}

export function isHostedCreditsConnected(): boolean {
  const host = getHostBridge();
  return Boolean(host?.creditsGatewayUrl);
}

let hostBridgeInitialized = false;
export function initHostBridgeListener(): void {
  if (hostBridgeInitialized || typeof window === 'undefined') return;
  hostBridgeInitialized = true;

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object' || msg.type !== 'mixel:host-sync') return;
    const payload = msg.payload || {};
    const prev = window.__MIXEL_TOOLBOX_HOST__ || {};
    window.__MIXEL_TOOLBOX_HOST__ = {
      ...prev,
      mode: payload.mode ?? prev.mode ?? 'embedded',
      locale: typeof payload.locale === 'string' ? payload.locale : prev.locale,
      creditsGatewayUrl: payload.creditsGatewayUrl ?? prev.creditsGatewayUrl ?? '/backend/api/toolbox/live2d',
      user: payload.user !== undefined ? payload.user : prev.user,
      onOpenTopUp: () => {
        window.parent.postMessage({ type: 'mixel:open-topup' }, window.location.origin);
      },
      onBalanceChange: (nextBalance: number) => {
        if (window.__MIXEL_TOOLBOX_HOST__?.user) {
          window.__MIXEL_TOOLBOX_HOST__.user.aiCreditsBalance = nextBalance;
        }
        window.parent.postMessage({ type: 'mixel:balance-changed', aiCreditsBalance: nextBalance }, window.location.origin);
        window.dispatchEvent(new CustomEvent('mixel:host-updated'));
      },
    };
    if (payload.theme === 'light' || payload.theme === 'dark') {
      document.documentElement.classList.toggle('dark', payload.theme === 'dark');
    }
    // If hosted with a signed-in user and no explicit BYOK key stored yet, default cleanly to Mixel Credits channel
    try {
      const current = getStoredApiProfiles();
      const hasAnyByokKey = Boolean(
        current.openrouter.apiKey.trim() || current.google.apiKey.trim() || current.custom.apiKey.trim()
      );
      if (window.__MIXEL_TOOLBOX_HOST__.creditsGatewayUrl && !hasAnyByokKey && current.activeProvider !== 'mixel-credits') {
        setStoredApiProfiles({ ...current, activeProvider: 'mixel-credits' });
      }
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('mixel:host-updated'));
  });

  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'mixel:host-ready' }, window.location.origin);
  }
}

export interface ApiConnectionConfig {
  provider: CreatorProviderMode;
  apiKey: string;
  baseUrl: string;
  imageModel: string;
  visionModel: string;
}

export interface StoredApiProfiles {
  activeProvider: CreatorProviderMode;
  openrouter: {
    apiKey: string;
    imageModel: string;
    visionModel: string;
  };
  google: {
    apiKey: string;
    imageModel: string;
    visionModel: string;
  };
  custom: {
    apiKey: string;
    baseUrl: string;
    imageModel: string;
    visionModel: string;
  };
}

export const OPENROUTER_IMAGE_MODELS = [
  { id: 'google/gemini-nano-banana-3', label: 'Nano Banana 3 (Flagship · Recommended)' },
  { id: 'google/gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image (Fast)' },
  { id: 'google/gemini-3-pro-image-preview', label: 'Gemini 3 Pro Image (High Detail)' },
];

export const OPENROUTER_VISION_MODELS = [
  { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended · Accurate)' },
  { id: 'google/gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
];

export const PROVIDER_CATALOG: Record<
  CreatorProviderMode,
  {
    label: string;
    shortLabel: string;
    badge: string;
    baseUrl: string;
    keyUrl: string;
    keyUrlLabel: string;
    keyPlaceholder: string;
    desc: string;
  }
> = {
  'mixel-credits': {
    label: 'Mixel AI Credits Channel',
    shortLabel: 'Mixel Credits',
    badge: 'Keyless',
    baseUrl: '/api/toolbox/live2d',
    keyUrl: 'https://mixel.games/tools',
    keyUrlLabel: 'Open mixel.games/tools',
    keyPlaceholder: '',
    desc: 'Use your Mixel AI Credits through our server-side OpenRouter gateway — zero browser keys, automatic refund on failure.',
  },
  openrouter: {
    label: 'OpenRouter (BYOK)',
    shortLabel: 'OpenRouter',
    badge: 'Recommended',
    baseUrl: DEFAULT_OPENROUTER_BASE_URL,
    keyUrl: 'https://openrouter.ai/keys',
    keyUrlLabel: 'Get OpenRouter Key',
    keyPlaceholder: 'sk-or-v1-...',
    desc: 'One OpenRouter API key powers both Gemini image decomposition and vision landmark detection with zero middleman markup.',
  },
  google: {
    label: 'Google AI Studio (Direct Gemini)',
    shortLabel: 'Google AI',
    badge: 'Direct',
    baseUrl: DEFAULT_GOOGLE_BASE_URL,
    keyUrl: 'https://aistudio.google.com/apikey',
    keyUrlLabel: 'Get Google AI Key',
    keyPlaceholder: 'AIzaSy...',
    desc: 'Connect directly to Google Gemini endpoints using your own Google AI Studio quota.',
  },
  custom: {
    label: 'Custom HTTPS Endpoint',
    shortLabel: 'Custom API',
    badge: 'OpenAI API',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyUrl: '',
    keyUrlLabel: '',
    keyPlaceholder: 'sk-...',
    desc: 'Connect any OpenAI-compatible multimodal HTTPS relay with built-in C-08 SSRF protection.',
  },
};

const PROFILES_STORAGE = 'mixel_live2d_provider_profiles_v2';
const STORAGE_SCOPE_KEY = 'mixel_live2d_key_scope_v2';

export type KeyStorageScope = 'session' | 'local';

export function getKeyStorageScope(): KeyStorageScope {
  try {
    return localStorage.getItem(STORAGE_SCOPE_KEY) === 'local' ? 'local' : 'session';
  } catch {
    return 'session';
  }
}

export function setKeyStorageScope(scope: KeyStorageScope): void {
  try {
    localStorage.setItem(STORAGE_SCOPE_KEY, scope);
    if (scope === 'session') {
      localStorage.removeItem(PROFILES_STORAGE);
    }
  } catch {
    // ignore
  }
}

export function getDefaultProfiles(): StoredApiProfiles {
  return {
    activeProvider: isHostedCreditsConnected() ? 'mixel-credits' : 'openrouter',
    openrouter: {
      apiKey: '',
      imageModel: DEFAULT_MODELS.openrouter.imageModel,
      visionModel: DEFAULT_MODELS.openrouter.visionModel,
    },
    google: {
      apiKey: '',
      imageModel: DEFAULT_MODELS.google.imageModel,
      visionModel: DEFAULT_MODELS.google.visionModel,
    },
    custom: {
      apiKey: '',
      baseUrl: DEFAULT_OPENROUTER_BASE_URL,
      imageModel: DEFAULT_MODELS.custom.imageModel,
      visionModel: DEFAULT_MODELS.custom.visionModel,
    },
  };
}

export function getStoredApiProfiles(): StoredApiProfiles {
  const defaults = getDefaultProfiles();
  try {
    const raw = sessionStorage.getItem(PROFILES_STORAGE) || localStorage.getItem(PROFILES_STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validProviders: CreatorProviderMode[] = ['mixel-credits', 'openrouter', 'google', 'custom'];
      const activeProvider: CreatorProviderMode = validProviders.includes(parsed?.activeProvider)
        ? parsed.activeProvider
        : defaults.activeProvider;
      return {
        activeProvider,
        openrouter: {
          apiKey: typeof parsed?.openrouter?.apiKey === 'string' ? parsed.openrouter.apiKey : '',
          imageModel: parsed?.openrouter?.imageModel?.trim() || defaults.openrouter.imageModel,
          visionModel: parsed?.openrouter?.visionModel?.trim() || defaults.openrouter.visionModel,
        },
        google: {
          apiKey: typeof parsed?.google?.apiKey === 'string' ? parsed.google.apiKey : '',
          imageModel: parsed?.google?.imageModel?.trim() || defaults.google.imageModel,
          visionModel: parsed?.google?.visionModel?.trim() || defaults.google.visionModel,
        },
        custom: {
          apiKey: typeof parsed?.custom?.apiKey === 'string' ? parsed.custom.apiKey : '',
          baseUrl: parsed?.custom?.baseUrl?.trim() || defaults.custom.baseUrl,
          imageModel: parsed?.custom?.imageModel?.trim() || defaults.custom.imageModel,
          visionModel: parsed?.custom?.visionModel?.trim() || defaults.custom.visionModel,
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return defaults;
}

export function setStoredApiProfiles(profiles: StoredApiProfiles): void {
  try {
    const defaults = getDefaultProfiles();
    const cleaned: StoredApiProfiles = {
      activeProvider: profiles.activeProvider,
      openrouter: {
        apiKey: profiles.openrouter.apiKey.trim(),
        imageModel: profiles.openrouter.imageModel.trim() || defaults.openrouter.imageModel,
        visionModel: profiles.openrouter.visionModel.trim() || defaults.openrouter.visionModel,
      },
      google: {
        apiKey: profiles.google.apiKey.trim(),
        imageModel: profiles.google.imageModel.trim() || defaults.google.imageModel,
        visionModel: profiles.google.visionModel.trim() || defaults.google.visionModel,
      },
      custom: {
        apiKey: profiles.custom.apiKey.trim(),
        baseUrl: profiles.custom.baseUrl.trim() || defaults.custom.baseUrl,
        imageModel: profiles.custom.imageModel.trim() || defaults.custom.imageModel,
        visionModel: profiles.custom.visionModel.trim() || defaults.custom.visionModel,
      },
    };
    const scope = getKeyStorageScope();
    sessionStorage.setItem(PROFILES_STORAGE, JSON.stringify(cleaned));
    if (scope === 'local') {
      localStorage.setItem(PROFILES_STORAGE, JSON.stringify(cleaned));
    } else {
      localStorage.removeItem(PROFILES_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

export function getActiveApiConfig(profiles?: StoredApiProfiles): ApiConnectionConfig {
  const p = profiles || getStoredApiProfiles();
  if (p.activeProvider === 'mixel-credits') {
    return {
      provider: 'mixel-credits',
      apiKey: '',
      baseUrl: getHostBridge()?.creditsGatewayUrl || '/api/toolbox/live2d',
      imageModel: DEFAULT_MODELS['mixel-credits'].imageModel,
      visionModel: DEFAULT_MODELS['mixel-credits'].visionModel,
    };
  }
  if (p.activeProvider === 'google') {
    return {
      provider: 'google',
      apiKey: p.google.apiKey,
      baseUrl: DEFAULT_GOOGLE_BASE_URL,
      imageModel: p.google.imageModel,
      visionModel: p.google.visionModel,
    };
  }
  if (p.activeProvider === 'custom') {
    return {
      provider: 'custom',
      apiKey: p.custom.apiKey,
      baseUrl: p.custom.baseUrl,
      imageModel: p.custom.imageModel,
      visionModel: p.custom.visionModel,
    };
  }
  return {
    provider: 'openrouter',
    apiKey: p.openrouter.apiKey,
    baseUrl: DEFAULT_OPENROUTER_BASE_URL,
    imageModel: p.openrouter.imageModel,
    visionModel: p.openrouter.visionModel,
  };
}

export function getStoredApiConfig(): ApiConnectionConfig {
  return getActiveApiConfig();
}

function resolveEndpoint(path: string, cfg: ApiConnectionConfig): string {
  if (cfg.provider === 'mixel-credits') {
    const gateway = (getHostBridge()?.creditsGatewayUrl || '/api/toolbox/live2d').replace(/\/+$/, '');
    return `${gateway}${path}`;
  }
  return `/api${path}`;
}

async function buildHeaders(override?: ApiConnectionConfig): Promise<Record<string, string>> {
  const cfg = override || getStoredApiConfig();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-provider': cfg.provider,
  };

  if (cfg.provider === 'mixel-credits') {
    const host = getHostBridge();
    if (host?.getAuthHeaders) {
      const auth = await host.getAuthHeaders();
      Object.assign(headers, auth);
    }
    return headers;
  }

  if (cfg.apiKey.trim()) headers['x-api-key'] = cfg.apiKey.trim();
  if (cfg.baseUrl.trim()) headers['x-api-base-url'] = cfg.baseUrl.trim();
  if (cfg.imageModel.trim()) headers['x-image-model'] = cfg.imageModel.trim();
  if (cfg.visionModel.trim()) headers['x-vision-model'] = cfg.visionModel.trim();
  return headers;
}

function syncHostedBalanceFromPayload(data: any): void {
  if (typeof data?.aiCreditsBalance === 'number') {
    getHostBridge()?.onBalanceChange?.(data.aiCreditsBalance);
  }
}

export interface HealthResponse {
  ok: boolean;
  hostedCreditsAvailable?: boolean;
  provider: CreatorProviderMode;
  model: string;
  visionModel: string;
  hasServerKey: boolean;
  hasKey: boolean;
}

export async function checkApiHealth(): Promise<HealthResponse> {
  const cfg = getStoredApiConfig();
  const res = await fetch(resolveEndpoint('/health', cfg), {
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
  });
  if (!res.ok) throw new Error('API service unavailable');
  return res.json();
}

export async function testConnectionApi(cfg: ApiConnectionConfig): Promise<{
  ok: boolean;
  provider: CreatorProviderMode;
  imageModel: string;
  visionModel: string;
  latencyMs: number;
  message: string;
}> {
  const res = await fetch(resolveEndpoint('/test-connection', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify({ _overrideConfig: cfg }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error?.message || data?.error || 'Connection test failed');
  }
  return data;
}

export async function generateCharacterApi(params: {
  prompt: string;
  aspectRatio?: '3:4' | '1:1' | '2:3';
  imageSize?: '1K' | '2K';
}): Promise<{ imageUrl: string; text?: string; model: string }> {
  const cfg = getStoredApiConfig();
  const res = await fetch(resolveEndpoint('/generate-character', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.error || 'Portrait generation failed');
  }
  syncHostedBalanceFromPayload(data);
  return data;
}

async function ensureImageDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Unable to read source image (${res.status})`);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to encode source image'));
    reader.readAsDataURL(blob);
  });
}

export async function removeBackgroundApi(
  payload: { imageUrl: string; imageSize?: '1K' | '2K' },
  signal?: AbortSignal
): Promise<{ imageUrl: string }> {
  const cfg = getStoredApiConfig();
  const encodedImageUrl = await ensureImageDataUrl(payload.imageUrl);
  const res = await fetch(resolveEndpoint('/remove-background', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify({ ...payload, imageUrl: encodedImageUrl }),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || data?.error || 'Background removal failed');
  syncHostedBalanceFromPayload(data);
  return data;
}

export async function detectLandmarksApi(
  payload: { imageUrl: string },
  signal?: AbortSignal
): Promise<{
  landmarks: AvatarLandmarks;
  hasTwinTails: boolean;
  hasLongBackHair: boolean;
  isFallback?: boolean;
}> {
  const cfg = getStoredApiConfig();
  const encodedImageUrl = await ensureImageDataUrl(payload.imageUrl);
  const res = await fetch(resolveEndpoint('/detect-landmarks', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify({ imageUrl: encodedImageUrl }),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || data?.error || 'Landmark detection failed');
  syncHostedBalanceFromPayload(data);
  return data;
}

export async function decomposeCharacterStreamApi(
  payload: {
    imageUrl: string;
    mode: 'native-layered' | 'full-parts';
    imageSize?: '1K' | '2K';
    removeBgFirst?: boolean;
    aspectRatio?: string;
    precomputedLandmarks?: AvatarLandmarks;
    precomputedHasTwinTails?: boolean;
    headRoi?: { imageUrl: string; roiBox: RectNorm };
  },
  onEvent: (
    ev: DecomposeProgressEvent & {
      parts?: RigPart[];
      cleanSourceUrl?: string;
      partRoiBoxes?: Record<string, RectNorm>;
    }
  ) => void,
  signal?: AbortSignal
): Promise<{
  parts: RigPart[];
  landmarks: AvatarLandmarks;
  cleanSourceUrl: string;
  partRoiBoxes?: Record<string, RectNorm>;
}> {
  const cfg = getStoredApiConfig();
  const encodedImageUrl = await ensureImageDataUrl(payload.imageUrl);
  const res = await fetch(resolveEndpoint('/decompose', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify({ ...payload, imageUrl: encodedImageUrl }),
    signal,
  });

  if (!res.ok) {
    let errMsg = 'Decomposition request failed';
    try {
      const json = await res.json();
      if (json?.error?.message) errMsg = json.error.message;
      else if (json?.error) errMsg = json.error;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('Unable to read streaming response');

  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: {
    parts: RigPart[];
    landmarks: AvatarLandmarks;
    cleanSourceUrl: string;
    partRoiBoxes?: Record<string, RectNorm>;
  } | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() || '';

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      const ev = JSON.parse(jsonStr);
      onEvent(ev);

      if (ev.stage === 'error' || ev.error) {
        throw new Error(ev.error || 'AI decomposition pipeline error');
      }
      if (ev.stage === 'complete' && ev.parts && ev.landmarks) {
        syncHostedBalanceFromPayload(ev);
        finalResult = {
          parts: ev.parts,
          landmarks: ev.landmarks,
          cleanSourceUrl: ev.cleanSourceUrl || payload.imageUrl,
          partRoiBoxes: ev.partRoiBoxes,
        };
      }
    }
  }

  if (!finalResult) {
    throw new Error('Decomposition stream ended before returning complete parts.');
  }
  return finalResult;
}

export async function regeneratePartApi(
  payload: {
    sourceImageUrl: string;
    role: PartRole;
    landmarks: AvatarLandmarks;
    customInstruction?: string;
    imageSize?: '1K' | '2K';
    aspectRatio?: string;
  },
  signal?: AbortSignal
): Promise<{ part: RigPart }> {
  const cfg = getStoredApiConfig();
  const encodedSourceUrl = await ensureImageDataUrl(payload.sourceImageUrl);
  const res = await fetch(resolveEndpoint('/regenerate-part', cfg), {
    method: 'POST',
    headers: await buildHeaders(cfg),
    credentials: cfg.provider === 'mixel-credits' ? 'include' : 'same-origin',
    body: JSON.stringify({ ...payload, sourceImageUrl: encodedSourceUrl }),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || data?.error || 'Part redraw failed');
  syncHostedBalanceFromPayload(data);
  return data;
}
