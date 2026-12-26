import { db } from './db';
import { CustomWallpaper } from '@/types';
import { compressImageToDataUrl } from './wallpaper';

export type WallpaperCategory = 'all' | 'abstract' | 'nature' | 'sky' | 'architecture' | 'minimal';

export interface WallpaperSearchItem {
  id: string;
  title: string;
  category: Exclude<WallpaperCategory, 'all'>;
  thumbUrl: string;
  downloadUrl: string;
  author: string;
  authorUrl?: string;
  license: string;
  provider: 'curated' | 'pexels' | 'unsplash';
  tags: string[];
}

export const WALLPAPER_CATEGORIES: { id: WallpaperCategory; label: string; query: string }[] = [
  { id: 'all', label: 'Tất cả', query: 'modern abstract minimal' },
  { id: 'abstract', label: 'Trừu tượng', query: 'abstract gradient dark' },
  { id: 'nature', label: 'Thiên nhiên', query: 'mist forest nature minimal' },
  { id: 'sky', label: 'Bầu trời', query: 'aurora night sky stars' },
  { id: 'architecture', label: 'Kiến trúc', query: 'minimal modern architecture' },
  { id: 'minimal', label: 'Tối giản', query: 'minimal geometric texture' },
];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * 12 hình nền nghệ thuật hiện đại được tạo bằng vector SVG chuẩn CC0:
 * - Tải tức thì, không lo 404, không tốn dung lượng APK/AAB
 * - Độ nét tuyệt đối ở mọi màn hình (Retina / 2K / 4K)
 * - 100% an toàn bản quyền thương mại (CCS Standard v5.1 mục 1.8)
 */
