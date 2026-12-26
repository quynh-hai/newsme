import Dexie, { Table } from 'dexie';
import { LocalArticle, LocalSource, UserPreference, TopicItem, CustomWallpaper, CustomAudioTrack } from '@/types';
import { DEFAULT_SOURCES } from './defaultSources';
import { DEFAULT_TOPICS } from './sourceCatalog';
import { detectDeviceLanguage } from './i18n';

export class NewsAppDB extends Dexie {
  articles!: Table<LocalArticle>;
  sources!: Table<LocalSource>;
  preferences!: Table<UserPreference>;
  topics!: Table<TopicItem>;
  wallpapers!: Table<CustomWallpaper>;
  audioTracks!: Table<CustomAudioTrack>;

  constructor() {
    super('LocalNewsAppDB');

    this.version(1).stores({
      articles: '++id, &guid, sourceId, publishedAt, isRead, isBookmarked, category',
      sources: '&id, category, enabled',
      preferences: '&key',
    });

    this.version(2).stores({
      articles: '++id, &guid, sourceId, publishedAt, isRead, isBookmarked, category, region, language',
      sources: '&id, category, enabled, region, language',
      preferences: '&key',
      topics: '&id, enabled, isCustom, sortOrder',
    });

    this.version(3).stores({
      articles: '++id, &guid, sourceId, publishedAt, isRead, isBookmarked, category, region, language',
      sources: '&id, category, enabled, region, language',
      preferences: '&key',
      topics: '&id, enabled, isCustom, sortOrder',
      wallpapers: '&id, createdAt',
    });

    this.version(4).stores({
      articles: '++id, &guid, sourceId, publishedAt, isRead, isBookmarked, category, region, language',
      sources: '&id, category, enabled, region, language',
      preferences: '&key',
      topics: '&id, enabled, isCustom, sortOrder',
      wallpapers: '&id, createdAt',
      audioTracks: '&id, createdAt',
    });
  }

  async initializeDefaults() {
    // 1. Khởi tạo nguồn báo mặc định nếu chưa có
    const sourceCount = await this.sources.count();
    if (sourceCount === 0) {
      await this.sources.bulkAdd(DEFAULT_SOURCES);
      console.log('Đã nạp danh sách nguồn báo mặc định vào IndexedDB');
    } else {
      // Bổ sung các nguồn chất lượng cao mới nếu chưa có trong DB
      const existingSources = await this.sources.toArray();
      const existingIds = new Set(existingSources.map((s) => s.id));
      const newToAdd = DEFAULT_SOURCES.filter((s) => !existingIds.has(s.id));
      if (newToAdd.length > 0) {
        await this.sources.bulkAdd(newToAdd);
        console.log(`Đã cập nhật thêm ${newToAdd.length} nguồn tin chất lượng cao vào DB`);
      }

      // Đảm bảo các nguồn cũ có thuộc tính region và language
      const allSources = await this.sources.toArray();
      for (const s of allSources) {
        if (!s.region || !s.language) {
          const isIntl =
            s.id.includes('bbc') ||
            s.id.includes('techcrunch') ||
            s.id.includes('theverge') ||
            s.id.includes('guardian') ||
            s.id.includes('lemonde') ||
            s.id.includes('elpais') ||
            s.id.includes('zaobao') ||
            s.id.includes('cnbc');
          let detectedLang: 'vi' | 'en' | 'fr' | 'es' | 'zh' = isIntl ? 'en' : 'vi';
          if (s.id.includes('lemonde')) detectedLang = 'fr';
          else if (s.id.includes('elpais')) detectedLang = 'es';
          else if (s.id.includes('zaobao')) detectedLang = 'zh';
          await this.sources.update(s.id, {
            region: isIntl ? 'international' : 'domestic',
            language: detectedLang,
          });
        }
      }
    }

    // 2. Khởi tạo danh sách chủ đề (Topics) nếu chưa có
    const topicCount = await this.topics.count();
    if (topicCount === 0) {
      await this.topics.bulkAdd(DEFAULT_TOPICS);
      console.log('Đã khởi tạo danh mục chủ đề mặc định');
    }

    // 3. Khởi tạo Ngôn ngữ tự động theo thiết bị nếu chưa có
    const savedLang = await this.preferences.get('language');
    if (!savedLang) {
      const autoLang = detectDeviceLanguage();
      await this.preferences.put({
        key: 'language',
        value: autoLang,
      });
      console.log(`Đã tự động nhận diện ngôn ngữ thiết bị: ${autoLang}`);
    }

    // 4. Khởi tạo Vùng hiển thị (active_region: 'all' | 'domestic' | 'international')
    const activeRegion = await this.preferences.get('active_region');
    if (!activeRegion) {
      await this.preferences.put({
        key: 'active_region',
        value: 'all',
      });
    }

    // 5. Cài đặt AI mặc định
    const aiSettings = await this.preferences.get('ai_settings');
    if (!aiSettings) {
      await this.preferences.put({
        key: 'ai_settings',
        value: {
          enabled: true,
          modelName: 'Xenova/all-MiniLM-L6-v2',
          autoSummarize: false,
        },
      });
    }

    // 6. Giao diện Dark mode mặc định
    const theme = await this.preferences.get('theme');
    if (!theme) {
      await this.preferences.put({
        key: 'theme',
        value: 'system',
      });
    }
  }

