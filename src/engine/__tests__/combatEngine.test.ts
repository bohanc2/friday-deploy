import { describe, expect, it } from 'vitest';
import {
  advanceEnemyPhase,
  applyHotfix,
  applySpecDecision,
  canApplyHotfix,
  canPlayCard,
  createInitialState,
  executeUnitAttack,
  getEffectiveCardCost,
  getValidTargets,
  isHotfixUnlocked,
  openSpecSelect,
  playCard,
  previewCombat,
  purgeDeadUnits,
  resolveFullEnemyTurn,
  selectAttacker,
  startEndTurn,
  startStageCombat,
} from '../combatEngine';
import { generatePostBattleReview } from '../reviewGenerator';
import { BOSS_CATALOG, STAGE_BRIEFINGS } from '../../data/bosses';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
} from '../../data/cards';
import {
  CARD_KNOWLEDGE,
  CHAPTER_BLUEPRINTS,
  STAGE_SPEC_DECISIONS,
  SYNERGY_DEFS,
  getCardKnowledge,
} from '../../data/learning';
import {
  CardCategory,
  GAME_CONFIG,
  GameState,
  StageNumber,
} from '../../types/game';
import {
  getDefaultProgress,
  getTrophyCount,
  markStageCleared,
} from '../../utils/progress';