const RAW_CURATED: WallpaperSearchItem[] = [
  {
    id: 'cur-neon-wave',
    title: 'Sóng xanh Neon',
    category: 'abstract',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['song', 'wave', 'neon', 'xanh', 'blue', 'abstract', 'modern', 'toi', 'dark'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#050b1c"/><stop offset="50%" stop-color="#0b1a3d"/><stop offset="100%" stop-color="#071024"/>
          </linearGradient>
          <linearGradient id="w1" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.55"/><stop offset="100%" stop-color="#6366f1" stop-opacity="0.35"/>
          </linearGradient>
          <linearGradient id="w2" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.4"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0.3"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <circle cx="720" cy="280" r="320" fill="#38bdf8" opacity="0.16"/>
        <path d="M0,780 C220,620 480,960 900,720 L900,1600 L0,1600 Z" fill="url(#w1)"/>
        <path d="M0,980 C280,1140 560,820 900,980 L900,1600 L0,1600 Z" fill="url(#w2)"/>
        <path d="M0,1180 C300,1040 620,1320 900,1120 L900,1600 L0,1600 Z" fill="#0f172a" opacity="0.65"/>
      </svg>
    `),
  },
  {
    id: 'cur-purple-aurora',
    title: 'Cực quang tím đêm',
    category: 'sky',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['cuc quang', 'aurora', 'tim', 'purple', 'bau troi', 'sky', 'night', 'stars'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#070414"/><stop offset="55%" stop-color="#170f38"/><stop offset="100%" stop-color="#091124"/>
          </linearGradient>
          <radialGradient id="g1" cx="25%" cy="22%" r="55%"><stop offset="0%" stop-color="#c084fc" stop-opacity="0.52"/><stop offset="100%" stop-color="#c084fc" stop-opacity="0"/></radialGradient>
          <radialGradient id="g2" cx="80%" cy="38%" r="52%"><stop offset="0%" stop-color="#22d3ee" stop-opacity="0.40"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <rect width="900" height="1600" fill="url(#g1)"/>
        <rect width="900" height="1600" fill="url(#g2)"/>
        <g fill="#ffffff" opacity="0.6">
          <circle cx="120" cy="180" r="2"/><circle cx="290" cy="110" r="1.6"/><circle cx="510" cy="220" r="2.2"/>
          <circle cx="710" cy="140" r="1.5"/><circle cx="640" cy="360" r="1.8"/><circle cx="190" cy="420" r="1.4"/>
          <circle cx="810" cy="520" r="2"/><circle cx="380" cy="310" r="1.2"/><circle cx="440" cy="95" r="1.5"/>
        </g>
        <path d="M0,1300 L210,1180 L430,1260 L670,1120 L900,1240 L900,1600 L0,1600 Z" fill="#050814"/>
      </svg>
    `),
  },
  {
    id: 'cur-mist-peaks',
    title: 'Đỉnh núi sương mù',
    category: 'nature',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['nui', 'mountain', 'suong', 'mist', 'thien nhien', 'nature', 'minimal', 'calm'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f172a"/><stop offset="45%" stop-color="#334155"/><stop offset="75%" stop-color="#64748b"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#sky)"/>
        <circle cx="450" cy="420" r="130" fill="#e2e8f0" opacity="0.22"/>
        <path d="M0,900 L240,680 L520,860 L760,640 L900,760 L900,1600 L0,1600 Z" fill="#475569" opacity="0.7"/>
        <path d="M0,1040 L290,840 L540,1010 L900,820 L900,1600 L0,1600 Z" fill="#334155" opacity="0.82"/>
        <path d="M0,1180 L340,1020 L620,1180 L900,1030 L900,1600 L0,1600 Z" fill="#1e293b" opacity="0.92"/>
        <path d="M0,1340 L420,1220 L900,1350 L900,1600 L0,1600 Z" fill="#0f172a"/>
      </svg>
    `),
  },
  {
    id: 'cur-prism-glass',
    title: 'Ánh sáng lăng kính',
    category: 'abstract',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['prism', 'glass', 'lang kinh', 'modern', 'abstract', 'colorful', 'kinh mo'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#090d16"/><stop offset="100%" stop-color="#111827"/>
          </linearGradient>
          <linearGradient id="p1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#ec4899" stop-opacity="0.22"/>
          </linearGradient>
          <linearGradient id="p2" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.42"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0.24"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <polygon points="100,180 760,340 420,980" fill="url(#p1)"/>
        <polygon points="820,620 200,780 620,1440" fill="url(#p2)"/>
        <circle cx="450" cy="800" r="240" fill="#ffffff" opacity="0.04"/>
      </svg>
    `),
  },
  {
    id: 'cur-desert-dunes',
    title: 'Đồi cát hoàng hôn',
    category: 'nature',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['cat', 'desert', 'dune', 'hoang hon', 'sunset', 'warm', 'nature', 'am'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2c1623"/><stop offset="45%" stop-color="#9a3412"/><stop offset="75%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#sky)"/>
        <circle cx="450" cy="640" r="145" fill="#fef3c7" opacity="0.55"/>
        <path d="M0,920 Q280,760 580,940 T900,880 L900,1600 L0,1600 Z" fill="#92400e"/>
        <path d="M0,1110 Q320,960 660,1160 T900,1080 L900,1600 L0,1600 Z" fill="#78350f"/>
        <path d="M0,1300 Q340,1190 900,1340 L900,1600 L0,1600 Z" fill="#451a03"/>
      </svg>
    `),
  },
  {
    id: 'cur-arch-shadow',
    title: 'Hình học kiến trúc',
    category: 'architecture',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['kien truc', 'architecture', 'minimal', 'toi gian', 'geometric', 'shadow'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#1f2937"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <path d="M180,1600 L180,680 A270,270 0 0,1 720,680 L720,1600 Z" fill="#0f172a" opacity="0.9"/>
        <path d="M260,1600 L260,720 A190,190 0 0,1 640,720 L640,1600 Z" fill="#1e293b" opacity="0.7"/>
        <line x1="0" y1="360" x2="900" y2="180" stroke="#60a5fa" stroke-opacity="0.25" stroke-width="2"/>
        <line x1="0" y1="440" x2="900" y2="260" stroke="#93c5fd" stroke-opacity="0.14" stroke-width="1.5"/>
      </svg>
    `),
  },
  {
    id: 'cur-pine-fog',
    title: 'Rừng thông sương xanh',
    category: 'nature',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['rung', 'forest', 'pine', 'thong', 'xanh', 'green', 'emerald', 'nature'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#052e2b"/><stop offset="50%" stop-color="#0f766e"/><stop offset="100%" stop-color="#042f2e"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <circle cx="450" cy="400" r="260" fill="#5eead4" opacity="0.15"/>
        <path d="M0,1050 Q260,920 540,1040 T900,960 L900,1600 L0,1600 Z" fill="#115e59" opacity="0.75"/>
        <path d="M0,1220 Q300,1110 620,1230 T900,1150 L900,1600 L0,1600 Z" fill="#0f3d39" opacity="0.88"/>
        <path d="M0,1380 L900,1320 L900,1600 L0,1600 Z" fill="#041c1a"/>
      </svg>
    `),
  },
  {
    id: 'cur-midnight-horizon',
    title: 'Đường chân trời đêm',
    category: 'sky',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['chan troi', 'horizon', 'dem', 'night', 'sky', 'blue', 'calm', 'minimal'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#020617"/><stop offset="52%" stop-color="#0f172a"/><stop offset="72%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#030712"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <rect x="0" y="1080" width="900" height="4" fill="#93c5fd" opacity="0.6"/>
        <ellipse cx="450" cy="1082" rx="340" ry="70" fill="#60a5fa" opacity="0.28"/>
      </svg>
    `),
  },
  {
    id: 'cur-minimal-rings',
    title: 'Vòng tròn đồng tâm',
    category: 'minimal',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['minimal', 'toi gian', 'circle', 'rings', 'geometric', 'modern', 'dark'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <rect width="900" height="1600" fill="#090d16"/>
        <g fill="none" stroke="#3b82f6">
          <circle cx="450" cy="760" r="140" stroke-opacity="0.45" stroke-width="2"/>
          <circle cx="450" cy="760" r="240" stroke-opacity="0.30" stroke-width="2"/>
          <circle cx="450" cy="760" r="360" stroke-opacity="0.20" stroke-width="2"/>
          <circle cx="450" cy="760" r="500" stroke-opacity="0.12" stroke-width="2"/>
          <circle cx="450" cy="760" r="660" stroke-opacity="0.08" stroke-width="2"/>
        </g>
        <circle cx="450" cy="760" r="95" fill="#2563eb" opacity="0.22"/>
      </svg>
    `),
  },
  {
    id: 'cur-city-bokeh',
    title: 'Ánh đèn thành phố',
    category: 'architecture',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['city', 'thanh pho', 'bokeh', 'den', 'lights', 'night', 'architecture'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <rect width="900" height="1600" fill="#0b0f1c"/>
        <circle cx="180" cy="420" r="120" fill="#f59e0b" opacity="0.20"/>
        <circle cx="690" cy="320" r="150" fill="#38bdf8" opacity="0.20"/>
        <circle cx="320" cy="960" r="160" fill="#ec4899" opacity="0.16"/>
        <circle cx="720" cy="1120" r="180" fill="#6366f1" opacity="0.22"/>
        <circle cx="520" cy="680" r="95" fill="#fbbf24" opacity="0.18"/>
        <circle cx="220" cy="1280" r="110" fill="#14b8a6" opacity="0.18"/>
      </svg>
    `),
  },
  {
    id: 'cur-paper-arch',
    title: 'Lớp giấy tối giản',
    category: 'minimal',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['paper', 'giay', 'pastel', 'light', 'sang', 'minimal', 'sepia', 'clean'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <rect width="900" height="1600" fill="#f4efe6"/>
        <path d="M0,480 Q420,340 900,520 L900,1600 L0,1600 Z" fill="#ebe1d1"/>
        <path d="M0,840 Q480,680 900,900 L900,1600 L0,1600 Z" fill="#dfd2bc"/>
        <path d="M0,1220 Q420,1080 900,1260 L900,1600 L0,1600 Z" fill="#d1c0a5"/>
      </svg>
    `),
  },
  {
    id: 'cur-sky-bloom',
    title: 'Mây xanh bình minh',
    category: 'sky',
    author: 'Newme Studio',
    license: 'CC0',
    provider: 'curated',
    tags: ['may', 'cloud', 'sky', 'binh minh', 'sang', 'light', 'blue', 'calm'],
    thumbUrl: '',
    downloadUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#dbeafe"/><stop offset="55%" stop-color="#e0f2fe"/><stop offset="100%" stop-color="#fce7f3"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1600" fill="url(#bg)"/>
        <circle cx="240" cy="480" r="240" fill="#ffffff" opacity="0.55"/>
        <circle cx="680" cy="720" r="260" fill="#ffffff" opacity="0.48"/>
        <circle cx="360" cy="1120" r="280" fill="#fde68a" opacity="0.28"/>
      </svg>
    `),
  },
];

