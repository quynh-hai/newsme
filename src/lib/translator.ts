/**
 * translator.ts
 * Free translation layer for Newme using MyMemory API (1000 req/day free, no key needed).
 * Falls back to returning original text on any error.
 * All calls are stateless — no user data is tracked by the translation provider.
 */

import { db } from './db';

export type TranslationLang = 'off' | 'vi' | 'en' | 'fr' | 'es' | 'zh';

export const TRANSLATION_LANG_OPTIONS: { code: TranslationLang; label: string; flag: string }[] = [
  { code: 'off', label: 'Tắt dịch / Off', flag: '🚫' },
  { code: 'vi',  label: 'Tiếng Việt',     flag: '🇻🇳' },
  { code: 'en',  label: 'English',         flag: '🇬🇧' },
  { code: 'fr',  label: 'Français',        flag: '🇫🇷' },
  { code: 'es',  label: 'Español',         flag: '🇪🇸' },
  { code: 'zh',  label: '简体中文',         flag: '🇨🇳' },
];

interface CachedTranslation {
  text: string;
  updatedAt: number;
}

/** Simple hash for caching — no need for cryptographic security */
function simpleHash(str: string): string {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

/** Resolve MyMemory-compatible source language (MyMemory expects 'Autodetect' or ISO code, not 'auto') */
function resolveSourceLang(text: string, sourceLang: string): string {
  if (sourceLang && sourceLang !== 'auto' && sourceLang !== 'Autodetect') {
    return sourceLang === 'zh' ? 'zh-CN' : sourceLang;
  }
  // Light script heuristics before falling back to Autodetect
  if (/[\u4e00-\u9fff]/.test(text)) return 'zh-CN';
  if (/[ăâđêôơưĂÂĐÊÔƠƯáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/.test(text)) {
    return 'vi';
  }
  return 'Autodetect';
}

function resolveTargetLang(targetLang: Exclude<TranslationLang, 'off'>): string {
  return targetLang === 'zh' ? 'zh-CN' : targetLang;
}

const IN_PROGRESS: Map<string, Promise<string>> = new Map();

/**
 * Translate text (<= 500 chars) using MyMemory API.
 * Results are cached in IndexedDB (preferences table with key `trans_cache_<hash>`).
 * Returns original text on network failure or quota exhaustion.
 */
export async function translateText(
  text: string,
  targetLang: TranslationLang,
  sourceLang: string = 'auto',
): Promise<string> {
  if (!text || !text.trim() || targetLang === 'off') return text;

  const resolvedSource = resolveSourceLang(text, sourceLang);
  const resolvedTarget = resolveTargetLang(targetLang);
  if (resolvedSource === resolvedTarget) return text;

  // Truncate to 500 chars for API limits
  const truncated = text.length > 500 ? text.slice(0, 500) + '…' : text;
  const cacheKey = `trans_cache_${simpleHash(`${resolvedSource}|${resolvedTarget}|${truncated}`)}`;

  // --- Check IndexedDB cache first (supports both object & legacy string values) ---
  try {
    const cached = await db.preferences.get(cacheKey);
    if (cached && cached.value) {
      if (typeof cached.value === 'string') return cached.value;
      if (typeof cached.value === 'object' && typeof (cached.value as CachedTranslation).text === 'string') {
        return (cached.value as CachedTranslation).text;
      }
    }
  } catch {
    // ignore cache errors
  }

  // --- Deduplicate in-flight requests ---
  if (IN_PROGRESS.has(cacheKey)) {
    return IN_PROGRESS.get(cacheKey)!;
  }

  const promise = (async (): Promise<string> => {
    try {
      const langPair = `${resolvedSource}|${resolvedTarget}`;
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(truncated)}&langpair=${encodeURIComponent(langPair)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) return text;
      const data = await res.json();

      if (data?.responseStatus === 200 && data?.responseData?.translatedText) {
        const translated: string = data.responseData.translatedText;
        // Skip invalid API error strings returned inside translatedText
        if (/INVALID SOURCE LANGUAGE|MYMEMORY WARNING/i.test(translated)) {
          return text;
        }
        try {
          const entry: CachedTranslation = { text: translated, updatedAt: Date.now() };
          await db.preferences.put({ key: cacheKey, value: entry });
        } catch {
          // non-fatal
        }
        return translated;
      }
    } catch {
      // Network error or timeout — silently return original
    }
    return text;
  })();

  IN_PROGRESS.set(cacheKey, promise);
  promise.finally(() => IN_PROGRESS.delete(cacheKey));
  return promise;
}

/**
 * Split a long paragraph into chunks <= maxLen at sentence boundaries so MyMemory doesn't truncate.
 */
function splitIntoChunks(paragraph: string, maxLen: number = 450): string[] {
  if (paragraph.length <= maxLen) return [paragraph];
  const sentences = paragraph.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [paragraph];
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if (s.length > maxLen) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < s.length; i += maxLen) {
        chunks.push(s.slice(i, i + maxLen).trim());
      }
    } else if ((current + s).length > maxLen) {
      if (current.trim()) chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/**
 * Translate multi-paragraph text (e.g. ~500-word summary) safely in chunks.
 */
export async function translateLongText(
  text: string,
  targetLang: TranslationLang,
  sourceLang: string = 'auto',
): Promise<string> {
  if (!text || !text.trim() || targetLang === 'off') return text;

  const paragraphs = text.split('\n\n').filter((p) => p.trim().length > 0);
  const translatedParagraphs: string[] = [];

  for (const para of paragraphs) {
    const chunks = splitIntoChunks(para.trim(), 450);
    const translatedChunks: string[] = [];
    for (const chunk of chunks) {
      translatedChunks.push(await translateText(chunk, targetLang, sourceLang));
    }
    translatedParagraphs.push(translatedChunks.join(' '));
  }

  return translatedParagraphs.join('\n\n');
}

/** Get the user's configured translation target language */
export async function getTranslationTarget(): Promise<TranslationLang> {
  try {
    const pref = await db.preferences.get('translation_target_lang');
    if (pref && pref.value) return pref.value as TranslationLang;

    // Auto-detect: if system is Vietnamese, default to 'vi', otherwise 'off'
    const locale = (typeof navigator !== 'undefined' ? navigator.language : '') || '';
    return locale.startsWith('vi') ? 'vi' : 'off';
  } catch {
    return 'off';
  }
}

/** Save the user's translation preference */
export async function setTranslationTarget(lang: TranslationLang): Promise<void> {
  await db.preferences.put({ key: 'translation_target_lang', value: lang });
}
