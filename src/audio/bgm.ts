import { audioMixer } from './audioMixer';

export type BgmMode = 'LOBBY' | 'COMBAT' | 'HIGH_TENSION';

type BaseTrackId = 'LOBBY' | 'COMBAT';

/**
 * Sequential fade constants (in seconds):
 * Old track fades out over 550ms -> stops & releases -> new track starts at 0 and fades in over 750ms.
 */
export const BGM_FADE_OUT_SEC = 0.55;
export const BGM_FADE_IN_SEC = 0.75;

/**
 * Per-mode target track gain calibration to normalize perceived RMS loudness:
 * - LOBBY uses gentle sine pads + single triangle arp (low raw energy) -> boosted slightly.
 * - COMBAT layers detuned saw strings + heroic brass + timpani/snare -> attenuated.
 * - HIGH_TENSION adds 16th-note strings, extra kicks & 3-voice choir -> attenuated further.
 */
export const BGM_TRACK_TARGET_GAIN: Record<BgmMode, number> = {
  LOBBY: 1.35,
  COMBAT: 0.42,
  HIGH_TENSION: 0.36,
};

export function getTrackTargetGain(mode: BgmMode): number {
  return BGM_TRACK_TARGET_GAIN[mode];
}

// =========================================================================
// TRACK 1: LOBBY / TITLE — 100 BPM Calm Bright Tech Exploration (C major)
// Soft electric-piano pads + airy triangle arpeggios. ZERO hi-hats.
// =========================================================================
const LOBBY_BPM = 100;
const LOBBY_CHORDS = [
  // Cmaj7
  [261.63, 329.63, 392.0, 493.88],
  // Am7
  [220.0, 261.63, 329.63, 392.0],
  // Fmaj7
  [174.61, 220.0, 261.63, 329.63],
  // G6
  [196.0, 246.94, 293.66, 329.63],
];
const LOBBY_ARP_INDICES = [0, 2, 1, 3, 2, 0, 3, 2]; // 8th-note gentle contour

// =========================================================================
// TRACK 2: COMBAT — 134 BPM Two Steps From Hell ("Victory"-inspired)
// 8-bar epic orchestral minor progression: Dm - Bb - F - C | Dm - Bb - Gm - A
// Driving detuned string ostinato + heroic swelling brass + strong-beat war drums.
// ZERO weird off-beat hi-hats!
// =========================================================================
const COMBAT_BPM = 134;
const COMBAT_ROOTS = [
  146.83, // Bar 0: Dm (D3)
  116.54, // Bar 1: Bb (Bb2)
  174.61, // Bar 2: F  (F3)
  130.81, // Bar 3: C  (C3)
  146.83, // Bar 4: Dm (D3)
  116.54, // Bar 5: Bb (Bb2)
  196.0,  // Bar 6: Gm (G3)
  110.0,  // Bar 7: A  (A2)
];

// 8-bar string fifths / triad ostinato upper tones
const COMBAT_OSTINATO_FIFTH = [
  220.0,  // A3
  174.61, // F3
  261.63, // C4
  196.0,  // G3
  220.0,  // A3
  174.61, // F3
  293.66, // D4
  164.81, // E3
];

// Heroic Brass melody (16th-note grid per bar; 0 = rest).
// Each non-zero tuple is [freqHz, durationIn16ths]
const BRASS_MELODY: Array<Array<[number, number] | null>> = [
  // Bar 0 (Dm): soaring opening call
  [[293.66, 6], null, null, null, null, null, [349.23, 2], null, [440.0, 6], null, null, null, null, null, [392.0, 2], null],
  // Bar 1 (Bb): heroic step down & lift
  [[349.23, 8], null, null, null, null, null, null, null, [293.66, 4], null, null, null, [349.23, 4], null, null, null],
  // Bar 2 (F): wide victorious arch
  [[523.25, 6], null, null, null, null, null, [440.0, 2], null, [349.23, 8], null, null, null, null, null, null, null],
  // Bar 3 (C): resolved tension turn
  [[392.0, 6], null, null, null, null, null, [329.63, 2], null, [261.63, 4], null, null, null, [329.63, 4], null, null, null],
  // Bar 4 (Dm): second phrase climbs higher
  [[440.0, 6], null, null, null, null, null, [523.25, 2], null, [587.33, 8], null, null, null, null, null, null, null],
  // Bar 5 (Bb): powerful anthem response
  [[587.33, 4], null, null, null, [523.25, 4], null, null, null, [466.16, 4], null, null, null, [440.0, 4], null, null, null],
  // Bar 6 (Gm): dramatic climax push
  [[392.0, 6], null, null, null, null, null, [466.16, 2], null, [587.33, 8], null, null, null, null, null, null, null],
  // Bar 7 (A): commanding dominant turnaround into loop
  [[554.37, 8], null, null, null, null, null, null, null, [440.0, 4], null, null, null, [329.63, 4], null, null, null],
];

