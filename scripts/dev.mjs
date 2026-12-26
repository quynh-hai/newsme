import http from 'http';
import path from 'path';
import { spawn } from 'child_process';

const APP_PORT = 3030;
const PROXY_PORT = 3031;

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
    return { ok: false, reason: 'Invalid URL format' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http and https URLs are allowed' };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, reason: 'Access to local/private network addresses is blocked' };
  }
  return { ok: true, url: parsed.toString() };
}

// Khởi chạy CORS Proxy cục bộ với UTF-8 encoding & kiểm tra chống SSRF
const proxyServer = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  const isLocalOrigin =
    !origin ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

  res.setHeader('Access-Control-Allow-Origin', isLocalOrigin && origin ? origin : `http://localhost:${APP_PORT}`);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PROXY_PORT}`);
  const targetUrl = reqUrl.searchParams.get('url');

  if (!targetUrl) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Missing ?url= parameter' }));
    return;
  }

  const validation = validateTargetUrl(targetUrl);
  if (!validation.ok) {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: validation.reason }));
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const upstreamRes = await fetch(validation.url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, text/html, */*; charset=utf-8',
      },
    });
    clearTimeout(timeout);

    // Kiểm tra lại URL sau redirect để chặn redirect về mạng nội bộ
    if (upstreamRes.url) {
      const finalCheck = validateTargetUrl(upstreamRes.url);
      if (!finalCheck.ok) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Redirect to blocked address rejected' }));
        return;
      }
    }

    const buffer = Buffer.from(await upstreamRes.arrayBuffer());

    let contentType = upstreamRes.headers.get('content-type') || 'application/xml; charset=utf-8';
    if (!contentType.toLowerCase().includes('charset')) {
      contentType += '; charset=utf-8';
    }

    res.writeHead(upstreamRes.status, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buffer);
  } catch (err) {
    clearTimeout(timeout);
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: err.name === 'AbortError' ? 'Upstream timeout' : err.message }));
  }
});

// Chỉ lắng nghe trên loopback 127.0.0.1 thay vì mở toàn mạng LAN
proxyServer.listen(PROXY_PORT, '127.0.0.1', () => {
  console.log(`\x1b[32m✔ CORS Proxy cục bộ đã chạy tại http://localhost:${PROXY_PORT}/?url=\x1b[0m`);
});

// Khởi chạy Next.js dev server trực tiếp bằng node binary (không dùng shell: true để tránh cảnh báo DEP0190)
const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const nextDev = spawn(process.execPath, [nextBin, 'dev', '-p', String(APP_PORT)], {
  stdio: 'inherit',
  shell: false,
});

process.on('SIGINT', () => {
  proxyServer.close();
  nextDev.kill();
  process.exit();
});
