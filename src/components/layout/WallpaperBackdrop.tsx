'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { db } from '@/lib/db';
import {
  DEFAULT_WALLPAPER_SETTINGS,
  WALLPAPER_EVENT,
  WALLPAPER_PRESETS,
  WallpaperSettings,
  getWallpaperSettings,
} from '@/lib/wallpaper';

export function WallpaperBackdrop() {
  const pathname = usePathname();
  const [settings, setSettings] = useState<WallpaperSettings>(DEFAULT_WALLPAPER_SETTINGS);
  const [customDataUrl, setCustomDataUrl] = useState<string>('');
  const [isDark, setIsDark] = useState<boolean>(true);

  // Sync dark/light state from <html class="dark">
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const updateDark = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    updateDark();
    const observer = new MutationObserver(updateDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  // Load saved wallpaper settings & listen for live updates
  useEffect(() => {
    let mounted = true;
    getWallpaperSettings().then((s) => {
      if (mounted) setSettings(s);
    });

    const onChanged = (e: Event) => {
      const customEvent = e as CustomEvent<WallpaperSettings>;
      if (customEvent.detail) {
        setSettings(customEvent.detail);
      } else {
        getWallpaperSettings().then((s) => {
          if (mounted) setSettings(s);
        });
      }
    };

    window.addEventListener(WALLPAPER_EVENT, onChanged);
    return () => {
      mounted = false;
      window.removeEventListener(WALLPAPER_EVENT, onChanged);
    };
  }, []);

  // Resolve custom wallpaper image from IndexedDB
  useEffect(() => {
    let active = true;
    if (settings.mode !== 'custom' || !settings.customId) {
      setCustomDataUrl('');
      return;
    }
    db.wallpapers
      .get(settings.customId)
      .then((item) => {
        if (active) setCustomDataUrl(item?.dataUrl || '');
      })
      .catch(() => {
        if (active) setCustomDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [settings.mode, settings.customId]);

  const isReaderRoute = pathname?.startsWith('/read');
  const shouldHideForReader = settings.disableOnReader && isReaderRoute;

  const activePreset =
    settings.mode === 'preset' && settings.presetId !== 'none'
      ? WALLPAPER_PRESETS.find((p) => p.id === settings.presetId)
      : undefined;

  const hasCustomImage = settings.mode === 'custom' && !!customDataUrl;
  const isActive = !shouldHideForReader && (!!activePreset || hasCustomImage);

  // Toggle frosted glass card opacity via CSS variable on <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (isActive) {
      root.setAttribute('data-wallpaper', 'on');
      const alpha = Math.max(0.6, Math.min(1, settings.cardOpacity / 100));
      root.style.setProperty('--wallpaper-card-alpha', String(alpha));
    } else {
      root.removeAttribute('data-wallpaper');
      root.style.removeProperty('--wallpaper-card-alpha');
    }
  }, [isActive, settings.cardOpacity]);

  if (!isActive) return null;

  const overlayColor = isDark
    ? `rgba(6, 10, 20, ${Math.min(0.85, Math.max(0, settings.overlay / 100))})`
    : `rgba(255, 255, 255, ${Math.min(0.85, Math.max(0, settings.overlay / 100))})`;

  const isGridPreset = activePreset?.id === 'mist-grid';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {/* Background image or modern CSS mesh preset */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={
          hasCustomImage
            ? {
                backgroundImage: `url("${customDataUrl}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: settings.blur > 0 ? `blur(${settings.blur}px)` : undefined,
                transform: settings.blur > 0 ? 'scale(1.06)' : undefined,
              }
            : {
                backgroundImage: isDark ? activePreset!.darkCss : activePreset!.lightCss,
                backgroundSize: isGridPreset ? '22px 22px, cover, cover, cover' : 'cover',
                filter: settings.blur > 0 ? `blur(${settings.blur}px)` : undefined,
              }
        }
      />

      {/* Contrast / Dim overlay for reading legibility */}
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ backgroundColor: overlayColor }}
      />
    </div>
  );
}
