import { db } from './db';
import { CustomAudioTrack } from '@/types';

export type BuiltinAmbientSoundId =
  | 'focus-pad'
  | 'lofi-synth'
  | 'soft-rain'
  | 'brown-noise'
  | 'ambient-chimes'
  | 'gentle-pulse';

export type AmbientSoundId = BuiltinAmbientSoundId | `custom:${string}`;

export interface AmbientSoundOption {
  id: BuiltinAmbientSoundId;
  label: string;
  desc: string;
  emoji: string;
}

export const AMBIENT_SOUNDS: AmbientSoundOption[] = [
  { id: 'focus-pad', label: 'Warm Focus Pad', desc: 'Hợp âm trầm ấm giúp tập trung', emoji: '🎹' },
  { id: 'lofi-synth', label: 'Lo-fi Synth', desc: 'Sóng điện tử mượt, hiện đại', emoji: '🎧' },
  { id: 'soft-rain', label: 'Tiếng mưa dịu', desc: 'Mưa rơi nhẹ thư giãn mắt', emoji: '🌧️' },
  { id: 'brown-noise', label: 'Brown Noise', desc: 'Âm nền sâu chống xao nhãng', emoji: '🌊' },
  { id: 'ambient-chimes', label: 'Chuông gió êm', desc: 'Âm sắc thanh thoát cho đọc sâu', emoji: '🎐' },
  { id: 'gentle-pulse', label: 'Nhịp Pulse nhẹ', desc: 'Nhịp điệu chậm tạo năng lượng', emoji: '💫' },
];

export const MAX_AUDIO_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per track
export const CUSTOM_SOUND_PREFIX = 'custom:';

export function isCustomSoundId(id: string): id is `custom:${string}` {
  return id.startsWith(CUSTOM_SOUND_PREFIX);
}

export function getCustomTrackId(soundId: AmbientSoundId): string | null {
  return isCustomSoundId(soundId) ? soundId.slice(CUSTOM_SOUND_PREFIX.length) : null;
}

export interface TopicAudioConfig {
  enabled: boolean;
  soundId: AmbientSoundId;
}

export interface AmbientAudioSettings {
  enabled: boolean;       // Master auto-play when entering /read (default FALSE)
  volume: number;         // 0.05..0.8 (default 0.28)
  defaultSoundId: AmbientSoundId;
  topicMap: Record<string, TopicAudioConfig>;
}

export const DEFAULT_TOPIC_AUDIO_MAP: Record<string, TopicAudioConfig> = {
  'kinh-doanh': { enabled: true, soundId: 'focus-pad' },
  'cong-nghe': { enabled: true, soundId: 'lofi-synth' },
  'doi-song': { enabled: true, soundId: 'soft-rain' },
  'tin-tuc': { enabled: true, soundId: 'brown-noise' },
  'giai-tri': { enabled: true, soundId: 'ambient-chimes' },
  'the-thao': { enabled: true, soundId: 'gentle-pulse' },
};

export const DEFAULT_AMBIENT_SETTINGS: AmbientAudioSettings = {
  enabled: false,
  volume: 0.28,
  defaultSoundId: 'brown-noise',
  topicMap: { ...DEFAULT_TOPIC_AUDIO_MAP },
};

export const AMBIENT_PREF_KEY = 'ambient_audio_settings';

export async function getAmbientAudioSettings(): Promise<AmbientAudioSettings> {
  try {
    const saved = await db.preferences.get(AMBIENT_PREF_KEY);
    if (saved?.value && typeof saved.value === 'object') {
      const val = saved.value as Partial<AmbientAudioSettings>;
      return {
        enabled: !!val.enabled,
        volume:
          typeof val.volume === 'number' && Number.isFinite(val.volume)
            ? Math.min(0.8, Math.max(0.05, val.volume))
            : DEFAULT_AMBIENT_SETTINGS.volume,
        defaultSoundId: val.defaultSoundId || DEFAULT_AMBIENT_SETTINGS.defaultSoundId,
        topicMap: {
          ...DEFAULT_TOPIC_AUDIO_MAP,
          ...(val.topicMap || {}),
        },
      };
    }
  } catch {
    // ignore IndexedDB errors
  }
  return {
    ...DEFAULT_AMBIENT_SETTINGS,
    topicMap: { ...DEFAULT_TOPIC_AUDIO_MAP },
  };
}

export async function saveAmbientAudioSettings(settings: AmbientAudioSettings): Promise<void> {
  await db.preferences.put({ key: AMBIENT_PREF_KEY, value: settings });
}

