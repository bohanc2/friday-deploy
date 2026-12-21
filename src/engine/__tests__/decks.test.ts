import { describe, expect, it } from 'vitest';
import { PLAYER_CARD_CATALOG } from '../../data/cards';
import { GAME_CONFIG } from '../../types/game';
import {
  addCardToDeck,
  canAddCardToDeck,
  computeManaCurve,
  countCopies,
  getDefaultDeckSlots,
  getRecommendedDeck,
  removeCardFromDeck,
  validateDeck,
} from '../../utils/decks';
import { createInitialState } from '../combatEngine';

describe('20-Card Custom Deck Builder Rules', () => {
  it('enforces exact 20-card deck size and max 3 copies per card', () => {
    const rec = getRecommendedDeck(1);
    expect(rec.length).toBe(GAME_CONFIG.DECK_SIZE);
    expect(validateDeck(rec).valid).toBe(true);

    // Fewer than 20 cards fails validation
    const shortDeck = rec.slice(0, 19);
    const shortCheck = validateDeck(shortDeck);
    expect(shortCheck.valid).toBe(false);
    expect(shortCheck.count).toBe(19);
    expect(shortCheck.reason).toContain('20');

    // More than 3 copies of the same card fails validation
    const dupDeck = [...rec.slice(0, 16), 'redis', 'redis', 'redis', 'redis'];
    const dupCheck = validateDeck(dupDeck);
    expect(dupCheck.valid).toBe(false);
    expect(dupCheck.reason).toContain('3');

    // Unknown template fails validation
    const badDeck = [...rec.slice(0, 19), 'non_existent_card'];
    expect(validateDeck(badDeck).valid).toBe(false);
  });

  it('prevents adding a 4th copy or exceeding 20 cards and removes cleanly', () => {
    let deck: string[] = [];
    deck = addCardToDeck(deck, 'redis');
    deck = addCardToDeck(deck, 'redis');
    deck = addCardToDeck(deck, 'redis');
    expect(countCopies(deck, 'redis')).toBe(3);
    expect(canAddCardToDeck(deck, 'redis')).toBe(false);
    expect(addCardToDeck(deck, 'redis').length).toBe(3);

    deck = removeCardFromDeck(deck, 'redis');
    expect(countCopies(deck, 'redis')).toBe(2);
    expect(canAddCardToDeck(deck, 'redis')).toBe(true);

    // Fill to 20 cards using recommended Stage 2 deck
    const full = getRecommendedDeck(2);
    expect(full.length).toBe(20);
    expect(canAddCardToDeck(full, 'browser_cache')).toBe(false);
    expect(addCardToDeck(full, 'browser_cache').length).toBe(20);
  });

  it('computes Budget mana curve buckets (1, 2, 3, 4, 5, 6+) accurately', () => {
    const sample = [
      'browser_cache', // cost 1
      'bloom_filter', // cost 1
      'memcached', // cost 2
      'redis', // cost 3
      'cassandra', // cost 4
      'cdn', // cost 5
      'sharded_mysql', // cost 6
    ];
    expect(computeManaCurve(sample)).toEqual([2, 1, 1, 1, 1, 1]);
  });

  it('loads a valid custom 20-card deck into combatEngine initial hand + deck', () => {
    const custom = [
      'browser_cache', 'browser_cache', 'browser_cache',
      'memcached', 'memcached', 'memcached',
      'redis', 'redis', 'redis',
      'postgres_sql', 'postgres_sql',
      'mongodb', 'mongodb',
      'neo4j_graph', 'neo4j_graph',
      'cassandra', 'dynamodb',
      'geodns', 'maglev_lb', 'rabbitmq',
    ];
    expect(validateDeck(custom).valid).toBe(true);

    const state = createInitialState(1, 99, true, custom);
    const allIds = [...state.hand, ...state.deck].map((c) => c.templateId).sort();
    expect(allIds).toEqual([...custom].sort());

    // Default slots start with a valid Stage 1 recommended deck in slot1
    const slots = getDefaultDeckSlots();
    expect(slots.length).toBe(3);
    expect(validateDeck(slots[0].cards).valid).toBe(true);
    expect(Object.keys(PLAYER_CARD_CATALOG).length).toBeGreaterThanOrEqual(35);
  });
});
