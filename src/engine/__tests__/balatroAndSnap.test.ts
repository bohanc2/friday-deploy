import { describe, expect, it } from 'vitest';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import {
  TEMPLATE_ARCH_TIER,
  computeArchitectureChain,
  getArchTierBadge,
  getChainMultiplier,
  getUnitChainAttackInfo,
} from '../architectureChain';
import {
  canSignSlaPledge,
  createInitialState,
  executeUnitAttack,
  previewCombat,
  signSlaPledge,
  startEndTurn,
} from '../combatEngine';
import { BoardUnit, GAME_CONFIG } from '../../types/game';
import {
  getDefaultProgress,
  getTrophyCount,
  recordBattleOutcome,
} from '../../utils/progress';

function makeUnit(
  instanceId: string,
  templateId: string,
  atk: number,
  def: number,
  owner: 'PLAYER' | 'BOSS' = 'PLAYER'
): BoardUnit {
  return {
    instanceId,
    templateId,
    name: templateId,
    owner,
    cost: 2,
    baseAtk: atk,
    baseDef: def,
    atk,
    def,
    maxDef: def,
    shortHint: 'test',
    shield: 0,
    maxShield: 0,
    rebornUsed: false,
    hotfixed: false,
    canAttack: true,
    attacksLeft: 1,
    silencedTurns: 0,
    hasAutoScaling: false,
    isDying: false,
  };
}

