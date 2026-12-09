/**
 * Hardened Cloudflare Workers Edge Proxy for Mixel Live2D Studio (Open Source Edition)
 *
 * OpenRouter-first + Google AI Studio + Custom HTTPS BYOK proxy with Mixel C-08 hardening:
 * 1. Strict HTTPS-only + SSRF private-IP/host blocklist on custom client `baseUrl`
 * 2. Zero credential leakage: server fallback keys are NEVER forwarded to custom client `baseUrl`
 * 3. Zero persistence or logging of BYOK keys; SSE streaming with 15s keepalive
 */

import {
  DEFAULT_GOOGLE_BASE_URL,
  DEFAULT_OPENROUTER_BASE_URL,
  type CreatorProviderMode,
  type ProviderConfig,
  decomposeCharacterPipeline,
  detectCharacterLandmarks,
  formatProviderError,
  generateCharacterArt,
  isolateCharacterBackground,
  regenerateSinglePartByRole,
  resolveEffectiveModels,
  resolveSafeApiKey,
  testProviderConnection,
  validateUpstreamBaseUrl,
} from '../../../packages/live2d-creator/src/index';

interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: Fetcher;
  API_PROVIDER?: string;
  API_BASE_URL?: string;
  OPENROUTER_API_KEY?: string;
  GEMINI_API_KEY?: string;
  IMAGE_MODEL?: string;
  VISION_MODEL?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const VALID_BYOK_PROVIDERS: CreatorProviderMode[] = ['openrouter', 'google', 'custom'];

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, x-api-provider, x-api-key, x-api-base-url, x-image-model, x-vision-model',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function resolveHardenedConfig(
  request: Request,
  env: WorkerEnv,
  body?: Record<string, any> | null
): { cfg: ProviderConfig; error?: string } {
  const bodyOverride = (body && typeof body === 'object' && body._overrideConfig) || null;
  const rawProvider = (
    bodyOverride?.provider ||
    request.headers.get('x-api-provider') ||
    env.API_PROVIDER ||
    'openrouter'
  ).trim();

  if (rawProvider === 'mixel-credits') {
    return {
      cfg: { provider: 'mixel-credits', apiKey: '' },
      error:
        '当前运行在独立开源模式，未挂载 Mixel 站内积分网关。请登录 mixel.games/tools 使用 Mixel AI 积分通道，或在「通道与积分」面板切换为 OpenRouter / Google BYOK。',
    };
  }

  const provider: CreatorProviderMode = VALID_BYOK_PROVIDERS.includes(rawProvider as CreatorProviderMode)
    ? (rawProvider as CreatorProviderMode)
    : 'openrouter';

  const clientKey = (bodyOverride?.apiKey || request.headers.get('x-api-key') || '').trim();
  const serverFallbackKey =
    provider === 'google'
      ? (env.GEMINI_API_KEY || '').trim()
      : provider === 'openrouter'
      ? (env.OPENROUTER_API_KEY || '').trim()
      : '';

  const clientSuppliedBaseUrl = (
    bodyOverride?.baseUrl ||
    request.headers.get('x-api-base-url') ||
    ''
  ).trim();

  const trustedDefaultBaseUrl =
    provider === 'google'
      ? DEFAULT_GOOGLE_BASE_URL
      : (env.API_BASE_URL?.trim() || DEFAULT_OPENROUTER_BASE_URL);

  const effectiveBaseUrl =
    provider === 'google'
      ? DEFAULT_GOOGLE_BASE_URL
      : clientSuppliedBaseUrl || trustedDefaultBaseUrl;

  if (provider !== 'google' && clientSuppliedBaseUrl) {
    const urlCheck = validateUpstreamBaseUrl(effectiveBaseUrl);
    if (!urlCheck.ok) {
      return { cfg: { provider, apiKey: '' }, error: urlCheck.error };
    }
  }

  const keyResolution = resolveSafeApiKey({
    clientKey,
    serverFallbackKey,
    clientSuppliedBaseUrl: provider !== 'google' ? clientSuppliedBaseUrl : undefined,
    trustedDefaultBaseUrl,
  });

  if (keyResolution.blockedServerKeyForCustomHost) {
    return {
      cfg: { provider, apiKey: '' },
      error: '使用自定义中转 Base URL 时，必须填写你自己的 BYOK API Key（安全策略禁止转发服务端密钥）。',
    };
  }

  return {
    cfg: {
      provider,
      apiKey: keyResolution.apiKey,
      baseUrl: provider === 'google' ? undefined : effectiveBaseUrl,
      imageModel:
        bodyOverride?.imageModel?.trim() ||
        request.headers.get('x-image-model')?.trim() ||
        env.IMAGE_MODEL?.trim() ||
        undefined,
      visionModel:
        bodyOverride?.visionModel?.trim() ||
        request.headers.get('x-vision-model')?.trim() ||
        env.VISION_MODEL?.trim() ||
        undefined,
    },
  };
}

function validateConfig(cfg: ProviderConfig): string | null {
  if (!cfg.apiKey) {
    return '未配置 API Key。请点击右上角「通道与积分」填入你的 OpenRouter / Google AI Studio Key，或直接使用免 Key「本地零成本快拆」。';
  }
  return null;
}

