import { describe, expect, it } from 'vitest';
import { BOSS_CATALOG } from '../../data/bosses';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../../data/cards';
import { GAME_CONFIG } from '../../types/game';
import { canAddCardToDeck } from '../../utils/decks';
import {
  getAvailableTrophies,
  getDefaultShopState,
  purchaseOrSelectTheme,
  purchaseShopCard,
} from '../../utils/shopProgress';
import {
  advanceEnemyPhase,
  createInitialState,
  executeUnitAttack,
  playCard,
  previewCombat,
  resolveFullEnemyTurn,
  signSlaPledge,
  startEndTurn,
} from '../combatEngine';

describe('50 SLA Rebalance, Dynamic SLA Contract & Trophy Lab Shop', () => {
  it('enforces 50 SLA, <15 Circuit Breaker, and Stage 1 (35 HP) -> Stage 16 (90 HP) curve', () => {
    expect(GAME_CONFIG.INITIAL_SLA).toBe(50);
    expect(GAME_CONFIG.MAX_SLA).toBe(50);
    expect(GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD).toBe(15);
    expect(BOSS_CATALOG[1].maxHp).toBe(35);
    expect(BOSS_CATALOG[16].maxHp).toBe(90);

    // Stage 1 Boss HP strictly increases to Stage 16
    for (let s = 1; s < 16; s++) {
      expect(BOSS_CATALOG[(s + 1) as 1].maxHp).toBeGreaterThanOrEqual(
        BOSS_CATALOG[s as 1].maxHp
      );
    }
  });

  it('applies unchained armor reduction against high-DEF Boss units on Stage 5+ / 10+', () => {
    let s10 = createInitialState(10, 42, true);
    const soloUnit = {
      instanceId: 'p1',
      templateId: 'postgres_sql',
      name: 'PG',
      owner: 'PLAYER' as const,
      cost: 3,
      baseAtk: 5,
      baseDef: 5,
      atk: 5,
      def: 5,
      maxDef: 5,
      shortHint: 'db',
      shield: 0,
      maxShield: 0,
      rebornUsed: false,
      hotfixed: false,
      canAttack: true,
      attacksLeft: 1,
      silencedTurns: 0,
      hasAutoScaling: false,
    };
    const tankBoss = {
      ...soloUnit,
      instanceId: 'e1',
      templateId: 'db_rw_bottleneck',
      owner: 'BOSS' as const,
      atk: 2,
      def: 8,
      maxDef: 8,
      baseDef: 8,
    };
    s10 = {
      ...s10,
      board: [soloUnit],
      boss: { ...s10.boss, board: [tankBoss] },
    };

    // Solo (not in >=2 chain) suffers -2 armor reduction on Stage 10: 5 - 2 = 3 damage (8 -> 5)
    expect(previewCombat(soloUnit, tankBoss, s10.board, s10).defenderDamageTaken).toBe(3);
    const afterSolo = executeUnitAttack(s10, 'p1', 'e1');
    expect(afterSolo.boss.board[0]!.def).toBe(5);

    // Adding T2 Nginx LB to the left creates a 2-chain (LB -> DB, x1.2) => bypasses armor reduction!
    const lbUnit = { ...soloUnit, instanceId: 'lb1', templateId: 'nginx_lb', atk: 1, def: 4 };
    const chainedBoard = [lbUnit, soloUnit];
    const chainedState = { ...s10, board: chainedBoard };
    // Math.round(5 * 1.2) = 6 damage, zero armor reduction => 8 - 6 = 2
    expect(previewCombat(soloUnit, tankBoss, chainedBoard, chainedState).defenderDamageTaken).toBe(6);
  });

  it('rewards 2 consecutive clean turns under 99.999% SLA and penalizes breaches (-1 Budget)', () => {
    let state = createInitialState(1, 42, true);
    state = {
      ...state,
      turn: 3,
      mana: 4,
      maxMana: 4,
      board: [
        {
          instanceId: 'p1',
          templateId: 'nginx_lb',
          name: 'Nginx LB',
          owner: 'PLAYER',
          cost: 2,
          baseAtk: 1,
          baseDef: 8,
          atk: 1,
          def: 8,
          maxDef: 8,
          keyword: 'Taunt',
          shortHint: 'lb',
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
      boss: { ...state.boss, hand: [], deck: [], board: [] },
    };

    state = signSlaPledge(state);
    // Clean Turn 1 -> streak becomes 1
    state = resolveFullEnemyTurn(state);
    expect(state.slaCleanTurnsStreak).toBe(1);
    expect(state.slaContractRewardsCount).toBe(0);

    // Clean Turn 2 -> streak hits 2 => reward fires (+2 Budget & +1/+1 all!)
    const expectedBaseMana = state.maxMana + 1;
    state = resolveFullEnemyTurn(state);
    expect(state.slaContractRewardsCount).toBe(1);
    expect(state.slaCleanTurnsStreak).toBe(0);
    expect(state.mana).toBe(expectedBaseMana + 2);
    expect(state.board[0]!.atk).toBe(2);
    expect(state.board[0]!.def).toBe(9);

    // Direct SLA breach via enemy attack -> triggers penalty (-1 Budget next turn!)
    state = {
      ...state,
      board: [], // no Taunt!
      boss: {
        ...state.boss,
        board: [
          {
            instanceId: 'e_hit',
            templateId: 'bot_crawler',
            name: 'Bot',
            owner: 'BOSS',
            cost: 1,
            baseAtk: 4,
            baseDef: 2,
            atk: 4,
            def: 2,
            maxDef: 2,
            shortHint: 'bot',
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
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
    };
    const breached = advanceEnemyPhase(state);
    expect(breached.slaPenaltyPending).toBe(true);
    expect(breached.slaDamagedThisTurn).toBe(true);
    expect(
      breached.pendingEvents.some((e) => e.type === 'SLA_CONTRACT_PENALTY')
    ).toBe(true);

    const nextBase = breached.maxMana + 1;
    const afterNextTurn = advanceEnemyPhase({ ...breached, phase: 'NEXT_TURN' });
    expect(afterNextTurn.mana).toBe(nextBase - 1);
    expect(afterNextTurn.slaPenaltyPending).toBe(false);
  });

  it('supports Trophy Lab purchases, balance clamping, and all 3 legendary card mechanics', () => {
    let shop = getDefaultShopState();
    expect(getAvailableTrophies(120, shop)).toBe(120);
    // Locked before purchase
    expect(canAddCardToDeck([], 'envoy_proxy', 1, shop.unlockedCardIds)).toBe(false);

    // Purchase Envoy Proxy (60) and AWS Dark theme (40)
    shop = purchaseShopCard(shop, 120, 'envoy_proxy');
    expect(shop.unlockedCardIds).toContain('envoy_proxy');
    expect(getAvailableTrophies(120, shop)).toBe(60);
    expect(canAddCardToDeck([], 'envoy_proxy', 1, shop.unlockedCardIds)).toBe(true);

    shop = purchaseOrSelectTheme(shop, 120, 'aws_dark');
    expect(shop.activeTheme).toBe('aws_dark');
    expect(getAvailableTrophies(120, shop)).toBe(20);

    // Insufficient balance prevents purchase
    const unchanged = purchaseShopCard(shop, 120, 'google_spanner');
    expect(unchanged.unlockedCardIds).not.toContain('google_spanner');

    // Negative balance clamp if total trophies drop below spentTrophies after SLA defeat
    expect(getAvailableTrophies(30, shop)).toBe(0);

    // Envoy Proxy grants shields to left neighbor
    let s = createInitialState(1, 42, true);
    s = {
      ...s,
      mana: 10,
      board: [
        {
          instanceId: 'left_u',
          templateId: 'stateless_web',
          name: 'Web',
          owner: 'PLAYER',
          cost: 2,
          baseAtk: 2,
          baseDef: 2,
          atk: 2,
          def: 2,
          maxDef: 2,
          shortHint: 'web',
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
      hand: [
        { ...PLAYER_CARD_CATALOG.envoy_proxy, instanceId: 'env_1' },
        { ...PLAYER_CARD_CATALOG.google_spanner, instanceId: 'sp_1' },
        { ...PLAYER_CARD_CATALOG.read_replica, instanceId: 'rr_1' },
        { ...PLAYER_CARD_CATALOG.ebpf_cilium, instanceId: 'eb_1' },
      ],
      boss: {
        ...s.boss,
        board: [
          {
            instanceId: 'e_buff',
            templateId: 'single_server_spike',
            name: 'Buffed',
            owner: 'BOSS',
            cost: 2,
            baseAtk: 3,
            baseDef: 5,
            atk: 6, // buffed +3
            def: 5,
            maxDef: 5,
            shortHint: 'e',
            shield: 1,
            maxShield: 1,
            rebornUsed: false,
            hotfixed: false,
            canAttack: false,
            attacksLeft: 0,
            silencedTurns: 0,
            hasAutoScaling: false,
          },
        ],
      },
    };
    s = playCard(s, 'env_1');
    expect(s.board[0]!.shield).toBe(1);

    // Google Spanner immunizes board from Debt
    s = { ...s, mana: 10 };
    s = playCard(s, 'sp_1');
    s = playCard(s, 'rr_1');
    const afterDebt = startEndTurn({ ...s, sla: 40 });
    expect(afterDebt.sla).toBe(40);

    // eBPF / Cilium strips ATK buffs AND ignores shield to deal 4 piercing damage (5 -> 1)
    const beforeDispel = {
      ...s,
      sla: 40,
      mana: 10,
      phase: 'PLAYER_TURN' as const,
      hasEventDrivenCard: false,
      cardsPlayedThisTurn: 0,
      boss: {
        ...s.boss,
        board: [{ ...s.boss.board[0]!, atk: 6, def: 5, maxDef: 5, shield: 1, maxShield: 1 }],
      },
    };
    const afterEbpf = playCard(beforeDispel, 'eb_1');
    expect(afterEbpf.boss.board[0]!.atk).toBe(3); // stripped back to baseAtk
    expect(afterEbpf.boss.board[0]!.shield).toBe(0);
    expect(afterEbpf.boss.board[0]!.def).toBe(1); // 5 - 4 piercing
    expect(BOSS_CARD_CATALOG.single_server_spike).toBeDefined();
  });
});
