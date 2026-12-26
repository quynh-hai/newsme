import { XMLParser } from 'fast-xml-parser';
import { db } from './db';
import { LocalArticle, LocalSource } from '@/types';
import { cleanHtmlText, decodeHtmlEntities } from './utils';
import { getTranslationTarget, translateText, TranslationLang } from './translator';
import { fetchWithProxyFallback } from './proxy';

function extractImageFromHtml(html: string): string | undefined {
  if (!html) return undefined;
  // Tìm src="..." trong thẻ <img>
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }
  return undefined;
}

function slugify(text: string): string {
  const clean = decodeHtmlEntities(text);
  return clean
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/([^0-9a-z-\s])/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fetchWithFallback(targetUrl: string): Promise<string> {
  return fetchWithProxyFallback(targetUrl, {
    accept: 'application/rss+xml, application/xml, text/xml, */*; charset=utf-8',
    timeoutMs: 6000,
    validate: (text) => text.includes('<rss') || text.includes('<feed'),
  });
}

export async function syncFeedFromSource(source: LocalSource): Promise<number> {
  try {
    const xmlText = await fetchWithFallback(source.rssUrl);

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
    const jsonObj = parser.parse(xmlText);

    const rawItems = jsonObj.rss?.channel?.item || jsonObj.feed?.entry || [];
    const items = Array.isArray(rawItems) ? rawItems : [rawItems];
    const articlesToSave: LocalArticle[] = [];

    for (const item of items) {
      if (!item || !item.title) continue;

      const guid = String(
        item.guid?.['#text'] || item.guid || item.link?.['@_href'] || item.link || item.id || item.title
      );

      const existing = await db.articles.where('guid').equals(guid).first();
      if (!existing) {
        const rawDesc = item.description || item.summary || item['content:encoded'] || '';
        const thumb =
          extractImageFromHtml(rawDesc) ||
          item.enclosure?.['@_url'] ||
          item['media:content']?.['@_url'] ||
          item['media:thumbnail']?.['@_url'];

        const pubDateStr = item.pubDate || item.published || item.updated;
        const publishedAt = pubDateStr ? new Date(pubDateStr) : new Date();

        const cleanTitle = cleanHtmlText(item.title);
        const cleanSummary = cleanHtmlText(rawDesc);

        articlesToSave.push({
          guid,
          sourceId: source.id,
          sourceName: source.siteName || source.name,
          category: source.category,
          region: source.region || 'domestic',
          language: source.language || 'vi',
          title: cleanTitle,
          slug: slugify(cleanTitle),
          link: typeof item.link === 'string' ? item.link : item.link?.['@_href'] || '',
          summary: cleanSummary,
          thumbnailUrl: thumb,
          publishedAt: isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
          fetchedAt: new Date(),
          isRead: false,
          isBookmarked: false,
        });
      }
    }

    if (articlesToSave.length > 0) {
      await db.articles.bulkAdd(articlesToSave);
      console.log(`[${source.name}] Đã lưu ${articlesToSave.length} bài viết mới`);

      // --- Translation: translate international articles if user has set a target language ---
      try {
        const targetLang: TranslationLang = await getTranslationTarget();
        if (targetLang !== 'off' && source.region === 'international' && source.language !== targetLang) {
          // Reload saved articles to get their IDs (bulkAdd doesn't return IDs reliably)
          const savedGuids = articlesToSave.map((a) => a.guid);
          const savedArticles = await db.articles.where('guid').anyOf(savedGuids).toArray();

          // Translate in small batches to respect rate limits (3 at a time)
          const BATCH_SIZE = 3;
          for (let i = 0; i < savedArticles.length; i += BATCH_SIZE) {
            const batch = savedArticles.slice(i, i + BATCH_SIZE);
            await Promise.all(
              batch.map(async (a) => {
                if (!a.id) return;
                try {
                  const [titleT, summaryT] = await Promise.all([
                    translateText(a.title, targetLang, source.language || 'auto'),
                    translateText(a.summary, targetLang, source.language || 'auto'),
                  ]);
                  await db.articles.update(a.id, {
                    titleTranslated: titleT !== a.title ? titleT : undefined,
                    summaryTranslated: summaryT !== a.summary ? summaryT : undefined,
                    translatedToLang: targetLang,
                  });
                } catch {
                  // non-fatal
                }
              })
            );
          }
          console.log(`[${source.name}] Đã dịch ${savedArticles.length} bài sang ${targetLang}`);
        }
      } catch {
        // Translation is non-fatal — do not block feed sync
      }
    }

    return articlesToSave.length;
  } catch (error) {
    console.warn(`Lỗi đồng bộ nguồn ${source.name}:`, error);
    return 0;
  }
}

export async function syncAllActiveFeeds(): Promise<{ totalAdded: number; totalSources: number }> {
  await db.initializeDefaults();

  const allSources = await db.sources.toArray();
  const activeSources = allSources.filter((s) => !!s.enabled);

  if (activeSources.length === 0) {
    return { totalAdded: 0, totalSources: 0 };
  }

  let totalAdded = 0;
  const results = await Promise.allSettled(
    activeSources.map((source) => syncFeedFromSource(source))
  );

  for (const res of results) {
    if (res.status === 'fulfilled') {
      totalAdded += res.value;
    }
  }

  await db.pruneOldArticles();

  return { totalAdded, totalSources: activeSources.length };
}