describe('Balatro Architecture Chain & Marvel Snap 99.999% SLA Mechanics', () => {
  it('registers every single player Node card (kind: MINION) in Tier 1..5 architecture chain map', () => {
    const minionCards = Object.values(PLAYER_CARD_CATALOG).filter(
      (c) => c.kind === 'MINION'
    );
    expect(minionCards.length).toBeGreaterThanOrEqual(25);
    for (const card of minionCards) {
      const tier = TEMPLATE_ARCH_TIER[card.templateId];
      expect(
        tier,
        `Node card "${card.templateId}" (${card.name}) is missing from TEMPLATE_ARCH_TIER`
      ).toBeDefined();
      expect(tier).toBeGreaterThanOrEqual(1);
      expect(tier).toBeLessThanOrEqual(5);
      const badge = getArchTierBadge(card.templateId);
      expect(badge).not.toBeNull();
      expect(badge!.label).toMatch(/^T[1-5] (Edge|LB|Cache|Queue|DB)$/);
    }

    // Single card on board MUST light up its tier in computeArchitectureChain with x1.0
    const single = computeArchitectureChain([makeUnit('lb_only', 'nginx_lb', 2, 6)]);
    expect(single.length).toBe(1);
    expect(single.tiers).toEqual([2]);
    expect(single.multiplier).toBe(1.0);
  });

  it('computes 2-5 ascending LIS architecture chains and exact multipliers', () => {
    expect(getChainMultiplier(1)).toBe(1.0);
    expect(getChainMultiplier(2)).toBe(1.2);
    expect(getChainMultiplier(3)).toBe(1.5);
    expect(getChainMultiplier(4)).toBe(2.0);
    expect(getChainMultiplier(5)).toBe(2.5);

    // Full 5-tier request flow: CDN (1) -> Nginx (2) -> Redis (3) -> Kafka (4) -> Sharded DB (5)
    const fullBoard = [
      makeUnit('u1', 'cdn', 4, 7),
      makeUnit('u2', 'nginx_lb', 2, 6),
      makeUnit('u3', 'redis', 4, 5),
      makeUnit('u4', 'kafka', 4, 5),
      makeUnit('u5', 'sharded_mysql', 8, 9),
    ];
    const chain5 = computeArchitectureChain(fullBoard);
    expect(chain5.length).toBe(5);
    expect(chain5.multiplier).toBe(2.5);
    expect(chain5.isComplete).toBe(true);
    expect(chain5.tiers).toEqual([1, 2, 3, 4, 5]);

    // Non-adjacent LIS: Edge (1) -> DB (5) -> LB (2) -> Cache (3) -> Queue (4) => best LIS is 4 (1->2->3->4)
    const interleaved = [
      makeUnit('a1', 'cdn', 4, 7),
      makeUnit('a2', 'postgres_sql', 4, 6),
      makeUnit('a3', 'nginx_lb', 2, 6),
      makeUnit('a4', 'redis', 4, 5),
      makeUnit('a5', 'kafka', 4, 5),
    ];
    const chain4 = computeArchitectureChain(interleaved);
    expect(chain4.length).toBe(4);
    expect(chain4.multiplier).toBe(2.0);
    expect(chain4.unitIds).toEqual(['a1', 'a3', 'a4', 'a5']);
    // Unit outside the chain (postgres_sql) gets x1.0
    expect(getUnitChainAttackInfo(interleaved, interleaved[1]).multiplier).toBe(1.0);
    expect(getUnitChainAttackInfo(interleaved, interleaved[1]).damage).toBe(4);
  });

  it('applies rounded chain multipliers consistently in previewCombat and executeUnitAttack', () => {
    const board = [
      makeUnit('u1', 'cdn', 5, 7), // Tier 1
      makeUnit('u2', 'nginx_lb', 3, 6), // Tier 2
      makeUnit('u3', 'redis', 5, 5), // Tier 3 -> 3-chain x1.5 => Math.round(5*1.5) = 8
    ];
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      board,
      boss: { ...state.boss, hp: 50, board: [] },
    };

    const preview = previewCombat(board[2], 'BOSS', state.board);
    expect(preview.chainMultiplier).toBe(1.5);
    expect(preview.defenderDamageTaken).toBe(8);

    const afterAtk = executeUnitAttack(state, 'u3', 'BOSS');
    expect(afterAtk.boss.hp).toBe(42);
    expect(
      afterAtk.battleLog.some((l) => l.resultText.includes('架構鏈 ×1.5'))
    ).toBe(true);
  });

  it('enforces Turn 3+ unlock, single-use, Circuit Breaker lockout, and Boss +1 ATK fallback on SLA pledge', () => {
    let state = createInitialState(1, 42, true);
    expect(canSignSlaPledge(state)).toBe(false);

    // Unlock on Turn 3
    state = { ...state, turn: GAME_CONFIG.SLA_SNAP_UNLOCK_TURN };
    expect(canSignSlaPledge(state)).toBe(true);

    // Case A: Signed before Circuit Breaker -> disables future Circuit Breaker protection!
    let pledged = signSlaPledge(state);
    expect(pledged.slaPledgeSigned).toBe(true);
    expect(pledged.slaPledgeBossBuffed).toBe(false);
    expect(canSignSlaPledge(pledged)).toBe(false); // once per match

    // Drop SLA below 15 via Debt at end of turn -> Circuit Breaker MUST NOT trigger
    pledged = {
      ...pledged,
      sla: 14,
      circuitBreakerTriggered: false,
      board: [
        { ...makeUnit('rr', 'read_replica', 4, 2), keyword: 'Debt' },
      ],
    };
    const afterDebt = startEndTurn(pledged);
    expect(afterDebt.circuitBreakerTriggered).toBe(false);
    expect(afterDebt.sla).toBe(11); // 14 - 3 debt

    // Case B: Signed AFTER Circuit Breaker already fired -> Boss units gain +1 ATK
    const postCb = {
      ...state,
      circuitBreakerTriggered: true,
      boss: {
        ...state.boss,
        board: [makeUnit('e1', 'bot_crawler', 2, 2, 'BOSS')],
      },
    };
    const pledgedLate = signSlaPledge(postCb);
    expect(pledgedLate.slaPledgeSigned).toBe(true);
    expect(pledgedLate.slaPledgeBossBuffed).toBe(true);
    expect(pledgedLate.boss.board[0]!.atk).toBe(3);
  });

  it('tracks first-time 99.999% SLA bonus (+30), deduplication, and defeat penalty (-60 clamped to 0)', () => {
    // Normal clear first: +30 trophies
    let p = getDefaultProgress();
    let res = recordBattleOutcome(p, 1, 'VICTORY', false);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(30);
    expect(res.trophyChange).toBe(30);
    expect(res.earnedFiveNinesBadge).toBe(false);

    // Replay Stage 1 with 99.999% SLA signed: earns +30 bonus & badge!
    res = recordBattleOutcome(p, 1, 'VICTORY', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(60);
    expect(res.trophyChange).toBe(30);
    expect(res.earnedFiveNinesBadge).toBe(true);
    expect(p.fiveNinesStages).toContain(1);

    // Replaying again after earning the 99.999% badge gives ZERO duplicate trophies
    res = recordBattleOutcome(p, 1, 'VICTORY', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(60);
    expect(res.trophyChange).toBe(0);

    // Fresh Stage 2 clear WITH SLA signed gives full double +60 trophies at once!
    res = recordBattleOutcome(p, 2, 'VICTORY', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(120);
    expect(res.trophyChange).toBe(60);
    expect(p.fiveNinesStages).toEqual([1, 2]);

    // Defeat with SLA signed deducts 60 trophies
    res = recordBattleOutcome(p, 3, 'DEFEAT', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(60);
    expect(res.trophyChange).toBe(-60);

    // Another defeat clamps cleanly at 0 (never negative)
    res = recordBattleOutcome(p, 3, 'DEFEAT', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(0);
    expect(res.trophyChange).toBe(-60);

    res = recordBattleOutcome(p, 3, 'DEFEAT', true);
    p = res.progress;
    expect(getTrophyCount(p)).toBe(0);
    expect(res.trophyChange).toBe(0);
  });
});
