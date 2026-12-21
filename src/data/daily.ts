import { BossArchetype, DailyChallengeConfig, DailyModifierDef } from '../types/game';
import { BOSS_CARD_CATALOG } from './cards';

export const DAILY_MODIFIERS: DailyModifierDef[] = [
  {
    id: 'CLOUD_PRICE_HIKE',
    name: '今日雲端漲價',
    badgeLabel: '雲端漲價 (+1費)',
    description: '所有費用 ≥ 4 的卡牌額外 +1 金幣。',
  },
  {
    id: 'DOUBLE_11_SPIKE',
    name: '雙11 搶購日',
    badgeLabel: '雙11 搶購',
    description: 'Boss 開局起手額外多 1 張 Thundering Herd！',
  },
  {
    id: 'FLAKY_NETWORK',
    name: '跨區網路不穩',
    badgeLabel: '網路不穩 (T3分區)',
    description: '每 3 回合強制隔離我方最高攻節點 1 回合。',
  },
  {
    id: 'SLO_CRUNCH',
    name: '嚴苛 SLO 壓縮',
    badgeLabel: 'SLA 80 (+1金幣)',
    description: '初始 SLA 鎖定 80，但第 1 回合額外 +1 金幣。',
  },
  {
    id: 'DDOS_MONDAY',
    name: '駭客週一開工',
    badgeLabel: 'Boss 預算+1',
    description: 'Boss 初始預算額外 +1，進攻節奏更快！',
  },
];

/**
 * Fallback balanced 20-card all-rounder deck if player's active custom deck has < 20 cards.
 */
export const DAILY_DEFAULT_DECK: string[] = [
  'browser_cache',
  'bloom_filter',
  'nginx_lb',
  'nginx_lb',
  'stateless_web',
  'memcached',
  'token_bucket',
  'backpressure',
  'redis',
  'redis',
  'kafka',
  'kafka',
  'api_gateway',
  'consistent_hashing',
  'sliding_window_log',
  'postgres_sql',
  'cassandra',
  'cdn',
  'auto_scaling',
  'multi_dc',
];

export function getTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 32-bit FNV-1a deterministic hash turning `YYYY-MM-DD` into a stable PRNG seed.
 */
export function dateStringToSeed(dateStr: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const DAILY_BOSS_NAMES = [
  '週五五點混合怪',
  '黑五雪崩巨獸',
  '財報日 DDoS 首領',
  '全區斷電混沌魔',
  'Hotfix 無限迴圈王',
];

export function getDailyChallenge(
  dateStr: string = getTodayDateString()
): DailyChallengeConfig {
  const seed = dateStringToSeed(dateStr);
  const rng = createRng(seed);
  const archetypes: BossArchetype[] = ['boss', 'hacker', 'engineer'];
  const bossArchetype = archetypes[Math.floor(rng() * archetypes.length)];
  const bossTitle = DAILY_BOSS_NAMES[Math.floor(rng() * DAILY_BOSS_NAMES.length)];
  const modifier = DAILY_MODIFIERS[Math.floor(rng() * DAILY_MODIFIERS.length)];
  const bossHp = 65 + Math.floor(rng() * 26); // 65..90

  const allBossCards = Object.keys(BOSS_CARD_CATALOG);
  const deckTemplateIds: string[] = [
    'thundering_herd',
    'network_partition',
    'edge_spike',
    'celebrity_hotkey',
  ];
  while (deckTemplateIds.length < 16) {
    deckTemplateIds.push(allBossCards[Math.floor(rng() * allBossCards.length)]);
  }

  return {
    dateStr,
    seed,
    bossName: `每日 P0 · ${bossTitle}`,
    bossArchetype,
    bossHp,
    deckTemplateIds,
    modifier,
    taunts: [
      `歡迎挑戰 ${dateStr} 每日 P0 事故！`,
      `今日環境：${modifier.name}，祝你值班順利！`,
      '今天的戰報你敢貼到團隊群組嗎？',
    ],
  };
}
