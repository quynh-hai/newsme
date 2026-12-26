'use client';

import { useEffect } from 'react';
import { db } from '@/lib/db';

export type ThemeMode = 'dark' | 'light' | 'system' | 'midnight' | 'oled' | 'sepia';

export const THEME_OPTIONS: { id: ThemeMode; label: string; isDark: boolean; swatch: string }[] = [
  { id: 'dark', label: 'Tối', isDark: true, swatch: 'linear-gradient(135deg,#090d16,#1e293b)' },
  { id: 'midnight', label: 'Midnight', isDark: true, swatch: 'linear-gradient(135deg,#060b1d,#1d2d5c)' },
  { id: 'oled', label: 'OLED', isDark: true, swatch: 'linear-gradient(135deg,#000000,#141414)' },
  { id: 'light', label: 'Sáng', isDark: false, swatch: 'linear-gradient(135deg,#f8fafc,#dbeafe)' },
  { id: 'sepia', label: 'Sepia', isDark: false, swatch: 'linear-gradient(135deg,#f8f1e4,#e7d8be)' },
  { id: 'system', label: 'Hệ thống', isDark: false, swatch: 'linear-gradient(135deg,#0f172a 50%,#f8fafc 50%)' },
];

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return (
    value === 'dark' ||
    value === 'light' ||
    value === 'system' ||
    value === 'midnight' ||
    value === 'oled' ||
    value === 'sepia'
  );
}

export function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const isDark =
    mode === 'dark' ||
    mode === 'midnight' ||
    mode === 'oled' ||
    (mode === 'system' && prefersDark);

  document.documentElement.classList.toggle('dark', isDark);
  const resolvedDataTheme = mode === 'system' ? (isDark ? 'dark' : 'light') : mode;
  document.documentElement.setAttribute('data-theme', resolvedDataTheme);

  try {
    localStorage.setItem('newme_theme', mode);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export function ThemeSync() {
  useEffect(() => {
    let mediaQuery: MediaQueryList | null = null;
    let currentMode: ThemeMode = 'dark';

    const handleSystemChange = () => {
      if (currentMode === 'system') {
        applyThemeToDocument('system');
      }
    };

    async function loadTheme() {
      try {
        const saved = await db.preferences.get('theme');
        currentMode = isValidThemeMode(saved?.value) ? saved.value : 'dark';
        applyThemeToDocument(currentMode);

        if (window.matchMedia) {
          mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
          mediaQuery.addEventListener('change', handleSystemChange);
        }
      } catch {
        // ignore DB errors on initial render
      }
    }

    loadTheme();

    return () => {
      if (mediaQuery) {
        mediaQuery.removeEventListener('change', handleSystemChange);
      }
    };
  }, []);

  return null;
}
