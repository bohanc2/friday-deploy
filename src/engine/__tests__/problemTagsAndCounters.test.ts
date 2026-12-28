import { describe, expect, it } from 'vitest';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  STARTER_OWNED_CARD_IDS,
  getCardTierRarity,
} from '../../data/cards';
import {
  ALL_PROBLEM_TAGS,
  BOSS_CARD_PROBLEM_TAGS,
  PLAYER_CARD_PROBLEM_TAGS,
  createEmptyThreatTagStats,
  getCardSolvesTags,
  getCardThreatTags,
  isHardIncidentCard,
} from '../../data/problemTags';
import {
  advanceEnemyPhase,
  applyManualHotfix,
  createChaosReversalState,
  createInitialState,
  executeUnitAttack,
  playCard,
  previewCombat,
  resolveFullEnemyTurn,
  startEndTurn,
} from '../combatEngine';
import {
  canUseManualHotfix,
  getRecommendedCounterCards,
  getTopThreatTags,
  upsertHardIncident,
} from '../problemCounters';
import { BoardUnit, CardInstance, GameState } from '../../types/game';

function makeBoardUnit(
  templateId: string,
  owner: 'PLAYER' | 'BOSS',
  instanceId: string,
  overrides: Partial<BoardUnit> = {}
): BoardUnit {
  const catalog = owner === 'PLAYER' ? PLAYER_CARD_CATALOG : BOSS_CARD_CATALOG;
  const def = catalog[templateId];
  if (!def) throw new Error(`Missing card template: ${templateId}`);
  return {
    instanceId,
    templateId: def.templateId,
    name: def.name,
    owner,
    cost: def.cost,
    baseAtk: def.atk,
    baseDef: def.def,
    atk: def.atk,
    def: def.def,
    maxDef: def.def,
    keyword: def.keyword,
    shortHint: def.shortHint,
    shield: 0,
    maxShield: 0,
    rebornUsed: false,
    hotfixed: false,
    canAttack: owner === 'PLAYER',
    attacksLeft: owner === 'PLAYER' ? 1 : 0,
    silencedTurns: 0,
    hasAutoScaling: Boolean(def.hasAutoScaling),
    isDying: false,
    solvesTags: owner === 'PLAYER' ? getCardSolvesTags(def.templateId) : undefined,
    solvesReason: owner === 'PLAYER' ? def.solvesReason : undefined,
    threatTags: owner === 'BOSS' ? getCardThreatTags(def.templateId) : undefined,
    hardCounterRequired: owner === 'BOSS' ? isHardIncidentCard(def.templateId) : false,
    ...overrides,
  };
}

function makeCard(
  templateId: string,
  owner: 'PLAYER' | 'BOSS',
  instanceId: string
): CardInstance {
  const def = (owner === 'PLAYER' ? PLAYER_CARD_CATALOG : BOSS_CARD_CATALOG)[templateId];
  return { ...def, instanceId };
}

function makeCombatState(overrides: Partial<GameState> = {}): GameState {
  const base = createInitialState(4, 12345, true);
  return {
    ...base,
    screen: 'COMBAT',
    phase: 'PLAYER_TURN',
    archChainEnabled: false,
    mana: 10,
    maxMana: 10,
    sla: 50,
    maxSla: 50,
    board: [null, null, null, null, null],
    boss: {
      ...base.boss,
      hp: 60,
      maxHp: 60,
      board: [null, null, null, null, null],
    },
    activeHardIncidents: [],
    manualHotfixUsedThisTurn: false,
    countersTriggeredCount: 0,
    topThreatTagsTaken: createEmptyThreatTagStats(),
    ...overrides,
  };
}

