import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CHAPTER_BLUEPRINTS } from '../../data/learning';
import {
  DEFAULT_PLAYER_NAME,
  GAME_PROGRESS_STORAGE_KEYS,
  MAX_PLAYER_NAME_LENGTH,
  SETTINGS_STORAGE_KEY,
  loadPlayerSettings,
  resetAllGameProgress,
  sanitizePlayerName,
  savePlayerSettings,
} from '../../utils/settings';

function installMockStorage() {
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
  return store;
}

describe('Player settings & progress reset', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = installMockStorage();
  });

  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it('sanitizes, saves, and loads player name (default 工程師, max 16 chars)', () => {
    expect(loadPlayerSettings().playerName).toBe(DEFAULT_PLAYER_NAME);
    expect(sanitizePlayerName('   ')).toBe(DEFAULT_PLAYER_NAME);
    expect(sanitizePlayerName('A'.repeat(25)).length).toBe(MAX_PLAYER_NAME_LENGTH);

    savePlayerSettings({ playerName: '  Alex Architect  ' });
    expect(loadPlayerSettings().playerName).toBe('Alex Architect');

    savePlayerSettings({ playerName: '12345678901234567890' });
    expect(loadPlayerSettings().playerName).toBe('1234567890123456');
  });

  it('wipes all progress keys cleanly and respects keepPlayerName option', () => {
    for (const key of GAME_PROGRESS_STORAGE_KEYS) {
      store.set(key, 'saved_data');
    }
    savePlayerSettings({ playerName: '王大明' });

    // Reset while keeping player name
    resetAllGameProgress({ keepPlayerName: true });
    for (const key of GAME_PROGRESS_STORAGE_KEYS) {
      expect(store.has(key), key).toBe(false);
    }
    expect(store.has(SETTINGS_STORAGE_KEY)).toBe(true);
    expect(loadPlayerSettings().playerName).toBe('王大明');

    // Repopulate and reset everything including player name
    for (const key of GAME_PROGRESS_STORAGE_KEYS) {
      store.set(key, 'saved_data_2');
    }
    resetAllGameProgress({ keepPlayerName: false });
    for (const key of GAME_PROGRESS_STORAGE_KEYS) {
      expect(store.has(key), key).toBe(false);
    }
    expect(store.has(SETTINGS_STORAGE_KEY)).toBe(false);
    expect(loadPlayerSettings().playerName).toBe(DEFAULT_PLAYER_NAME);
  });

  it('uses Traditional Chinese 災難 in Ch. 3 blueprint story', () => {
    expect(CHAPTER_BLUEPRINTS[3].story?.incident.title).toContain('災難');
    expect(CHAPTER_BLUEPRINTS[3].story?.incident.title).not.toContain('灾难');
  });
});
