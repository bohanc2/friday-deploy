import { audioMixer } from './audioMixer';

/**
 * Web Audio API sound synthesizer — zero external assets, crisp tactile feedback.
 * All outputs route through audioMixer.sfxGain (masterVolume * sfxVolume, 0 when muted).
 */
class SfxEngine {
  public get muted(): boolean {
    return audioMixer.getSettings().muted;
  }

  public set muted(val: boolean) {
    audioMixer.applySettings({ ...audioMixer.getSettings(), muted: val });
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14
  ) {
    if (this.muted) return;
    const ctx = audioMixer.ensureContext();
    const out = audioMixer.getSfxGain();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft tactile confirmation ping played when releasing volume sliders */
  playTestTick() {
    this.playTone(659.25, 880, 0.09, 'triangle', 0.16);
  }

  playDeploy() {
    this.playTone(320, 560, 0.11, 'triangle', 0.15);
  }

  playCardReveal() {
    this.playTone(420, 260, 0.16, 'sine', 0.14);
    setTimeout(() => this.playTone(300, 180, 0.18, 'triangle', 0.11), 80);
  }

  playClash() {
    this.playTone(220, 90, 0.14, 'sawtooth', 0.15);
    this.playTone(580, 240, 0.08, 'triangle', 0.1);
  }

  playSpell() {
    this.playTone(620, 310, 0.2, 'triangle', 0.14);
    setTimeout(() => this.playTone(880, 440, 0.22, 'sine', 0.1), 60);
  }

  playInvalid() {
    this.playTone(150, 110, 0.12, 'square', 0.1);
  }

  playHotfix() {
    this.playTone(440, 880, 0.18, 'triangle', 0.14);
    setTimeout(() => this.playTone(660, 1320, 0.2, 'sine', 0.12), 70);
  }

  playCombo() {
    [587.33, 880, 1174.66].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.03, 0.18, 'triangle', 0.14), idx * 65);
    });
  }

  playAchievement() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.22, 'triangle', 0.15), idx * 70);
    });
  }

  playCacheShatter() {
    this.playTone(1400, 420, 0.16, 'triangle', 0.16);
    this.playTone(2100, 900, 0.12, 'sine', 0.1);
  }

  playBossAttack() {
    this.playTone(150, 48, 0.25, 'sawtooth', 0.16);
  }

  playSlaHit() {
    this.playTone(190, 65, 0.22, 'square', 0.14);
  }

  playFatigue() {
    this.playTone(210, 82, 0.26, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(145, 58, 0.3, 'square', 0.14), 120);
  }

  playCircuitBreaker() {
    this.playTone(260, 780, 0.22, 'sawtooth', 0.14);
    setTimeout(() => this.playTone(520, 1040, 0.25, 'triangle', 0.14), 100);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 1.02, 0.22, 'triangle', 0.13), idx * 90);
    });
  }

  playStartGame() {
    this.playTone(392, 587.33, 0.12, 'triangle', 0.16);
    setTimeout(() => this.playTone(523.25, 783.99, 0.14, 'triangle', 0.16), 75);
    setTimeout(() => this.playTone(783.99, 1046.5, 0.24, 'sine', 0.15), 160);
  }

  /**
   * Balatro-style ascending musical chord sequence for Architecture Chain highlights:
   * C5 -> E5 -> G5 -> B5 -> C6 climax burst.
   */
  playChainStep(stepIndex: number) {
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const idx = Math.max(0, Math.min(scale.length - 1, stepIndex));
    const freq = scale[idx];
    this.playTone(freq, freq * 1.015, 0.16, 'triangle', 0.16);
    this.playTone(freq * 2, freq * 2.01, 0.1, 'sine', 0.08);
    if (idx === 4) {
      // 5-chain complete architecture chord burst!
      setTimeout(() => {
        this.playTone(523.25, 523.25, 0.28, 'triangle', 0.12);
        this.playTone(659.25, 659.25, 0.28, 'triangle', 0.12);
        this.playTone(1046.5, 1065, 0.34, 'sine', 0.14);
      }, 45);
    }
  }

  /**
   * Heavy crimson rubber-stamp slam + metallic resonance for signing 99.999% SLA pledge.
   */
  playSlaStamp() {
    this.playTone(135, 42, 0.24, 'sawtooth', 0.2);
    this.playTone(440, 220, 0.14, 'square', 0.1);
    setTimeout(() => {
      this.playTone(880, 920, 0.22, 'triangle', 0.13);
      this.playTone(1320, 1280, 0.2, 'sine', 0.09);
    }, 60);
  }

  /** Blueprint Story Act 1: subtle siren alert */
  playStoryAlert() {
    this.playTone(480, 340, 0.18, 'triangle', 0.09);
    setTimeout(() => this.playTone(520, 360, 0.18, 'triangle', 0.08), 210);
  }

  /** Blueprint Story Act 2: crisp node-lit ping */
  playStoryStep(stepIndex = 0) {
    const freqs = [587.33, 698.46, 880];
    const f = freqs[stepIndex % freqs.length];
    this.playTone(f, f * 1.04, 0.14, 'sine', 0.12);
    this.playTone(f * 1.5, f * 1.52, 0.09, 'triangle', 0.06);
  }

  /** Blueprint Story Act 3: warm peaceful resolution chord */
  playStoryAftermath() {
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f, 0.35, 'sine', 0.09), idx * 70);
    });
  }

  /** Distinct tactile audio cue for each of the 5 Deck Archetypes */
  playArchetypeResonance(
    archetype:
      | 'EDGE_CACHE'
      | 'ASYNC_PEAK'
      | 'CLOUD_NATIVE'
      | 'MULTI_DC_HA'
      | 'SHARDED_STORAGE'
  ) {
    if (archetype === 'EDGE_CACHE') {
      this.playTone(987.77, 1318.5, 0.14, 'sine', 0.14);
      setTimeout(() => this.playTone(1318.5, 1567.98, 0.18, 'triangle', 0.1), 55);
    } else if (archetype === 'ASYNC_PEAK') {
      this.playTone(392, 783.99, 0.11, 'sawtooth', 0.11);
      setTimeout(() => this.playTone(587.33, 1174.66, 0.14, 'triangle', 0.14), 50);
    } else if (archetype === 'CLOUD_NATIVE') {
      this.playTone(493.88, 739.99, 0.13, 'triangle', 0.12);
      setTimeout(() => this.playTone(739.99, 987.77, 0.18, 'sine', 0.12), 55);
    } else if (archetype === 'SHARDED_STORAGE') {
      this.playTone(329.63, 493.88, 0.14, 'triangle', 0.14);
      setTimeout(() => this.playTone(659.25, 987.77, 0.18, 'sine', 0.11), 60);
    } else {
      [523.25, 659.25, 783.99, 987.77].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, f * 1.02, 0.16, 'triangle', 0.11), idx * 45);
      });
    }
  }

  playDefeat() {
    [330, 277.18, 220].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 0.85, 0.28, 'sawtooth', 0.12), idx * 140);
    });
  }
}

export const sfx = new SfxEngine();
