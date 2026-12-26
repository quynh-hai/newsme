import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// SVG design for Newme app icon
// Theme: Deep futuristic dark gradient, glowing cyan-to-indigo "N" folded newspaper/lightning bolt, with subtle AI sparkle badge.
const svgIcon = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1120" />
      <stop offset="50%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#1e1b4b" />
    </linearGradient>

    <linearGradient id="primary-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="50%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#6366f1" />
    </linearGradient>

    <linearGradient id="accent-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a855f7" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>

    <linearGradient id="sheet-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.8" />
    </linearGradient>

    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="16" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Background Squircle -->
  <rect width="512" height="512" rx="112" fill="url(#bg)" />

  <!-- Subtle inner border -->
  <rect x="8" y="8" width="496" height="496" rx="104" fill="none" stroke="url(#primary-grad)" stroke-width="4" stroke-opacity="0.3" />

  <!-- Background News Stack Silhouette -->
  <rect x="136" y="100" width="240" height="312" rx="24" fill="#1e293b" opacity="0.6" transform="rotate(-6 256 256)" />
  <rect x="146" y="100" width="240" height="312" rx="24" fill="#334155" opacity="0.5" transform="rotate(3 256 256)" />

  <!-- Main News Card Container -->
  <rect x="136" y="100" width="240" height="312" rx="28" fill="#0f172a" stroke="rgba(255,255,255,0.12)" stroke-width="2" />

  <!-- News Header Lines -->
  <rect x="166" y="136" width="70" height="8" rx="4" fill="#38bdf8" />
  <rect x="166" y="154" width="180" height="6" rx="3" fill="#64748b" opacity="0.7" />
  <rect x="166" y="168" width="140" height="6" rx="3" fill="#64748b" opacity="0.5" />

  <!-- Stylized Fast "N" / AI lightning fold -->
  <g filter="url(#glow)">
    <!-- Left vertical bar of N -->
    <path d="M 180 200 L 210 200 L 210 360 L 180 360 Z" fill="url(#primary-grad)" rx="6" />

    <!-- Diagonal fold of N -->
    <path d="M 200 200 L 235 200 L 312 360 L 277 360 Z" fill="url(#primary-grad)" />

    <!-- Right vertical bar of N -->
    <path d="M 302 200 L 332 200 L 332 360 L 302 360 Z" fill="url(#primary-grad)" rx="6" />
  </g>

  <!-- AI Sparkle Badge (Top Right) -->
  <g transform="translate(330, 110)">
    <circle cx="20" cy="20" r="22" fill="#0f172a" stroke="url(#accent-grad)" stroke-width="2.5" />
    <!-- 4-point star -->
    <path d="M 20 8 Q 20 20 8 20 Q 20 20 20 32 Q 20 20 32 20 Q 20 20 20 8 Z" fill="url(#accent-grad)" />
  </g>

  <!-- Speed / Pulse lines at bottom -->
  <rect x="176" y="382" width="60" height="4" rx="2" fill="#38bdf8" opacity="0.8" />
  <rect x="246" y="382" width="90" height="4" rx="2" fill="#818cf8" opacity="0.6" />
</svg>
`;

async function generate() {
  console.log('🚀 Generating icons & splash assets for Web, PWA & Android...');

  const rootDir = process.cwd();
  const publicDir = path.join(rootDir, 'public');
  const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');

  // Save SVG
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgIcon, 'utf-8');
  console.log('✓ Saved public/icon.svg');

  const svgBuffer = Buffer.from(svgIcon);

  // 1. Web & PWA icons
  await sharp(svgBuffer).resize(192, 192).png().toFile(path.join(publicDir, 'icon-192.png'));
  console.log('✓ Generated public/icon-192.png');

  await sharp(svgBuffer).resize(512, 512).png().toFile(path.join(publicDir, 'icon-512.png'));
  console.log('✓ Generated public/icon-512.png');

  await sharp(svgBuffer).resize(32, 32).png().toFile(path.join(publicDir, 'favicon.png'));
  console.log('✓ Generated public/favicon.png');

  // 2. Android launcher mipmaps
  const mipmaps = [
    { dir: 'mipmap-mdpi', size: 48 },
    { dir: 'mipmap-hdpi', size: 72 },
    { dir: 'mipmap-xhdpi', size: 96 },
    { dir: 'mipmap-xxhdpi', size: 144 },
    { dir: 'mipmap-xxxhdpi', size: 192 },
  ];

  for (const item of mipmaps) {
    const targetDir = path.join(androidResDir, item.dir);
    if (fs.existsSync(targetDir)) {
      await sharp(svgBuffer).resize(item.size, item.size).png().toFile(path.join(targetDir, 'ic_launcher.png'));
      await sharp(svgBuffer).resize(item.size, item.size).png().toFile(path.join(targetDir, 'ic_launcher_round.png'));
      console.log(`✓ Generated Android launcher icons for ${item.dir} (${item.size}x${item.size})`);
    }
  }

  // 3. App-ads.txt for Google AdMob crawler
  const appAdsTxt = `# app-ads.txt for Newme News Aggregator
# Replace the publisher ID with your official Google AdMob publisher ID
# Example:
google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
`;
  fs.writeFileSync(path.join(publicDir, 'app-ads.txt'), appAdsTxt, 'utf-8');
  console.log('✓ Generated public/app-ads.txt');

  console.log('🎉 All assets generated successfully!');
}

generate().catch(console.error);
