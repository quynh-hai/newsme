import type { CapacitorConfig } from '@capacitor/cli';

const isDev = process.env.CAP_DEV === 'true';

const config: CapacitorConfig = {
  appId: 'com.newme.newsapp',
  appName: 'Newme - AI News & Digest',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    // Chỉ bật cleartext khi chạy dev nội bộ (CAP_DEV=true); production luôn bắt buộc HTTPS
    cleartext: isDev,
  },
};

export default config;
