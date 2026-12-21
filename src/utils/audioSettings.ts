export const AUDIO_SETTINGS_STORAGE_KEY = 'friday_deploy_audio_settings_v1';

export interface AudioSettings {
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 0.8,
  bgmVolume: 0.45,
  sfxVolume: 0.8,
  muted: false,
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

export function computeEffectiveSfxGain(settings: AudioSettings): number {
  if (settings.muted) return 0;
  return clampVolume(settings.masterVolume) * clampVolume(settings.sfxVolume);
}

export function computeEffectiveBgmGain(settings: AudioSettings): number {
  if (settings.muted) return 0;
  return clampVolume(settings.masterVolume) * clampVolume(settings.bgmVolume);
}

export function loadAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? clampVolume(parsed.masterVolume)
          : DEFAULT_AUDIO_SETTINGS.masterVolume,
      bgmVolume:
        typeof parsed.bgmVolume === 'number'
          ? clampVolume(parsed.bgmVolume)
          : DEFAULT_AUDIO_SETTINGS.bgmVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clampVolume(parsed.sfxVolume)
          : DEFAULT_AUDIO_SETTINGS.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): AudioSettings {
  const clean: AudioSettings = {
    masterVolume: clampVolume(settings.masterVolume),
    bgmVolume: clampVolume(settings.bgmVolume),
    sfxVolume: clampVolume(settings.sfxVolume),
    muted: Boolean(settings.muted),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        AUDIO_SETTINGS_STORAGE_KEY,
        JSON.stringify(clean)
      );
    } catch {
      // ignore storage errors
    }
  }
  return clean;
}
