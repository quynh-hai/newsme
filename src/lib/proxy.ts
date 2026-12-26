import { db } from './db';

export const LOCAL_DEV_PROXY = 'http://localhost:3031/?url=';

const PUBLIC_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?url=',
];

export function normalizeProxyUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.endsWith('=') || trimmed.endsWith('?url=')) return trimmed;
  return trimmed.includes('?') ? `${trimmed}&url=` : `${trimmed}?url=`;
}

function shouldUseLocalDevProxy(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export async function getProxyList(): Promise<string[]> {
  const defaults = shouldUseLocalDevProxy()
    ? [LOCAL_DEV_PROXY, ...PUBLIC_PROXIES]
    : [...PUBLIC_PROXIES];

  try {
    const customProxy = await db.preferences.get('custom_cors_proxy');
    if (customProxy && typeof customProxy.value === 'string') {
      const normalized = normalizeProxyUrl(customProxy.value);
      if (normalized) {
        return [normalized, ...defaults];
      }
    }
  } catch {
    // ignore IndexedDB read errors
  }

  return defaults;
}

export interface ProxyFetchOptions {
  accept?: string;
  timeoutMs?: number;
  userAgent?: string;
  validate?: (text: string) => boolean;
}

/**
 * Thử tải nội dung trực tiếp trước (cho Capacitor Native hoặc site hỗ trợ CORS),
 * sau đó thử lần lượt danh sách CORS Proxy dự phòng.
 */
export async function fetchWithProxyFallback(
  targetUrl: string,
  options: ProxyFetchOptions = {}
): Promise<string> {
  const {
    accept = 'application/rss+xml, application/xml, text/xml, text/html, */*; charset=utf-8',
    timeoutMs = 7000,
    userAgent,
    validate,
  } = options;

  const isValid = (text: string) => (validate ? validate(text) : text.length > 0);

  // 1. Direct fetch first (works in native WebView/Capacitor or CORS-enabled feeds)
  try {
    const directHeaders: Record<string, string> = { Accept: accept };
    if (userAgent) directHeaders['User-Agent'] = userAgent;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const directRes = await fetch(targetUrl, {
      headers: directHeaders,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (directRes.ok) {
      const text = await directRes.text();
      if (isValid(text)) return text;
    }
  } catch {
    // Likely blocked by CORS — fall back to proxies
  }

  // 2. Proxy fallback list
  const proxies = await getProxyList();
  let lastError: unknown = null;

  for (const proxy of proxies) {
    try {
      const fullUrl = `${proxy}${encodeURIComponent(targetUrl)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(fullUrl, {
        signal: controller.signal,
        headers: { Accept: accept },
      });
      clearTimeout(timer);

      if (res.ok) {
        const text = await res.text();
        if (isValid(text)) return text;
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Không thể tải dữ liệu từ ${targetUrl}`);
}
