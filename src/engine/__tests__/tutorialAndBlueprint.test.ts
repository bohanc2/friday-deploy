import { afterEach, describe, expect, it } from 'vitest';
import { CHAPTER_BLUEPRINTS } from '../../data/learning';
import { IncidentVisualType, StageNumber } from '../../types/game';
import {
  ONBOARDING_STEPS,
  completeOrSkipTutorial,
  computeStoryStepDwellMs,
  loadTutorialCompleted,
  setTutorialCompleted,
} from '../../utils/tutorial';

const EXPECTED_VISUAL_TYPES: Record<StageNumber, IncidentVisualType> = {
  1: 'TRAFFIC_FLOOD',
  2: 'SCOPE_CHAOS',
  3: 'SCOPE_CHAOS',
  4: 'TRAFFIC_FLOOD',
  5: 'HOTKEY_EXPLOSION',
  6: 'SPLIT_BRAIN',
  7: 'SPLIT_BRAIN',
  8: 'DATA_BOTTLENECK',
  9: 'DATA_BOTTLENECK',
  10: 'DATA_BOTTLENECK',
  11: 'HOTKEY_EXPLOSION',
  12: 'SPLIT_BRAIN',
  13: 'HOTKEY_EXPLOSION',
  14: 'DATA_BOTTLENECK',
  15: 'TRAFFIC_FLOOD',
  16: 'SCOPE_CHAOS',
};

describe('Chapter Blueprint Story visualType coverage', () => {
  it('assigns one of the 5 distinct SVG incident visual types to all 16 chapters', () => {
    const seen = new Set<IncidentVisualType>();
    for (let s = 1; s <= 16; s++) {
      const stage = s as StageNumber;
      const bp = CHAPTER_BLUEPRINTS[stage];
      expect(bp.story?.incident.visualType, `Stage ${stage}`).toBe(
        EXPECTED_VISUAL_TYPES[stage]
      );
      if (bp.story) seen.add(bp.story.incident.visualType);
    }
    expect(seen.size).toBe(5);
  });

  it('computes generous auto-play dwell time (>= 6.5s) scaled by text length', () => {
    expect(computeStoryStepDwellMs('短文字')).toBeGreaterThanOrEqual(6500);
    expect(computeStoryStepDwellMs('A'.repeat(40))).toBeGreaterThan(
      computeStoryStepDwellMs('A'.repeat(10))
    );
    expect(computeStoryStepDwellMs('A'.repeat(200))).toBeLessThanOrEqual(9500);
  });
});

describe('Onboarding Tutorial persistence', () => {
  afterEach(() => {
    // Clean up fake window.localStorage if attached during test
    if (typeof (globalThis as { window?: unknown }).window !== 'undefined') {
      delete (globalThis as { window?: unknown }).window;
    }
  });

  it('defines 5 concise onboarding steps', () => {
    expect(ONBOARDING_STEPS.length).toBe(5);
    for (const step of ONBOARDING_STEPS) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
      expect(step.selectors.length).toBeGreaterThan(0);
    }
  });

  it('persists completion / skip state to localStorage cleanly', () => {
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

    expect(loadTutorialCompleted()).toBe(false);
    expect(completeOrSkipTutorial()).toBe(true);
    expect(loadTutorialCompleted()).toBe(true);

    setTutorialCompleted(false);
    expect(loadTutorialCompleted()).toBe(false);
  });
});
