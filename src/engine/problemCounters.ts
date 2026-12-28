import {
  BOSS_CARD_PROBLEM_TAGS,
  findMatchingProblemTags,
  getCardSolvesTags,
  getCardThreatTags,
} from '../data/problemTags';
import {
  ActiveHardIncident,
  BoardSlot,
  BoardUnit,
  CardDef,
  GAME_CONFIG,
  GameState,
  ProblemTag,
} from '../types/game';

export interface HotfixTargetDescriptor {
  kind: 'SPELL' | 'MINION';
  id: string;
  templateId: string;
  slot?: number;
  threatTags: ProblemTag[];
}

export interface ManualHotfixAvailability {
  allowed: boolean;
  costMode: 'BUDGET' | 'SLA' | 'NONE';
  reason?:
    | 'CHAOS_MODE'
    | 'NOT_PLAYER_TURN'
    | 'ALREADY_USED'
    | 'NO_INCIDENT'
    | 'INSUFFICIENT_RESOURCES';
  targets: HotfixTargetDescriptor[];
}

/**
 * Adds damage dealt by a threat card/unit to each of its problem tags.
 */
export function addThreatDamage(
  stats: Record<ProblemTag, number>,
  tags: readonly ProblemTag[] | undefined,
  amount: number
): Record<ProblemTag, number> {
  if (!tags?.length || amount <= 0) return stats;
  const next = { ...stats };
  for (const tag of tags) {
    next[tag] = (next[tag] ?? 0) + amount;
  }
  return next;
}

/**
 * Returns the top problem tags that damaged the player this match, sorted descending.
 */
export function getTopThreatTags(
  stats: Record<ProblemTag, number> | undefined,
  limit = 2
): Array<{ tag: ProblemTag; damage: number }> {
  if (!stats) return [];
  return (Object.entries(stats) as Array<[ProblemTag, number]>)
    .filter(([, dmg]) => dmg > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, damage]) => ({ tag, damage }));
}

const RARITY_RANK: Record<string, number> = {
  BASIC: 0,
  PLUS: 1,
  PRIME: 2,
  APEX: 3,
};

/**
 * Recommends countering player cards for the given threat tags.
 * Prioritizes owned cards, lower rarity (BASIC/PLUS), more matching tags, and lower cost.
 */
export function getRecommendedCounterCards(
  threatTags: readonly ProblemTag[],
  catalog: Record<string, CardDef>,
  ownedCounts: Record<string, number>,
  limit = 3
): CardDef[] {
  if (!threatTags.length) return [];
  return Object.values(catalog)
    .map((card) => {
      const solves = card.solvesTags ?? getCardSolvesTags(card.templateId);
      const matches = findMatchingProblemTags(solves, threatTags).length;
      const owned = (ownedCounts[card.templateId] ?? 0) > 0 ? 1 : 0;
      const rarityRank = RARITY_RANK[card.tierRarity ?? 'BASIC'] ?? 0;
      return { card, matches, owned, rarityRank };
    })
    .filter((entry) => entry.matches > 0)
    .sort((a, b) => {
      if (b.owned !== a.owned) return b.owned - a.owned;
      if (b.matches !== a.matches) return b.matches - a.matches;
      if (a.rarityRank !== b.rarityRank) return a.rarityRank - b.rarityRank;
      return a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name);
    })
    .slice(0, limit)
    .map((e) => e.card);
}

/**
 * Deduplicates hard spell incidents by templateId (at most 1 of each active simultaneously).
 * Re-casting refreshes createdTurn instead of stacking duplicates.
 */
export function upsertHardIncident(
  list: readonly ActiveHardIncident[],
  templateId: 'network_partition' | 'thundering_herd',
  turn: number
): { list: ActiveHardIncident[]; refreshed: boolean } {
  const threatTags = BOSS_CARD_PROBLEM_TAGS[templateId]?.tags ?? [];
  const existingIdx = list.findIndex((inc) => inc.templateId === templateId);
  if (existingIdx >= 0) {
    const next = list.map((inc, idx) =>
      idx === existingIdx ? { ...inc, createdTurn: turn } : inc
    );
    return { list: next, refreshed: true };
  }
  return {
    list: [...list, { templateId, threatTags: [...threatTags], createdTurn: turn }],
    refreshed: false,
  };
}

/**
 * Lists all active hard incidents clearable by Manual Hotfix.
 * Priority: spell incidents first (oldest first), then living hard enemy minions (slot 0..4).
 */
