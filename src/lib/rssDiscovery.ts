import { XMLParser } from 'fast-xml-parser';
import { fetchWithProxyFallback } from './proxy';
import { SOURCE_CATALOG } from './sourceCatalog';
import { AppLanguage } from '@/types';

export interface DiscoveredFeed {
  title: string;
  rssUrl: string;
  description?: string;
  siteName?: string;
  category?: 'tin-tuc' | 'cong-nghe' | 'kinh-doanh' | 'giai-tri' | 'the-thao' | 'doi-song';
  region?: 'domestic' | 'international';
  language?: AppLanguage;
  origin?: 'url' | 'catalog' | 'keyword-news' | 'feedly';
}

const GOOGLE_NEWS_LOCALE: Record<AppLanguage, { hl: string; gl: string; ceid: string; label: string }> = {
  vi: { hl: 'vi', gl: 'VN', ceid: 'VN:vi', label: 'VN' },
  en: { hl: 'en-US', gl: 'US', ceid: 'US:en', label: 'US' },
  fr: { hl: 'fr', gl: 'FR', ceid: 'FR:fr', label: 'FR' },
  es: { hl: 'es', gl: 'ES', ceid: 'ES:es', label: 'ES' },
  zh: { hl: 'zh-CN', gl: 'CN', ceid: 'CN:zh-Hans', label: 'CN' },
};

function fetchHtmlWithFallback(targetUrl: string): Promise<string> {
  return fetchWithProxyFallback(targetUrl, {
    accept: 'text/html,application/xhtml+xml,application/xml,application/rss+xml,*/*',
    timeoutMs: 6000,
  });
}

function normalizeUrl(url: string): string {
  let cleaned = url.trim();
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    cleaned = `https://${cleaned}`;
  }
  return cleaned;
}

/**
 * Phân biệt đầu vào là URL / tên miền hay từ khóa tìm kiếm tự do.
 */
export function isLikelyUrlOrDomain(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  // Có dấu chấm và TLD hợp lệ (vd: vnexpress.net, bbc.co.uk/news, techcrunch.com/feed)
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed);
}

/**
 * Tạo luồng RSS động theo từ khóa qua Google News RSS công khai.
 */
