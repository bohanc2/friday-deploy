export const SETTINGS_STORAGE_KEY = 'friday_deploy_settings_v1';
export const DEFAULT_PLAYER_NAME = '工程師';
export const MAX_PLAYER_NAME_LENGTH = 16;

export const GAME_PROGRESS_STORAGE_KEYS = [
  'friday_deploy_progress_v1',
  'friday_deploy_seen_stage2_chain_hint_v1',
  'friday_deploy_decks_v1',
  'friday_deploy_shop_v1',
  'friday_deploy_achievements_v1',
  'friday_deploy_daily_v1',
  'friday_deploy_endless_v1',
  'friday_deploy_tutorial_completed_v1',
  'friday_deploy_tutorial_reward_claimed_v1',
  'friday_deploy_tutorial_phase1_done_v1',
  'friday_deploy_tutorial_phase2_done_v1',
  'friday_deploy_tutorial_phase1_reward_claimed_v1',
  'friday_deploy_tutorial_phase2_reward_claimed_v1',
  'friday_deploy_collection_v1',
  'friday_deploy_last_loading_quote_v1',
] as const;

export interface PlayerSettings {
  playerName: string;
}

export function sanitizePlayerName(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : DEFAULT_PLAYER_NAME;
}

export function loadPlayerSettings(): PlayerSettings {
  if (typeof window === 'undefined') {
    return { playerName: DEFAULT_PLAYER_NAME };
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { playerName: DEFAULT_PLAYER_NAME };
    const parsed = JSON.parse(raw) as Partial<PlayerSettings>;
    return {
      playerName:
        typeof parsed.playerName === 'string'
          ? sanitizePlayerName(parsed.playerName)
          : DEFAULT_PLAYER_NAME,
    };
  } catch {
    return { playerName: DEFAULT_PLAYER_NAME };
  }
}

export function savePlayerSettings(settings: PlayerSettings): PlayerSettings {
  const clean: PlayerSettings = {
    playerName: sanitizePlayerName(settings.playerName),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore storage quota errors
    }
  }
  return clean;
}

/**
 * Removes all persisted gameplay progress keys from localStorage.
 * Optionally preserves the engineer player name in SETTINGS_STORAGE_KEY.
 */
export function resetAllGameProgress(
  options: { keepPlayerName?: boolean } = {}
): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of GAME_PROGRESS_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
    if (!options.keepPlayerName) {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
