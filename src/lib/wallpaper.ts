import { db } from './db';
import { CustomWallpaper } from '@/types';

export type WallpaperPresetId =
  | 'none'
  | 'aurora-indigo'
  | 'sunset-prism'
  | 'cyber-emerald'
  | 'mist-grid'
  | 'paper-glow';

export interface WallpaperSettings {
  mode: 'none' | 'preset' | 'custom';
  presetId: WallpaperPresetId;
  customId?: string;
  blur: number;            // 0..16 px
  overlay: number;         // 0..80 %
  cardOpacity: number;     // 70..100 %
  disableOnReader: boolean;
}

export const DEFAULT_WALLPAPER_SETTINGS: WallpaperSettings = {
  mode: 'none',
  presetId: 'none',
  blur: 4,
  overlay: 35,
  cardOpacity: 84,
  disableOnReader: true,
};

export interface WallpaperPreset {
  id: WallpaperPresetId;
  label: string;
  darkCss: string;
  lightCss: string;
  defaultBlur: number;
  defaultOverlay: number;
  defaultCardOpacity: number;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'none',
    label: 'Trơn mặc định',
    darkCss: 'none',
    lightCss: 'none',
    defaultBlur: 0,
    defaultOverlay: 0,
    defaultCardOpacity: 100,
  },
  {
    id: 'aurora-indigo',
    label: 'Cực quang xanh',
    darkCss:
      'radial-gradient(circle at 15% 15%, rgba(56,189,248,0.38), transparent 45%), radial-gradient(circle at 85% 20%, rgba(99,102,241,0.42), transparent 48%), radial-gradient(circle at 50% 85%, rgba(168,85,247,0.32), transparent 52%), linear-gradient(160deg, #060b19 0%, #0f172a 55%, #16133a 100%)',
    lightCss:
      'radial-gradient(circle at 12% 18%, rgba(56,189,248,0.30), transparent 45%), radial-gradient(circle at 88% 22%, rgba(99,102,241,0.28), transparent 48%), radial-gradient(circle at 50% 88%, rgba(168,85,247,0.22), transparent 55%), linear-gradient(160deg, #eef6ff 0%, #f1f5ff 55%, #f5f0ff 100%)',
    defaultBlur: 0,
    defaultOverlay: 10,
    defaultCardOpacity: 82,
  },
  {
    id: 'sunset-prism',
    label: 'Hoàng hôn ấm',
    darkCss:
      'radial-gradient(circle at 20% 10%, rgba(251,146,60,0.36), transparent 45%), radial-gradient(circle at 82% 28%, rgba(244,63,94,0.34), transparent 48%), radial-gradient(circle at 48% 90%, rgba(99,102,241,0.32), transparent 55%), linear-gradient(165deg, #160c14 0%, #1d1226 55%, #0f172a 100%)',
    lightCss:
      'radial-gradient(circle at 18% 12%, rgba(251,146,60,0.32), transparent 46%), radial-gradient(circle at 84% 28%, rgba(244,114,182,0.28), transparent 48%), radial-gradient(circle at 50% 90%, rgba(129,140,248,0.22), transparent 55%), linear-gradient(165deg, #fff7ed 0%, #fdf2f8 55%, #eef2ff 100%)',
    defaultBlur: 0,
    defaultOverlay: 12,
    defaultCardOpacity: 84,
  },
  {
    id: 'cyber-emerald',
    label: 'Ngọc lục bảo',
    darkCss:
      'radial-gradient(circle at 18% 16%, rgba(16,185,129,0.34), transparent 46%), radial-gradient(circle at 85% 24%, rgba(6,182,212,0.34), transparent 48%), radial-gradient(circle at 45% 88%, rgba(59,130,246,0.25), transparent 52%), linear-gradient(160deg, #041312 0%, #091a20 55%, #0b1120 100%)',
    lightCss:
      'radial-gradient(circle at 16% 16%, rgba(16,185,129,0.26), transparent 46%), radial-gradient(circle at 85% 24%, rgba(6,182,212,0.25), transparent 48%), radial-gradient(circle at 45% 88%, rgba(59,130,246,0.18), transparent 52%), linear-gradient(160deg, #ecfdf5 0%, #ecfeff 55%, #eff6ff 100%)',
    defaultBlur: 0,
    defaultOverlay: 10,
    defaultCardOpacity: 84,
  },
  {
    id: 'mist-grid',
    label: 'Lưới công nghệ',
    darkCss:
      'radial-gradient(rgba(148,163,184,0.24) 1px, transparent 1px), radial-gradient(circle at 80% 0%, rgba(59,130,246,0.28), transparent 48%), radial-gradient(circle at 10% 100%, rgba(14,165,233,0.22), transparent 50%), linear-gradient(180deg, #090e1a 0%, #0f172a 100%)',
    lightCss:
      'radial-gradient(rgba(100,116,139,0.22) 1px, transparent 1px), radial-gradient(circle at 80% 0%, rgba(59,130,246,0.20), transparent 48%), radial-gradient(circle at 10% 100%, rgba(14,165,233,0.16), transparent 50%), linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)',
    defaultBlur: 0,
    defaultOverlay: 8,
    defaultCardOpacity: 86,
  },
  {
    id: 'paper-glow',
    label: 'Ánh cát dịu',
    darkCss:
      'radial-gradient(circle at 50% 0%, rgba(217,119,6,0.22), transparent 55%), radial-gradient(circle at 15% 85%, rgba(120,113,108,0.26), transparent 52%), linear-gradient(180deg, #161412 0%, #1c1917 60%, #0f0e0d 100%)',
    lightCss:
      'radial-gradient(circle at 50% 0%, rgba(245,158,11,0.20), transparent 55%), radial-gradient(circle at 15% 85%, rgba(168,162,158,0.22), transparent 52%), linear-gradient(180deg, #fdf8ee 0%, #f5efe2 60%, #efe6d5 100%)',
    defaultBlur: 0,
    defaultOverlay: 8,
    defaultCardOpacity: 88,
  },
];

