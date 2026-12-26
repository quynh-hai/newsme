'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  Play,
  Square,
  Volume2,
  ShieldCheck,
  Upload,
  Trash2,
  Music,
  Loader2,
} from 'lucide-react';
import { CustomAudioTrack } from '@/types';
import {
  AMBIENT_SOUNDS,
  AmbientAudioSettings,
  AmbientSoundId,
  CUSTOM_SOUND_PREFIX,
  DEFAULT_AMBIENT_SETTINGS,
  addCustomAudioTrack,
  ambientEngine,
  deleteCustomAudioTrack,
  getAmbientAudioSettings,
  listCustomAudioTracks,
  saveAmbientAudioSettings,
} from '@/lib/ambientAudio';
import { formatBytes } from '@/lib/wallpaper';
import { useToast } from '@/components/ui/ToastProvider';

const TOPIC_LABELS: { id: string; label: string }[] = [
  { id: 'kinh-doanh', label: 'Tài chính & Đầu tư' },
  { id: 'cong-nghe', label: 'Công nghệ & AI' },
  { id: 'doi-song', label: 'Sức khỏe & Lối sống' },
  { id: 'tin-tuc', label: 'Thời sự & Vĩ mô' },
  { id: 'giai-tri', label: 'Văn hóa & Đọc sâu' },
  { id: 'the-thao', label: 'Thể thao & Năng lượng' },
];

