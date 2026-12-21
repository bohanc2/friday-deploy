import { GAME_CONFIG, StageNumber } from '../types/game';

const STORAGE_KEY = 'friday_deploy_progress_v1';

export interface CampaignProgress {
  unlockedStage: StageNumber;
  clearedStages: StageNumber[];
  /** Cumulative trophy adjustment from 99.999% SLA pledge bonuses (+30) and losses (-60) */
  trophyDelta?: number;
  /** Stages conquered while 99.999% SLA pledge was active */
  fiveNinesStages?: StageNumber[];
}

export function getDefaultProgress(): CampaignProgress {
  return {
    unlockedStage: 1,
    clearedStages: [],
    trophyDelta: 0,
    fiveNinesStages: [],
  };
}

export function loadProgress(): CampaignProgress {
  if (typeof window === 'undefined') return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    const unlocked = Math.min(
      16,
      Math.max(1, Number(parsed.unlockedStage) || 1)
    ) as StageNumber;
    const cleared = Array.isArray(parsed.clearedStages)
      ? Array.from(
          new Set(
            parsed.clearedStages.filter(
              (n): n is StageNumber =>
                typeof n === 'number' && n >= 1 && n <= 16
            )
          )
        )
      : [];
    const fiveNines = Array.isArray(parsed.fiveNinesStages)
      ? Array.from(
          new Set(
            parsed.fiveNinesStages.filter(
              (n): n is StageNumber =>
                typeof n === 'number' && n >= 1 && n <= 16
            )
          )
        )
      : [];
    const trophyDelta =
      typeof parsed.trophyDelta === 'number' && Number.isFinite(parsed.trophyDelta)
        ? parsed.trophyDelta
        : 0;
    return {
      unlockedStage: unlocked,
      clearedStages: cleared,
      trophyDelta,
      fiveNinesStages: fiveNines,
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: CampaignProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota / privacy errors
  }
}

export function getTrophyCount(progress: CampaignProgress): number {
  const base = progress.clearedStages.length * 30;
  return Math.max(0, base + (progress.trophyDelta ?? 0));
}

export function markStageCleared(
  current: CampaignProgress,
  stage: StageNumber
): CampaignProgress {
  const nextCleared = current.clearedStages.includes(stage)
    ? current.clearedStages
    : ([...current.clearedStages, stage].sort((a, b) => a - b) as StageNumber[]);
  const nextUnlocked = Math.min(
    16,
    Math.max(current.unlockedStage, stage + 1)
  ) as StageNumber;
  const updated: CampaignProgress = {
    unlockedStage: nextUnlocked,
    clearedStages: nextCleared,
    trophyDelta: current.trophyDelta ?? 0,
    fiveNinesStages: current.fiveNinesStages ?? [],
  };
  saveProgress(updated);
  return updated;
}

export interface BattleOutcomeDelta {
  progress: CampaignProgress;
  trophyChange: number;
  earnedFiveNinesBadge: boolean;
}

/**
 * Records win/loss trophies including 99.999% SLA pledge rules:
 * - Normal first clear: +30 trophies.
 * - First clear of a stage with SLA signed (even if previously cleared normally): +30 extra & badge.
 * - Replaying a stage that already has the 99.999% badge: no duplicate bonus trophies.
 * - Loss with SLA signed: -60 trophies (clamped so total trophies >= 0).
 */
export function recordBattleOutcome(
  current: CampaignProgress,
  stage: StageNumber,
  result: 'VICTORY' | 'DEFEAT',
  slaPledgeSigned: boolean
): BattleOutcomeDelta {
  const prevTrophies = getTrophyCount(current);
  const prevFiveNines = current.fiveNinesStages ?? [];
  const prevDelta = current.trophyDelta ?? 0;

  if (result === 'VICTORY') {
    const isFirstNormalClear = !current.clearedStages.includes(stage);
    const nextCleared = isFirstNormalClear
      ? ([...current.clearedStages, stage].sort((a, b) => a - b) as StageNumber[])
      : current.clearedStages;
    const nextUnlocked = Math.min(
      16,
      Math.max(current.unlockedStage, stage + 1)
    ) as StageNumber;

    const isFirstFiveNines = slaPledgeSigned && !prevFiveNines.includes(stage);
    const nextFiveNines = isFirstFiveNines
      ? ([...prevFiveNines, stage].sort((a, b) => a - b) as StageNumber[])
      : prevFiveNines;
    const nextDelta = isFirstFiveNines
      ? prevDelta + GAME_CONFIG.SLA_SNAP_WIN_BONUS
      : prevDelta;

    const updated: CampaignProgress = {
      unlockedStage: nextUnlocked,
      clearedStages: nextCleared,
      trophyDelta: nextDelta,
      fiveNinesStages: nextFiveNines,
    };
    saveProgress(updated);
    return {
      progress: updated,
      trophyChange: getTrophyCount(updated) - prevTrophies,
      earnedFiveNinesBadge: isFirstFiveNines,
    };
  }

  // DEFEAT
  if (!slaPledgeSigned) {
    return { progress: current, trophyChange: 0, earnedFiveNinesBadge: false };
  }

  const base = current.clearedStages.length * 30;
  const targetTotal = Math.max(0, prevTrophies - GAME_CONFIG.SLA_SNAP_LOSS_PENALTY);
  const updated: CampaignProgress = {
    ...current,
    trophyDelta: targetTotal - base,
    fiveNinesStages: prevFiveNines,
  };
  saveProgress(updated);
  return {
    progress: updated,
    trophyChange: targetTotal - prevTrophies,
    earnedFiveNinesBadge: false,
  };
}
