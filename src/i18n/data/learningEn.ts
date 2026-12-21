import type { CardKnowledge, StageNumber } from '../../types/game';

export interface SpecOptionEn {
  title: string;
  badgeLabel: string;
  summary: string;
}

export const STAGE_SPEC_DECISIONS_EN: Record<
  StageNumber,
  { prompt: string; options: Record<string, SpecOptionEn> }
> = {
  1: {
    prompt: 'Ch. 1: Starting from scratch, which scaling strategy do you pick first?',
    options: {
      CH1_VERTICAL: {
        title: 'Scale Up First',
        badgeLabel: 'Vertical (Cap 8)',
        summary: '+1 Budget on Turn 1, but max Budget cap locked at 8.',
      },
      CH1_HORIZONTAL: {
        title: 'Scale Out First',
        badgeLabel: 'Horizontal (+LB)',
        summary: 'Start with 1 extra Nginx LB, but -1 Budget on Turn 1.',
      },
    },
  },
  2: {
    prompt: 'Ch. 2: Which traffic baseline do you size capacity for?',
    options: {
      CH2_PEAK_RESERVE: {
        title: 'Reserve for Peak',
        badgeLabel: 'Peak Buffer (+15 SLA)',
        summary: '+15 starting SLA, but -1 Budget on Turn 1.',
      },
      CH2_AVG_COST: {
        title: 'Tight Avg-QPS Budget',
        badgeLabel: 'Lean Sizing (+1 Coin)',
        summary: '+1 Budget on Turn 1, but enemy nodes gain +1 ATK.',
      },
    },
  },
  3: {
    prompt: 'Ch. 3: Where do you focus first in your design framework?',
    options: {
      CH3_STRICT_SLA: {
        title: 'Lock Down NFRs / SLA',
        badgeLabel: 'Strict SLA (-AoE)',
        summary: '+10 starting SLA & enemy AoE -1 dmg, but -1 Budget on Turn 1.',
      },
      CH3_FAST_MVP: {
        title: 'Sketch Fast MVP',
        badgeLabel: 'Fast MVP (+OpenAPI)',
        summary: 'Start with 1 extra OpenAPI Spec, but enemies gain +1 ATK.',
      },
    },
  },
  4: {
    prompt: 'Ch. 4: How should your Rate Limiter handle excess traffic?',
    options: {
      CH4_STRICT_RATE: {
        title: 'Hard Limit Block',
        badgeLabel: 'Hard Limit (Shield)',
        summary: 'Deployed nodes start with 1 Cache Shield, but enemies gain +1 ATK.',
      },
      CH4_BURST_ALLOW: {
        title: 'Soft Limit Bursts',
        badgeLabel: 'Burst Friendly (+Token)',
        summary: 'Start with 1 extra Token Bucket, but enemy hits deal +1 piercing.',
      },
    },
  },
  5: {
    prompt: 'Ch. 5: How many Virtual Nodes do you place on the hash ring?',
    options: {
      CH5_FEW_VNODE: {
        title: 'Few VNodes',
        badgeLabel: 'Low VNode (+1 Coin/+1 ATK)',
        summary: '+1 Budget T1 & allies +1 ATK, but enemies also +1 ATK (skew).',
      },
      CH5_MANY_VNODE: {
        title: 'Many VNodes',
        badgeLabel: 'High VNode (-2 AoE)',
        summary: 'Enemy Rehashing & AoE dmg -2, but -1 Budget on Turn 1.',
      },
    },
  },
  6: {
    prompt: 'Ch. 6: Under a Network Partition, which CAP guarantee wins?',
    options: {
      CH6_CP: {
        title: 'CP Strong Consistency',
        badgeLabel: 'CP Strong',
        summary: 'Double Cache Shields (2 layers), but Partition locks card play next turn.',
      },
      CH6_AP: {
        title: 'AP High Availability',
        badgeLabel: 'AP Always-On',
        summary: 'Never locked out of playing cards, but enemy hits deal +2 piercing.',
      },
    },
  },
  7: {
    prompt: 'Ch. 7: Which distributed Unique ID generator do you choose?',
    options: {
      CH7_SNOWFLAKE: {
        title: 'Snowflake ID',
        badgeLabel: 'Snowflake (+1 ATK)',
        summary: 'Allies gain +1 ATK, but enemies also +1 ATK (clock skew risk).',
      },
      CH7_UUID: {
        title: 'UUID v4',
        badgeLabel: 'UUID (+1 DEF)',
        summary: 'Allies +1 DEF & start with UUID v4, but enemies +1 ATK (index frag).',
      },
    },
  },
  8: {
    prompt: 'Ch. 8: Which HTTP redirect code for your URL Shortener?',
    options: {
      CH8_301: {
        title: '301 Permanent Redirect',
        badgeLabel: '301 (-1 Cost)',
        summary: 'All cards cost 1 less Budget, but Budget cap locked at 8.',
      },
      CH8_302: {
        title: '302 Temporary Redirect',
        badgeLabel: '302 (Peek Enemy)',
        summary: 'Reveal 1 enemy card in hand for intel, but enemies gain +1 ATK.',
      },
    },
  },
  9: {
    prompt: 'Ch. 9: How strict is your Web Crawler politeness policy?',
    options: {
      CH9_POLITE: {
        title: 'Strict Politeness',
        badgeLabel: 'Polite (+10 SLA)',
        summary: '+10 SLA & start with Local DNS Cache, but -1 Budget on Turn 1.',
      },
      CH9_AGGRESSIVE: {
        title: 'Aggressive Parallelism',
        badgeLabel: 'Fast Crawl (+1 ATK)',
        summary: 'Allies gain +1 ATK, but enemy hits deal +1 block piercing.',
      },
    },
  },
  10: {
    prompt: 'Ch. 10: Which delivery guarantee for your Notification System?',
    options: {
      CH10_AT_LEAST_ONCE: {
        title: 'At-least-once Retries',
        badgeLabel: 'At-least (+DLQ)',
        summary: 'Start with 1 extra Dead Letter Queue, but Budget cap locked at 9.',
      },
      CH10_AT_MOST_ONCE: {
        title: 'At-most-once Lean',
        badgeLabel: 'At-most (+1 Coin)',
        summary: '+1 Budget on Turn 1, but -10 starting SLA (some drops allowed).',
      },
    },
  },
  11: {
    prompt: 'Ch. 11: What default fanout strategy for your News Feed?',
    options: {
      CH11_FANOUT_WRITE: {
        title: 'Fanout-on-Write',
        badgeLabel: 'Push (+1 ATK)',
        summary: 'Allies gain +1 ATK, but enemy attacks deal +1 hotkey piercing.',
      },
      CH11_FANOUT_READ: {
        title: 'Fanout-on-Read',
        badgeLabel: 'Pull (+1 DEF)',
        summary: 'Allies +1 DEF & start with Fanout-on-Read, but -1 Budget T1.',
      },
    },
  },
  12: {
    prompt: 'Ch. 12: Which transport protocol powers real-time Chat?',
    options: {
      CH12_PERSIST_WS: {
        title: 'WebSocket Persistent',
        badgeLabel: 'WebSocket (+Card)',
        summary: 'Start with 1 extra WebSocket card, but enemies gain +1 ATK.',
      },
      CH12_HTTP_POLL: {
        title: 'HTTP Long Polling',
        badgeLabel: 'Long Poll (+15 SLA)',
        summary: '+15 starting SLA, but -1 Budget on Turn 1.',
      },
    },
  },
  13: {
    prompt: 'Ch. 13: How should Search Autocomplete refresh the Trie?',
    options: {
      CH13_REALTIME_TRIE: {
        title: 'Real-Time Trie Writes',
        badgeLabel: 'Real-Time (+1 ATK)',
        summary: 'Allies gain +1 ATK, but Budget cap locked at 9.',
      },
      CH13_BATCH_TRIE: {
        title: 'Offline Batch Rebuild',
        badgeLabel: 'Batch (+Top-K)',
        summary: 'Start with Top-K Cache & enemy AoE -1, but -1 Budget T1.',
      },
    },
  },
  14: {
    prompt: 'Ch. 14: For YouTube streaming, prioritize bitrate or cost?',
    options: {
      CH14_HIGH_BITRATE: {
        title: 'Raw 4K High Bitrate',
        badgeLabel: '4K (+2 ATK)',
        summary: 'Allies gain +2 ATK, but enemies deal +2 egress piercing.',
      },
      CH14_ADAPTIVE_ABR: {
        title: 'Adaptive HLS Savings',
        badgeLabel: 'ABR (-1 Cost)',
        summary: 'Cards cost 1 less Budget, but allies have -1 ATK.',
      },
    },
  },
  15: {
    prompt: 'Ch. 15: Which upload sync strategy for Google Drive?',
    options: {
      CH15_DELTA_BLOCK: {
        title: 'Delta Sync Chunks',
        badgeLabel: 'Delta (+Shield)',
        summary: 'Deployed nodes start with 1 Cache Shield, but Budget cap locked at 9.',
      },
      CH15_FULL_UPLOAD: {
        title: 'Simple Full Re-upload',
        badgeLabel: 'Full Upload (+1 Coin)',
        summary: '+1 Budget on Turn 1, but enemies gain +1 ATK.',
      },
    },
  },
  16: {
    prompt: 'Ch. 16: Final production battle—pick your overarching posture:',
    options: {
      CH16_BALANCED: {
        title: 'Resilient Five Nines',
        badgeLabel: '5-Nines (+20 SLA)',
        summary: '+20 starting SLA & enemy AoE -1, but -1 Budget T1 (redundancy).',
      },
      CH16_ALL_IN: {
        title: 'Max Performance Blitz',
        badgeLabel: 'Blitz (-1 Cost/Peek)',
        summary: 'Cards cost 1 less & peek 1 enemy card, but enemies gain +1 ATK.',
      },
    },
  },
};

