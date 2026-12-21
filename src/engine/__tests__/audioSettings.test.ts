import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  bgm,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  getBaseTrackForMode,
} from '../bgm';
import {
  AUDIO_SETTINGS_STORAGE_KEY,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  computeEffectiveBgmGain,
  computeEffectiveSfxGain,
  loadAudioSettings,
  saveAudioSettings,
} from '../progress';

function installMockStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { window: { localStorage: Storage } }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    },
  };
  return store;
}

describe('AudioSettings & BGM gain math', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = installMockStorage();
  });

  afterEach(() => {
    bgm.stop();
    delete (globalThis as { window?: unknown }).window;
  });

  it('returns default audio settings when storage is empty', () => {
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(DEFAULT_AUDIO_SETTINGS).toEqual({
      masterVolume: 0.8,
      bgmVolume: 0.45,
      sfxVolume: 0.8,
      muted: false,
    });
  });

  it('clamps volume values strictly within 0..1 and handles invalid numbers', () => {
    expect(clampVolume(-0.5)).toBe(0);
    expect(clampVolume(1.75)).toBe(1);
    expect(clampVolume(Number.NaN)).toBe(0);
    expect(clampVolume(0.456)).toBe(0.46);
  });

  it('persists and clamps saved audio settings in localStorage', () => {
    saveAudioSettings({
      masterVolume: 1.4,
      bgmVolume: -0.2,
      sfxVolume: 0.65,
      muted: true,
    });
    expect(store.has(AUDIO_SETTINGS_STORAGE_KEY)).toBe(true);
    expect(loadAudioSettings()).toEqual({
      masterVolume: 1,
      bgmVolume: 0,
      sfxVolume: 0.65,
      muted: true,
    });
  });

  it('computes effective gain as master * track and returns 0 when muted', () => {
    expect(
      computeEffectiveSfxGain({
        masterVolume: 0.5,
        sfxVolume: 0.8,
        bgmVolume: 0.4,
        muted: false,
      })
    ).toBeCloseTo(0.4, 5);

    expect(
      computeEffectiveBgmGain({
        masterVolume: 0.5,
        sfxVolume: 0.8,
        bgmVolume: 0.4,
        muted: false,
      })
    ).toBeCloseTo(0.2, 5);

    expect(
      computeEffectiveSfxGain({
        masterVolume: 1,
        sfxVolume: 1,
        bgmVolume: 1,
        muted: true,
      })
    ).toBe(0);

    expect(
      computeEffectiveBgmGain({
        masterVolume: 1,
        sfxVolume: 1,
        bgmVolume: 1,
        muted: true,
      })
    ).toBe(0);
  });

  it('switches BGM dynamic layer modes and fade timings cleanly', () => {
    expect(BGM_FADE_OUT_SEC).toBeCloseTo(0.55, 2);
    expect(BGM_FADE_IN_SEC).toBeCloseTo(0.75, 2);
    expect(getBaseTrackForMode('LOBBY')).toBe('LOBBY');
    expect(getBaseTrackForMode('COMBAT')).toBe('COMBAT');
    expect(getBaseTrackForMode('HIGH_TENSION')).toBe('COMBAT');

    bgm.setMode('LOBBY');
    expect(bgm.getMode()).toBe('LOBBY');
    bgm.setMode('COMBAT');
    expect(bgm.getMode()).toBe('COMBAT');
    bgm.setMode('HIGH_TENSION');
    expect(bgm.getMode()).toBe('HIGH_TENSION');
  });
});