export const CURATED_WALLPAPERS: WallpaperSearchItem[] = RAW_CURATED.map((item) => ({
  ...item,
  thumbUrl: item.downloadUrl,
}));

export function searchCuratedWallpapers(
  query: string = '',
  category: WallpaperCategory = 'all'
): WallpaperSearchItem[] {
  const q = query.trim().toLowerCase();
  return CURATED_WALLPAPERS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    const haystack = [item.title, item.category, ...item.tags].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

export interface OnlineSearchResult {
  items: WallpaperSearchItem[];
  provider: 'pexels' | 'unsplash' | 'curated';
  note?: string;
}

/**
 * Tìm kiếm hình nền online qua Cloudflare Worker (nếu đã cấu hình proxy URL có /wallpapers).
 * Không nhúng API key vào client (tuân thủ CCS Standard v5.1 mục 1.1).
 * Tự động fallback về kho ảnh CC0 chọn lọc nếu Worker chưa gắn key hoặc mất mạng.
 */
export async function searchWallpapers(
  query: string,
  category: WallpaperCategory
): Promise<OnlineSearchResult> {
  const curated = searchCuratedWallpapers(query, category);

  // Kiểm tra Worker endpoint từ cài đặt proxy hiện có
  let workerBase = '';
  try {
    const customProxy = await db.preferences.get('custom_cors_proxy');
    if (customProxy && typeof customProxy.value === 'string' && customProxy.value.trim()) {
      const parsed = new URL(customProxy.value.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        workerBase = parsed.origin;
      }
    }
  } catch {
    // ignore invalid URL
  }

  if (!workerBase) {
    return {
      items: curated,
      provider: 'curated',
      note: 'Đang dùng kho CC0 có sẵn (offline). Gắn Cloudflare Worker có PEXELS_API_KEY / UNSPLASH_ACCESS_KEY trong mục Proxy để tìm ảnh thực không giới hạn.',
    };
  }

  const catQuery = WALLPAPER_CATEGORIES.find((c) => c.id === category)?.query || 'minimal';
  const effectiveQuery = query.trim() || catQuery;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const endpoint = `${workerBase}/wallpapers?q=${encodeURIComponent(effectiveQuery)}&per_page=12`;
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.items) && data.items.length > 0) {
        return {
          items: data.items,
          provider: data.provider === 'unsplash' ? 'unsplash' : 'pexels',
        };
      }
    }

    return {
      items: curated,
      provider: 'curated',
      note: 'Worker chưa cấu hình API key hình nền hoặc không có kết quả online — đang hiển thị kho CC0 có sẵn.',
    };
  } catch {
    return {
      items: curated,
      provider: 'curated',
      note: 'Không kết nối được nguồn online — đang hiển thị kho CC0 ngoại tuyến.',
    };
  }
}

