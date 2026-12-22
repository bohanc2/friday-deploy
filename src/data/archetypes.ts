import { PLAYER_CARD_CATALOG, getCardTierRarity } from './cards';
import { CardTierRarity, DeckArchetype, GameMode } from '../types/game';

export const MAX_ACTIVE_ARCHETYPES = 2;

export const RARITY_WEIGHT: Record<CardTierRarity, number> = {
  BASIC: 0,
  PLUS: 1,
  PRIME: 2,
  APEX: 3,
};

export const MAX_POSSIBLE_ARCHETYPE_WEIGHT = 15; // 5 cards × APEX(3)

export type ArchetypeTier = 'STARTER' | 'INTERMEDIATE' | 'ELITE';

export interface ArchetypeDef {
  id: DeckArchetype;
  icon: string;
  color: string;
  cards: readonly [string, string, string, string, string];
  weight: number;
  tier: ArchetypeTier;
}

function sumWeight(cards: readonly string[]): number {
  return cards.reduce((acc, id) => acc + RARITY_WEIGHT[getCardTierRarity(id)], 0);
}

function classifyTier(weight: number): ArchetypeTier {
  if (weight >= 7) return 'ELITE';
  if (weight >= 5) return 'INTERMEDIATE';
  return 'STARTER';
}

const RAW_ARCHETYPES: Array<Omit<ArchetypeDef, 'weight' | 'tier'>> = [
  {
    id: 'EDGE_CACHE',
    icon: '🟦',
    color: '#38bdf8',
    cards: ['browser_cache', 'nginx_lb', 'memcached', 'redis', 'cdn'],
  },
  {
    id: 'ASYNC_PEAK',
    icon: '🟨',
    color: '#f59e0b',
    cards: ['backpressure', 'token_bucket', 'rabbitmq', 'dlq_retry', 'kafka'],
  },
  {
    id: 'CLOUD_NATIVE',
    icon: '🟪',
    color: '#c084fc',
    cards: ['stateless_web', 'nginx_lb', 'k8s_hpa', 'auto_scaling', 'envoy_proxy'],
  },
  {
    id: 'MULTI_DC_HA',
    icon: '🟩',
    color: '#10b981',
    cards: ['heartbeat_mgr', 'sla_monitor', 'zookeeper', 'quorum_consensus', 'multi_dc'],
  },
  {
    id: 'SHARDED_STORAGE',
    icon: '🟧',
    color: '#fb923c',
    cards: ['read_replica', 'redis', 'consistent_hashing', 'sharded_mysql', 'google_spanner'],
  },
];

export const ARCHETYPE_DEFS: readonly ArchetypeDef[] = RAW_ARCHETYPES.map((def) => {
  const weight = sumWeight(def.cards);
  return {
    ...def,
    weight,
    tier: classifyTier(weight),
  };
});

export const ARCHETYPE_MAP: Record<DeckArchetype, ArchetypeDef> = ARCHETYPE_DEFS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<DeckArchetype, ArchetypeDef>
);

export const ARCHETYPE_IDS: readonly DeckArchetype[] = ARCHETYPE_DEFS.map((d) => d.id);

export interface ArchetypeProgressEntry {
  def: ArchetypeDef;
  ownedInDeck: string[];
  missingInDeck: string[];
  count: number;
  total: 5;
  isComplete: boolean;
  isActive: boolean;
}

export interface DeckArchetypeEvaluation {
  entries: ArchetypeProgressEntry[];
  completeIds: DeckArchetype[];
  activeIds: DeckArchetype[];
}

/** Returns all archetype IDs that contain the given card templateId (supports overlapping cards). */
export function getArchetypesForCard(templateId: string): DeckArchetype[] {
  return ARCHETYPE_DEFS.filter((d) => d.cards.includes(templateId)).map((d) => d.id);
}

/**
 * Evaluates all 5 archetypes against the given deck list.
 * - Requires ALL 5 unique templateIds in the deck (count === 5) to qualify.
 * - Caps simultaneously active archetypes at MAX_ACTIVE_ARCHETYPES (2), prioritizing highest rarity weight.
 * - Disabled entirely for the player in CHAOS_REVERSAL mode.
 */
export function evaluateDeckArchetypes(
  deckTemplateIds: readonly string[],
  mode: GameMode = 'CAMPAIGN'
): DeckArchetypeEvaluation {
  if (mode === 'CHAOS_REVERSAL') {
    return {
      entries: ARCHETYPE_DEFS.map((def) => ({
        def,
        ownedInDeck: [],
        missingInDeck: [...def.cards],
        count: 0,
        total: 5,
        isComplete: false,
        isActive: false,
      })),
      completeIds: [],
      activeIds: [],
    };
  }

  const deckSet = new Set(
    deckTemplateIds.filter((id) => Boolean(PLAYER_CARD_CATALOG[id]))
  );

  const rawEntries = ARCHETYPE_DEFS.map((def) => {
    const ownedInDeck = def.cards.filter((id) => deckSet.has(id));
    const missingInDeck = def.cards.filter((id) => !deckSet.has(id));
    return {
      def,
      ownedInDeck,
      missingInDeck,
      count: ownedInDeck.length,
      total: 5 as const,
      isComplete: ownedInDeck.length === 5,
    };
  });

  const completeSorted = rawEntries
    .filter((e) => e.isComplete)
    .sort((a, b) => b.def.weight - a.def.weight);

  const completeIds = completeSorted.map((e) => e.def.id);
  const activeIds = completeIds.slice(0, MAX_ACTIVE_ARCHETYPES);
  const activeSet = new Set(activeIds);

  return {
    entries: rawEntries.map((e) => ({
      ...e,
      isActive: activeSet.has(e.def.id),
    })),
    completeIds,
    activeIds,
  };
}
