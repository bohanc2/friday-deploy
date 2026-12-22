import { getCardTierRarity, getPlayerCardsByRarity } from '../data/cards';
import { CardTierRarity, GAME_CONFIG } from '../types/game';
import { PlayerCollection, saveCollection } from '../utils/collection';

export interface GachaPullItem {
  templateId: string;
  rarity: CardTierRarity;
  isNew: boolean;
  isPity: boolean;
  isGuaranteedPlus: boolean;
}

export interface GachaPullResult {
  items: GachaPullItem[];
  highestRarity: CardTierRarity;
  collection: PlayerCollection;
}

const RARITY_RANK: Record<CardTierRarity, number> = {
  BASIC: 0,
  PLUS: 1,
  PRIME: 2,
  APEX: 3,
};

/**
 * Rolls independent rarity tier:
 * BASIC 85% | PLUS 10% | PRIME 4.5% | APEX 0.5%
 */
export function rollIndependentRarity(rng: () => number = Math.random): CardTierRarity {
  const r = rng();
  if (r < 0.005) return 'APEX';
  if (r < 0.05) return 'PRIME';
  if (r < 0.15) return 'PLUS';
  return 'BASIC';
}

/**
 * Rolls a guaranteed PLUS+ rarity tier proportionally (10% PLUS, 4.5% PRIME, 0.5% APEX out of 15%).
 */
export function rollGuaranteedPlusRarity(rng: () => number = Math.random): CardTierRarity {
  const r = rng() * 0.15;
  if (r < 0.005) return 'APEX';
  if (r < 0.05) return 'PRIME';
  return 'PLUS';
}

function pickCardFromTier(
  rarity: CardTierRarity,
  rng: () => number = Math.random
): string {
  const pool = getPlayerCardsByRarity(rarity);
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx].templateId;
}

/**
 * Performs a single ($100) or 10-pull ($1,000) gacha opening:
 * - Independent rates: BASIC 85% / PLUS 10% / PRIME 4.5% / APEX 0.5%
 * - 10-pull guarantee: if none of the 10 pulls rolled PLUS+, the 10th slot upgrades to PLUS+
 * - Hard APEX pity: the 50th pull without APEX strictly forces APEX and resets pityCount to 0
 */
export function performGachaPull(
  current: PlayerCollection,
  count: 1 | 10,
  rng: () => number = Math.random
): GachaPullResult {
  let pity = current.pityCount;
  const nextCounts: Record<string, number> = { ...current.ownedCounts };
  const rawPulls: Array<{
    rarity: CardTierRarity;
    isPity: boolean;
    isGuaranteedPlus: boolean;
  }> = [];

  for (let i = 0; i < count; i++) {
    const nextPullNum = pity + 1;
    let rarity: CardTierRarity;
    let isPity = false;

    if (nextPullNum >= GAME_CONFIG.GACHA_APEX_PITY) {
      rarity = 'APEX';
      isPity = true;
    } else {
      rarity = rollIndependentRarity(rng);
    }

    if (rarity === 'APEX') pity = 0;
    else pity = nextPullNum;

    rawPulls.push({ rarity, isPity, isGuaranteedPlus: false });
  }

  // Ten-pull guarantee: at least 1 card must be PLUS or higher!
  if (
    count === 10 &&
    !rawPulls.some((p) => RARITY_RANK[p.rarity] >= RARITY_RANK.PLUS)
  ) {
    const upgraded = rollGuaranteedPlusRarity(rng);
    rawPulls[9] = {
      rarity: upgraded,
      isPity: false,
      isGuaranteedPlus: true,
    };
    if (upgraded === 'APEX') {
      pity = 0;
    }
  }

  let highestRarity: CardTierRarity = 'BASIC';
  const items: GachaPullItem[] = rawPulls.map((pull) => {
    const templateId = pickCardFromTier(pull.rarity, rng);
    const actualRarity = getCardTierRarity(templateId);
    const isNew = (nextCounts[templateId] ?? 0) === 0;
    nextCounts[templateId] = (nextCounts[templateId] ?? 0) + 1;
    if (RARITY_RANK[actualRarity] > RARITY_RANK[highestRarity]) {
      highestRarity = actualRarity;
    }
    return {
      templateId,
      rarity: actualRarity,
      isNew,
      isPity: pull.isPity,
      isGuaranteedPlus: pull.isGuaranteedPlus,
    };
  });

  const updated: PlayerCollection = {
    ...current,
    ownedCounts: nextCounts,
    pityCount: pity,
  };
  saveCollection(updated);

  return {
    items,
    highestRarity,
    collection: updated,
  };
}
