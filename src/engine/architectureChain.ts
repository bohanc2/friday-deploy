import { BoardSlot, BoardUnit, GAME_CONFIG } from '../types/game';

export type ArchTier = 1 | 2 | 3 | 4 | 5;

export interface ArchTierMeta {
  tier: ArchTier;
  label: string;
  shortLabel: string;
}

export const ARCH_TIERS: ArchTierMeta[] = [
  { tier: 1, label: 'Edge / CDN', shortLabel: 'Edge' },
  { tier: 2, label: 'LB / Gateway', shortLabel: 'LB' },
  { tier: 3, label: 'Web / Cache', shortLabel: 'Cache' },
  { tier: 4, label: 'Async / Queue', shortLabel: 'Queue' },
  { tier: 5, label: 'DB / Storage', shortLabel: 'DB' },
];

export const TEMPLATE_ARCH_TIER: Record<string, ArchTier> = {
  // Tier 1: Edge / CDN / GeoDNS / Client Cache
  cdn: 1,
  geodns: 1,
  dns_resolver: 1,
  browser_cache: 1,

  // Tier 2: Load Balancer / API Gateway / Edge Routing
  nginx_lb: 2,
  api_gateway: 2,
  maglev_lb: 2,
  url_frontier: 2,
  sla_monitor: 2,
  envoy_proxy: 2,

  // Tier 3: Stateless Web / Cache / Core Services
  stateless_web: 3,
  redis: 3,
  memcached: 3,
  topk_cache: 3,
  auto_scaling: 3,
  websocket_gw: 3,
  multi_dc: 3,
  zookeeper: 3,

  // Tier 4: Async / Message Queue / Background Workers
  kafka: 4,
  rabbitmq: 4,
  dlq_retry: 4,
  apns_fcm_worker: 4,
  dag_transcoder: 4,

  // Tier 5: Database / Storage
  postgres_sql: 5,
  read_replica: 5,
  mongodb: 5,
  neo4j_graph: 5,
  cassandra: 5,
  dynamodb: 5,
  block_server: 5,
  sharded_mysql: 5,
  google_spanner: 5,
};

export const CHAIN_MULTIPLIERS: Record<number, number> = {
  0: 1.0,
  1: 1.0,
  2: 1.2,
  3: 1.5,
  4: 2.0,
  5: 2.5,
};

export function getUnitArchTier(templateId: string): ArchTier | null {
  return TEMPLATE_ARCH_TIER[templateId] ?? null;
}

export function getArchTierBadge(
  templateId: string
): { tier: ArchTier; label: string; shortLabel: string } | null {
  const tier = getUnitArchTier(templateId);
  if (tier === null) return null;
  const meta = ARCH_TIERS.find((t) => t.tier === tier);
  if (!meta) return null;
  return {
    tier,
    shortLabel: meta.shortLabel,
    label: `T${tier} ${meta.shortLabel}`,
  };
}

export function getChainMultiplier(length: number): number {
  if (length <= 1) return 1.0;
  if (length >= 5) return 2.5;
  return CHAIN_MULTIPLIERS[length] ?? 1.0;
}

export function getStepMultiplierLabel(stepIndex: number): string {
  const stepLen = stepIndex + 1;
  if (stepLen <= 1) return 'START';
  const mult = getChainMultiplier(stepLen);
  return stepLen >= 5 ? `×${mult.toFixed(1)}!` : `×${mult.toFixed(1)}`;
}

export interface ArchitectureChainInfo {
  /** Live chain nodes ordered strictly left-to-right with ascending tiers */
  nodes: BoardUnit[];
  /** Distinct ascending tier numbers represented in the chain */
  tiers: ArchTier[];
  /** Instance IDs belonging to the active longest chain */
  unitIds: string[];
  length: number;
  multiplier: number;
  isComplete: boolean;
}

/**
 * Computes the longest strictly increasing architecture-tier subsequence
 * across living player units scanned left-to-right (Balatro-style chain).
 */