describe('Problem Tags Data Coverage & Refinements', () => {
  it('maps all 57 player cards and all 22 boss cards with exact refinements and >= 2 BASIC/PLUS per tag', () => {
    const playerIds = Object.keys(PLAYER_CARD_CATALOG);
    const bossIds = Object.keys(BOSS_CARD_CATALOG);
    expect(playerIds.length).toBe(57);
    expect(bossIds.length).toBe(22);

    const cjk = /[\u4e00-\u9fff]/;
    for (const id of playerIds) {
      const info = PLAYER_CARD_PROBLEM_TAGS[id];
      expect(info, `Missing solvesTags for player card ${id}`).toBeDefined();
      expect(info.tags.length).toBeGreaterThanOrEqual(1);
      expect(info.tags.length).toBeLessThanOrEqual(2);
      expect(info.reason.en.trim().length).toBeGreaterThan(0);
      expect(info.reason.en, `CJK in solvesReason.en for ${id}`).not.toMatch(cjk);
      expect(info.reason.zhTW.trim().length).toBeGreaterThan(0);
    }

    for (const id of bossIds) {
      const info = BOSS_CARD_PROBLEM_TAGS[id];
      expect(info, `Missing threatTags for boss card ${id}`).toBeDefined();
      expect(info.tags.length).toBeGreaterThanOrEqual(1);
    }

    // Confirmed refinements
    expect(PLAYER_CARD_PROBLEM_TAGS.fanout_write.tags).toEqual(['HOT_READ']);
    expect(PLAYER_CARD_PROBLEM_TAGS.merkle_tree.tags).toEqual(['WRITE_SCALE', 'DIST_FAULT']);
    expect(PLAYER_CARD_PROBLEM_TAGS.api_contract.tags).toEqual(['EDGE_ABUSE']);

    // Accessibility floor: every ProblemTag has at least 2 BASIC or PLUS player cards
    for (const tag of ALL_PROBLEM_TAGS) {
      const affordable = playerIds.filter((id) => {
        const rarity = getCardTierRarity(id);
        return (
          (rarity === 'BASIC' || rarity === 'PLUS') &&
          getCardSolvesTags(id).includes(tag)
        );
      });
      expect(affordable.length, `${tag} must have >= 2 BASIC/PLUS counters`).toBeGreaterThanOrEqual(2);
    }

    // WRITE_SCALE intentionally has 0 starter-owned cards; other 5 tags have >= 1 starter
    for (const tag of ALL_PROBLEM_TAGS) {
      const starterHits = STARTER_OWNED_CARD_IDS.filter((id) =>
        getCardSolvesTags(id).includes(tag)
      );
      if (tag === 'WRITE_SCALE') {
        expect(starterHits.length).toBe(0);
      } else {
        expect(starterHits.length, `${tag} starter coverage`).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('Soft Counter Bonus & Non-Counter Formulas', () => {
  it('applies 1.5x ceil damage and -30% ceil counter damage (min 1) on counter hit', () => {
    // Redis (3/4, HOT_READ) vs Celebrity Hotkey (5/3, HOT_READ)
    const redis = makeBoardUnit('redis', 'PLAYER', 'p1', { atk: 3, def: 10, maxDef: 10 });
    const hotkey = makeBoardUnit('celebrity_hotkey', 'BOSS', 'b1', { atk: 5, def: 10, maxDef: 10 });
    const state = makeCombatState({
      board: [redis, null, null, null, null],
      boss: { ...makeCombatState().boss, board: [hotkey, null, null, null, null] },
    });

    const prev = previewCombat(redis, hotkey, state.board, state);
    expect(prev.isCounter).toBe(true);
    expect(prev.matchedTags).toEqual(['HOT_READ']);
    // ceil(3 * 1.5) = 5
    expect(prev.defenderDamageTaken).toBe(5);
    // ceil(5 * 0.7) = 4
    expect(prev.attackerDamageTaken).toBe(4);

    const after = executeUnitAttack(state, 'p1', 'b1');
    expect(after.boss.board[0]?.def).toBe(5);
    expect(after.board[0]?.def).toBe(6);
    expect(after.countersTriggeredCount).toBe(1);
  });

  it('keeps base formulas untouched on non-counter attacks', () => {
    // Redis (HOT_READ) vs Bot Crawler (EDGE_ABUSE) -> no match
    const redis = makeBoardUnit('redis', 'PLAYER', 'p1', { atk: 3, def: 10, maxDef: 10 });
    const bot = makeBoardUnit('bot_crawler', 'BOSS', 'b1', { atk: 4, def: 10, maxDef: 10 });
    const state = makeCombatState({
      board: [redis, null, null, null, null],
      boss: { ...makeCombatState().boss, board: [bot, null, null, null, null] },
    });

    const prev = previewCombat(redis, bot, state.board, state);
    expect(prev.isCounter).toBe(false);
    expect(prev.defenderDamageTaken).toBe(3);
    expect(prev.attackerDamageTaken).toBe(4);
  });
});

describe('Hard Incident Locks, Deduplication & Manual Hotfix', () => {
  it('caps non-counter damage at 1 on spider_trap and clock_skew, and clears + rewards on counter', () => {
    const redis = makeBoardUnit('redis', 'PLAYER', 'p1', { atk: 6, def: 10, maxDef: 10 });
    const trap = makeBoardUnit('spider_trap', 'BOSS', 't1', { atk: 4, def: 6, maxDef: 6 });
    const state = makeCombatState({
      board: [redis, null, null, null, null],
      deck: [makeCard('memcached', 'PLAYER', 'd1')],
      boss: { ...makeCombatState().boss, board: [trap, null, null, null, null] },
    });

    // Non-counter capped at 1
    const lockPrev = previewCombat(redis, trap, state.board, state);
    expect(lockPrev.requiresHardCounter).toBe(true);
    expect(lockPrev.defenderDamageTaken).toBe(1);

    const lockedAfter = executeUnitAttack(state, 'p1', 't1');
    expect(lockedAfter.boss.board[0]?.def).toBe(5);

    // Counter via EDGE_ABUSE strategy (fixed_window) immediately clears trap + draws 1 card
    const withSpell = makeCombatState({
      hand: [makeCard('fixed_window', 'PLAYER', 'h1')],
      deck: [makeCard('memcached', 'PLAYER', 'd1')],
      boss: { ...makeCombatState().boss, board: [trap, null, null, null, null] },
    });
    const cleared = playCard(withSpell, 'h1');
    expect(cleared.boss.board[0]?.isDying).toBe(true);
    expect(cleared.hand.some((c) => c.templateId === 'memcached')).toBe(true);
    expect(cleared.countersTriggeredCount).toBeGreaterThanOrEqual(1);

    // Clock skew restores debuffed player ATK when cleared by DIST_FAULT / WRITE_SCALE
    const debuffed = makeBoardUnit('redis', 'PLAYER', 'p2', { atk: 1, baseAtk: 3, def: 5, maxDef: 5 });
    const skew = makeBoardUnit('clock_skew', 'BOSS', 's1', { atk: 4, def: 4, maxDef: 4 });
    const skewState = makeCombatState({
      board: [debuffed, null, null, null, null],
      hand: [makeCard('heartbeat_mgr', 'PLAYER', 'h2')],
      boss: { ...makeCombatState().boss, board: [skew, null, null, null, null] },
    });
    const synced = playCard(skewState, 'h2');
    expect(synced.boss.board[0]?.isDying).toBe(true);
    expect(synced.board[0]?.atk).toBe(3);
  });

  it('deduplicates activeHardIncidents (max 1 per templateId) and clears via matching strategy or attack', () => {
    const first = upsertHardIncident([], 'network_partition', 1);
    expect(first.refreshed).toBe(false);
    expect(first.list.length).toBe(1);

    const second = upsertHardIncident(first.list, 'network_partition', 3);
    expect(second.refreshed).toBe(true);
    expect(second.list.length).toBe(1);
    expect(second.list[0].createdTurn).toBe(3);

    // While network_partition is active, non-DIST_FAULT unit attacks against Boss are capped at 1
    const redis = makeBoardUnit('redis', 'PLAYER', 'p1', { atk: 8, def: 6, maxDef: 6 });
    const partState = makeCombatState({
      board: [redis, null, null, null, null],
      activeHardIncidents: second.list,
    });
    const bossPrev = previewCombat(redis, 'BOSS', partState.board, partState);
    expect(bossPrev.hardIncidentLocked).toBe(true);
    expect(bossPrev.defenderDamageTaken).toBe(1);

    // DIST_FAULT strategy (heartbeat_mgr) clears partition immediately
    const withHeal = {
      ...partState,
      hand: [makeCard('heartbeat_mgr', 'PLAYER', 'hb1')],
      board: [{ ...redis, silencedTurns: 1, canAttack: false, attacksLeft: 1 }, null, null, null, null],
    };
    const cured = playCard(withHeal, 'hb1');
    expect(cured.activeHardIncidents.length).toBe(0);
    expect(cured.board[0]?.silencedTurns).toBe(0);

    // Thundering herd cleared by HOT_READ attack shatters enemy shield + refunds +1 Budget
    const herdState = makeCombatState({
      mana: 4,
      board: [redis, null, null, null, null],
      activeHardIncidents: [
        { templateId: 'thundering_herd', threatTags: ['TRAFFIC_SPIKE', 'HOT_READ'], createdTurn: 2 },
      ],
      boss: {
        ...makeCombatState().boss,
        board: [
          makeBoardUnit('single_server_spike', 'BOSS', 'e1', { shield: 2, maxShield: 2 }),
          null,
          null,
          null,
          null,
        ],
      },
    });
    const herdCleared = executeUnitAttack(herdState, 'p1', 'e1');
    expect(herdCleared.activeHardIncidents.length).toBe(0);
    expect(herdCleared.mana).toBe(5);
    expect(herdCleared.boss.board[0]?.shield).toBe(0);
  });

  it('enforces Manual Hotfix cost/safety guards, fixed-slot null removal, and spell-first priority', () => {
    const trap = makeBoardUnit('spider_trap', 'BOSS', 't1');
    const skew = makeBoardUnit('clock_skew', 'BOSS', 's1');
    // Slot 0 = null, Slot 1 = trap, Slot 2 = normal minion, Slot 3 = skew
    const normal = makeBoardUnit('bot_crawler', 'BOSS', 'b1');
    const state = makeCombatState({
      mana: 4,
      sla: 20,
      activeHardIncidents: [
        { templateId: 'network_partition', threatTags: ['DIST_FAULT'], createdTurn: 2 },
      ],
      boss: {
        ...makeCombatState().boss,
        board: [null, trap, normal, skew, null],
      },
    });

    // Priority: spell incident first!
    const avail1 = canUseManualHotfix(state);
    expect(avail1.allowed).toBe(true);
    expect(avail1.costMode).toBe('BUDGET');
    expect(avail1.targets[0].kind).toBe('SPELL');
    expect(avail1.targets[0].templateId).toBe('network_partition');

    const afterSpell = applyManualHotfix(state);
    expect(afterSpell.mana).toBe(1);
    expect(afterSpell.activeHardIncidents.length).toBe(0);
    expect(afterSpell.manualHotfixUsedThisTurn).toBe(true);
    // Cannot use twice same turn
    expect(canUseManualHotfix(afterSpell).allowed).toBe(false);

    // Next turn with mana < 3 and sla > 5 -> SLA mode; clearing slot 1 preserves slot 2 & 3 positions
    const slaState = {
      ...afterSpell,
      mana: 2,
      sla: 6,
      manualHotfixUsedThisTurn: false,
    };
    const availSla = canUseManualHotfix(slaState);
    expect(availSla.allowed).toBe(true);
    expect(availSla.costMode).toBe('SLA');
    const afterTrap = applyManualHotfix(slaState, 't1');
    expect(afterTrap.sla).toBe(1);
    expect(afterTrap.boss.board[1]).toBeNull();
    expect(afterTrap.boss.board[2]?.instanceId).toBe('b1');
    expect(afterTrap.boss.board[3]?.instanceId).toBe('s1');

    // Suicide guard: mana < 3 AND sla <= 5 -> strictly disabled
    const unsafeState = { ...afterSpell, mana: 2, sla: 5, manualHotfixUsedThisTurn: false };
    expect(canUseManualHotfix(unsafeState).allowed).toBe(false);
    expect(canUseManualHotfix(unsafeState).reason).toBe('INSUFFICIENT_RESOURCES');
  });

  it('tracks topThreatTagsTaken, recommends affordable counters, and keeps CHAOS_REVERSAL safe', () => {
    const bot = makeBoardUnit('bot_crawler', 'BOSS', 'b1', {
      atk: 4,
      canAttack: true,
      attacksLeft: 1,
    });
    const state = makeCombatState({
      stage: 4,
      boss: { ...makeCombatState().boss, board: [bot, null, null, null, null] },
    });
    const afterEnemy = advanceEnemyPhase({
      ...state,
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
    });
    expect(afterEnemy.topThreatTagsTaken.EDGE_ABUSE).toBe(4);
    const top = getTopThreatTags(afterEnemy.topThreatTagsTaken, 2);
    expect(top[0]).toEqual({ tag: 'EDGE_ABUSE', damage: 4 });

    const recs = getRecommendedCounterCards(
      ['EDGE_ABUSE'],
      PLAYER_CARD_CATALOG,
      { fixed_window: 2, token_bucket: 1 },
      3
    );
    expect(recs.length).toBeGreaterThanOrEqual(2);
    expect(recs[0].solvesTags).toContain('EDGE_ABUSE');

    // CHAOS_REVERSAL: Manual Hotfix disabled, hard incident spells/minions do not deadlock AI turn
    const chaos = createChaosReversalState(9, 999);
    expect(canUseManualHotfix(chaos).allowed).toBe(false);
    expect(canUseManualHotfix(chaos).reason).toBe('CHAOS_MODE');

    const withTrapChaos: GameState = {
      ...chaos,
      mana: 10,
      hand: [
        makeCard('spider_trap', 'BOSS', 'ct1'),
        makeCard('network_partition', 'BOSS', 'cp1'),
      ],
    };
    const afterTrapPlay = playCard(withTrapChaos, 'ct1', 0);
    const afterPartPlay = playCard(afterTrapPlay, 'cp1');
    const resolved = resolveFullEnemyTurn(startEndTurn(afterPartPlay));
    expect(['PLAYER_TURN', 'GAME_OVER']).toContain(resolved.phase);
  });
});
