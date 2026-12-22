import {
  PLAYER_CARD_CATALOG,
  STARTER_OWNED_CARD_IDS,
  getCardTierRarity,
} from '../data/cards';
import { CardTierRarity, CARD_TIER_RARITY_META, GAME_CONFIG } from '../types/game';

export const COLLECTION_STORAGE_KEY = 'friday_deploy_collection_v1';

export interface GachaHistoryEntry {
  pullNumber: number;
  timestamp: number;
  templateId: string;
  name: string;
  rarity: CardTierRarity;
  pullType: 'SINGLE' | 'TEN';
  isNew: boolean;
}

export interface PlayerCollection {
  /** Number of owned copies per templateId */
  ownedCounts: Record<string, number>;
  /** Code Shards currency used for crafting/disenchanting */
  shards: number;
  /** Number of pulls since last APEX card (0..49; pull 50 guarantees APEX) */
  pityCount: number;
  /** Complete untruncated pull history from pull #1 onward */
  gachaHistory: GachaHistoryEntry[];
}

export function getDefaultCollection(): PlayerCollection {
  const ownedCounts: Record<string, number> = {};
  for (const id of STARTER_OWNED_CARD_IDS) {
    ownedCounts[id] = GAME_CONFIG.MAX_COPIES_PER_CARD;
  }
  return {
    ownedCounts,
    shards: 0,
    pityCount: 0,
    gachaHistory: [],
  };
}

export function loadCollection(): PlayerCollection {
  if (typeof window === 'undefined') return getDefaultCollection();
  try {
    const raw = window.localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return getDefaultCollection();
    const parsed = JSON.parse(raw) as Partial<PlayerCollection>;
    const ownedCounts: Record<string, number> = {};
    if (parsed.ownedCounts && typeof parsed.ownedCounts === 'object') {
      for (const [k, v] of Object.entries(parsed.ownedCounts)) {
        if (PLAYER_CARD_CATALOG[k] && typeof v === 'number' && Number.isFinite(v) && v > 0) {
          ownedCounts[k] = Math.floor(v);
        }
      }
    }
    // Guarantee starter basic cards exist so player is never stranded
    for (const id of STARTER_OWNED_CARD_IDS) {
      if (!ownedCounts[id]) ownedCounts[id] = GAME_CONFIG.MAX_COPIES_PER_CARD;
    }
    const gachaHistory: GachaHistoryEntry[] = Array.isArray(parsed.gachaHistory)
      ? parsed.gachaHistory
          .filter(
            (e): e is GachaHistoryEntry =>
              Boolean(e) &&
              typeof e.templateId === 'string' &&
              typeof e.pullNumber === 'number' &&
              (e.rarity === 'BASIC' ||
                e.rarity === 'PLUS' ||
                e.rarity === 'PRIME' ||
                e.rarity === 'APEX')
          )
          .map((e) => ({
            pullNumber: Math.max(1, Math.floor(e.pullNumber)),
            timestamp: Number(e.timestamp) || 0,
            templateId: e.templateId,
            name: typeof e.name === 'string' ? e.name : e.templateId,
            rarity: e.rarity,
            pullType: e.pullType === 'TEN' ? 'TEN' : 'SINGLE',
            isNew: Boolean(e.isNew),
          }))
      : [];
    return {
      ownedCounts,
      shards: Math.max(0, Math.floor(Number(parsed.shards) || 0)),
      pityCount: Math.max(
        0,
        Math.min(GAME_CONFIG.GACHA_APEX_PITY - 1, Math.floor(Number(parsed.pityCount) || 0))
      ),
      gachaHistory,
    };
  } catch {
    return getDefaultCollection();
  }
}

export function saveCollection(col: PlayerCollection): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(col));
  } catch {
    // ignore storage quota errors
  }
}

export function getOwnedCount(col: PlayerCollection, templateId: string): number {
  return col.ownedCounts[templateId] ?? 0;
}

export function getDisenchantValue(templateId: string): number {
  return CARD_TIER_RARITY_META[getCardTierRarity(templateId)].disenchantShards;
}

export function getCraftCost(templateId: string): number {
  return CARD_TIER_RARITY_META[getCardTierRarity(templateId)].craftShards;
}

/**
 * Disenchants exactly 1 copy of `templateId` into Code Shards.
 * Protects starter cards from dropping below 0? Allows disenchanting any owned copy > 0.
 */
export function disenchantCard(
  col: PlayerCollection,
  templateId: string
): { collection: PlayerCollection; shardsGained: number } {
  const owned = getOwnedCount(col, templateId);
  if (owned <= 0 || !PLAYER_CARD_CATALOG[templateId]) {
    return { collection: col, shardsGained: 0 };
  }
  const gain = getDisenchantValue(templateId);
  const nextCounts = { ...col.ownedCounts };
  if (owned === 1) delete nextCounts[templateId];
  else nextCounts[templateId] = owned - 1;
  const updated: PlayerCollection = {
    ...col,
    ownedCounts: nextCounts,
    shards: col.shards + gain,
  };
  saveCollection(updated);
  return { collection: updated, shardsGained: gain };
}

/**
 * Counts all duplicate copies strictly exceeding MAX_COPIES_PER_CARD (2) and total shard yield.
 */
export function previewExcessDisenchant(
  col: PlayerCollection
): { excessCopies: number; totalShards: number } {
  let excessCopies = 0;
  let totalShards = 0;
  for (const [templateId, count] of Object.entries(col.ownedCounts)) {
    const excess = count - GAME_CONFIG.MAX_COPIES_PER_CARD;
    if (excess > 0 && PLAYER_CARD_CATALOG[templateId]) {
      excessCopies += excess;
      totalShards += excess * getDisenchantValue(templateId);
    }
  }
  return { excessCopies, totalShards };
}

/**
 * Disenchants all duplicate copies exceeding MAX_COPIES_PER_CARD (2) across the entire collection.
 */
export function disenchantAllExcess(
  col: PlayerCollection
): { collection: PlayerCollection; excessCopies: number; shardsGained: number } {
  const preview = previewExcessDisenchant(col);
  if (preview.excessCopies === 0) {
    return { collection: col, excessCopies: 0, shardsGained: 0 };
  }
  const nextCounts: Record<string, number> = {};
  for (const [templateId, count] of Object.entries(col.ownedCounts)) {
    nextCounts[templateId] = Math.min(count, GAME_CONFIG.MAX_COPIES_PER_CARD);
  }
  const updated: PlayerCollection = {
    ...col,
    ownedCounts: nextCounts,
    shards: col.shards + preview.totalShards,
  };
  saveCollection(updated);
  return {
    collection: updated,
    excessCopies: preview.excessCopies,
    shardsGained: preview.totalShards,
  };
}

/**
 * Crafts 1 copy of ANY player card (even unowned) by spending Code Shards.
 */
export function craftCard(
  col: PlayerCollection,
  templateId: string
): { collection: PlayerCollection; crafted: boolean; cost: number } {
  if (!PLAYER_CARD_CATALOG[templateId]) {
    return { collection: col, crafted: false, cost: 0 };
  }
  const cost = getCraftCost(templateId);
  if (col.shards < cost) {
    return { collection: col, crafted: false, cost };
  }
  const updated: PlayerCollection = {
    ...col,
    shards: col.shards - cost,
    ownedCounts: {
      ...col.ownedCounts,
      [templateId]: (col.ownedCounts[templateId] ?? 0) + 1,
    },
  };
  saveCollection(updated);
  return { collection: updated, crafted: true, cost };
}
