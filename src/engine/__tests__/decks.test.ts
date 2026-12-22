import { describe, expect, it } from 'vitest';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
  getCardsUnlockedAtStage,
  getUnlockedPlayerCards,
} from '../../data/cards';
import { BRAND_SLUGS, CARD_VISUAL_KEYS } from '../../components/CardArt';
import { GAME_CONFIG, StageNumber } from '../../types/game';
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
import { createInitialState, playCard } from '../combatEngine';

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

  it('unlocks at least 9 distinct cards at Stage 1 and enforces chapter progression locks', () => {
    const stage1Cards = getUnlockedPlayerCards(1);
    expect(stage1Cards.length).toBeGreaterThanOrEqual(9);
    // Max possible deck size with Stage 1 cards must be >= 20
    expect(stage1Cards.length * GAME_CONFIG.MAX_COPIES_PER_CARD).toBeGreaterThanOrEqual(
      GAME_CONFIG.DECK_SIZE
    );

    // Every stage has valid unlockStage (1..16) and recommended decks only use unlocked cards
    for (let s = 1; s <= 16; s++) {
      const stage = s as StageNumber;
      const unlockedHere = getCardsUnlockedAtStage(stage);
      expect(unlockedHere.length, `Stage ${s} should unlock at least 1 card`).toBeGreaterThanOrEqual(1);
      for (const id of PLAYER_DECK_BY_STAGE[stage]) {
        const card = PLAYER_CARD_CATALOG[id];
        expect(
          (card.unlockStage ?? 1) <= stage,
          `Stage ${s} deck uses locked card ${id} (unlockStage=${card.unlockStage})`
        ).toBe(true);
      }
    }

    // Cannot add a Stage 4 card (token_bucket) while unlockedStage === 1
    expect(canAddCardToDeck([], 'token_bucket', 1)).toBe(false);
    expect(addCardToDeck([], 'token_bucket', 1)).toEqual([]);
    // Can add once Stage 4 is unlocked
    expect(canAddCardToDeck([], 'token_bucket', 4)).toBe(true);
    expect(addCardToDeck([], 'token_bucket', 4)).toEqual(['token_bucket']);
  });

  it('guarantees strictly unique icons and brand logos across all player and boss cards', () => {
    const allCards = [
      ...Object.values(PLAYER_CARD_CATALOG),
      ...Object.values(BOSS_CARD_CATALOG),
    ];
    const seenKeys = new Set<string>();
    for (const card of allCards) {
      const key = CARD_VISUAL_KEYS[card.templateId];
      expect(key, `Missing CARD_VISUAL_KEYS entry for ${card.templateId}`).toBeDefined();
      expect(
        seenKeys.has(key),
        `Duplicate icon key "${key}" detected on ${card.templateId}`
      ).toBe(false);
      seenKeys.add(key);
    }

    // Ensure every real product brand slug is also strictly unique
    const slugs = Object.values(BRAND_SLUGS);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('marks all algorithms and protocols as Strategy SPELL cards and records them in activeStrategies', () => {
    const mustBeSpells = [
      'fixed_window',
      'token_bucket',
      'leaking_bucket',
      'sliding_window_log',
      'bloom_filter',
      'consistent_hashing',
      'virtual_nodes',
      'quorum_consensus',
      'gossip_protocol',
      'merkle_tree',
      'hinted_handoff',
      'uuid_v4',
      'snowflake_id',
      'base62_encoder',
      'heartbeat_mgr',
      'fanout_write',
      'fanout_read',
      'delta_sync',
      'backpressure',
      'trie_tree',
      'abr_hls',
      'qps_calculator',
      'api_contract',
      'k8s_hpa',
    ];
    for (const id of mustBeSpells) {
      const card = PLAYER_CARD_CATALOG[id];
      expect(card.kind, `${id} must be SPELL (Strategy)`).toBe('SPELL');
      expect(card.atk).toBe(0);
      expect(card.def).toBe(0);
      expect(card.spellEffect).toBeDefined();
    }

    // All ALGO category cards must be Strategy spells
    for (const card of Object.values(PLAYER_CARD_CATALOG)) {
      if (card.category === 'ALGO') {
        expect(card.kind, `ALGO card ${card.templateId} must be SPELL`).toBe('SPELL');
      }
    }

    // Casting a Strategy card activates it in state.activeStrategies for combos
    let state = createInitialState(5, 42, true);
    state = {
      ...state,
      mana: 10,
      hand: [{ ...PLAYER_CARD_CATALOG.consistent_hashing, instanceId: 'ch_1' }],
    };
    state = playCard(state, 'ch_1');
    expect(state.board.filter(Boolean).length).toBe(0);
    expect(state.activeStrategies).toContain('consistent_hashing');
  });
});