export function resolveTopicAudio(
  settings: AmbientAudioSettings,
  category?: string
): TopicAudioConfig {
  if (category && settings.topicMap[category]) {
    return settings.topicMap[category];
  }
  return { enabled: true, soundId: settings.defaultSoundId };
}

/**
 * Lưu tệp nhạc từ thiết bị (.mp3, .m4a, .wav, .ogg, .aac) cục bộ vào IndexedDB (100% Local-First).
 */
export async function addCustomAudioTrack(file: File): Promise<CustomAudioTrack> {
  const isAudioExt = /\.(mp3|m4a|wav|ogg|aac|webm)$/i.test(file.name);
  if (!file.type.startsWith('audio/') && !isAudioExt) {
    throw new Error('Vui lòng chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
  }
  if (file.size <= 0) {
    throw new Error('Tệp âm thanh rỗng.');
  }
  if (file.size > MAX_AUDIO_FILE_BYTES) {
    throw new Error('Tệp âm thanh quá lớn (tối đa 15 MB).');
  }

  const cleanName = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 48) || 'Nhạc nền của tôi';
  const track: CustomAudioTrack = {
    id: `aud-${Date.now()}`,
    name: cleanName,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    blob: file,
    createdAt: new Date(),
  };
  await db.audioTracks.put(track);
  return track;
}

export async function listCustomAudioTracks(): Promise<CustomAudioTrack[]> {
  try {
    return await db.audioTracks.orderBy('createdAt').reverse().toArray();
  } catch {
    return [];
  }
}

export async function deleteCustomAudioTrack(id: string): Promise<void> {
  await db.audioTracks.delete(id);
  const customRef: AmbientSoundId = `${CUSTOM_SOUND_PREFIX}${id}`;
  if (ambientEngine.getCurrentSound() === customRef) {
    ambientEngine.stop();
  }

  // Fallback các chủ đề đang gán track đã xóa về âm nền mặc định
  const settings = await getAmbientAudioSettings();
  let changed = false;
  const nextTopicMap: Record<string, TopicAudioConfig> = { ...settings.topicMap };
  for (const [topicId, cfg] of Object.entries(nextTopicMap)) {
    if (cfg.soundId === customRef) {
      nextTopicMap[topicId] = {
        ...cfg,
        soundId: DEFAULT_TOPIC_AUDIO_MAP[topicId]?.soundId || 'brown-noise',
      };
      changed = true;
    }
  }
  const nextDefault =
    settings.defaultSoundId === customRef ? 'brown-noise' : settings.defaultSoundId;
  if (nextDefault !== settings.defaultSoundId) changed = true;

  if (changed) {
    await saveAmbientAudioSettings({
      ...settings,
      defaultSoundId: nextDefault,
      topicMap: nextTopicMap,
    });
  }
}

