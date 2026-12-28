import { ProblemTag } from '../types/game';

export const ALL_PROBLEM_TAGS: readonly ProblemTag[] = [
  'EDGE_ABUSE',
  'TRAFFIC_SPIKE',
  'HOT_READ',
  'WRITE_SCALE',
  'DIST_FAULT',
  'CONN_STORM',
] as const;

export interface ProblemTagMeta {
  id: ProblemTag;
  color: string;
  bg: string;
  iconKey: 'shield-alert' | 'zap' | 'flame' | 'database' | 'network' | 'wifi';
  shortEn: string;
  shortZh: string;
  labelEn: string;
  labelZh: string;
}

export const PROBLEM_TAG_META: Record<ProblemTag, ProblemTagMeta> = {
  EDGE_ABUSE: {
    id: 'EDGE_ABUSE',
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.16)',
    iconKey: 'shield-alert',
    shortEn: 'Edge',
    shortZh: '邊緣',
    labelEn: 'Edge Abuse',
    labelZh: '邊緣濫用',
  },
  TRAFFIC_SPIKE: {
    id: 'TRAFFIC_SPIKE',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.16)',
    iconKey: 'zap',
    shortEn: 'Spike',
    shortZh: '洪峰',
    labelEn: 'Traffic Spike',
    labelZh: '流量洪峰',
  },
  HOT_READ: {
    id: 'HOT_READ',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.16)',
    iconKey: 'flame',
    shortEn: 'Read',
    shortZh: '熱讀',
    labelEn: 'Hot Read',
    labelZh: '熱點讀取',
  },
  WRITE_SCALE: {
    id: 'WRITE_SCALE',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.16)',
    iconKey: 'database',
    shortEn: 'Write',
    shortZh: '寫入',
    labelEn: 'Write Scale',
    labelZh: '寫入擴展',
  },
  DIST_FAULT: {
    id: 'DIST_FAULT',
    color: '#34d399',
    bg: 'rgba(16, 185, 129, 0.16)',
    iconKey: 'network',
    shortEn: 'Fault',
    shortZh: '容錯',
    labelEn: 'Dist Fault',
    labelZh: '分散故障',
  },
  CONN_STORM: {
    id: 'CONN_STORM',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.16)',
    iconKey: 'wifi',
    shortEn: 'Conn',
    shortZh: '連線',
    labelEn: 'Conn Storm',
    labelZh: '連線風暴',
  },
};

export function createEmptyThreatTagStats(): Record<ProblemTag, number> {
  return {
    EDGE_ABUSE: 0,
    TRAFFIC_SPIKE: 0,
    HOT_READ: 0,
    WRITE_SCALE: 0,
    DIST_FAULT: 0,
    CONN_STORM: 0,
  };
}

export interface PlayerCardTagInfo {
  tags: ProblemTag[];
  reason: { en: string; zhTW: string };
}

export interface BossCardTagInfo {
  tags: ProblemTag[];
  hardCounterRequired?: boolean;
}

/**
 * Bidirectional solves-tag definitions for ALL 57 player cards.
 * Refined per design review:
 * - fanout_write -> ['HOT_READ']
 * - merkle_tree  -> ['WRITE_SCALE', 'DIST_FAULT']
 * - api_contract -> ['EDGE_ABUSE']
 */