export function computeArchitectureChain(board: readonly BoardSlot[]): ArchitectureChainInfo {
  const liveWithTier: Array<{ unit: BoardUnit; tier: ArchTier }> = [];
  for (const unit of board) {
    if (!unit || unit.isDying || unit.silencedTurns > 0) continue;
    const tier = getUnitArchTier(unit.templateId);
    if (tier !== null) {
      liveWithTier.push({ unit, tier });
    }
  }

  const n = liveWithTier.length;
  if (n === 0) {
    return {
      nodes: [],
      tiers: [],
      unitIds: [],
      length: 0,
      multiplier: 1.0,
      isComplete: false,
    };
  }

  // Standard DP for Longest Strictly Increasing Subsequence by tier
  const dp = new Array<number>(n).fill(1);
  const prev = new Array<number>(n).fill(-1);
  let bestIdx = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (liveWithTier[j].tier < liveWithTier[i].tier && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1;
        prev[i] = j;
      }
    }
    if (dp[i] > dp[bestIdx]) {
      bestIdx = i;
    }
  }

  const nodes: BoardUnit[] = [];
  const tiers: ArchTier[] = [];
  let cur = bestIdx;
  while (cur !== -1) {
    nodes.push(liveWithTier[cur].unit);
    tiers.push(liveWithTier[cur].tier);
    cur = prev[cur];
  }
  nodes.reverse();
  tiers.reverse();

  const length = nodes.length;
  return {
    nodes,
    tiers,
    unitIds: nodes.map((u) => u.instanceId),
    length,
    multiplier: getChainMultiplier(length),
    isComplete: length >= 5,
  };
}

/**
 * Computes effective attack damage for a player unit considering its active Architecture Chain.
 */
export function getUnitChainAttackInfo(
  board: readonly BoardSlot[],
  unit: BoardUnit
): { damage: number; multiplier: number; chain: ArchitectureChainInfo; inChain: boolean } {
  const chain = computeArchitectureChain(board);
  const inChain = chain.length >= 2 && chain.unitIds.includes(unit.instanceId);
  const multiplier = inChain ? chain.multiplier : 1.0;
  return {
    damage: Math.round(unit.atk * multiplier),
    multiplier,
    chain,
    inChain,
  };
}

/**
 * Enemy AI Architect chain attack info — strictly capped at ENEMY_CHAIN_MAX_MULT (×1.5).
 * Silenced/partitioned units are already excluded by computeArchitectureChain().
 */
export function getEnemyChainAttackInfo(
  board: readonly BoardSlot[],
  unit: BoardUnit
): { damage: number; multiplier: number; chain: ArchitectureChainInfo; inChain: boolean } {
  const chain = computeArchitectureChain(board);
  const inChain = chain.length >= 2 && chain.unitIds.includes(unit.instanceId);
  const multiplier = inChain
    ? Math.min(GAME_CONFIG.ENEMY_CHAIN_MAX_MULT, chain.multiplier)
    : 1.0;
  return {
    damage: Math.round(unit.atk * multiplier),
    multiplier,
    chain,
    inChain,
  };
}

/**
 * Chooses the preferred fixed slot (0..4) for AI Architect deploying a T1..T5 node.
 * Maps T1 -> 0, T2 -> 1, T3 -> 2, T4 -> 3, T5 -> 4; falls back to the nearest empty slot.
 */
export function computeArchitectTargetSlot(
  board: readonly BoardSlot[],
  templateId: string
): number {
  const tier = getUnitArchTier(templateId);
  const preferred = tier ? Math.max(0, Math.min(4, tier - 1)) : 2;
  if (board[preferred] === null) return preferred;
  for (let dist = 1; dist < board.length; dist++) {
    const right = preferred + dist;
    if (right < board.length && board[right] === null) return right;
    const left = preferred - dist;
    if (left >= 0 && board[left] === null) return left;
  }
  return -1;
}
