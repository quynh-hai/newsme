export type AppLanguage = 'vi' | 'en' | 'fr' | 'es' | 'zh';
export type AppRegion = 'all' | 'domestic' | 'international';

export interface TopicItem {
  id: string;                 // 'tin-tuc', 'cong-nghe', or 'custom-xyz'
  label: string;              // Tên chủ đề hiển thị
  icon?: string;              // Tên icon Lucide
  enabled: boolean;           // Bật/tắt hiển thị trên thanh tab
  isCustom?: boolean;         // Chủ đề do người dùng tự tạo
  keywords?: string[];        // Từ khóa để lọc bài viết (dành cho custom topic)
  sortOrder?: number;
}

export interface LocalArticle {
  id?: number;
  guid: string;               // Unique Identifier từ RSS link/guid
  sourceId: string;           // Mã nguồn báo (vd: 'vnexpress-tech')
  sourceName?: string;        // Tên hiển thị (vd: 'VnExpress')
  title: string;
  slug: string;
  link: string;
  summary: string;
  summary500?: string;        // Tóm tắt chi tiết khoảng 500 từ
  content?: string;           // Full article content if extracted (HTML)
  textContent?: string;       // Full article plain text
  wordCount?: number;         // Tổng số từ của bài viết gốc
  extractedAt?: Date;         // Thời điểm đã bóc tách nội dung
  titleTranslated?: string;   // Tiêu đề đã dịch
  summaryTranslated?: string; // Tóm tắt đã dịch
  summary500Translated?: string; // Tóm tắt ~500 từ đã dịch
  translatedToLang?: string;  // Ngôn ngữ dịch đích
  thumbnailUrl?: string;
  category?: string;          // Danh mục mặc định
  region?: 'domestic' | 'international';
  language?: AppLanguage;
  publishedAt: Date;
  fetchedAt: Date;
  embedding?: number[];       // 384 dimensions from all-MiniLM-L6-v2
  similarityScore?: number;   // Calculated score for personalized feed
  isRead?: boolean;
  isBookmarked?: boolean;
  readAt?: Date;
}

export interface LocalSource {
  id: string;                 // vd: 'vnexpress-tech', 'bbc-world'
  name: string;               // VnExpress Số Hóa, BBC World News
  siteName: string;           // VnExpress, BBC
  rssUrl: string;             // https://...
  category: 'tin-tuc' | 'cong-nghe' | 'kinh-doanh' | 'giai-tri' | 'the-thao' | 'doi-song';
  region: 'domestic' | 'international';
  language: AppLanguage;
  enabled: boolean;           // Bật/tắt nguồn
  icon?: string;
  description?: string;
}

export interface UserPreference {
  key: string;                // 'language', 'theme', 'user_interest_vector', 'ai_settings', 'active_region'
  value: any;
}

export interface AISettings {
  enabled: boolean;
  modelName: string;
  localLlmEndpoint?: string;  // Ollama or LM Studio http://localhost:11434
  autoSummarize: boolean;
}

export interface CustomWallpaper {
  id: string;
  name: string;
  source: 'upload' | 'url' | 'catalog';
  sourceUrl?: string;
  dataUrl: string;            // WebP compressed data URL stored locally in IndexedDB
  sizeBytes: number;
  author?: string;
  authorUrl?: string;
  license?: string;
  createdAt: Date;
}

export interface CustomAudioTrack {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;                 // Audio binary stored locally in IndexedDB (100% offline, Local-First)
  createdAt: Date;
}