export const PLAYER_CARD_PROBLEM_TAGS: Record<string, PlayerCardTagInfo> = {
  // ==================== CACHE (6) ====================
  browser_cache: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Serves repeat reads locally without hitting origin',
      zhTW: '在瀏覽器本地命中重複讀取，減輕源站壓力',
    },
  },
  dns_resolver: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Caches hot domain lookups closer to clients',
      zhTW: '快取熱門網域解析結果，避免反覆回查',
    },
  },
  memcached: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Multi-threaded KV cache absorbs high read QPS',
      zhTW: '多執行緒純 KV 快取吸收大量讀取請求',
    },
  },
  topk_cache: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Pins top trending keys to block hot-key storms',
      zhTW: '鎖定熱門 Top-K 鍵值，直接擋下熱點衝擊',
    },
  },
  redis: {
    tags: ['HOT_READ'],
    reason: {
      en: 'In-memory store shields DB from hot read traffic',
      zhTW: '記憶體快取直接擋下熱點讀取，保護資料庫',
    },
  },
  cdn: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Offloads static and media reads to global edges',
      zhTW: '全球邊緣節點分流靜態資源與影音讀取',
    },
  },

  // ==================== DATABASE (8) ====================
  read_replica: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Spreads SELECT load across replica nodes',
      zhTW: '將大量讀取查詢分散到唯讀副本節點',
    },
  },
  postgres_sql: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Indexed ACID transactions stabilize heavy writes',
      zhTW: '索引與 ACID 交易穩定承載結構化寫入',
    },
  },
  mongodb: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Document storage scales flexible write payloads',
      zhTW: '文件儲存靈活承接非結構化與高頻寫入',
    },
  },
  neo4j_graph: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Fast graph traversal eliminates expensive read joins',
      zhTW: '原生圖譜查詢加速社交讀取，避開昂貴 Join',
    },
  },
  cassandra: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Log-structured wide columns sustain massive writes',
      zhTW: 'LSM 寬列儲存專為高吞吐分散式寫入設計',
    },
  },
  dynamodb: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Auto-partitioned KV handles spiky write throughput',
      zhTW: '自動分區 KV 儲存平穩吸收爆量寫入',
    },
  },
  block_server: {
    tags: ['WRITE_SCALE', 'HOT_READ'],
    reason: {
      en: 'Chunks blobs for scalable uploads and parallel reads',
      zhTW: '物件切塊並行讀寫，同時紓解上傳與下載',
    },
  },
  sharded_mysql: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Horizontal sharding splits write locks across nodes',
      zhTW: '水平分片拆散鎖競爭，突破單機寫入極限',
    },
  },

  // ==================== TRAFFIC (6) ====================
  nginx_lb: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Balances sudden bursts across backend web pools',
      zhTW: '將突發流量平均分派至後端伺服器池',
    },
  },
  geodns: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Routes suspicious bursts away at the DNS edge',
      zhTW: '在 DNS 邊緣依地域導流，隔絕異常湧入',
    },
  },
  api_gateway: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Enforces auth and rate limits before services',
      zhTW: '於入口集中驗證與限流，擋下濫用請求',
    },
  },
  maglev_lb: {
    tags: ['TRAFFIC_SPIKE', 'DIST_FAULT'],
    reason: {
      en: 'Consistent L4 routing survives node churn at scale',
      zhTW: '高速 L4 一致性分流，抗住洪峰與節點異常',
    },
  },
  url_frontier: {
    tags: ['EDGE_ABUSE', 'TRAFFIC_SPIKE'],
    reason: {
      en: 'Politeness queues stop traps and throttle bursts',
      zhTW: '禮貌佇列與優先度控管，避免陷阱與爆衝',
    },
  },
  sla_monitor: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Detects anomalies early to contain cascading faults',
      zhTW: '即時監控告警，提早隔離分散式故障擴散',
    },
  },

  // ==================== ASYNC (6) ====================
  rabbitmq: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Buffers sudden request surges in durable queues',
      zhTW: '以持久化佇列緩衝瞬間流量尖峰',
    },
  },
  kafka: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'High-throughput log absorbs massive peak waves',
      zhTW: '高吞吐串流日誌削平十倍級尖峰洪峰',
    },
  },
  dlq_retry: {
    tags: ['TRAFFIC_SPIKE', 'CONN_STORM'],
    reason: {
      en: 'Isolates failed deliveries and retries with backoff',
      zhTW: '隔離失敗訊息並退避重試，防止風暴塞爆',
    },
  },
  hinted_handoff: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Stores writes temporarily while peers are unreachable',
      zhTW: '節點斷線期間暫存寫入，恢復後自動補回',
    },
  },
  apns_fcm_worker: {
    tags: ['CONN_STORM'],
    reason: {
      en: 'Batches fanout pushes without saturating sockets',
      zhTW: '非同步批次派送推播，避免通道與連線堵塞',
    },
  },
  dag_transcoder: {
    tags: ['TRAFFIC_SPIKE', 'WRITE_SCALE'],
    reason: {
      en: 'Parallel DAG workers smooth heavy media processing',
      zhTW: '平行管線切分重載影音任務，紓解尖峰寫入',
    },
  },

  // ==================== ALGO (13) ====================
  fixed_window: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Caps abusive request counts inside each window',
      zhTW: '以時間視窗計數上限，攔截異常刷量',
    },
  },
  bloom_filter: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Rejects nonexistent keys and bot probes instantly',
      zhTW: 'O(1) 過濾無效查詢與爬蟲探測請求',
    },
  },
  uuid_v4: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Generates unique IDs locally with zero DB contention',
      zhTW: '本地無協調產生唯一 ID，消除寫入鎖衝突',
    },
  },
  token_bucket: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Rate-limits abusive traffic at the edge',
      zhTW: '在邊緣層以令牌桶限流，阻擋異常流量',
    },
  },
  leaking_bucket: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Smooths bursty bot floods into a steady outflow',
      zhTW: '以固定速率漏出流量，削平惡意突發湧入',
    },
  },
  base62_encoder: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Maps unique IDs deterministically with no collisions',
      zhTW: '確定性編碼短碼，避免雜湊碰撞重查寫入',
    },
  },
  snowflake_id: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Time-ordered 64-bit IDs eliminate index write hotspots',
      zhTW: '趨勢遞增 ID 避免碰撞與索引隨機寫入瓶頸',
    },
  },
  qps_calculator: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Sizes capacity ahead of peak traffic multipliers',
      zhTW: '預先估算尖峰 QPS 容量，避免被流量海嘯衝垮',
    },
  },
  api_contract: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Validates schemas early to reject malformed requests',
      zhTW: '於邊界驗證介面規格，擋掉異常與惡意請求',
    },
  },
  backpressure: {
    tags: ['TRAFFIC_SPIKE', 'CONN_STORM'],
    reason: {
      en: 'Sheds excess load and stops retry/socket exhaustion',
      zhTW: '主動背壓降載，防止重試與半開連線耗盡資源',
    },
  },
  sliding_window_log: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Blocks boundary edge spikes with exact timestamps',
      zhTW: '精準時間戳日誌封殺視窗邊界雙倍爆衝',
    },
  },
  trie_tree: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Precomputed prefix lookups absorb autocomplete heat',
      zhTW: '前綴樹索引加速熱門自動補全讀取',
    },
  },
  abr_hls: {
    tags: ['HOT_READ', 'TRAFFIC_SPIKE'],
    reason: {
      en: 'Downgrades bitrate to survive egress and load spikes',
      zhTW: '動態降碼率止血，緩解高畫質頻寬與尖峰',
    },
  },

  // ==================== DISTRIBUTED (15) ====================
  stateless_web: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Clones horizontally to absorb sudden traffic spikes',
      zhTW: '無狀態節點可快速水平加機承接流量洪峰',
    },
  },
  heartbeat_mgr: {
    tags: ['DIST_FAULT', 'CONN_STORM'],
    reason: {
      en: 'Detects dead peers and reaps stale zombie sockets',
      zhTW: '偵測失聯節點並回收殭屍半開連線',
    },
  },
  gossip_protocol: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Shares failure state cleanly across cluster peers',
      zhTW: '分散式同步節點存活狀態，避免單點誤判',
    },
  },
  consistent_hashing: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Minimizes key movement when nodes join or fail',
      zhTW: '節點上下線時僅搬移局部鍵值，防止重洗雪崩',
    },
  },
  virtual_nodes: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Rebalances hash rings evenly during partial outages',
      zhTW: '虛擬節點均分雜湊環負載，緩解故障傾瀉',
    },
  },
  merkle_tree: {
    tags: ['WRITE_SCALE', 'DIST_FAULT'],
    reason: {
      en: 'Detects replica divergence fast for conflict repair',
      zhTW: '快速比對副本分歧，修復寫入衝突與不一致',
    },
  },
  websocket_gw: {
    tags: ['CONN_STORM'],
    reason: {
      en: 'Manages persistent connections without polling storms',
      zhTW: '穩定承載雙向長連線，避免高頻輪詢風暴',
    },
  },
  fanout_read: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Pulls celebrity posts on read to prevent hot fanout',
      zhTW: '對巨星熱點採讀時拉取，擋住讀取與推播爆炸',
    },
  },
  delta_sync: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'Uploads only changed chunks to avoid write conflicts',
      zhTW: '僅同步差異區塊，大幅降低寫入放大與衝突',
    },
  },
  k8s_hpa: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Autoscales pods on CPU/QPS signals during peaks',
      zhTW: '依指標自動擴增副本數，即時消化流量尖峰',
    },
  },
  quorum_consensus: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Prevents split-brain writes via majority agreement',
      zhTW: '以多數票 W+R>N 避免網路分區腦裂',
    },
  },
  zookeeper: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Elects a single leader to stop split-brain faults',
      zhTW: '集中協調選主與租約，阻止雙主腦裂故障',
    },
  },
  fanout_write: {
    tags: ['HOT_READ'],
    reason: {
      en: 'Precomputes feeds so timeline reads stay instant',
      zhTW: '預先建好動態牆快取，換取極速讀取體驗',
    },
  },
  auto_scaling: {
    tags: ['TRAFFIC_SPIKE'],
    reason: {
      en: 'Expands fleet headroom automatically before overload',
      zhTW: '自動彈性擴縮資源，扛住持續成長的流量',
    },
  },
  multi_dc: {
    tags: ['DIST_FAULT'],
    reason: {
      en: 'Fails over across regions when an entire DC drops',
      zhTW: '跨資料中心多活容災，整區中斷仍可接管',
    },
  },

  // ==================== APEX / TROPHY LAB (3) ====================
  envoy_proxy: {
    tags: ['CONN_STORM'],
    reason: {
      en: 'Circuit-breaks and pools connections at sidecar layer',
      zhTW: 'Sidecar 連線池與熔斷保護，瓦解連線風暴',
    },
  },
  google_spanner: {
    tags: ['WRITE_SCALE'],
    reason: {
      en: 'TrueTime scales globally consistent distributed writes',
      zhTW: '全球強一致分散式寫入，消除分片與時序衝突',
    },
  },
  ebpf_cilium: {
    tags: ['EDGE_ABUSE'],
    reason: {
      en: 'Drops malicious packets directly inside Linux kernel',
      zhTW: '於核心層高速丟棄惡意封包，徹底隔絕濫用',
    },
  },
};

