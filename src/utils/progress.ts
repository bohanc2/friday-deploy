import { StageNumber } from '../types/game';

const STORAGE_KEY = 'friday_deploy_progress_v1';

export interface CampaignProgress {
  unlockedStage: StageNumber;
  clearedStages: StageNumber[];
}

export function getDefaultProgress(): CampaignProgress {
  return {
    unlockedStage: 1,
    clearedStages: [],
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
    return { unlockedStage: unlocked, clearedStages: cleared };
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
  };
  saveProgress(updated);
  return updated;
}

export function getTrophyCount(progress: CampaignProgress): number {
  return progress.clearedStages.length * 30;
}
