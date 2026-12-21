/**
 * Web Audio API sound synthesizer — zero external assets, crisp tactile feedback.
 */
class SfxEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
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

  playDefeat() {
    [330, 277.18, 220].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, f * 0.85, 0.28, 'sawtooth', 0.12), idx * 140);
    });
  }
}

export const sfx = new SfxEngine();