describe('Friday Deploy 16-Stage Engine & Deadlock Regression Tests', () => {
  it('initializes all 16 stages cleanly with valid real-tech decks and Boss catalogs', () => {
    expect(STAGE_BRIEFINGS.length).toBe(16);
    // Ensure old abstract spell name is completely gone
    expect(
      Object.values(PLAYER_CARD_CATALOG).some((c) => c.name.includes('彈性預留'))
    ).toBe(false);

    // Ensure every Boss card has a card-specific tauntLine declaration and reveal hold is 1800ms
    expect(GAME_CONFIG.ENEMY_PLAY_REVEAL_MS).toBe(1800);
    for (const bossCard of Object.values(BOSS_CARD_CATALOG)) {
      expect(bossCard.tauntLine?.length).toBeGreaterThan(5);
    }

    for (let s = 1; s <= 16; s++) {
      const stage = s as StageNumber;
      const state = createInitialState(stage, 100 + s);
      expect(state.screen).toBe('BRIEFING');
      expect(state.stage).toBe(stage);
      expect(state.boss.id).toBe(BOSS_CATALOG[stage].id);
      expect(state.hand.length).toBe(GAME_CONFIG.INITIAL_HAND_SIZE);
      expect(state.boss.hand.length).toBe(GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);
    }
  });

  it('never deadlocks when enemy attacker at index 0 dies during ENEMY_ATTACK', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
      resolutionStep: 5,
      // Player Taunt unit with high ATK kills the enemy attacker on clash
      board: [
        {
          instanceId: 'p_taunt',
          templateId: 'nginx_lb',
          name: 'Nginx LB',
          owner: 'PLAYER',
          cost: 2,
          baseAtk: 8,
          baseDef: 10,
          atk: 8,
          def: 10,
          maxDef: 10,
          keyword: 'Taunt',
          shortHint: '分流',
          shield: 0,
          maxShield: 0,
          rebornUsed: false,
          hotfixed: false,
          canAttack: false,
          attacksLeft: 0,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
      ],
      boss: {
        ...state.boss,
        hand: [],
        deck: [],
        board: [
          {
            instanceId: 'e_die_first',
            templateId: 'bot_crawler',
            name: 'Bot Crawler',
            owner: 'BOSS',
            cost: 1,
            baseAtk: 3,
            baseDef: 2,
            atk: 3,
            def: 2,
            maxDef: 2,
            shortHint: '爬蟲',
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
            instanceId: 'e_second',
            templateId: 'single_server_spike',
            name: 'SPOF',
            owner: 'BOSS',
            cost: 2,
            baseAtk: 3,
            baseDef: 3,
            atk: 3,
            def: 3,
            maxDef: 3,
            shortHint: '爆量',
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
      },
    };

    const prevStep = state.resolutionStep;
    const afterFirstClash = advanceEnemyPhase(state);
    // Delayed death removal: first enemy is marked isDying: true (still on board for 280ms shatter!)
    expect(afterFirstClash.boss.board[0]!.instanceId).toBe('e_die_first');
    expect(afterFirstClash.boss.board[0]!.isDying).toBe(true);
    expect(afterFirstClash.resolutionStep).toBe(prevStep + 1);

    const purgedAfterFirst = purgeDeadUnits(afterFirstClash);
    // Fixed 5-slot board: Slot 0 becomes null and Slot 1 does NOT shift left!
    expect(purgedAfterFirst.boss.board.length).toBe(5);
    expect(purgedAfterFirst.boss.board[0]).toBeNull();
    expect(purgedAfterFirst.boss.board[1]!.instanceId).toBe('e_second');

    const backToPlayer = resolveFullEnemyTurn({
      ...purgedAfterFirst,
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
    });
    expect(backToPlayer.phase).toBe('PLAYER_TURN');
    expect(backToPlayer.boss.board.filter(Boolean).length).toBe(0);
  });

  it('applies Step-1 Spec Decisions across Ch. 1, Ch. 6 (CP), and Ch. 8 (302 reveal)', () => {
    expect(Object.keys(STAGE_SPEC_DECISIONS).length).toBe(16);
    expect(Object.keys(CHAPTER_BLUEPRINTS).length).toBe(16);
    expect(SYNERGY_DEFS.length).toBeGreaterThanOrEqual(8);

    // Ensure all 16 stage spec decisions have meaningful tradeoffs with no +0 / -0 fluff
    for (const dec of Object.values(STAGE_SPEC_DECISIONS)) {
      for (const opt of dec.options) {
        expect(opt.summary).not.toMatch(/[+-]0\b/);
        expect(opt.summary).not.toContain('無額外');
        expect(opt.summary).not.toContain('不減免');
        expect(Object.keys(opt.effects).length).toBeGreaterThanOrEqual(1);
      }
    }

    // Ensure all 16 chapter blueprints contain complete 3-act stories referencing real node IDs & edges
    for (let s = 1; s <= 16; s++) {
      const bp = CHAPTER_BLUEPRINTS[s as StageNumber];
      expect(bp.story, `Stage ${s} blueprint missing story`).toBeDefined();
      const story = bp.story!;
      expect(story.incident.title.length).toBeGreaterThan(3);
      expect(story.incident.realWorldCase.length).toBeGreaterThan(6);
      expect(story.incident.narration.length).toBeGreaterThan(10);
      expect(story.resolutionSteps.length).toBeGreaterThanOrEqual(2);
      expect(story.aftermath.narration.length).toBeGreaterThan(10);
      expect(story.aftermath.industryResult.length).toBeGreaterThan(6);

      const nodeIds = new Set(bp.nodes.map((n) => n.id));
      const edgeKeys = new Set(bp.edges.map((e) => `${e.from}->${e.to}`));
      for (const step of story.resolutionSteps) {
        expect(step.highlightNodeIds.length).toBeGreaterThanOrEqual(1);
        for (const nid of step.highlightNodeIds) {
          expect(nodeIds.has(nid), `Stage ${s} story references invalid nodeId "${nid}"`).toBe(true);
        }
        for (const ek of step.highlightEdgeIds) {
          expect(edgeKeys.has(ek), `Stage ${s} story references invalid edgeKey "${ek}"`).toBe(true);
        }
      }
    }

    // Ch. 1 Vertical Scaling: Turn 1 +1 coin (2->3), cap 8
    const s1 = applySpecDecision(openSpecSelect(createInitialState(1, 42)), 'CH1_VERTICAL');
    expect(s1.screen).toBe('COMBAT');
    expect(s1.mana).toBe(3);
    expect(s1.activeSpec?.effects.maxManaCapOverride).toBe(8);

    // Ch. 6 CP Strong Consistency: Redis shield doubles to 2 charges!
    let s6 = applySpecDecision(openSpecSelect(createInitialState(6, 42)), 'CH6_CP');
    s6 = {
      ...s6,
      mana: 10,
      hand: [{ ...PLAYER_CARD_CATALOG.redis, instanceId: 'r_cp' }],
    };
    s6 = playCard(s6, 'r_cp');
    expect(s6.board[0]!.shield).toBe(2);
    expect(s6.board[0]!.maxShield).toBe(2);

    // Ch. 8 302 Temporary Redirect: reveals an enemy hand card!
    const s8 = applySpecDecision(openSpecSelect(createInitialState(8, 42)), 'CH8_302');
    expect(s8.revealedEnemyCardId).not.toBeNull();

    // Knowledge card back exists for core cards
    expect(getCardKnowledge('consistent_hashing').realWorld).toContain('Discord');
  });

  it('triggers System Design Combos (Auto-Scaling -2, WS+Heartbeat Keepalive, Hybrid Fanout)', () => {
    // Combo 1: Nginx LB + Stateless Web -> Auto-Scaling costs 3 instead of 5
    const s1 = createInitialState(1, 42, true);
    const autoCard = { ...PLAYER_CARD_CATALOG.auto_scaling, instanceId: 'auto_1' };
    expect(getEffectiveCardCost(s1, autoCard)).toBe(5);

    const withCombo: GameState = {
      ...s1,
      board: [
        {
          instanceId: 'lb1',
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
          canAttack: false,
          attacksLeft: 0,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
        {
          instanceId: 'web1',
          templateId: 'stateless_web',
          name: 'Stateless Web',
          owner: 'PLAYER',
          cost: 2,
          baseAtk: 3,
          baseDef: 3,
          atk: 3,
          def: 3,
          maxDef: 3,
          shortHint: '輸出',
          shield: 0,
          maxShield: 0,
          rebornUsed: false,
          hotfixed: false,
          canAttack: false,
          attacksLeft: 0,
          silencedTurns: 0,
          hasAutoScaling: false,
        },
      ],
    };
    expect(getEffectiveCardCost(withCombo, autoCard)).toBe(3);

    // Combo 4: WebSocket + Heartbeat -> +2 SLA at end of turn (capped at maxSla 50)
    const comboUnit = withCombo.board[0]!;
    const wsState: GameState = {
      ...s1,
      sla: 40,
      board: [
        {
          ...comboUnit,
          instanceId: 'ws1',
          templateId: 'websocket_gw',
        },
        {
          ...comboUnit,
          instanceId: 'hb1',
          templateId: 'heartbeat_mgr',
        },
        null,
        null,
        null,
      ],
    };
    const afterEnd = startEndTurn(wsState);
    expect(afterEnd.sla).toBe(42);
  });

  it('transitions cleanly back to PLAYER_TURN when enemy has empty hand and 0 mana', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      boss: {
        ...state.boss,
        hand: [],
        deck: [],
        mana: 0,
        maxMana: 0,
        board: [],
      },
    };

    const after = resolveFullEnemyTurn(state);
    expect(after.phase).toBe('PLAYER_TURN');
    expect(after.turn).toBe(2);
    expect(after.resolutionStep).toBeGreaterThan(state.resolutionStep);
  });

  it('handles 10 consecutive full turns across multiple stages with zero deadlocks', () => {
    const stagesToTest: StageNumber[] = [1, 4, 5, 6, 16];
    for (const stage of stagesToTest) {
      let state = createInitialState(stage, 777 + stage, true);
      for (let t = 0; t < 10; t++) {
        // Play first affordable card if available
        const playable = state.hand.find((c) => canPlayCard(state, c.instanceId));
        if (playable) state = playCard(state, playable.instanceId);

        // Attack with any ready unit
        for (const u of [...state.board]) {
          if (!u) continue;
          if (state.result) break;
          const targets = getValidTargets(state, u.instanceId);
          if (targets.length > 0) {
            state = executeUnitAttack(state, u.instanceId, targets[0]);
          }
        }
        if (state.result) break;

        const prevTurn = state.turn;
        state = resolveFullEnemyTurn(state);
        if (state.result) break;
        expect(state.phase).toBe('PLAYER_TURN');
        expect(state.turn).toBe(prevTurn + 1);
      }
    }
  });

  it('enforces summoning sickness, Taunt targeting, and previewCombat consistency', () => {
    let state = createInitialState(4, 42, true);
    state = {
      ...state,
      mana: 10,
      hand: [
        {
          instanceId: 'p_cdn',
          templateId: 'cdn',
          name: 'CDN',
          kind: 'MINION',
          faction: 'PLAYER',
          cost: 1,
          atk: 3,
          def: 2,
          keyword: 'Shield',
          shortHint: '快取',
        },
      ],
    };
    state = playCard(state, 'p_cdn');
    expect(state.board[0]!.canAttack).toBe(false);
    expect(selectAttacker(state, 'p_cdn').selectedAttackerId).toBeNull();

    const attacker = {
      ...state.board[0]!,
      instanceId: 'a1',
      templateId: 'token_bucket',
      baseAtk: 4,
      baseDef: 7,
      atk: 4,
      def: 7,
      maxDef: 7,
      keyword: 'Block' as const,
      shield: 0,
      maxShield: 0,
      canAttack: true,
      attacksLeft: 1,
    };
    const tauntEnemy = {
      ...attacker,
      instanceId: 'e_taunt',
      owner: 'BOSS' as const,
      baseAtk: 7,
      baseDef: 5,
      atk: 7,
      def: 5,
      maxDef: 5,
      keyword: 'Taunt' as const,
      canAttack: false,
      attacksLeft: 0,
    };
    state = {
      ...state,
      board: [attacker],
      boss: { ...state.boss, board: [tauntEnemy] },
    };

    expect(getValidTargets(state, 'a1')).toEqual(['e_taunt']);
    const preview = previewCombat(attacker, tauntEnemy);
    expect(preview.attackerDamageTaken).toBe(5);
    expect(preview.attackerAfterDef).toBe(2);
    const clash = executeUnitAttack(state, 'a1', 'e_taunt');
    expect(clash.board[0]!.def).toBe(2);
  });

  it('unlocks Hotfix on Turn 4 and rewards Auto-Scaling for unspent mana', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      turn: 3,
      mana: 2,
      board: [
        {
          instanceId: 'u_scale',
          templateId: 'auto_scaling',
          name: 'Auto-Scaling',
          owner: 'PLAYER',
          cost: 4,
          baseAtk: 4,
          baseDef: 6,
          atk: 4,
          def: 6,
          maxDef: 6,
          keyword: 'Shield',
          shortHint: '保留≥2聖水+1/+1',
          shield: 0,
          maxShield: 1,
          rebornUsed: false,
          hotfixed: false,
          canAttack: true,
          attacksLeft: 1,
          silencedTurns: 0,
          hasAutoScaling: true,
        },
      ],
    };

    expect(isHotfixUnlocked(state)).toBe(false);
    expect(canApplyHotfix(state, 'u_scale')).toBe(false);

    const endTurned = startEndTurn(state);
    expect(endTurned.board[0]!.atk).toBe(5);
    expect(endTurned.board[0]!.def).toBe(7);
    expect(endTurned.board[0]!.shield).toBe(1);

    const t4 = { ...state, turn: 4 };
    expect(canApplyHotfix(t4, 'u_scale')).toBe(true);
    const hotfixed = applyHotfix(t4, 'u_scale');
    expect(hotfixed.board[0]!.atk).toBe(6);
    expect(hotfixed.board[0]!.def).toBe(8);
    expect(hotfixed.board[0]!.shield).toBe(1);
  });

  it('generates accurate Alex Xu Stage 4 review terminology for Sliding Window Log vs Token Bucket', () => {
    const base = createInitialState(4, 42, true);
    const slidingWin: GameState = {
      ...base,
      result: 'VICTORY',
      phase: 'GAME_OVER',
      actionTags: ['STAGE4_SLIDING_WINDOW_EDGE'],
    };
    const tokenWin: GameState = {
      ...base,
      result: 'VICTORY',
      phase: 'GAME_OVER',
      actionTags: ['STAGE4_TOKEN_BUCKET_BURST'],
    };

    expect(generatePostBattleReview(slidingWin)).toContain('Sliding Window Log');
    expect(generatePostBattleReview(slidingWin)).toContain('Edge Spike');
    expect(generatePostBattleReview(tokenWin)).toContain('Token Bucket');
    expect(generatePostBattleReview(tokenWin)).toContain('Burst Traffic');
  });

  it('strictly grows Budget coins from 2 on Turn 1 by +1 per turn up to 10 (no +2 jumps)', () => {
    let state = createInitialState(1, 42, true);
    expect(state.turn).toBe(1);
    expect(state.mana).toBe(2);
    expect(state.maxMana).toBe(2);

    for (let t = 1; t <= 10; t++) {
      expect(state.turn).toBe(t);
      const expected = Math.min(10, t + 1);
      expect(state.maxMana).toBe(expected);
      expect(state.mana).toBe(expected);
      // Keep SLA high and enemy board empty so Circuit Breaker does not alter the curve check
      state = resolveFullEnemyTurn({
        ...state,
        sla: 100,
        boss: { ...state.boss, hand: [], board: [] },
      });
      if (state.result) break;
      expect(state.boss.maxMana).toBe(Math.min(10, t + 1));
    }
  });

  it('triggers escalating Fatigue damage (3, 6, 9...) when Player or Boss deck is empty', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      sla: 50,
      deck: [],
      hand: [],
      fatigueCount: 0,
      boss: {
        ...state.boss,
        hp: 40,
        deck: [],
        hand: [],
        board: [],
        fatigueCount: 0,
      },
    };

    // Turn 1 -> 2: Boss fatigues for 3 (40->37), Player fatigues for 3 (50->47)
    state = resolveFullEnemyTurn(state);
    expect(state.boss.fatigueCount).toBe(1);
    expect(state.boss.hp).toBe(37);
    expect(state.fatigueCount).toBe(1);
    expect(state.sla).toBe(47);

    // Turn 2 -> 3: Boss fatigues for 6 (37->31), Player fatigues for 6 (47->41)
    state = resolveFullEnemyTurn(state);
    expect(state.boss.fatigueCount).toBe(2);
    expect(state.boss.hp).toBe(31);
    expect(state.fatigueCount).toBe(2);
    expect(state.sla).toBe(41);

    // Turn 3 -> 4: Boss fatigues for 9 (31->22), Player fatigues for 9 (41->32)
    state = resolveFullEnemyTurn(state);
    expect(state.boss.hp).toBe(22);
    expect(state.sla).toBe(32);
  });

  it('enforces realistic cloud/architecture costs across low, mid, and high tiers', () => {
    // Low (1-2): lightweight algos / single node
    expect(PLAYER_CARD_CATALOG.token_bucket.cost).toBeLessThanOrEqual(2);
    expect(PLAYER_CARD_CATALOG.fixed_window.cost).toBe(1);
    expect(PLAYER_CARD_CATALOG.leaking_bucket.cost).toBe(2);
    expect(PLAYER_CARD_CATALOG.base62_encoder.cost).toBeLessThanOrEqual(2);
    expect(PLAYER_CARD_CATALOG.bloom_filter.cost).toBeLessThanOrEqual(2);
    expect(PLAYER_CARD_CATALOG.nginx_lb.cost).toBeLessThanOrEqual(2);

    // Mid (3-4): standalone middleware / cache / higher-memory exact algos
    expect(PLAYER_CARD_CATALOG.sliding_window_log.cost).toBe(3);
    expect(PLAYER_CARD_CATALOG.redis.cost).toBeGreaterThanOrEqual(3);
    expect(PLAYER_CARD_CATALOG.redis.cost).toBeLessThanOrEqual(4);
    expect(PLAYER_CARD_CATALOG.kafka.cost).toBeGreaterThanOrEqual(3);
    expect(PLAYER_CARD_CATALOG.kafka.cost).toBeLessThanOrEqual(4);
    expect(PLAYER_CARD_CATALOG.api_gateway.cost).toBeGreaterThanOrEqual(3);
    expect(PLAYER_CARD_CATALOG.consistent_hashing.cost).toBeGreaterThanOrEqual(3);

    // High (5-7): distributed / multi-region infra
    expect(PLAYER_CARD_CATALOG.cdn.cost).toBeGreaterThanOrEqual(5);
    expect(PLAYER_CARD_CATALOG.auto_scaling.cost).toBeGreaterThanOrEqual(5);
    expect(PLAYER_CARD_CATALOG.sharded_mysql.cost).toBeGreaterThanOrEqual(5);
    expect(PLAYER_CARD_CATALOG.multi_dc.cost).toBeGreaterThanOrEqual(5);
  });

  it('unlocks stages sequentially and tracks trophies', () => {
    let p = getDefaultProgress();
    expect(p.unlockedStage).toBe(1);
    expect(getTrophyCount(p)).toBe(0);

    p = markStageCleared(p, 1);
    expect(p.unlockedStage).toBe(2);
    expect(p.clearedStages).toEqual([1]);
    expect(getTrophyCount(p)).toBe(30);

    // Replaying Stage 1 does not duplicate clear or regress unlock
    p = markStageCleared(p, 1);
    expect(p.unlockedStage).toBe(2);
    expect(p.clearedStages).toEqual([1]);
    expect(getTrophyCount(p)).toBe(30);
  });

  it('verifies K8s HPA spell works on a full 5-unit board and starts combat cleanly', () => {
    let state = startStageCombat(createInitialState(1, 42));
    state = {
      ...state,
      mana: 10,
      board: Array.from({ length: 5 }, (_, i) => ({
        instanceId: `u_${i}`,
        templateId: 'stateless_web',
        name: 'Stateless Web',
        owner: 'PLAYER' as const,
        cost: 2,
        baseAtk: 4,
        baseDef: 3,
        atk: 4,
        def: 3,
        maxDef: 3,
        shortHint: '輸出',
        shield: 0,
        maxShield: 0,
        rebornUsed: false,
        hotfixed: false,
        canAttack: false,
        attacksLeft: 0,
        silencedTurns: 0,
        hasAutoScaling: false,
      })),
      hand: [
        {
          instanceId: 's_hpa',
          templateId: 'k8s_hpa',
          name: 'K8s HPA 擴容',
          kind: 'SPELL',
          faction: 'PLAYER',
          cost: 1,
          atk: 0,
          def: 0,
          shortHint: '水平擴容+1/+1',
          spellEffect: { type: 'SCALE_OUT_BUFF', value: 1 },
        },
      ],
    };

    expect(canPlayCard(state, 's_hpa')).toBe(true);
    const after = playCard(state, 's_hpa');
    expect(after.board.every((u) => !u || (u.atk === 5 && u.def === 4))).toBe(true);
  });

  it('has unique, real-world CardKnowledge for every single player and boss card with zero generic fallbacks', () => {
    const allCards = [
      ...Object.values(PLAYER_CARD_CATALOG),
      ...Object.values(BOSS_CARD_CATALOG),
    ];
    const forbidden = [
      'Alex Xu',
      '實戰案例',
      'System Design Interview',
      '生產環境常見的高併發故障模式',
    ];
    const seenPainPoints = new Set<string>();
    const seenTradeOffs = new Set<string>();

    for (const card of allCards) {
      const kb = CARD_KNOWLEDGE[card.templateId];
      expect(kb, `Missing CardKnowledge for ${card.templateId}`).toBeDefined();
      expect(getCardKnowledge(card.templateId)).toBe(kb);
      expect(kb.painPoint.length).toBeGreaterThan(8);
      expect(kb.tradeOff.length).toBeGreaterThan(8);
      expect(kb.realWorld.length).toBeGreaterThan(4);

      const combined = `${kb.painPoint} ${kb.tradeOff} ${kb.realWorld}`;
      for (const word of forbidden) {
        expect(combined, `${card.templateId} contains "${word}"`).not.toContain(word);
      }

      expect(
        seenPainPoints.has(kb.painPoint),
        `Duplicate painPoint on ${card.templateId}`
      ).toBe(false);
      expect(
        seenTradeOffs.has(kb.tradeOff),
        `Duplicate tradeOff on ${card.templateId}`
      ).toBe(false);
      seenPainPoints.add(kb.painPoint);
      seenTradeOffs.add(kb.tradeOff);
    }

    // Verify every player card belongs to a valid Deck Builder category
    const validCategories = new Set<CardCategory>([
      'CACHE',
      'DATABASE',
      'TRAFFIC',
      'ASYNC',
      'ALGO',
      'DISTRIBUTED',
    ]);
    for (const card of Object.values(PLAYER_CARD_CATALOG)) {
      expect(
        card.category && validCategories.has(card.category),
        `Invalid category on ${card.templateId}: ${String(card.category)}`
      ).toBe(true);
    }

    // Verify every stage recommended deck is strictly 20 cards with max 3 copies each
    for (let s = 1; s <= 16; s++) {
      const deck = PLAYER_DECK_BY_STAGE[s as StageNumber];
      expect(deck.length, `Stage ${s} deck must be 20 cards`).toBe(
        GAME_CONFIG.DECK_SIZE
      );
      const counts = new Map<string, number>();
      for (const id of deck) {
        expect(PLAYER_CARD_CATALOG[id], `Unknown card ${id} in Stage ${s}`).toBeDefined();
        const next = (counts.get(id) ?? 0) + 1;
        expect(
          next,
          `Card ${id} exceeds max ${GAME_CONFIG.MAX_COPIES_PER_CARD} copies in Stage ${s}`
        ).toBeLessThanOrEqual(GAME_CONFIG.MAX_COPIES_PER_CARD);
        counts.set(id, next);
      }
    }
  });

  it('records turn-by-turn battleLog entries for plays, attacks, Scale Up, Boss actions, and fatigue', () => {
    let state = createInitialState(1, 42, true);
    expect(state.battleLog).toEqual([]);

    // Player plays Nginx LB
    state = {
      ...state,
      turn: 4,
      mana: 10,
      deck: [],
      hand: [{ ...PLAYER_CARD_CATALOG.nginx_lb, instanceId: 'lb_log' }],
      boss: {
        ...state.boss,
        deck: [],
        hand: [{ ...BOSS_CARD_CATALOG.bot_crawler, instanceId: 'bc_log' }],
        board: [],
        mana: 5,
        maxMana: 5,
      },
    };
    state = playCard(state, 'lb_log');
    expect(state.battleLog.some((e) => e.actor === 'PLAYER' && e.actionType === 'PLAY_CARD' && e.sourceTemplateId === 'nginx_lb')).toBe(true);

    // Player uses Scale Up
    state = applyHotfix(state, 'lb_log');
    expect(state.battleLog.some((e) => e.actor === 'PLAYER' && e.actionType === 'SCALE_UP')).toBe(true);

    // Make unit ready and attack Boss
    state = {
      ...state,
      board: state.board.map((u) => (u ? { ...u, canAttack: true, attacksLeft: 1 } : null)),
    };
    state = executeUnitAttack(state, 'lb_log', 'BOSS');
    // Rebalanced Nginx LB base ATK 1 + Scale Up +2 = 3
    expect(state.battleLog.some((e) => e.actor === 'PLAYER' && e.actionType === 'ATTACK' && e.resultText.includes('Boss -3'))).toBe(true);

    // End turn -> Boss fatigues, plays Bot Crawler, Player fatigues
    state = resolveFullEnemyTurn(state);
    expect(state.battleLog.some((e) => e.actor === 'BOSS' && e.actionType === 'FATIGUE')).toBe(true);
    expect(state.battleLog.some((e) => e.actor === 'BOSS' && e.actionType === 'PLAY_CARD' && e.sourceTemplateId === 'bot_crawler')).toBe(true);
    expect(state.battleLog.some((e) => e.actor === 'PLAYER' && e.actionType === 'FATIGUE')).toBe(true);
  });
});
