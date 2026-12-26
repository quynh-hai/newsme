'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  RefreshCw,
  Newspaper,
  Sparkles,
  SlidersHorizontal,
  Globe2,
  Plus,
  Tag,
  Check,
  ChevronDown
} from 'lucide-react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { syncAllActiveFeeds } from '@/lib/rssFetcher';
import { ArticleCard } from '@/components/feed/ArticleCard';
import { ExecutiveBriefing } from '@/components/feed/ExecutiveBriefing';
import { AdBanner } from '@/components/ads/AdBanner';
import { LocalArticle, AppRegion, AppLanguage, TopicItem } from '@/types';
import { useI18n, SUPPORTED_LANGUAGES } from '@/lib/i18n';

export default function FeedPage() {
  const { t, language, setLanguage } = useI18n();

  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<AppRegion>('all');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [showLangMenu, setShowLangMenu] = useState<boolean>(false);

  const isSyncingRef = useRef<boolean>(false);
  const hasInitRef = useRef<boolean>(false);

  // Lấy danh sách các chủ đề từ DB (chỉ lấy các chủ đề đang bật enabled)
  const allDbTopics = useLiveQuery(() => db.topics.toArray());
  const activeTopics = useMemo(() => {
    if (!allDbTopics) return [];
    return allDbTopics.filter((tp) => tp.enabled);
  }, [allDbTopics]);

  // Lấy danh sách bài viết từ IndexedDB ổn định, không bị đứt đoạn
  const allArticles = useLiveQuery(
    () => db.articles.orderBy('publishedAt').reverse().limit(200).toArray(),
    []
  );

  // Lọc bài viết theo Vùng miền (Trong nước / Quốc tế) và Chủ đề (Mặc định / Tùy chỉnh)
  const filteredArticles = useMemo(() => {
    if (!allArticles) return undefined;

    return allArticles.filter((article) => {
      // 1. Lọc theo vùng (Region: all | domestic | international)
      if (selectedRegion !== 'all') {
        const articleRegion = article.region || 'domestic';
        if (articleRegion !== selectedRegion) return false;
      }

      // 2. Lọc theo chủ đề
      if (selectedTopicId === 'all') return true;

      const currentTopic = activeTopics.find((t) => t.id === selectedTopicId);
      if (!currentTopic) return true;

      // Nếu là chủ đề tự tạo do người dùng tạo (Custom Topic) -> Lọc theo danh sách từ khóa
      if (currentTopic.isCustom && currentTopic.keywords && currentTopic.keywords.length > 0) {
        const titleLower = (article.title || '').toLowerCase();
        const summaryLower = (article.summary || '').toLowerCase();
        const slugLower = (article.slug || '').toLowerCase();

        return currentTopic.keywords.some((kw) => {
          const cleanKw = kw.trim().toLowerCase();
          return (
            cleanKw.length > 0 &&
            (titleLower.includes(cleanKw) ||
              summaryLower.includes(cleanKw) ||
              slugLower.includes(cleanKw))
          );
        });
      }

      // Nếu là chủ đề mặc định -> Lọc theo category
      return article.category === selectedTopicId;
    });
  }, [allArticles, selectedRegion, selectedTopicId, activeTopics]);

  // Kiểm tra hiển thị phần Điểm tin tiêu điểm (chỉ hiện khi xem Tất cả và có từ 4 bài trở lên)
  const isExecutiveBriefingVisible =
    selectedTopicId === 'all' && filteredArticles !== undefined && filteredArticles.length >= 4;

  // Tối ưu trải nghiệm: Loại bỏ 3 tin đã ở Điểm tin tiêu điểm khỏi danh sách bên dưới để tránh lặp lại nội dung
  const feedArticles = useMemo(() => {
    if (!filteredArticles) return undefined;
    if (isExecutiveBriefingVisible) {
      return filteredArticles.slice(3);
    }
    return filteredArticles;
  }, [filteredArticles, isExecutiveBriefingVisible]);

  const handleSync = useCallback(async () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncStatus(t('feed.refreshing'));

    try {
      const result = await syncAllActiveFeeds();
      if (result.totalSources === 0) {
        setSyncStatus(t('feed.noArticlesDesc'));
      } else if (result.totalAdded > 0) {
        setSyncStatus(`✔ ${result.totalAdded} new stories updated!`);
      } else {
        setSyncStatus(`✔ ${result.totalSources} sources up-to-date`);
      }
      setTimeout(() => setSyncStatus(''), 4000);
    } catch (err: any) {
      console.error(err);
      setSyncStatus('Lỗi khi cập nhật nguồn tin');
      setTimeout(() => setSyncStatus(''), 4000);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [t]);

  // Chỉ chạy đúng 1 lần khi ứng dụng mở lên
  useEffect(() => {
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    async function checkAndInit() {
      await db.initializeDefaults();
      const count = await db.articles.count();
      if (count === 0) {
        handleSync();
      }
    }
    checkAndInit();
  }, [handleSync]);

  const currentLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-8">
      {/* App Top Header */}
      <header className="flex items-center justify-between pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold shadow-xs">
            <Newspaper className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight leading-none text-foreground">{t('feed.title')}</h1>
            <p className="text-[11px] text-muted-foreground mt-0.5">{t('feed.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted/70 hover:bg-muted text-xs font-medium text-foreground transition-all active:scale-95"
              title="Đổi ngôn ngữ"
            >
              <span>{currentLangObj.flag}</span>
              <span className="uppercase text-[11px] font-semibold">{currentLangObj.code}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {showLangMenu && (
              <div className="absolute right-0 top-full mt-1.5 z-50 bg-card border border-border shadow-xl rounded-2xl p-1.5 w-40 animate-in fade-in duration-150">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLanguage(l.code);
                      setShowLangMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      language === l.code
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'hover:bg-muted text-foreground'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{l.flag}</span>
                      <span>{l.nativeName}</span>
                    </span>
                    {language === l.code && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/sources"
            className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title={t('feed.exploreSources')}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </Link>

          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary text-xs font-medium transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? t('feed.refreshing') : t('feed.refresh')}</span>
          </button>
        </div>
      </header>

      {/* Sync Status Toast/Banner */}
      {syncStatus && (
        <div className="mt-2.5 text-center text-xs py-2 px-3 bg-primary/10 border border-primary/20 text-primary rounded-xl font-medium animate-in fade-in duration-200">
          {syncStatus}
        </div>
      )}

      {/* Region Filter Bar: Tất cả / Trong nước / Quốc tế */}
      <div className="flex items-center justify-between bg-muted/40 p-1 rounded-2xl mt-3 text-xs font-medium border border-border/40">
        <button
          onClick={() => setSelectedRegion('all')}
          className={`flex-1 py-1.5 rounded-xl transition-all text-center ${
            selectedRegion === 'all'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('feed.regionAll')}
        </button>

        <button
          onClick={() => setSelectedRegion('domestic')}
          className={`flex-1 py-1.5 rounded-xl transition-all text-center flex items-center justify-center gap-1 ${
            selectedRegion === 'domestic'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <span>🇻🇳</span>
          <span>{t('feed.regionDomestic')}</span>
        </button>

        <button
          onClick={() => setSelectedRegion('international')}
          className={`flex-1 py-1.5 rounded-xl transition-all text-center flex items-center justify-center gap-1 ${
            selectedRegion === 'international'
              ? 'bg-card text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5 text-primary" />
          <span>{t('feed.regionInternational')}</span>
        </button>
      </div>

      {/* Dynamic Topics Bar (Sticky cố định khi cuộn để chuyển chủ đề tức thì) */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-md py-2.5 -mx-4 px-4 border-b border-border/40 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth">
        {/* Tab Tất cả */}
        <button
          onClick={() => setSelectedTopicId('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-all ${
            selectedTopicId === 'all'
              ? 'bg-primary text-primary-foreground shadow-xs font-semibold scale-[1.02]'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          {t('feed.allTopics')}
        </button>

        {/* Các chủ đề đang được kích hoạt */}
        {activeTopics
          .filter((t) => t.id !== 'all')
          .map((tp) => (
            <button
              key={tp.id}
              onClick={() => setSelectedTopicId(tp.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-all flex items-center gap-1.5 ${
                selectedTopicId === tp.id
                  ? 'bg-primary text-primary-foreground shadow-xs font-semibold scale-[1.02]'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {tp.isCustom && <Tag className="w-3 h-3 text-amber-500" />}
              <span>{tp.label}</span>
            </button>
          ))}

        {/* Nút thêm/quản lý chủ đề nhanh */}
        <Link
          href="/sources?tab=topics"
          className="px-2.5 py-1.5 rounded-full text-xs font-medium shrink-0 bg-primary/10 text-primary hover:bg-primary/20 flex items-center gap-1 transition-all"
          title={t('feed.manageTopics')}
        >
          <Plus className="w-3 h-3" />
          <span>{t('topics.createBtn')}</span>
        </Link>
      </div>

      {/* Article Feed List */}
      <div className="flex-1 space-y-3 mt-1">
        {/* Điểm tin nhanh 60 giây cho độc giả 25+ bận rộn */}
        {isExecutiveBriefingVisible && (
          <ExecutiveBriefing articles={filteredArticles} />
        )}

        {feedArticles === undefined ? (
          <div className="py-16 text-center text-muted-foreground text-sm flex flex-col items-center">
            <RefreshCw className="w-6 h-6 animate-spin mb-3 text-primary" />
            <span>{t('feed.preparing')}</span>
          </div>
        ) : feedArticles.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground px-4">
            <Newspaper className="w-12 h-12 mx-auto mb-3 opacity-30 text-primary" />
            <p className="font-semibold text-foreground text-base">{t('feed.noArticles')}</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto mb-4 leading-relaxed">
              {t('feed.noArticlesDesc')}
            </p>
            <div className="flex justify-center gap-2">
              <button
                onClick={handleSync}
                className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow hover:bg-primary/90 transition-all"
              >
                {t('feed.refreshNow')}
              </button>
              <Link
                href="/sources"
                className="px-4 py-2 bg-muted text-foreground text-xs font-medium rounded-xl hover:bg-muted/80 transition-all"
              >
                {t('feed.exploreSources')}
              </Link>
            </div>
          </div>
        ) : (
          feedArticles.map((article: LocalArticle, index: number) => (
            <React.Fragment key={article.id || article.guid}>
              <ArticleCard article={article} />
              {/* Chèn banner quảng cáo thân thiện sau bài viết thứ 3 và thứ 10 */}
              {(index === 2 || index === 9) && <AdBanner placement="feed-inline" />}
            </React.Fragment>
          ))
        )}
      </div>
    </div>
  );
}
