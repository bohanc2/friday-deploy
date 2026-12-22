import { beforeEach, describe, expect, it } from 'vitest';
import {
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
  STARTER_OWNED_CARD_IDS,
  getCardTierRarity,
  getPlayerCardsByRarity,
} from '../../data/cards';
import { CARD_TIER_RARITY_META, GAME_CONFIG, StageNumber } from '../../types/game';
import {
  PlayerCollection,
  craftCard,
  disenchantAllExcess,
  disenchantCard,
  getDefaultCollection,
  getOwnedCount,
  loadCollection,
  previewExcessDisenchant,
} from '../../utils/collection';
import {
  getBonusBalance,
  getDefaultProgress,
  loadProgress,
  recordBattleOutcome,
} from '../../utils/progress';
import { resetAllGameProgress } from '../../utils/settings';
import {
  claimTutorialPhase1Reward,
  claimTutorialPhase2Reward,
  loadTutorialCompleted,
  loadTutorialPhase1Done,
  loadTutorialPhase2Done,
  loadTutorialPhase2RewardClaimed,
  loadTutorialRewardClaimed,
} from '../../utils/tutorial';
import {
  computeHighestRarity,
  isGachaPullLocked,
  performGachaPull,
  rollGuaranteedPrimeRarity,
  rollIndependentRarity,
} from '../gacha';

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
  return store;
}

