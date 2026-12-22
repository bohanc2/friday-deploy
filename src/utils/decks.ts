import { PLAYER_CARD_CATALOG, PLAYER_DECK_BY_STAGE } from '../data/cards';
import { GAME_CONFIG, StageNumber } from '../types/game';

const STORAGE_KEY = 'friday_deploy_decks_v1';

export type DeckSlotId = 'slot1' | 'slot2' | 'slot3';

export interface CustomDeckSlot {
  id: DeckSlotId;
  name: string;
  cards: string[];
}

export interface DeckValidationResult {
  valid: boolean;
  count: number;
  reason?: string;
}

export function getDefaultDeckSlots(): CustomDeckSlot[] {
  return [
    { id: 'slot1', name: '自訂 1', cards: [...PLAYER_DECK_BY_STAGE[1]] },
    { id: 'slot2', name: '自訂 2', cards: [] },
    { id: 'slot3', name: '自訂 3', cards: [] },
  ];
}

export function loadDeckSlots(): CustomDeckSlot[] {
  if (typeof window === 'undefined') return getDefaultDeckSlots();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultDeckSlots();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 3) return getDefaultDeckSlots();
    return parsed.map((slot, idx) => {
      const id = (`slot${idx + 1}` as DeckSlotId);
      const cards = Array.isArray(slot?.cards)
        ? slot.cards.filter((c: unknown): c is string => typeof c === 'string' && Boolean(PLAYER_CARD_CATALOG[c]))
        : [];
      return {
        id,
        name: typeof slot?.name === 'string' && slot.name.trim() ? slot.name : `自訂 ${idx + 1}`,
        cards: cards.slice(0, GAME_CONFIG.DECK_SIZE),
      };
    });
  } catch {
    return getDefaultDeckSlots();
  }
}

export function saveDeckSlots(slots: CustomDeckSlot[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // ignore storage errors
  }
}

export function countCopies(cards: string[], templateId: string): number {
  let c = 0;
  for (const id of cards) {
    if (id === templateId) c++;
  }
  return c;
}

export function canAddCardToDeck(
  cards: string[],
  templateId: string,
  maxUnlockedStage: StageNumber = 16,
  shopUnlockedCardIds: string[] = [],
  ownedCounts?: Record<string, number>
): boolean {
  const def = PLAYER_CARD_CATALOG[templateId];
  if (!def) return false;
  if (def.shopExclusive && !shopUnlockedCardIds.includes(templateId)) return false;
  if (!ownedCounts && (def.unlockStage ?? 1) > maxUnlockedStage) return false;
  if (cards.length >= GAME_CONFIG.DECK_SIZE) return false;
  const maxAllowed = ownedCounts
    ? Math.min(ownedCounts[templateId] ?? 0, GAME_CONFIG.MAX_COPIES_PER_CARD)
    : GAME_CONFIG.MAX_COPIES_PER_CARD;
  if (countCopies(cards, templateId) >= maxAllowed) return false;
  return true;
}

export function addCardToDeck(
  cards: string[],
  templateId: string,
  maxUnlockedStage: StageNumber = 16,
  shopUnlockedCardIds: string[] = [],
  ownedCounts?: Record<string, number>
): string[] {
  if (
    !canAddCardToDeck(
      cards,
      templateId,
      maxUnlockedStage,
      shopUnlockedCardIds,
      ownedCounts
    )
  ) {
    return cards;
  }
  return [...cards, templateId];
}

export function removeCardFromDeck(cards: string[], templateId: string): string[] {
  const idx = cards.indexOf(templateId);
  if (idx === -1) return cards;
  return [...cards.slice(0, idx), ...cards.slice(idx + 1)];
}

export function validateDeck(
  cards: string[],
  ownedCounts?: Record<string, number>
): DeckValidationResult {
  const count = cards.length;
  if (count !== GAME_CONFIG.DECK_SIZE) {
    return {
      valid: false,
      count,
      reason: `牌組需滿 ${GAME_CONFIG.DECK_SIZE} 張才能出戰（目前 ${count} / ${GAME_CONFIG.DECK_SIZE}）`,
    };
  }
  const freq = new Map<string, number>();
  for (const id of cards) {
    if (!PLAYER_CARD_CATALOG[id]) {
      return { valid: false, count, reason: `包含無效卡牌：${id}` };
    }
    const next = (freq.get(id) ?? 0) + 1;
    if (next > GAME_CONFIG.MAX_COPIES_PER_CARD) {
      return {
        valid: false,
        count,
        reason: `${PLAYER_CARD_CATALOG[id].name} 超過上限 ${GAME_CONFIG.MAX_COPIES_PER_CARD} 張`,
      };
    }
    if (ownedCounts && next > (ownedCounts[id] ?? 0)) {
      return {
        valid: false,
        count,
        reason: `${PLAYER_CARD_CATALOG[id].name} 超過上限 ${ownedCounts[id] ?? 0} 張`,
      };
    }
    freq.set(id, next);
  }
  return { valid: true, count };
}

/**
 * Returns Budget cost distribution across 6 buckets: 1, 2, 3, 4, 5, 6+
 */
export function computeManaCurve(cards: string[]): number[] {
  const buckets = [0, 0, 0, 0, 0, 0];
  for (const id of cards) {
    const def = PLAYER_CARD_CATALOG[id];
    if (!def) continue;
    const idx = Math.min(5, Math.max(0, def.cost - 1));
    buckets[idx] += 1;
  }
  return buckets;
}

export function getRecommendedDeck(stage: StageNumber): string[] {
  return [...(PLAYER_DECK_BY_STAGE[stage] ?? PLAYER_DECK_BY_STAGE[1])];
}
