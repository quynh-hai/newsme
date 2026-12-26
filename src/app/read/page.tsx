'use client';

import React, { Suspense, useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Share2,
  Sparkles,
  BookOpen,
  FileText,
  RefreshCw,
  Clock,
  AlertCircle,
  Copy,
  Check,
  Flag,
  Type,
  ShieldCheck,
  X,
  Headphones,
  Volume2,
  VolumeX
} from 'lucide-react';
import { db } from '@/lib/db';
import { LocalArticle, CustomAudioTrack } from '@/types';
import { timeAgo, decodeHtmlEntities } from '@/lib/utils';
import { extractAndSummarizeArticle, countWords } from '@/lib/articleExtractor';
import { sanitizeArticleHtml } from '@/lib/sanitizer';
import { getTranslationTarget, translateLongText, translateText } from '@/lib/translator';
import {
  AMBIENT_SOUNDS,
  AmbientAudioSettings,
  AmbientSoundId,
  CUSTOM_SOUND_PREFIX,
  DEFAULT_AMBIENT_SETTINGS,
  ambientEngine,
  getAmbientAudioSettings,
  listCustomAudioTracks,
  resolveTopicAudio,
  saveAmbientAudioSettings,
} from '@/lib/ambientAudio';
import { useI18n } from '@/lib/i18n';
import { AdBanner } from '@/components/ads/AdBanner';
import { useToast } from '@/components/ui/ToastProvider';

function ReaderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const articleId = searchParams.get('id');
  const { t } = useI18n();
  const { showToast } = useToast();

  const [article, setArticle] = useState<LocalArticle | null>(null);
  const [textSize, setTextSize] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const [fontFamily, setFontFamily] = useState<'sans' | 'serif'>('sans');
  const [activeTab, setActiveTab] = useState<'summary' | 'full'>('summary');
  const [readingProgress, setReadingProgress] = useState<number>(0);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportSuccess, setReportSuccess] = useState<boolean>(false);
  // ✅ Phải khai báo TẤT CẢ hooks ở đây, trước mọi early return (Rules of Hooks)
  const [showOriginalLang, setShowOriginalLang] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [audioSettings, setAudioSettings] = useState<AmbientAudioSettings>(DEFAULT_AMBIENT_SETTINGS);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [activeSoundId, setActiveSoundId] = useState<AmbientSoundId>('brown-noise');
  const [customTracks, setCustomTracks] = useState<CustomAudioTrack[]>([]);
  const [showAudioMenu, setShowAudioMenu] = useState<boolean>(false);

  // Trạng thái trích xuất bài viết
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractError, setExtractError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Tự động tải bài viết từ IndexedDB
  useEffect(() => {
    async function loadArticle() {
      if (!articleId) return;
      const found = await db.articles.get(Number(articleId));
      if (found) {
        setArticle(found);
        if (!found.isRead) {
          await db.articles.update(found.id!, { isRead: true, readAt: new Date() });
        }
      }
    }
    loadArticle();
  }, [articleId]);

  // Theo dõi thanh tiến trình đọc (Reading Progress Bar)
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setReadingProgress(progress);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Quản lý âm nền theo chủ đề khi mở/rời bài viết hoặc chuyển tab ẩn
  useEffect(() => {
    let active = true;
    if (!article) return;

    Promise.all([getAmbientAudioSettings(), listCustomAudioTracks()]).then(
      async ([cfg, tracks]) => {
        if (!active) return;
        setAudioSettings(cfg);
        setCustomTracks(tracks);
        const topicCfg = resolveTopicAudio(cfg, article.category);
        setActiveSoundId(topicCfg.soundId);

        if (cfg.enabled && topicCfg.enabled) {
          const ok = await ambientEngine.play(topicCfg.soundId, cfg.volume);
          if (active && ok) setIsAudioPlaying(true);
        }
      }
    );

    const handleVisibility = () => {
      if (document.hidden) {
        ambientEngine.stop();
        setIsAudioPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      ambientEngine.stop();
    };
  }, [article?.id, article?.category]);

  const handleToggleReaderAudio = async () => {
    if (isAudioPlaying) {
      ambientEngine.stop();
      setIsAudioPlaying(false);
      return;
    }
    const ok = await ambientEngine.play(activeSoundId, audioSettings.volume);
    if (ok) {
      setIsAudioPlaying(true);
    } else {
      showToast('Không thể phát âm thanh trên thiết bị này', 'error');
    }
  };

  const handleSelectReaderSound = async (soundId: AmbientSoundId) => {
    setActiveSoundId(soundId);
    const ok = await ambientEngine.play(soundId, audioSettings.volume);
    if (ok) setIsAudioPlaying(true);
    if (article?.category) {
      const next: AmbientAudioSettings = {
        ...audioSettings,
        topicMap: {
          ...audioSettings.topicMap,
          [article.category]: { enabled: true, soundId },
        },
      };
      setAudioSettings(next);
      await saveAmbientAudioSettings(next);
    }
  };

  const handleReaderVolumeChange = async (volume: number) => {
    ambientEngine.setVolume(volume);
    const next = { ...audioSettings, volume };
    setAudioSettings(next);
    await saveAmbientAudioSettings(next);
  };

  // Hàm trích xuất và tạo tóm tắt 500 từ
  const performExtraction = useCallback(
    async (currentArticle: LocalArticle, force: boolean = false) => {
      if (!force && currentArticle.summary500 && currentArticle.content) {
        return;
      }

      setIsExtracting(true);
      setExtractError('');

      try {
        const result = await extractAndSummarizeArticle(
          currentArticle.link,
          currentArticle.title,
          currentArticle.summary
        );

        const updatedFields = {
          summary500: result.summary500,
          content: result.contentHtml,
          textContent: result.textContent,
          wordCount: result.wordCount,
          extractedAt: new Date(),
        };

        if (currentArticle.id) {
          await db.articles.update(currentArticle.id, updatedFields);
        }

        setArticle((prev) => (prev ? { ...prev, ...updatedFields } : null));
      } catch (err: any) {
        console.warn('Lỗi trích xuất nội dung:', err);
        setExtractError(err.message || t('reader.extractError'));
      } finally {
        setIsExtracting(false);
      }
    },
    [t]
  );

  // Tự động kích hoạt tạo tóm tắt khi mở bài viết nếu chưa có
  useEffect(() => {
    if (article && !article.summary500 && !isExtracting && !extractError) {
      performExtraction(article, false);
    }
  }, [article, isExtracting, extractError, performExtraction]);

  const toggleBookmark = async () => {
    if (article && article.id) {
      const nextState = !article.isBookmarked;
      await db.articles.update(article.id, { isBookmarked: nextState });
      setArticle({ ...article, isBookmarked: nextState });
    }
  };

  const handleShare = async () => {
    if (article && navigator.share) {
      try {
        await navigator.share({
          title: decodeHtmlEntities(article.title),
          text: decodeHtmlEntities(article.summary500 || article.summary),
          url: article.link,
        });
      } catch {
        // Canceled
      }
    } else if (article) {
      navigator.clipboard.writeText(article.link);
      showToast('Đã sao chép liên kết vào bộ nhớ tạm!', 'success');
    }
  };

  const handleCopySummary = () => {
    const summaryText =
      !showOriginalLang && article?.summary500Translated
        ? article.summary500Translated
        : article?.summary500;
    const titleText =
      !showOriginalLang && article?.titleTranslated
        ? article.titleTranslated
        : article?.title;
    if (summaryText && article) {
      navigator.clipboard.writeText(
        `${titleText}\n\n${summaryText}\n\nNguồn: ${article.link}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTranslateArticle = useCallback(async () => {
    if (!article || isTranslating) return;
    setIsTranslating(true);
    try {
      const configured = await getTranslationTarget();
      const targetLang = configured !== 'off' ? configured : 'vi';
      const srcLang = article.language || 'auto';

      const [titleT, summaryT, summary500T] = await Promise.all([
        article.titleTranslated
          ? Promise.resolve(article.titleTranslated)
          : translateText(article.title, targetLang, srcLang),
        article.summaryTranslated
          ? Promise.resolve(article.summaryTranslated)
          : translateText(article.summary, targetLang, srcLang),
        article.summary500 && !article.summary500Translated
          ? translateLongText(article.summary500, targetLang, srcLang)
          : Promise.resolve(article.summary500Translated || ''),
      ]);

      const updates: Partial<LocalArticle> = {
        titleTranslated: titleT !== article.title ? titleT : article.titleTranslated,
        summaryTranslated: summaryT !== article.summary ? summaryT : article.summaryTranslated,
        summary500Translated:
          summary500T && summary500T !== article.summary500
            ? summary500T
            : article.summary500Translated,
        translatedToLang: targetLang,
      };

      if (article.id) {
        await db.articles.update(article.id, updates);
      }
      setArticle((prev) => (prev ? { ...prev, ...updates } : null));
      setShowOriginalLang(false);
    } catch (err) {
      console.warn('Lỗi dịch bài viết:', err);
    } finally {
      setIsTranslating(false);
    }
  }, [article, isTranslating]);

  const handleDeleteLocally = async () => {
    if (article?.id) {
      await db.articles.delete(article.id);
      router.back();
    }
  };

  // Làm sạch HTML bằng DOMPurify để chống XSS tuyệt đối (Google Security Policy)
  const sanitizedContent = useMemo(() => {
    return article?.content ? sanitizeArticleHtml(article.content) : '';
  }, [article?.content]);

  if (!article) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[60vh]">
        <p className="text-muted-foreground mb-4">Đang mở bài viết...</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-primary text-primary-foreground text-xs rounded-xl shadow"
        >
          {t('reader.back')}
        </button>
      </div>
    );
  }

  const textSizeClasses = {
    sm: 'text-sm leading-relaxed',
    base: 'text-base leading-relaxed',
    lg: 'text-lg leading-loose',
    xl: 'text-xl leading-loose',
  };

  const cleanTitle = decodeHtmlEntities(article.titleTranslated || article.title);
  const cleanTitleOriginal = decodeHtmlEntities(article.title);
  const cleanInitialSummaryTranslated = decodeHtmlEntities(
    article.summaryTranslated || article.summary
  );
  const cleanInitialSummaryOriginal = decodeHtmlEntities(article.summary);
  const isTranslated = !!(
    article.titleTranslated ||
    article.summaryTranslated ||
    article.summary500Translated
  );

  const displayTitle = showOriginalLang ? cleanTitleOriginal : cleanTitle;
  const cleanInitialSummary = showOriginalLang
    ? cleanInitialSummaryOriginal
    : cleanInitialSummaryTranslated;
  const displayedSummary500 =
    !showOriginalLang && article.summary500Translated
      ? article.summary500Translated
      : article.summary500;
  const canTranslateSummary500 =
    article.region === 'international' &&
    !!article.summary500 &&
    !article.summary500Translated;
  const summaryWordCount = displayedSummary500 ? countWords(displayedSummary500) : 0;
  const readingMinutes = Math.max(1, Math.ceil(summaryWordCount / 220));

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-card">
      {/* Thanh tiến trình đọc (Reading Progress) */}
      <div
        className="fixed top-0 left-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400 z-50 transition-all duration-150"
        style={{ width: `${readingProgress}%` }}
      />

      {/* Sticky Top Toolbar */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border px-3 py-2 flex items-center justify-between shadow-xs">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors active:scale-95"
          title={t('reader.back')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5">
          {/* Kiểu font: Sans (Hiện đại) vs Serif (Báo chí truyền thống) */}
          <button
            onClick={() => setFontFamily((prev) => (prev === 'sans' ? 'serif' : 'sans'))}
            className={`px-2 py-1 rounded-xl text-xs font-semibold border transition-all ${
              fontFamily === 'serif'
                ? 'bg-primary/10 border-primary/30 text-primary font-serif'
                : 'bg-muted/50 border-border text-muted-foreground'
            }`}
            title="Đổi kiểu chữ (Sans / Serif)"
          >
            {fontFamily === 'serif' ? 'Serif' : 'Sans'}
          </button>

          {/* Cỡ chữ */}
          <div className="flex items-center bg-muted/60 rounded-xl p-0.5 text-xs">
            <button
              onClick={() => setTextSize('sm')}
              className={`px-2 py-1 rounded-lg transition-all ${
                textSize === 'sm' ? 'bg-primary text-white font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              A-
            </button>
            <button
              onClick={() => setTextSize('base')}
              className={`px-2 py-1 rounded-lg transition-all ${
                textSize === 'base' ? 'bg-primary text-white font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              A
            </button>
            <button
              onClick={() => setTextSize('lg')}
              className={`px-2 py-1 rounded-lg transition-all ${
                textSize === 'lg' ? 'bg-primary text-white font-bold shadow-xs' : 'text-muted-foreground'
              }`}
            >
              A+
            </button>
          </div>

          {/* Âm nền tập trung theo chủ đề */}
          <div className="relative">
            <button
              onClick={() => setShowAudioMenu((v) => !v)}
              className={`p-2 rounded-xl hover:bg-muted transition-colors active:scale-95 ${
                isAudioPlaying ? 'text-primary bg-primary/10' : 'text-muted-foreground'
              }`}
              title="Âm nền tập trung khi đọc"
              aria-label="Âm nền tập trung khi đọc"
            >
              <Headphones className="w-4 h-4" />
            </button>

            {showAudioMenu && (
              <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-card border border-border shadow-2xl p-3 space-y-2.5 z-50 font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">Âm nền khi đọc</span>
                  <button
                    onClick={handleToggleReaderAudio}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      isAudioPlaying
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                  >
                    {isAudioPlaying ? (
                      <>
                        <Volume2 className="w-3 h-3" /> Đang bật
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-3 h-3" /> Đã tắt
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>Âm lượng</span>
                    <span>{Math.round(audioSettings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.8}
                    step={0.05}
                    value={audioSettings.volume}
                    onChange={(e) => handleReaderVolumeChange(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 gap-1 pt-1 border-t border-border/50 max-h-56 overflow-y-auto">
                  {AMBIENT_SOUNDS.map((s) => {
                    const selected = activeSoundId === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => handleSelectReaderSound(s.id)}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[11px] transition-colors ${
                          selected
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'hover:bg-muted text-foreground'
                        }`}
                      >
                        <span>{s.emoji}</span>
                        <span className="truncate flex-1">{s.label}</span>
                      </button>
                    );
                  })}

                  {customTracks.length > 0 && (
                    <>
                      <div className="text-[10px] font-semibold text-muted-foreground px-2 pt-2 pb-0.5">
                        Nhạc của tôi (Offline)
                      </div>
                      {customTracks.map((tr) => {
                        const refId: AmbientSoundId = `${CUSTOM_SOUND_PREFIX}${tr.id}`;
                        const selected = activeSoundId === refId;
                        return (
                          <button
                            key={tr.id}
                            onClick={() => handleSelectReaderSound(refId)}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[11px] transition-colors ${
                              selected
                                ? 'bg-primary/10 text-primary font-semibold'
                                : 'hover:bg-muted text-foreground'
                            }`}
                          >
                            <span>🎵</span>
                            <span className="truncate flex-1">{tr.name}</span>
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={toggleBookmark}
            className={`p-2 rounded-xl hover:bg-muted transition-colors active:scale-95 ${
              article.isBookmarked ? 'text-amber-500' : 'text-muted-foreground'
            }`}
            title="Lưu đọc sau"
          >
            <Bookmark className={`w-5 h-5 ${article.isBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={handleShare}
            className="p-2 rounded-xl hover:bg-muted text-muted-foreground transition-colors active:scale-95"
            title="Chia sẻ"
          >
            <Share2 className="w-5 h-5" />
          </button>

          {/* Báo cáo bài viết (Google Play News Policy compliance) */}
          <button
            onClick={() => setShowReportModal(true)}
            className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-amber-500 transition-colors active:scale-95"
            title="Báo cáo / Góp ý bài viết"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`flex-1 px-4 py-4 max-w-2xl mx-auto w-full ${fontFamily === 'serif' ? 'font-serif' : 'font-sans'}`}>
        {/* Metadata Header */}
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-2.5">
          <div className="flex items-center gap-2">
            <span className="font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
              {article.sourceName || 'News'}
            </span>
            <span>•</span>
            <span>{timeAgo(article.publishedAt)}</span>
          </div>

          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-primary hover:underline font-medium"
          >
            {t('reader.originalSource')} <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Title */}
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-3 leading-snug">
          {displayTitle}
        </h1>

        {/* Translation toggle badge (only for international articles with translation) */}
        {(isTranslated || article.region === 'international') && (
          <div className="mb-3 flex items-center gap-2 flex-wrap font-sans">
            {isTranslated && (
              <button
                onClick={() => setShowOriginalLang((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-colors active:scale-95"
                title="Chuyển đổi bản dịch / bản gốc"
              >
                🌐 {showOriginalLang ? 'Xem bản dịch' : 'Xem bản gốc'}
              </button>
            )}

            {(canTranslateSummary500 || (!isTranslated && article.region === 'international')) && (
              <button
                onClick={handleTranslateArticle}
                disabled={isTranslating}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors active:scale-95 disabled:opacity-50"
                title="Dịch tiêu đề và bản tóm tắt sang ngôn ngữ bạn chọn"
              >
                {isTranslating
                  ? '⏳ Đang dịch...'
                  : article.summary500
                  ? '🌐 Dịch tóm tắt'
                  : '🌐 Dịch tiêu đề'}
              </button>
            )}
          </div>
        )}

        {/* Hero Image */}
        {article.thumbnailUrl && (
          <div className="my-3.5 rounded-2xl overflow-hidden bg-muted aspect-video relative shadow-sm border border-border/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.thumbnailUrl}
              alt={cleanTitle}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Segmented Tab: Tóm tắt 500 từ vs Toàn văn */}
        <div className="flex bg-muted/60 p-1 rounded-2xl mb-4 text-xs font-medium font-sans">
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'summary'
                ? 'bg-card text-foreground shadow-xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{t('reader.tabSummary')}</span>
          </button>

          <button
            onClick={() => setActiveTab('full')}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'full'
                ? 'bg-card text-foreground shadow-xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-primary" />
            <span>{t('reader.tabFull')}</span>
          </button>
        </div>

        {/* TAB 1: BẢN TÓM TẮT 500 TỪ */}
        {activeTab === 'summary' && (
          <div className="space-y-4">
            {/* Tóm tắt status bar */}
            <div className="flex items-center justify-between text-xs text-muted-foreground bg-primary/5 border border-primary/15 rounded-xl px-3 py-2 font-sans">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>
                  {summaryWordCount > 0
                    ? t('reader.readingTime', { words: summaryWordCount, minutes: readingMinutes })
                    : 'Bản tóm tắt cô đọng'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {article.summary500 && (
                  <button
                    onClick={handleCopySummary}
                    className="flex items-center gap-1 text-[11px] hover:text-foreground text-primary font-medium transition-colors"
                    title="Sao chép bản tóm tắt"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t('reader.copied') : t('reader.copySummary')}</span>
                  </button>
                )}

                <button
                  onClick={() => performExtraction(article, true)}
                  disabled={isExtracting}
                  className="flex items-center gap-1 text-[11px] hover:text-foreground text-muted-foreground transition-colors disabled:opacity-50"
                  title="Cập nhật lại tóm tắt"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isExtracting ? 'animate-spin' : ''}`} />
                  <span>{isExtracting ? '...' : t('reader.refreshExtract')}</span>
                </button>
              </div>
            </div>

            {/* Trạng thái đang tải trích xuất */}
            {isExtracting && !article.summary500 && (
              <div className="p-6 rounded-2xl bg-card border border-primary/20 shadow-xs flex flex-col items-center justify-center text-center space-y-3 animate-pulse font-sans">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="w-5 h-5 animate-spin" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">{t('reader.extracting')}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{t('reader.extractingDesc')}</p>
                </div>
              </div>
            )}

            {/* Thông báo lỗi nếu không fetch được */}
            {extractError && !article.summary500 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-foreground flex items-start gap-2.5 font-sans">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-amber-600 dark:text-amber-400">{t('reader.extractError')}</p>
                  <p className="text-muted-foreground mt-0.5">{extractError}</p>
                  <button
                    onClick={() => performExtraction(article, true)}
                    className="mt-2 px-3 py-1 bg-amber-500/20 text-amber-600 dark:text-amber-400 font-semibold rounded-lg hover:bg-amber-500/30 transition-colors"
                  >
                    Thử lại
                  </button>
                </div>
              </div>
            )}

            {/* Nội dung Tóm tắt 500 từ */}
            <div className={`article-prose max-w-none text-foreground/90 ${textSizeClasses[textSize]}`}>
              {cleanInitialSummary && !displayedSummary500 && (
                <p className="font-medium text-foreground/95 border-l-2 border-primary pl-3 py-1 bg-muted/20 rounded-r leading-relaxed">
                  {cleanInitialSummary}
                </p>
              )}

              {displayedSummary500 ? (
                <div className="space-y-3.5">
                  {displayedSummary500.split('\n\n').map((para, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'font-medium text-foreground border-l-[3px] border-primary pl-3.5 py-1 bg-primary/5 rounded-r leading-relaxed'
                          : 'leading-relaxed text-foreground/90'
                      }
                    >
                      {para}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* TAB 2: TOÀN VĂN BÀI VIẾT ĐÃ LÀM SẠCH VÀ BẢO MẬT XSS */}
        {activeTab === 'full' && (
          <div className="space-y-4">
            {isExtracting && !article.content && (
              <div className="p-6 text-center text-xs text-muted-foreground font-sans">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                {t('reader.extracting')}
              </div>
            )}

            {sanitizedContent ? (
              <div
                className={`article-prose max-w-none text-foreground/90 leading-relaxed ${textSizeClasses[textSize]}`}
                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
              />
            ) : (
              <div className="p-6 text-center border border-dashed border-border rounded-2xl bg-muted/20 font-sans">
                <BookOpen className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50" />
                <p className="text-xs text-muted-foreground mb-3">
                  Chưa có dữ liệu toàn bài. Nhấn nút dưới đây để trích xuất hoặc mở trang gốc.
                </p>
                <button
                  onClick={() => performExtraction(article, true)}
                  disabled={isExtracting}
                  className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow"
                >
                  {isExtracting ? 'Đang trích xuất...' : 'Trích xuất toàn bài'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* AdMob Banner thân thiện ở cuối bài viết */}
        <AdBanner placement="reader-bottom" className="mt-6 font-sans" />

        {/* Footer: Trích dẫn nguồn và mở bài viết gốc */}
        <div className="mt-6 pt-5 border-t border-border/60 text-center font-sans">
          <p className="text-xs text-muted-foreground mb-3">
            {t('reader.publishedBy')} <strong className="text-foreground">{article.sourceName}</strong>
          </p>
          <div className="flex items-center justify-center gap-2">
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow hover:bg-primary/90 transition-all active:scale-[0.98]"
            >
              <span>{t('reader.openOriginalBtn')}</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-muted-foreground text-xs font-medium transition-all"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Góp ý / Báo lỗi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Báo cáo nội dung / Khiếu nại đính chính (Google Play News Policy compliance) */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border shadow-2xl rounded-2xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Báo cáo bài viết & Bản quyền</span>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg hover:bg-muted text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="text-center py-4 space-y-2">
                <Check className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className="text-sm font-semibold text-foreground">Cảm ơn bạn đã phản hồi!</h4>
                <p className="text-xs text-muted-foreground">
                  Ý kiến của bạn giúp chúng tôi nâng cao chất lượng nguồn tin và bảo vệ quyền tác giả.
                </p>
                <button
                  onClick={() => {
                    setShowReportModal(false);
                    setReportSuccess(false);
                  }}
                  className="mt-3 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl"
                >
                  Đóng
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  Newme là ứng dụng tổng hợp tin tức từ các luồng RSS công khai và luôn tôn trọng bản quyền của đơn vị xuất bản:
                </p>

                <div className="p-3 bg-muted/40 rounded-xl space-y-1.5 border border-border/50">
                  <div><strong>Nguồn phát hành:</strong> {article.sourceName}</div>
                  <div className="truncate"><strong>Liên kết gốc:</strong> {article.link}</div>
                  <div><strong>Liên hệ ban biên tập Newme:</strong> contact@newme.app</div>
                </div>

                <div className="space-y-2 pt-1">
                  <a
                    href={`mailto:contact@newme.app?subject=${encodeURIComponent(`[Khiếu nại/Góp ý] ${article.title}`)}&body=${encodeURIComponent(`Chào ban quản trị Newme,\n\nTôi muốn góp ý/báo lỗi về bài viết:\nTiêu đề: ${article.title}\nNguồn: ${article.link}\n\nNội dung góp ý:\n`)}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow hover:bg-primary/90 transition-colors"
                  >
                    <span>Gửi email khiếu nại / Đính chính</span>
                  </a>

                  <button
                    onClick={() => {
                      handleDeleteLocally();
                    }}
                    className="w-full py-2 px-3 bg-destructive/10 text-destructive hover:bg-destructive/20 font-medium rounded-xl transition-colors"
                  >
                    Ẩn và xóa bài viết này khỏi thiết bị của tôi
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReaderPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-muted-foreground flex items-center justify-center min-h-[50vh]">
          <RefreshCw className="w-5 h-5 animate-spin text-primary mr-2" />
          <span>Đang mở Reader Mode...</span>
        </div>
      }
    >
      <ReaderContent />
    </Suspense>
  );
}
