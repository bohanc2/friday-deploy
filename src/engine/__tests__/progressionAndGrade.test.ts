import { describe, expect, it } from 'vitest';
import { createInitialState, executeUnitAttack, playCard, previewCombat } from '../combatEngine';
import { evaluateArchitectureGrade, getParBudget } from '../gradeEvaluator';
import { getUnlockedFeatures } from '../progress';
import {
  getDefaultProgress,
  getTrophyCount,
  recordBattleOutcome,
} from '../../utils/progress';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import { CardInstance } from '../../types/game';

function makeHandCard(templateId: string, instanceId: string): CardInstance {
  const def = PLAYER_CARD_CATALOG[templateId];
  return { ...def, instanceId };
}

describe('Progressive feature unlocking (getUnlockedFeatures)', () => {
  it('progressively unlocks features across Stages 1, 2, 3, and 4+', () => {
    const s1 = getUnlockedFeatures({ ...getDefaultProgress(), unlockedStage: 1 });
    expect(s1).toEqual({
      archChain: false,
      specSelect: false,
      customDeck: false,
      slaContract: false,
      trophyShop: false,
      endlessMode: false,
      dailyIncident: false,
    });

    const s2 = getUnlockedFeatures({ ...getDefaultProgress(), unlockedStage: 2 });
    expect(s2.archChain).toBe(true);
    expect(s2.specSelect).toBe(false);
    expect(s2.customDeck).toBe(false);
    expect(s2.slaContract).toBe(false);

    const s3 = getUnlockedFeatures({ ...getDefaultProgress(), unlockedStage: 3 });
    expect(s3.archChain).toBe(true);
    expect(s3.specSelect).toBe(true);
    expect(s3.customDeck).toBe(false);
    expect(s3.trophyShop).toBe(false);

    const s4 = getUnlockedFeatures({ ...getDefaultProgress(), unlockedStage: 4 });
    expect(s4).toEqual({
      archChain: true,
      specSelect: true,
      customDeck: true,
      slaContract: true,
      trophyShop: true,
      endlessMode: true,
      dailyIncident: true,
    });
  });

  it('pauses architecture chain multiplier on Stage 1 when archChainEnabled is false while still tracking maxChainLength', () => {
    let state = createInitialState(1, 10, true);
    state = {
      ...state,
      archChainEnabled: false,
      mana: 10,
      maxMana: 10,
      hand: [makeHandCard('nginx_lb', 'h_lb'), makeHandCard('redis', 'h_r')],
      boss: { ...state.boss, board: [], hp: 35, maxHp: 35 },
    };

    state = playCard(state, 'h_lb');
    state = playCard(state, 'h_r');

    // maxChainLength MUST still be tracked for post-battle grading
    expect(state.matchStats.maxChainLength).toBe(2);

    // Enable attacks manually and verify multiplier stays 1.0x when archChainEnabled === false
    const lbReady = { ...state.board[0]!, canAttack: true, attacksLeft: 1 };
    const redisReady = { ...state.board[1]!, canAttack: true, attacksLeft: 1 };
    state = { ...state, board: [lbReady, redisReady, null, null, null] };

    const preview = previewCombat(redisReady, 'BOSS', state.board, state);
    expect(preview.chainMultiplier).toBe(1.0);
    expect(preview.defenderDamageTaken).toBe(redisReady.atk);

    const afterAtk = executeUnitAttack(state, redisReady.instanceId, 'BOSS');
    expect(afterAtk.boss.hp).toBe(35 - redisReady.atk);
  });
});

describe('FinOps Architecture Grade (evaluateArchitectureGrade)', () => {
  it('computes parBudget linearly from 18 (Stage 1) to 48 (Stage 16)', () => {
    expect(getParBudget(1)).toBe(18);
    expect(getParBudget(2)).toBe(20);
    expect(getParBudget(4)).toBe(24);
    expect(getParBudget(16)).toBe(48);
  });

  it('grades S (>=85), A (65..84), and B (<65) with accurate breakdowns', () => {
    const base = createInitialState(1, 1, true);

    // S: full SLA (40) + within parBudget (35) + 3-chain (25) = 100
    const sReport = evaluateArchitectureGrade({
      stage: 1,
      sla: 50,
      matchStats: { ...base.matchStats, totalBudgetSpent: 16, maxChainLength: 3 },
    });
    expect(sReport).toMatchObject({
      grade: 'S',
      totalScore: 100,
      availabilityScore: 40,
      finOpsScore: 35,
      archScore: 25,
      parBudget: 18,
    });

    // A: SLA 40/50 (32) + over budget by 4 (35 - 8 = 27) + 2-chain (15) = 74
    const aReport = evaluateArchitectureGrade({
      stage: 1,
      sla: 40,
      matchStats: { ...base.matchStats, totalBudgetSpent: 22, maxChainLength: 2 },
    });
    expect(aReport).toMatchObject({
      grade: 'A',
      totalScore: 74,
      availabilityScore: 32,
      finOpsScore: 27,
      archScore: 15,
    });

    // B: SLA 25/50 (20) + over budget by 10 (35 - 20 = 15) + no chain (0) = 35
    const bReport = evaluateArchitectureGrade({
      stage: 1,
      sla: 25,
      matchStats: { ...base.matchStats, totalBudgetSpent: 28, maxChainLength: 1 },
    });
    expect(bReport).toMatchObject({
      grade: 'B',
      totalScore: 35,
      availabilityScore: 20,
      finOpsScore: 15,
      archScore: 0,
    });
  });

  it('awards +15 trophies only on the first S grade per stage and never downgrades bestGrades', () => {
    let progress = getDefaultProgress();

    // First clear with B -> +30 normal clear trophies only
    const winB = recordBattleOutcome(progress, 1, 'VICTORY', false, 'B');
    progress = winB.progress;
    expect(winB.trophyChange).toBe(30);
    expect(winB.earnedSGradeBonus).toBe(false);
    expect(progress.bestGrades?.[1]).toBe('B');

    // Replay with S -> +15 first S bonus, grade upgraded B -> S
    const winS = recordBattleOutcome(progress, 1, 'VICTORY', false, 'S');
    progress = winS.progress;
    expect(winS.trophyChange).toBe(15);
    expect(winS.earnedSGradeBonus).toBe(true);
    expect(getTrophyCount(progress)).toBe(45);
    expect(progress.bestGrades?.[1]).toBe('S');

    // Replay again with S -> no duplicate bonus
    const replayS = recordBattleOutcome(progress, 1, 'VICTORY', false, 'S');
    progress = replayS.progress;
    expect(replayS.trophyChange).toBe(0);
    expect(replayS.earnedSGradeBonus).toBe(false);
    expect(getTrophyCount(progress)).toBe(45);

    // Replay with A -> bestGrades stays S
    const replayA = recordBattleOutcome(progress, 1, 'VICTORY', false, 'A');
    progress = replayA.progress;
    expect(progress.bestGrades?.[1]).toBe('S');
  });
});
