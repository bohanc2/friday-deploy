import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  computeEffectiveBgmGain,
  computeEffectiveSfxGain,
} from '../utils/audioSettings';

export const BGM_COMPRESSOR_CONFIG = {
  threshold: -14,
  knee: 12,
  ratio: 4,
  attack: 0.01,
  release: 0.15,
} as const;

class AudioMixer {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmCompressor: DynamicsCompressorNode | null = null;
  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

  public getSettings(): AudioSettings {
    return this.settings;
  }

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = computeEffectiveSfxGain(this.settings);
      this.sfxGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = computeEffectiveBgmGain(this.settings);

      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = BGM_COMPRESSOR_CONFIG.threshold;
        comp.knee.value = BGM_COMPRESSOR_CONFIG.knee;
        comp.ratio.value = BGM_COMPRESSOR_CONFIG.ratio;
        comp.attack.value = BGM_COMPRESSOR_CONFIG.attack;
        comp.release.value = BGM_COMPRESSOR_CONFIG.release;
        this.bgmCompressor = comp;
        this.bgmGain.connect(comp);
        comp.connect(this.ctx.destination);
      } else {
        this.bgmGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getSfxGain(): GainNode | null {
    this.ensureContext();
    return this.sfxGain;
  }

  public getBgmGain(): GainNode | null {
    this.ensureContext();
    return this.bgmGain;
  }

  public getBgmCompressor(): DynamicsCompressorNode | null {
    this.ensureContext();
    return this.bgmCompressor;
  }

  public resetForTests(): void {
    this.ctx = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.bgmCompressor = null;
    this.settings = { ...DEFAULT_AUDIO_SETTINGS };
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (!this.ctx || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    // Smooth de-clicked volume transition
    this.sfxGain.gain.setTargetAtTime(computeEffectiveSfxGain(next), now, 0.02);
    this.bgmGain.gain.setTargetAtTime(computeEffectiveBgmGain(next), now, 0.03);
  }
}

export const audioMixer = new AudioMixer();