export function buildKeywordNewsFeed(
  keyword: string,
  language: AppLanguage = 'vi'
): DiscoveredFeed {
  const cleanKeyword = keyword.trim();
  const locale = GOOGLE_NEWS_LOCALE[language] || GOOGLE_NEWS_LOCALE.vi;
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    cleanKeyword
  )}&hl=${locale.hl}&gl=${locale.gl}&ceid=${locale.ceid}`;

  return {
    title: `Google News: ${cleanKeyword}`,
    rssUrl,
    siteName: `Google News (${locale.label})`,
    description: `Luồng tin RSS tự động theo từ khóa "${cleanKeyword}"`,
    category: 'tin-tuc',
    region: language === 'vi' ? 'domestic' : 'international',
    language,
    origin: 'keyword-news',
  };
}

/**
 * Tìm nguồn RSS phù hợp ngay trong danh mục đã tuyển chọn (instant, offline 100%).
 */
export function searchCatalogFeeds(keyword: string): DiscoveredFeed[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return [];

  const tokens = q.split(/\s+/).filter(Boolean);
  return SOURCE_CATALOG.filter((item) => {
    const haystack = [
      item.name,
      item.siteName,
      item.description,
      item.category,
      ...item.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q) || tokens.every((tk) => haystack.includes(tk));
  })
    .slice(0, 6)
    .map((item) => ({
      title: item.name,
      rssUrl: item.rssUrl,
      siteName: item.siteName,
      description: item.description,
      category: item.category,
      region: item.region,
      language: item.language,
      origin: 'catalog' as const,
    }));
}

/**
 * Tìm kiếm kênh RSS công khai qua Feedly Search API (best-effort, không bắt buộc).
 */
async function searchFeedlyFeeds(keyword: string): Promise<DiscoveredFeed[]> {
  try {
    const apiUrl = `https://cloud.feedly.com/v3/search/feeds?query=${encodeURIComponent(
      keyword.trim()
    )}&count=6`;
    const raw = await fetchWithProxyFallback(apiUrl, {
      accept: 'application/json',
      timeoutMs: 5000,
      validate: (text) => text.trim().startsWith('{'),
    });
    const data = JSON.parse(raw);
    const results = Array.isArray(data?.results) ? data.results : [];
    const feeds: DiscoveredFeed[] = [];

    for (const r of results) {
      const feedId = typeof r?.feedId === 'string' ? r.feedId : '';
      if (!feedId.startsWith('feed/')) continue;
      const rssUrl = feedId.slice(5);
      if (!rssUrl.startsWith('http://') && !rssUrl.startsWith('https://')) continue;

      feeds.push({
        title: typeof r?.title === 'string' && r.title.trim() ? r.title.trim() : rssUrl,
        rssUrl,
        siteName: typeof r?.website === 'string' ? r.website.replace(/^https?:\/\//i, '').replace(/\/.*$/, '') : undefined,
        description: typeof r?.description === 'string' ? r.description.slice(0, 140) : undefined,
        category: 'tin-tuc',
        region: r?.language === 'vi' ? 'domestic' : 'international',
        language: (['vi', 'en', 'fr', 'es', 'zh'].includes(r?.language) ? r.language : 'en') as AppLanguage,
        origin: 'feedly',
      });
    }
    return feeds;
  } catch {
    return [];
  }
}

export async function discoverRssFromUrl(inputUrl: string): Promise<DiscoveredFeed> {
  const targetUrl = normalizeUrl(inputUrl);
  const parsedUrl = new URL(targetUrl);
  const origin = parsedUrl.origin;

  // 1. Kiểm tra nếu URL người dùng nhập đã là link RSS trực tiếp (kết thúc bằng .rss, .xml, /feed, /rss)
  try {
    const directContent = await fetchHtmlWithFallback(targetUrl);
    if (directContent.includes('<rss') || directContent.includes('<feed')) {
      const parser = new XMLParser();
      const obj = parser.parse(directContent);
      const title = obj.rss?.channel?.title || obj.feed?.title || parsedUrl.hostname;
      const desc = obj.rss?.channel?.description || obj.feed?.subtitle || '';
      return {
        title: typeof title === 'string' ? title : parsedUrl.hostname,
        rssUrl: targetUrl,
        siteName: parsedUrl.hostname,
        description: typeof desc === 'string' ? desc : '',
        origin: 'url',
      };
    }
  } catch {
    // Tiếp tục dò trong HTML
  }

  // 2. Tải HTML trang chủ để dò tìm thẻ <link rel="alternate" ...>
  let htmlContent = '';
  try {
    htmlContent = await fetchHtmlWithFallback(targetUrl);
  } catch {
    throw new Error('Không thể tải trang web để dò tìm RSS. Hãy kiểm tra lại đường dẫn.');
  }

  // Regex tìm thẻ RSS/Atom link trong <head>
  const rssLinkRegex = /<link[^>]+type=["']application\/(rss\+xml|atom\+xml)["'][^>]*>/gi;
  const matches = htmlContent.match(rssLinkRegex);

  if (matches && matches.length > 0) {
    for (const tag of matches) {
      const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
      const titleMatch = tag.match(/title=["']([^"']+)["']/i);

      if (hrefMatch && hrefMatch[1]) {
        let feedUrl = hrefMatch[1];
        if (feedUrl.startsWith('/')) {
          feedUrl = `${origin}${feedUrl}`;
        } else if (!feedUrl.startsWith('http')) {
          feedUrl = `${origin}/${feedUrl}`;
        }

        return {
          title: titleMatch?.[1] || parsedUrl.hostname,
          rssUrl: feedUrl,
          siteName: parsedUrl.hostname,
          description: `Kênh tin RSS tự động dò tìm từ ${parsedUrl.hostname}`,
          origin: 'url',
        };
      }
    }
  }

  // 3. Nếu trong HTML không có thẻ link, thử dò các đường dẫn RSS thông dụng
  const commonPaths = ['/rss', '/feed', '/rss.xml', '/feeds/posts/default', '/rss/home.rss', '/feed.xml'];
  for (const path of commonPaths) {
    const candidateUrl = `${origin}${path}`;
    try {
      const candidateContent = await fetchHtmlWithFallback(candidateUrl);
      if (candidateContent.includes('<rss') || candidateContent.includes('<feed')) {
        const parser = new XMLParser();
        const obj = parser.parse(candidateContent);
        const title = obj.rss?.channel?.title || obj.feed?.title || parsedUrl.hostname;
        return {
          title: typeof title === 'string' ? title : `${parsedUrl.hostname} RSS`,
          rssUrl: candidateUrl,
          siteName: parsedUrl.hostname,
          description: `Kênh tin RSS từ ${parsedUrl.hostname}`,
          origin: 'url',
        };
      }
    } catch {
      // Tiếp tục thử path tiếp theo
    }
  }

  throw new Error(`Không tìm thấy kênh RSS nào trên website "${parsedUrl.hostname}". Hãy thử nhập đường link RSS cụ thể của trang.`);
}

/**
 * Dò tìm & gợi ý kênh RSS từ cả URL/tên miền lẫn từ khóa bất kỳ.
 */
export async function discoverRssByQuery(
  input: string,
  language: AppLanguage = 'vi'
): Promise<{ mode: 'url' | 'keyword'; feeds: DiscoveredFeed[] }> {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Vui lòng nhập URL, tên miền hoặc từ khóa.');
  }

  // Nhánh 1: URL / Tên miền cụ thể
  if (isLikelyUrlOrDomain(trimmed)) {
    const feed = await discoverRssFromUrl(trimmed);
    return { mode: 'url', feeds: [feed] };
  }

  // Nhánh 2: Từ khóa bất kỳ -> kết hợp Catalog (offline) + Google News RSS (luôn có kết quả) + Feedly Search (online)
  const catalogMatches = searchCatalogFeeds(trimmed);
  const keywordNewsFeed = buildKeywordNewsFeed(trimmed, language);
  const feedlyMatches = await searchFeedlyFeeds(trimmed);

  const seen = new Set<string>();
  const combined: DiscoveredFeed[] = [];

  for (const item of [...catalogMatches, keywordNewsFeed, ...feedlyMatches]) {
    const key = item.rssUrl.toLowerCase().replace(/\/+$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
  }

  return { mode: 'keyword', feeds: combined };
}
