import { audioMixer } from './audioMixer';

export type BgmMode = 'LOBBY' | 'COMBAT' | 'HIGH_TENSION';

/**
 * Procedural Web Audio API BGM engine inspired by uplifting heroic tower-defense scores
 * (Bm -> G -> D -> A progression, bright triangle/sine arpeggios, soft lowpass filtering,
 * zero harsh high-frequency square waves).
 *
 * All audio routes cleanly through audioMixer.bgmGain (masterVolume * bgmVolume).
 */
const CHORD_ROOTS_HZ = [123.47, 98.0, 146.83, 110.0]; // B2, G2, D3, A2

// Warm electric-piano arpeggio notes per bar (16 steps each, 0 = rest)
const ARP_PATTERNS_HZ: number[][] = [
  // Bm
  [246.94, 0, 293.66, 0, 369.99, 0, 493.88, 0, 369.99, 0, 293.66, 0, 369.99, 0, 293.66, 0],
  // G
  [196.0, 0, 246.94, 0, 293.66, 0, 392.0, 0, 293.66, 0, 246.94, 0, 392.0, 0, 293.66, 0],
  // D
  [293.66, 0, 369.99, 0, 440.0, 0, 587.33, 0, 440.0, 0, 369.99, 0, 440.0, 0, 369.99, 0],
  // A
  [220.0, 0, 277.18, 0, 329.63, 0, 440.0, 0, 329.63, 0, 277.18, 0, 329.63, 0, 277.18, 0],
];

// Glorious-Morning-style soaring heroic lead motif across 4 bars (16 steps per bar)
const LEAD_PATTERNS_HZ: number[][] = [
  // Bar 1 (Bm)
  [493.88, 0, 0, 0, 587.33, 0, 659.25, 0, 739.99, 0, 0, 0, 659.25, 0, 587.33, 0],
  // Bar 2 (G)
  [493.88, 0, 0, 0, 587.33, 0, 783.99, 0, 739.99, 0, 0, 0, 587.33, 0, 0, 0],
  // Bar 3 (D)
  [587.33, 0, 0, 0, 739.99, 0, 880.0, 0, 739.99, 0, 659.25, 0, 587.33, 0, 659.25, 0],
  // Bar 4 (A)
  [659.25, 0, 0, 0, 554.37, 0, 440.0, 0, 554.37, 0, 0, 0, 659.25, 0, 0, 0],
];

// High-tension counter-melody harmony (octave up soaring shimmer)
const COUNTER_PATTERNS_HZ: number[][] = [
  [0, 0, 987.77, 0, 0, 0, 1174.66, 0, 0, 0, 1108.73, 0, 987.77, 0, 0, 0],
  [0, 0, 783.99, 0, 0, 0, 987.77, 0, 0, 0, 1174.66, 0, 987.77, 0, 0, 0],
  [0, 0, 1174.66, 0, 0, 0, 1108.73, 0, 0, 0, 987.77, 0, 880.0, 0, 0, 0],
  [0, 0, 880.0, 0, 0, 0, 1108.73, 0, 0, 0, 1318.51, 0, 1108.73, 0, 0, 0],
];

const BPM_BY_MODE: Record<BgmMode, number> = {
  LOBBY: 108,
  COMBAT: 124,
  HIGH_TENSION: 132,
};

class BgmEngine {
  private timer: number | null = null;
  private isRunning = false;
  private mode: BgmMode = 'LOBBY';
  private nextNoteTime = 0;
  private currentStep = 0; // 0..63 across 4 bars of 16th notes
  private noiseBuffer: AudioBuffer | null = null;

  public getMode(): BgmMode {
    return this.mode;
  }

  public setMode(nextMode: BgmMode): void {
    this.mode = nextMode;
  }

  public isPlaying(): boolean {
    return this.isRunning;
  }

