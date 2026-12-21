export interface CardLocaleEntry {
  name?: string;
  shortHint: string;
  tauntLine?: string;
}

export const CARDS_EN: Record<string, CardLocaleEntry> = {
  // ==================== PLAYER CACHE ====================
  browser_cache: { shortHint: 'Cache: Saves repeat requests; not shared' },
  dns_resolver: { shortHint: 'Cache: Speeds up DNS lookup & absorbs 1 hit' },
  memcached: { shortHint: 'Lightweight multi-threaded pure KV cache' },
  topk_cache: { shortHint: 'Cache: Blocks 1 hot search burst' },
  redis: { shortHint: 'Balanced cache: Data structures & TTL support' },
  cdn: { shortHint: 'Global edge cache, crushes static asset floods' },

  // ==================== PLAYER DATABASE ====================
  read_replica: { shortHint: 'Cheap high ATK, adds replication lag Debt' },
  postgres_sql: { shortHint: 'ACID relational workhorse with solid stats' },
  mongodb: { shortHint: 'Document store for flexible unstructured data' },
  neo4j_graph: { shortHint: 'Social graph queries; draws 1 extra card' },
  cassandra: { shortHint: 'High-write AP wide-column store with Multi-Active' },
  dynamodb: { shortHint: 'Fully managed low-latency KV storage' },
  block_server: { shortHint: 'Durable chunked object storage & Taunt' },
  sharded_mysql: { shortHint: 'Sharded DB breaking single-node limits' },

  // ==================== PLAYER TRAFFIC ====================
  nginx_lb: { shortHint: 'L7 Load Balancer: Enemies must attack it first' },
  geodns: { shortHint: 'Geo-routing LB lowering global latency' },
  api_gateway: { shortHint: 'Durable entry gateway for auth & rate-limiting' },
  maglev_lb: { shortHint: 'Consistent-hash L4 LB powerhouse' },
  url_frontier: { shortHint: 'Taunt: Politeness & priority crawl queues' },
  sla_monitor: { shortHint: 'Observability Taunt absorbing early alerts' },

  // ==================== PLAYER ASYNC ====================
  rabbitmq: { shortHint: 'Lightweight message queue; draws 1 card' },
  kafka: { shortHint: 'High-throughput stream queue; draws 1 card' },
  dlq_retry: { shortHint: 'Multi-Active: Auto-retries failed pushes' },
  hinted_handoff: { shortHint: 'Strategy: Cleanse debuffs & heal +6 SLA' },
  apns_fcm_worker: { shortHint: 'Async push fanout worker; draws 1 card' },
  dag_transcoder: { shortHint: 'Parallel video transcode DAG; draws 1 card' },

  // ==================== PLAYER ALGO ====================
  fixed_window: { shortHint: 'Strategy: Deal 2 to all enemies, allies +0/+1' },
  bloom_filter: { shortHint: 'Strategy: Snipe top enemy for 4 & draw 1' },
  uuid_v4: { shortHint: 'Strategy: Grant Cache Shield & +0/+1 to all' },
  token_bucket: { shortHint: 'Strategy: Allows bursts; draw 1 & enemies -1 ATK' },
  leaking_bucket: { shortHint: 'Strategy: Smooth rate; 2 AoE dmg, allies +0/+2' },
  base62_encoder: { shortHint: 'Strategy: Short URL boost; allies +1 ATK & draw 1' },
  snowflake_id: { shortHint: 'Strategy: Ordered scale; allies +2 ATK & draw 1' },
  qps_calculator: { shortHint: 'Strategy: Plan capacity; heal +6 SLA & draw 2' },
  api_contract: { shortHint: 'Strategy: Clear spec; shield & +1/+1 to all' },
  backpressure: { shortHint: 'Strategy: Deal 3 to all enemies & -1 ATK' },
  sliding_window_log: { shortHint: 'Strategy: Snipe Edge Spike for 6 & draw 1' },
  trie_tree: { shortHint: 'Strategy: Prefix index; draw 2 & enemies -2 ATK' },
  abr_hls: { shortHint: 'Strategy: Lower bitrate; cleanse & heal +12 SLA' },

  // ==================== PLAYER DISTRIBUTED ====================
  stateless_web: { shortHint: 'Stateless app tier core attacker node' },
  heartbeat_mgr: { shortHint: 'Strategy: Clear isolation & heal +8 SLA' },
  gossip_protocol: { shortHint: 'Strategy: Cluster sync; +1/+1 all & draw 1' },
  consistent_hashing: { shortHint: 'Strategy: Shield all & +1/+2 vs rehashing' },
  virtual_nodes: { shortHint: 'Strategy: Even load; 3 AoE dmg, allies +0/+2' },
  merkle_tree: { shortHint: 'Strategy: Anti-entropy; cleanse & heal +10 SLA' },
  websocket_gw: { shortHint: 'Bidirectional socket: Draws 1 card on deploy' },
  fanout_read: { shortHint: 'Strategy: Pull mode vs hotkeys; snipe 6 dmg' },
  delta_sync: { shortHint: 'Strategy: Diff sync; shield & +0/+2 to all' },
  k8s_hpa: { name: 'K8s HPA', shortHint: 'Strategy: Scale out; +1/+1 to all player nodes' },
  quorum_consensus: { shortHint: 'Strategy: Strong quorum; shield & +2/+2 to all' },
  zookeeper: { shortHint: 'Leader election & discovery heavy Taunt' },
  fanout_write: { shortHint: 'Strategy: Push timeline; +2 ATK all & draw 1' },
  auto_scaling: { shortHint: 'Keep ≥2 unspent Budget: +1/+1 & shield end-turn' },
  multi_dc: { shortHint: 'Cross-region active-active; revives with 1 DEF' },

  // ==================== TROPHY LAB LEGENDARY ====================
  envoy_proxy: { shortHint: 'Sidecar LB: Grants Cache Shield to neighbors' },
  google_spanner: { shortHint: 'Global consensus: Immune to partition & Debt' },
  ebpf_cilium: { shortHint: 'Strategy: Strip enemy buffs & deal 4 piercing' },

  // ==================== BOSS CARDS ====================
  thundering_herd: {
    shortHint: 'Cache stampede: Deal 3 dmg to all player nodes',
    tauntLine: 'Every cache key just expired at once! Stampede the DB!',
  },
  ddos_burst: {
    shortHint: 'Deal 4 dmg to 1 node & 4 directly to SLA',
    tauntLine: 'Botnet unleashed! Drain that connection pool dry!',
  },
  node_crash_rehash: {
    shortHint: 'Full rehash shock: Deal 4 dmg to all nodes',
    tauntLine: 'Oops, I unplugged a cache node. Enjoy the rehashing quake!',
  },
  network_partition: {
    shortHint: 'Isolate your highest-ATK node for 1 turn',
    tauntLine: 'Fiber cut! Pick Consistency or Availability—right now!',
  },
  single_server_spike: {
    name: 'SPOF Traffic Spike',
    shortHint: 'Single point of failure traffic surge',
    tauntLine: 'Ready for Friday 5 PM launch traffic? Watch it burn!',
  },
  static_asset_flood: {
    name: 'Static Asset Flood',
    shortHint: 'Heavy static burst—best blocked by CDN',
    tauntLine: '100,000 uncompressed 4K images straight to your origin!',
  },
  db_rw_bottleneck: {
    name: 'DB Lock Bottleneck',
    shortHint: 'Taunt: High-DEF table lock stalling pushes',
    tauntLine: 'Forgot an index? Queue every query until Monday!',
  },
  bot_crawler: {
    shortHint: 'Cheap high-frequency scraper traffic',
    tauntLine: 'Ignoring robots.txt—scraping 1,000 pages a second!',
  },
  qps_tsunami: {
    name: 'Peak QPS Tsunami',
    shortHint: 'Underestimated peak traffic avalanche',
    tauntLine: 'Sized for average QPS? Here comes a 10× spike!',
  },
  scope_creep: {
    shortHint: 'Endless feature requests draining resources',
    tauntLine: 'Just one tiny extra feature before tomorrow’s demo!',
  },
  edge_spike: {
    shortHint: 'Window-boundary double-rate burst',
    tauntLine: 'Firing double traffic at 00:59 and 01:01—survive that!',
  },
  retry_storm: {
    shortHint: 'Taunt: Infinite retries clogging sockets',
    tauntLine: 'Timed out? Retry 10× instantly—no backoff allowed!',
  },
  celebrity_hotkey: {
    shortHint: 'Superstar hot key slamming one shard',
    tauntLine: 'A megastar just posted a selfie! 100M reads on one shard!',
  },
  split_brain_write: {
    shortHint: 'Taunt: Split-brain conflicting writes',
    tauntLine: 'Both regions think they’re Master. Good luck merging!',
  },
  clock_skew: {
    shortHint: 'Clock drift causing ID collisions',
    tauntLine: 'Rolled NTP back 2 seconds—watch your IDs collide!',
  },
  hash_collision: {
    shortHint: 'Hash collisions slowing short-URL writes',
    tauntLine: 'Duplicate short code again! Re-query the DB forever!',
  },
  spider_trap: {
    shortHint: 'Taunt: Infinite dynamic URL loop trap',
    tauntLine: 'Welcome to the infinite calendar link labyrinth!',
  },
  push_storm: {
    name: 'Push Fanout Storm',
    shortHint: 'Million-user blast blocking workers',
    tauntLine: 'Marketing hit “Send to All” right at peak hour!',
  },
  zombie_conn: {
    shortHint: 'Half-open sockets exhausting FDs',
    tauntLine: '100k zombie sockets hanging open—zero FDs left!',
  },
  hot_prefix: {
    shortHint: 'Single-letter burst slamming Trie nodes',
    tauntLine: 'Three queries per keystroke—melt that autocomplete!',
  },
  cdn_egress_bill: {
    name: '4K Egress Bill',
    shortHint: 'Unchecked video bandwidth burning Budget',
    tauntLine: 'Everyone streams raw 4K HDR! The CFO is pulling the plug!',
  },
  conflict_file: {
    shortHint: 'Multi-device sync conflict & full re-upload',
    tauntLine: 'Two laptops saved the 10GB deck at the exact same second!',
  },
};
