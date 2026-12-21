import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { audioMixer, BGM_COMPRESSOR_CONFIG } from '../../audio/audioMixer';
import {
  bgm,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  BGM_TRACK_TARGET_GAIN,
  getBaseTrackForMode,
  getTrackTargetGain,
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
    audioMixer.resetForTests();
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

  it('calibrates per-mode target gains and chains a DynamicsCompressorNode limiter on BGM', () => {
    // Perceived loudness normalization: quiet lobby lifted, dense combat/high-tension attenuated
    expect(getTrackTargetGain('LOBBY')).toBeGreaterThan(getTrackTargetGain('COMBAT'));
    expect(getTrackTargetGain('COMBAT')).toBeGreaterThan(getTrackTargetGain('HIGH_TENSION'));
    expect(BGM_TRACK_TARGET_GAIN.LOBBY).toBeCloseTo(1.35, 2);
    expect(BGM_TRACK_TARGET_GAIN.COMBAT).toBeCloseTo(0.42, 2);
    expect(BGM_TRACK_TARGET_GAIN.HIGH_TENSION).toBeCloseTo(0.36, 2);

    // Compressor limiter defaults match spec
    expect(BGM_COMPRESSOR_CONFIG).toEqual({
      threshold: -14,
      knee: 12,
      ratio: 4,
      attack: 0.01,
      release: 0.15,
    });

    // Wire a lightweight mock AudioContext to verify bgmGain -> compressor -> destination
    const connections: Array<[string, string]> = [];
    const rampCalls: Array<{ node: string; target: number; time: number }> = [];
    const targetCalls: Array<{ node: string; target: number; time: number; tc: number }> = [];

    const makeParam = (node: string) => ({
      value: 0,
      setValueAtTime: (v: number) => {
        if (node === 'gain') return;
        void v;
      },
      linearRampToValueAtTime: (target: number, time: number) => {
        rampCalls.push({ node, target, time });
      },
      setTargetAtTime: (target: number, time: number, tc: number) => {
        targetCalls.push({ node, target, time, tc });
      },
      cancelScheduledValues: () => {},
    });

    let gainIdx = 0;
    class MockAudioContext {
      currentTime = 0;
      state = 'running';
      destination = { __name: 'destination' };
      resume = async () => {};
      createGain() {
        const name = `gain_${gainIdx++}`;
        return {
          __name: name,
          gain: makeParam(name),
          connect(dest: { __name?: string }) {
            connections.push([name, dest.__name ?? 'unknown']);
          },
          disconnect() {},
        };
      }
      createDynamicsCompressor() {
        const name = 'compressor';
        return {
          __name: name,
          threshold: { value: 0 },
          knee: { value: 0 },
          ratio: { value: 0 },
          attack: { value: 0 },
          release: { value: 0 },
          connect(dest: { __name?: string }) {
            connections.push([name, dest.__name ?? 'unknown']);
          },
        };
      }
    }

    (globalThis as unknown as { window: { localStorage: Storage; AudioContext: typeof MockAudioContext; setInterval: typeof setInterval; clearInterval: typeof clearInterval; setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout } }).window = {
      ...window,
      AudioContext: MockAudioContext,
      setInterval: (() => 1) as unknown as typeof setInterval,
      clearInterval: (() => {}) as unknown as typeof clearInterval,
      setTimeout: ((fn: () => void) => {
        void fn;
        return 1;
      }) as unknown as typeof setTimeout,
      clearTimeout: (() => {}) as unknown as typeof clearTimeout,
    };

    audioMixer.resetForTests();
    audioMixer.ensureContext();
    const comp = audioMixer.getBgmCompressor();
    expect(comp).not.toBeNull();
    expect(comp?.threshold.value).toBe(-14);
    expect(comp?.ratio.value).toBe(4);
    expect(comp?.attack.value).toBeCloseTo(0.01, 4);
    expect(comp?.release.value).toBeCloseTo(0.15, 4);
    // gain_0 is sfxGain, gain_1 is bgmGain
    expect(connections).toContainEqual(['gain_1', 'compressor']);
    expect(connections).toContainEqual(['compressor', 'destination']);

    // LOBBY spawns ramping to calibrated 1.35 gain
    bgm.setMode('LOBBY');
    bgm.start();
    expect(rampCalls.some((c) => Math.abs(c.target - 1.35) < 1e-4)).toBe(true);
    bgm.stop();

    // COMBAT spawns ramping to calibrated 0.42 gain, then glides to 0.36 on HIGH_TENSION
    rampCalls.length = 0;
    bgm.setMode('COMBAT');
    bgm.start();
    expect(rampCalls.some((c) => Math.abs(c.target - 0.42) < 1e-4)).toBe(true);

    bgm.setMode('HIGH_TENSION');
    expect(targetCalls.some((c) => Math.abs(c.target - 0.36) < 1e-4)).toBe(true);
  });
});
