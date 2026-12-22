import { describe, expect, it } from 'vitest';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import {
  advanceEnemyPhase,
  createInitialState,
  isResilienceResonanceActive,
  isZeroDbResonanceActive,
  playCard,
  startEndTurn,
} from '../combatEngine';
import { BoardUnit, CardInstance, GameState } from '../../types/game';

function makeHandCard(templateId: string, instanceId: string): CardInstance {
  const def = PLAYER_CARD_CATALOG[templateId];
  return { ...def, instanceId };
}

function makePlayerUnit(
  templateId: string,
  instanceId: string,
  overrides: Partial<BoardUnit> = {}
): BoardUnit {
  const def = PLAYER_CARD_CATALOG[templateId];
  return {
    instanceId,
    templateId: def.templateId,
    name: def.name,
    owner: 'PLAYER',
    cost: def.cost,
    atk: def.atk,
    def: def.def,
    baseAtk: def.atk,
    baseDef: def.def,
    maxDef: def.def,
    keyword: def.keyword,
    shortHint: def.shortHint,
    shield: def.keyword === 'Shield' ? 1 : 0,
    maxShield: def.keyword === 'Shield' ? 1 : 0,
    rebornUsed: false,
    hotfixed: false,
    hasAutoScaling: Boolean(def.hasAutoScaling),
    canAttack: false,
    attacksLeft: 0,
    silencedTurns: 0,
    ...overrides,
  };
}

function makeEnemyUnit(
  instanceId: string,
  atk: number,
  def: number,
  shield = 0
): BoardUnit {
  return {
    instanceId,
    templateId: 'bot_crawler',
    name: 'Bot Crawler',
    owner: 'BOSS',
    cost: 2,
    atk,
    def,
    baseAtk: atk,
    baseDef: def,
    maxDef: def,
    shortHint: 'bot',
    shield,
    maxShield: shield,
    rebornUsed: false,
    hotfixed: false,
    hasAutoScaling: false,
    canAttack: true,
    attacksLeft: 1,
    silencedTurns: 0,
  };
}

describe('Deck Archetype tags', () => {
  it('tags all 24 requested cards accurately across ZERO_DB, EVENT_DRIVEN, and RESILIENCE', () => {
    const zeroDb = ['cdn', 'bloom_filter', 'redis', 'memcached', 'browser_cache', 'dns_resolver', 'topk_cache'];
    const eventDriven = ['kafka', 'rabbitmq', 'dlq_retry', 'backpressure', 'token_bucket', 'sliding_window_log', 'leaking_bucket', 'dag_transcoder'];
    const resilience = ['consistent_hashing', 'virtual_nodes', 'quorum_consensus', 'cassandra', 'multi_dc', 'heartbeat_mgr', 'zookeeper', 'sharded_mysql', 'google_spanner'];

    for (const id of zeroDb) {
      expect(PLAYER_CARD_CATALOG[id].archetype, id).toBe('ZERO_DB');
    }
    for (const id of eventDriven) {
      expect(PLAYER_CARD_CATALOG[id].archetype, id).toBe('EVENT_DRIVEN');
    }
    for (const id of resilience) {
      expect(PLAYER_CARD_CATALOG[id].archetype, id).toBe('RESILIENCE');
    }
  });
});

