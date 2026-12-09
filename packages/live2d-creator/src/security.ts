/**
 * C-08 BYOK Credential Isolation & Edge SSRF Security Guard
 *
 * Hardens the upstream BYOK Worker proxy against:
 * 1. SSRF to private networks, loopback, link-local, or cloud metadata endpoints
 * 2. Credential leakage where a client-supplied custom `baseUrl` could harvest a server fallback key
 * 3. Non-HTTPS cleartext transit of BYOK keys
 */

const PRIVATE_IPV4_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./, // CGNAT 100.64.0.0/10
  /^172\.(1[6-9]|2\d|3[0-1])\./,
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

export function validateUpstreamBaseUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { ok: false, error: '上游 API Base URL 不能为空。' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: '上游 API Base URL 格式无效。' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: '安全策略要求自定义上游 API 必须使用 HTTPS 协议。' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: '不允许在 URL 中内嵌账号密码凭据。' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { ok: false, error: '安全策略禁止访问本地或内网保留域名。' };
  }

  // Block IPv4 private / loopback / metadata ranges
  if (PRIVATE_IPV4_PATTERNS.some((re) => re.test(host))) {
    return { ok: false, error: '安全策略禁止访问私有网络或元服务 IP 地址。' };
  }

  // Block IPv6 loopback / unique-local / link-local / IPv4-mapped addresses
  if (
    host === '::1' ||
    host === '::' ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80') ||
    host.startsWith('::ffff:')
  ) {
    return { ok: false, error: '安全策略禁止访问 IPv6 保留地址或内网地址。' };
  }

  return { ok: true, url: trimmed.replace(/\/+$/, '') };
}

/**
 * Ensures server-configured environment keys are NEVER paired with an untrusted client-supplied `baseUrl`.
 */
export function resolveSafeApiKey(args: {
  clientKey?: string;
  serverFallbackKey?: string;
  clientSuppliedBaseUrl?: string;
  trustedDefaultBaseUrl: string;
}): { apiKey: string; blockedServerKeyForCustomHost: boolean } {
  const clientKey = (args.clientKey || '').trim();
  if (clientKey) {
    return { apiKey: clientKey, blockedServerKeyForCustomHost: false };
  }

  const serverKey = (args.serverFallbackKey || '').trim();
  if (!serverKey) {
    return { apiKey: '', blockedServerKeyForCustomHost: false };
  }

  const customBase = (args.clientSuppliedBaseUrl || '').trim().replace(/\/+$/, '');
  const trustedBase = args.trustedDefaultBaseUrl.trim().replace(/\/+$/, '');
  if (customBase && customBase !== trustedBase) {
    return { apiKey: '', blockedServerKeyForCustomHost: true };
  }

  return { apiKey: serverKey, blockedServerKeyForCustomHost: false };
}
