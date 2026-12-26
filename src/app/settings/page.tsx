'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  Database,
  Trash2,
  Cpu,
  ShieldCheck,
  Moon,
  Sun,
  Info,
  Globe2,
  CheckCircle2,
  XCircle,
  Globe,
  Languages,
  BookOpen,
  Download,
  Upload
} from 'lucide-react';
import { db } from '@/lib/db';
import { useI18n, SUPPORTED_LANGUAGES } from '@/lib/i18n';
import {
  TRANSLATION_LANG_OPTIONS,
  TranslationLang,
  getTranslationTarget,
  setTranslationTarget,
} from '@/lib/translator';
import { LOCAL_DEV_PROXY, normalizeProxyUrl } from '@/lib/proxy';
import { applyThemeToDocument, isValidThemeMode, ThemeMode } from '@/components/layout/ThemeSync';
import { DEFAULT_WALLPAPER_SETTINGS, emitWallpaperChanged } from '@/lib/wallpaper';
import { WallpaperSection } from '@/components/settings/WallpaperSection';
import { AmbientAudioSection } from '@/components/settings/AmbientAudioSection';
import { useToast } from '@/components/ui/ToastProvider';

const RETENTION_OPTIONS = [7, 14, 30, 60];

export default function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { showToast, confirmAction } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [articleCount, setArticleCount] = useState<number>(0);
  const [bookmarkCount, setBookmarkCount] = useState<number>(0);
  const [sourceCount, setSourceCount] = useState<number>(0);
  const [transCacheCount, setTransCacheCount] = useState<number>(0);
  const [retentionDays, setRetentionDays] = useState<number>(14);
  const [storageUsage, setStorageUsage] = useState<string>('0 MB');
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [translationTarget, setTranslationTargetState] = useState<TranslationLang>('off');

  // Custom CORS proxy
  const [customProxy, setCustomProxy] = useState<string>('');
  const [proxyTestStatus, setProxyTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [proxyTestMsg, setProxyTestMsg] = useState<string>('');

  const updateStats = async () => {
    const aCount = await db.articles.count();
    const bCount = await db.articles.filter((a) => !!a.isBookmarked).count();
    const sCount = await db.sources.count();
    const allPrefs = await db.preferences.toArray();
    const cacheCount = allPrefs.filter((p) => p.key.startsWith('trans_cache_')).length;

    setArticleCount(aCount);
    setBookmarkCount(bCount);
    setSourceCount(sCount);
    setTransCacheCount(cacheCount);

    if (navigator.storage && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      const mb = ((estimate.usage || 0) / (1024 * 1024)).toFixed(2);
      setStorageUsage(`${mb} MB`);
    }

    const savedProxy = await db.preferences.get('custom_cors_proxy');
    if (savedProxy && savedProxy.value) {
      setCustomProxy(savedProxy.value);
    }

    const savedRetention = await db.preferences.get('retention_days');
    const parsedDays = Number(savedRetention?.value);
    if (Number.isFinite(parsedDays) && parsedDays >= 1) {
      setRetentionDays(parsedDays);
    }

    const savedAi = await db.preferences.get('ai_settings');
    if (savedAi?.value && typeof savedAi.value.enabled === 'boolean') {
      setAiEnabled(savedAi.value.enabled);
    }

    const savedTheme = await db.preferences.get('theme');
    if (isValidThemeMode(savedTheme?.value)) {
      setTheme(savedTheme.value);
    } else if (typeof document !== 'undefined') {
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    }

    const tLang = await getTranslationTarget();
    setTranslationTargetState(tLang);
  };

  useEffect(() => {
    updateStats();
  }, []);

  const handleSaveProxy = async () => {
    await db.preferences.put({
      key: 'custom_cors_proxy',
      value: customProxy.trim(),
    });
    showToast('Đã lưu cấu hình CORS Proxy!', 'success');
  };

  const handleTestProxy = async () => {
    setProxyTestStatus('testing');
    setProxyTestMsg(t('settings.proxyTesting'));

    const proxyToTest = customProxy.trim()
      ? normalizeProxyUrl(customProxy.trim())
      : LOCAL_DEV_PROXY;
    const testTarget = 'https://vnexpress.net/rss/tin-moi-nhat.rss';
    const fullUrl = `${proxyToTest}${encodeURIComponent(testTarget)}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(fullUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const text = await res.text();
        if (text.includes('<rss') || text.includes('<feed')) {
          setProxyTestStatus('success');
          setProxyTestMsg('Kết nối proxy thành công 100%! Đã nhận được dữ liệu RSS.');
          return;
        }
      }
      setProxyTestStatus('error');
      setProxyTestMsg(`Proxy phản hồi mã lỗi HTTP ${res.status}`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Timeout / Không thể kết nối';
      setProxyTestStatus('error');
      setProxyTestMsg(`Lỗi kết nối: ${msg}`);
    }
  };

  const handleRetentionChange = async (days: number) => {
    setRetentionDays(days);
    await db.preferences.put({ key: 'retention_days', value: days });
    showToast(`${t('settings.retentionLabel')}: ${days} ${t('settings.daysUnit')}`, 'success');
  };

  const handleClearTransCache = async () => {
    const allPrefs = await db.preferences.toArray();
    const cacheKeys = allPrefs.filter((p) => p.key.startsWith('trans_cache_')).map((p) => p.key);
    if (cacheKeys.length === 0) {
      showToast('Cache dịch thuật đang trống', 'info');
      return;
    }
    const ok = await confirmAction({
      title: t('settings.clearTransCache'),
      message: `Xóa ${cacheKeys.length} mục cache dịch thuật? Các bài viết đã lưu vẫn giữ nguyên.`,
      destructive: true,
    });
    if (ok) {
      await db.preferences.bulkDelete(cacheKeys);
      await updateStats();
      showToast(`Đã xóa ${cacheKeys.length} mục cache dịch thuật`, 'success');
    }
  };

  const handleClearNonBookmarks = async () => {
    const ok = await confirmAction({
      title: t('settings.cleanOld'),
      message: `${t('settings.cleanOld')}?`,
      destructive: true,
    });
    if (ok) {
      const toDelete = await db.articles.filter((a) => !a.isBookmarked).toArray();
      const ids = toDelete.map((a) => a.id!).filter(Boolean);
      await db.articles.bulkDelete(ids);
      await updateStats();
      showToast(`Đã dọn dẹp ${ids.length} bài viết!`, 'success');
    }
  };

  const handleExportBackup = async () => {
    try {
      const [sources, topics, bookmarks] = await Promise.all([
        db.sources.toArray(),
        db.topics.toArray(),
        db.articles.filter((a) => !!a.isBookmarked).toArray(),
      ]);

      const payload = {
        app: 'newme',
        version: 1,
        exportedAt: new Date().toISOString(),
        sources,
        topics,
        bookmarks: bookmarks.map(({ id: _id, ...rest }) => rest),
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `newme-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Đã xuất ${sources.length} nguồn, ${topics.length} chủ đề, ${bookmarks.length} bài lưu`, 'success');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Lỗi không xác định';
      showToast(`Lỗi xuất dữ liệu: ${msg}`, 'error');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data?.app !== 'newme' || (!Array.isArray(data.sources) && !Array.isArray(data.topics))) {
        showToast('Tệp sao lưu không hợp lệ', 'error');
        return;
      }

      if (Array.isArray(data.sources) && data.sources.length > 0) {
        await db.sources.bulkPut(data.sources);
      }
      if (Array.isArray(data.topics) && data.topics.length > 0) {
        await db.topics.bulkPut(data.topics);
      }
      if (Array.isArray(data.bookmarks) && data.bookmarks.length > 0) {
        let added = 0;
        for (const item of data.bookmarks) {
          if (!item?.guid) continue;
          const exists = await db.articles.where('guid').equals(item.guid).first();
          if (exists?.id) {
            await db.articles.update(exists.id, { isBookmarked: true });
          } else {
            await db.articles.add({
              ...item,
              publishedAt: new Date(item.publishedAt || Date.now()),
              fetchedAt: new Date(item.fetchedAt || Date.now()),
              isBookmarked: true,
            });
            added++;
          }
        }
        showToast(`Khôi phục thành công (+${added} bài lưu mới)!`, 'success');
      } else {
        showToast('Khôi phục nguồn & chủ đề thành công!', 'success');
      }

      await updateStats();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể đọc tệp JSON';
      showToast(`Lỗi nhập dữ liệu: ${msg}`, 'error');
    }
  };

  const handleResetAll = async () => {
    const ok = await confirmAction({
      title: t('settings.resetApp'),
      message: `${t('settings.resetApp')}?`,
      destructive: true,
    });
    if (ok) {
      await db.articles.clear();
      await db.sources.clear();
      await db.topics.clear();
      await db.preferences.clear();
      await db.wallpapers.clear();
      await db.audioTracks.clear();
      await db.initializeDefaults();
      applyThemeToDocument('dark');
      emitWallpaperChanged({ ...DEFAULT_WALLPAPER_SETTINGS });
      setTheme('dark');
      setAiEnabled(true);
      setRetentionDays(14);
      await updateStats();
      showToast('Đã khôi phục cài đặt gốc thành công!', 'success');
    }
  };

  const handleToggleAi = async () => {
    const next = !aiEnabled;
    setAiEnabled(next);
    const existing = await db.preferences.get('ai_settings');
    await db.preferences.put({
      key: 'ai_settings',
      value: {
        modelName: 'Xenova/all-MiniLM-L6-v2',
        autoSummarize: false,
        ...(existing?.value || {}),
        enabled: next,
      },
    });
  };

  const toggleTheme = async () => {
    const isCurrentlyDark =
      theme === 'dark' ||
      (theme === 'system' &&
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark'));
    const nextTheme: ThemeMode = isCurrentlyDark ? 'light' : 'dark';
    setTheme(nextTheme);
    applyThemeToDocument(nextTheme);
    await db.preferences.put({ key: 'theme', value: nextTheme });
  };

  const handleTranslationChange = async (lang: TranslationLang) => {
    setTranslationTargetState(lang);
    await setTranslationTarget(lang);
    showToast('Đã cập nhật cài đặt dịch thuật', 'success');
  };

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold shadow-xs">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">{t('settings.title')}</h1>
            <p className="text-[11px] text-muted-foreground">{t('settings.subtitle')}</p>
          </div>
        </div>
      </header>

      {/* Sections */}
      <div className="mt-4 space-y-4">
        {/* Language Selection Card */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-2">
            <Languages className="w-4 h-4" />
            <span>{t('settings.language')}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            {t('settings.languageAuto')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SUPPORTED_LANGUAGES.map((langItem) => {
              const isSelected = language === langItem.code;
              return (
                <button
                  key={langItem.code}
                  onClick={() => setLanguage(langItem.code)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                      : 'border-border/70 bg-card hover:bg-muted text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{langItem.flag}</span>
                    <span>{langItem.nativeName}</span>
                    <span className="text-muted-foreground text-[10px]">({langItem.label})</span>
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Storage stats & retention */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-3">
            <Database className="w-4 h-4" />
            <span>{t('settings.storage')}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <div className="bg-muted/50 p-2.5 rounded-xl">
              <span className="text-muted-foreground block text-[11px]">{t('settings.totalArticles')}</span>
              <span className="text-base font-bold text-foreground">{articleCount}</span>
            </div>
            <div className="bg-muted/50 p-2.5 rounded-xl">
              <span className="text-muted-foreground block text-[11px]">{t('settings.bookmarked')}</span>
              <span className="text-base font-bold text-amber-500">{bookmarkCount}</span>
            </div>
            <div className="bg-muted/50 p-2.5 rounded-xl">
              <span className="text-muted-foreground block text-[11px]">{t('settings.sourcesCount')}</span>
              <span className="text-base font-bold text-foreground">{sourceCount}</span>
            </div>
            <div className="bg-muted/50 p-2.5 rounded-xl">
              <span className="text-muted-foreground block text-[11px]">{t('settings.storageUsage')}</span>
              <span className="text-base font-bold text-foreground">{storageUsage}</span>
            </div>
          </div>

          {/* Retention selector */}
          <div className="mb-3 pt-2 border-t border-border/40">
            <span className="text-xs text-muted-foreground block mb-2">{t('settings.retentionLabel')}:</span>
            <div className="grid grid-cols-4 gap-1.5">
              {RETENTION_OPTIONS.map((days) => (
                <button
                  key={days}
                  onClick={() => handleRetentionChange(days)}
                  className={`py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    retentionDays === days
                      ? 'border-primary bg-primary/10 text-primary font-bold'
                      : 'border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {days} {t('settings.daysUnit')}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleClearNonBookmarks}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-xl bg-muted hover:bg-muted/80 text-foreground transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('settings.cleanOld')}</span>
          </button>
        </section>

        {/* Backup & Restore (Local-First JSON) */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-2">
            <Download className="w-4 h-4" />
            <span>{t('settings.backupTitle')}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {t('settings.backupDesc')}
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleExportBackup}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('settings.exportBtn')}</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-medium transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('settings.importBtn')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </section>

        {/* AI Settings */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-3">
            <Cpu className="w-4 h-4" />
            <span>{t('settings.aiSection')}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border/40">
            <div>
              <span className="text-sm font-medium text-foreground block">{t('settings.aiRecommend')}</span>
              <span className="text-xs text-muted-foreground">{t('settings.aiDesc')}</span>
            </div>
            <button
              onClick={handleToggleAi}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                aiEnabled ? 'bg-primary' : 'bg-muted'
              }`}
              aria-pressed={aiEnabled}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition duration-200 ease-in-out ${
                  aiEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-2 text-xs text-muted-foreground flex items-start gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>{t('settings.aiPrivacy')}</span>
          </div>
        </section>

        {/* CORS Proxy Configuration */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-2">
            <Globe className="w-4 h-4" />
            <span>{t('settings.proxyTitle')}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {t('settings.proxyDesc')}
          </p>

          <div className="space-y-2">
            <input
              type="text"
              placeholder={LOCAL_DEV_PROXY}
              value={customProxy}
              onChange={(e) => setCustomProxy(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary text-foreground font-mono"
            />

            <div className="flex gap-2">
              <button
                onClick={handleTestProxy}
                disabled={proxyTestStatus === 'testing'}
                className="flex-1 py-1.5 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-medium transition-colors"
              >
                {proxyTestStatus === 'testing' ? t('settings.proxyTesting') : t('settings.proxyTest')}
              </button>
              <button
                onClick={handleSaveProxy}
                className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-xs"
              >
                {t('settings.saveBtn')}
              </button>
            </div>

            {proxyTestStatus === 'success' && (
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{proxyTestMsg}</span>
              </div>
            )}
            {proxyTestStatus === 'error' && (
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-red-500/10 text-red-500 text-xs font-medium">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{proxyTestMsg}</span>
              </div>
            )}
          </div>
        </section>

        {/* Translation Settings */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <Globe2 className="w-4 h-4" />
              <span>{t('settings.translateTitle')}</span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              {t('settings.transCache')}: <strong className="text-foreground">{transCacheCount}</strong>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {t('settings.translateDesc')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {TRANSLATION_LANG_OPTIONS.map((opt) => {
              const isSelected = translationTarget === opt.code;
              return (
                <button
                  key={opt.code}
                  onClick={() => handleTranslationChange(opt.code)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                      : 'border-border/70 bg-card hover:bg-muted text-foreground'
                  }`}
                >
                  <span className="text-base">{opt.flag}</span>
                  <span className="flex-1 text-left">{opt.label}</span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-border/40">
            <p className="text-[11px] text-muted-foreground flex items-start gap-1 flex-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{t('settings.translateNote')}</span>
            </p>
            <button
              onClick={handleClearTransCache}
              className="shrink-0 px-2.5 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-[11px] font-medium transition-colors"
            >
              {t('settings.clearTransCache')}
            </button>
          </div>
        </section>

        {/* Display & Modern Wallpaper Settings */}
        <WallpaperSection theme={theme} onThemeChange={setTheme} />

        {/* Ambient Focus Audio per Topic */}
        <AmbientAudioSection />

        {/* App Info, Privacy Policy & Reset */}
        <section className="bg-card border border-border/70 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <Info className="w-4 h-4" />
            <span>Newme v1.4 (Hardened, Backup & Multi-language)</span>
          </div>

          <a
            href="/privacy"
            className="flex items-center justify-between p-2.5 rounded-xl bg-muted/50 hover:bg-muted text-xs font-medium text-foreground transition-colors border border-border/50"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>{t('settings.privacyLink')}</span>
            </div>
            <span className="text-[11px] text-primary font-semibold">{t('settings.viewLink')} &rarr;</span>
          </a>

          <a
            href="/licenses"
            className="flex items-center justify-between p-2.5 rounded-xl bg-muted/50 hover:bg-muted text-xs font-medium text-foreground transition-colors border border-border/50"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <span>{t('settings.licensesLink')}</span>
            </div>
            <span className="text-[11px] text-primary font-semibold">{t('settings.viewLink')} &rarr;</span>
          </a>

          <button
            onClick={handleResetAll}
            className="w-full py-2 px-3 text-xs font-medium rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 transition-colors"
          >
            {t('settings.resetApp')}
          </button>
        </section>
      </div>
    </div>
  );
}
