'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Palette,
  Sparkles,
  Upload,
  Link as LinkIcon,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Loader2,
  Eye,
  Clock,
  Search,
  Download,
  Compass,
} from 'lucide-react';
import { db } from '@/lib/db';
import { CustomWallpaper } from '@/types';
import {
  DEFAULT_WALLPAPER_SETTINGS,
  WALLPAPER_PRESETS,
  WallpaperPreset,
  WallpaperSettings,
  addUploadedWallpaper,
  addWallpaperFromUrl,
  deleteCustomWallpaper,
  formatBytes,
  getWallpaperSettings,
  saveWallpaperSettings,
} from '@/lib/wallpaper';
import {
  CURATED_WALLPAPERS,
  WALLPAPER_CATEGORIES,
  WallpaperCategory,
  WallpaperSearchItem,
  saveCatalogWallpaper,
  searchWallpapers,
} from '@/lib/wallpaperCatalog';
import { THEME_OPTIONS, ThemeMode, applyThemeToDocument } from '@/components/layout/ThemeSync';
import { useToast } from '@/components/ui/ToastProvider';

interface WallpaperSectionProps {
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
}

export function WallpaperSection({ theme, onThemeChange }: WallpaperSectionProps) {
  const { showToast, confirmAction } = useToast();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'presets' | 'discover' | 'custom'>('presets');
  const [settings, setSettings] = useState<WallpaperSettings>(DEFAULT_WALLPAPER_SETTINGS);
  const [customWallpapers, setCustomWallpapers] = useState<CustomWallpaper[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  // Discover / Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>('all');
  const [discoverItems, setDiscoverItems] = useState<WallpaperSearchItem[]>(CURATED_WALLPAPERS);
  const [discoverProvider, setDiscoverProvider] = useState<'curated' | 'pexels' | 'unsplash'>('curated');
  const [discoverNote, setDiscoverNote] = useState<string>('');
  const [isSearching, setIsSearching] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadData = async () => {
    const [savedSettings, items] = await Promise.all([
      getWallpaperSettings(),
      db.wallpapers.orderBy('createdAt').reverse().toArray(),
    ]);
    setSettings(savedSettings);
    setCustomWallpapers(items);
  };

  useEffect(() => {
    loadData();
  }, []);

  const commitSettings = async (next: WallpaperSettings) => {
    setSettings(next);
    await saveWallpaperSettings(next);
  };

  const handleSelectTheme = async (mode: ThemeMode) => {
    onThemeChange(mode);
    applyThemeToDocument(mode);
    await db.preferences.put({ key: 'theme', value: mode });
  };

  const handleSelectPreset = async (preset: WallpaperPreset) => {
    if (preset.id === 'none') {
      await commitSettings({
        ...settings,
        mode: 'none',
        presetId: 'none',
        customId: undefined,
        blur: 0,
        overlay: 0,
        cardOpacity: 100,
      });
      return;
    }
    await commitSettings({
      ...settings,
      mode: 'preset',
      presetId: preset.id,
      customId: undefined,
      blur: preset.defaultBlur,
      overlay: preset.defaultOverlay,
      cardOpacity: preset.defaultCardOpacity,
    });
  };

  const handleSelectCustom = async (item: CustomWallpaper) => {
    await commitSettings({
      ...settings,
      mode: 'custom',
      presetId: 'none',
      customId: item.id,
      blur: settings.mode === 'custom' ? settings.blur : 2,
      overlay: settings.mode === 'custom' ? settings.overlay : 32,
      cardOpacity: settings.mode === 'custom' ? settings.cardOpacity : 82,
    });
  };

  const runSearch = async (query: string, category: WallpaperCategory) => {
    setIsSearching(true);
    try {
      const result = await searchWallpapers(query, category);
      setDiscoverItems(result.items);
      setDiscoverProvider(result.provider);
      setDiscoverNote(result.note || '');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(searchQuery, selectedCategory);
  };

  const handleCategoryChange = (cat: WallpaperCategory) => {
    setSelectedCategory(cat);
    runSearch(searchQuery, cat);
  };

  const handleApplyCatalogItem = async (item: WallpaperSearchItem) => {
    setDownloadingId(item.id);
    try {
      const saved = await saveCatalogWallpaper(item);
      setCustomWallpapers((prev) => [saved, ...prev.filter((w) => w.id !== saved.id)]);
      await commitSettings({
        ...settings,
        mode: 'custom',
        presetId: 'none',
        customId: saved.id,
        blur: item.provider === 'curated' ? 0 : 3,
        overlay: item.provider === 'curated' ? 14 : 36,
        cardOpacity: 82,
      });
      showToast(`Đã lưu & áp dụng "${item.title}"`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải hình nền';
      showToast(msg, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsBusy(true);
    try {
      const saved = await addUploadedWallpaper(file);
      setCustomWallpapers((prev) => [saved, ...prev]);
      await commitSettings({
        ...settings,
        mode: 'custom',
        presetId: 'none',
        customId: saved.id,
        blur: 4,
        overlay: 38,
        cardOpacity: 82,
      });
      showToast(`Đã lưu & áp dụng nền (${formatBytes(saved.sizeBytes)})`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải ảnh lên';
      showToast(msg, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDownloadFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setIsBusy(true);
    try {
      const saved = await addWallpaperFromUrl(urlInput);
      setCustomWallpapers((prev) => [saved, ...prev]);
      setUrlInput('');
      await commitSettings({
        ...settings,
        mode: 'custom',
        presetId: 'none',
        customId: saved.id,
        blur: 4,
        overlay: 38,
        cardOpacity: 82,
      });
      showToast(`Đã tải nền offline (${formatBytes(saved.sizeBytes)})`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải ảnh từ URL';
      showToast(msg, 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteWallpaper = async (item: CustomWallpaper) => {
    const ok = await confirmAction({
      title: 'Xóa hình nền',
      message: `Xóa "${item.name}" khỏi bộ nhớ thiết bị?`,
      destructive: true,
    });
    if (!ok) return;

    await deleteCustomWallpaper(item.id);
    setCustomWallpapers((prev) => prev.filter((w) => w.id !== item.id));
    if (settings.mode === 'custom' && settings.customId === item.id) {
      setSettings({ ...DEFAULT_WALLPAPER_SETTINGS });
    }
    showToast('Đã xóa hình nền', 'success');
  };

  const handleCleanUnusedWallpapers = async () => {
    const unused = customWallpapers.filter(
      (w) => !(settings.mode === 'custom' && settings.customId === w.id)
    );
    if (unused.length === 0) {
      showToast('Không có hình nền thừa nào để dọn', 'info');
      return;
    }
    const ok = await confirmAction({
      title: 'Dọn ảnh không dùng',
      message: `Xóa ${unused.length} hình nền không còn sử dụng để giải phóng bộ nhớ?`,
      destructive: true,
    });
    if (!ok) return;

    await db.wallpapers.bulkDelete(unused.map((w) => w.id));
    setCustomWallpapers((prev) =>
      prev.filter((w) => settings.mode === 'custom' && settings.customId === w.id)
    );
    showToast(`Đã dọn ${unused.length} hình nền`, 'success');
  };

  const handleReset = async () => {
    await commitSettings({ ...DEFAULT_WALLPAPER_SETTINGS });
    showToast('Đã khôi phục nền mặc định', 'info');
  };

  const isDark =
    theme === 'dark' ||
    theme === 'midnight' ||
    theme === 'oled' ||
    (theme === 'system' &&
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  const previewPreset =
    settings.mode === 'preset'
      ? WALLPAPER_PRESETS.find((p) => p.id === settings.presetId)
      : undefined;
  const previewCustom =
    settings.mode === 'custom'
      ? customWallpapers.find((w) => w.id === settings.customId)
      : undefined;
  const hasPreviewBg = !!previewCustom || (!!previewPreset && previewPreset.id !== 'none');

  const previewCardBg = hasPreviewBg
    ? isDark
      ? `rgba(17, 24, 39, ${settings.cardOpacity / 100})`
      : `rgba(255, 255, 255, ${settings.cardOpacity / 100})`
    : 'var(--card)';

  const previewOverlay = isDark
    ? `rgba(6, 10, 20, ${settings.overlay / 100})`
    : `rgba(255, 255, 255, ${settings.overlay / 100})`;

  const totalSavedBytes = customWallpapers.reduce((sum, w) => sum + (w.sizeBytes || 0), 0);

  return (
    <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary font-semibold text-sm">
          <Palette className="w-4 h-4" />
          <span>Giao diện & Nền bảng tin</span>
        </div>
        {settings.mode !== 'none' && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            title="Khôi phục nền mặc định"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Mặc định</span>
          </button>
        )}
      </div>

      {/* Mini Live Preview */}
      <div className="relative rounded-2xl overflow-hidden border border-border/60 p-3.5 h-28 flex items-center">
        <div
          className="absolute inset-0"
          style={
            previewCustom
              ? {
                  backgroundImage: `url("${previewCustom.dataUrl}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: settings.blur > 0 ? `blur(${settings.blur}px)` : undefined,
                  transform: settings.blur > 0 ? 'scale(1.08)' : undefined,
                }
              : previewPreset && previewPreset.id !== 'none'
              ? {
                  backgroundImage: isDark ? previewPreset.darkCss : previewPreset.lightCss,
                  backgroundSize:
                    previewPreset.id === 'mist-grid'
                      ? '16px 16px, cover, cover, cover'
                      : 'cover',
                  filter: settings.blur > 0 ? `blur(${settings.blur}px)` : undefined,
                }
              : { backgroundColor: 'var(--background)' }
          }
        />
        {hasPreviewBg && (
          <div className="absolute inset-0" style={{ backgroundColor: previewOverlay }} />
        )}

        <div
          className="relative z-10 w-full rounded-xl p-2.5 border border-white/15 shadow-sm"
          style={{
            backgroundColor: previewCardBg,
            backdropFilter: hasPreviewBg ? 'blur(12px)' : undefined,
          }}
        >
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
            <span className="font-semibold text-primary">Newme Preview</span>
            <span>•</span>
            <span className="inline-flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" /> 2p đọc
            </span>
          </div>
          <p className="text-xs font-semibold text-foreground line-clamp-1">
            {previewCustom?.author
              ? `Nền: ${previewCustom.name} • ${previewCustom.author}`
              : 'Giao diện kính mờ hiện đại, dễ đọc mỗi ngày'}
          </p>
        </div>
      </div>

      {/* Theme Palette Chips */}
      <div>
        <span className="text-[11px] font-medium text-muted-foreground block mb-2">
          Bảng màu chủ đạo
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {THEME_OPTIONS.map((opt) => {
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => handleSelectTheme(opt.id)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-[11px] font-medium transition-all ${
                  isSelected
                    ? 'border-primary bg-primary/10 text-primary font-bold'
                    : 'border-border/60 bg-muted/30 hover:bg-muted text-foreground'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow-xs"
                  style={{ background: opt.swatch }}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Segmented Tabs: Có sẵn / Khám phá / Đã tải */}
      <div className="flex bg-muted/60 p-1 rounded-xl text-[11px] font-medium">
        <button
          onClick={() => setTab('presets')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
            tab === 'presets'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Có sẵn</span>
        </button>
        <button
          onClick={() => setTab('discover')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
            tab === 'discover'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-primary" />
          <span>Khám phá</span>
        </button>
        <button
          onClick={() => setTab('custom')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
            tab === 'custom'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Upload className="w-3.5 h-3.5 text-primary" />
          <span>Đã tải ({customWallpapers.length})</span>
        </button>
      </div>

      {/* Tab 1: Modern Presets */}
      {tab === 'presets' && (
        <div className="grid grid-cols-2 gap-2">
          {WALLPAPER_PRESETS.map((preset) => {
            const isSelected =
              (preset.id === 'none' && settings.mode === 'none') ||
              (settings.mode === 'preset' && settings.presetId === preset.id);
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`group relative rounded-xl overflow-hidden border text-left transition-all ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/30'
                    : 'border-border/60 hover:border-primary/40'
                }`}
              >
                <div
                  className="h-14 w-full"
                  style={
                    preset.id === 'none'
                      ? { backgroundColor: 'var(--background)' }
                      : {
                          backgroundImage: isDark ? preset.darkCss : preset.lightCss,
                          backgroundSize:
                            preset.id === 'mist-grid'
                              ? '14px 14px, cover, cover, cover'
                              : 'cover',
                        }
                  }
                />
                <div className="px-2 py-1.5 flex items-center justify-between bg-muted/40 text-[11px] font-medium">
                  <span className="truncate">{preset.label}</span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab 2: Discover & Search (CC0 curated + Worker Pexels/Unsplash) */}
      {tab === 'discover' && (
        <div className="space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm: cực quang, núi, tối giản..."
                className="w-full pl-8 pr-2.5 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Tìm'}
            </button>
          </form>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {WALLPAPER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {discoverNote && (
            <p className="text-[10px] text-muted-foreground bg-muted/40 border border-border/50 rounded-xl px-2.5 py-1.5 leading-relaxed">
              {discoverNote}
            </p>
          )}

          {discoverItems.length === 0 ? (
            <p className="text-[11px] text-muted-foreground text-center py-4 bg-muted/30 rounded-xl">
              Không tìm thấy nền phù hợp. Hãy thử từ khóa khác.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-0.5">
              {discoverItems.map((item) => {
                const savedId = `wp-${item.id}`;
                const isSelected = settings.mode === 'custom' && settings.customId === savedId;
                const isDownloading = downloadingId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`relative rounded-xl overflow-hidden border transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/30'
                        : 'border-border/60 hover:border-primary/40'
                    }`}
                  >
                    <button
                      onClick={() => handleApplyCatalogItem(item)}
                      disabled={isDownloading}
                      className="block w-full text-left disabled:opacity-70"
                    >
                      <div
                        className="h-24 w-full bg-cover bg-center relative"
                        style={{ backgroundImage: `url("${item.thumbUrl}")` }}
                      >
                        <span className="absolute top-1.5 left-1.5 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-black/55 text-white backdrop-blur-sm">
                          {item.license}
                        </span>
                        <span className="absolute bottom-1.5 right-1.5 p-1 rounded-lg bg-black/55 text-white backdrop-blur-sm">
                          {isDownloading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isSelected ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Download className="w-3 h-3" />
                          )}
                        </span>
                      </div>
                      <div className="px-2 py-1.5 bg-muted/40">
                        <p className="text-[11px] font-semibold text-foreground truncate">
                          {item.title}
                        </p>
                        <p className="text-[9px] text-muted-foreground truncate">
                          {item.author} • {discoverProvider.toUpperCase()}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Upload, Download by URL & Saved Gallery */}
      {tab === 'custom' && (
        <div className="space-y-3">
          <button
            onClick={() => uploadInputRef.current?.click()}
            disabled={isBusy}
            className="w-full py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-xs disabled:opacity-50"
          >
            {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>Chọn ảnh từ thiết bị (tự nén WebP)</span>
          </button>
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUploadFile}
            className="hidden"
          />

          <form onSubmit={handleDownloadFromUrl} className="flex gap-1.5">
            <div className="relative flex-1">
              <LinkIcon className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Dán link ảnh https://..."
                className="w-full pl-8 pr-2.5 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={isBusy || !urlInput.trim()}
              className="px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              Tải về
            </button>
          </form>

          {customWallpapers.length > 0 && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground px-0.5">
              <span>
                Dung lượng: <strong className="text-foreground">{formatBytes(totalSavedBytes)}</strong>
              </span>
              <button
                onClick={handleCleanUnusedWallpapers}
                className="text-primary hover:underline font-medium"
              >
                Dọn ảnh không dùng
              </button>
            </div>
          )}

          {customWallpapers.length === 0 ? (
            <p className="text-[11px] text-muted-foreground text-center py-3 bg-muted/30 rounded-xl border border-dashed border-border/60">
              Chưa có ảnh nền nào được lưu. Ảnh sẽ được nén gọn và lưu hoàn toàn cục bộ trên máy.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {customWallpapers.map((item) => {
                const isSelected = settings.mode === 'custom' && settings.customId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`relative rounded-xl overflow-hidden border transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/30'
                        : 'border-border/60 hover:border-primary/40'
                    }`}
                  >
                    <button
                      onClick={() => handleSelectCustom(item)}
                      className="block w-full text-left"
                    >
                      <div
                        className="h-16 w-full bg-cover bg-center"
                        style={{ backgroundImage: `url("${item.dataUrl}")` }}
                      />
                      <div className="px-2 py-1 flex items-center justify-between bg-muted/40 text-[10px]">
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="text-muted-foreground shrink-0 ml-1">
                          {formatBytes(item.sizeBytes)}
                        </span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteWallpaper(item)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/60 hover:bg-red-600 text-white transition-colors"
                      aria-label={`Xóa ${item.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Readability Sliders (shown when a wallpaper or preset is active) */}
      {settings.mode !== 'none' && (
        <div className="space-y-3 pt-3 border-t border-border/40 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">Độ mờ nền (Blur)</span>
              <span className="font-semibold text-foreground">{settings.blur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={16}
              step={1}
              value={settings.blur}
              onChange={(e) => commitSettings({ ...settings, blur: Number(e.target.value) })}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">Lớp phủ dịu mắt (Overlay)</span>
              <span className="font-semibold text-foreground">{settings.overlay}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={2}
              value={settings.overlay}
              onChange={(e) => commitSettings({ ...settings, overlay: Number(e.target.value) })}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">Độ trong thẻ tin (Glass)</span>
              <span className="font-semibold text-foreground">{settings.cardOpacity}%</span>
            </div>
            <input
              type="range"
              min={70}
              max={100}
              step={2}
              value={settings.cardOpacity}
              onChange={(e) => commitSettings({ ...settings, cardOpacity: Number(e.target.value) })}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Tắt nền ảnh khi đọc bài (/read)</span>
            </div>
            <button
              onClick={() =>
                commitSettings({ ...settings, disableOnReader: !settings.disableOnReader })
              }
              aria-pressed={settings.disableOnReader}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.disableOnReader ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  settings.disableOnReader ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