// Choir formant chords played only during HIGH_TENSION layer
const CHOIR_VOICINGS = [
  [293.66, 349.23, 440.0], // Dm
  [233.08, 293.66, 349.23], // Bb
  [261.63, 349.23, 440.0], // F
  [261.63, 329.63, 392.0], // C
  [293.66, 349.23, 440.0], // Dm
  [233.08, 293.66, 349.23], // Bb
  [293.66, 392.0, 466.16], // Gm
  [277.18, 329.63, 440.0], // A
];

interface ActiveTrackRunner {
  id: BaseTrackId;
  gainNode: GainNode;
  timer: number | null;
  stopTimeout: number | null;
  nextNoteTime: number;
  currentStep: number;
}

export function getBaseTrackForMode(mode: BgmMode): BaseTrackId {
  return mode === 'LOBBY' ? 'LOBBY' : 'COMBAT';
}

class BgmEngine {
  private isStarted = false;
  private mode: BgmMode = 'LOBBY';
  private activeTrack: ActiveTrackRunner | null = null;
  private fadingOutTracks: ActiveTrackRunner[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private pendingStartTimeout: number | null = null;

  public getMode(): BgmMode {
    return this.mode;
  }

  public isPlaying(): boolean {
    return this.isStarted;
  }

  public setMode(nextMode: BgmMode): void {
    const prevMode = this.mode;
    this.mode = nextMode;
    if (!this.isStarted || typeof window === 'undefined') return;

    const prevBase = getBaseTrackForMode(prevMode);
    const nextBase = getBaseTrackForMode(nextMode);

    // Same base track (COMBAT <-> HIGH_TENSION): seamlessly toggle choir & extra drums in-place
    // and smoothly compensate gain so perceived loudness stays balanced!
    if (prevBase === nextBase && this.activeTrack) {
      const ctx = audioMixer.ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        const g = this.activeTrack.gainNode.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.setTargetAtTime(getTrackTargetGain(nextMode), now, 0.25);
      }
      return;
    }

    this.transitionToTrack(nextBase);
  }

  public start(): void {
    if (typeof window === 'undefined') return;
    const ctx = audioMixer.ensureContext();
    if (!ctx) return;
    if (this.isStarted) return;

    this.isStarted = true;
    const targetBase = getBaseTrackForMode(this.mode);
    this.spawnTrack(targetBase);
  }

  public stop(): void {
    this.isStarted = false;
    if (this.pendingStartTimeout !== null) {
      window.clearTimeout(this.pendingStartTimeout);
      this.pendingStartTimeout = null;
    }
    if (this.activeTrack) {
      this.teardownRunner(this.activeTrack);
      this.activeTrack = null;
    }
    for (const r of this.fadingOutTracks) {
      this.teardownRunner(r);
    }
    this.fadingOutTracks = [];
  }