async function readJsonBody(request: Request): Promise<Record<string, any>> {
  try {
    return (await request.json()) as Record<string, any>;
  } catch {
    return {};
  }
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      const { cfg } = resolveHardenedConfig(request, env);
      const resolved = resolveEffectiveModels(cfg);
      const hasServerKey = Boolean(env.OPENROUTER_API_KEY?.trim() || env.GEMINI_API_KEY?.trim());
      return jsonResponse({
        ok: true,
        runtime: 'mixel-toolbox-edge-proxy',
        hostedCreditsAvailable: false,
        provider: cfg.provider,
        model: resolved.imageModel,
        visionModel: resolved.visionModel,
        hasServerKey,
        hasKey: Boolean(cfg.apiKey),
      });
    }

    if (url.pathname === '/api/test-connection' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ ok: false, error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ ok: false, error: errMsg }, 400);

      try {
        const result = await testProviderConnection(cfg);
        return jsonResponse(result);
      } catch (err: unknown) {
        return jsonResponse(
          { ok: false, error: formatProviderError(err, '连接测试失败，请检查 Key 与模型名称。') },
          500
        );
      }
    }

    if (url.pathname === '/api/generate-character' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ error: errMsg }, 401);

      const { prompt, aspectRatio, imageSize } = body;
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return jsonResponse({ error: '请输入角色描述提示词。' }, 400);
      }

      try {
        const result = await generateCharacterArt(cfg, {
          prompt: prompt.trim(),
          aspectRatio: aspectRatio || '3:4',
          imageSize: imageSize || '1K',
        });
        return jsonResponse(result);
      } catch (err: unknown) {
        return jsonResponse({ error: formatProviderError(err, '生成角色立绘失败。') }, 500);
      }
    }

    if (url.pathname === '/api/remove-background' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ error: errMsg }, 401);

      const { imageUrl, imageSize } = body;
      if (!imageUrl || typeof imageUrl !== 'string') {
        return jsonResponse({ error: '缺少图片数据。' }, 400);
      }

      try {
        const cleanUrl = await isolateCharacterBackground(cfg, imageUrl, imageSize || '1K');
        return jsonResponse({ imageUrl: cleanUrl });
      } catch (err: unknown) {
        return jsonResponse({ error: formatProviderError(err, '背景抠图失败。') }, 500);
      }
    }

    if (url.pathname === '/api/detect-landmarks' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ error: errMsg }, 401);

      const { imageUrl } = body;
      if (!imageUrl) return jsonResponse({ error: '缺少图片数据。' }, 400);

      try {
        const result = await detectCharacterLandmarks(cfg, imageUrl);
        return jsonResponse(result);
      } catch (err: unknown) {
        return jsonResponse({ error: formatProviderError(err, '锚点识别失败。') }, 500);
      }
    }

    if (url.pathname === '/api/decompose' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ error: errMsg }, 401);

      const {
        imageUrl,
        mode = 'full-parts',
        imageSize = '1K',
        removeBgFirst = false,
        aspectRatio,
        precomputedLandmarks,
        precomputedHasTwinTails,
      } = body;
      if (!imageUrl || typeof imageUrl !== 'string') {
        return jsonResponse({ error: '缺少源角色图片。' }, 400);
      }

      const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
      const writer = writable.getWriter();
      const encoder = new TextEncoder();

      const sendEvent = async (payload: Record<string, unknown>) => {
        try {
          await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          // client disconnected
        }
      };

      const keepaliveTimer = setInterval(() => {
        void writer.write(encoder.encode(': keepalive\n\n')).catch(() => {});
      }, 15_000);

      const pipelineTask = (async () => {
        try {
          let workingImage = imageUrl;
          if (removeBgFirst) {
            await sendEvent({
              step: 0,
              totalSteps: mode === 'native-layered' ? 7 : 13,
              stage: 'remove_bg',
              message: '正在抠除背景并锁定人物边缘...',
            });
            workingImage = await isolateCharacterBackground(cfg, imageUrl, imageSize);
            await sendEvent({
              step: 0,
              totalSteps: mode === 'native-layered' ? 7 : 13,
              stage: 'clean_source',
              message: '背景隔离完成',
              cleanSourceUrl: workingImage,
            });
          }

          const result = await decomposeCharacterPipeline(
            cfg,
            workingImage,
            {
              mode,
              imageSize,
              aspectRatio,
              precomputedLandmarks,
              precomputedHasTwinTails,
            },
            (ev) => {
              void sendEvent(ev as unknown as Record<string, unknown>);
            }
          );

          await sendEvent({
            stage: 'complete',
            done: true,
            parts: result.parts,
            landmarks: result.landmarks,
            cleanSourceUrl: result.cleanSourceUrl,
          });
        } catch (err: unknown) {
          await sendEvent({
            stage: 'error',
            error: formatProviderError(err, 'AI 拆层管线执行失败。'),
          });
        } finally {
          clearInterval(keepaliveTimer);
          try {
            await writer.close();
          } catch {
            // already closed
          }
        }
      })();

      ctx.waitUntil(pipelineTask);

      return new Response(readable, {
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          ...CORS_HEADERS,
        },
      });
    }

    if (url.pathname === '/api/regenerate-part' && request.method === 'POST') {
      const body = await readJsonBody(request);
      const { cfg, error } = resolveHardenedConfig(request, env, body);
      if (error) return jsonResponse({ error }, 400);
      const errMsg = validateConfig(cfg);
      if (errMsg) return jsonResponse({ error: errMsg }, 401);

      const {
        sourceImageUrl,
        role,
        landmarks,
        customInstruction,
        imageSize = '1K',
        aspectRatio,
      } = body;
      if (!sourceImageUrl || !role || !landmarks) {
        return jsonResponse({ error: '缺少重绘部件所需参数。' }, 400);
      }

      try {
        const part = await regenerateSinglePartByRole(
          cfg,
          sourceImageUrl,
          role,
          landmarks,
          customInstruction,
          imageSize,
          aspectRatio
        );
        return jsonResponse({ part });
      } catch (err: unknown) {
        return jsonResponse({ error: formatProviderError(err, '单部件重绘失败。') }, 500);
      }
    }

    return jsonResponse({ error: 'Not Found' }, 404);
  },
};