/**
 * Tải hình nền từ kho Khám phá (SVG CC0 hoặc ảnh Pexels/Unsplash) vào IndexedDB để dùng offline.
 */
export async function saveCatalogWallpaper(item: WallpaperSearchItem): Promise<CustomWallpaper> {
  // SVG CC0 có sẵn: lưu trực tiếp (nhẹ hơn cả PNG/WebP, siêu nét)
  if (item.provider === 'curated' && item.downloadUrl.startsWith('data:image/svg+xml')) {
    const saved: CustomWallpaper = {
      id: `wp-${item.id}`,
      name: item.title,
      source: 'catalog',
      dataUrl: item.downloadUrl,
      sizeBytes: item.downloadUrl.length,
      author: item.author,
      authorUrl: item.authorUrl,
      license: item.license,
      createdAt: new Date(),
    };
    await db.wallpapers.put(saved);
    return saved;
  }

  // Ảnh Pexels/Unsplash từ mạng: tải về & nén WebP lưu offline kèm ghi công tác giả
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  const res = await fetch(item.downloadUrl, { signal: controller.signal });
  clearTimeout(timer);
  if (!res.ok) {
    throw new Error(`Không thể tải ảnh (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  const { dataUrl, sizeBytes } = await compressImageToDataUrl(blob);

  const saved: CustomWallpaper = {
    id: `wp-${item.id}`,
    name: item.title.slice(0, 40),
    source: 'catalog',
    sourceUrl: item.downloadUrl,
    dataUrl,
    sizeBytes,
    author: item.author,
    authorUrl: item.authorUrl,
    license: item.license,
    createdAt: new Date(),
  };
  await db.wallpapers.put(saved);
  return saved;
}
