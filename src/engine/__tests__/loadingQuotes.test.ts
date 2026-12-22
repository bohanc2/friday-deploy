import { beforeEach, describe, expect, it } from 'vitest';
import {
  LOADING_QUOTES,
  LOADING_QUOTE_STORAGE_KEY,
  getNextLoadingQuote,
  loadLastLoadingQuoteIndex,
} from '../../data/loadingQuotes';
import { resetAllGameProgress } from '../../utils/settings';

function installMockStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
        clear: () => store.clear(),
        key: () => null,
        length: 0,
      },
    },
  });
  return store;
}

describe('Loading Transition Quotes & Sequential Rotation', () => {
  beforeEach(() => {
    installMockStorage();
  });

  it('defines 16 non-empty bilingual quotes with zero CJK characters in English text', () => {
    const cjk = /[\u4e00-\u9fff]/;
    expect(LOADING_QUOTES.length).toBe(16);
    LOADING_QUOTES.forEach((q, idx) => {
      expect(q.chapterNum).toBe(idx + 1);
      expect(q.chapterLabel.trim().length).toBeGreaterThan(0);
      expect(q.en.trim().length).toBeGreaterThan(0);
      expect(q.zhTW.trim().length).toBeGreaterThan(0);
      expect(q.chapterLabel, `CJK in chapterLabel ${q.chapterNum}`).not.toMatch(cjk);
      expect(q.en, `CJK in en quote ${q.chapterNum}`).not.toMatch(cjk);
    });
  });

  it('rotates strictly 1 -> ... -> 16 -> 1, persists in localStorage, and resets on wipe', () => {
    expect(loadLastLoadingQuoteIndex()).toBe(-1);

    for (let i = 1; i <= 16; i++) {
      const q = getNextLoadingQuote();
      expect(q.chapterNum).toBe(i);
      expect(loadLastLoadingQuoteIndex()).toBe(i - 1);
    }

    // Persistence verified straight from localStorage key
    expect(window.localStorage.getItem(LOADING_QUOTE_STORAGE_KEY)).toBe('15');

    // Wrap around back to Ch. 1
    const wrapped = getNextLoadingQuote();
    expect(wrapped.chapterNum).toBe(1);
    expect(loadLastLoadingQuoteIndex()).toBe(0);

    // Next is Ch. 2
    expect(getNextLoadingQuote().chapterNum).toBe(2);

    // Reset all game progress wipes quote rotation index back to -1 (next will be Ch. 1)
    resetAllGameProgress();
    expect(loadLastLoadingQuoteIndex()).toBe(-1);
    expect(getNextLoadingQuote().chapterNum).toBe(1);
  });
});
