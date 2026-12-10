/**
 * Mixel Live2D Creator — Open Core Provider Abstraction
 *
 * Clean, zero-legacy provider layer supporting:
 * 1. `openrouter`    — First-class OpenRouter BYOK (single key for Gemini / Flux / Vision)
 * 2. `google`        — Direct Google AI Studio (Gemini API)
 * 3. `custom`        — Any C-08 validated HTTPS OpenAI-compatible relay
 * 4. `mixel-credits` — Managed gateway contract for Mixel hosted `/tools` (server-side
 *                      OpenRouter + credit-wallet debit; zero secrets or billing logic in OSS)
 */

export type CreatorProviderMode = 'mixel-credits' | 'openrouter' | 'google' | 'custom';

export interface ProviderConfig {
  provider: CreatorProviderMode;
  apiKey: string;
  baseUrl?: string;
  imageModel?: string;
  visionModel?: string;
  /** Optional custom hosted gateway endpoint (e.g. `/api/toolbox/live2d` inside mixel.games) */
  hostedGatewayUrl?: string;
}

export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_GOOGLE_BASE_URL = 'https://generativelanguage.googleapis.com';

export const DEFAULT_MODELS = {
  openrouter: {
    imageModel: 'google/gemini-nano-banana-3',
    visionModel: 'google/gemini-2.5-flash',
  },
  google: {
    imageModel: 'gemini-2.5-flash-image',
    visionModel: 'gemini-2.5-flash',
  },
  custom: {
    imageModel: 'google/gemini-nano-banana-3',
    visionModel: 'google/gemini-2.5-flash',
  },
  'mixel-credits': {
    imageModel: 'google/gemini-nano-banana-3',
    visionModel: 'google/gemini-2.5-flash',
  },
} as const;

/**
 * Display estimates for Mixel hosted AI Credits mode.
 * Authoritative reservation, debit, and failure refunds are ALWAYS enforced server-side.
 */
export const MIXEL_CREDITS_ESTIMATES = {
  generateCharacter: 12,
  removeBackground: 6,
  detectLandmarks: 2,
  decomposeFast: 36,
  decomposePro: 68,
  regeneratePart: 8,
} as const;

export interface EffectiveModels {
  provider: CreatorProviderMode;
  baseUrl: string;
  imageModel: string;
  visionModel: string;
}

export function resolveEffectiveModels(cfg: ProviderConfig): EffectiveModels {
  const provider = cfg.provider || 'openrouter';
  const preset = DEFAULT_MODELS[provider] || DEFAULT_MODELS.openrouter;
  const baseUrl =
    provider === 'google'
      ? DEFAULT_GOOGLE_BASE_URL
      : provider === 'openrouter'
      ? (cfg.baseUrl?.trim() || DEFAULT_OPENROUTER_BASE_URL).replace(/\/+$/, '')
      : (cfg.baseUrl?.trim() || DEFAULT_OPENROUTER_BASE_URL).replace(/\/+$/, '');

  return {
    provider,
    baseUrl,
    imageModel: cfg.imageModel?.trim() || preset.imageModel,
    visionModel: cfg.visionModel?.trim() || preset.visionModel,
  };
}

export function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const m = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl.trim());
  if (!m) {
    throw new Error('Invalid image format (expected data:image/...;base64,...)');
  }
  return { mimeType: m[1], base64: m[2] };
}

export function formatProviderError(err: unknown, fallback = 'AI upstream request failed'): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  // Scrub any accidentally echoed Bearer/API tokens
  const scrubbed = raw
    .replace(/sk-[a-zA-Z0-9_-]{8,}/g, 'sk-***')
    .replace(/AIza[a-zA-Z0-9_-]{12,}/g, 'AIza***');
  if (!scrubbed.trim()) return fallback;
  if (scrubbed.includes('401') || /unauthorized|invalid.*key/i.test(scrubbed)) {
    return `Authentication failed: please verify your API key and balance. (${scrubbed.slice(0, 140)})`;
  }
  if (scrubbed.includes('402') || /insufficient.*credits|quota/i.test(scrubbed)) {
    return `Insufficient balance: check your OpenRouter or Mixel AI Credits balance. (${scrubbed.slice(0, 140)})`;
  }
  if (scrubbed.includes('429') || /rate.?limit/i.test(scrubbed)) {
    return 'Rate limit reached (429). Please retry in a few seconds.';
  }
  return scrubbed.length > 260 ? `${scrubbed.slice(0, 260)}...` : scrubbed;
}

function extractImageFromOpenAICompat(payload: any): string | null {
  const choice = payload?.choices?.[0];
  const msg = choice?.message;
  if (!msg) return null;

  // 1) OpenRouter multimodal response (`message.images`)
  if (Array.isArray(msg.images)) {
    for (const item of msg.images) {
      const url = item?.image_url?.url || item?.url;
      if (typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://'))) {
        return url;
      }
      if (typeof item?.b64_json === 'string') {
        return `data:image/png;base64,${item.b64_json}`;
      }
    }
  }

  // 2) Structured content blocks
  if (Array.isArray(msg.content)) {
    for (const part of msg.content) {
      const url = part?.image_url?.url || part?.url;
      if (typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://'))) {
        return url;
      }
      if (part?.inline_data?.data) {
        const mime = part.inline_data.mime_type || 'image/png';
        return `data:${mime};base64,${part.inline_data.data}`;
      }
    }
  }

  // 3) Markdown data URI or embedded base64 inside string content
  if (typeof msg.content === 'string') {
    const dataMatch = msg.content.match(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/);
    if (dataMatch) return dataMatch[0];
  }

  return null;
}

