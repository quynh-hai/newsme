'use client';

import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bookmark, Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { ArticleCard } from '@/components/feed/ArticleCard';
import { LocalArticle } from '@/types';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';

export default function BookmarksPage() {
  const { t } = useI18n();
  const { showToast, confirmAction } = useToast();

  const bookmarks = useLiveQuery(async () => {
    const items = await db.articles.filter((a) => !!a.isBookmarked).toArray();
    return items.sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  });

  const clearAllBookmarks = async () => {
    const ok = await confirmAction({
      title: t('bookmarks.clearAll'),
      message: `${t('bookmarks.clearAll')}?`,
      destructive: true,
    });
    if (ok) {
      const bookmarked = await db.articles.filter((a) => !!a.isBookmarked).toArray();
      await db.articles.bulkUpdate(
        bookmarked
          .filter((item) => item.id !== undefined)
          .map((item) => ({ key: item.id!, changes: { isBookmarked: false } }))
      );
      showToast('Đã bỏ lưu toàn bộ bài viết', 'success');
    }
  };

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-8">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold shadow-xs">
            <Bookmark className="w-4 h-4 fill-current" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">{t('bookmarks.title')}</h1>
            <p className="text-[11px] text-muted-foreground">{t('bookmarks.subtitle')}</p>
          </div>
        </div>

        {bookmarks && bookmarks.length > 0 && (
          <button
            onClick={clearAllBookmarks}
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-muted-foreground hover:text-red-500 rounded-xl hover:bg-muted transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('bookmarks.clearAll')}</span>
          </button>
        )}
      </header>

      {/* Bookmarks List */}
      <div className="flex-1 space-y-3 mt-4">
        {!bookmarks ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Đang tải...</div>
        ) : bookmarks.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Bookmark className="w-12 h-12 mx-auto mb-3 opacity-30 text-amber-500" />
            <p className="font-medium text-foreground">{t('bookmarks.empty')}</p>
            <p className="text-xs text-muted-foreground mt-1 px-4 leading-relaxed">
              {t('bookmarks.emptyDesc')}
            </p>
          </div>
        ) : (
          bookmarks.map((article: LocalArticle) => (
            <ArticleCard key={article.id} article={article} />
          ))
        )}
      </div>
    </div>
  );
}