  // Tự động dọn dẹp các bài viết cũ hơn maxDays ngày (ngoại trừ bài đã Bookmark)
  async pruneOldArticles(maxDays?: number) {
    let days = maxDays;
    if (days === undefined) {
      const saved = await this.preferences.get('retention_days');
      const parsed = Number(saved?.value);
      days = Number.isFinite(parsed) && parsed >= 1 ? parsed : 14;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const oldArticles = await this.articles
      .where('publishedAt')
      .below(cutoffDate)
      .and((article) => !article.isBookmarked)
      .toArray();

    if (oldArticles.length > 0) {
      const idsToDelete = oldArticles.map((a) => a.id!).filter(Boolean);
      await this.articles.bulkDelete(idsToDelete);
      console.log(`Đã dọn dẹp ${idsToDelete.length} bài viết cũ`);
    }

    await this.pruneTranslationCache(7);
  }

  // Dọn dẹp cache dịch thuật cũ hơn maxAgeDays ngày để tránh phình IndexedDB
  async pruneTranslationCache(maxAgeDays: number = 7) {
    const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
    const allPrefs = await this.preferences.toArray();
    const expiredKeys: string[] = [];

    for (const pref of allPrefs) {
      if (!pref.key.startsWith('trans_cache_')) continue;
      const val = pref.value;
      // Xóa cache mới hết hạn hoặc cache cũ dạng string không có timestamp khi vượt quá giới hạn
      if (val && typeof val === 'object' && typeof val.updatedAt === 'number') {
        if (val.updatedAt < cutoffMs) {
          expiredKeys.push(pref.key);
        }
      }
    }

    if (expiredKeys.length > 0) {
      await this.preferences.bulkDelete(expiredKeys);
      console.log(`Đã dọn dẹp ${expiredKeys.length} mục cache dịch thuật cũ`);
    }

    // Giới hạn tổng số cache dịch tối đa 300 mục (ưu tiên xóa mục cũ nhất / không có timestamp)
    const remaining = (await this.preferences.toArray()).filter((p) =>
      p.key.startsWith('trans_cache_')
    );
    if (remaining.length > 300) {
      remaining.sort((a, b) => {
        const tsA = typeof a.value === 'object' && a.value?.updatedAt ? a.value.updatedAt : 0;
        const tsB = typeof b.value === 'object' && b.value?.updatedAt ? b.value.updatedAt : 0;
        return tsA - tsB;
      });
      const overflowKeys = remaining.slice(0, remaining.length - 300).map((p) => p.key);
      await this.preferences.bulkDelete(overflowKeys);
      console.log(`Đã cắt giảm ${overflowKeys.length} mục cache dịch thuật dư thừa`);
    }
  }
}

export const db = new NewsAppDB();