/**
 * Threat-tag definitions for ALL 22 boss cards.
 * 4 representative cards are flagged `hardCounterRequired: true`.
 */
export const BOSS_CARD_PROBLEM_TAGS: Record<string, BossCardTagInfo> = {
  // === SPELL (4) ===
  thundering_herd: {
    tags: ['TRAFFIC_SPIKE', 'HOT_READ'],
    hardCounterRequired: true,
  },
  ddos_burst: {
    tags: ['EDGE_ABUSE'],
  },
  node_crash_rehash: {
    tags: ['DIST_FAULT'],
  },
  network_partition: {
    tags: ['DIST_FAULT'],
    hardCounterRequired: true,
  },

  // === MINION (18) ===
  single_server_spike: { tags: ['TRAFFIC_SPIKE'] },
  static_asset_flood: { tags: ['HOT_READ'] },
  db_rw_bottleneck: { tags: ['HOT_READ', 'WRITE_SCALE'] },
  bot_crawler: { tags: ['EDGE_ABUSE'] },
  qps_tsunami: { tags: ['TRAFFIC_SPIKE'] },
  scope_creep: { tags: ['TRAFFIC_SPIKE'] },
  edge_spike: { tags: ['EDGE_ABUSE'] },
  retry_storm: { tags: ['TRAFFIC_SPIKE'] },
  celebrity_hotkey: { tags: ['HOT_READ'] },
  split_brain_write: { tags: ['DIST_FAULT'] },
  clock_skew: {
    tags: ['DIST_FAULT', 'WRITE_SCALE'],
    hardCounterRequired: true,
  },
  hash_collision: { tags: ['WRITE_SCALE'] },
  spider_trap: {
    tags: ['EDGE_ABUSE'],
    hardCounterRequired: true,
  },
  push_storm: { tags: ['CONN_STORM'] },
  zombie_conn: { tags: ['CONN_STORM'] },
  hot_prefix: { tags: ['HOT_READ'] },
  cdn_egress_bill: { tags: ['HOT_READ'] },
  conflict_file: { tags: ['WRITE_SCALE'] },
};

export function getCardSolvesTags(templateId: string): ProblemTag[] {
  return PLAYER_CARD_PROBLEM_TAGS[templateId]?.tags ?? [];
}

export function getCardSolvesReason(
  templateId: string
): { en: string; zhTW: string } | undefined {
  return PLAYER_CARD_PROBLEM_TAGS[templateId]?.reason;
}

export function getCardThreatTags(templateId: string): ProblemTag[] {
  return BOSS_CARD_PROBLEM_TAGS[templateId]?.tags ?? [];
}

export function isHardIncidentCard(templateId: string): boolean {
  return Boolean(BOSS_CARD_PROBLEM_TAGS[templateId]?.hardCounterRequired);
}

export function findMatchingProblemTags(
  solves: readonly ProblemTag[] | undefined,
  threats: readonly ProblemTag[] | undefined
): ProblemTag[] {
  if (!solves?.length || !threats?.length) return [];
  return solves.filter((t) => threats.includes(t));
}
