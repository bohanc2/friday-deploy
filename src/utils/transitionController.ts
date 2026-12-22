export type TransitionPhase = 'idle' | 'entering' | 'loading' | 'exiting';

export const TRANSITION_TIMING = {
  /** Fade-in duration for the entering CSS keyframe. */
  ENTER_CSS_MS: 160,
  /** Wait past ENTER_CSS_MS + one rAF before swapping underlying state. */
  SWAP_DELAY_MS: 200,
  /** Time when exit fade begins (matches runner/pipeline progress completion). */
  EXIT_START_MS: 2750,
  /** Exit fade-out duration for the exiting CSS keyframe. */
  EXIT_CSS_MS: 250,
  /** Total lifecycle length from entering to idle unmount. */
  TOTAL_DURATION_MS: 3000,
} as const;

export interface TransitionScheduler {
  setTimeout: (cb: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
  requestAnimationFrame: (cb: () => void) => number;
  cancelAnimationFrame: (id: number) => void;
}

export interface TransitionControllerOptions {
  onPhaseChange: (phase: TransitionPhase) => void;
  scheduler?: TransitionScheduler;
}

export interface TransitionController {
  run: (applyState: () => void) => boolean;
  getPhase: () => TransitionPhase;
  cancel: () => void;
}

function getDefaultScheduler(): TransitionScheduler {
  if (typeof window !== 'undefined') {
    return {
      setTimeout: (cb, ms) => window.setTimeout(cb, ms),
      clearTimeout: (id) => window.clearTimeout(id),
      requestAnimationFrame: (cb) =>
        typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame(cb)
          : window.setTimeout(cb, 0),
      cancelAnimationFrame: (id) => {
        if (typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(id);
        } else {
          window.clearTimeout(id);
        }
      },
    };
  }
  return {
    setTimeout: (cb, ms) => globalThis.setTimeout(cb, ms) as unknown as number,
    clearTimeout: (id) => globalThis.clearTimeout(id),
    requestAnimationFrame: (cb) => globalThis.setTimeout(cb, 0) as unknown as number,
    cancelAnimationFrame: (id) => globalThis.clearTimeout(id),
  };
}

/**
 * Deterministic screen-transition state machine:
 * idle -> entering (0~160ms fade-in, old screen stays untouched)
 *      -> loading (at >=200ms AND after 1 rAF paint, calls applyState exactly once)
 *      -> exiting (at 2750ms, fades out 250ms revealing the already-rendered new screen)
 *      -> idle    (at 3000ms, overlay unmounts)
 *
 * Duplicate calls while phase !== 'idle' are ignored immediately.
 */
export function createTransitionController(
  options: TransitionControllerOptions
): TransitionController {
  const scheduler = options.scheduler ?? getDefaultScheduler();
  let phase: TransitionPhase = 'idle';
  let timerIds: number[] = [];
  let rafId: number | null = null;
  let pendingSwap: (() => void) | null = null;
  let activeToken = 0;

  const clearScheduled = () => {
    timerIds.forEach((id) => scheduler.clearTimeout(id));
    timerIds = [];
    if (rafId !== null) {
      scheduler.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const commitSwap = (token: number) => {
    if (token !== activeToken) return;
    if (pendingSwap === null) return;
    const fn = pendingSwap;
    pendingSwap = null;
    phase = 'loading';
    options.onPhaseChange('loading');
    fn();
  };

  return {
    run(applyState: () => void): boolean {
      if (phase !== 'idle') return false;

      clearScheduled();
      const token = ++activeToken;
      pendingSwap = applyState;
      phase = 'entering';
      options.onPhaseChange('entering');

      const swapTimer = scheduler.setTimeout(() => {
        if (token !== activeToken) return;
        rafId = scheduler.requestAnimationFrame(() => {
          rafId = null;
          commitSwap(token);
        });
      }, TRANSITION_TIMING.SWAP_DELAY_MS);

      const exitTimer = scheduler.setTimeout(() => {
        if (token !== activeToken) return;
        // Fallback if the tab was backgrounded and rAF was throttled past 2750ms
        if (pendingSwap !== null) {
          if (rafId !== null) {
            scheduler.cancelAnimationFrame(rafId);
            rafId = null;
          }
          commitSwap(token);
        }
        phase = 'exiting';
        options.onPhaseChange('exiting');
      }, TRANSITION_TIMING.EXIT_START_MS);

      const doneTimer = scheduler.setTimeout(() => {
        if (token !== activeToken) return;
        clearScheduled();
        pendingSwap = null;
        phase = 'idle';
        options.onPhaseChange('idle');
      }, TRANSITION_TIMING.TOTAL_DURATION_MS);

      timerIds = [swapTimer, exitTimer, doneTimer];
      return true;
    },

    getPhase(): TransitionPhase {
      return phase;
    },

    cancel(): void {
      activeToken += 1;
      clearScheduled();
      pendingSwap = null;
      phase = 'idle';
    },
  };
}
