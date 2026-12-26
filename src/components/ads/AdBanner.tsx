'use client';

import React from 'react';
import { Megaphone } from 'lucide-react';

interface AdBannerProps {
  placement?: 'feed-inline' | 'reader-bottom' | 'sticky-footer';
  className?: string;
}

/**
 * AdBanner — Tuân thủ Google Play / AdMob Policy & CCS Standard v5.1 (mục 1.9 & 2.3).
 *
 * - KHÔNG hiển thị quảng cáo giả hoặc gắn nhãn "Google AdMob Partner" khi chưa tích hợp SDK thật.
 * - Trên môi trường Development: hiển thị khung vị trí quảng cáo mẫu (chỉ để căn layout & kiểm tra khoảng cách >= 32dp).
 * - Trên môi trường Production: tự động ẩn cho đến khi tích hợp @capacitor-community/admob + Google UMP CMP
 *   và bật cờ NEXT_PUBLIC_ADMOB_ENABLED=true.
 */
export function AdBanner({ placement = 'feed-inline', className = '' }: AdBannerProps) {
  const isDev = process.env.NODE_ENV === 'development';
  const admobEnabled = process.env.NEXT_PUBLIC_ADMOB_ENABLED === 'true';

  if (!admobEnabled && !isDev) {
    return null;
  }

  return (
    <div
      data-ad-placement={placement}
      aria-label="Khu vực quảng cáo được tài trợ"
      className={`my-8 p-3 rounded-2xl bg-muted/30 border border-dashed border-border/80 relative overflow-hidden ${className}`}
    >
      {/* Nhãn 'Quảng cáo / Sponsored' bắt buộc theo chính sách Google AdMob */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground/80 mb-1.5">
        <span className="bg-muted px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider text-[9px] border border-border/50">
          {admobEnabled ? 'Quảng cáo / Ad' : 'Vị trí quảng cáo (Dev Preview)'}
        </span>
        <span className="text-[10px] opacity-70">{placement}</span>
      </div>

      {/* Container giữ chỗ (tránh layout shift khi SDK quảng cáo tải xong) */}
      <div className="flex items-center gap-3 min-h-[50px]">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 border border-primary/15">
          <Megaphone className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-foreground/80">
            {admobEnabled
              ? 'Đang tải nội dung tài trợ...'
              : 'Khung AdMob Banner mẫu — ẩn tự động ở bản production'}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {admobEnabled
              ? 'Cần cấu hình @capacitor-community/admob & Google UMP CMP.'
              : 'Khoảng đệm an toàn ≥ 32dp tuân thủ CCS v5.1.'}
          </p>
        </div>
      </div>
    </div>
  );
}