describe('Pyramid Card Rarity, Gacha, Project Bonus, Code Shards & Tutorial Reward', () => {
  beforeEach(() => {
    installMockStorage();
  });

  it('matches the confirmed pyramid rarity distribution (25 Basic / 17 Plus / 11 Prime / 4 Apex) and max 2 copies', () => {
    expect(Object.keys(PLAYER_CARD_CATALOG).length).toBe(57);
    expect(getPlayerCardsByRarity('BASIC').length).toBe(25);
    expect(getPlayerCardsByRarity('PLUS').length).toBe(17);
    expect(getPlayerCardsByRarity('PRIME').length).toBe(11);
    expect(getPlayerCardsByRarity('APEX').length).toBe(4);
    expect(STARTER_OWNED_CARD_IDS.length).toBe(8);
    expect(GAME_CONFIG.MAX_COPIES_PER_CARD).toBe(2);

    // Every recommended stage deck strictly respects MAX_COPIES_PER_CARD === 2
    for (let s = 1; s <= 16; s++) {
      const deck = PLAYER_DECK_BY_STAGE[s as StageNumber];
      expect(deck.length).toBe(20);
      const counts = new Map<string, number>();
      for (const id of deck) {
        const next = (counts.get(id) ?? 0) + 1;
        expect(next, `Stage ${s} card ${id} exceeds 2 copies`).toBeLessThanOrEqual(2);
        counts.set(id, next);
      }
    }

    // Spot-check moved cards & former shop Apex cards
    expect(getCardTierRarity('memcached')).toBe('BASIC');
    expect(getCardTierRarity('token_bucket')).toBe('BASIC');
    expect(getCardTierRarity('block_server')).toBe('PLUS');
    expect(getCardTierRarity('fanout_write')).toBe('PLUS');
    expect(getCardTierRarity('kafka')).toBe('PRIME');
    expect(getCardTierRarity('cdn')).toBe('PRIME');
    expect(getCardTierRarity('google_spanner')).toBe('APEX');
    expect(getCardTierRarity('ebpf_cilium')).toBe('APEX');
    expect(getCardTierRarity('envoy_proxy')).toBe('APEX');
    expect(getCardTierRarity('multi_dc')).toBe('APEX');
  });

  it('rolls accurate independent rates, guarantees >=1 PLUS+ on 10-pull, and forces APEX on pull 50', () => {
    // Deterministic seeded PRNG for stable rate verification
    let seed = 1337;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const freq = { BASIC: 0, PLUS: 0, PRIME: 0, APEX: 0 };
    const samples = 20000;
    for (let i = 0; i < samples; i++) {
      freq[rollIndependentRarity(rng)] += 1;
    }
    expect(freq.BASIC / samples).toBeGreaterThan(0.83);
    expect(freq.BASIC / samples).toBeLessThan(0.87);
    expect(freq.PLUS / samples).toBeGreaterThan(0.085);
    expect(freq.PLUS / samples).toBeLessThan(0.115);
    expect(freq.PRIME / samples).toBeGreaterThan(0.035);
    expect(freq.PRIME / samples).toBeLessThan(0.055);
    expect(freq.APEX / samples).toBeGreaterThan(0.002);
    expect(freq.APEX / samples).toBeLessThan(0.009);

    // 10-pull guarantee: even when RNG always rolls BASIC (0.99), slot 10 MUST upgrade to PRIME+ (99.5% PRIME / 0.5% APEX)
    const startCol = getDefaultCollection();
    const guaranteed = performGachaPull(startCol, 10, () => 0.99);
    expect(guaranteed.items.length).toBe(10);
    expect(
      guaranteed.items.some((i) => i.rarity === 'PRIME' || i.rarity === 'APEX')
    ).toBe(true);
    expect(guaranteed.items[9].rarity).toBe('PRIME');
    expect(guaranteed.items[9].isGuaranteedPrime).toBe(true);
    expect(guaranteed.collection.pityCount).toBe(10);

    // Guarantee slot weight check: 99.5% PRIME / 0.5% APEX
    let gPrime = 0;
    let gApex = 0;
    const gSamples = 20000;
    for (let i = 0; i < gSamples; i++) {
      const r = rollGuaranteedPrimeRarity(rng);
      if (r === 'APEX') gApex += 1;
      else if (r === 'PRIME') gPrime += 1;
      else throw new Error(`Unexpected guaranteed rarity: ${r}`);
    }
    expect(gPrime / gSamples).toBeGreaterThan(0.99);
    expect(gApex / gSamples).toBeGreaterThan(0.002);
    expect(gApex / gSamples).toBeLessThan(0.009);

    // Hard 50-pull APEX pity takes priority on 10-pull slot 10 as well
    const nearPityTen = { ...getDefaultCollection(), pityCount: 40 };
    const pityTenRes = performGachaPull(nearPityTen, 10, () => 0.99);
    expect(pityTenRes.items[9].rarity).toBe('APEX');
    expect(pityTenRes.items[9].isPity).toBe(true);
    expect(pityTenRes.collection.pityCount).toBe(0);

    // Hard 50-pull APEX pity
    const nearPity = { ...getDefaultCollection(), pityCount: 49 };
    const pityRes = performGachaPull(nearPity, 1, () => 0.99);
    expect(pityRes.items[0].rarity).toBe('APEX');
    expect(pityRes.items[0].isPity).toBe(true);
    expect(pityRes.collection.pityCount).toBe(0);
    expect(pityRes.highestRarity).toBe('APEX');
  });

  it('awards Project Bonus correctly for first/repeat clears, overtime pay, S-grade, SLA x2, and legacy migration', () => {
    let p = getDefaultProgress();
    expect(getBonusBalance(p)).toBe(0);

    // First clear (no S, no SLA): +$1,000
    const first = recordBattleOutcome(p, 1, 'VICTORY', false, 'A');
    expect(first.bonusChange).toBe(1000);
    expect(getBonusBalance(first.progress)).toBe(1000);
    p = first.progress;

    // Repeat clear with S-grade (no SLA): +$300 repeat + $500 first S = $800
    const repeatS = recordBattleOutcome(p, 1, 'VICTORY', false, 'S');
    expect(repeatS.bonusChange).toBe(800);
    expect(repeatS.earnedSGradeBonus).toBe(true);
    p = repeatS.progress;

    // Repeat clear again with S-grade AND 99.999% SLA: $300 * 2 = $600 (no duplicate S bonus!)
    const repeatSla = recordBattleOutcome(p, 1, 'VICTORY', true, 'S');
    expect(repeatSla.bonusChange).toBe(600);
    expect(repeatSla.earnedSGradeBonus).toBe(false);
    p = repeatSla.progress;

    // First clear WITH 99.999% SLA and S-grade: $1,000 * 2 + $500 = $2,500
    const stage2Sla = recordBattleOutcome(p, 2, 'VICTORY', true, 'S');
    expect(stage2Sla.bonusChange).toBe(2500);
    p = stage2Sla.progress;

    // Defeat without SLA: +$150 Overtime Pay
    const normalLoss = recordBattleOutcome(p, 3, 'DEFEAT', false);
    expect(normalLoss.bonusChange).toBe(150);
    expect(normalLoss.overtimePay).toBe(true);
    p = normalLoss.progress;

    // Defeat WITH SLA signed: $0 Overtime Pay (cancelled!)
    const slaLoss = recordBattleOutcome(p, 3, 'DEFEAT', true);
    expect(slaLoss.bonusChange).toBe(0);
    expect(slaLoss.overtimePay).toBe(false);

    // Legacy trophy save migration: 3 cleared stages (90 trophies) * $20 = $1,800
    window.localStorage.setItem(
      'friday_deploy_progress_v1',
      JSON.stringify({ unlockedStage: 4, clearedStages: [1, 2, 3], trophyDelta: 0 })
    );
    const migrated = loadProgress();
    expect(migrated.bonusMigrated).toBe(true);
    expect(getBonusBalance(migrated)).toBe(1800);
  });

  it('supports single disenchant, excess duplicate mass-disenchant, and crafting unowned cards', () => {
    expect(CARD_TIER_RARITY_META.BASIC.disenchantShards).toBe(5);
    expect(CARD_TIER_RARITY_META.BASIC.craftShards).toBe(20);
    expect(CARD_TIER_RARITY_META.PLUS.disenchantShards).toBe(20);
    expect(CARD_TIER_RARITY_META.PLUS.craftShards).toBe(80);
    expect(CARD_TIER_RARITY_META.PRIME.disenchantShards).toBe(80);
    expect(CARD_TIER_RARITY_META.PRIME.craftShards).toBe(320);
    expect(CARD_TIER_RARITY_META.APEX.disenchantShards).toBe(300);
    expect(CARD_TIER_RARITY_META.APEX.craftShards).toBe(1200);

    let col: PlayerCollection = {
      ...getDefaultCollection(),
      ownedCounts: {
        browser_cache: 4, // 2 excess BASIC -> 2 * 5 = 10
        redis: 3,         // 1 excess PLUS  -> 1 * 20 = 20
        kafka: 3,         // 1 excess PRIME -> 1 * 80 = 80
        google_spanner: 3, // 1 excess APEX -> 1 * 300 = 300
      },
      shards: 1000,
    };

    const preview = previewExcessDisenchant(col);
    expect(preview.excessCopies).toBe(5);
    expect(preview.totalShards).toBe(410);

    const mass = disenchantAllExcess(col);
    expect(mass.excessCopies).toBe(5);
    expect(mass.shardsGained).toBe(410);
    col = mass.collection;
    expect(col.shards).toBe(1410);
    expect(getOwnedCount(col, 'browser_cache')).toBe(2);
    expect(getOwnedCount(col, 'redis')).toBe(2);
    expect(getOwnedCount(col, 'kafka')).toBe(2);
    expect(getOwnedCount(col, 'google_spanner')).toBe(2);

    // Single disenchant
    const single = disenchantCard(col, 'redis');
    expect(single.shardsGained).toBe(20);
    col = single.collection;
    expect(getOwnedCount(col, 'redis')).toBe(1);
    expect(col.shards).toBe(1430);

    // Craft unowned APEX card (multi_dc costs 1200 shards)
    expect(getOwnedCount(col, 'multi_dc')).toBe(0);
    const crafted = craftCard(col, 'multi_dc');
    expect(crafted.crafted).toBe(true);
    expect(crafted.cost).toBe(1200);
    expect(getOwnedCount(crafted.collection, 'multi_dc')).toBe(1);
    expect(crafted.collection.shards).toBe(230);

    // Insufficient shards prevents crafting another APEX
    const failed = craftCard(crafted.collection, 'envoy_proxy');
    expect(failed.crafted).toBe(false);
    expect(getOwnedCount(failed.collection, 'envoy_proxy')).toBe(0);
  });

  it('awards $1,000 for each of the two tutorial phases ($2,000 total) and prevents duplicate claims', () => {
    expect(loadTutorialPhase1Done()).toBe(false);
    expect(loadTutorialPhase2Done()).toBe(false);
    expect(loadTutorialCompleted()).toBe(false);
    expect(loadTutorialRewardClaimed()).toBe(false);
    expect(loadTutorialPhase2RewardClaimed()).toBe(false);

    // Phase 1 grants $1,000 once
    const p1First = claimTutorialPhase1Reward();
    expect(p1First.claimedNow).toBe(true);
    expect(p1First.bonusAwarded).toBe(1000);
    expect(loadTutorialPhase1Done()).toBe(true);
    expect(loadTutorialCompleted()).toBe(true);
    expect(loadTutorialRewardClaimed()).toBe(true);

    const p1Second = claimTutorialPhase1Reward();
    expect(p1Second.claimedNow).toBe(false);
    expect(p1Second.bonusAwarded).toBe(0);

    // Phase 2 independently grants $1,000 once (total $2,000)
    const p2First = claimTutorialPhase2Reward();
    expect(p2First.claimedNow).toBe(true);
    expect(p2First.bonusAwarded).toBe(1000);
    expect(loadTutorialPhase2Done()).toBe(true);
    expect(loadTutorialPhase2RewardClaimed()).toBe(true);

    const p2Second = claimTutorialPhase2Reward();
    expect(p2Second.claimedNow).toBe(false);
    expect(p2Second.bonusAwarded).toBe(0);

    // Reset wipes both phase flags and reward claims
    resetAllGameProgress();
    expect(loadTutorialPhase1Done()).toBe(false);
    expect(loadTutorialPhase2Done()).toBe(false);
    expect(loadTutorialRewardClaimed()).toBe(false);
    expect(loadTutorialPhase2RewardClaimed()).toBe(false);
  });

  it('computes highest rarity across all combinations accurately', () => {
    expect(computeHighestRarity([])).toBe('BASIC');
    expect(computeHighestRarity(['BASIC', 'BASIC'])).toBe('BASIC');
    expect(computeHighestRarity(['BASIC', 'PLUS', 'BASIC'])).toBe('PLUS');
    expect(computeHighestRarity(['PLUS', 'PRIME', 'BASIC'])).toBe('PRIME');
    expect(computeHighestRarity(['BASIC', 'APEX', 'PRIME'])).toBe('APEX');
  });

  it('locks gacha pull buttons during downloading or while any card remains unflipped', () => {
    expect(isGachaPullLocked(false, false, [])).toBe(false);
    expect(isGachaPullLocked(false, true, [])).toBe(true);
    expect(isGachaPullLocked(true, true, [true, true])).toBe(true);
    expect(isGachaPullLocked(true, false, [false, false])).toBe(true);
    expect(isGachaPullLocked(true, false, [true, false, true])).toBe(true);
    expect(isGachaPullLocked(true, false, [true, true, true])).toBe(false);
  });

  it('logs complete untruncated gacha history across single and 10-pulls and clears on reset', () => {
    let col = getDefaultCollection();
    expect(col.gachaHistory).toEqual([]);

    // 1 single pull
    const s1 = performGachaPull(col, 1, () => 0.99);
    col = s1.collection;
    expect(col.gachaHistory.length).toBe(1);
    expect(col.gachaHistory[0].pullNumber).toBe(1);
    expect(col.gachaHistory[0].pullType).toBe('SINGLE');

    // 12 ten-pulls => 121 total untruncated history entries (> 100)
    for (let i = 0; i < 12; i++) {
      const batch = performGachaPull(col, 10, () => 0.5);
      col = batch.collection;
    }
    expect(col.gachaHistory.length).toBe(121);
    expect(col.gachaHistory[0].pullNumber).toBe(1);
    expect(col.gachaHistory[1].pullType).toBe('TEN');
    expect(col.gachaHistory[120].pullNumber).toBe(121);

    // Reload from storage verifies zero truncation
    const reloaded = loadCollection();
    expect(reloaded.gachaHistory.length).toBe(121);
    expect(reloaded.gachaHistory[120].pullNumber).toBe(121);

    // Reset clears history cleanly
    resetAllGameProgress();
    const afterReset = loadCollection();
    expect(afterReset.gachaHistory).toEqual([]);
    expect(afterReset.pityCount).toBe(0);
  });
});
