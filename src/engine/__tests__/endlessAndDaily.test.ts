import { describe, expect, it } from 'vitest';
import { getDailyChallenge } from '../../data/daily';
import { ENDLESS_STARTER_DECK } from '../../data/endless';
import {
  advanceEndlessToNextWave,
  createDailyIncidentState,
  createEndlessRunState,
  createInitialState,
  getEffectiveCardCost,
  pickEndlessRewardCard,
  pickEndlessRewardRelic,
  playCard,
  startEndTurn,
} from '../combatEngine';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import {
  getDefaultDailyProgress,
  isDailyCompletedOn,
  markDailyCompleted,
} from '../../utils/dailyProgress';
import {
  getDefaultEndlessProgress,
  recordEndlessRun,
} from '../../utils/endlessProgress';
import { buildDailyShareReport, determineDailyTitle } from '../../utils/shareReport';

describe('Endless IPO & Daily P0 Incident Modes', () => {
  it('generates deterministic Daily P0 Challenges from YYYY-MM-DD date seeds', () => {
    const dayA1 = getDailyChallenge('2026-12-20');
    const dayA2 = getDailyChallenge('2026-12-20');
    const dayB = getDailyChallenge('2026-12-21');

    expect(dayA1).toEqual(dayA2);
    expect(dayA1.seed).not.toBe(dayB.seed);
    expect(dayA1.dateStr).toBe('2026-12-20');
    expect(dayA1.deckTemplateIds.length).toBeGreaterThanOrEqual(12);

    // Fallback default 20-card deck works when no valid custom deck is provided
    const dailyState = createDailyIncidentState('2026-12-20');
    expect(dailyState.mode).toBe('DAILY');
    expect(dailyState.screen).toBe('COMBAT');
    expect(dailyState.hand.length + dailyState.deck.length).toBe(20);
  });

  it('runs Endless IPO starter 10-card deck, +25 SLA wave heal, unbounded card picks, and relics', () => {
    let run = createEndlessRunState(12345);
    expect(run.mode).toBe('ENDLESS');
    expect(run.endlessRun?.wave).toBe(1);
    expect(run.endlessRun?.runDeckIds.length).toBe(10);
    expect(ENDLESS_STARTER_DECK.length).toBe(10);
    expect(run.hand.length + run.deck.length).toBe(10);

    // Wave 1 reward: pick a card -> goes straight to Wave 2 and heals SLA +15 (30% of 50)
    run = {
      ...run,
      sla: 20,
      screen: 'ENDLESS_REWARD',
      phase: 'GAME_OVER',
      endlessRun: {
        ...run.endlessRun!,
        rewardCards: ['redis', 'kafka', 'cdn'],
        rewardRelics: [],
        cardPicked: false,
        relicPicked: true,
      },
    };
    const w2 = pickEndlessRewardCard(run, 'redis', 54321);
    expect(w2.screen).toBe('COMBAT');
    expect(w2.endlessRun?.wave).toBe(2);
    expect(w2.endlessRun?.runDeckIds.length).toBe(11);
    expect(w2.sla).toBe(35); // 20 + 15

    // Even Wave 2 reward: pick card, then pick relic (`aws_free_tier`) -> Wave 3 starts with +1 mana!
    let w2Reward = {
      ...w2,
      sla: 25,
      screen: 'ENDLESS_REWARD' as const,
      phase: 'GAME_OVER' as const,
      endlessRun: {
        ...w2.endlessRun!,
        rewardCards: ['kafka', 'cdn', 'auto_scaling'],
        rewardRelics: ['aws_free_tier', 'senior_dba', 'pagerduty_alerts'] as const,
        cardPicked: false,
        relicPicked: false,
      },
    };
    // Cast mutable copy for helper
    const pickedCard = pickEndlessRewardCard(
      {
        ...w2Reward,
        endlessRun: {
          ...w2Reward.endlessRun,
          rewardRelics: [...w2Reward.endlessRun.rewardRelics],
        },
      },
      'kafka',
      999
    );
    expect(pickedCard.screen).toBe('ENDLESS_REWARD');
    expect(pickedCard.endlessRun?.cardPicked).toBe(true);

    const w3 = pickEndlessRewardRelic(pickedCard, 'aws_free_tier', 999);
    expect(w3.screen).toBe('COMBAT');
    expect(w3.endlessRun?.wave).toBe(3);
    expect(w3.endlessRun?.relics).toContain('aws_free_tier');
    expect(w3.mana).toBe(3); // base 2 + 1 from aws_free_tier
    expect(w3.sla).toBe(40); // 25 + 15

    // Verify senior_dba (+2 DEF on DATABASE) and pagerduty_alerts (-2 Debt damage)
    let relicTest = advanceEndlessToNextWave(
      {
        ...w3,
        endlessRun: {
          ...w3.endlessRun!,
          relics: ['senior_dba', 'pagerduty_alerts', 'chaos_engineering'],
        },
      },
      777
    );
    expect(relicTest.hand.length).toBe(5); // 4 base + 1 chaos_engineering
    relicTest = {
      ...relicTest,
      sla: 40,
      mana: 10,
      hand: [
        { ...PLAYER_CARD_CATALOG.postgres_sql, instanceId: 'pg_rel' },
        { ...PLAYER_CARD_CATALOG.read_replica, instanceId: 'rr_rel' },
      ],
    };
    relicTest = playCard(relicTest, 'pg_rel');
    relicTest = playCard(relicTest, 'rr_rel');
    expect(relicTest.board[0]!.def).toBe(PLAYER_CARD_CATALOG.postgres_sql.def + 2);
    expect(relicTest.board[1]!.def).toBe(PLAYER_CARD_CATALOG.read_replica.def + 2);
    const afterEnd = startEndTurn(relicTest);
    // Debt normally deals 3, reduced by 2 via pagerduty_alerts -> 1!
    expect(afterEnd.sla).toBe(39);

    // FinOps discount relic test (-1 on cost >= 4)
    const discountState = {
      ...relicTest,
      endlessRun: { ...relicTest.endlessRun!, relics: ['finops_discount' as const] },
    };
    expect(
      getEffectiveCardCost(discountState, {
        ...PLAYER_CARD_CATALOG.cdn,
        instanceId: 'c_disc',
      })
    ).toBe(PLAYER_CARD_CATALOG.cdn.cost - 1);

    // Endless high score tracking
    let ep = getDefaultEndlessProgress();
    ep = recordEndlessRun(ep, 4);
    expect(ep.bestWave).toBe(4);
    expect(ep.bestAvailability).toBe('99.95%');
    expect(ep.totalRuns).toBe(1);
    ep = recordEndlessRun(ep, 2);
    expect(ep.bestWave).toBe(4);
    expect(ep.totalRuns).toBe(2);
  });

  it('tracks Daily streaks accurately and formats Wordle-style share report', () => {
    let dp = getDefaultDailyProgress();
    expect(isDailyCompletedOn(dp, '2026-12-20')).toBe(false);

    dp = markDailyCompleted(dp, '2026-12-20');
    expect(dp.streak).toBe(1);
    expect(isDailyCompletedOn(dp, '2026-12-20')).toBe(true);

    // Same-day repeat is idempotent
    dp = markDailyCompleted(dp, '2026-12-20');
    expect(dp.streak).toBe(1);

    // Consecutive day increments streak
    dp = markDailyCompleted(dp, '2026-12-21');
    expect(dp.streak).toBe(2);

    // Missed a day resets streak to 1
    dp = markDailyCompleted(dp, '2026-12-23');
    expect(dp.streak).toBe(1);

    // Share report format check
    const base = createInitialState(1, 42, true);
    const finished = {
      ...base,
      mode: 'DAILY' as const,
      turn: 4,
      sla: 50,
      maxSla: 50,
      matchStats: {
        ...base.matchStats,
        totalBudgetSpent: 16,
        maxChainLength: 4,
        bestChainNames: [
          { templateId: 'cdn', name: 'Cloudflare CDN', tier: 1 },
          { templateId: 'nginx_lb', name: 'Nginx LB', tier: 2 },
          { templateId: 'redis', name: 'Redis', tier: 3 },
          { templateId: 'kafka', name: 'Apache Kafka', tier: 4 },
        ],
      },
    };
    expect(determineDailyTitle(finished)).toBe('五個九守護者');
    const report = buildDailyShareReport(finished, '2026-12-20');
    expect(report).toContain('🔥 Friday Deploy Daily #2026-12-20');
    expect(report).toContain('SLA: 50/50 | 💰 總花費: $16 | ⏱️ 4 回合解決');
    expect(report).toContain('🟦CDN ➔ 🟨LB ➔ 🟥Redis ➔ 🟩Kafka');
    expect(report).toContain('🏅 評級：S (100分)');
    expect(report).toContain('🏆 稱號：五個九守護者');
    expect(report).toContain('https://bohanc2.github.io/friday-deploy/');
  });
});
