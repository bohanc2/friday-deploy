import { BossArchetype, RelicDef, RelicId } from '../types/game';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from './cards';

/**
 * Bare-bones 10-card single-server starter deck for Endless IPO ("從 0 到 IPO").
 */
export const ENDLESS_STARTER_DECK: string[] = [
  'stateless_web',
  'stateless_web',
  'postgres_sql',
  'postgres_sql',
  'browser_cache',
  'browser_cache',
  'read_replica',
  'read_replica',
  'nginx_lb',
  'rabbitmq',
];

export const RELIC_CATALOG: Record<RelicId, RelicDef> = {
  aws_free_tier: {
    id: 'aws_free_tier',
    name: 'AWS 免費額度',
    emoji: '💳',
    description: '每波第 1 回合額外 +1 Budget 金幣。',
  },
  senior_dba: {
    id: 'senior_dba',
    name: '資深 DBA',
    emoji: '🧙',
    description: '所有 DATABASE 類節點耐久 +2。',
  },
  pagerduty_alerts: {
    id: 'pagerduty_alerts',
    name: '自動告警 PagerDuty',
    emoji: '🚨',
    description: '每次疲勞或技術債傷害減少 2 點。',
  },
  chaos_engineering: {
    id: 'chaos_engineering',
    name: '混沌工程演練',
    emoji: '🐒',
    description: '每波開局額外多抽 1 張手牌。',
  },
  cdn_edge_shield: {
    id: 'cdn_edge_shield',
    name: '邊緣防護網',
    emoji: '🛡️',
    description: '部署任何節點時自帶 1 層快取護盾。',
  },
  finops_discount: {
    id: 'finops_discount',
    name: 'FinOps 折扣合約',
    emoji: '🏷️',
    description: '費用 ≥ 4 的卡牌費用 -1 金幣。',
  },
};

export const ALL_RELIC_IDS: RelicId[] = Object.keys(RELIC_CATALOG) as RelicId[];

export const AVAILABILITY_LADDER = [
  '99%',
  '99.5%',
  '99.9%',
  '99.95%',
  '99.99%',
  '99.999%',
  '99.999%+ IPO',
];

export function getAvailabilityInfo(wave: number): {
  current: string;
  next: string;
} {
  const idx = Math.max(0, Math.min(AVAILABILITY_LADDER.length - 1, wave - 1));
  const nextIdx = Math.min(AVAILABILITY_LADDER.length - 1, idx + 1);
  return {
    current: AVAILABILITY_LADDER[idx],
    next: AVAILABILITY_LADDER[nextIdx],
  };
}

/** Deterministic PRNG matching combatEngine */
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleUnique<T>(items: T[], count: number, rng: () => number): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export const ENDLESS_REWARD_CARD_POOL: string[] = Object.keys(
  PLAYER_CARD_CATALOG
).filter((id) => id !== 'browser_cache');

export function pickEndlessRewards(
  wave: number,
  ownedRelics: RelicId[],
  seed: number
): { rewardCards: string[]; rewardRelics: RelicId[] } {
  const rng = createRng(seed + wave * 9973);
  const rewardCards = sampleUnique(ENDLESS_REWARD_CARD_POOL, 3, rng);
  const needsRelic = wave % 2 === 0;
  const availableRelics = ALL_RELIC_IDS.filter((r) => !ownedRelics.includes(r));
  const rewardRelics =
    needsRelic && availableRelics.length > 0
      ? sampleUnique(availableRelics, 3, rng)
      : [];
  return { rewardCards, rewardRelics };
}

export function buildEndlessBossForWave(wave: number, seed: number): {
  name: string;
  archetype: BossArchetype;
  hp: number;
  deckTemplateIds: string[];
  signatureThreat: string;
  taunts: string[];
} {
  const archetypes: BossArchetype[] = ['boss', 'hacker', 'engineer'];
  const archetype = archetypes[(wave - 1) % archetypes.length];
  const titles = [
    'Seed 輪爆量 PM',
    'Series A 爬蟲軍團',
    'Series B 流量洪峰',
    'Pre-IPO 雙11 災難長',
    '上市敲鐘混沌工程師',
  ];
  const name = titles[Math.min(titles.length - 1, Math.floor((wave - 1) / 2))];
  const hp = 35 + wave * 12;

  const rng = createRng(seed + wave * 4219);
  const allBossIds = Object.keys(BOSS_CARD_CATALOG);
  const baseCount = Math.min(18, 10 + wave);
  const deckTemplateIds: string[] = [
    'single_server_spike',
    'bot_crawler',
    ...(wave >= 2 ? ['thundering_herd', 'edge_spike'] : []),
    ...(wave >= 3 ? ['network_partition', 'celebrity_hotkey'] : []),
    ...(wave >= 4 ? ['node_crash_rehash', 'ddos_burst'] : []),
  ];

  while (deckTemplateIds.length < baseCount) {
    const pick = allBossIds[Math.floor(rng() * allBossIds.length)];
    deckTemplateIds.push(pick);
  }

  return {
    name: `Wave ${wave} · ${name}`,
    archetype,
    hp,
    deckTemplateIds,
    signatureThreat: `無盡流量強度 Lv.${wave}（可用性目標 ${getAvailabilityInfo(wave).current}）`,
    taunts: [
      `Wave ${wave} 流量來了，你的新創撐得住嗎？`,
      '投資人都在看 Dashboard，SLA 不准掉！',
      '這波過完就快 IPO 了（大概吧）！',
    ],
  };
}
