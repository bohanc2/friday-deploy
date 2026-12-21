import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  computeEffectiveBgmGain,
  computeEffectiveSfxGain,
} from '../utils/audioSettings';

class AudioMixer {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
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
      this.bgmGain.connect(this.ctx.destination);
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
