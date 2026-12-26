/**
 * Cloudflare Worker: CORS Proxy cho ứng dụng Newme News Aggregator
 *
 * Bảo mật (CCS Standard v5.1):
 * - Chỉ cho phép GET / OPTIONS
 * - Kiểm tra giao thức http/https và chặn IP nội bộ/loopback (chống SSRF)
 * - Có thể giới hạn origin thông qua biến môi trường ALLOWED_ORIGINS (phân tách bằng dấu phẩy)
 *   Ví dụ: https://newme-news.app,https://localhost,capacitor://localhost
 *
 * Cách triển khai:
 * 1. Truy cập https://dash.cloudflare.com/ -> Workers & Pages -> Create Worker
 * 2. Dán toàn bộ nội dung file này vào và bấm Deploy
 * 3. (Khuyến nghị) Thêm biến môi trường ALLOWED_ORIGINS trong Settings -> Variables
 * 4. (Tùy chọn - Tìm hình nền online an toàn theo CCS v5.1 mục 1.1):
 *    Thêm PEXELS_API_KEY hoặc UNSPLASH_ACCESS_KEY trong Settings -> Variables (Secret)
 *    Endpoint tìm kiếm: GET /wallpapers?q=minimal&per_page=12
 * 5. Copy URL worker (vd: https://your-worker.workers.dev) và dán vào mục Cài Đặt của app Newme
 */

function isBlockedHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('127.') ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80:')
  ) {
    return true;
  }
  const match172 = host.match(/^172\.(\d{1,3})\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function validateTargetUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'URL không hợp lệ' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Chỉ hỗ trợ giao thức http/https' };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, reason: 'Địa chỉ nội bộ không được phép truy cập' };
  }
  return { ok: true, url: parsed.toString() };
}

function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowListRaw = env?.ALLOWED_ORIGINS || '';
  let allowOrigin = '*';

  if (allowListRaw.trim()) {
    const allowList = allowListRaw.split(',').map((s) => s.trim()).filter(Boolean);
    allowOrigin = allowList.includes(origin) ? origin : allowList[0];
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };
}

async function handleWallpaperSearch(url, env, corsHeaders) {
  const query = (url.searchParams.get('q') || 'minimal abstract dark').trim().slice(0, 80);
  const perPage = Math.min(20, Math.max(1, Number(url.searchParams.get('per_page')) || 12));

  // Ưu tiên Pexels nếu có secret PEXELS_API_KEY trên Worker (không bao giờ lộ key ra client)
  if (env?.PEXELS_API_KEY) {
    const apiUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=${perPage}`;
    const res = await fetch(apiUrl, {
      headers: { Authorization: env.PEXELS_API_KEY },
    });
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Pexels API HTTP ${res.status}`, items: [] }),
        { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }
    const data = await res.json();
    const items = (data.photos || []).map((p) => ({
      id: `pexels-${p.id}`,
      title: p.alt || query,
      thumbUrl: p.src?.medium || p.src?.small,
      downloadUrl: p.src?.large2x || p.src?.large || p.src?.original,
      author: p.photographer || 'Pexels Creator',
      authorUrl: p.photographer_url || 'https://www.pexels.com',
      license: 'Pexels License',
      provider: 'pexels',
      tags: query.toLowerCase().split(/\s+/).filter(Boolean),
    }));
    return new Response(JSON.stringify({ provider: 'pexels', items }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  // Dự phòng Unsplash nếu có secret UNSPLASH_ACCESS_KEY
  if (env?.UNSPLASH_ACCESS_KEY) {
    const apiUrl = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=portrait&per_page=${perPage}`;
    const res = await fetch(apiUrl, {
      headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}` },
    });
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Unsplash API HTTP ${res.status}`, items: [] }),
        { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }
    const data = await res.json();
    const items = (data.results || []).map((p) => ({
      id: `unsplash-${p.id}`,
      title: p.alt_description || p.description || query,
      thumbUrl: p.urls?.small || p.urls?.thumb,
      downloadUrl: p.urls?.regular || p.urls?.full,
      author: p.user?.name || 'Unsplash Creator',
      authorUrl: p.user?.links?.html || 'https://unsplash.com',
      license: 'Unsplash License',
      provider: 'unsplash',
      tags: query.toLowerCase().split(/\s+/).filter(Boolean),
    }));
    return new Response(JSON.stringify({ provider: 'unsplash', items }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  return new Response(
    JSON.stringify({
      error: 'Worker chưa cấu hình PEXELS_API_KEY hoặc UNSPLASH_ACCESS_KEY',
      provider: 'unconfigured',
      items: [],
    }),
    { status: 501, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
  );
}

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);

    // Xử lý CORS Preflight OPTIONS
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return new Response(
        JSON.stringify({ error: 'Chỉ hỗ trợ phương thức GET' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }

    const url = new URL(request.url);

    // Route tìm kiếm hình nền an toàn (ẩn API key ở Worker)
    if (url.pathname === '/wallpapers') {
      try {
        return await handleWallpaperSearch(url, env, corsHeaders);
      } catch (e) {
        return new Response(
          JSON.stringify({ error: 'Lỗi tìm kiếm hình nền: ' + e.message, items: [] }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }
    }

    const targetUrl = url.searchParams.get('url');

    if (!targetUrl) {
      return new Response(
        JSON.stringify({ error: "Thiếu tham số '?url=https://...'" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }

    const validation = validateTargetUrl(targetUrl);
    if (!validation.ok) {
      return new Response(
        JSON.stringify({ error: validation.reason }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(validation.url, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'application/rss+xml, application/xml, text/xml, text/html, */*; charset=utf-8',
        },
      });
      clearTimeout(timer);

      if (response.url) {
        const finalValidation = validateTargetUrl(response.url);
        if (!finalValidation.ok) {
          return new Response(
            JSON.stringify({ error: 'Chuyển hướng tới địa chỉ nội bộ bị chặn' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
          );
        }
      }

      const contentType = response.headers.get('content-type') || 'application/xml; charset=utf-8';
      return new Response(response.body, {
        status: response.status,
        headers: {
          ...corsHeaders,
          'Content-Type': contentType,
        },
      });
    } catch (e) {
      clearTimeout(timer);
      return new Response(
        JSON.stringify({ error: e.name === 'AbortError' ? 'Hết thời gian kết nối nguồn báo' : 'Không thể kết nối đến nguồn báo: ' + e.message }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }
  },
};
