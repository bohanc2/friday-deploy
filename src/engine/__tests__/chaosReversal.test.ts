import { beforeEach, describe, expect, it } from 'vitest';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
} from '../../data/cards';
import {
  CHAOS_REVERSAL_CONFIGS,
  ChaosStageNumber,
  isChaosStageUnlocked,
} from '../../data/chaosReversal';
import { BoardSlot, BoardUnit, StageNumber } from '../../types/game';
import {
  getBonusBalance,
  getDefaultProgress,
  loadProgress,
  recordBattleOutcome,
  recordChaosOutcome,
} from '../../utils/progress';
import { resetAllGameProgress } from '../../utils/settings';
import {
  computeArchitectureChain,
  computeArchitectTargetSlot,
  getEnemyChainAttackInfo,
} from '../architectureChain';
import {
  abortDeployment,
  advanceEnemyPhase,
  canSignSlaPledge,
  createChaosReversalState,
  createDailyIncidentState,
  createEndlessRunState,
  createInitialState,
  executeUnitAttack,
  playCard,
  rehashShuffleSlots,
  resolveFullEnemyTurn,
} from '../combatEngine';

function installMockStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
        clear: () => store.clear(),
        key: () => null,
        length: 0,
      },
    },
  });
}

function makeUnit(
  id: string,
  templateId: string,
  owner: 'PLAYER' | 'BOSS',
  atk = 3,
  def = 5,
  silencedTurns = 0
): BoardUnit {
  return {
    instanceId: id,
    templateId,
    name: templateId,
    owner,
    cost: 2,
    atk,
    baseAtk: atk,
    def,
    baseDef: def,
    maxDef: def,
    shortHint: '',
    shield: 0,
    maxShield: 0,
    rebornUsed: false,
    hotfixed: false,
    canAttack: silencedTurns === 0,
    attacksLeft: silencedTurns === 0 ? 1 : 0,
    silencedTurns,
    hasAutoScaling: false,
  };
}

