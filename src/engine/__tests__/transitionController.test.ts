import { describe, expect, it, vi } from 'vitest';
import {
  TRANSITION_TIMING,
  TransitionPhase,
  TransitionScheduler,
  createTransitionController,
} from '../../utils/transitionController';

function createFakeScheduler() {
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; cb: () => void }>();
  const frames = new Map<number, () => void>();

  const scheduler: TransitionScheduler = {
    setTimeout(cb, ms) {
      const id = nextId++;
      timers.set(id, { at: now + ms, cb });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    requestAnimationFrame(cb) {
      const id = nextId++;
      frames.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  };

  return {
    scheduler,
    pendingFrameCount: () => frames.size,
    advanceTo(targetMs: number) {
      now = targetMs;
      while (true) {
        let dueId: number | null = null;
        let dueAt = Infinity;
        for (const [id, entry] of timers.entries()) {
          if (entry.at <= now && entry.at < dueAt) {
            dueAt = entry.at;
            dueId = id;
          }
        }
        if (dueId === null) break;
        const entry = timers.get(dueId)!;
        timers.delete(dueId);
        entry.cb();
      }
    },
    flushFrames() {
      const batch = Array.from(frames.values());
      frames.clear();
      batch.forEach((cb) => cb());
    },
  };
}

describe('TransitionController (opaque-before-swap lifecycle)', () => {
  it('does not call onSwap at 0ms or before 200ms + rAF, then calls it exactly once on entering loading', () => {
    const fake = createFakeScheduler();
    const phases: TransitionPhase[] = [];
    const onSwap = vi.fn();

    const controller = createTransitionController({
      scheduler: fake.scheduler,
      onPhaseChange: (p) => phases.push(p),
    });

    expect(controller.getPhase()).toBe('idle');
    expect(controller.run(onSwap)).toBe(true);

    // 0ms: entering phase, underlying state MUST stay untouched
    expect(controller.getPhase()).toBe('entering');
    expect(phases).toEqual(['entering']);
    expect(onSwap).toHaveBeenCalledTimes(0);

    // 160ms (CSS fade-in complete) and 199ms: still waiting for safe opaque delay
    fake.advanceTo(TRANSITION_TIMING.ENTER_CSS_MS);
    expect(onSwap).toHaveBeenCalledTimes(0);
    fake.advanceTo(TRANSITION_TIMING.SWAP_DELAY_MS - 1);
    expect(onSwap).toHaveBeenCalledTimes(0);

    // 200ms reached, waiting for 1 requestAnimationFrame paint confirmation
    fake.advanceTo(TRANSITION_TIMING.SWAP_DELAY_MS);
    expect(fake.pendingFrameCount()).toBe(1);
    expect(onSwap).toHaveBeenCalledTimes(0);
    expect(controller.getPhase()).toBe('entering');

    // rAF fires: NOW enter loading and call onSwap exactly once
    fake.flushFrames();
    expect(controller.getPhase()).toBe('loading');
    expect(phases).toEqual(['entering', 'loading']);
    expect(onSwap).toHaveBeenCalledTimes(1);

    // 2750ms: exiting phase
    fake.advanceTo(TRANSITION_TIMING.EXIT_START_MS);
    expect(controller.getPhase()).toBe('exiting');
    expect(phases).toEqual(['entering', 'loading', 'exiting']);
    expect(onSwap).toHaveBeenCalledTimes(1);

    // 3000ms: back to idle
    fake.advanceTo(TRANSITION_TIMING.TOTAL_DURATION_MS);
    expect(controller.getPhase()).toBe('idle');
    expect(phases).toEqual(['entering', 'loading', 'exiting', 'idle']);
    expect(onSwap).toHaveBeenCalledTimes(1);
  });

  it('ignores duplicate rapid clicks across entering, loading, and exiting phases', () => {
    const fake = createFakeScheduler();
    const firstSwap = vi.fn();
    const dupSwap = vi.fn();

    const controller = createTransitionController({
      scheduler: fake.scheduler,
      onPhaseChange: () => {},
    });

    expect(controller.run(firstSwap)).toBe(true);
    // Spam during entering
    expect(controller.run(dupSwap)).toBe(false);

    fake.advanceTo(TRANSITION_TIMING.SWAP_DELAY_MS);
    fake.flushFrames();
    expect(controller.getPhase()).toBe('loading');
    // Spam during loading
    expect(controller.run(dupSwap)).toBe(false);

    fake.advanceTo(TRANSITION_TIMING.EXIT_START_MS);
    expect(controller.getPhase()).toBe('exiting');
    // Spam during exiting
    expect(controller.run(dupSwap)).toBe(false);

    fake.advanceTo(TRANSITION_TIMING.TOTAL_DURATION_MS);
    expect(controller.getPhase()).toBe('idle');
    expect(firstSwap).toHaveBeenCalledTimes(1);
    expect(dupSwap).toHaveBeenCalledTimes(0);

    // Once idle, a new transition can run normally
    expect(controller.run(dupSwap)).toBe(true);
    fake.advanceTo(TRANSITION_TIMING.TOTAL_DURATION_MS + TRANSITION_TIMING.SWAP_DELAY_MS);
    fake.flushFrames();
    expect(dupSwap).toHaveBeenCalledTimes(1);
  });

  it('commits pending swap before exiting if rAF was throttled past 2750ms', () => {
    const fake = createFakeScheduler();
    const phases: TransitionPhase[] = [];
    const onSwap = vi.fn();

    const controller = createTransitionController({
      scheduler: fake.scheduler,
      onPhaseChange: (p) => phases.push(p),
    });

    controller.run(onSwap);
    // Jump directly to EXIT_START_MS without flushing rAF
    fake.advanceTo(TRANSITION_TIMING.EXIT_START_MS);
    expect(onSwap).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['entering', 'loading', 'exiting']);
    fake.flushFrames();
    expect(onSwap).toHaveBeenCalledTimes(1);
  });

  it('cancels pending swap and timers cleanly on unmount', () => {
    const fake = createFakeScheduler();
    const onSwap = vi.fn();

    const controller = createTransitionController({
      scheduler: fake.scheduler,
      onPhaseChange: () => {},
    });

    controller.run(onSwap);
    fake.advanceTo(TRANSITION_TIMING.SWAP_DELAY_MS);
    controller.cancel();
    fake.flushFrames();
    fake.advanceTo(TRANSITION_TIMING.TOTAL_DURATION_MS);

    expect(controller.getPhase()).toBe('idle');
    expect(onSwap).toHaveBeenCalledTimes(0);
  });
});
