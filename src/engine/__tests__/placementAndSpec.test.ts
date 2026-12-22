import { describe, expect, it } from 'vitest';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import { STAGE_SPEC_DECISIONS } from '../../data/learning';
import { STAGE_SPEC_DECISIONS_EN } from '../../i18n/data/learningEn';
import { computeArchitectureChain } from '../architectureChain';
import { createEmptyBoard } from '../boardSlots';
import {
  advanceEnemyPhase,
  applyHotfix,
  canApplyHotfix,
  canScaleUp,
  createInitialState,
  playCard,
  purgeDeadUnits,
  startEndTurn,
} from '../combatEngine';
import type { CardInstance, GameState, StageNumber } from '../../types/game';

function makeHandCard(templateId: string, instanceId: string): CardInstance {
  const def = PLAYER_CARD_CATALOG[templateId];
  return { ...def, instanceId };
}

function advanceToNextPlayerTurn(state: GameState): GameState {
  let s = startEndTurn(state);
  let guard = 0;
  while (s.phase !== 'PLAYER_TURN' && s.phase !== 'GAME_OVER' && guard < 40) {
    s = advanceEnemyPhase(s);
    guard += 1;
  }
  return s;
}

describe('Board placement, Scale Up turn limit, and Step 1 blind 3-choice specs', () => {
  it('places nodes into fixed slots 0..4 (leaving gaps) and preserves chain LIS order', () => {
    let state: GameState = {
      ...createInitialState(2, 42, true),
      mana: 10,
      maxMana: 10,
      board: createEmptyBoard(),
      hand: [
        makeHandCard('cdn', 'c_t1'),          // T1 Edge
        makeHandCard('nginx_lb', 'c_t2'),     // T2 LB
        makeHandCard('redis', 'c_t3'),        // T3 Cache
        makeHandCard('kafka', 'c_t4'),        // T4 Queue
        makeHandCard('postgres_sql', 'c_t5'), // T5 DB
      ],
    };

    // Place T1 at Slot 0 and T5 at Slot 4 with Slots 1, 2, 3 left empty (null)!
    state = playCard({ ...state, mana: 10 }, 'c_t1', 0);
    state = playCard({ ...state, mana: 10 }, 'c_t5', 4);
    expect(state.board.length).toBe(5);
    expect(state.board.map((u) => u?.templateId ?? null)).toEqual([
      'cdn',
      null,
      null,
      null,
      'postgres_sql',
    ]);

    // Chain LIS still links Slot 0 (T1) -> Slot 4 (T5) across empty slots!
    const partialChain = computeArchitectureChain(state.board);
    expect(partialChain.length).toBe(2);
    expect(partialChain.tiers).toEqual([1, 5]);
    expect(partialChain.multiplier).toBeCloseTo(1.2, 5);

    // Attempting to overwrite occupied Slot 0 is blocked cleanly
    const overwriteAttempt = playCard({ ...state, mana: 10 }, 'c_t2', 0);
    expect(overwriteAttempt.board[0]?.templateId).toBe('cdn');
    expect(overwriteAttempt.hand.some((c) => c.instanceId === 'c_t2')).toBe(true);

    // Fill remaining empty slots 1, 2, 3 to reach 5-chain
    state = playCard({ ...state, mana: 10 }, 'c_t2', 1);
    state = playCard({ ...state, mana: 10 }, 'c_t3', 2);
    state = playCard({ ...state, mana: 10 }, 'c_t4', 3);

    expect(state.board.map((u) => u?.templateId ?? null)).toEqual([
      'cdn',
      'nginx_lb',
      'redis',
      'kafka',
      'postgres_sql',
    ]);

    const fullChain = computeArchitectureChain(state.board);
    expect(fullChain.length).toBe(5);
    expect(fullChain.isComplete).toBe(true);
    expect(fullChain.multiplier).toBeCloseTo(2.5, 5);

    // Killing Slot 2 replaces it with null WITHOUT shifting Slots 3 and 4!
    const withDying = {
      ...state,
      board: state.board.map((u, i) => (i === 2 && u ? { ...u, isDying: true } : u)),
    };
    const purged = purgeDeadUnits(withDying);
    expect(purged.board.length).toBe(5);
    expect(purged.board.map((u) => u?.templateId ?? null)).toEqual([
      'cdn',
      'nginx_lb',
      null,
      'kafka',
      'postgres_sql',
    ]);
    const postDeathChain = computeArchitectureChain(purged.board);
    expect(postDeathChain.length).toBe(4);
    expect(postDeathChain.tiers).toEqual([1, 2, 4, 5]);
    expect(postDeathChain.multiplier).toBeCloseTo(2.0, 5);
  });

  it('limits Scale Up to once per player turn and resets cleanly on the next turn', () => {
    let state: GameState = {
      ...createInitialState(1, 99, true),
      turn: 4,
      mana: 10,
      maxMana: 10,
      hotfixPoints: 2,
      scaleUpUsedThisTurn: false,
      board: createEmptyBoard(),
      hand: [makeHandCard('nginx_lb', 'lb_1')],
      boss: {
        ...createInitialState(1, 99, true).boss,
        hand: [],
        deck: [],
        board: createEmptyBoard(),
      },
    };

    state = playCard(state, 'lb_1', 0);
    const unitId = state.board[0]!.instanceId;

    expect(canScaleUp(state)).toBe(true);
    expect(canApplyHotfix(state, unitId)).toBe(true);

    // First Scale Up succeeds and locks further use this turn
    state = applyHotfix(state, unitId);
    expect(state.hotfixPoints).toBe(1);
    expect(state.scaleUpUsedThisTurn).toBe(true);
    expect(canScaleUp(state)).toBe(false);
    expect(canApplyHotfix(state, unitId)).toBe(false);

    // Attempting a second Scale Up on the same turn is a no-op
    const blocked = applyHotfix(state, unitId);
    expect(blocked.hotfixPoints).toBe(1);

    // Next player turn resets the flag so the remaining point can be spent
    state = advanceToNextPlayerTurn(state);
    expect(state.phase).toBe('PLAYER_TURN');
    expect(state.scaleUpUsedThisTurn).toBe(false);
    expect(canScaleUp(state)).toBe(true);
    state = applyHotfix(state, unitId);
    expect(state.hotfixPoints).toBe(0);
    expect(state.scaleUpUsedThisTurn).toBe(true);
  });

  it('gives all 16 stages 3 clarification options with >=1 good choice and full bilingual text', () => {
    const cjk = /[\u4e00-\u9fff]/;
    for (let s = 1; s <= 16; s++) {
      const stage = s as StageNumber;
      const spec = STAGE_SPEC_DECISIONS[stage];
      const specEn = STAGE_SPEC_DECISIONS_EN[stage];

      expect(spec.options.length, `Stage ${stage} should have 3 options`).toBe(3);
      const goodCount = spec.options.filter((o) => o.isGood).length;
      expect(goodCount, `Stage ${stage} needs >=1 good option`).toBeGreaterThanOrEqual(1);

      for (const opt of spec.options) {
        expect(opt.decisionDesc.trim().length, `empty decisionDesc ${opt.id}`).toBeGreaterThan(0);
        expect(opt.lesson.trim().length, `empty lesson ${opt.id}`).toBeGreaterThan(0);

        const enOpt = specEn.options[opt.id];
        expect(enOpt, `missing EN spec option ${stage}.${opt.id}`).toBeTruthy();
        expect(enOpt.decisionDesc.trim().length).toBeGreaterThan(0);
        expect(enOpt.lesson.trim().length).toBeGreaterThan(0);
        expect(JSON.stringify(enOpt), `CJK in EN spec ${stage}.${opt.id}`).not.toMatch(cjk);
      }
    }
  });
});