  /**
   * Sequential fade transition (never hard-cuts!):
   * 1. Fade out active track linearly to 0 over 550ms, then stop & disconnect.
   * 2. Start new track at gain 0 and fade in linearly to 1 over 750ms.
   */
  private transitionToTrack(targetBase: BaseTrackId): void {
    const ctx = audioMixer.ensureContext();
    if (!ctx) return;

    if (this.pendingStartTimeout !== null) {
      window.clearTimeout(this.pendingStartTimeout);
      this.pendingStartTimeout = null;
    }

    const outgoing = this.activeTrack;
    this.activeTrack = null;

    if (outgoing) {
      const now = ctx.currentTime;
      const g = outgoing.gainNode.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0, now + BGM_FADE_OUT_SEC);

      if (outgoing.timer !== null) {
        window.clearInterval(outgoing.timer);
        outgoing.timer = null;
      }
      this.fadingOutTracks.push(outgoing);
      outgoing.stopTimeout = window.setTimeout(() => {
        this.teardownRunner(outgoing);
        this.fadingOutTracks = this.fadingOutTracks.filter((t) => t !== outgoing);
      }, BGM_FADE_OUT_SEC * 1000 + 80);

      // Start new track smoothly right after fade-out completes
      this.pendingStartTimeout = window.setTimeout(() => {
        this.pendingStartTimeout = null;
        if (!this.isStarted) return;
        const desired = getBaseTrackForMode(this.mode);
        if (desired === targetBase) {
          this.spawnTrack(desired);
        } else {
          this.spawnTrack(desired);
        }
      }, BGM_FADE_OUT_SEC * 1000);
    } else {
      this.spawnTrack(targetBase);
    }
  }

  private spawnTrack(id: BaseTrackId): void {
    const ctx = audioMixer.ensureContext();
    const masterBgm = audioMixer.getBgmGain();
    if (!ctx || !masterBgm) return;

    const gainNode = ctx.createGain();
    const now = ctx.currentTime;
    const targetGain = getTrackTargetGain(this.mode);
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + BGM_FADE_IN_SEC);
    gainNode.connect(masterBgm);

    const runner: ActiveTrackRunner = {
      id,
      gainNode,
      timer: null,
      stopTimeout: null,
      nextNoteTime: now + 0.04,
      currentStep: 0,
    };

    runner.timer = window.setInterval(() => this.scheduler(runner), 35);
    this.activeTrack = runner;
  }

  private teardownRunner(runner: ActiveTrackRunner): void {
    if (runner.timer !== null) {
      window.clearInterval(runner.timer);
      runner.timer = null;
    }
    if (runner.stopTimeout !== null) {
      window.clearTimeout(runner.stopTimeout);
      runner.stopTimeout = null;
    }
    try {
      runner.gainNode.disconnect();
    } catch {
      // ignore already disconnected nodes
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private scheduler(runner: ActiveTrackRunner): void {
    if (!this.isStarted || runner !== this.activeTrack) return;
    const ctx = audioMixer.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const bpm = runner.id === 'LOBBY' ? LOBBY_BPM : COMBAT_BPM;
    const totalSteps = runner.id === 'LOBBY' ? 64 : 128; // 4 bars lobby, 8 bars combat
    const sixteenthSec = 60 / bpm / 4;
    const lookahead = 0.14;

    while (runner.nextNoteTime < ctx.currentTime + lookahead) {
      if (runner.id === 'LOBBY') {
        this.scheduleLobbyStep(ctx, runner.gainNode, runner.currentStep, runner.nextNoteTime, sixteenthSec);
      } else {
        this.scheduleCombatStep(
          ctx,
          runner.gainNode,
          runner.currentStep,
          runner.nextNoteTime,
          sixteenthSec,
          this.mode === 'HIGH_TENSION'
        );
      }
      runner.nextNoteTime += sixteenthSec;
      runner.currentStep = (runner.currentStep + 1) % totalSteps;
    }
  }

  // ==================== LOBBY TRACK (Calm 100 BPM Tech Exploration) ====================
  private scheduleLobbyStep(
    ctx: AudioContext,
    out: AudioNode,
    step: number,
    time: number,
    stepDur: number
  ): void {
    const bar = Math.floor(step / 16);
    const pos = step % 16;
    const chord = LOBBY_CHORDS[bar % LOBBY_CHORDS.length];

    // Warm wide pad chord sustained across full bar
    if (pos === 0) {
      chord.forEach((freq, i) => {
        this.playVoice(ctx, out, time, freq * 0.5, stepDur * 15.5, 'sine', i === 0 ? 0.08 : 0.045, 780, 0.28);
      });
    }

    // Gentle airy triangle arpeggio on 8th notes (zero drums, zero hi-hat!)
    if (pos % 2 === 0) {
      const noteIdx = LOBBY_ARP_INDICES[(pos / 2) % LOBBY_ARP_INDICES.length];
      const freq = chord[noteIdx];
      this.playVoice(ctx, out, time, freq, stepDur * 3.2, 'triangle', 0.085, 1650, 0.025);
    }
  }

  // ==================== COMBAT TRACK (Epic 134 BPM Victory Orchestral) ====================
  private scheduleCombatStep(
    ctx: AudioContext,
    out: AudioNode,
    step: number,
    time: number,
    stepDur: number,
    highTension: boolean
  ): void {
    const bar = Math.floor(step / 16); // 0..7
    const pos = step % 16; // 0..15
    const root = COMBAT_ROOTS[bar];
    const fifth = COMBAT_OSTINATO_FIFTH[bar];

    // 1. Driving String Ostinato (detuned dual sawtooth spiccato through warm lowpass)
    if (pos % 2 === 0 || highTension) {
      const isRoot = pos % 4 === 0;
      const freq = isRoot ? root : pos % 4 === 2 ? fifth : root * 2;
      this.playDetunedStrings(
        ctx,
        out,
        time,
        freq * 0.5,
        stepDur * (highTension ? 0.92 : 1.75),
        highTension ? 0.08 : 0.095,
        highTension ? 980 : 780
      );
    }

    // 2. Heroic Brass Melody (swelling ~0.08s attack, rich detuned filter opening)
    const brassHit = BRASS_MELODY[bar][pos];
    if (brassHit) {
      const [freq, durSteps] = brassHit;
      this.playBrass(ctx, out, time, freq, stepDur * durSteps * 0.96, 0.145);
    }

    // 3. Epic War Drums — strictly clean strong beats (1, 2.5, 3, 4 => pos 0, 6, 8, 12)
    // ZERO off-beat hi-hat!
    if (pos === 0 || pos === 8) {
      this.playTimpaniKick(ctx, out, time, root * 0.5, highTension ? 0.28 : 0.23);
    } else if (pos === 6 || pos === 12) {
      this.playTimpaniKick(ctx, out, time, root * 0.5, highTension ? 0.21 : 0.16);
    } else if (highTension && (pos === 4 || pos === 14)) {
      this.playTimpaniKick(ctx, out, time, root * 0.5, 0.17);
    }

    // Light snare roll fill at the end of phrase bars (bar 3 & bar 7)
    if ((bar === 3 || bar === 7) && pos >= 12) {
      const rollGain = 0.045 + (pos - 12) * 0.022;
      this.playWarSnare(ctx, out, time, rollGain);
    } else if (pos === 4 || pos === 12) {
      // Subtle grounded snare accent on beats 2 & 4 during climax bars 4..7 or high tension
      if (bar >= 4 || highTension) {
        this.playWarSnare(ctx, out, time, highTension ? 0.065 : 0.042);
      }
    }

    // 4. High-Tension Choir Formant Pad (layered smoothly when SLA pledged or < 15!)
    if (highTension && pos === 0) {
      const choirNotes = CHOIR_VOICINGS[bar];
      choirNotes.forEach((freq) => {
        this.playChoirVoice(ctx, out, time, freq, stepDur * 15.8, 0.075);
      });
    }
  }

  private playVoice(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    peak: number,
    cutoffHz: number,
    attackSec: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);

    gain.gain.setValueAtTime(0.0005, time);
    gain.gain.linearRampToValueAtTime(peak, time + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playDetunedStrings(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    dur: number,
    peak: number,
    cutoffHz: number
  ): void {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq * 1.006, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, cutoffHz * 0.45), time + dur);

    gain.gain.setValueAtTime(0.0006, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + dur + 0.04);
    oscB.stop(time + dur + 0.04);
  }

  private playBrass(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    dur: number,
    peak: number
  ): void {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq * 0.501, time);

    // Classic heroic brass swell: attack ~0.08s, filter opens warmly
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(2150, time + 0.14);
    filter.frequency.exponentialRampToValueAtTime(980, time + dur);

    gain.gain.setValueAtTime(0.0006, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.08);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(0.1, dur * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + dur + 0.05);
    oscB.stop(time + dur + 0.05);
  }

  private playChoirVoice(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    freq: number,
    dur: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    // Vowel "Aah" formant resonance
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(860, time);
    formant.Q.setValueAtTime(3.2, time);

    gain.gain.setValueAtTime(0.0005, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.35);
    gain.gain.setValueAtTime(peak * 0.9, time + dur * 0.75);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.06);
  }

  private playTimpaniKick(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    pitchHz: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startPitch = Math.max(105, Math.min(180, pitchHz * 2.2));
    const endPitch = Math.max(44, Math.min(82, pitchHz));
    osc.frequency.setValueAtTime(startPitch, time);
    osc.frequency.exponentialRampToValueAtTime(endPitch, time + 0.16);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.24);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playWarSnare(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    peak: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, time);
    filter.Q.setValueAtTime(1.1, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + 0.13);
  }
}

export const bgm = new BgmEngine();