export const SYNERGY_DEFS_EN: Record<string, { name: string; effectSummary: string }> = {
  syn_stateless_autoscale: {
    name: 'Stateless Auto-Scale',
    effectSummary: 'Nginx LB + Stateless Web on board → Auto-Scaling costs 2 less.',
  },
  syn_cache_penetration: {
    name: 'Penetration Guard',
    effectSummary: 'Bloom Filter + Redis active → Enemy crawler damage halved.',
  },
  syn_hybrid_fanout: {
    name: 'Hybrid Fanout Counter',
    effectSummary: 'Fanout-on-Write + Read active → Immune to Celebrity backlash & +1/+1 all.',
  },
  syn_ws_keepalive: {
    name: 'Keepalive Heartbeat',
    effectSummary: 'WebSocket + Heartbeat active → +2 SLA end of turn & immune to isolation.',
  },
  syn_consistent_quorum: {
    name: 'Consistent Quorum Ring',
    effectSummary: 'Consistent Hashing + Quorum → Node Rehashing damage halved.',
  },
  syn_dual_ratelimit: {
    name: 'Dual-Layer Rate Limit',
    effectSummary: 'API Gateway + Sliding Window → Edge Spike -2 dmg & +1 coin next turn.',
  },
  syn_kafka_dlq: {
    name: 'Peak-Shave Retry Loop',
    effectSummary: 'Kafka + DLQ on board → Draw 1 card when DLQ triggers Multi-Active.',
  },
  syn_base62_redis: {
    name: 'Fast Short-URL Path',
    effectSummary: 'Base62 + Redis active → Base62 grants +1/+2.',
  },
  syn_cdn_abr: {
    name: 'Edge Video Savings',
    effectSummary: 'Cloudflare CDN + Adaptive HLS → Caps 4K Egress Bill hits at 3.',
  },
  syn_s3_delta: {
    name: 'Delta Sync Shield',
    effectSummary: 'Amazon S3 + Delta Sync → Auto-refills Delta Sync shield each turn.',
  },
};

