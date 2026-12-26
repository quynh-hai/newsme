'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ExternalLink, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface LicenseItem {
  name: string;
  version: string;
  license: string;
  purpose: string;
  url?: string;
}

const LICENSES: LicenseItem[] = [
  { name: '@capacitor/android', version: '8.6.0', license: 'MIT', purpose: 'Đóng gói ứng dụng chạy Android Native', url: 'https://github.com/ionic-team/capacitor' },
  { name: '@capacitor/cli', version: '8.6.0', license: 'MIT', purpose: 'Công cụ dòng lệnh build & đồng bộ Native', url: 'https://github.com/ionic-team/capacitor' },
  { name: '@capacitor/core', version: '8.6.0', license: 'MIT', purpose: 'Cầu nối Webview và native Android bridge', url: 'https://github.com/ionic-team/capacitor' },
  { name: '@mozilla/readability', version: '0.6.0', license: 'Apache-2.0', purpose: 'Bóc tách văn bản bài báo, loại bỏ rác/quảng cáo', url: 'https://github.com/mozilla/readability' },
  { name: 'dexie', version: '4.4.7', license: 'Apache-2.0', purpose: 'Cơ sở dữ liệu IndexedDB Local-First trên thiết bị', url: 'https://dexie.org' },
  { name: 'dexie-react-hooks', version: '1.1.7', license: 'Apache-2.0', purpose: 'React hooks phản hồi dữ liệu thời gian thực', url: 'https://dexie.org' },
  { name: 'dompurify', version: '3.5.2', license: 'MPL-2.0 / Apache-2.0', purpose: 'Khử độc HTML, ngăn ngừa tấn công XSS (Bảo mật Google Play)', url: 'https://github.com/cure53/DOMPurify' },
  { name: 'fast-xml-parser', version: '5.12.1', license: 'MIT', purpose: 'Phân tích cú pháp RSS / Atom Feed cực nhanh', url: 'https://github.com/NaturalIntelligence/fast-xml-parser' },
  { name: 'lucide-react', version: '0.468.0', license: 'ISC', purpose: 'Biểu tượng giao diện tối giản chuẩn thiết kế hiện đại', url: 'https://lucide.dev' },
  { name: 'next', version: '14.2.35', license: 'MIT', purpose: 'Framework React hỗ trợ Static Export & Router', url: 'https://nextjs.org' },
  { name: 'react & react-dom', version: '18.3.1', license: 'MIT', purpose: 'Thư viện UI cốt lõi', url: 'https://react.dev' },
  { name: 'tailwindcss', version: '3.4.19', license: 'MIT', purpose: 'Khung giao diện tiện ích CSS đa nền tảng', url: 'https://tailwindcss.com' },
  { name: 'sharp', version: '0.35.5', license: 'Apache-2.0', purpose: 'Tối ưu kích thước biểu tượng và tài sản hình ảnh', url: 'https://sharp.pixelplumbing.com' },
];

export default function LicensesPage() {
  const { t } = useI18n();

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-12 max-w-2xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center gap-3 pb-3 border-b border-border/50">
        <Link
          href="/settings"
          className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-bold text-lg tracking-tight">Giấy Phép Mã Nguồn Mở</h1>
          <p className="text-[11px] text-muted-foreground">Tuân thủ tiêu chuẩn CCS Standard v5.1 (Mục 1.3)</p>
        </div>
      </header>

      {/* Intro box */}
      <div className="mt-4 p-3.5 rounded-2xl bg-primary/5 border border-primary/15 text-xs text-foreground/90 space-y-1.5 leading-relaxed">
        <div className="flex items-center gap-1.5 font-semibold text-primary">
          <ShieldCheck className="w-4 h-4" />
          <span>Cam kết tính minh bạch mã nguồn mở</span>
        </div>
        <p className="text-muted-foreground text-[11px]">
          Ứng dụng <strong>Newme</strong> chỉ sử dụng các thư viện với giấy phép mở cho phép thương mại hóa (Permissive Licenses: MIT, Apache-2.0, ISC, BSD). Ứng dụng không sử dụng bất kỳ thư viện nào thuộc nhóm Copyleft giới hạn (GPL/AGPL/SSPL).
        </p>
      </div>

      {/* License List */}
      <div className="mt-4 space-y-2.5">
        {LICENSES.map((lib) => (
          <div
            key={lib.name}
            className="p-3.5 rounded-2xl bg-card border border-border/70 shadow-xs flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-foreground">{lib.name}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                {lib.license}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{lib.purpose}</p>
            <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground/80 border-t border-border/30">
              <span>Phiên bản: {lib.version}</span>
              {lib.url && (
                <a
                  href={lib.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary hover:underline font-medium"
                >
                  Kho lưu trữ <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Notice */}
      <div className="mt-6 p-3 rounded-xl bg-muted/40 text-[11px] text-muted-foreground text-center">
        Chi tiết nội dung đầy đủ được lưu trữ tại file <code className="font-mono bg-muted px-1 rounded">THIRD_PARTY_NOTICES.md</code> trong mã nguồn dự án.
      </div>
    </div>
  );
}