describe('Chaos Reversal (Red Team) Mode — Stage 8–16', () => {
  beforeEach(() => {
    installMockStorage();
  });

  it('defines valid 20v20 fixed decks using existing catalog IDs for Stage 8–16', () => {
    for (let s = 8; s <= 16; s++) {
      const st = s as ChaosStageNumber;
      const cfg = CHAOS_REVERSAL_CONFIGS[st];
      expect(cfg.chaosDeck.length).toBe(20);
      expect(cfg.architectDeck.length).toBe(20);
      expect(cfg.architectSla).toBe(50);
      expect(cfg.chaosHp).toBeGreaterThanOrEqual(45);
      expect(cfg.chaosHp).toBeLessThanOrEqual(60);
      for (const id of cfg.chaosDeck) {
        expect(BOSS_CARD_CATALOG[id], `Invalid chaos card ${id} in Stage ${st}`).toBeTruthy();
      }
      for (const id of cfg.architectDeck) {
        expect(PLAYER_CARD_CATALOG[id], `Invalid architect card ${id} in Stage ${st}`).toBeTruthy();
      }
    }
  });

  it('blocks Stage 1–7 and requires clearing standard campaign stage for Stage 8–16', () => {
    for (let s = 1; s <= 7; s++) {
      expect(isChaosStageUnlocked([1, 2, 3, 4, 5, 6, 7, 8], s as StageNumber)).toBe(false);
      expect(() => createChaosReversalState(s as StageNumber, 100)).toThrow();
    }
    expect(isChaosStageUnlocked([], 8)).toBe(false);
    expect(isChaosStageUnlocked([7], 8)).toBe(false);
    expect(isChaosStageUnlocked([8], 8)).toBe(true);
    expect(isChaosStageUnlocked([8], 9)).toBe(false);
  });

  it('loads fixed 20v20 decks regardless of collection, disables SLA pledge, and preserves mode on restart', () => {
    const state = createChaosReversalState(8, 42);
    expect(state.mode).toBe('CHAOS_REVERSAL');
    expect(state.deck.length + state.hand.length).toBe(20);
    expect(state.boss.deck.length + state.boss.hand.length).toBe(20);
    expect(state.sla).toBe(45);
    expect(state.boss.hp).toBe(50);
    expect(canSignSlaPledge({ ...state, turn: 5 })).toBe(false);

    // Every card in player's Chaos deck comes strictly from BOSS_CARD_CATALOG
    for (const c of [...state.deck, ...state.hand]) {
      expect(c.faction).toBe('BOSS');
      expect(BOSS_CARD_CATALOG[c.templateId]).toBeTruthy();
    }

    // Restart creates a fresh Chaos Reversal duel on the same stage without switching back to CAMPAIGN
    const restarted = createChaosReversalState(state.stage, 99);
    expect(restarted.mode).toBe('CHAOS_REVERSAL');
    expect(restarted.stage).toBe(8);
    expect(restarted.turn).toBe(1);
    expect(restarted.chaosMaxTurns).toBe(12);
    expect(restarted.totalArchitectSlaDamage).toBe(0);
  });

  it('REHASH_SHUFFLE preserves fixed length 5 and null empty slots without compressing left', () => {
    const sparse: BoardSlot[] = [
      makeUnit('u1', 'cdn', 'BOSS'),
      null,
      makeUnit('u2', 'redis', 'BOSS'),
      null,
      makeUnit('u3', 'postgres_sql', 'BOSS'),
    ];
    const shuffled = rehashShuffleSlots(sparse, 12345);
    expect(shuffled.length).toBe(5);
    expect(shuffled.filter((x) => x === null).length).toBe(2);
    expect(shuffled.filter((x) => x !== null).map((u) => u!.instanceId).sort()).toEqual([
      'u1',
      'u2',
      'u3',
    ]);
    // Must visibly move at least one unit
    const beforeIds = sparse.map((u) => u?.instanceId ?? null);
    const afterIds = shuffled.map((u) => u?.instanceId ?? null);
    expect(afterIds).not.toEqual(beforeIds);
  });

  it('NETWORK_PARTITION breaks Architect chain and caps enemy chain multiplier at ×1.5', () => {
    const fullChain: BoardSlot[] = [
      makeUnit('t1', 'cdn', 'BOSS', 4, 5),
      makeUnit('t2', 'nginx_lb', 'BOSS', 4, 5),
      makeUnit('t3', 'redis', 'BOSS', 4, 5),
      makeUnit('t4', 'kafka', 'BOSS', 4, 5),
      makeUnit('t5', 'postgres_sql', 'BOSS', 4, 5),
    ];
    const info = getEnemyChainAttackInfo(fullChain, fullChain[0]!);
    expect(info.chain.length).toBe(5);
    // Even on a 5-chain (player ×2.5), AI Architect MUST be capped at ×1.5
    expect(info.multiplier).toBe(1.5);
    expect(info.damage).toBe(6);

    // Isolating T3 excludes it from chain -> 4-chain (still capped at 1.5), isolating T1+T2+T3 breaks down to 2-chain (×1.2)
    const partitioned: BoardSlot[] = [
      makeUnit('t1', 'cdn', 'BOSS', 4, 5, 2),
      makeUnit('t2', 'nginx_lb', 'BOSS', 4, 5, 2),
      makeUnit('t3', 'redis', 'BOSS', 4, 5, 2),
      makeUnit('t4', 'kafka', 'BOSS', 4, 5),
      makeUnit('t5', 'postgres_sql', 'BOSS', 4, 5),
    ];
    const pChain = computeArchitectureChain(partitioned);
    expect(pChain.length).toBe(2);
    expect(pChain.multiplier).toBe(1.2);

    // Preferred slot mapping T1->0, T2->1, T3->2, T4->3, T5->4
    const empty: BoardSlot[] = [null, null, null, null, null];
    expect(computeArchitectTargetSlot(empty, 'cdn')).toBe(0);
    expect(computeArchitectTargetSlot(empty, 'nginx_lb')).toBe(1);
    expect(computeArchitectTargetSlot(empty, 'redis')).toBe(2);
    expect(computeArchitectTargetSlot(empty, 'kafka')).toBe(3);
    expect(computeArchitectTargetSlot(empty, 'postgres_sql')).toBe(4);

    // Player casting NETWORK_PARTITION freezes the highest-ATK Architect node
    let st = createChaosReversalState(12, 7);
    const partCard = {
      ...BOSS_CARD_CATALOG.network_partition,
      instanceId: 'hand_part',
    };
    st = {
      ...st,
      mana: 10,
      hand: [partCard],
      boss: {
        ...st.boss,
        board: [makeUnit('a1', 'redis', 'BOSS', 6, 5), null, null, null, null],
      },
    };
    st = playCard(st, 'hand_part');
    expect(st.boss.board[0]?.silencedTurns).toBeGreaterThanOrEqual(2);
    expect(computeArchitectureChain(st.boss.board).length).toBe(0);
  });

  it('AI Architect safely casts every strategy card across Stage 8–16 and pays mana for Scale Up (max 1/turn)', () => {
    const seenSpells = new Set<string>();
    for (let s = 8; s <= 16; s++) {
      for (const id of PLAYER_DECK_BY_STAGE[s as StageNumber]) {
        const def = PLAYER_CARD_CATALOG[id];
        if (def?.kind === 'SPELL') seenSpells.add(id);
      }
    }
    expect(seenSpells.size).toBeGreaterThan(10);

    // Force AI to draw/reveal/resolve each strategy card without deadlocking or throwing
    for (const tplId of seenSpells) {
      const def = PLAYER_CARD_CATALOG[tplId];
      let st = createChaosReversalState(12, 11);
      st = {
        ...st,
        turn: 2,
        board: [makeUnit('p1', 'bot_crawler', 'PLAYER', 3, 4), null, null, null, null],
        boss: {
          ...st.boss,
          hp: 20, // Low SLA forces defensive priority
          mana: 10,
          maxMana: 10,
          hand: [{ ...def, instanceId: `arch_${tplId}` }],
          deck: st.boss.deck.slice(0, 5),
          board: [makeUnit('e1', 'redis', 'BOSS', 3, 4), null, null, null, null],
          revealedCard: { ...def, instanceId: `arch_${tplId}` },
          playsThisTurn: 0,
        },
        phase: 'ENEMY_PLAY_REVEAL',
      };
      const resolved = advanceEnemyPhase(st);
      expect(resolved.phase, `Spell ${tplId} stalled`).not.toBe('ENEMY_PLAY_REVEAL');
      expect(resolved.boss.mana, `Spell ${tplId} should deduct mana`).toBe(10 - def.cost);
    }

    // AI Scale Up on Turn 4+ MUST spend 2 AI mana & decrement hotfixPoints once per turn
    let s4 = createChaosReversalState(10, 55);
    s4 = {
      ...s4,
      turn: 4,
      phase: 'ENEMY_DRAW',
      boss: {
        ...s4.boss,
        mana: 4,
        maxMana: 4,
        hand: [], // no cards so we isolate Scale Up spend cleanly
        hotfixPoints: 2,
        scaleUpUsedThisTurn: false,
        board: [makeUnit('e_sc', 'redis', 'BOSS', 3, 4), null, null, null, null],
      },
    };
    const afterDraw = advanceEnemyPhase(s4);
    expect(afterDraw.boss.hotfixPoints).toBe(1);
    expect(afterDraw.boss.scaleUpUsedThisTurn).toBe(true);
    // maxMana 4 -> 5 on ENEMY_DRAW, then -2 for Scale Up => 3
    expect(afterDraw.boss.mana).toBe(3);
    expect(afterDraw.boss.board[0]?.atk).toBe(5);
    expect(afterDraw.boss.board[0]?.def).toBe(6);
    expect(afterDraw.boss.board[0]?.shield).toBe(1);
    const scaleLogs = afterDraw.battleLog.filter((l) => l.actionType === 'SCALE_UP');
    expect(scaleLogs.length).toBe(1);
  });

  it('distinguishes TURN_LIMIT defeat vs PRESSURE_DEPLETED defeat vs Architect SLA VICTORY', () => {
    // 1. End of Turn 12 -> TURN_LIMIT defeat
    let t12 = createChaosReversalState(8, 1);
    t12 = {
      ...t12,
      turn: 12,
      boss: { ...t12.boss, hand: [], board: [null, null, null, null, null] },
    };
    const afterT12 = resolveFullEnemyTurn(t12);
    expect(afterT12.result).toBe('DEFEAT');
    expect(afterT12.chaosDefeatReason).toBe('TURN_LIMIT');

    // 2. Chaos Pressure hits 0 -> PRESSURE_DEPLETED defeat
    let lowHp = createChaosReversalState(8, 1);
    lowHp = {
      ...lowHp,
      sla: 2,
      turn: 5,
      board: [null, null, null, null, null],
      boss: {
        ...lowHp.boss,
        hand: [],
        board: [makeUnit('e_hit', 'redis', 'BOSS', 5, 5), null, null, null, null],
      },
    };
    const crushed = resolveFullEnemyTurn(lowHp);
    expect(crushed.result).toBe('DEFEAT');
    expect(crushed.chaosDefeatReason).toBe('PRESSURE_DEPLETED');

    // 3. Architect SLA hits 0 -> VICTORY + totalArchitectSlaDamage tracked
    let winState = createChaosReversalState(8, 1);
    winState = {
      ...winState,
      turn: 5,
      board: [makeUnit('p_fin', 'cdn_egress_bill', 'PLAYER', 10, 5), null, null, null, null],
      boss: { ...winState.boss, hp: 6, board: [null, null, null, null, null] },
    };
    const won = executeUnitAttack(winState, 'p_fin', 'BOSS');
    expect(won.result).toBe('VICTORY');
    expect(won.totalArchitectSlaDamage).toBe(6);
  });

  it('awards +$600 first Chaos clear, +$150 repeat, $0 loss, preserves standard progress, and wipes on reset', () => {
    let p = recordBattleOutcome(getDefaultProgress(), 8, 'VICTORY', false, 'A').progress;
    const baseBonus = getBonusBalance(p);
    expect(p.clearedStages).toEqual([8]);
    expect(p.bestGrades?.[8]).toBe('A');

    // Defeat grants $0
    const loss = recordChaosOutcome(p, 8, 'DEFEAT', 12);
    expect(loss.bonusChange).toBe(0);
    expect(getBonusBalance(loss.progress)).toBe(baseBonus);

    // First Chaos victory grants +$600 & records best turn 9
    const first = recordChaosOutcome(p, 8, 'VICTORY', 9);
    expect(first.bonusChange).toBe(600);
    expect(first.isFirstChaosClear).toBe(true);
    expect(first.progress.clearedChaosStages).toEqual([8]);
    expect(first.progress.bestChaosTurns?.[8]).toBe(9);
    expect(first.progress.bestGrades?.[8]).toBe('A');
    p = first.progress;

    // Repeat Chaos victory in 7 turns grants +$150 and updates best turn
    const repeat = recordChaosOutcome(p, 8, 'VICTORY', 7);
    expect(repeat.bonusChange).toBe(150);
    expect(repeat.isFirstChaosClear).toBe(false);
    expect(repeat.newBestTurn).toBe(true);
    expect(repeat.progress.bestChaosTurns?.[8]).toBe(7);

    // Reset clears clearedChaosStages & bestChaosTurns cleanly
    resetAllGameProgress();
    const afterReset = loadProgress();
    expect(afterReset.clearedChaosStages).toEqual([]);
    expect(afterReset.bestChaosTurns).toEqual({});
  });

  it('abortDeployment awards $0, leaves progress untouched, clears SLA pledge/flags, and returns cleanly across all 4 modes', () => {
    const before = recordBattleOutcome(getDefaultProgress(), 8, 'VICTORY', false, 'A').progress;
    const beforeSnapshot = JSON.stringify(before);

    const modes = [
      {
        state: {
          ...createInitialState(8, 10, true),
          slaPledgeSigned: true,
          slaCleanTurnsStreak: 1,
          slaPenaltyPending: true,
          partitionLockActive: true,
        },
        expectedTab: 'BATTLE' as const,
      },
      {
        state: {
          ...createChaosReversalState(8, 20),
          totalArchitectSlaDamage: 18,
          chaosDefeatReason: 'TURN_LIMIT' as const,
        },
        expectedTab: 'BATTLE' as const,
      },
      {
        state: createEndlessRunState(30),
        expectedTab: 'ENDLESS' as const,
      },
      {
        state: createDailyIncidentState('2026-12-22'),
        expectedTab: 'BATTLE' as const,
      },
    ];

    for (const { state, expectedTab } of modes) {
      const res = abortDeployment(state, 999);
      expect(res.bonusAwarded).toBe(0);
      expect(res.returnLobbyTab).toBe(expectedTab);
      expect(res.nextState.screen).toBe('BRIEFING');
      expect(res.nextState.result).toBeNull();
      expect(res.nextState.phase).toBe('PLAYER_TURN');
      expect(res.nextState.slaPledgeSigned).toBe(false);
      expect(res.nextState.slaCleanTurnsStreak).toBe(0);
      expect(res.nextState.slaPenaltyPending).toBe(false);
      expect(res.nextState.partitionLockActive).toBe(false);
      expect(res.nextState.endlessRun).toBeNull();
      expect(res.nextState.dailyChallenge).toBeNull();
      expect(res.nextState.chaosDefeatReason).toBeNull();
      expect(res.nextState.totalArchitectSlaDamage).toBe(0);
      expect(res.nextState.battleLog).toEqual([]);
    }

    // Stored progress MUST remain 100% identical (no overtime pay, no cleared stages, no grade updates)
    expect(JSON.stringify(loadProgress())).toBe(beforeSnapshot);
  });
});
