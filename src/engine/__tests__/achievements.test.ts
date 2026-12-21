import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  evaluateNewAchievements,
} from '../../data/achievements';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../../data/cards';
import {
  advanceEnemyPhase,
  applyHotfix,
  createInitialState,
  playCard,
  startEndTurn,
} from '../combatEngine';
import { mergeUnlockedAchievements } from '../../utils/achievements';
import { GameState } from '../../types/game';

describe('Hidden Achievements System', () => {
  it('defines all 10 unique hidden achievements with hints and real-world events', () => {
    expect(ACHIEVEMENTS.length).toBe(10);
    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    expect(ids.size).toBe(10);
    for (const a of ACHIEVEMENTS) {
      expect(a.title.length).toBeGreaterThan(2);
      expect(a.hint.length).toBeGreaterThan(4);
      expect(a.howUnlocked.length).toBeGreaterThan(4);
      expect(a.realWorldEvent.length).toBeGreaterThan(6);
    }
  });

  it('triggers five_nines, friday_survivor, stack_overflow_2013, ship_now_fix_later, and finops_master accurately', () => {
    const base = createInitialState(1, 42, true);

    const perfectWin: GameState = {
      ...base,
      result: 'VICTORY',
      sla: 100,
      matchStats: {
        ...base.matchStats,
        maxPlayerBoardCount: 2,
        usedScaleUp: true,
        debtDamageTaken: 16,
        autoScaleTriggers: 3,
      },
      circuitBreakerTriggered: true,
    };

    const earned = evaluateNewAchievements(perfectWin, []);
    expect(earned).toContain('five_nines');
    expect(earned).toContain('friday_survivor');
    expect(earned).toContain('stack_overflow_2013');
    expect(earned).toContain('ship_now_fix_later');
    expect(earned).toContain('finops_master');

    // Deduplication: re-evaluating with already-unlocked IDs must return ZERO duplicates
    const merged = mergeUnlockedAchievements([], earned);
    expect(merged.fresh.length).toBe(earned.length);
    const secondEval = evaluateNewAchievements(perfectWin, merged.updated);
    expect(secondEval).toEqual([]);
    const secondMerge = mergeUnlockedAchievements(merged.updated, earned);
    expect(secondMerge.fresh).toEqual([]);
  });

  it('tracks scaling_memcache triad live during combat', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      mana: 20,
      hand: [
        { ...PLAYER_CARD_CATALOG.nginx_lb, instanceId: 'lb_1' },
        { ...PLAYER_CARD_CATALOG.redis, instanceId: 'rd_1' },
        { ...PLAYER_CARD_CATALOG.cdn, instanceId: 'cd_1' },
      ],
    };

    state = playCard(state, 'lb_1');
    expect(state.matchStats.hadMemcacheTriad).toBe(false);
    state = playCard(state, 'rd_1');
    expect(state.matchStats.hadMemcacheTriad).toBe(false);
    state = playCard(state, 'cd_1');
    expect(state.matchStats.hadMemcacheTriad).toBe(true);
    expect(evaluateNewAchievements(state, [])).toContain('scaling_memcache');
  });

  it('tracks thundering_herd_tamer when >=2 units survive AOE with zero deaths', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      phase: 'ENEMY_PLAY_REVEAL',
      boss: {
        ...state.boss,
        mana: 5,
        revealedCard: { ...BOSS_CARD_CATALOG.thundering_herd, instanceId: 'th_1' },
        hand: [{ ...BOSS_CARD_CATALOG.thundering_herd, instanceId: 'th_1' }],
      },
      board: [
        {
          instanceId: 'u1',
          templateId: 'nginx_lb',
          name: 'Nginx LB',
          owner: 'PLAYER',
          cost: 2,
          baseAtk: 2,
          baseDef: 6,
          atk: 2,
          def: 6,
          maxDef: 6,
          keyword: 'Taunt',
          shortHint: '分流',
          shield: 0,
          maxShield: 0,
          rebornUsed: false,
          hotfixed: false,
          canAttack: true,
          attacksLeft: 1,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
        {
          instanceId: 'u2',
          templateId: 'redis',
          name: 'Redis',
          owner: 'PLAYER',
          cost: 3,
          baseAtk: 4,
          baseDef: 5,
          atk: 4,
          def: 5,
          maxDef: 5,
          keyword: 'Shield',
          shortHint: '快取',
          shield: 1,
          maxShield: 1,
          rebornUsed: false,
          hotfixed: false,
          canAttack: true,
          attacksLeft: 1,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
      ],
    };

    const afterAoe = advanceEnemyPhase(state);
    expect(afterAoe.matchStats.survivedThunderingHerd).toBe(true);
    expect(evaluateNewAchievements(afterAoe, [])).toContain('thundering_herd_tamer');
  });

  it('tracks usedScaleUp, autoScaleTriggers, and debtDamageTaken through engine actions', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      turn: 4,
      mana: 3,
      board: [
        {
          instanceId: 'as1',
          templateId: 'auto_scaling',
          name: 'K8s Auto-Scaling',
          owner: 'PLAYER',
          cost: 5,
          baseAtk: 5,
          baseDef: 8,
          atk: 5,
          def: 8,
          maxDef: 8,
          keyword: 'Shield',
          shortHint: '擴容',
          shield: 1,
          maxShield: 1,
          rebornUsed: false,
          hotfixed: false,
          canAttack: true,
          attacksLeft: 1,
          silencedTurns: 0,
          hasAutoScaling: true,
        },
        {
          instanceId: 'rr1',
          templateId: 'read_replica',
          name: 'Read Replica',
          owner: 'PLAYER',
          cost: 3,
          baseAtk: 7,
          baseDef: 5,
          atk: 7,
          def: 5,
          maxDef: 5,
          keyword: 'Debt',
          shortHint: '複製延遲',
          shield: 0,
          maxShield: 0,
          rebornUsed: false,
          hotfixed: false,
          canAttack: true,
          attacksLeft: 1,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
      ],
    };

    state = applyHotfix(state, 'as1');
    expect(state.matchStats.usedScaleUp).toBe(true);

    state = startEndTurn(state);
    expect(state.matchStats.autoScaleTriggers).toBe(1);
    expect(state.matchStats.debtDamageTaken).toBe(3);
  });
});