/**
 * Dual-mode Ambient Audio Engine:
 * - Procedural Web Audio API soundscapes (0 external files, 0 copyright risk)
 * - Local custom audio tracks from IndexedDB (HTMLAudioElement + Blob URL)
 * - Cleans up all AudioNodes, timers, HTMLAudioElement & ObjectURLs on stop (CCS v5.1 Mục 1.4)
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeStops: (() => void)[] = [];
  private activeInterval: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private htmlObjectUrl: string | null = null;
  private fadeTimer: number | null = null;
  private currentSound: AmbientSoundId | null = null;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private clearActiveGraph() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.activeInterval !== null) {
      window.clearInterval(this.activeInterval);
      this.activeInterval = null;
    }
    for (const stopFn of this.activeStops) {
      try {
        stopFn();
      } catch {
        // already stopped
      }
    }
    this.activeStops = [];
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
    this.masterGain = null;

    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.src = '';
      } catch {
        // ignore
      }
      this.htmlAudio = null;
    }
    if (this.htmlObjectUrl) {
      try {
        URL.revokeObjectURL(this.htmlObjectUrl);
      } catch {
        // ignore
      }
      this.htmlObjectUrl = null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'brown'): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    }
    return buffer;
  }

  private async playCustomTrack(trackId: string, volume: number): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const track = await db.audioTracks.get(trackId);
    if (!track?.blob) return false;

    this.clearActiveGraph();

    const objectUrl = URL.createObjectURL(track.blob);
    const audio = new Audio(objectUrl);
    audio.loop = true;
    audio.volume = 0;
    this.htmlAudio = audio;
    this.htmlObjectUrl = objectUrl;

    try {
      await audio.play();
    } catch {
      this.clearActiveGraph();
      return false;
    }

    const target = Math.max(0.01, Math.min(0.8, volume));
    const step = target / 10;
    this.fadeTimer = window.setInterval(() => {
      if (!this.htmlAudio) {
        if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        return;
      }
      const next = Math.min(target, this.htmlAudio.volume + step);
      this.htmlAudio.volume = next;
      if (next >= target - 0.005 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 35);

    this.currentSound = `${CUSTOM_SOUND_PREFIX}${trackId}`;
    this.playing = true;
    return true;
  }

  async play(soundId: AmbientSoundId, volume: number): Promise<boolean> {
    const customTrackId = getCustomTrackId(soundId);
    if (customTrackId) {
      return this.playCustomTrack(customTrackId, volume);
    }

    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    // Stop any previous sound cleanly
    this.clearActiveGraph();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.01, Math.min(0.8, volume)),
      ctx.currentTime + 0.45
    );
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (soundId === 'brown-noise') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      src.connect(filter);
      filter.connect(master);
      src.start();
      this.activeNodes.push(src, filter);
      this.activeStops.push(() => src.stop());
    } else if (soundId === 'soft-rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'white');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const level = ctx.createGain();
      level.gain.value = 0.22;

      src.connect(filter);
      filter.connect(level);
      level.connect(master);
      src.start();
      lfo.start();
      this.activeNodes.push(src, filter, lfo, lfoGain, level);
      this.activeStops.push(
        () => src.stop(),
        () => lfo.stop()
      );
    } else if (soundId === 'focus-pad') {
      const freqs = [110, 164.81, 220]; // Warm A2-E3-A3 fifth drone
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(master);
      this.activeNodes.push(filter);

      for (const f of freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = 0.16;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeNodes.push(osc, g);
        this.activeStops.push(() => osc.stop());
      }
    } else if (soundId === 'lofi-synth') {
      const freqs = [130.81, 164.81, 196.0, 246.94]; // Soft Cmaj7 pad
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.18;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      filter.connect(master);
      lfo.start();
      this.activeNodes.push(filter, lfo, lfoGain);
      this.activeStops.push(() => lfo.stop());

      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freqs[i];
        osc.detune.value = (i - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = 0.11;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeNodes.push(osc, g);
        this.activeStops.push(() => osc.stop());
      }
    } else if (soundId === 'ambient-chimes') {
      const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
      const triggerChime = () => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.18, now + 0.3);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 3.4);
      };
      triggerChime();
      this.activeInterval = window.setInterval(triggerChime, 2600);
    } else if (soundId === 'gentle-pulse') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 98; // Soft G2 pulse
      const amp = ctx.createGain();
      amp.gain.value = 0.24;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 1.0; // 60 BPM gentle calm pulse
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.16;
      lfo.connect(lfoGain);
      lfoGain.connect(amp.gain);

      osc.connect(amp);
      amp.connect(master);
      osc.start();
      lfo.start();
      this.activeNodes.push(osc, amp, lfo, lfoGain);
      this.activeStops.push(
        () => osc.stop(),
        () => lfo.stop()
      );
    }

    this.currentSound = soundId;
    this.playing = true;
    return true;
  }

  setVolume(volume: number) {
    const clamped = Math.max(0.01, Math.min(0.8, volume));
    if (this.htmlAudio) {
      this.htmlAudio.volume = clamped;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    if (!this.playing && !this.masterGain && !this.htmlAudio) return;
    this.playing = false;
    this.currentSound = null;

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.htmlAudio) {
      const audio = this.htmlAudio;
      const startVol = audio.volume;
      let stepCount = 0;
      this.fadeTimer = window.setInterval(() => {
        stepCount++;
        audio.volume = Math.max(0, startVol * (1 - stepCount / 6));
        if (stepCount >= 6) {
          this.clearActiveGraph();
        }
      }, 35);
      return;
    }

    const ctx = this.ctx;
    const master = this.masterGain;
    if (ctx && master) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), ctx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
      } catch {
        // ignore ramp errors
      }
      window.setTimeout(() => {
        if (!this.playing) {
          this.clearActiveGraph();
        }
      }, 320);
    } else {
      this.clearActiveGraph();
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getCurrentSound(): AmbientSoundId | null {
    return this.currentSound;
  }
}

export const ambientEngine = new AmbientAudioEngine();
