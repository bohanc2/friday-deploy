import { describe, expect, it } from 'vitest';
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_MAP,
  evaluateDeckArchetypes,
  getArchetypesForCard,
} from '../../data/archetypes';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import { BoardUnit, CardInstance, GameState } from '../../types/game';
import {
  advanceEnemyPhase,
  applyHotfix,
  createChaosReversalState,
  createInitialState,
  executeUnitAttack,
  playCard,
} from '../combatEngine';

function makeHandCard(templateId: string, instanceId: string): CardInstance {
  const def = PLAYER_CARD_CATALOG[templateId];
  return { ...def, instanceId };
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

function padTo20(core: string[]): string[] {
  const out = [...core];
  const filler = 'dns_resolver';
  while (out.length < 20) out.push(filler);
  return out;
}

describe('5 Realistic Archetypes — Full 5-Card Set System', () => {
  it('validates all 5 archetypes exist in PLAYER_CARD_CATALOG with exact rarity weights (3, 4, 6, 7, 8)', () => {
    expect(ARCHETYPE_DEFS.length).toBe(5);
    expect(ARCHETYPE_MAP.EDGE_CACHE.weight).toBe(3);
    expect(ARCHETYPE_MAP.ASYNC_PEAK.weight).toBe(4);
    expect(ARCHETYPE_MAP.CLOUD_NATIVE.weight).toBe(6);
    expect(ARCHETYPE_MAP.MULTI_DC_HA.weight).toBe(7);
    expect(ARCHETYPE_MAP.SHARDED_STORAGE.weight).toBe(8);

    for (const def of ARCHETYPE_DEFS) {
      expect(def.cards.length).toBe(5);
      for (const id of def.cards) {
        expect(PLAYER_CARD_CATALOG[id], `Missing card ${id} in ${def.id}`).toBeTruthy();
      }
    }
  });

  it('requires ALL 5 unique cards (4/5 does NOT activate), supports overlapping cards, caps active sets at 2, and disables in CHAOS_REVERSAL', () => {
    // 4/5 of EDGE_CACHE -> NOT active
    const fourOfFive = padTo20(['browser_cache', 'nginx_lb', 'memcached', 'redis']);
    const eval4 = evaluateDeckArchetypes(fourOfFive);
    expect(eval4.activeIds).toEqual([]);
    const edgeEntry = eval4.entries.find((e) => e.def.id === 'EDGE_CACHE')!;
    expect(edgeEntry.count).toBe(4);
    expect(edgeEntry.missingInDeck).toEqual(['cdn']);
    expect(edgeEntry.isActive).toBe(false);

    // Overlapping cards: nginx_lb belongs to EDGE_CACHE & CLOUD_NATIVE; redis belongs to EDGE_CACHE & SHARDED_STORAGE
    expect(getArchetypesForCard('nginx_lb').sort()).toEqual([
      'CLOUD_NATIVE',
      'EDGE_CACHE',
    ]);
    expect(getArchetypesForCard('redis').sort()).toEqual([
      'EDGE_CACHE',
      'SHARDED_STORAGE',
    ]);

    // Deck holding 3 complete sets (EDGE_CACHE weight 3, ASYNC_PEAK weight 4, CLOUD_NATIVE weight 6)
    // Shared nginx_lb means 5 + 5 + 4 = 14 unique cards fits cleanly in 20!
    const threeSetsDeck = padTo20([
      ...ARCHETYPE_MAP.EDGE_CACHE.cards,
      ...ARCHETYPE_MAP.ASYNC_PEAK.cards,
      'stateless_web',
      'k8s_hpa',
      'auto_scaling',
      'envoy_proxy', // nginx_lb already included!
    ]);
    const eval3 = evaluateDeckArchetypes(threeSetsDeck);
    expect(eval3.completeIds.length).toBe(3);
    // Capped strictly at 2 highest-weight archetypes: CLOUD_NATIVE (6) & ASYNC_PEAK (4)
    expect(eval3.activeIds).toEqual(['CLOUD_NATIVE', 'ASYNC_PEAK']);

    // CHAOS_REVERSAL strictly disables player archetypes
    const chaosState = createChaosReversalState(8, 42);
    expect(chaosState.activeArchetypes).toEqual([]);
    expect(evaluateDeckArchetypes(threeSetsDeck, 'CHAOS_REVERSAL').activeIds).toEqual([]);
  });

  it('EDGE_CACHE grants +3 Shield on first deployed node and reduces first enemy attack per turn by 2', () => {
    const deck = padTo20([...ARCHETYPE_MAP.EDGE_CACHE.cards]);
    let st: GameState = {
      ...createInitialState(3, 1, true, deck),
      mana: 10,
      maxMana: 10,
      hand: [
        makeHandCard('stateless_web', 'h1'),
        makeHandCard('stateless_web', 'h2'),
      ],
      board: [null, null, null, null, null],
    };
    expect(st.activeArchetypes).toEqual(['EDGE_CACHE']);

    // First deployed node gets +3 shield
    st = playCard(st, 'h1', 0);
    expect(st.board[0]?.shield).toBe(3);
    expect(st.edgeCacheFirstShieldUsed).toBe(true);

    // Second deployed node does NOT get +3 shield
    st = playCard(st, 'h2', 1);
    expect(st.board[1]?.shield).toBe(0);

    // Enemy attacks: 1st hit 5-2=3, 2nd hit full 5
    st = {
      ...st,
      phase: 'ENEMY_ATTACK',
      sla: 50,
      maxSla: 50,
      enemyAttackCursor: 0,
      zeroDbMitigatedThisTurn: false,
      boss: {
        ...st.boss,
        board: [
          makeEnemyUnit('e1', 5, 4),
          makeEnemyUnit('e2', 5, 4),
          null,
          null,
          null,
        ],
      },
    };
    st = advanceEnemyPhase(st);
    expect(st.sla).toBe(47);
    st = advanceEnemyPhase(st);
    expect(st.sla).toBe(42);
  });

  it('ASYNC_PEAK reduces enemy AOE damage by 2 and draws +1 card on first Strategy played each turn', () => {
    const deck = padTo20([...ARCHETYPE_MAP.ASYNC_PEAK.cards]);
    let st: GameState = {
      ...createInitialState(3, 2, true, deck),
      mana: 10,
      maxMana: 10,
      deck: [makeHandCard('dns_resolver', 'd1'), makeHandCard('dns_resolver', 'd2')],
      hand: [
        makeHandCard('k8s_hpa', 's1'),
        makeHandCard('k8s_hpa', 's2'),
      ],
      board: [null, null, null, null, null],
    };
    expect(st.activeArchetypes).toEqual(['ASYNC_PEAK']);

    // First Strategy draws +1 card (hand size stays 2: -1 played +1 bonus draw)
    st = playCard(st, 's1');
    expect(st.asyncPeakSpellDrawUsedThisTurn).toBe(true);
    expect(st.hand.length).toBe(2);

    // Second Strategy same turn does NOT trigger extra draw
    st = playCard(st, 's2');
    expect(st.hand.length).toBe(1);

    // Enemy AOE (value 4) reduced by 2 => 2 dmg!
    const aoeCard = {
      templateId: 'node_crash_rehash',
      name: 'Node Rehashing',
      kind: 'SPELL' as const,
      faction: 'BOSS' as const,
      cost: 3,
      atk: 0,
      def: 0,
      shortHint: 'AOE 4',
      spellEffect: { type: 'AOE_DAMAGE' as const, value: 4 },
      instanceId: 'boss_aoe',
    };
    st = {
      ...st,
      phase: 'ENEMY_PLAY_REVEAL',
      board: [
        {
          instanceId: 'p1',
          templateId: 'stateless_web',
          name: 'Stateless Web',
          owner: 'PLAYER',
          cost: 2,
          atk: 2,
          baseAtk: 2,
          def: 6,
          baseDef: 6,
          maxDef: 6,
          shortHint: '',
          shield: 0,
          maxShield: 0,
          rebornUsed: false,
          hotfixed: false,
          canAttack: false,
          attacksLeft: 0,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
        null,
        null,
        null,
        null,
      ],
      boss: {
        ...st.boss,
        mana: 10,
        hand: [aoeCard],
        revealedCard: aoeCard,
      },
    };
    st = advanceEnemyPhase(st);
    expect(st.board[0]?.def).toBe(4); // 6 - (4 - 2) = 4
  });

  it('CLOUD_NATIVE refunds +1 Budget on first cost>=4 node per turn and buffs all nodes +1/+1 on Scale Up', () => {
    const deck = padTo20([...ARCHETYPE_MAP.CLOUD_NATIVE.cards]);
    let st: GameState = {
      ...createInitialState(3, 3, true, deck),
      turn: 4,
      hotfixPoints: 2,
      scaleUpUsedThisTurn: false,
      mana: 10,
      maxMana: 10,
      hand: [
        makeHandCard('auto_scaling', 'h1'), // cost 5
        makeHandCard('auto_scaling', 'h2'), // cost 5
      ],
      board: [null, null, null, null, null],
    };
    expect(st.activeArchetypes).toEqual(['CLOUD_NATIVE']);

    // 1st cost>=4 node refunds +1 Budget (10 - 5 + 1 = 6)
    st = playCard(st, 'h1', 0);
    expect(st.mana).toBe(6);
    expect(st.cloudNativeRefundUsedThisTurn).toBe(true);

    // 2nd cost>=4 node same turn does NOT refund (6 - 5 = 1)
    st = playCard(st, 'h2', 1);
    expect(st.mana).toBe(1);

    // Scale Up buffs target +2/+2 AND CLOUD_NATIVE adds +1/+1 to all living nodes (+3/+3 target, +1/+1 other)
    const atk0Before = st.board[0]!.atk;
    const def0Before = st.board[0]!.def;
    const atk1Before = st.board[1]!.atk;
    const def1Before = st.board[1]!.def;
    st = applyHotfix(st, 'h1');
    expect(st.board[0]!.atk).toBe(atk0Before + 3);
    expect(st.board[0]!.def).toBe(def0Before + 3);
    expect(st.board[1]!.atk).toBe(atk1Before + 1);
    expect(st.board[1]!.def).toBe(def1Before + 1);
  });

  it('MULTI_DC_HA gives +1 Shield on deploy and triggers once-per-match +10 SLA / +3 Shield rescue below 15', () => {
    const deck = padTo20([...ARCHETYPE_MAP.MULTI_DC_HA.cards]);
    let st: GameState = {
      ...createInitialState(3, 4, true, deck),
      mana: 10,
      maxMana: 10,
      hand: [makeHandCard('stateless_web', 'p1')],
      board: [null, null, null, null, null],
    };
    expect(st.activeArchetypes).toEqual(['MULTI_DC_HA']);

    // Node deploys with +1 bonus shield even without Shield keyword
    st = playCard(st, 'p1', 0);
    expect(st.board[0]?.shield).toBe(1);

    // Drop SLA from 16 to 11 via enemy attack -> rescue heals +10 (to 21, <=50) & adds +3 shield (1 -> 4)
    st = {
      ...st,
      phase: 'ENEMY_ATTACK',
      sla: 16,
      maxSla: 50,
      multiDcRescueUsed: false,
      enemyAttackCursor: 0,
      boss: {
        ...st.boss,
        board: [
          makeEnemyUnit('e1', 5, 4),
          makeEnemyUnit('e2', 5, 4),
          null,
          null,
          null,
        ],
      },
    };
    st = advanceEnemyPhase(st);
    expect(st.sla).toBe(21);
    expect(st.multiDcRescueUsed).toBe(true);
    expect(st.board[0]?.shield).toBe(4);

    // Second drop below 15 MUST NOT re-trigger rescue
    st = { ...st, sla: 16, enemyAttackCursor: 1 };
    st = advanceEnemyPhase(st);
    expect(st.sla).toBe(11);
  });

  it('SHARDED_STORAGE grants +1 ATK to all player nodes and deals +2 piercing dmg vs shielded targets', () => {
    const deck = padTo20([...ARCHETYPE_MAP.SHARDED_STORAGE.cards]);
    let st: GameState = {
      ...createInitialState(3, 5, true, deck),
      mana: 10,
      maxMana: 10,
      hand: [makeHandCard('stateless_web', 'p1')], // base ATK 2 -> +1 => 3
      board: [null, null, null, null, null],
    };
    expect(st.activeArchetypes).toEqual(['SHARDED_STORAGE']);

    st = playCard(st, 'p1', 0);
    expect(st.board[0]?.atk).toBe(3);

    // Attack shielded enemy (def 5, shield 1): shield breaks AND +2 piercing dmg reduces def to 3!
    st = {
      ...st,
      board: [{ ...st.board[0]!, canAttack: true, attacksLeft: 1 }, null, null, null, null],
      boss: {
        ...st.boss,
        board: [makeEnemyUnit('e_sh', 1, 5, 1), null, null, null, null],
      },
    };
    st = executeUnitAttack(st, 'p1', 'e_sh');
    expect(st.boss.board[0]?.shield).toBe(0);
    expect(st.boss.board[0]?.def).toBe(3);
  });
});