export const WALLPAPER_EVENT = 'newme:wallpaper-changed';

export function emitWallpaperChanged(settings: WallpaperSettings) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<WallpaperSettings>(WALLPAPER_EVENT, { detail: settings }));
  }
}

export async function getWallpaperSettings(): Promise<WallpaperSettings> {
  try {
    const saved = await db.preferences.get('wallpaper_settings');
    if (saved?.value && typeof saved.value === 'object') {
      return { ...DEFAULT_WALLPAPER_SETTINGS, ...saved.value };
    }
  } catch {
    // ignore read error
  }
  return { ...DEFAULT_WALLPAPER_SETTINGS };
}

export async function saveWallpaperSettings(settings: WallpaperSettings): Promise<void> {
  await db.preferences.put({ key: 'wallpaper_settings', value: settings });
  emitWallpaperChanged(settings);
}

/**
 * Nén ảnh về WebP tối đa 1080px để lưu gọn trong IndexedDB (tránh nặng bộ nhớ thiết bị).
 */
export async function compressImageToDataUrl(
  blob: Blob,
  maxDimension: number = 1080,
  quality: number = 0.78
): Promise<{ dataUrl: string; sizeBytes: number }> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc định dạng ảnh này'));
      el.src = objectUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo bộ xử lý ảnh');
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    return { dataUrl, sizeBytes: approxBytes };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function addUploadedWallpaper(file: File): Promise<CustomWallpaper> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ảnh quá lớn (tối đa 12 MB).');
  }
  const { dataUrl, sizeBytes } = await compressImageToDataUrl(file);
  const item: CustomWallpaper = {
    id: `wp-${Date.now()}`,
    name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Ảnh của tôi',
    source: 'upload',
    dataUrl,
    sizeBytes,
    createdAt: new Date(),
  };
  await db.wallpapers.put(item);
  return item;
}

export async function addWallpaperFromUrl(rawUrl: string): Promise<CustomWallpaper> {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Đường dẫn ảnh không hợp lệ.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Chỉ hỗ trợ đường dẫn http/https.');
  }

  // Thử tải trực tiếp trước, nếu bị CORS chặn thì đi qua proxy cục bộ (khi chạy localhost)
  const candidates = [parsed.toString()];
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    candidates.push(`http://localhost:3031/?url=${encodeURIComponent(parsed.toString())}`);
  }

  let blob: Blob | null = null;
  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(candidate, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (contentType && !contentType.startsWith('image/')) {
        throw new Error('URL không trỏ tới tệp hình ảnh.');
      }
      const nextBlob = await res.blob();
      if (nextBlob.size > 0) {
        blob = nextBlob;
        break;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (!blob) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Không thể tải ảnh từ URL này (có thể bị chặn CORS).');
  }

  const { dataUrl, sizeBytes } = await compressImageToDataUrl(blob);
  const pathName = parsed.pathname.split('/').pop() || parsed.hostname;
  const item: CustomWallpaper = {
    id: `wp-${Date.now()}`,
    name: decodeURIComponent(pathName).replace(/\.[^.]+$/, '').slice(0, 40) || 'Ảnh tải về',
    source: 'url',
    sourceUrl: parsed.toString(),
    dataUrl,
    sizeBytes,
    createdAt: new Date(),
  };
  await db.wallpapers.put(item);
  return item;
}

export async function deleteCustomWallpaper(id: string): Promise<void> {
  await db.wallpapers.delete(id);
  const current = await getWallpaperSettings();
  if (current.mode === 'custom' && current.customId === id) {
    await saveWallpaperSettings({ ...DEFAULT_WALLPAPER_SETTINGS });
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