function extractTextFromOpenAICompat(payload: any): string {
  const msg = payload?.choices?.[0]?.message;
  if (!msg) return '';
  if (typeof msg.content === 'string') return msg.content;
  if (Array.isArray(msg.content)) {
    return msg.content
      .filter((c: any) => c?.type === 'text' && typeof c.text === 'string')
      .map((c: any) => c.text)
      .join('\n');
  }
  return '';
}

export async function generateImageWithProvider(
  cfg: ProviderConfig,
  params: {
    prompt: string;
    referenceImages?: string[];
    aspectRatio?: string;
    imageSize?: '1K' | '2K';
  }
): Promise<{ imageUrl: string; text?: string; model: string }> {
  const eff = resolveEffectiveModels(cfg);

  if (eff.provider === 'google') {
    const parts: any[] = [];
    for (const ref of params.referenceImages || []) {
      const { mimeType, base64 } = parseDataUrl(ref);
      parts.push({ inlineData: { mimeType, data: base64 } });
    }
    parts.push({ text: params.prompt });

    const endpoint = `${eff.baseUrl}/v1beta/models/${encodeURIComponent(eff.imageModel)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT'],
          ...(params.aspectRatio ? { imageConfig: { aspectRatio: params.aspectRatio } } : {}),
        },
      }),
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Google Gemini image generation failed (${res.status})`);
    }
    const candParts: any[] = data?.candidates?.[0]?.content?.parts || [];
    let imageUrl = '';
    let text = '';
    for (const p of candParts) {
      if (p?.inlineData?.data && !imageUrl) {
        imageUrl = `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}`;
      } else if (typeof p?.text === 'string') {
        text += p.text;
      }
    }
    if (!imageUrl) {
      throw new Error('Google Gemini returned no image data. Ensure the selected model supports image output.');
    }
    return { imageUrl, text: text.trim() || undefined, model: eff.imageModel };
  }

  // OpenRouter & OpenAI-compatible HTTPS endpoints
  const content: any[] = [];
  for (const ref of params.referenceImages || []) {
    content.push({ type: 'image_url', image_url: { url: ref } });
  }
  content.push({ type: 'text', text: params.prompt });

  const body: Record<string, unknown> = {
    model: eff.imageModel,
    messages: [{ role: 'user', content }],
    modalities: ['image', 'text'],
  };
  if (params.aspectRatio) {
    body.image_config = {
      aspect_ratio: params.aspectRatio,
      ...(params.imageSize ? { image_size: params.imageSize } : {}),
    };
  }

  const res = await fetch(`${eff.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
      'HTTP-Referer': 'https://mixel.games/tools',
      'X-Title': 'Mixel Live2D Studio',
    },
    body: JSON.stringify(body),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Upstream image generation failed (${res.status})`);
  }

  const imageUrl = extractImageFromOpenAICompat(data);
  if (!imageUrl) {
    throw new Error(`Model ${eff.imageModel} returned no image data. Ensure it supports image output on OpenRouter.`);
  }
  return {
    imageUrl,
    text: extractTextFromOpenAICompat(data).trim() || undefined,
    model: eff.imageModel,
  };
}

export async function generateVisionJsonWithProvider(
  cfg: ProviderConfig,
  params: {
    prompt: string;
    imageUrl?: string;
  }
): Promise<{ text: string; model: string }> {
  const eff = resolveEffectiveModels(cfg);

  if (eff.provider === 'google') {
    const parts: any[] = [];
    if (params.imageUrl) {
      const { mimeType, base64 } = parseDataUrl(params.imageUrl);
      parts.push({ inlineData: { mimeType, data: base64 } });
    }
    parts.push({ text: params.prompt });

    const endpoint = `${eff.baseUrl}/v1beta/models/${encodeURIComponent(eff.visionModel)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Google Gemini vision request failed (${res.status})`);
    }
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((p: any) => p?.text || '')
      .join('\n')
      .trim();
    return { text, model: eff.visionModel };
  }

  const content: any[] = [];
  if (params.imageUrl) {
    content.push({ type: 'image_url', image_url: { url: params.imageUrl } });
  }
  content.push({ type: 'text', text: params.prompt });

  const res = await fetch(`${eff.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
      'HTTP-Referer': 'https://mixel.games/tools',
      'X-Title': 'Mixel Live2D Studio',
    },
    body: JSON.stringify({
      model: eff.visionModel,
      temperature: 0.1,
      messages: [{ role: 'user', content }],
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Vision model request failed (${res.status})`);
  }
  return {
    text: extractTextFromOpenAICompat(data).trim(),
    model: eff.visionModel,
  };
}

export async function testProviderConnection(cfg: ProviderConfig): Promise<{
  ok: boolean;
  provider: CreatorProviderMode;
  imageModel: string;
  visionModel: string;
  latencyMs: number;
  message: string;
}> {
  const started = Date.now();
  const eff = resolveEffectiveModels(cfg);
  await generateVisionJsonWithProvider(cfg, {
    prompt: 'Return strict JSON: {"ok":true}',
  });
  return {
    ok: true,
    provider: eff.provider,
    imageModel: eff.imageModel,
    visionModel: eff.visionModel,
    latencyMs: Date.now() - started,
    message: `Connected (${eff.provider === 'openrouter' ? 'OpenRouter' : eff.provider === 'google' ? 'Google AI Studio' : 'Custom HTTPS'} · ${eff.visionModel})`,
  };
}