export function listActiveHardIncidentTargets(
  activeHardIncidents: readonly ActiveHardIncident[],
  enemyBoard: readonly BoardSlot[]
): HotfixTargetDescriptor[] {
  const spellTargets: HotfixTargetDescriptor[] = [...activeHardIncidents]
    .sort((a, b) => a.createdTurn - b.createdTurn)
    .map((inc) => ({
      kind: 'SPELL' as const,
      id: inc.templateId,
      templateId: inc.templateId,
      threatTags: [...inc.threatTags],
    }));

  const minionTargets: HotfixTargetDescriptor[] = [];
  enemyBoard.forEach((u, slot) => {
    if (u && !u.isDying && u.hardCounterRequired) {
      minionTargets.push({
        kind: 'MINION',
        id: u.instanceId,
        templateId: u.templateId,
        slot,
        threatTags: u.threatTags ?? getCardThreatTags(u.templateId),
      });
    }
  });

  return [...spellTargets, ...minionTargets];
}

/**
 * Evaluates whether the player can press Manual Hotfix this turn.
 * Disabled in CHAOS_REVERSAL, when already used this turn, when no hard incident exists,
 * or when mana < 3 AND sla <= 5 (prevents suicidal SLA hotfix).
 */
export function canUseManualHotfix(state: GameState): ManualHotfixAvailability {
  if (state.mode === 'CHAOS_REVERSAL') {
    return { allowed: false, costMode: 'NONE', reason: 'CHAOS_MODE', targets: [] };
  }
  if (state.phase !== 'PLAYER_TURN' || state.result !== null) {
    return { allowed: false, costMode: 'NONE', reason: 'NOT_PLAYER_TURN', targets: [] };
  }
  const targets = listActiveHardIncidentTargets(
    state.activeHardIncidents,
    state.boss.board
  );
  if (targets.length === 0) {
    return { allowed: false, costMode: 'NONE', reason: 'NO_INCIDENT', targets: [] };
  }
  if (state.manualHotfixUsedThisTurn) {
    return { allowed: false, costMode: 'NONE', reason: 'ALREADY_USED', targets };
  }
  if (state.mana >= GAME_CONFIG.MANUAL_HOTFIX_BUDGET_COST) {
    return { allowed: true, costMode: 'BUDGET', targets };
  }
  if (state.sla > GAME_CONFIG.MANUAL_HOTFIX_SLA_COST) {
    return { allowed: true, costMode: 'SLA', targets };
  }
  return {
    allowed: false,
    costMode: 'NONE',
    reason: 'INSUFFICIENT_RESOURCES',
    targets,
  };
}

/**
 * Evaluates whether an attacker unit counters a board target or active hard incident.
 */
export function evaluateUnitCounter(
  attacker: BoardUnit,
  defender: BoardUnit | 'BOSS',
  activeHardIncidents: readonly ActiveHardIncident[],
  isChaosMode: boolean
): {
  isCounter: boolean;
  matchedTags: ProblemTag[];
  requiresHardCounter: boolean;
  hardIncidentLocked: boolean;
  clearsSpellIncidents: Array<'network_partition' | 'thundering_herd'>;
} {
  if (isChaosMode) {
    return {
      isCounter: false,
      matchedTags: [],
      requiresHardCounter: false,
      hardIncidentLocked: false,
      clearsSpellIncidents: [],
    };
  }

  const solves = attacker.solvesTags ?? getCardSolvesTags(attacker.templateId);
  const partitionActive = activeHardIncidents.some(
    (inc) => inc.templateId === 'network_partition'
  );
  const solvesPartition = solves.includes('DIST_FAULT');

  const clearsSpellIncidents = activeHardIncidents
    .filter((inc) => findMatchingProblemTags(solves, inc.threatTags).length > 0)
    .map((inc) => inc.templateId);

  if (defender === 'BOSS') {
    const incidentTags = activeHardIncidents.flatMap((inc) => inc.threatTags);
    const matchedIncidentTags = findMatchingProblemTags(solves, incidentTags);
    return {
      isCounter: matchedIncidentTags.length > 0,
      matchedTags: matchedIncidentTags,
      requiresHardCounter: partitionActive && !solvesPartition,
      hardIncidentLocked: partitionActive && !solvesPartition,
      clearsSpellIncidents,
    };
  }

  const threats = defender.threatTags ?? getCardThreatTags(defender.templateId);
  const matchedTags = findMatchingProblemTags(solves, threats);
  const isHardMinion = Boolean(defender.hardCounterRequired);
  const minionRequiresCounter = isHardMinion && matchedTags.length === 0;
  const lockedByPartition = partitionActive && !solvesPartition;

  return {
    isCounter: matchedTags.length > 0 && !lockedByPartition,
    matchedTags,
    requiresHardCounter: minionRequiresCounter || lockedByPartition,
    hardIncidentLocked: minionRequiresCounter || lockedByPartition,
    clearsSpellIncidents,
  };
}
