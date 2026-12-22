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
  /** Legacy trophy adjustment kept for backwards compatibility */
  trophyDelta?: number;
  /** Spendable Project Bonus currency ($) used for gacha pulls & arena themes */
  bonusBalance?: number;
  /** True once legacy trophies have been migrated to Project Bonus ($) */
  bonusMigrated?: boolean;
  /** Stages conquered while 99.999% SLA pledge was active */
  fiveNinesStages?: StageNumber[];
  /** Highest architecture grade achieved per stage */
  bestGrades?: Partial<Record<StageNumber, ArchitectureGrade>>;
  /** Stage 8..16 cleared in Chaos Reversal (Red Team) mode */
  clearedChaosStages?: StageNumber[];
  /** Fastest victory turn count achieved per Chaos Reversal stage */
  bestChaosTurns?: Partial<Record<StageNumber, number>>;
}

export function getDefaultProgress(): CampaignProgress {
  return {
    unlockedStage: 1,
    clearedStages: [],
    trophyDelta: 0,
    bonusBalance: 0,
    bonusMigrated: true,
    fiveNinesStages: [],
    bestGrades: {},
    clearedChaosStages: [],
    bestChaosTurns: {},
  };
}

export function getBonusBalance(progress: CampaignProgress): number {
  return Math.max(0, Math.floor(progress.bonusBalance ?? 0));
}

export function addBonus(current: CampaignProgress, amount: number): CampaignProgress {
  const delta = Math.max(0, Math.floor(amount));
  const updated: CampaignProgress = {
    ...current,
    bonusBalance: getBonusBalance(current) + delta,
    bonusMigrated: true,
  };
  saveProgress(updated);
  return updated;
}

export function spendBonus(
  current: CampaignProgress,
  amount: number
): { progress: CampaignProgress; ok: boolean } {
  const cost = Math.max(0, Math.floor(amount));
  const balance = getBonusBalance(current);
  if (balance < cost) {
    return { progress: current, ok: false };
  }
  const updated: CampaignProgress = {
    ...current,
    bonusBalance: balance - cost,
    bonusMigrated: true,
  };
  saveProgress(updated);
  return { progress: updated, ok: true };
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
    const legacyTrophies = Math.max(0, cleared.length * 30 + trophyDelta);
    const hasBonus =
      parsed.bonusMigrated === true ||
      (typeof parsed.bonusBalance === 'number' && Number.isFinite(parsed.bonusBalance));
    const bonusBalance = hasBonus
      ? Math.max(0, Math.floor(Number(parsed.bonusBalance) || 0))
      : legacyTrophies * GAME_CONFIG.OLD_TROPHY_TO_BONUS_RATE;
    const bestGrades: Partial<Record<StageNumber, ArchitectureGrade>> = {};
    if (parsed.bestGrades && typeof parsed.bestGrades === 'object') {
      for (const [k, v] of Object.entries(parsed.bestGrades)) {
        const s = Number(k);
        if (s >= 1 && s <= 16 && (v === 'S' || v === 'A' || v === 'B')) {
          bestGrades[s as StageNumber] = v;
        }
      }
    }
    const clearedChaos = Array.isArray(parsed.clearedChaosStages)
      ? Array.from(
          new Set(
            parsed.clearedChaosStages.filter(
              (n): n is StageNumber =>
                typeof n === 'number' &&
                n >= GAME_CONFIG.CHAOS_UNLOCK_MIN_STAGE &&
                n <= 16
            )
          )
        )
      : [];
    const bestChaosTurns: Partial<Record<StageNumber, number>> = {};
    if (parsed.bestChaosTurns && typeof parsed.bestChaosTurns === 'object') {
      for (const [k, v] of Object.entries(parsed.bestChaosTurns)) {
        const s = Number(k);
        if (
          s >= GAME_CONFIG.CHAOS_UNLOCK_MIN_STAGE &&
          s <= 16 &&
          typeof v === 'number' &&
          Number.isFinite(v) &&
          v >= 1
        ) {
          bestChaosTurns[s as StageNumber] = Math.floor(v);
        }
      }
    }
    const loaded: CampaignProgress = {
      unlockedStage: unlocked,
      clearedStages: cleared,
      trophyDelta,
      bonusBalance,
      bonusMigrated: true,
      fiveNinesStages: fiveNines,
      bestGrades,
      clearedChaosStages: clearedChaos,
      bestChaosTurns,
    };
    if (!hasBonus && legacyTrophies > 0) {
      saveProgress(loaded);
    }
    return loaded;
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
    ...current,
    unlockedStage: nextUnlocked,
    clearedStages: nextCleared,
    trophyDelta: current.trophyDelta ?? 0,
    fiveNinesStages: current.fiveNinesStages ?? [],
    bestGrades: current.bestGrades ?? {},
    clearedChaosStages: current.clearedChaosStages ?? [],
    bestChaosTurns: current.bestChaosTurns ?? {},
  };
  saveProgress(updated);
  return updated;
}

export interface BattleOutcomeDelta {
  progress: CampaignProgress;
  trophyChange: number;
  bonusChange: number;
  overtimePay: boolean;
  earnedFiveNinesBadge: boolean;
  earnedSGradeBonus: boolean;
}

/**
 * Records win/loss Project Bonus ($) & legacy trophies:
 * - First clear: +$1,000 | Repeat clear: +$300 (doubled if 99.999% SLA signed!)
 * - First S-grade on a stage: +$500 flat bonus (not doubled)
 * - Defeat without SLA pledge: +$150 Overtime Pay
 * - Defeat WITH SLA pledge: $0 Overtime Pay (cancelled) + P0 Resignation modal
 */