export function AmbientAudioSection() {
  const { showToast, confirmAction } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [settings, setSettings] = useState<AmbientAudioSettings>(DEFAULT_AMBIENT_SETTINGS);
  const [customTracks, setCustomTracks] = useState<CustomAudioTrack[]>([]);
  const [previewSoundId, setPreviewSoundId] = useState<AmbientSoundId | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([getAmbientAudioSettings(), listCustomAudioTracks()]).then(([s, tracks]) => {
      if (!mounted) return;
      setSettings(s);
      setCustomTracks(tracks);
    });
    return () => {
      mounted = false;
      ambientEngine.stop();
    };
  }, []);

  const commit = async (next: AmbientAudioSettings) => {
    setSettings(next);
    await saveAmbientAudioSettings(next);
  };

  const handleToggleMaster = async () => {
    const nextEnabled = !settings.enabled;
    await commit({ ...settings, enabled: nextEnabled });
    if (!nextEnabled) {
      ambientEngine.stop();
      setPreviewSoundId(null);
    }
    showToast(
      nextEnabled ? 'Đã bật tự động phát âm nền khi đọc' : 'Đã tắt tự động phát âm nền',
      'info'
    );
  };

  const handleVolumeChange = async (value: number) => {
    ambientEngine.setVolume(value);
    await commit({ ...settings, volume: value });
  };

  const handleToggleTopic = async (topicId: string) => {
    const current = settings.topicMap[topicId] || {
      enabled: true,
      soundId: settings.defaultSoundId,
    };
    await commit({
      ...settings,
      topicMap: {
        ...settings.topicMap,
        [topicId]: { ...current, enabled: !current.enabled },
      },
    });
  };

  const handleChangeTopicSound = async (topicId: string, soundId: AmbientSoundId) => {
    const current = settings.topicMap[topicId] || {
      enabled: true,
      soundId: settings.defaultSoundId,
    };
    await commit({
      ...settings,
      topicMap: {
        ...settings.topicMap,
        [topicId]: { ...current, soundId },
      },
    });
    if (previewSoundId !== null) {
      const ok = await ambientEngine.play(soundId, settings.volume);
      if (ok) setPreviewSoundId(soundId);
    }
  };

  const handlePreview = async (soundId: AmbientSoundId) => {
    if (previewSoundId === soundId) {
      ambientEngine.stop();
      setPreviewSoundId(null);
      return;
    }
    const ok = await ambientEngine.play(soundId, settings.volume);
    if (ok) {
      setPreviewSoundId(soundId);
    } else {
      showToast('Không thể phát âm thanh này trên thiết bị', 'error');
    }
  };

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    try {
      const saved = await addCustomAudioTrack(file);
      setCustomTracks((prev) => [saved, ...prev]);
      showToast(`Đã lưu "${saved.name}" (${formatBytes(saved.sizeBytes)})`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải tệp âm thanh';
      showToast(msg, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteTrack = async (track: CustomAudioTrack) => {
    const ok = await confirmAction({
      title: 'Xóa nhạc nền',
      message: `Xóa "${track.name}" khỏi bộ nhớ thiết bị? Các chủ đề đang dùng bài này sẽ quay về âm nền mặc định.`,
      destructive: true,
    });
    if (!ok) return;

    const refId: AmbientSoundId = `${CUSTOM_SOUND_PREFIX}${track.id}`;
    await deleteCustomAudioTrack(track.id);
    setCustomTracks((prev) => prev.filter((t) => t.id !== track.id));
    if (previewSoundId === refId) setPreviewSoundId(null);

    const refreshed = await getAmbientAudioSettings();
    setSettings(refreshed);
    showToast('Đã xóa bài nhạc khỏi thiết bị', 'success');
  };

  const totalBytes = customTracks.reduce((sum, t) => sum + (t.sizeBytes || 0), 0);

  return (
    <section className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary font-semibold text-sm">
          <Headphones className="w-4 h-4" />
          <span>Âm nền tập trung khi đọc</span>
        </div>
        <button
          onClick={handleToggleMaster}
          aria-pressed={settings.enabled}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            settings.enabled ? 'bg-primary' : 'bg-muted'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition ${
              settings.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Tự động phát âm nền dịu nhẹ theo chủ đề khi mở bài đọc (mặc định tắt). Bạn có thể dùng âm nền có sẵn hoặc tải nhạc cá nhân (.mp3, .m4a, .wav, .ogg) lưu offline.
      </p>

      {/* Master Volume */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Volume2 className="w-3.5 h-3.5 text-primary" />
            <span>Âm lượng mặc định</span>
          </span>
          <span className="font-semibold text-foreground">
            {Math.round(settings.volume * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0.05}
          max={0.8}
          step={0.05}
          value={settings.volume}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
      </div>

      {/* Per-topic mapping */}
      <div className="space-y-2 pt-2 border-t border-border/40">
        <span className="text-[11px] font-medium text-muted-foreground block">
          Tùy chọn âm nền theo từng chủ đề
        </span>

        <div className="space-y-1.5">
          {TOPIC_LABELS.map((topic) => {
            const cfg = settings.topicMap[topic.id] || {
              enabled: true,
              soundId: settings.defaultSoundId,
            };
            const isPreviewing = previewSoundId === cfg.soundId;
            return (
              <div
                key={topic.id}
                className="flex items-center gap-2 p-2 rounded-xl bg-muted/35 border border-border/40"
              >
                <button
                  onClick={() => handleToggleTopic(topic.id)}
                  aria-pressed={cfg.enabled}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    cfg.enabled ? 'bg-primary' : 'bg-muted'
                  }`}
                  title={cfg.enabled ? 'Tắt âm nền cho chủ đề này' : 'Bật âm nền cho chủ đề này'}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                      cfg.enabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>

                <span
                  className={`text-[11px] font-medium flex-1 truncate ${
                    cfg.enabled ? 'text-foreground' : 'text-muted-foreground line-through'
                  }`}
                >
                  {topic.label}
                </span>

                <select
                  value={cfg.soundId}
                  disabled={!cfg.enabled}
                  onChange={(e) =>
                    handleChangeTopicSound(topic.id, e.target.value as AmbientSoundId)
                  }
                  className="max-w-[130px] text-[11px] px-2 py-1 rounded-lg bg-background border border-border text-foreground disabled:opacity-50 focus:outline-none focus:border-primary"
                >
                  <optgroup label="Âm nền có sẵn (0 KB)">
                    {AMBIENT_SOUNDS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.emoji} {s.label}
                      </option>
                    ))}
                  </optgroup>
                  {customTracks.length > 0 && (
                    <optgroup label="Nhạc của tôi (Offline)">
                      {customTracks.map((tr) => (
                        <option key={tr.id} value={`${CUSTOM_SOUND_PREFIX}${tr.id}`}>
                          🎵 {tr.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>

                <button
                  onClick={() => handlePreview(cfg.soundId)}
                  className={`p-1.5 rounded-lg border text-xs transition-colors shrink-0 ${
                    isPreviewing
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background hover:bg-muted text-muted-foreground border-border'
                  }`}
                  title={isPreviewing ? 'Dừng nghe thử' : 'Nghe thử âm nền'}
                  aria-label={isPreviewing ? 'Dừng nghe thử' : 'Nghe thử'}
                >
                  {isPreviewing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom MP3 library (Phase 2 - Local-First IndexedDB) */}
      <div className="space-y-2.5 pt-3 border-t border-border/40">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
            <Music className="w-3.5 h-3.5 text-primary" />
            <span>Nhạc cá nhân của tôi ({customTracks.length})</span>
          </span>
          {customTracks.length > 0 && (
            <span className="text-[10px] text-muted-foreground">
              {formatBytes(totalBytes)}
            </span>
          )}
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="w-full py-2 px-3 rounded-xl bg-muted hover:bg-muted/80 border border-border/60 text-foreground text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          ) : (
            <Upload className="w-3.5 h-3.5 text-primary" />
          )}
          <span>Tải tệp nhạc (.mp3, .m4a, .wav, .ogg — tối đa 15 MB)</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
          onChange={handleUploadAudio}
          className="hidden"
        />

        {customTracks.length === 0 ? (
          <p className="text-[11px] text-muted-foreground text-center py-2.5 bg-muted/30 rounded-xl border border-dashed border-border/60">
            Chưa có tệp nhạc cá nhân. Nhạc được lưu cục bộ 100% trên thiết bị, sau đó có thể gán cho bất kỳ chủ đề nào ở trên.
          </p>
        ) : (
          <div className="space-y-1.5">
            {customTracks.map((track) => {
              const refId: AmbientSoundId = `${CUSTOM_SOUND_PREFIX}${track.id}`;
              const isPreviewing = previewSoundId === refId;
              return (
                <div
                  key={track.id}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-muted/35 border border-border/40"
                >
                  <button
                    onClick={() => handlePreview(refId)}
                    className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
                      isPreviewing
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background hover:bg-muted text-muted-foreground border-border'
                    }`}
                    aria-label={isPreviewing ? 'Dừng phát' : `Nghe thử ${track.name}`}
                  >
                    {isPreviewing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{track.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatBytes(track.sizeBytes)} • Offline
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteTrack(track)}
                    className="p-1.5 rounded-lg hover:bg-red-500/15 text-muted-foreground hover:text-red-500 transition-colors shrink-0"
                    aria-label={`Xóa ${track.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground flex items-start gap-1.5 pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
        <span>
          Âm nền có sẵn chạy bằng Web Audio API (0 bản quyền). Tệp nhạc bạn tải lên chỉ lưu cục bộ trong IndexedDB, không gửi lên bất kỳ máy chủ nào.
        </span>
      </p>
    </section>
  );
}
