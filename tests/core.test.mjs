import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { XMLParser } = require('fast-xml-parser');

function loadTsModule(relPath) {
  const fullPath = path.join(process.cwd(), relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mod = { exports: {} };
  const fn = new vm.Script(outputText, { filename: fullPath }).runInThisContext;
  vm.runInNewContext(outputText, { module: mod, exports: mod.exports, Date, Math, parseInt, String });
  return mod.exports;
}

const { decodeHtmlEntities, cleanHtmlText, timeAgo } = loadTsModule('src/lib/utils.ts');

test('decodeHtmlEntities decodes Vietnamese and punctuation entities', () => {
  assert.equal(decodeHtmlEntities('Vi&ecirc;t Nam &amp; Th&ecirc; gi&#7899;i'), 'Viêt Nam & Thê giới');
  assert.equal(decodeHtmlEntities('&ldquo;Hello&rdquo; &ndash; world'), '“Hello” – world');
  assert.equal(decodeHtmlEntities(''), '');
});

test('cleanHtmlText strips HTML tags and collapses whitespace', () => {
  assert.equal(cleanHtmlText('<p>Xin   ch&agrave;o</p><br/><b>Newme</b>'), 'Xin chào Newme');
  assert.equal(cleanHtmlText(''), '');
});

test('timeAgo returns friendly Vietnamese relative strings', () => {
  assert.equal(timeAgo(new Date(Date.now() - 10 * 1000)), '10s trước');
  assert.equal(timeAgo(new Date(Date.now() - 5 * 60 * 1000)), '5m trước');
  assert.equal(timeAgo(new Date(Date.now() - 3 * 60 * 60 * 1000)), '3h trước');
  assert.equal(timeAgo('invalid-date'), 'Vừa xong');
});

test('proxy.ts defines single local dev proxy 3031 without stale 3001', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src/lib/proxy.ts'), 'utf8');
  assert.match(src, /localhost:3031/);
  assert.doesNotMatch(src, /localhost:3001/);

  for (const file of ['rssFetcher.ts', 'rssDiscovery.ts', 'articleExtractor.ts']) {
    const content = fs.readFileSync(path.join(process.cwd(), 'src/lib', file), 'utf8');
    assert.match(content, /fetchWithProxyFallback/);
    assert.doesNotMatch(content, /DEFAULT_PROXIES/);
  }
});

test('no native alert() or confirm() left in src/app', () => {
  const pages = [
    'src/app/settings/page.tsx',
    'src/app/bookmarks/page.tsx',
    'src/app/sources/page.tsx',
    'src/app/read/page.tsx',
  ];
  for (const rel of pages) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.doesNotMatch(content, /\balert\s*\(/, `Found alert() in ${rel}`);
    assert.doesNotMatch(content, /\bconfirm\s*\(/, `Found confirm() in ${rel}`);
  }
});

test('no Dexie boolean equals(1)/notEqual(1) bug left in src', () => {
  const pages = ['src/app/settings/page.tsx', 'src/app/bookmarks/page.tsx'];
  for (const rel of pages) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.doesNotMatch(content, /\.equals\(1\)|\.notEqual\(1\)/, `Found numeric boolean query in ${rel}`);
  }
});

test('sanitizer.ts enforces rel=noopener noreferrer and blocks javascript:/data:', () => {
  const content = fs.readFileSync(path.join(process.cwd(), 'src/lib/sanitizer.ts'), 'utf8');
  assert.match(content, /noopener noreferrer/);
  assert.match(content, /ALLOW_DATA_ATTR:\s*false/);
  assert.match(content, /javascript:/);
});

test('fast-xml-parser v5 parses RSS feeds with @_ attributes cleanly', () => {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    trimValues: true,
  });

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
      <channel>
        <title>Test Feed</title>
        <item>
          <title>  Tin tức mới  </title>
          <link>https://example.com/1</link>
          <guid isPermaLink="false">guid-1</guid>
          <enclosure url="https://example.com/img.jpg" type="image/jpeg" />
        </item>
      </channel>
    </rss>`;

  const parsedRss = parser.parse(rssXml);
  assert.equal(parsedRss.rss.channel.title, 'Test Feed');
  assert.equal(parsedRss.rss.channel.item.title, 'Tin tức mới');
  assert.equal(parsedRss.rss.channel.item.guid['#text'], 'guid-1');
  assert.equal(parsedRss.rss.channel.item.enclosure['@_url'], 'https://example.com/img.jpg');
});

test('wallpaper.ts exposes modern presets and safe local-only upload/compression', () => {
  const content = fs.readFileSync(path.join(process.cwd(), 'src/lib/wallpaper.ts'), 'utf8');
  for (const id of ['none', 'aurora-indigo', 'sunset-prism', 'cyber-emerald', 'mist-grid', 'paper-glow']) {
    assert.match(content, new RegExp(`id: '${id}'`));
  }
  assert.match(content, /compressImageToDataUrl/);
  assert.match(content, /image\/webp/);
  assert.match(content, /disableOnReader:\s*true/);
});

test('wallpaperCatalog and Worker keep API keys server-side and provide curated CC0 gallery', () => {
  const catalog = fs.readFileSync(path.join(process.cwd(), 'src/lib/wallpaperCatalog.ts'), 'utf8');
  assert.match(catalog, /CURATED_WALLPAPERS/);
  assert.match(catalog, /\/wallpapers\?q=/);
  assert.doesNotMatch(catalog, /Authorization:\s*['"][^'"]+['"]/);

  const worker = fs.readFileSync(path.join(process.cwd(), 'cloudflare-worker.js'), 'utf8');
  assert.match(worker, /url\.pathname === '\/wallpapers'/);
  assert.match(worker, /PEXELS_API_KEY/);
  assert.match(worker, /UNSPLASH_ACCESS_KEY/);
});

test('ambientAudio.ts uses Web Audio API with default OFF and all 6 topics mapped', () => {
  const content = fs.readFileSync(path.join(process.cwd(), 'src/lib/ambientAudio.ts'), 'utf8');
  assert.match(content, /enabled:\s*false/);
  for (const topic of ['kinh-doanh', 'cong-nghe', 'doi-song', 'tin-tuc', 'giai-tri', 'the-thao']) {
    assert.match(content, new RegExp(`'${topic}':`));
  }
  assert.match(content, /clearActiveGraph/);
  assert.match(content, /AudioContext/);
});

test('ambientAudio.ts and db.ts support local-only custom MP3 tracks with cleanup', () => {
  const dbSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/db.ts'), 'utf8');
  assert.match(dbSrc, /audioTracks:\s*'&id, createdAt'/);

  const audioSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/ambientAudio.ts'), 'utf8');
  assert.match(audioSrc, /MAX_AUDIO_FILE_BYTES/);
  assert.match(audioSrc, /addCustomAudioTrack/);
  assert.match(audioSrc, /deleteCustomAudioTrack/);
  assert.match(audioSrc, /URL\.revokeObjectURL/);
});

test('rssDiscovery.ts supports keyword search via catalog, Google News RSS, and Feedly', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src/lib/rssDiscovery.ts'), 'utf8');
  assert.match(src, /isLikelyUrlOrDomain/);
  assert.match(src, /searchCatalogFeeds/);
  assert.match(src, /buildKeywordNewsFeed/);
  assert.match(src, /news\.google\.com\/rss\/search/);
  assert.match(src, /discoverRssByQuery/);
});