describe('Archetype Resonance Engine', () => {
  it('ZERO_DB reduces only the FIRST enemy attack per turn by 2 when >=2 ZERO_DB units all have shield', () => {
    const base = createInitialState(3, 1, true);
    const shielded = [
      makePlayerUnit('redis', 'p_r', { shield: 1, maxShield: 1 }),
      makePlayerUnit('cdn', 'p_c', { shield: 1, maxShield: 1 }),
    ];
    expect(isZeroDbResonanceActive(shielded)).toBe(true);
    // Disabled if any ZERO_DB node lost its shield
    expect(
      isZeroDbResonanceActive([
        shielded[0],
        makePlayerUnit('cdn', 'p_c2', { shield: 0, maxShield: 1 }),
      ])
    ).toBe(false);

    let state: GameState = {
      ...base,
      phase: 'ENEMY_ATTACK',
      sla: 50,
      maxSla: 50,
      board: shielded,
      boss: {
        ...base.boss,
        board: [
          makeEnemyUnit('e1', 5, 4),
          makeEnemyUnit('e2', 5, 4),
        ],
      },
      enemyAttackCursor: 0,
      zeroDbMitigatedThisTurn: false,
    };

    // First attack: 5 - 2 = 3 damage to SLA (Stage 3 bypasses without Taunt)
    state = advanceEnemyPhase(state);
    expect(state.sla).toBe(47);
    expect(state.zeroDbMitigatedThisTurn).toBe(true);
    expect(state.pendingEvents.some((e) => e.type === 'ARCHETYPE_RESONANCE')).toBe(true);

    // Second attack in same turn: full 5 damage (no mitigation)
    state = advanceEnemyPhase(state);
    expect(state.sla).toBe(42);
  });

  it('EVENT_DRIVEN triggers once per turn on the 3rd card played, drawing 1 and dealing 2 piercing damage', () => {
    const base = createInitialState(1, 2, true);
    let state: GameState = {
      ...base,
      mana: 20,
      maxMana: 20,
      hasEventDrivenCard: true,
      cardsPlayedThisTurn: 0,
      eventDrivenTriggeredThisTurn: false,
      deck: [
        makeHandCard('browser_cache', 'd1'),
        makeHandCard('stateless_web', 'd2'),
      ],
      hand: [
        makeHandCard('token_bucket', 'h1'),
        makeHandCard('browser_cache', 'h2'),
        makeHandCard('memcached', 'h3'),
        makeHandCard('dns_resolver', 'h4'),
      ],
      boss: {
        ...base.boss,
        board: [makeEnemyUnit('e1', 3, 5, 1)], // shielded enemy to confirm piercing!
      },
    };

    // 1st & 2nd cards do not trigger
    state = playCard(state, 'h1');
    expect(state.cardsPlayedThisTurn).toBe(1);
    expect(state.eventDrivenTriggeredThisTurn).toBe(false);
    state = playCard(state, 'h2');
    expect(state.cardsPlayedThisTurn).toBe(2);
    expect(state.eventDrivenTriggeredThisTurn).toBe(false);
    const handBefore3rd = state.hand.length;

    // 3rd card triggers EVENT_DRIVEN surge: +1 draw (net same hand size) & 2 piercing dmg (ignores shield!)
    state = playCard(state, 'h3');
    expect(state.cardsPlayedThisTurn).toBe(3);
    expect(state.eventDrivenTriggeredThisTurn).toBe(true);
    expect(state.activeArchetype).toBe('EVENT_DRIVEN');
    expect(state.hand.length).toBe(handBefore3rd);
    expect(state.boss.board[0]!.def).toBe(3); // 5 - 2 piercing
    expect(state.boss.board[0]!.shield).toBe(1); // shield bypassed!
    expect(state.battleLog.some((l) => l.resultText.includes('非同步削峰'))).toBe(true);

    // 4th card in same turn MUST NOT re-trigger
    const deckAfter3rd = state.deck.length;
    state = playCard(state, 'h4');
    expect(state.cardsPlayedThisTurn).toBe(4);
    expect(state.deck.length).toBe(deckAfter3rd);
    expect(state.boss.board[0]!.def).toBe(3);
  });

  it('RESILIENCE heals +2 SLA and buffs all living nodes +1 ATK on SLA damage, capped at 2 triggers per turn', () => {
    const base = createInitialState(3, 3, true);
    const resBoard = [
      makePlayerUnit('cassandra', 'r1'),
      makePlayerUnit('zookeeper', 'r2'),
    ];
    expect(isResilienceResonanceActive(resBoard)).toBe(true);

    let state: GameState = {
      ...base,
      phase: 'ENEMY_ATTACK',
      sla: 40,
      maxSla: 50,
      board: resBoard,
      resilienceTriggersThisTurn: 0,
      boss: {
        ...base.boss,
        board: [
          makeEnemyUnit('e1', 5, 4),
          makeEnemyUnit('e2', 5, 4),
          makeEnemyUnit('e3', 5, 4),
        ],
      },
      enemyAttackCursor: 0,
    };

    // Hit 1: hits zookeeper (Taunt) -> wait, use non-Taunt RESILIENCE nodes so SLA takes direct damage!
    state = {
      ...state,
      board: [
        makePlayerUnit('cassandra', 'r1'),
        makePlayerUnit('sharded_mysql', 'r2'),
      ],
    };
    const atk1Start = state.board[0]!.atk;

    // 1st SLA hit: -5 + 2 = -3 net (40 -> 37), ATK +1
    state = advanceEnemyPhase(state);
    expect(state.sla).toBe(37);
    expect(state.board[0]!.atk).toBe(atk1Start + 1);
    expect(state.resilienceTriggersThisTurn).toBe(1);

    // 2nd SLA hit: -5 + 2 = -3 net (37 -> 34), ATK +1
    state = advanceEnemyPhase(state);
    expect(state.sla).toBe(34);
    expect(state.board[0]!.atk).toBe(atk1Start + 2);
    expect(state.resilienceTriggersThisTurn).toBe(2);

    // 3rd SLA hit in same turn: capped! Full -5 (34 -> 29), ATK unchanged
    state = advanceEnemyPhase(state);
    expect(state.sla).toBe(29);
    expect(state.board[0]!.atk).toBe(atk1Start + 2);
    expect(state.resilienceTriggersThisTurn).toBe(2);

    // Verify battleLog captured RESILIENCE resonance
    expect(state.battleLog.some((l) => l.resultText.includes('高可用多活'))).toBe(true);

    // Also verify Debt triggers RESILIENCE cleanly via startEndTurn
    let debtState: GameState = {
      ...createInitialState(1, 9, true),
      sla: 40,
      maxSla: 50,
      board: [
        makePlayerUnit('cassandra', 'r1'),
        makePlayerUnit('sharded_mysql', 'r2'),
        makePlayerUnit('read_replica', 'rd'),
      ],
      resilienceTriggersThisTurn: 0,
    };
    debtState = startEndTurn(debtState);
    // Debt deals 3, RESILIENCE heals 2 => 39 net
    expect(debtState.sla).toBe(39);
    expect(debtState.resilienceTriggersThisTurn).toBe(1);
  });
});