export const CARD_KNOWLEDGE_EN: Record<string, CardKnowledge> = {
  auto_scaling: {
    painPoint: 'Automatically scales compute nodes by CPU/QPS so spikes don’t wake you at 3 AM.',
    tradeOff: 'Cold starts take tens of seconds—pair with caching or rate limits for instant bursts.',
    realWorld: 'AWS EC2 Auto Scaling / Kubernetes HPA',
  },
  k8s_hpa: {
    painPoint: 'Scales Pod replicas horizontally from metrics before a single service melts.',
    tradeOff: 'If the database is the bottleneck, adding stateless Pods only crashes the DB faster.',
    realWorld: 'Kubernetes / Google Cloud GKE',
  },
  cdn: {
    painPoint: 'Caches static assets at edge nodes near users, slashing origin bandwidth load.',
    tradeOff: 'Cross-region egress costs add up, and updates require careful cache invalidation.',
    realWorld: 'Cloudflare / Akamai / AWS CloudFront',
  },
  nginx_lb: {
    painPoint: 'Spreads incoming traffic across multiple web nodes to eliminate SPOFs.',
    tradeOff: 'The load balancer itself needs HA failover or it becomes the new bottleneck.',
    realWorld: 'Nginx / AWS ALB / Cloudflare',
  },
  redis: {
    painPoint: 'In-memory KV cache absorbing repeat hot reads before they hit the DB.',
    tradeOff: 'Vulnerable to penetration, stampedes, and hot keys without TTL jitter & Bloom filters.',
    realWorld: 'Twitter / GitHub / Discord',
  },
  kafka: {
    painPoint: 'Decouples producers and consumers asynchronously to flatten traffic spikes.',
    tradeOff: 'Introduces eventual consistency, duplicate delivery, and ordering overhead.',
    realWorld: 'LinkedIn / Uber / Netflix',
  },
  read_replica: {
    painPoint: 'Separates reads from writes so replica DBs shoulder heavy SELECT traffic.',
    tradeOff: 'Replication lag means immediate read-after-write can return stale rows.',
    realWorld: 'PostgreSQL / MySQL / Amazon Aurora',
  },
  stateless_web: {
    painPoint: 'Stores zero session state locally so any web node can be replaced freely.',
    tradeOff: 'Requires a shared session store like Redis or signed JWT tokens.',
    realWorld: 'Modern cloud-native microservices / Heroku',
  },
  qps_calculator: {
    painPoint: 'Uses powers of two and DAU to estimate peak QPS and storage orders of magnitude.',
    tradeOff: 'Gives rough ballpark figures—real load tests still uncover P99 tail latency.',
    realWorld: 'Google / Meta peak capacity planning',
  },
  sharded_mysql: {
    painPoint: 'Horizontally splits huge tables across shards to break single-node write ceilings.',
    tradeOff: 'Cross-shard joins hurt, and resharding/hot shards add operational complexity.',
    realWorld: 'Instagram / Pinterest / Vitess',
  },
  api_contract: {
    painPoint: 'Defines request/response schemas upfront to prevent costly integration rework.',
    tradeOff: 'Overly rigid versioning can slow early-stage MVP iteration.',
    realWorld: 'Stripe / OpenAPI / gRPC',
  },
  sla_monitor: {
    painPoint: 'Streams live metrics & alerts so outages get caught before users tweet about them.',
    tradeOff: 'High-cardinality labels can blow up monitoring storage bills.',
    realWorld: 'Prometheus / Datadog / Grafana',
  },
  token_bucket: {
    painPoint: 'Refills tokens steadily while allowing short, legitimate burst traffic.',
    tradeOff: 'Bucket capacity and refill rate require careful real-world tuning.',
    realWorld: 'Amazon AWS / Stripe API',
  },
  sliding_window_log: {
    painPoint: 'Tracks exact request timestamps to eliminate Fixed Window boundary double-bursts.',
    tradeOff: 'Storing every timestamp consumes significant RAM at ultra-high QPS.',
    realWorld: 'Redis Sorted Set precision rate limiting',
  },
  api_gateway: {
    painPoint: 'Centralizes TLS, auth, routing, and rate limits instead of duplicating per service.',
    tradeOff: 'Adds one network hop and must run as a multi-node HA cluster.',
    realWorld: 'Kong / Envoy / AWS API Gateway',
  },
  backpressure: {
    painPoint: 'Signals upstream callers to slow down when downstream falls behind, preventing OOM.',
    tradeOff: 'Temporarily raises queue latency or returns HTTP 429 rejections.',
    realWorld: 'Reactive Streams / gRPC Flow Control',
  },
  consistent_hashing: {
    painPoint: 'Moves only ~K/N keys when nodes join or fail, slashing rehash storms.',
    tradeOff: 'Bare hash rings skew unevenly—always pair with Virtual Nodes.',
    realWorld: 'Amazon Dynamo / Apache Cassandra / Discord',
  },
  virtual_nodes: {
    painPoint: 'Maps each physical server to many ring positions to smooth out load skew.',
    tradeOff: 'Too many virtual nodes increase ring lookup and metadata overhead.',
    realWorld: 'Cassandra / Riak / Memcached',
  },
  quorum_consensus: {
    painPoint: 'Enforces W + R > N so read and write quorums overlap for tunable consistency.',
    tradeOff: 'Higher W or R trades away write/read latency and availability.',
    realWorld: 'DynamoDB / Cassandra / etcd',
  },
  hinted_handoff: {
    painPoint: 'Temporarily stores writes on a healthy neighbor during transient node outages.',
    tradeOff: 'Eventual consistency: recovered nodes may lag until hints replay.',
    realWorld: 'Apache Cassandra / Dynamo',
  },
  snowflake_id: {
    painPoint: 'Packs timestamp, worker ID, and sequence into a sortable 64-bit unique integer.',
    tradeOff: 'Relies on monotonic clocks—must handle NTP backward clock jumps.',
    realWorld: 'Twitter / Discord / Instagram',
  },
  uuid_v4: {
    painPoint: 'Generates globally unique IDs locally with zero central coordination.',
    tradeOff: '128-bit random values fragment MySQL B+Tree primary key indexes.',
    realWorld: 'RFC 4122 / distributed trace IDs',
  },
  base62_encoder: {
    painPoint: 'Encodes unique integers into 0-9a-zA-Z; 7 chars hold over 3.5 trillion URLs.',
    tradeOff: 'Requires collision-free integer inputs to avoid duplicate lookups.',
    realWorld: 'Bitly / TinyURL',
  },
  bloom_filter: {
    painPoint: 'Tiny bit-array that instantly rejects definitely-missing keys before DB hits.',
    tradeOff: 'Small false-positive rate, and standard Bloom filters cannot delete items.',
    realWorld: 'Google Bigtable / RocksDB / Chrome',
  },
  url_frontier: {
    painPoint: 'Schedules crawl URLs with priority and politeness queues so sites stay healthy.',
    tradeOff: 'At web scale, frontiers need hybrid RAM + disk queue persistence.',
    realWorld: 'Googlebot / Mercator crawler',
  },
  dns_resolver: {
    painPoint: 'Caches DNS lookups locally to remove external resolver latency on every fetch.',
    tradeOff: 'Stale TTL records can briefly route requests to old IP addresses.',
    realWorld: 'Cloudflare 1.1.1.1 / Unbound',
  },
  dlq_retry: {
    painPoint: 'Quarantines failed messages for exponential-backoff retries without blocking traffic.',
    tradeOff: 'Requires alerting and manual replay tooling so poison pills don’t pile up.',
    realWorld: 'RabbitMQ / AWS SQS Dead-Letter Queues',
  },
  apns_fcm_worker: {
    painPoint: 'Dedicated worker pool isolates slow mobile push providers from core APIs.',
    tradeOff: 'Must manage third-party rate limits, stale tokens, and deduplication.',
    realWorld: 'Firebase Cloud Messaging / Apple APNs',
  },
  fanout_write: {
    painPoint: 'Pre-computes followers’ timelines on publish for O(1) instant feed reads.',
    tradeOff: 'Celebrities with 100M followers trigger catastrophic write amplification.',
    realWorld: 'Twitter / Facebook normal-user timelines',
  },
  fanout_read: {
    painPoint: 'Aggregates posts at read time, completely avoiding celebrity write storms.',
    tradeOff: 'Higher feed read latency—usually combined with push in a hybrid model.',
    realWorld: 'Twitter hybrid celebrity timelines',
  },
  websocket_gw: {
    painPoint: 'Full-duplex persistent sockets deliver chat messages in milliseconds.',
    tradeOff: 'Stateful connections complicate rolling deploys and load balancing.',
    realWorld: 'Discord / Slack / WhatsApp',
  },
  heartbeat_mgr: {
    painPoint: 'Sends periodic tiny pings to detect dead half-open sockets and free FDs.',
    tradeOff: 'Over-frequent heartbeats waste mobile battery and bandwidth.',
    realWorld: 'Slack / Socket.IO / gRPC',
  },
  trie_tree: {
    painPoint: 'Shares prefix paths in memory with precomputed Top-K for instant autocomplete.',
    tradeOff: 'Memory-hungry at large scale—needs offline snapshots and sharding.',
    realWorld: 'Google Search / Elasticsearch',
  },
  topk_cache: {
    painPoint: 'Caches top K suggestions for hot prefixes to skip walking the entire Trie.',
    tradeOff: 'Sudden breaking trends take a few minutes of batch aggregation to appear.',
    realWorld: 'Google / Redis Sorted Sets',
  },
  dag_transcoder: {
    painPoint: 'Breaks video transcoding into parallel DAG tasks for faster multi-resolution output.',
    tradeOff: 'Orchestration and partial-failure retries add pipeline complexity.',
    realWorld: 'YouTube / Netflix / Apache Airflow',
  },
  abr_hls: {
    painPoint: 'Dynamically switches video quality chunks to match live viewer bandwidth.',
    tradeOff: 'Multiplies storage & CDN caching across every bitrate ladder rung.',
    realWorld: 'YouTube / Twitch / Apple HLS',
  },
  block_server: {
    painPoint: 'Splits large files into encrypted, compressed chunks for resilient uploads.',
    tradeOff: 'Requires a separate Metadata DB tracking chunk manifests and versions.',
    realWorld: 'Amazon S3 / Google Drive / Dropbox',
  },
  delta_sync: {
    painPoint: 'Uploads only modified file blocks, saving massive bandwidth and sync time.',
    tradeOff: 'Needs content hashing and multi-device conflict resolution copies.',
    realWorld: 'Dropbox / Google Drive / rsync',
  },
  multi_dc: {
    painPoint: 'Active-active across regions keeps five nines alive even if one DC goes dark.',
    tradeOff: 'Expensive infrastructure, and speed-of-light latency complicates strong consistency.',
    realWorld: 'Google Cloud Spanner / Netflix Multi-Region',
  },
  envoy_proxy: {
    painPoint: 'Sidecar proxy adds mTLS, retries, circuit breaking, and metrics transparently.',
    tradeOff: 'Extra proxy hop per Pod slightly increases memory and P99 latency.',
    realWorld: 'Lyft Envoy / Istio / Kubernetes Service Mesh',
  },
  google_spanner: {
    painPoint: 'TrueTime atomic clocks + Paxos provide globally external-consistent transactions.',
    tradeOff: 'Cross-region commit wait adds write latency and cloud costs run high.',
    realWorld: 'Google Ads / Google Play global ledgers',
  },
  ebpf_cilium: {
    painPoint: 'Runs zero-copy packet filtering inside the Linux kernel, bypassing slow iptables.',
    tradeOff: 'Strict kernel verifier rules and requires modern Linux kernel versions.',
    realWorld: 'Cloudflare DDoS mitigation / GKE & EKS Cilium',
  },
  browser_cache: {
    painPoint: 'Stores static assets right on the user’s device for zero-network repeat loads.',
    tradeOff: 'Cannot share across users; releases rely on hashed URLs & Cache-Control.',
    realWorld: 'Chrome HTTP Cache / GitHub static assets',
  },
  memcached: {
    painPoint: 'Ultra-simple multi-threaded in-memory KV cache for rock-steady read speed.',
    tradeOff: 'No rich data types, persistence, or replication—cold restarts hit the DB.',
    realWorld: 'Facebook Memcached / Wikipedia / Etsy',
  },
  postgres_sql: {
    painPoint: 'Full ACID transactions, rich indexing, and SQL—the default workhorse DB.',
    tradeOff: 'Single-node write ceiling eventually forces replicas or horizontal sharding.',
    realWorld: 'Instagram / GitLab / Figma core DBs',
  },
  mongodb: {
    painPoint: 'Flexible JSON document model speeds up schema evolution for nested data.',
    tradeOff: 'Multi-collection transactions cost more and complex joins are awkward.',
    realWorld: 'Adobe / Coinbase / Forbes',
  },
  neo4j_graph: {
    painPoint: 'Native graph traversal handles mutual-friend & fraud queries in milliseconds.',
    tradeOff: 'Much harder to shard horizontally than relational or KV stores.',
    realWorld: 'LinkedIn social graph / Uber fraud detection',
  },
  cassandra: {
    painPoint: 'Leaderless AP wide-column store built for massive write-heavy time series.',
    tradeOff: 'No joins or cross-row ACID—tables must be modeled around query patterns.',
    realWorld: 'Discord messages / Apple / Netflix',
  },
  dynamodb: {
    painPoint: 'Managed serverless KV store delivering predictable single-digit-ms latency.',
    tradeOff: 'Hot partition keys still throttle, and full-table scans get expensive fast.',
    realWorld: 'Amazon Prime Day / Duolingo / Lyft',
  },
  geodns: {
    painPoint: 'Routes users to the nearest healthy data center by IP geography.',
    tradeOff: 'Client DNS TTL caching slows instant failover during regional outages.',
    realWorld: 'Cloudflare GeoDNS / AWS Route 53',
  },
  maglev_lb: {
    painPoint: 'Software L4 load balancer using consistent hashing to replace pricey appliances.',
    tradeOff: 'Operates strictly at L4—no HTTP path or cookie-based routing.',
    realWorld: 'Google Maglev / Cloudflare Unimog',
  },
  rabbitmq: {
    painPoint: 'Mature message broker with flexible exchange routing and ack-based retries.',
    tradeOff: 'Lower raw throughput and shorter retention replay compared to Kafka.',
    realWorld: 'Reddit / Shopify / Robinhood queues',
  },
  fixed_window: {
    painPoint: 'Single integer counter per time bucket—minimal memory and trivial code.',
    tradeOff: 'Allows up to 2× rate spikes right across minute window boundaries.',
    realWorld: 'Legacy simple REST API rate counters',
  },
  leaking_bucket: {
    painPoint: 'FIFO queue drains requests at a fixed steady pace to protect downstream.',
    tradeOff: 'Cannot absorb valid short bursts; overflowed requests get dropped.',
    realWorld: 'Shopify API throttling / NGINX limit_req',
  },
  gossip_protocol: {
    painPoint: 'Nodes randomly swap health info with peers—zero central coordinator needed.',
    tradeOff: 'Converges eventually; larger clusters take longer to spot failures.',
    realWorld: 'Apache Cassandra / Consul / HashiCorp Serf',
  },
  merkle_tree: {
    painPoint: 'Hierarchical hash trees pinpoint replica diffs so only changed blocks sync.',
    tradeOff: 'Rapid write churn burns CPU recomputing internal tree hashes.',
    realWorld: 'Amazon Dynamo anti-entropy / Git / Bitcoin',
  },
  zookeeper: {
    painPoint: 'Provides strongly consistent leader election, locks, and cluster metadata.',
    tradeOff: 'Limited write throughput & heavy ops burden—never store bulk app data.',
    realWorld: 'Early Kafka / Hadoop HBase / ClickHouse',
  },
  // === Boss Cards ===
  thundering_herd: {
    painPoint: 'Mass cache expiry or reconnects send a stampede straight into the DB.',
    tradeOff: 'Mitigate with mutex locks, TTL jitter, and singleflight request coalescing.',
    realWorld: 'Alibaba Singles’ Day / Facebook Memcached stampede',
  },
  ddos_burst: {
    painPoint: 'Botnets flood connections in seconds, saturating app threads and bandwidth.',
    tradeOff: 'Requires edge Anycast scrubbing, IP reputation, and dynamic rate limits.',
    realWorld: 'Cloudflare 3.8 Tbps DDoS block / 2016 Dyn DNS attack',
  },
  edge_spike: {
    painPoint: 'Exploits Fixed Window minute resets to sneak double quota across boundaries.',
    tradeOff: 'Switch to Sliding Window Log or Counter to smooth boundary edges.',
    realWorld: 'Cloudflare / Stripe API boundary rate-limiting',
  },
  node_crash_rehash: {
    painPoint: 'Modulo hashing (hash % N) invalidates almost every key when one node dies.',
    tradeOff: 'Use Consistent Hashing + Virtual Nodes to cut remap cost to ~K/N.',
    realWorld: 'Amazon Dynamo / Discord cluster rebalancing',
  },
  network_partition: {
    painPoint: 'Severed cross-region fiber splits a cluster into islands, forcing CP vs AP.',
    tradeOff: 'Use Quorum (W+R>N), timeouts, and Hinted Handoff to contain damage.',
    realWorld: 'GitHub 2018 MySQL cross-region partition outage',
  },
  single_server_spike: {
    painPoint: 'All compute & data sit on one SPOF box—saturation means total downtime.',
    tradeOff: 'Add a Load Balancer + stateless web tier to scale out horizontally.',
    realWorld: 'Early Twitter “Fail Whale” / flash-sale crashes',
  },
  static_asset_flood: {
    painPoint: 'Uncached images, JS, and video slam origin bandwidth and disk I/O.',
    tradeOff: 'Offload static assets to edge CDNs with long Cache-Control TTLs.',
    realWorld: 'Netflix Open Connect / Cloudflare edge caching',
  },
  db_rw_bottleneck: {
    painPoint: 'Heavy concurrent writes and long locks stall every query behind them.',
    tradeOff: 'Combine Redis read caching, read replicas, and horizontal sharding.',
    realWorld: 'Instagram early PostgreSQL replica & sharding scale-out',
  },
  bot_crawler: {
    painPoint: 'Automated scrapers hammer uncached routes, burning real compute budget.',
    tradeOff: 'Layer Bloom filters, challenges, and per-IP/token rate limits.',
    realWorld: 'Reddit / Cloudflare Bot Management',
  },
  qps_tsunami: {
    painPoint: 'Sizing for average daily traffic collapses under 5–10× peak surges.',
    tradeOff: 'Plan from peak multipliers + P99 latency and leave Auto-Scaling headroom.',
    realWorld: 'Pokémon GO 2016 launch (50× underestimated load)',
  },
  scope_creep: {
    painPoint: 'Unbounded feature requests cause over-engineering and missed ship dates.',
    tradeOff: 'Lock core MVP and SLA numbers in Step 1, then iterate incrementally.',
    realWorld: 'Healthcare.gov 2013 launch scope expansion outage',
  },
  retry_storm: {
    painPoint: 'Blind immediate retries multiply load several-fold on struggling services.',
    tradeOff: 'Enforce exponential backoff + jitter, retry budgets, and circuit breakers.',
    realWorld: 'AWS / Google SRE cascading failure prevention',
  },
  celebrity_hotkey: {
    painPoint: 'One viral key drives millions of hits onto a single shard, pegging CPU at 100%.',
    tradeOff: 'Use local L1 caching, salted/split keys, or switch to Fanout-on-Read.',
    realWorld: 'Ticketmaster Taylor Swift meltdown / Weibo hot-search outage',
  },
  split_brain_write: {
    painPoint: 'Two isolated primaries accept conflicting writes, creating divergent state.',
    tradeOff: 'Prevent with Raft/Paxos quorums, fencing tokens, or vector clocks.',
    realWorld: 'GitHub 2018 Orchestrator split-brain incident',
  },
  clock_skew: {
    painPoint: 'NTP backward jumps cause timestamp-based distributed IDs to collide.',
    tradeOff: 'Detect rollbacks, pause generation, or fall back to monotonic sequences.',
    realWorld: 'Google Spanner TrueTime / Twitter Snowflake guards',
  },
  hash_collision: {
    painPoint: 'Distinct URLs collide on short codes, forcing extra DB retry round-trips.',
    tradeOff: 'Encode unique auto-increment IDs via Base62 or pre-check with Bloom filters.',
    realWorld: 'Bitly / TinyURL short-code encoding pipelines',
  },
  spider_trap: {
    painPoint: 'Infinite dynamic query parameters trap crawlers in endless duplicate fetches.',
    tradeOff: 'Cap URL depth/length, normalize parameters, and dedupe via Bloom filter.',
    realWorld: 'Googlebot dynamic-URL filtering / Common Crawl',
  },
  push_storm: {
    painPoint: 'One-click bulk blasts choke third-party APNs/FCM gateways and workers.',
    tradeOff: 'Buffer through Kafka with batch throttling and DLQ backoff retries.',
    realWorld: 'Slack / Firebase Cloud Messaging broadcast rate limits',
  },
  zombie_conn: {
    painPoint: 'Silently dropped clients leave half-open sockets exhausting OS file descriptors.',
    tradeOff: 'Sweep stale connections via Heartbeat pings, idle timeouts, and keepalives.',
    realWorld: 'WhatsApp 1M sockets/host FreeBSD tuning / Discord',
  },
  hot_prefix: {
    painPoint: 'Every letter typed hits Trie nodes simultaneously under viral search terms.',
    tradeOff: 'Debounce client input and serve top prefixes straight from Top-K Cache.',
    realWorld: 'Google Search Autocomplete / Amazon search caching',
  },
  cdn_egress_bill: {
    painPoint: 'Streaming raw high-bitrate video explodes CDN egress bills exponentially.',
    tradeOff: 'Transcode multi-resolution HLS ladders and cache hot tiers aggressively.',
    realWorld: 'YouTube transcoding / Twitch egress optimization',
  },
  conflict_file: {
    painPoint: 'Simultaneous offline edits overwrite work or re-upload huge files whole.',
    tradeOff: 'Sync block deltas only and keep conflict copies for safe user merge.',
    realWorld: 'Dropbox / Google Drive conflict-copy resolution',
  },
};
