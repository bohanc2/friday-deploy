import { ArchitectureGrade, GAME_CONFIG, StageNumber } from '../types/game';

const STORAGE_KEY = 'friday_deploy_progress_v1';
const STAGE2_HINT_KEY = 'friday_deploy_seen_stage2_chain_hint_v1';

const GRADE_RANK: Record<ArchitectureGrade, number> = {
  B: 1,
  A: 2,
  S: 3,
};

export interface UnlockedFeatures {
  /** Stage 2+: Architecture Chain indicator & T1->T5 multiplier */
  archChain: boolean;
  /** Stage 3+: Step-1 Requirement Clarification modal */
  specSelect: boolean;
  /** Stage 4+: 20-card custom deck builder */
  customDeck: boolean;
  /** Stage 4+: 99.999% SLA dynamic contract */
  slaContract: boolean;
  /** Stage 4+: Trophy Lab shop */
  trophyShop: boolean;
  /** Stage 4+: Endless IPO roguelike mode */
  endlessMode: boolean;
  /** Stage 4+: Daily P0 Incident challenge */
  dailyIncident: boolean;
}

export function getUnlockedFeatures(progress: CampaignProgress): UnlockedFeatures {
  const stage = progress.unlockedStage;
  const full = stage >= 4;
  return {
    archChain: stage >= 2,
    specSelect: stage >= 3,
    customDeck: full,
    slaContract: full,
    trophyShop: full,
    endlessMode: full,
    dailyIncident: full,
  };
}

export function hasSeenStage2ChainHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STAGE2_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function markStage2ChainHintSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STAGE2_HINT_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export interface CampaignProgress {
  unlockedStage: StageNumber;
  clearedStages: StageNumber[];
  /** Cumulative trophy adjustment from 99.999% SLA bonuses (+30), first S-grade (+15), and losses (-60) */
  trophyDelta?: number;
  /** Stages conquered while 99.999% SLA pledge was active */
  fiveNinesStages?: StageNumber[];
  /** Highest architecture grade achieved per stage */
  bestGrades?: Partial<Record<StageNumber, ArchitectureGrade>>;
}

export function getDefaultProgress(): CampaignProgress {
  return {
    unlockedStage: 1,
    clearedStages: [],
    trophyDelta: 0,
    fiveNinesStages: [],
    bestGrades: {},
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
    const bestGrades: Partial<Record<StageNumber, ArchitectureGrade>> = {};
    if (parsed.bestGrades && typeof parsed.bestGrades === 'object') {
      for (const [k, v] of Object.entries(parsed.bestGrades)) {
        const s = Number(k);
        if (s >= 1 && s <= 16 && (v === 'S' || v === 'A' || v === 'B')) {
          bestGrades[s as StageNumber] = v;
        }
      }
    }
    return {
      unlockedStage: unlocked,
      clearedStages: cleared,
      trophyDelta,
      fiveNinesStages: fiveNines,
      bestGrades,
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
    bestGrades: current.bestGrades ?? {},
  };
  saveProgress(updated);
  return updated;
}

export interface BattleOutcomeDelta {
  progress: CampaignProgress;
  trophyChange: number;
  earnedFiveNinesBadge: boolean;
  earnedSGradeBonus: boolean;
}

/**
 * Records win/loss trophies including 99.999% SLA pledge & first S-grade bonus:
 * - Normal first clear: +30 trophies.
 * - First clear of a stage with SLA signed (even if previously cleared normally): +30 extra & badge.
 * - First S grade on a stage: +15 extra trophies (no duplicate on replay).
 * - Loss with SLA signed: -60 trophies (clamped so total trophies >= 0).
 */
export function recordBattleOutcome(
  current: CampaignProgress,
  stage: StageNumber,
  result: 'VICTORY' | 'DEFEAT',
  slaPledgeSigned: boolean,
  grade?: ArchitectureGrade
): BattleOutcomeDelta {
  const prevTrophies = getTrophyCount(current);
  const prevFiveNines = current.fiveNinesStages ?? [];
  const prevGrades = current.bestGrades ?? {};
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

    const prevBest = prevGrades[stage];
    const nextGrades: Partial<Record<StageNumber, ArchitectureGrade>> = {
      ...prevGrades,
    };
    if (grade && (!prevBest || GRADE_RANK[grade] > GRADE_RANK[prevBest])) {
      nextGrades[stage] = grade;
    }
    const earnedSGradeBonus = grade === 'S' && prevBest !== 'S';

    let nextDelta = prevDelta;
    if (isFirstFiveNines) nextDelta += GAME_CONFIG.SLA_SNAP_WIN_BONUS;
    if (earnedSGradeBonus) nextDelta += GAME_CONFIG.S_GRADE_TROPHY_BONUS;

    const updated: CampaignProgress = {
      unlockedStage: nextUnlocked,
      clearedStages: nextCleared,
      trophyDelta: nextDelta,
      fiveNinesStages: nextFiveNines,
      bestGrades: nextGrades,
    };
    saveProgress(updated);
    return {
      progress: updated,
      trophyChange: getTrophyCount(updated) - prevTrophies,
      earnedFiveNinesBadge: isFirstFiveNines,
      earnedSGradeBonus,
    };
  }

  // DEFEAT
  if (!slaPledgeSigned) {
    return {
      progress: current,
      trophyChange: 0,
      earnedFiveNinesBadge: false,
      earnedSGradeBonus: false,
    };
  }

  const base = current.clearedStages.length * 30;
  const targetTotal = Math.max(0, prevTrophies - GAME_CONFIG.SLA_SNAP_LOSS_PENALTY);
  const updated: CampaignProgress = {
    ...current,
    trophyDelta: targetTotal - base,
    fiveNinesStages: prevFiveNines,
    bestGrades: prevGrades,
  };
  saveProgress(updated);
  return {
    progress: updated,
    trophyChange: targetTotal - prevTrophies,
    earnedFiveNinesBadge: false,
    earnedSGradeBonus: false,
  };
}
