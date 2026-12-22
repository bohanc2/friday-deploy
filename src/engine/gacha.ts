import {
  PLAYER_CARD_CATALOG,
  getCardTierRarity,
  getPlayerCardsByRarity,
} from '../data/cards';
import { CardTierRarity, GAME_CONFIG } from '../types/game';
import { GachaHistoryEntry, PlayerCollection, saveCollection } from '../utils/collection';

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

/** Returns the highest rarity tier present in a pull batch (defaults to BASIC). */
export function computeHighestRarity(rarities: readonly CardTierRarity[]): CardTierRarity {
  let highest: CardTierRarity = 'BASIC';
  for (const r of rarities) {
    if (RARITY_RANK[r] > RARITY_RANK[highest]) {
      highest = r;
    }
  }
  return highest;
}

/** Pull buttons stay locked while downloading OR while any card in the current pack is unflipped. */
export function isGachaPullLocked(
  hasPendingPack: boolean,
  isDownloading: boolean,
  revealed: readonly boolean[]
): boolean {
  if (isDownloading) return true;
  if (!hasPendingPack) return false;
  return revealed.length > 0 && revealed.some((open) => !open);
}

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

  const now = Date.now();
  const basePullNumber = current.gachaHistory.length;
  const pullType: 'SINGLE' | 'TEN' = count === 10 ? 'TEN' : 'SINGLE';
  const newHistoryEntries: GachaHistoryEntry[] = [];

  const items: GachaPullItem[] = rawPulls.map((pull, idx) => {
    const templateId = pickCardFromTier(pull.rarity, rng);
    const actualRarity = getCardTierRarity(templateId);
    const isNew = (nextCounts[templateId] ?? 0) === 0;
    nextCounts[templateId] = (nextCounts[templateId] ?? 0) + 1;
    newHistoryEntries.push({
      pullNumber: basePullNumber + idx + 1,
      timestamp: now,
      templateId,
      name: PLAYER_CARD_CATALOG[templateId]?.name ?? templateId,
      rarity: actualRarity,
      pullType,
      isNew,
    });
    return {
      templateId,
      rarity: actualRarity,
      isNew,
      isPity: pull.isPity,
      isGuaranteedPlus: pull.isGuaranteedPlus,
    };
  });

  const highestRarity = computeHighestRarity(items.map((it) => it.rarity));

  const updated: PlayerCollection = {
    ...current,
    ownedCounts: nextCounts,
    pityCount: pity,
    gachaHistory: [...current.gachaHistory, ...newHistoryEntries],
  };
  saveCollection(updated);

  return {
    items,
    highestRarity,
    collection: updated,
  };
}