  /**
   * Must be invoked from a user gesture (pointerdown / click / keydown) so browsers unlock AudioContext.
   */
  public start(): void {
    if (typeof window === 'undefined') return;
    const ctx = audioMixer.ensureContext();
    if (!ctx) return;
    if (this.isRunning) return;

    this.isRunning = true;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.scheduler(), 40);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private scheduler(): void {
    if (!this.isRunning) return;
    const ctx = audioMixer.ensureContext();
    const out = audioMixer.getBgmGain();
    if (!ctx || !out || ctx.state !== 'running') return;

    const lookahead = 0.14;
    while (this.nextNoteTime < ctx.currentTime + lookahead) {
      this.scheduleStep(ctx, out, this.currentStep, this.nextNoteTime);
      const bpm = BPM_BY_MODE[this.mode];
      const sixteenthSec = 60 / bpm / 4;
      this.nextNoteTime += sixteenthSec;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private playFilteredNote(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    peak: number,
    cutoffHz: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playKick(ctx: AudioContext, out: AudioNode, time: number, peak: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playHat(ctx: AudioContext, out: AudioNode, time: number, peak: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.055);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + 0.065);
  }

  private scheduleStep(
    ctx: AudioContext,
    out: AudioNode,
    step: number,
    time: number
  ): void {
    const bar = Math.floor(step / 16);
    const pos = step % 16;
    const root = CHORD_ROOTS_HZ[bar];
    const mode = this.mode;
    const bpm = BPM_BY_MODE[mode];
    const stepDur = 60 / bpm / 4;

    // 1. Soft Electric-Piano / Triangle Arpeggio (all modes)
    const arpFreq = ARP_PATTERNS_HZ[bar][pos];
    if (arpFreq > 0) {
      this.playFilteredNote(
        ctx,
        out,
        time,
        arpFreq,
        stepDur * 2.8,
        'triangle',
        mode === 'LOBBY' ? 0.12 : 0.09,
        mode === 'LOBBY' ? 1600 : 2100
      );
    }

    // 2. Warm sustained pad chord at start of every bar
    if (pos === 0) {
      this.playFilteredNote(ctx, out, time, root * 2, stepDur * 15, 'sine', 0.09, 900);
      this.playFilteredNote(ctx, out, time, root * 3, stepDur * 15, 'sine', 0.06, 1100);
    }

    if (mode === 'LOBBY') return;

    // 3. Driving Bassline (COMBAT: 8th pulse, HIGH_TENSION: punchy 16th pulse!)
    if (mode === 'COMBAT' && pos % 2 === 0) {
      this.playFilteredNote(ctx, out, time, root, stepDur * 1.65, 'triangle', 0.19, 680);
    } else if (mode === 'HIGH_TENSION') {
      const octShift = pos % 4 === 2 ? 1.5 : pos % 2 === 1 ? 2 : 1;
      this.playFilteredNote(
        ctx,
        out,
        time,
        root * octShift,
        stepDur * 0.9,
        'sawtooth',
        0.095,
        740
      );
    }

    // 4. Electronic Drums (Kick on beats + syncopation, crisp filtered Hi-hat)
    if (pos === 0 || pos === 8 || (mode === 'HIGH_TENSION' && (pos === 4 || pos === 12 || pos === 14))) {
      this.playKick(ctx, out, time, mode === 'HIGH_TENSION' ? 0.28 : 0.22);
    } else if (mode === 'COMBAT' && pos === 10) {
      this.playKick(ctx, out, time, 0.14);
    }

    if (mode === 'COMBAT' && pos % 2 === 1) {
      this.playHat(ctx, out, time, 0.045);
    } else if (mode === 'HIGH_TENSION') {
      this.playHat(ctx, out, time, pos % 2 === 1 ? 0.06 : 0.032);
    }

    // 5. Bright heroic lead melody
    const leadFreq = LEAD_PATTERNS_HZ[bar][pos];
    if (leadFreq > 0) {
      this.playFilteredNote(
        ctx,
        out,
        time,
        leadFreq,
        stepDur * 3.4,
        'triangle',
        0.13,
        2600
      );
      this.playFilteredNote(
        ctx,
        out,
        time,
        leadFreq * 0.5,
        stepDur * 3.0,
        'sine',
        0.07,
        1500
      );
    }

    // 6. High-tension shimmering counter-melody
    if (mode === 'HIGH_TENSION') {
      const counterFreq = COUNTER_PATTERNS_HZ[bar][pos];
      if (counterFreq > 0) {
        this.playFilteredNote(
          ctx,
          out,
          time,
          counterFreq,
          stepDur * 1.9,
          'sine',
          0.07,
          3200
        );
      }
    }
  }
}

export const bgm = new BgmEngine();
