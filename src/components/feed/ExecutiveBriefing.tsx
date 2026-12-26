'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Clock } from 'lucide-react';
import { LocalArticle } from '@/types';
import { decodeHtmlEntities, timeAgo } from '@/lib/utils';
import { db } from '@/lib/db';

interface ExecutiveBriefingProps {
  articles: LocalArticle[];
}

export function ExecutiveBriefing({ articles }: ExecutiveBriefingProps) {
  // Lấy 3 bài viết nổi bật mới nhất
  const topStories = articles.slice(0, 3);

  if (topStories.length === 0) return null;

  const handleStoryClick = async (story: LocalArticle) => {
    if (story.id && !story.isRead) {
      await db.articles.update(story.id, { isRead: true, readAt: new Date() });
    }
  };

  return (
    <div className="mb-4 bg-gradient-to-br from-primary/10 via-card to-card border border-primary/25 rounded-3xl p-4 shadow-xs relative overflow-hidden">
      {/* Background ambient decorative light */}
      <div className="absolute -right-8 -top-8 w-32 h-32 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between mb-3 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-foreground tracking-tight">
              Điểm tin tiêu điểm • 60 Giây
            </h3>
            <p className="text-[10px] text-muted-foreground">
              3 tin quan trọng chọn lọc — Tiết kiệm thời gian đọc
            </p>
          </div>
        </div>

        <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          Tiêu điểm
        </span>
      </div>

      {/* 3 Top Stories List */}
      <div className="space-y-2.5 relative z-10">
        {topStories.map((story, idx) => {
          const title = decodeHtmlEntities(story.titleTranslated || story.title);
          const isTranslated = !!story.titleTranslated;
          const estimatedWords = story.wordCount || (story.summary ? story.summary.split(/\s+/).length * 4 : 350);
          const estMinutes = Math.max(1, Math.round(estimatedWords / 220));

          return (
            <Link
              key={story.id || story.guid || idx}
              href={`/read?id=${story.id}`}
              onClick={() => handleStoryClick(story)}
              className={`group flex items-center gap-3 p-2.5 rounded-xl bg-card/75 hover:bg-card border border-border/40 hover:border-primary/40 transition-all duration-150 active:scale-[0.99] overflow-hidden ${
                story.isRead ? 'opacity-80' : 'opacity-100'
              }`}
            >
              <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                {idx + 1}
              </span>

              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1 flex-wrap">
                  {!story.isRead && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 animate-pulse" />
                  )}
                  <span className="font-semibold text-primary truncate max-w-[110px]">
                    {story.sourceName}
                  </span>
                  <span>•</span>
                  <span>{timeAgo(story.publishedAt)}</span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5 text-muted-foreground/80">
                    <Clock className="w-2.5 h-2.5" />
                    {estMinutes}p
                  </span>
                  {isTranslated && (
                    <span className="text-[9px] font-medium text-blue-500 bg-blue-500/10 px-1.5 py-0.5 rounded-full">
                      🌐 Dịch
                    </span>
                  )}
                </div>

                <h4 className="text-xs sm:text-sm font-semibold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors tracking-tight">
                  {title}
                </h4>
              </div>

              {story.thumbnailUrl && (
                <div
                  className="shrink-0 w-14 h-14 rounded-xl overflow-hidden bg-muted relative shadow-2xs border border-border/30 aspect-square"
                  style={{ width: '56px', height: '56px', minWidth: '56px', minHeight: '56px' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={story.thumbnailUrl}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
