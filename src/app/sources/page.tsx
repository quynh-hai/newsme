'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  SlidersHorizontal,
  Search,
  Plus,
  Trash2,
  Check,
  Compass,
  Sparkles,
  Link as LinkIcon,
  Globe,
  Loader2,
  Globe2,
  Tag,
  ShieldCheck,
  Info,
  Flame,
  ArrowRight
} from 'lucide-react';
import { db } from '@/lib/db';
import { LocalSource, AppRegion, TopicItem } from '@/types';
import { SOURCE_CATALOG, CatalogSourceItem } from '@/lib/sourceCatalog';
import { discoverRssByQuery, DiscoveredFeed } from '@/lib/rssDiscovery';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';

const QUICK_DISCOVER_KEYWORDS = ['AI', 'Chứng khoán', 'Bất động sản', 'Startup', 'Sức khỏe'];

function SourcesContent() {
  const { t, language } = useI18n();
  const { showToast, confirmAction } = useToast();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'topics' ? 'topics' : 'discover';

  const userSources = useLiveQuery(() => db.sources.toArray());
  const userArticles = useLiveQuery(() => db.articles.toArray());
  const allTopics = useLiveQuery(() => db.topics.toArray());

  const [activeTab, setActiveTab] = useState<'discover' | 'my-sources' | 'topics'>(initialTab);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<AppRegion>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Auto-Discovery State (URL & Keyword)
  const [discoverInput, setDiscoverInput] = useState<string>('');
  const [isDiscovering, setIsDiscovering] = useState<boolean>(false);
  const [discoveryError, setDiscoveryError] = useState<string>('');
  const [discoverySuccess, setDiscoverySuccess] = useState<string>('');
  const [discoveredFeeds, setDiscoveredFeeds] = useState<DiscoveredFeed[]>([]);

  // Custom Topic Creator State
  const [showTopicModal, setShowTopicModal] = useState<boolean>(false);
  const [newTopicName, setNewTopicName] = useState<string>('');
  const [newTopicKeywords, setNewTopicKeywords] = useState<string>('');

  useEffect(() => {
    if (searchParams.get('tab') === 'topics') {
      setActiveTab('topics');
    }
  }, [searchParams]);

  // Set of enabled or existing source URLs for fast lookup
  const userSourceUrls = useMemo(() => {
    if (!userSources) return new Set<string>();
    return new Set(userSources.map((s) => s.rssUrl));
  }, [userSources]);

  // Lọc catalog nguồn theo Vùng (Domestic / International), Chủ đề & Từ khóa
  const filteredCatalog = useMemo(() => {
    return SOURCE_CATALOG.filter((item) => {
      // 1. Lọc theo vùng miền
      if (selectedRegion !== 'all' && item.region !== selectedRegion) {
        return false;
      }

      // 2. Lọc theo chủ đề
      const matchTopic = selectedTopic === 'all' || item.category === selectedTopic;
      if (!matchTopic) return false;

      // 3. Lọc theo ô tìm kiếm
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const matchName = item.name.toLowerCase().includes(q);
      const matchSite = item.siteName.toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      const matchTag = item.tags.some((tg) => tg.toLowerCase().includes(q));
      return matchName || matchSite || matchDesc || matchTag;
    });
  }, [selectedRegion, selectedTopic, searchQuery]);

  // Thêm nhanh từ Catalog vào My Sources
  const handleAddFromCatalog = async (item: CatalogSourceItem) => {
    const existing = userSources?.find((s) => s.rssUrl === item.rssUrl);
    if (existing) {
      await db.sources.update(existing.id, { enabled: !existing.enabled });
    } else {
      await db.sources.add({
        id: item.id,
        name: item.name,
        siteName: item.siteName,
        rssUrl: item.rssUrl,
        category: item.category,
        region: item.region,
        language: item.language,
        enabled: true,
        description: item.description,
      });
    }
  };

  const toggleSource = async (source: LocalSource) => {
    await db.sources.update(source.id, { enabled: !source.enabled });
  };

  const deleteSource = async (id: string) => {
    const ok = await confirmAction({
      message: 'Bạn có muốn xóa nguồn tin tức này khỏi danh sách?',
      destructive: true,
    });
    if (ok) {
      await db.sources.delete(id);
      showToast('Đã xóa nguồn tin tức', 'success');
    }
  };

  // Toggle bật/tắt chủ đề
  const toggleTopic = async (topic: TopicItem) => {
    await db.topics.update(topic.id, { enabled: !topic.enabled });
  };

  // Tạo chủ đề tùy chỉnh
  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;

    const keywordsArray = newTopicKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const topicId = `custom-topic-${Date.now()}`;
    await db.topics.add({
      id: topicId,
      label: newTopicName.trim(),
      enabled: true,
      isCustom: true,
      keywords: keywordsArray.length > 0 ? keywordsArray : [newTopicName.trim().toLowerCase()],
      sortOrder: Date.now(),
    });

    setNewTopicName('');
    setNewTopicKeywords('');
    setShowTopicModal(false);
  };

  // Xóa chủ đề tùy chỉnh
  const handleDeleteTopic = async (id: string) => {
    const ok = await confirmAction({
      message: t('topics.deleteConfirm'),
      destructive: true,
    });
    if (ok) {
      await db.topics.delete(id);
      showToast('Đã xóa chủ đề', 'success');
    }
  };

  // Xử lý thêm nhanh 1 kênh RSS từ kết quả gợi ý
  const handleAddDiscoveredFeed = async (feed: DiscoveredFeed) => {
    const existing = userSources?.find(
      (s) => s.rssUrl.toLowerCase() === feed.rssUrl.toLowerCase()
    );
    if (existing) {
      await db.sources.update(existing.id, { enabled: true });
      showToast(`Đã bật lại "${feed.title}"`, 'success');
      return;
    }

    const id = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await db.sources.add({
      id,
      name: feed.title,
      siteName: feed.siteName || feed.title,
      rssUrl: feed.rssUrl,
      category: feed.category || 'tin-tuc',
      region: feed.region || (language === 'vi' ? 'domestic' : 'international'),
      language: feed.language || language,
      enabled: true,
      description: feed.description || 'Nguồn RSS tự động dò tìm',
    });
    showToast(`Đã thêm "${feed.title}"`, 'success');
  };

  // Xử lý Dò tìm & gợi ý RSS tự động từ URL hoặc từ khóa bất kỳ
  const runDiscoverQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    setIsDiscovering(true);
    setDiscoveryError('');
    setDiscoverySuccess('');
    setDiscoveredFeeds([]);

    try {
      const result = await discoverRssByQuery(trimmed, language);

      if (result.mode === 'url' && result.feeds[0]) {
        const feed = result.feeds[0];
        await handleAddDiscoveredFeed(feed);
        setDiscoverySuccess(`Đã tìm thấy & thêm: "${feed.title}"`);
        setDiscoverInput('');
        setActiveTab('my-sources');
      } else {
        setDiscoveredFeeds(result.feeds);
        setDiscoverySuccess(
          `Tìm thấy ${result.feeds.length} kênh RSS gợi ý cho "${trimmed}"`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể dò tìm kênh RSS';
      setDiscoveryError(msg);
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleAutoDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDiscoverQuery(discoverInput);
  };

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold shadow-xs">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">{t('sources.title')}</h1>
            <p className="text-[11px] text-muted-foreground">{t('sources.subtitle')}</p>
          </div>
        </div>
      </header>

      {/* Main Tabs: Khám phá vs Đang theo dõi vs Chủ đề */}
      <div className="flex bg-muted/60 p-1 rounded-2xl mt-3 text-xs font-medium">
        <button
          onClick={() => setActiveTab('discover')}
          className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1 transition-all ${
            activeTab === 'discover'
              ? 'bg-card text-foreground shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-primary" />
          <span className="truncate">{t('sources.tabDiscover')}</span>
        </button>

        <button
          onClick={() => setActiveTab('my-sources')}
          className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1 transition-all ${
            activeTab === 'my-sources'
              ? 'bg-card text-foreground shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
          <span className="truncate">{t('sources.tabMySources')} ({userSources?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('topics')}
          className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1 transition-all ${
            activeTab === 'topics'
              ? 'bg-card text-foreground shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-amber-500" />
          <span className="truncate">{t('sources.tabTopics')}</span>
        </button>
      </div>

      {/* TAB 1: KHÁM PHÁ NGUỒN (DISCOVER) */}
      {activeTab === 'discover' && (
        <div className="mt-3.5 space-y-3.5">
          {/* Smart RSS Auto-Discovery Card */}
          <div className="bg-gradient-to-br from-primary/10 via-card to-card border border-primary/20 rounded-2xl p-3.5 shadow-xs">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-primary animate-pulse" />
              <h3 className="text-xs font-bold text-foreground">{t('sources.discoverRss')}</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-2.5 leading-relaxed">
              {t('sources.discoverRssDesc')}
            </p>

            <form onSubmit={handleAutoDiscover} className="flex gap-2">
              <div className="relative flex-1">
                <Globe className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={t('sources.discoverInputPlaceholder')}
                  value={discoverInput}
                  onChange={(e) => setDiscoverInput(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary text-foreground"
                />
              </div>
              <button
                type="submit"
                disabled={isDiscovering || !discoverInput.trim()}
                className="px-3.5 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center gap-1.5 disabled:opacity-50 shrink-0 shadow-xs"
              >
                {isDiscovering ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LinkIcon className="w-3.5 h-3.5" />
                )}
                <span>{isDiscovering ? t('sources.discovering') : t('sources.discoverBtn')}</span>
              </button>
            </form>

            {/* Gợi ý từ khóa nhanh */}
            <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar">
              {QUICK_DISCOVER_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => {
                    setDiscoverInput(kw);
                    runDiscoverQuery(kw);
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 bg-background/80 border border-border/60 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                >
                  #{kw}
                </button>
              ))}
            </div>

            {discoveryError && (
              <p className="text-[11px] text-red-500 mt-2 bg-red-500/10 p-2 rounded-lg">
                {discoveryError}
              </p>
            )}
            {discoverySuccess && (
              <p className="text-[11px] text-emerald-500 mt-2 bg-emerald-500/10 p-2 rounded-lg font-medium">
                {discoverySuccess}
              </p>
            )}

            {/* Danh sách kênh RSS gợi ý theo từ khóa */}
            {discoveredFeeds.length > 0 && (
              <div className="mt-2.5 space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                {discoveredFeeds.map((feed) => {
                  const isAdded = userSourceUrls.has(feed.rssUrl.toLowerCase());
                  const badgeText =
                    feed.origin === 'keyword-news'
                      ? 'Google News RSS'
                      : feed.origin === 'catalog'
                      ? 'Danh mục'
                      : feed.origin === 'feedly'
                      ? 'Feedly'
                      : 'Website';
                  return (
                    <div
                      key={feed.rssUrl}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background/90 border border-border/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-foreground truncate max-w-[180px]">
                            {feed.title}
                          </span>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary shrink-0">
                            {badgeText}
                          </span>
                        </div>
                        {feed.description && (
                          <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                            {feed.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddDiscoveredFeed(feed)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 flex items-center gap-1 transition-colors ${
                          isAdded
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-primary text-primary-foreground hover:bg-primary/90'
                        }`}
                      >
                        {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{isAdded ? 'Đã thêm' : 'Thêm'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Region Toggle: Tất cả / Trong nước / Quốc tế */}
          <div className="flex items-center justify-between bg-muted/40 p-1 rounded-2xl text-xs font-medium border border-border/40">
            <button
              onClick={() => setSelectedRegion('all')}
              className={`flex-1 py-1.5 rounded-xl transition-all text-center ${
                selectedRegion === 'all'
                  ? 'bg-card text-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('sources.filterRegionAll')}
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
              <span>{t('sources.filterRegionDomestic')}</span>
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
              <span>{t('sources.filterRegionInternational')}</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder={t('sources.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-card border border-border focus:outline-none focus:border-primary text-foreground shadow-xs placeholder:text-muted-foreground/70"
            />
          </div>

          {/* Legal / Copyright Compliance Notice */}
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/15 text-[11px] text-muted-foreground leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>{t('sources.legalNotice')}</span>
          </div>

          {/* Catalog Sources List */}
          <div className="space-y-2.5">
            {filteredCatalog.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs font-medium">Không tìm thấy nguồn báo phù hợp</p>
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const isAdded = userSourceUrls.has(item.rssUrl);
                const sourceObj = userSources?.find((s) => s.rssUrl === item.rssUrl);
                const isEnabled = sourceObj ? sourceObj.enabled : false;

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-card border border-border/70 hover:border-primary/40 transition-all flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-sm text-foreground truncate">
                          {item.name}
                        </span>
                        {item.region === 'international' ? (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-500 flex items-center gap-0.5">
                            <Globe2 className="w-2.5 h-2.5" />
                            {item.language.toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            VN
                          </span>
                        )}
                        {item.badge && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {item.description}
                      </p>
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {item.tags.slice(0, 3).map((tg) => (
                          <span
                            key={tg}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                          >
                            #{tg}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddFromCatalog(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 shrink-0 transition-all active:scale-95 shadow-xs ${
                        isAdded && isEnabled
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : isAdded && !isEnabled
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-primary text-primary-foreground hover:bg-primary/90'
                      }`}
                    >
                      {isAdded && isEnabled ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('sources.following')}</span>
                        </>
                      ) : isAdded && !isEnabled ? (
                        <span>{t('sources.disabled')}</span>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t('sources.follow')}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ĐANG THEO DÕI (MY SOURCES) */}
      {activeTab === 'my-sources' && (
        <div className="mt-4 space-y-2.5">
          {!userSources ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Đang tải danh sách...</div>
          ) : userSources.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <SlidersHorizontal className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
              <p className="text-sm font-medium text-foreground">Bạn chưa theo dõi nguồn nào</p>
              <button
                onClick={() => setActiveTab('discover')}
                className="mt-3 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow"
              >
                Khám phá nguồn ngay
              </button>
            </div>
          ) : (
            userSources.map((source) => (
              <div
                key={source.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-card border border-border/70 transition-all hover:border-primary/40 shadow-xs"
              >
                <div className="flex-1 min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground truncate">
                      {source.name}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      {source.region === 'international' ? `🌍 ${source.language?.toUpperCase() || 'EN'}` : '🇻🇳 VN'}
                    </span>
                  </div>
                  {source.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {source.description}
                    </p>
                  )}
                  <p className="text-[10px] text-muted-foreground/70 truncate mt-0.5 font-mono">
                    {source.rssUrl}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => deleteSource(source.id)}
                    className="p-1.5 text-muted-foreground hover:text-red-500 rounded-lg hover:bg-muted transition-colors"
                    title="Xóa nguồn"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => toggleSource(source)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      source.enabled ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        source.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: QUẢN LÝ CHỦ ĐỀ & TẠO CHỦ ĐỀ RIÊNG (TOPICS) */}
      {activeTab === 'topics' && (
        <div className="mt-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t('topics.title')}</h3>
              <p className="text-[11px] text-muted-foreground">{t('topics.subtitle')}</p>
            </div>

            <button
              onClick={() => setShowTopicModal(true)}
              className="px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-xs hover:bg-primary/90 flex items-center gap-1 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('topics.createBtn')}</span>
            </button>
          </div>

          {/* Topics List */}
          <div className="space-y-2 mt-2">
            {!allTopics ? (
              <div className="py-8 text-center text-sm text-muted-foreground">Đang tải chủ đề...</div>
            ) : (
              allTopics
                .filter((tp) => tp.id !== 'all')
                .map((topic) => (
                  <div
                    key={topic.id}
                    className="p-3 rounded-2xl bg-card border border-border/70 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{topic.label}</span>
                        {topic.isCustom ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500">
                            {t('topics.customCategory')}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {t('topics.defaultCategory')}
                          </span>
                        )}
                      </div>

                      {topic.isCustom && topic.keywords && topic.keywords.length > 0 && (
                        <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                          {topic.keywords.map((kw) => (
                            <span
                              key={kw}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                            >
                              #{kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {topic.isCustom && (
                        <button
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="p-1.5 text-muted-foreground hover:text-red-500 rounded-lg hover:bg-muted transition-colors"
                          title="Xóa chủ đề"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => toggleTopic(topic)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          topic.enabled ? 'bg-primary' : 'bg-muted'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                            topic.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Modal Tạo Chủ Đề Riêng */}
      {showTopicModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-2xl p-5 border border-border shadow-2xl animate-in fade-in duration-200">
            <h2 className="text-base font-bold text-foreground mb-1">{t('topics.createModalTitle')}</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Nhập tên chủ đề và các từ khóa bạn muốn lọc (bài viết chứa từ khóa sẽ xuất hiện trong tab này).
            </p>

            <form onSubmit={handleCreateTopic} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t('topics.nameLabel')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('topics.namePlaceholder')}
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary text-foreground"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t('topics.keywordsLabel')}
                </label>
                <textarea
                  rows={3}
                  placeholder={t('topics.keywordsPlaceholder')}
                  value={newTopicKeywords}
                  onChange={(e) => setNewTopicKeywords(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:border-primary text-foreground"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTopicModal(false)}
                  className="flex-1 px-3 py-2 text-xs font-medium rounded-xl bg-muted hover:bg-muted/80 text-foreground transition-colors"
                >
                  {t('topics.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
                >
                  {t('topics.saveTopic')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SourcesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Đang tải Nguồn báo...</div>}>
      <SourcesContent />
    </Suspense>
  );
}
