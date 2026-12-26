'use client';

import React from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink, Globe2, Sparkles, Clock } from 'lucide-react';
import { LocalArticle } from '@/types';
import { timeAgo, decodeHtmlEntities } from '@/lib/utils';
import { db } from '@/lib/db';
import { useI18n } from '@/lib/i18n';

interface ArticleCardProps {
  article: LocalArticle;
  onBookmarkToggle?: (article: LocalArticle) => void;
}

const CATEGORY_NAMES: Record<string, string> = {
  'kinh-doanh': 'Tài chính & Đầu tư',
  'cong-nghe': 'Công nghệ & AI',
  'tin-tuc': 'Thời sự & Vĩ mô',
  'doi-song': 'Sức khỏe & Lối sống',
  'giai-tri': 'Văn hóa & Đọc sâu',
  'the-thao': 'Thể thao & Năng lượng',
};

export function ArticleCard({ article, onBookmarkToggle }: ArticleCardProps) {
  const { t } = useI18n();

  const toggleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (article.id) {
      const nextState = !article.isBookmarked;
      await db.articles.update(article.id, { isBookmarked: nextState });
      if (onBookmarkToggle) {
        onBookmarkToggle({ ...article, isBookmarked: nextState });
      }
    }
  };

  const handleArticleClick = async () => {
    if (article.id && !article.isRead) {
      await db.articles.update(article.id, { isRead: true, readAt: new Date() });
    }
  };

  const displayTitle = decodeHtmlEntities(article.titleTranslated || article.title);
  const displaySummary = decodeHtmlEntities(article.summaryTranslated || article.summary);
  const isTranslated = !!(article.titleTranslated || article.summaryTranslated);
  const categoryLabel = CATEGORY_NAMES[article.category || ''] || article.category;

  // Tính toán thời gian đọc ước tính
  const estimatedWords = article.wordCount || (displaySummary ? displaySummary.split(/\s+/).length * 4 : 350);
  const estMinutes = Math.max(1, Math.round(estimatedWords / 220));

  return (
    <article
      onClick={handleArticleClick}
      className={`group relative bg-card border border-border/70 rounded-2xl overflow-hidden transition-all duration-200 active:scale-[0.99] hover:border-primary/40 hover:shadow-md ${
        article.isRead ? 'opacity-85' : 'opacity-100'
      }`}
    >
      <Link href={`/read?id=${article.id}`} className="block p-4">
        <div className="flex gap-3.5">
          <div className="flex-1 min-w-0">
            {/* Header info: Source, Category & Reading Time */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1.5 flex-wrap">
              {!article.isRead && (
                <span className="w-2 h-2 rounded-full bg-primary shrink-0 animate-pulse" title="Tin mới chưa đọc" />
              )}

              <span className="font-semibold text-primary truncate max-w-[120px]">
                {article.sourceName || 'News'}
              </span>

              {categoryLabel && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                  {categoryLabel}
                </span>
              )}

              {article.region === 'international' ? (
                <span className="text-[10px] font-semibold px-1 py-0.5 rounded bg-blue-500/10 text-blue-500 flex items-center gap-0.5">
                  <Globe2 className="w-2.5 h-2.5" />
                  {article.language?.toUpperCase() || 'INTL'}
                </span>
              ) : null}

              <span>•</span>
              <span className="shrink-0">{timeAgo(article.publishedAt)}</span>

              <span className="shrink-0 flex items-center gap-0.5 text-[11px] text-muted-foreground/80">
                <Clock className="w-2.5 h-2.5" />
                {estMinutes}p đọc
              </span>
            </div>

            {/* Title */}
            <h3
              className={`text-sm sm:text-base font-semibold line-clamp-2 leading-snug group-hover:text-primary transition-colors tracking-tight ${
                article.isRead ? 'text-muted-foreground font-normal' : 'text-foreground'
              }`}
            >
              {displayTitle}
            </h3>

            {/* Snippet / Summary */}
            {displaySummary && (
              <p className="text-xs text-muted-foreground/80 line-clamp-2 mt-1.5 leading-relaxed font-normal">
                {displaySummary}
              </p>
            )}
          </div>

          {/* Thumbnail */}
          {article.thumbnailUrl && (
            <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-muted relative shadow-2xs border border-border/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.thumbnailUrl}
                alt={displayTitle}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
          )}
        </div>
      </Link>

      {/* Card Action footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-border/40 bg-muted/15 text-xs text-muted-foreground">
        <button
          onClick={toggleBookmark}
          className={`flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-muted transition-colors active:scale-95 ${
            article.isBookmarked ? 'text-amber-500 font-semibold' : ''
          }`}
          title="Lưu đọc sau"
        >
          <Bookmark className={`w-3.5 h-3.5 ${article.isBookmarked ? 'fill-current' : ''}`} />
          <span>{article.isBookmarked ? 'Đã lưu' : 'Lưu đọc sau'}</span>
        </button>

        <div className="flex items-center gap-2">
          {article.summary500 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <Sparkles className="w-2.5 h-2.5" />
              Đã tóm tắt ~500 từ
            </span>
          )}

          {isTranslated && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full">
              🌐 Đã dịch
            </span>
          )}

          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-muted hover:text-foreground transition-colors"
            title="Mở bài viết gốc từ nguồn"
          >
            <span>{t('reader.originalSource')}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );
}
