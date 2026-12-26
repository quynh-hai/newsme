import type { Metadata, Viewport } from 'next';
import './globals.css';
import { BottomNav } from '@/components/layout/BottomNav';
import { ThemeSync } from '@/components/layout/ThemeSync';
import { WallpaperBackdrop } from '@/components/layout/WallpaperBackdrop';
import { ToastProvider } from '@/components/ui/ToastProvider';

export const metadata: Metadata = {
  title: 'Newme - Tin tức Cá nhân hóa & Tóm tắt AI (Local-First News)',
  description:
    'Ứng dụng đọc báo và tổng hợp tin tức cá nhân hóa 100% Client-side. Hỗ trợ tóm tắt bài viết 500 từ bằng AI, đọc tin offline, bảo mật quyền riêng tư tuyệt đối.',
  keywords: [
    'tin tức',
    'báo mới',
    'tóm tắt tin tức',
    'AI news reader',
    'personalized news',
    'local first',
    'offline news',
    'vnexpress',
    'tuoi tre',
    'bbc world',
  ],
  authors: [{ name: 'Newme Team' }],
  creator: 'Newme Developer',
  publisher: 'Newme',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.png',
    apple: '/icon-192.png',
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'Newme - Tin tức Cá nhân hóa & Tóm tắt AI',
    description: 'Đọc tin tức chọn lọc, thông minh, bảo mật và hoàn toàn ngoại tuyến.',
    type: 'website',
    locale: 'vi_VN',
    siteName: 'Newme News',
  },
};

export const viewport: Viewport = {
  themeColor: '#2563eb',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <head>
        <link rel="canonical" href="https://newme-news.app" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('newme_theme');if(t==='light'||t==='sepia'){document.documentElement.classList.remove('dark');document.documentElement.setAttribute('data-theme',t);}else if(t==='dark'||t==='midnight'||t==='oled'){document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme',t);}else if(t==='system'){var d=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);document.documentElement.setAttribute('data-theme',d?'dark':'light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/20 pb-16">
        <ThemeSync />
        <WallpaperBackdrop />
        <ToastProvider>
          <main className="max-w-md mx-auto min-h-screen flex flex-col relative z-10">
            {children}
          </main>
          <BottomNav />
        </ToastProvider>
      </body>
    </html>
  );
}