export function recordBattleOutcome(
  current: CampaignProgress,
  stage: StageNumber,
  result: 'VICTORY' | 'DEFEAT',
  slaPledgeSigned: boolean,
  grade?: ArchitectureGrade
): BattleOutcomeDelta {
  const prevTrophies = getTrophyCount(current);
  const prevBonus = getBonusBalance(current);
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

    const baseStageBonus = isFirstNormalClear
      ? GAME_CONFIG.BONUS_FIRST_CLEAR
      : GAME_CONFIG.BONUS_REPEAT_CLEAR;
    const multipliedStageBonus = slaPledgeSigned ? baseStageBonus * 2 : baseStageBonus;
    const sBonus = earnedSGradeBonus ? GAME_CONFIG.BONUS_FIRST_S_GRADE : 0;
    const bonusChange = multipliedStageBonus + sBonus;

    const updated: CampaignProgress = {
      ...current,
      unlockedStage: nextUnlocked,
      clearedStages: nextCleared,
      trophyDelta: nextDelta,
      bonusBalance: prevBonus + bonusChange,
      bonusMigrated: true,
      fiveNinesStages: nextFiveNines,
      bestGrades: nextGrades,
      clearedChaosStages: current.clearedChaosStages ?? [],
      bestChaosTurns: current.bestChaosTurns ?? {},
    };
    saveProgress(updated);
    return {
      progress: updated,
      trophyChange: getTrophyCount(updated) - prevTrophies,
      bonusChange,
      overtimePay: false,
      earnedFiveNinesBadge: isFirstFiveNines,
      earnedSGradeBonus,
    };
  }

  // DEFEAT
  if (!slaPledgeSigned) {
    const bonusChange = GAME_CONFIG.BONUS_DEFEAT_OVERTIME;
    const updated: CampaignProgress = {
      ...current,
      bonusBalance: prevBonus + bonusChange,
      bonusMigrated: true,
    };
    saveProgress(updated);
    return {
      progress: updated,
      trophyChange: 0,
      bonusChange,
      overtimePay: true,
      earnedFiveNinesBadge: false,
      earnedSGradeBonus: false,
    };
  }

  // Defeat WITH 99.999% SLA signed -> $0 Overtime Pay (cancelled)
  const base = current.clearedStages.length * 30;
  const targetTotal = Math.max(0, prevTrophies - GAME_CONFIG.SLA_SNAP_LOSS_PENALTY);
  const updated: CampaignProgress = {
    ...current,
    trophyDelta: targetTotal - base,
    bonusBalance: prevBonus,
    bonusMigrated: true,
    fiveNinesStages: prevFiveNines,
    bestGrades: prevGrades,
    clearedChaosStages: current.clearedChaosStages ?? [],
    bestChaosTurns: current.bestChaosTurns ?? {},
  };
  saveProgress(updated);
  return {
    progress: updated,
    trophyChange: targetTotal - prevTrophies,
    bonusChange: 0,
    overtimePay: false,
    earnedFiveNinesBadge: false,
    earnedSGradeBonus: false,
  };
}

export interface ChaosOutcomeDelta {
  progress: CampaignProgress;
  bonusChange: number;
  isFirstChaosClear: boolean;
  newBestTurn: boolean;
}

/**
 * Records Chaos Reversal (Red Team) outcomes without modifying campaign clearedStages,
 * unlockedStage, or S/A/B grades:
 * - First clear on a stage: +$600 Bonus
 * - Repeat clear on a stage: +$150 Bonus
 * - Defeat: $0 Bonus
 */
export function recordChaosOutcome(
  current: CampaignProgress,
  stage: StageNumber,
  result: 'VICTORY' | 'DEFEAT',
  turnsUsed: number
): ChaosOutcomeDelta {
  if (result === 'DEFEAT') {
    return {
      progress: current,
      bonusChange: 0,
      isFirstChaosClear: false,
      newBestTurn: false,
    };
  }
  const prevClearedChaos = current.clearedChaosStages ?? [];
  const prevBestTurns = current.bestChaosTurns ?? {};
  const isFirstChaosClear = !prevClearedChaos.includes(stage);
  const nextClearedChaos = isFirstChaosClear
    ? ([...prevClearedChaos, stage].sort((a, b) => a - b) as StageNumber[])
    : prevClearedChaos;

  const cleanTurns = Math.max(1, Math.floor(turnsUsed));
  const existingBest = prevBestTurns[stage];
  const newBestTurn = existingBest === undefined || cleanTurns < existingBest;
  const nextBestTurns: Partial<Record<StageNumber, number>> = {
    ...prevBestTurns,
    ...(newBestTurn ? { [stage]: cleanTurns } : {}),
  };

  const bonusChange = isFirstChaosClear
    ? GAME_CONFIG.CHAOS_BONUS_FIRST_CLEAR
    : GAME_CONFIG.CHAOS_BONUS_REPEAT_CLEAR;

  const updated: CampaignProgress = {
    ...current,
    bonusBalance: getBonusBalance(current) + bonusChange,
    bonusMigrated: true,
    clearedChaosStages: nextClearedChaos,
    bestChaosTurns: nextBestTurns,
  };
  saveProgress(updated);
  return {
    progress: updated,
    bonusChange,
    isFirstChaosClear,
    newBestTurn,
  };
}
