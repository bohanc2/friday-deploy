import {
  CardKnowledge,
  ChapterBlueprint,
  StageNumber,
  StageSpecDecision,
  SynergyDef,
} from '../types/game';

/**
 * 1. Step-1 Requirement Clarification Trade-offs for all 16 Chapters (Alex Xu Vol. 1)
 */
export const STAGE_SPEC_DECISIONS: Record<StageNumber, StageSpecDecision> = {
  1: {
    stage: 1,
    prompt: 'Ch. 1：專案剛起步，你優先選擇哪種擴展策略？',
    options: [
      {
        id: 'CH1_VERTICAL',
        title: '垂直擴容起步',
        badgeLabel: '垂直擴容 (上限8)',
        summary: '第 1 回合額外 +1 金幣，但預算上限鎖定為 8。',
        effects: { turn1ManaDelta: 1, maxManaCapOverride: 8 },
      },
      {
        id: 'CH1_HORIZONTAL',
        title: '水平擴容起步',
        badgeLabel: '水平擴容 (+LB)',
        summary: '起手多 1 張 Nginx LB，但第 1 回合少 1 金幣。',
        effects: { bonusStartCardId: 'nginx_lb', turn1ManaDelta: -1 },
      },
    ],
  },
  2: {
    stage: 2,
    prompt: 'Ch. 2：容量估算你會抓哪一種流量基準？',
    options: [
      {
        id: 'CH2_PEAK_RESERVE',
        title: '預留尖峰容量',
        badgeLabel: '尖峰預留 (+15 SLA)',
        summary: '初始 SLA +15（115），但第 1 回合少 1 金幣。',
        effects: { slaBonus: 15, turn1ManaDelta: -1 },
      },
      {
        id: 'CH2_AVG_COST',
        title: '精打平均成本',
        badgeLabel: '省錢估算 (+1金幣)',
        summary: '第 1 回合 +1 金幣，但敵方節點攻擊 +1。',
        effects: { turn1ManaDelta: 1, enemyAtkDelta: 1 },
      },
    ],
  },
  3: {
    stage: 3,
    prompt: 'Ch. 3：面試框架 Step 1 你先聚焦哪裡？',
    options: [
      {
        id: 'CH3_STRICT_SLA',
        title: '鎖死非功能指標',
        badgeLabel: '嚴格 SLA (+防AOE)',
        summary: '初始 SLA +10 且敵方 AOE 傷害 -1，但第 1 回合少 1 金幣。',
        effects: { slaBonus: 10, aoeDamageReduce: 1, turn1ManaDelta: -1 },
      },
      {
        id: 'CH3_FAST_MVP',
        title: '快速畫出 MVP',
        badgeLabel: '快速 MVP (+OpenAPI)',
        summary: '起手多 1 張 OpenAPI Spec，但敵方攻擊 +1。',
        effects: { bonusStartCardId: 'api_contract', enemyAtkDelta: 1 },
      },
    ],
  },
  4: {
    stage: 4,
    prompt: 'Ch. 4：Rate Limiter 面對超額請求要採取哪種政策？',
    options: [
      {
        id: 'CH4_STRICT_RATE',
        title: 'Hard Limit 嚴格擋',
        badgeLabel: '嚴格限流 (護盾)',
        summary: '部署節點自帶 1 層快取護盾，但敵方攻擊 +1。',
        effects: { grantShieldOnDeploy: true, enemyAtkDelta: 1 },
      },
      {
        id: 'CH4_BURST_ALLOW',
        title: 'Soft Limit 容許突發',
        badgeLabel: '彈性突發 (+Token)',
        summary: '起手多 1 張 Token Bucket，但敵方附帶 1 點穿透傷。',
        effects: { bonusStartCardId: 'token_bucket', enemyNoiseDamage: 1 },
      },
    ],
  },
  5: {
    stage: 5,
    prompt: 'Ch. 5：Consistent Hashing 要配置多少虛擬節點？',
    options: [
      {
        id: 'CH5_FEW_VNODE',
        title: '少量 VNode',
        badgeLabel: '少 VNode (+1金幣+1攻)',
        summary: '第 1 回合 +1 金幣且我方節點攻擊 +1，但敵方攻擊也 +1（負載不均）。',
        effects: { turn1ManaDelta: 1, playerAtkDelta: 1, enemyAtkDelta: 1 },
      },
      {
        id: 'CH5_MANY_VNODE',
        title: '大量 VNode',
        badgeLabel: '多 VNode (-2 AOE)',
        summary: '敵方 Rehashing 與 AOE 傷害 -2，但第 1 回合少 1 金幣。',
        effects: { aoeDamageReduce: 2, turn1ManaDelta: -1 },
      },
    ],
  },
  6: {
    stage: 6,
    prompt: 'Ch. 6：CAP 定理下，遭遇網路分區你要保哪一邊？',
    options: [
      {
        id: 'CH6_CP',
        title: 'CP 強一致',
        badgeLabel: 'CP 強一致',
        summary: '所有快取護盾變雙倍（2 層），但遭 Network Partition 下回合無法出牌。',
        effects: { doubleCacheShield: true, partitionLocksPlay: true },
      },
      {
        id: 'CH6_AP',
        title: 'AP 高可用',
        badgeLabel: 'AP 高可用',
        summary: '永遠可正常出牌，但敵方每次攻擊附帶 2 點雜訊穿透 SLA。',
        effects: { enemyNoiseDamage: 2 },
      },
    ],
  },
  7: {
    stage: 7,
    prompt: 'Ch. 7：分散式唯一 ID 要選哪種方案？',
    options: [
      {
        id: 'CH7_SNOWFLAKE',
        title: 'Snowflake ID',
        badgeLabel: 'Snowflake (+1攻)',
        summary: '我方全體攻擊 +1，但敵方攻擊也 +1（時鐘偏移風險）。',
        effects: { playerAtkDelta: 1, enemyAtkDelta: 1 },
      },
      {
        id: 'CH7_UUID',
        title: 'UUID v4',
        badgeLabel: 'UUID (+1耐久)',
        summary: '我方全體耐久 +1 且起手多 1 張 UUID v4，但敵方節點攻擊 +1（索引碎片）。',
        effects: { playerDefDelta: 1, bonusStartCardId: 'uuid_v4', enemyAtkDelta: 1 },
      },
    ],
  },
  8: {
    stage: 8,
    prompt: 'Ch. 8：短網址轉址要回傳哪種 HTTP 狀態碼？',
    options: [
      {
        id: 'CH8_301',
        title: '301 永久轉址',
        badgeLabel: '301 (-1費)',
        summary: '打出卡牌每張省 1 金幣，但預算上限鎖定為 8（難調整策略）。',
        effects: { turnManaDiscount: 1, maxManaCapOverride: 8 },
      },
      {
        id: 'CH8_302',
        title: '302 暫時轉址',
        badgeLabel: '302 (透視敵牌)',
        summary: '持續透視敵方 1 張手牌利於分析，但敵方節點攻擊 +1。',
        effects: { revealEnemyCard: true, enemyAtkDelta: 1 },
      },
    ],
  },
  9: {
    stage: 9,
    prompt: 'Ch. 9：Web Crawler 要遵守多嚴格的禮貌政策？',
    options: [
      {
        id: 'CH9_POLITE',
        title: '嚴格 Politeness',
        badgeLabel: '禮貌爬蟲 (+10 SLA)',
        summary: '初始 SLA +10 且起手多 1 張 Local DNS Cache，但第 1 回合少 1 金幣。',
        effects: { slaBonus: 10, bonusStartCardId: 'dns_resolver', turn1ManaDelta: -1 },
      },
      {
        id: 'CH9_AGGRESSIVE',
        title: '激進並行抓取',
        badgeLabel: '高速抓取 (+1攻)',
        summary: '我方全體攻擊 +1，但敵方附帶 1 點封鎖穿透傷。',
        effects: { playerAtkDelta: 1, enemyNoiseDamage: 1 },
      },
    ],
  },
  10: {
    stage: 10,
    prompt: 'Ch. 10：Notification 系統的送達保證怎麼選？',
    options: [
      {
        id: 'CH10_AT_LEAST_ONCE',
        title: 'At-least-once 重試',
        badgeLabel: '至少一次 (+DLQ)',
        summary: '起手多 1 張 Dead Letter Queue，但預算上限鎖 9。',
        effects: { bonusStartCardId: 'dlq_retry', maxManaCapOverride: 9 },
      },
      {
        id: 'CH10_AT_MOST_ONCE',
        title: 'At-most-once 省流',
        badgeLabel: '至多一次 (+1金幣)',
        summary: '第 1 回合 +1 金幣，但初始 SLA -10（容許少量遺失）。',
        effects: { turn1ManaDelta: 1, slaBonus: -10 },
      },
    ],
  },
  11: {
    stage: 11,
    prompt: 'Ch. 11：News Feed 預設採取哪種 Fanout 策略？',
    options: [
      {
        id: 'CH11_FANOUT_WRITE',
        title: 'Fanout-on-Write',
        badgeLabel: 'Push 預寫 (+1攻)',
        summary: '我方全體攻擊 +1，但敵方每次攻擊附帶 1 點熱點穿透傷。',
        effects: { playerAtkDelta: 1, enemyNoiseDamage: 1 },
      },
      {
        id: 'CH11_FANOUT_READ',
        title: 'Fanout-on-Read',
        badgeLabel: 'Pull 即讀 (+1耐久)',
        summary: '我方全體耐久 +1 且起手多 1 張 Fanout-on-Read，但第 1 回合少 1 金幣。',
        effects: { playerDefDelta: 1, bonusStartCardId: 'fanout_read', turn1ManaDelta: -1 },
      },
    ],
  },
  12: {
    stage: 12,
    prompt: 'Ch. 12：即時聊天系統要用哪種連線協定？',
    options: [
      {
        id: 'CH12_PERSIST_WS',
        title: 'WebSocket 長連線',
        badgeLabel: 'WebSocket (+起手牌)',
        summary: '起手多 1 張 WebSocket，但敵方攻擊 +1。',
        effects: { bonusStartCardId: 'websocket_gw', enemyAtkDelta: 1 },
      },
      {
        id: 'CH12_HTTP_POLL',
        title: 'HTTP Long Polling',
        badgeLabel: '長輪詢 (+15 SLA)',
        summary: '初始 SLA +15，但第 1 回合少 1 金幣。',
        effects: { slaBonus: 15, turn1ManaDelta: -1 },
      },
    ],
  },
  13: {
    stage: 13,
    prompt: 'Ch. 13：Search Autocomplete 如何更新 Trie？',
    options: [
      {
        id: 'CH13_REALTIME_TRIE',
        title: '即時寫入 Trie',
        badgeLabel: '即時更新 (+1攻)',
        summary: '我方全體攻擊 +1，但預算上限鎖定 9。',
        effects: { playerAtkDelta: 1, maxManaCapOverride: 9 },
      },
      {
        id: 'CH13_BATCH_TRIE',
        title: '離線批次彙整',
        badgeLabel: '批次快取 (+Top-K)',
        summary: '起手多 1 張 Top-K Cache 且敵方 AOE -1，但第 1 回合少 1 金幣。',
        effects: { bonusStartCardId: 'topk_cache', aoeDamageReduce: 1, turn1ManaDelta: -1 },
      },
    ],
  },
  14: {
    stage: 14,
    prompt: 'Ch. 14：YouTube 影音串流要優先保畫質還是成本？',
    options: [
      {
        id: 'CH14_HIGH_BITRATE',
        title: '4K 高碼率直推',
        badgeLabel: '4K 畫質 (+2攻)',
        summary: '我方全體攻擊 +2，但敵方附帶 2 點頻寬帳單穿透傷。',
        effects: { playerAtkDelta: 2, enemyNoiseDamage: 2 },
      },
      {
        id: 'CH14_ADAPTIVE_ABR',
        title: 'Adaptive HLS 省流',
        badgeLabel: 'ABR 省流 (-1費)',
        summary: '打出卡牌每張省 1 金幣，但我方節點攻擊 -1（降碼率妥協）。',
        effects: { turnManaDiscount: 1, playerAtkDelta: -1 },
      },
    ],
  },
  15: {
    stage: 15,
    prompt: 'Ch. 15：Google Drive 大檔上傳採用哪種同步法？',
    options: [
      {
        id: 'CH15_DELTA_BLOCK',
        title: 'Delta Sync 差異同步',
        badgeLabel: 'Delta 同步 (+快取)',
        summary: '部署節點自帶 1 層快取護盾，但預算上限鎖 9。',
        effects: { grantShieldOnDeploy: true, maxManaCapOverride: 9 },
      },
      {
        id: 'CH15_FULL_UPLOAD',
        title: '整檔重傳簡單實作',
        badgeLabel: '整檔重傳 (+1金幣)',
        summary: '第 1 回合 +1 金幣，但敵方攻擊 +1。',
        effects: { turn1ManaDelta: 1, enemyAtkDelta: 1 },
      },
    ],
  },
  16: {
    stage: 16,
    prompt: 'Ch. 16：終極生產環境戰役，你選擇哪套總體架構？',
    options: [
      {
        id: 'CH16_BALANCED',
        title: '穩健高可用 (99.999%)',
        badgeLabel: '五個9 (+20 SLA)',
        summary: '初始 SLA +20 且敵方 AOE 傷害 -1，但第 1 回合少 1 金幣（冗餘成本）。',
        effects: { slaBonus: 20, aoeDamageReduce: 1, turn1ManaDelta: -1 },
      },
      {
        id: 'CH16_ALL_IN',
        title: '極限效能搶灘',
        badgeLabel: '極限效能 (-1費+透視)',
        summary: '每張卡省 1 金幣並透視敵方 1 張手牌，但敵方攻擊 +1。',
        effects: { turnManaDiscount: 1, revealEnemyCard: true, enemyAtkDelta: 1 },
      },
    ],
  },
};

/**
 * 2. 10 Real System Design Component Combos / Synergies
 */
export const SYNERGY_DEFS: SynergyDef[] = [
  {
    id: 'syn_stateless_autoscale',
    name: '無狀態自動擴容',
    requiredTemplates: ['nginx_lb', 'stateless_web'],
    effectSummary: '場上同時有 Nginx LB + Stateless Web → 手牌 Auto-Scaling 費用 -2。',
    stageHint: 'Ch. 1',
  },
  {
    id: 'syn_cache_penetration',
    name: '快取防穿透',
    requiredTemplates: ['bloom_filter', 'redis'],
    effectSummary: 'Bloom Filter + Redis 同時在場 → 敵方爬蟲／無效查詢傷害減半。',
    stageHint: 'Ch. 8',
  },
  {
    id: 'syn_hybrid_fanout',
    name: '混合扇出反制熱點',
    requiredTemplates: ['fanout_write', 'fanout_read'],
    effectSummary: 'Fanout-on-Write + Read 同時在場 → 免疫名人熱點反傷且全體 +1/+1。',
    stageHint: 'Ch. 11',
  },
  {
    id: 'syn_ws_keepalive',
    name: '長連線保活',
    requiredTemplates: ['websocket_gw', 'heartbeat_mgr'],
    effectSummary: 'WebSocket + Heartbeat 同時在場 → 回合結束 +2 SLA 且免疫隔離。',
    stageHint: 'Ch. 12',
  },
  {
    id: 'syn_consistent_quorum',
    name: '強一致多活環',
    requiredTemplates: ['consistent_hashing', 'quorum_consensus'],
    effectSummary: 'Consistent Hashing + Quorum → Node Rehashing 傷害減半。',
    stageHint: 'Ch. 5 & 6',
  },
  {
    id: 'syn_dual_ratelimit',
    name: '雙層限流防爆',
    requiredTemplates: ['api_gateway', 'sliding_window_log'],
    effectSummary: 'API Gateway + Sliding Window → 擋下 Edge Spike 傷害 -2 且下回合 +1 金幣。',
    stageHint: 'Ch. 4',
  },
  {
    id: 'syn_kafka_dlq',
    name: '削峰重試閉環',
    requiredTemplates: ['kafka', 'dlq_retry'],
    effectSummary: 'Kafka + DLQ 同時在場 → DLQ 觸發多活復活時額外抽 1 張牌。',
    stageHint: 'Ch. 10',
  },
  {
    id: 'syn_base62_redis',
    name: '極速短網址鏈路',
    requiredTemplates: ['base62_encoder', 'redis'],
    effectSummary: 'Base62 與 Redis 同時在場 → Base62 登場獲得 +1/+2。',
    stageHint: 'Ch. 8',
  },
  {
    id: 'syn_cdn_abr',
    name: '雲端影音省流',
    requiredTemplates: ['cdn', 'abr_hls'],
    effectSummary: 'Cloudflare CDN + Adaptive HLS → 4K Egress 帳單單次傷害壓在 3 以內。',
    stageHint: 'Ch. 14',
  },
  {
    id: 'syn_s3_delta',
    name: '增量同步防護',
    requiredTemplates: ['block_server', 'delta_sync'],
    effectSummary: 'Amazon S3 + Delta Sync → 回合開始若 Delta Sync 護盾已破自動補回。',
    stageHint: 'Ch. 15',
  },
];

/**
 * 3. Concise 3-line Knowledge Card Backs (painPoint, tradeOff, realWorld)
 */
export const CARD_KNOWLEDGE: Record<string, CardKnowledge> = {
  auto_scaling: {
    painPoint: '自動依 CPU/QPS 增減節點，化解尖峰流量不需人工半夜加機。',
    tradeOff: '冷啟動需數十秒，若流量瞬間暴衝仍需搭配限流或快取。',
    realWorld: 'AWS EC2 Auto Scaling / Kubernetes HPA',
  },
  k8s_hpa: {
    painPoint: '依據指標水平擴展 Pod 副本數，避免單一服務過載崩潰。',
    tradeOff: '若資料庫成為瓶頸，盲目擴展無狀態 Pod 只會壓垮 DB。',
    realWorld: 'Kubernetes / Google Cloud GKE',
  },
  cdn: {
    painPoint: '把靜態資源快取到離用戶最近的邊緣節點，大幅降低源站負載。',
    tradeOff: '跨區快取費用較高，且內容更新時需要處理 Cache Invalidation。',
    realWorld: 'Cloudflare / Akamai / AWS CloudFront',
  },
  nginx_lb: {
    painPoint: '把流量均勻分配至多台 Web 伺服器，消除單點故障（SPOF）。',
    tradeOff: '自身需主備高可用，否則 Load Balancer 也會成為新瓶頸。',
    realWorld: 'Nginx / AWS ALB / Cloudflare',
  },
  redis: {
    painPoint: '記憶體級高速 KV 快取，扛住大量重複讀取避免打爆 DB。',
    tradeOff: '容易發生快取穿透、擊穿、雪崩，需搭配 TTL 與布隆過濾器。',
    realWorld: 'Twitter / GitHub / Discord',
  },
  kafka: {
    painPoint: '非同步解耦生產者與消費者，把瞬間洪峰削平為穩定流速。',
    tradeOff: '系統改為最終一致性，並增加訊息重複消費與順序管理複雜度。',
    realWorld: 'LinkedIn / Uber / Netflix',
  },
  read_replica: {
    painPoint: '主從讀寫分離，把大量查詢導向多個從庫提升系統吞吐。',
    tradeOff: '存在複製延遲（Replication Lag），剛寫完立刻讀可能讀到舊資料。',
    realWorld: 'PostgreSQL / MySQL / Amazon Aurora',
  },
  stateless_web: {
    painPoint: '不將 Session 存在本機記憶體，讓任意伺服器皆可水平替換擴容。',
    tradeOff: '必須依賴 Redis 或 JWT 等集中式狀態儲存層。',
    realWorld: '現代雲原生微服務 / Heroku',
  },
  qps_calculator: {
    painPoint: '用 2 的冪次與日流量快速反推尖峰 QPS 與儲存空間需求。',
    tradeOff: '僅提供數量級估算，真實壓測仍需觀察長尾延遲 P99。',
    realWorld: 'Google / Meta 尖峰流量容量規劃',
  },
  sharded_mysql: {
    painPoint: '依 Sharding Key 將大表水平切分到多台資料庫，突破單機寫入極限。',
    tradeOff: '跨 Shard Join 困難，且面臨再平衡（Resharding）與熱點問題。',
    realWorld: 'Instagram / Pinterest / Vitess',
  },
  api_contract: {
    painPoint: '先定義清楚請求參數與回傳格式，降低前後端協作與重工風險。',
    tradeOff: '過度嚴格的版本控管可能減慢前期 MVP 迭代速度。',
    realWorld: 'Stripe / OpenAPI / gRPC',
  },
  sla_monitor: {
    painPoint: '即時收集指標與告警，讓故障能在用戶回報前被發現並止血。',
    tradeOff: '高基數標籤（High Cardinality）會耗盡監控儲存空間。',
    realWorld: 'Prometheus / Datadog / Grafana',
  },
  token_bucket: {
    painPoint: '以固定速率補充令牌，能在維持平均限流的同時「容許短時突發」。',
    tradeOff: '桶容量與補充速率需要依業務經驗反覆調校。',
    realWorld: 'Amazon AWS / Stripe API',
  },
  sliding_window_log: {
    painPoint: '記錄精確時間戳，徹底消除 Fixed Window 的「視窗邊界雙倍突發」。',
    tradeOff: '必須儲存每筆請求時間戳，超高 QPS 下記憶體成本極高。',
    realWorld: 'Redis Sorted Set 精準限流',
  },
  api_gateway: {
    painPoint: '集中處理認證、SSL、路由與限流，避免每個微服務重複實作。',
    tradeOff: '多一跳網路延遲，且必須部署成多節點高可用集群。',
    realWorld: 'Kong / Envoy / AWS API Gateway',
  },
  backpressure: {
    painPoint: '當下游處理不及時主動通知上游降速，防止整條鏈路 OOM 雪崩。',
    tradeOff: '會短暫增加上游排隊延遲或觸發部分請求被拒（429）。',
    realWorld: 'Reactive Streams / gRPC Flow Control',
  },
  consistent_hashing: {
    painPoint: '節點增減時只搬移約 K/N 的鍵值，大幅降低 Rehashing 衝擊。',
    tradeOff: '純雜湊環容易分配不均，必須搭配 Virtual Nodes 使用。',
    realWorld: 'Amazon Dynamo / Apache Cassandra / Discord',
  },
  virtual_nodes: {
    painPoint: '讓每台實體機器在雜湊環對應多個虛擬位置，撫平負載傾斜。',
    tradeOff: '虛擬節點過多會增加環上查詢與元資料維護開銷。',
    realWorld: 'Cassandra / Riak / Memcached',
  },
  quorum_consensus: {
    painPoint: '透過 W + R > N 確保讀寫集合重疊，達成可調整的強一致性。',
    tradeOff: '提高 W 或 R 會犧牲寫入／讀取延遲與可用性。',
    realWorld: 'DynamoDB / Cassandra / etcd',
  },
  hinted_handoff: {
    painPoint: '目標節點暫時故障時由鄰居代存寫入，確保分區期間仍可寫入。',
    tradeOff: '屬於最終一致性，故障節點恢復前讀不到最新資料。',
    realWorld: 'Apache Cassandra / Dynamo',
  },
  snowflake_id: {
    painPoint: '以時間戳＋機器碼＋序號產出 64-bit 趨勢遞增、全域唯一的整數 ID。',
    tradeOff: '高度依賴系統時鐘單調遞增，需處理 NTP 時鐘回撥問題。',
    realWorld: 'Twitter / Discord / Instagram',
  },
  uuid_v4: {
    painPoint: '無需協調中心或網路請求即可各自獨立生成幾乎不碰撞的 ID。',
    tradeOff: '128-bit 字串較長且非遞增，不利於 MySQL B+Tree 索引效能。',
    realWorld: 'RFC 4122 / 分散式系統追蹤 ID',
  },
  base62_encoder: {
    painPoint: '將遞增整數轉成 0-9a-zA-Z 短字串，7 碼即可支撐超過 3.5 兆網址。',
    tradeOff: '需確保輸入 ID 絕對唯一，否則需額外處理雜湊碰撞。',
    realWorld: 'Bitly / TinyURL',
  },
  bloom_filter: {
    painPoint: '用極小記憶體位元陣列快速排除「肯定不存在」的查詢，擋住快取穿透。',
    tradeOff: '存在些微誤判率（False Positive），且標準版不支援刪除。',
    realWorld: 'Google Bigtable / RocksDB / Chrome',
  },
  url_frontier: {
    painPoint: '以優先權與禮貌佇列管理待爬連結，避免短時間把單一網站爬掛。',
    tradeOff: '佇列規模龐大時需磁碟與記憶體雙層混合管理。',
    realWorld: 'Googlebot / Mercator 爬蟲',
  },
  dns_resolver: {
    painPoint: '快取域名解析結果於本機，省去爬蟲每次連線的外部 DNS 延遲。',
    tradeOff: 'IP 變更時可能因快取未過期而短暫連到舊位址。',
    realWorld: 'Cloudflare 1.1.1.1 / Unbound',
  },
  dlq_retry: {
    painPoint: '把失敗訊息隔離進死信佇列做指數退避重試，避免阻塞正常推播。',
    tradeOff: '需要額外監控與人工補償機制避免資料悄悄積壓。',
    realWorld: 'RabbitMQ / AWS SQS DLQ',
  },
  apns_fcm_worker: {
    painPoint: '以獨立 Worker 池對接多平台推播閘道，避免慢速 API 拖垮主服務。',
    tradeOff: '必須處理第三方供應商限流、失效 Token 清理與重試去重。',
    realWorld: 'Firebase Cloud Messaging / Apple APNs',
  },
  fanout_write: {
    painPoint: '發文時預先寫入好友時間軸快取，讀取時幾乎 O(1) 秒開動態牆。',
    tradeOff: '遭遇億級粉絲的名人發文會引發嚴重的寫入風暴（Hotkey）。',
    realWorld: 'Twitter / Facebook 一般用戶動態',
  },
  fanout_read: {
    painPoint: '讀取時才即時聚合追蹤對象貼文，徹底避開名人帳號寫入爆炸。',
    tradeOff: '讀取時間軸延遲較高，通常只針對名人帳號採混合模式。',
    realWorld: 'Twitter 名人混合動態牆',
  },
  websocket_gw: {
    painPoint: '維持全雙工長連線，讓聊天訊息能毫秒級雙向即時推送。',
    tradeOff: '是有狀態連線，部署滾動更新或擴容時需妥善轉移連線。',
    realWorld: 'Discord / Slack / WhatsApp',
  },
  heartbeat_mgr: {
    painPoint: '週期性傳送小型 ping/pong 偵測半開斷線，即時釋放殭屍連線。',
    tradeOff: '過於頻繁的心跳會增加行動端耗電與不必要的頻寬開銷。',
    realWorld: 'Slack / Socket.IO / gRPC',
  },
  trie_tree: {
    painPoint: '以字元前綴共享樹狀路徑，並預存 Top-K 結果達成毫秒級搜尋補全。',
    tradeOff: '節點數龐大時相當耗費記憶體，需定期離線重建與分片。',
    realWorld: 'Google Search / Elasticsearch',
  },
  topk_cache: {
    painPoint: '直接快取最熱門搜尋前綴的前 K 筆建議，避開重複走訪整棵 Trie。',
    tradeOff: '即時爆紅關鍵字可能需要等數分鐘彙整才能反映到榜單。',
    realWorld: 'Google / Redis Sorted Set',
  },
  dag_transcoder: {
    painPoint: '將影片轉碼拆成有向無環圖（DAG）任務平行處理，加速多解析度上線。',
    tradeOff: '任務編排與失敗局部重跑的系統複雜度大幅提高。',
    realWorld: 'YouTube / Netflix / Airflow',
  },
  abr_hls: {
    painPoint: '依客戶端當下網速自動切換影片畫質切片，確保流暢不卡頓。',
    tradeOff: '必須同時儲存並快取多種解析度與位元率版本。',
    realWorld: 'YouTube / Twitch / Apple HLS',
  },
  block_server: {
    painPoint: '將大檔切分成小區塊（Blocks）並做加密與壓縮，提升上傳穩定度。',
    tradeOff: '需要額外維護 Metadata DB 記錄區塊清單與版本索引。',
    realWorld: 'Amazon S3 / Google Drive / Dropbox',
  },
  delta_sync: {
    painPoint: '修改檔案時只上傳變動過的區塊，大幅節省頻寬與同步時間。',
    tradeOff: '需實作區塊雜湊比對與跨裝置衝突合併（Conflict Resolution）。',
    realWorld: 'Dropbox / Google Drive / rsync',
  },
  multi_dc: {
    painPoint: '跨地理區域多機房雙活部署，單一資料中心斷電仍可維持 99.999%。',
    tradeOff: '建置成本極高，且跨洋光纖延遲讓強一致性變得非常困難。',
    realWorld: 'Google Cloud Spanner / Netflix Multi-Region',
  },
  envoy_proxy: {
    painPoint: '在微服務 Sidecar 層無侵入式補上 TLS 加密、重試、熔斷與可觀測性。',
    tradeOff: '每個 Pod 多一層代理 hop，會微幅增加記憶體與 P99 延遲。',
    realWorld: 'Lyft 開源 Envoy，並成為 Istio 與 Kubernetes Service Mesh 核心',
  },
  google_spanner: {
    painPoint: '靠 TrueTime 原子鐘與 Paxos 實現全球跨洲外部一致性與高可用分散式交易。',
    tradeOff: '跨洲寫入需等待 Commit Wait，建置與雲端託管成本遠高於單區 DB。',
    realWorld: 'Google Ads / Google Play 核心帳務與全球金融分散式資料庫',
  },
  ebpf_cilium: {
    painPoint: '直接在 Linux Kernel 層做零拷貝網路過濾與安全觀測，繞過緩慢的 iptables。',
    tradeOff: '開發與除錯需熟悉核心驗證器限制，且依賴較新的 Linux Kernel 版本。',
    realWorld: 'Cloudflare DDoS 防護與 Google GKE / AWS EKS 預設 Cilium 網路層',
  },
  // === Expanded Card Pool Real-World Knowledge ===
  browser_cache: {
    painPoint: '將靜態資源直接緩存在用戶端瀏覽器，重複訪問完全零網路請求。',
    tradeOff: '無法跨用戶共享快取，且發版時需靠檔名 Hash 或 Cache-Control 避免舊版殘留。',
    realWorld: 'Chrome HTTP Cache / GitHub 靜態資源長效快取',
  },
  memcached: {
    painPoint: '極簡多執行緒純記憶體 KV 快取，單機高併發讀取效能極致穩定。',
    tradeOff: '不支援複雜資料結構、持久化與主從複製，故障後需重新預熱。',
    realWorld: 'Facebook Memcached 架構 / Wikipedia / Etsy',
  },
  postgres_sql: {
    painPoint: '提供完整 ACID 交易、強大索引與 SQL 查詢，是絕大多數系統的主力資料庫。',
    tradeOff: '單機寫入擴展受限，資料量達數十 TB 時需規劃讀寫分離或分片。',
    realWorld: 'Instagram / GitLab / Figma 核心資料庫',
  },
  mongodb: {
    painPoint: '以 JSON Document 靈活儲存非結構化與巢狀資料，加速功能迭代。',
    tradeOff: '跨集合分散式交易開銷較大，且不適合多層複雜關聯 Join。',
    realWorld: 'Adobe / Coinbase / Forbes 內容儲存',
  },
  neo4j_graph: {
    painPoint: '原生圖資料庫用指標遍歷關係，好友推薦與二度人脈查詢達毫秒級。',
    tradeOff: '水平分片難度遠高於關聯式或 KV 儲存，通常只負責關係查詢子系統。',
    realWorld: 'LinkedIn 社交圖譜 / Uber 詐欺偵測 / eBay',
  },
  cassandra: {
    painPoint: '無單點主從的 AP 寬列儲存，極適合海量時序與寫多讀少的工作負載。',
    tradeOff: '不支援 Join 與強一致跨行交易，查詢模式必須在建表前決定。',
    realWorld: 'Discord 聊天訊息儲存 / Apple / Netflix',
  },
  dynamodb: {
    painPoint: '全託管 Serverless 鍵值資料庫，提供可預期的個位數毫秒讀寫延遲。',
    tradeOff: '熱點 Partition Key 仍會觸發節流，且大量掃表查詢帳單極高。',
    realWorld: 'Amazon Prime Day / Duolingo / Lyft',
  },
  geodns: {
    painPoint: '依據用戶來源 IP 地理位置回傳最近機房 IP，大幅縮短跨洋往返延遲。',
    tradeOff: '受用戶本機 DNS TTL 影響，機房故障切換並非即時生效。',
    realWorld: 'Cloudflare GeoDNS / AWS Route 53 Latency Routing',
  },
  maglev_lb: {
    painPoint: '以一致性雜湊在軟體層實作超高速 L4 封包轉發，取代昂貴硬體負載均衡。',
    tradeOff: '僅處理傳輸層（L4），無法依 HTTP URL 路徑或 Cookie 做細粒度路由。',
    realWorld: 'Google Maglev / Cloudflare Unimog',
  },
  rabbitmq: {
    painPoint: '支援靈活 Exchange/Routing 規則與確認重試的輕量企業級訊息佇列。',
    tradeOff: '超高吞吐與長天期事件回溯能力不如 Apache Kafka。',
    realWorld: 'Reddit / Shopify / Robinhood 任務佇列',
  },
  fixed_window: {
    painPoint: '每個時間區間只維護一個整數計數器，記憶體開銷極低且實作最簡單。',
    tradeOff: '存在跨視窗邊界雙倍流量暴衝（Edge Spike）的先天漏洞。',
    realWorld: '早期 REST API 簡易計數限流',
  },
  leaking_bucket: {
    painPoint: '以 FIFO 佇列與固定速率漏出請求，讓下游服務永遠維持平穩負載。',
    tradeOff: '無法容許短暫合法的突發流量，排隊過滿時舊請求會被直接丟棄。',
    realWorld: 'Shopify API 速率控制 / NGINX limit_req',
  },
  gossip_protocol: {
    painPoint: '各節點隨機與鄰居交換成員狀態，無中心協調者即可自動偵測故障。',
    tradeOff: '狀態收斂屬最終一致性，叢集越大傳播延遲越久。',
    realWorld: 'Apache Cassandra / Consul / HashiCorp Serf',
  },
  merkle_tree: {
    painPoint: '透過分層雜湊樹快速比對兩台副本差異，只需傳輸不一致的葉節點區塊。',
    tradeOff: '資料變動頻繁時，重新計算整棵樹的雜湊根仍有 CPU 開銷。',
    realWorld: 'Amazon Dynamo 反熵修復 / Git / Bitcoin',
  },
  zookeeper: {
    painPoint: '提供分散式鎖、選主、組態管理與成員清單，確保叢集控制面強一致性。',
    tradeOff: '寫入吞吐有限且維運門檻高，不適合用來儲存大量業務資料。',
    realWorld: '早期 Apache Kafka / Hadoop HBase / ClickHouse',
  },
  // === Boss Disaster & Traffic Cards (every single card grounded in real incidents/products) ===
  thundering_herd: {
    painPoint: '大量快取同時失效或斷線重連時，請求如牛群同時衝垮後端資料庫。',
    tradeOff: '須以互斥鎖（Mutex）、TTL 隨機抖動（Jitter）與請求合併（Singleflight）化解。',
    realWorld: '淘寶雙11 整點搶購 / Facebook Memcached 快取雪崩',
  },
  ddos_burst: {
    painPoint: '殭屍網路在數秒內發動海量異常連線，塞爆應用層執行緒與頻寬。',
    tradeOff: '須在邊緣層佈署 Anycast 清洗、IP 信譽與動態限流，避免打到源站。',
    realWorld: 'Cloudflare 擋下 3.8 Tbps DDoS / 2016 Dyn DNS 攻擊',
  },
  edge_spike: {
    painPoint: '利用 Fixed Window 跨分鐘歸零的漏洞，在交界處瞬間灌入雙倍上限流量。',
    tradeOff: '改用 Sliding Window Log 或 Sliding Window Counter 即可消除邊界暴衝。',
    realWorld: 'Cloudflare / Stripe API 邊界限流防護',
  },
  node_crash_rehash: {
    painPoint: '傳統取模雜湊 hash % N 在節點故障時會讓幾乎全部快取同時失效重搬。',
    tradeOff: '須改用 Consistent Hashing + Virtual Nodes 將搬移量壓縮到約 K/N。',
    realWorld: 'Amazon Dynamo / Discord 叢集擴縮容重平衡',
  },
  network_partition: {
    painPoint: '跨機房網路斷裂導致叢集分裂成孤島，系統必須在 CP 與 AP 間做出取捨。',
    tradeOff: '須搭配 Quorum（W+R>N）、超時隔離與 Hinted Handoff 控制損害範圍。',
    realWorld: 'GitHub 2018 MySQL 跨區網路分區事故',
  },
  single_server_spike: {
    painPoint: '所有流量與資料都集中在單一主機（SPOF），一旦滿載即全站停止回應。',
    tradeOff: '透過無狀態 Web 層 + Load Balancer 水平擴展即可消除單點瓶頸。',
    realWorld: '早期 Twitter "Fail Whale" 宕機事故 / 雙11 搶購',
  },
  static_asset_flood: {
    painPoint: '大量未快取的圖片、JS、影片直接回源讀取，瞬間耗盡源站頻寬與磁碟 I/O。',
    tradeOff: '將靜態資源卸載至 CDN 邊緣節點並搭配 Cache-Control 長效快取。',
    realWorld: 'Netflix Open Connect / Cloudflare 邊緣快取',
  },
  db_rw_bottleneck: {
    painPoint: '高併發讀寫與長交易爭搶同一張資料庫表鎖，造成查詢全面排隊逾時。',
    tradeOff: '需搭配 Redis 快取熱點、主從讀寫分離與水平分片（Sharding）降壓。',
    realWorld: 'Instagram 早期 PostgreSQL 讀寫分離與分片',
  },
  bot_crawler: {
    painPoint: '高頻自動化腳本不斷掃描無效路徑或未快取頁面，嚴重浪費後端運算資源。',
    tradeOff: '需在入口結合 Bloom Filter、驗證碼挑戰與依 IP/Token 的速率限制。',
    realWorld: 'Reddit / Cloudflare Bot Management 防爬蟲',
  },
  qps_tsunami: {
    painPoint: '僅以日均流量準備主機，面對突發 5～10 倍尖峰 QPS 時瞬間雪崩。',
    tradeOff: '應依尖峰倍數與 P99 延遲估算容量，並預留 Auto-Scaling 緩衝區。',
    realWorld: 'Pokemon GO 2016 上線首日流量低估 50 倍宕機',
  },
  scope_creep: {
    painPoint: '需求範圍不斷膨脹未設邊界，導致架構過度設計、資源分散且難以如期上線。',
    tradeOff: '應在 Step 1 先鎖定核心 MVP 與量化 SLA，非關鍵功能分期演進。',
    realWorld: 'Healthcare.gov 2013 上線初期規格膨脹事故',
  },
  retry_storm: {
    painPoint: '下游微服務變慢時上游無上限立即重試，將正常流量放大數倍壓垮整條鏈路。',
    tradeOff: '須導入 Exponential Backoff + Jitter、重試預算與 Circuit Breaker 熔斷。',
    realWorld: 'AWS / Google SRE 級聯故障與退避重試實踐',
  },
  celebrity_hotkey: {
    painPoint: '單一熱門 Key 吸引數千萬讀寫集中灌入同一分片，令局部節點 CPU 飆滿。',
    tradeOff: '須搭配本地記憶體快取、Key 加隨機後綴拆分或切換 Fanout-on-Read。',
    realWorld: 'Taylor Swift 巡演 Ticketmaster 搶票癱瘓 / 微博熱搜爆掉',
  },
  split_brain_write: {
    painPoint: '網路不穩時兩個節點同時自認為 Primary 接受寫入，造成資料不可逆分叉衝突。',
    tradeOff: '需仰賴 Raft/Paxos 選舉、Fencing Token 或 Vector Clocks 解決衝突。',
    realWorld: 'GitHub 2018 Orchestrator 雙主切換與資料一致性事故',
  },
  clock_skew: {
    painPoint: '伺服器間 NTP 時鐘回撥或偏移，使依賴時間戳的分散式 ID 發生碰撞與亂序。',
    tradeOff: '需偵測時鐘回撥暫停發號、改用邏輯時鐘或單調遞增序號容錯。',
    realWorld: 'Google Spanner TrueTime 原子鐘 / Twitter Snowflake 容錯',
  },
  hash_collision: {
    painPoint: '不同長網址雜湊後產生相同短碼，迫使寫入流程反覆查表重算並拖慢吞吐。',
    tradeOff: '改用唯一遞增 ID + Base62 編碼可根除碰撞，或以 Bloom Filter 預先查重。',
    realWorld: 'Bitly / TinyURL 短網址編碼與碰撞檢測',
  },
  spider_trap: {
    painPoint: '動態參數或無限日曆連結讓爬蟲不斷抓取重複內容，耗盡佇列與儲存空間。',
    tradeOff: '須限制 URL 最大長度、規範化正規表達式並以 Bloom Filter 嚴格去重。',
    realWorld: 'Googlebot 動態參數陷阱過濾 / Common Crawl',
  },
  push_storm: {
    painPoint: '全站促銷活動一鍵發出百萬則推播，直接阻塞外部 APNs/FCM 閘道與 Worker 池。',
    tradeOff: '需透過 Kafka 分批排隊、速率節流與 Dead Letter Queue 隔離失敗重試。',
    realWorld: 'Slack / Firebase Cloud Messaging 大促推播限速',
  },
  zombie_conn: {
    painPoint: '客戶端無聲斷線後伺服器仍保留大量半開 Socket，最終耗盡 File Descriptor。',
    tradeOff: '須設定 Heartbeat 心跳偵測、Idle Timeout 與 OS 核心 tcp_keepalive 回收。',
    realWorld: 'WhatsApp 單機百萬長連線 FreeBSD 核心調優 / Discord',
  },
  hot_prefix: {
    painPoint: '熱門關鍵字每個擊鍵都觸發高頻搜尋，瞬間壓垮 Trie 前綴節點與查詢叢集。',
    tradeOff: '需在前端加入 Debounce 防抖，後端以 Top-K Cache 直接記憶體命中回傳。',
    realWorld: 'Google Search Autocomplete / Amazon 搜尋列快取',
  },
  cdn_egress_bill: {
    painPoint: '高解析度影音無節制直推原畫質切片，導致 CDN 出站流量費用指數暴增。',
    tradeOff: '透過 Adaptive HLS 動態調降碼率、熱門影片多層快取與冷門降階壓低成本。',
    realWorld: 'YouTube 轉碼壓縮 / Twitch 碼率成本與 egress 優化',
  },
  conflict_file: {
    painPoint: '多台裝置同時離線編輯並上傳同一檔案，造成覆寫遺失或整份大檔重複傳輸。',
    tradeOff: '需以 Block Server 切塊比對差異（Delta Sync）並保留衝突副本供用戶合併。',
    realWorld: 'Dropbox / Google Drive 離線衝突副本合併機制',
  },
};

export function getCardKnowledge(templateId: string): CardKnowledge {
  const entry = CARD_KNOWLEDGE[templateId];
  if (!entry) {
    throw new Error(`Missing CardKnowledge entry for templateId: ${templateId}`);
  }
  return entry;
}

/**
 * 4. 16 Interactive Chapter Architecture Blueprints (Unlocked upon clearing each stage)
 */
export const CHAPTER_BLUEPRINTS: Record<StageNumber, ChapterBlueprint> = {
  1: {
    stage: 1,
    chapter: 'Ch. 1',
    title: 'Scale from Zero to Millions',
    nodes: [
      { id: 'c', label: 'Client', x: 56, y: 110, role: '發起請求的手機與瀏覽器用戶端。', kind: 'client' },
      { id: 'cdn', label: 'CDN', x: 165, y: 46, role: '就近快取靜態資源，大幅降低源站流量。', kind: 'edge' },
      { id: 'lb', label: 'Load Balancer', x: 165, y: 140, role: '將流量平均分派至多個無狀態 Web 節點。', kind: 'edge' },
      { id: 'web', label: 'Web Tier', x: 295, y: 140, role: '無狀態應用層，可隨時透過 Auto-Scaling 水平擴容。', kind: 'service' },
      { id: 'redis', label: 'Redis', x: 425, y: 66, role: '記憶體快取層，吸收重複讀取避免壓垮資料庫。', kind: 'data' },
      { id: 'db', label: 'Master/Replica', x: 425, y: 162, role: '讀寫分離資料庫，主庫寫入、多從庫分擔查詢。', kind: 'data' },
    ],
    edges: [
      { from: 'c', to: 'cdn', label: '靜態' },
      { from: 'c', to: 'lb', label: 'API' },
      { from: 'lb', to: 'web' },
      { from: 'web', to: 'redis' },
      { from: 'web', to: 'db' },
    ],
    story: {
      incident: {
        title: 'Fail Whale 宕機鯨魚降臨',
        visualType: 'TRAFFIC_FLOOD',
        narration: '你的爆紅產品只有一台伺服器，週五晚上流量暴漲 10 倍，CPU 噴煙、網站只剩一隻藍色鯨魚在安慰用戶。',
        realWorldCase: '2008 年 Twitter 暴紅期著名的「Fail Whale」頻頻宕機事件',
      },
      resolutionSteps: [
        {
          title: '邊緣攔截靜態海',
          narration: '先把圖片、JS/CSS 全丟給 CDN，源站瞬間少掉一半以上無聊的搬磚流量。',
          highlightNodeIds: ['c', 'cdn'],
          highlightEdgeIds: ['c->cdn'],
        },
        {
          title: '分流＋無狀態橫向擴容',
          narration: '前面架起 Load Balancer，後面排開一堆無狀態 Web 節點，哪台掛了立刻無痛踢掉。',
          highlightNodeIds: ['lb', 'web'],
          highlightEdgeIds: ['c->lb', 'lb->web'],
        },
        {
          title: '快取與讀寫分離救 DB',
          narration: '熱門查詢先問 Redis，寫入才碰 Master、讀取分流給 Replica，資料庫終於能喘口氣。',
          highlightNodeIds: ['redis', 'db'],
          highlightEdgeIds: ['web->redis', 'web->db'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 系統穩定運行中',
        narration: 'SLA 回到 99.99%，暴躁老闆終於閉嘴，工程師準時在週五 18:00 關電腦去吃燒肉。',
        industryResult: '真實世界：Twitter 與 Instagram 皆靠此演進撐過千萬級日活爆發期。',
      },
    },
  },
  2: {
    stage: 2,
    chapter: 'Ch. 2',
    title: 'Back-of-the-Envelope Estimation',
    nodes: [
      { id: 'dau', label: 'DAU → QPS', x: 74, y: 110, role: '以 86,400 秒估算平均與 2~5 倍尖峰 QPS。', kind: 'client' },
      { id: 'mem', label: 'Cache 20%', x: 220, y: 55, role: '依 80/20 法則估算出熱門資料所需記憶體。', kind: 'service' },
      { id: 'disk', label: '5yr Storage', x: 220, y: 165, role: '乘上 5 年保存期限估算總磁碟容量。', kind: 'data' },
      { id: 'shard', label: 'Sharded DB', x: 390, y: 110, role: '當單機容量不足時，提前規劃分片數量與頻寬。', kind: 'data' },
    ],
    edges: [
      { from: 'dau', to: 'mem' },
      { from: 'dau', to: 'disk' },
      { from: 'mem', to: 'shard' },
      { from: 'disk', to: 'shard' },
    ],
    story: {
      incident: {
        title: '用「感覺」估容量的慘劇',
        visualType: 'SCOPE_CHAOS',
        narration: 'PM 說「大概沒多少人用吧」，上線當天尖峰直接是平均的 5 倍，硬碟爆滿、帳單直接飆破季度預算。',
        realWorldCase: '2016 年 Pokémon GO 上線初期低估實際湧入人數達 50 倍（Google 協助救急擴容）',
      },
      resolutionSteps: [
        {
          title: '餐巾紙算出真實尖峰',
          narration: '先把 DAU 除以 86,400 秒算出平均 QPS，再乘上尖峰倍率抓出真正的生存門檻。',
          highlightNodeIds: ['dau'],
          highlightEdgeIds: [],
        },
        {
          title: '算準記憶體與五年磁碟',
          narration: '套用 80/20 法則算出熱門資料需要多少 Cache RAM，並把五年保存量乘清楚避免爆盤。',
          highlightNodeIds: ['mem', 'disk'],
          highlightEdgeIds: ['dau->mem', 'dau->disk'],
        },
        {
          title: '提前規劃分片數量',
          narration: '確定單機扛不下後立刻設計 Sharded DB，不讓半夜搬資料變成工程師惡夢。',
          highlightNodeIds: ['shard'],
          highlightEdgeIds: ['mem->shard', 'disk->shard'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 預算與容量雙達標',
        narration: 'CFO 終於沒拿財務報表追殺你，團隊在尖峰來臨前就從容開好了剛好的機器。',
        industryResult: '真實世界：Google SRE 容量規劃原則要求所有服務上線前完成尖峰流量估算。',
      },
    },
  },
  3: {
    stage: 3,
    chapter: 'Ch. 3',
    title: 'Framework for Interviews',
    nodes: [
      { id: 's1', label: 'Step 1 澄清', x: 75, y: 110, role: '釐清功能需求、規模與 SLA 非功能指標。', kind: 'client' },
      { id: 's2', label: 'Step 2 高層圖', x: 205, y: 110, role: '先定義 API Contract 並畫出 MVP 元件草圖。', kind: 'edge' },
      { id: 's3', label: 'Step 3 深挖', x: 335, y: 110, role: '針對核心瓶頸展開資料結構、分片與容錯細節。', kind: 'service' },
      { id: 's4', label: 'Step 4 收斂', x: 452, y: 110, role: '補上 Prometheus 監控告警、日誌與擴展總結。', kind: 'data' },
    ],
    edges: [
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3' },
      { from: 's3', to: 's4' },
    ],
    story: {
      incident: {
        title: '沒問需求就開幹的專案災難',
        visualType: 'SCOPE_CHAOS',
        narration: '開會五分鐘就急著寫微服務，做到第三個月才發現大家以為的需求跟 SLA 目標完全不一樣。',
        realWorldCase: '2012 年 Knight Capital 軟體部署缺乏核對與監控，45 分鐘內蒸發 4.4 億美元',
      },
      resolutionSteps: [
        {
          title: '先澄清邊界與非功能指標',
          narration: '動手前先把功能清單、QPS 目標與可接受延遲白紙黑字問清楚，拒絕需求盲開。',
          highlightNodeIds: ['s1', 's2'],
          highlightEdgeIds: ['s1->s2'],
        },
        {
          title: '對準瓶頸展開深挖',
          narration: '把 80% 時間花在真正的單點瓶頸與容錯設計，而不是在登入按鈕上討論三十分鐘。',
          highlightNodeIds: ['s3'],
          highlightEdgeIds: ['s2->s3'],
        },
        {
          title: '補上監控與回滾退路',
          narration: '掛上 Prometheus 指標與告警，讓系統出事時能秒知、秒降級、秒止血。',
          highlightNodeIds: ['s4'],
          highlightEdgeIds: ['s3->s4'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 架構審查一次通過',
        narration: 'Staff Engineer 看完點頭微笑，連原本想臨時加需求的老闆都覺得沒地方挑毛病。',
        industryResult: '真實世界：Amazon PR/FAQ 與 Google Design Doc 皆強調先寫清假設與可觀測性。',
      },
    },
  },
  4: {
    stage: 4,
    chapter: 'Ch. 4',
    title: 'Design a Rate Limiter',
    nodes: [
      { id: 'c', label: 'Client', x: 60, y: 110, role: '發送正常與突發 API 請求的用戶端。', kind: 'client' },
      { id: 'gw', label: 'API Gateway', x: 185, y: 110, role: '在邊界統一執行限流規則與 429 退避回應。', kind: 'edge' },
      { id: 'rl', label: 'Token/Window', x: 325, y: 62, role: 'Token Bucket 允突發；Sliding Window 消邊界暴衝。', kind: 'service' },
      { id: 'redis', label: 'Redis Counter', x: 325, y: 162, role: '集中記錄跨閘道共享的請求計數與時間戳。', kind: 'data' },
      { id: 'api', label: 'Backend API', x: 452, y: 110, role: '受保護的後端核心微服務，免於瞬間打穿。', kind: 'service' },
    ],
    edges: [
      { from: 'c', to: 'gw' },
      { from: 'gw', to: 'rl' },
      { from: 'rl', to: 'redis' },
      { from: 'gw', to: 'api', label: '放行' },
    ],
    story: {
      incident: {
        title: '爬蟲與突發流量把 API 灌爆',
        visualType: 'TRAFFIC_FLOOD',
        narration: '沒有設限流閘道，半夜一支失控爬蟲每秒轟炸 5,000 次，後端伺服器與雲端帳單雙雙起火。',
        realWorldCase: '2016 年 Dyn DNS 大規模流量洪峰與大型電商搶購無上限重試雪崩',
      },
      resolutionSteps: [
        {
          title: '在邊界架設 API Gateway',
          narration: '讓異常請求在門外就直接拿到禮貌的 HTTP 429，根本沒機會碰到後端服務。',
          highlightNodeIds: ['c', 'gw'],
          highlightEdgeIds: ['c->gw'],
        },
        {
          title: '精準切換限流演算法',
          narration: '用 Token Bucket 優雅放行合法短時突發，用 Sliding Window 徹底消滅整點邊界雙倍暴衝。',
          highlightNodeIds: ['rl', 'redis'],
          highlightEdgeIds: ['gw->rl', 'rl->redis'],
        },
        {
          title: '保護核心 Backend API',
          narration: '跨節點計數同步在 Redis，只有符合額度的請求能被安全放行到核心服務。',
          highlightNodeIds: ['api'],
          highlightEdgeIds: ['gw->api'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 惡意請求全數擋於門外',
        narration: '爬蟲工程師盯著滿螢幕的 429 陷入沉思，你的核心 API 卻平穩得像在睡午覺。',
        industryResult: '真實世界：Stripe 與 Cloudflare 透過邊緣分散式限流守住每秒數百萬筆請求。',
      },
    },
  },
  5: {
    stage: 5,
    chapter: 'Ch. 5',
    title: 'Consistent Hashing',
    nodes: [
      { id: 'key', label: 'Hash(Key)', x: 75, y: 110, role: '透過雜湊函數將資料鍵值映射到環上座標。', kind: 'client' },
      { id: 'ring', label: 'Hash Ring', x: 245, y: 110, role: '順時針尋找第一個遇到的節點，故障只影響鄰居。', kind: 'edge' },
      { id: 'vn', label: 'Virtual Nodes', x: 245, y: 38, role: '每台機器映射多個虛擬節點，均勻分散熱點傾斜。', kind: 'service' },
      { id: 's1', label: 'Node A/B/C', x: 420, y: 110, role: '實際承載 KV 或快取資料的叢集伺服器。', kind: 'data' },
    ],
    edges: [
      { from: 'key', to: 'ring' },
      { from: 'vn', to: 'ring' },
      { from: 'ring', to: 's1', label: 'K/N 搬移' },
    ],
    story: {
      incident: {
        title: '拔掉一台快取機引發全站雪崩',
        visualType: 'HOTKEY_EXPLOSION',
        narration: '原本用簡單的 hash(key) % N 分流，結果死掉 1 台節點害 80% 快取鍵值大洗牌，資料庫直接當場陣亡。',
        realWorldCase: '早期電商與大型快取叢集擴縮容時因取模重雜湊引發的集體 Cache Miss',
      },
      resolutionSteps: [
        {
          title: '把雜湊空間捲成環形',
          narration: '將 Key 與節點同時映射到 Hash Ring，節點上下線時只有相鄰 K/N 的資料需要搬家。',
          highlightNodeIds: ['key', 'ring'],
          highlightEdgeIds: ['key->ring'],
        },
        {
          title: '鋪滿 Virtual Nodes 防傾斜',
          narration: '每台實體機分身成數百個虛擬節點均勻插環，徹底告別「某台累死、旁邊納涼」的慘況。',
          highlightNodeIds: ['vn'],
          highlightEdgeIds: ['vn->ring'],
        },
        {
          title: '平順路由至叢集節點',
          narration: '順時針找第一個存活節點，加機器擴容再也不用祈禱凌晨三點別出事。',
          highlightNodeIds: ['s1'],
          highlightEdgeIds: ['ring->s1'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 零宕機動態擴縮容完成',
        narration: '快取命中率穩穩維持在 96% 以上，SRE 甚至一邊喝珍奶一邊完成節點滾動更換。',
        industryResult: '真實世界：Discord 與 Amazon DynamoDB 皆採用一致性雜湊實現彈性分區。',
      },
    },
  },
  6: {
    stage: 6,
    chapter: 'Ch. 6',
    title: 'Key-Value Store',
    nodes: [
      { id: 'cli', label: 'Client', x: 60, y: 110, role: '向任意協調者節點發起 PUT / GET 請求。', kind: 'client' },
      { id: 'coord', label: 'Coordinator', x: 185, y: 110, role: '依雜湊環決定負責複製的 N 個節點並執行 Quorum。', kind: 'edge' },
      { id: 'q', label: 'W + R > N', x: 325, y: 60, role: '強制讀寫集合重疊，達成可調式強一致性。', kind: 'service' },
      { id: 'hh', label: 'Hinted Handoff', x: 325, y: 162, role: '節點失聯時暫存寫入，恢復後非同步補回資料。', kind: 'async' },
      { id: 'lsm', label: 'WAL + SSTable', x: 452, y: 110, role: '各節點底層儲存引擎，兼顧高寫入吞吐與壓縮。', kind: 'data' },
    ],
    edges: [
      { from: 'cli', to: 'coord' },
      { from: 'coord', to: 'q' },
      { from: 'coord', to: 'hh' },
      { from: 'q', to: 'lsm' },
      { from: 'hh', to: 'lsm' },
    ],
    story: {
      incident: {
        title: '43 秒斷線引發的腦裂噩夢',
        visualType: 'SPLIT_BRAIN',
        narration: '跨機房光纖突然斷線，兩邊機房各自以為自己是老大並瘋狂覆寫資料，合併時衝突多到工程師想辭職。',
        realWorldCase: '2018 年 GitHub 跨美東光纖中斷引發的 MySQL 網路分區與腦裂故障',
      },
      resolutionSteps: [
        {
          title: '協調者掌管副本 Quorum',
          narration: '透過 Coordinator 強制執行 W + R > N，確保讀取集合一定會踩到最新寫入的副本。',
          highlightNodeIds: ['cli', 'coord', 'q'],
          highlightEdgeIds: ['cli->coord', 'coord->q'],
        },
        {
          title: '暫離節點靠 Hinted Handoff',
          narration: '如果有節點暫時失聯，鄰居先幫忙把寫入記在小本本上，等它復活再自動補送。',
          highlightNodeIds: ['hh'],
          highlightEdgeIds: ['coord->hh'],
        },
        {
          title: 'WAL + SSTable 穩固落盤',
          narration: '底層寫入追加日誌並壓縮成 SSTable，就算突然斷電也不怕寫到一半的資料蒸發。',
          highlightNodeIds: ['lsm'],
          highlightEdgeIds: ['q->lsm', 'hh->lsm'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 腦裂解除、資料一致修復',
        narration: '一致性與可用性終於取得平衡，團隊再也不必拿 Excel 手動比對遺失的訂單。',
        industryResult: '真實世界：Amazon Dynamo 與 Apache Cassandra 皆以此套設計撐起全球寫入。',
      },
    },
  },
  7: {
    stage: 7,
    chapter: 'Ch. 7',
    title: 'Unique ID Generator',
    nodes: [
      { id: 'ts', label: '41b Timestamp', x: 95, y: 60, role: '毫秒級時間戳確保全域趨勢遞增，利於索引。', kind: 'edge' },
      { id: 'mid', label: '10b Worker ID', x: 95, y: 158, role: '區分資料中心與機器編號，防止跨機碰撞。', kind: 'service' },
      { id: 'seq', label: '12b Sequence', x: 265, y: 110, role: '每毫秒支援最高 4,096 筆獨立序號。', kind: 'async' },
      { id: 'id', label: 'Snowflake 64b', x: 425, y: 110, role: '高吞吐無鎖分散式 64-bit 唯一主鍵。', kind: 'data' },
    ],
    edges: [
      { from: 'ts', to: 'seq' },
      { from: 'mid', to: 'seq' },
      { from: 'seq', to: 'id' },
    ],
    story: {
      incident: {
        title: '自增主鍵鎖死與時鐘倒退撞號',
        visualType: 'SPLIT_BRAIN',
        narration: '單一 DB 自增 ID 成為全站寫入瓶頸；改用隨機 UUID 又把 B+Tree 索引寫碎到查詢慢如蝸牛。',
        realWorldCase: '2010 年 Twitter 放棄 MySQL 自增序列、轉而開源 Snowflake ID 的架構演進',
      },
      resolutionSteps: [
        {
          title: '切分時間戳與機器識別碼',
          narration: '41-bit 毫秒時間戳保證趨勢遞增，10-bit Worker ID 確保每台伺服器天生互不撞碼。',
          highlightNodeIds: ['ts', 'mid'],
          highlightEdgeIds: ['ts->seq', 'mid->seq'],
        },
        {
          title: '加上同毫秒 12-bit 序列號',
          narration: '就算同一毫秒湧進四千筆訂單，也能在記憶體內零鎖高速發號不排隊。',
          highlightNodeIds: ['seq'],
          highlightEdgeIds: [],
        },
        {
          title: '組裝出 64-bit Snowflake ID',
          narration: '比 128-bit UUID 省一半儲存空間，又能完美貼合資料庫聚集索引寫入。',
          highlightNodeIds: ['id'],
          highlightEdgeIds: ['seq->id'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 每秒數十萬筆無鎖發號',
        narration: '資料庫主鍵鎖爭議徹底清零，訂單與推文流水號整齊到讓有強迫症的工程師落淚。',
        industryResult: '真實世界：Twitter、Discord 與 Instagram 皆採用類 Snowflake 的 64-bit ID 方案。',
      },
    },
  },
  8: {
    stage: 8,
    chapter: 'Ch. 8',
    title: 'URL Shortener',
    nodes: [
      { id: 'c', label: 'Client', x: 58, y: 110, role: '點擊短網址並期待 301/302 極速轉址。', kind: 'client' },
      { id: 'bf', label: 'Bloom Filter', x: 185, y: 60, role: '在入口過濾肯定是無效的短碼，防止快取穿透。', kind: 'edge' },
      { id: 'b62', label: 'Base62', x: 185, y: 162, role: '將唯一整數 ID 編碼成 7 碼英數短網址。', kind: 'service' },
      { id: 'cache', label: 'Redis Cache', x: 335, y: 60, role: '熱點短網址直接記憶體命中秒回轉址。', kind: 'data' },
      { id: 'db', label: 'URL DB', x: 445, y: 140, role: '持久化儲存短碼與長網址對應關係。', kind: 'data' },
    ],
    edges: [
      { from: 'c', to: 'bf' },
      { from: 'bf', to: 'cache' },
      { from: 'c', to: 'b62', label: '建立' },
      { from: 'b62', to: 'db' },
      { from: 'cache', to: 'db' },
    ],
    story: {
      incident: {
        title: '不存在的短碼穿透打穿資料庫',
        visualType: 'DATA_BOTTLENECK',
        narration: '駭客亂猜十萬個假短網址，Redis 每次都 Miss 只好回頭猛查資料庫，連帶著正常用戶全部轉圈圈。',
        realWorldCase: 'Bitly 與大型短網址平台防範快取穿透與雜湊碰撞的實戰設計',
      },
      resolutionSteps: [
        {
          title: '門口部署 Bloom Filter 攔截',
          narration: '用極省記憶體的位元陣列秒判「這短碼肯定不存在」，把惡意掃描直接擋在快取前。',
          highlightNodeIds: ['c', 'bf'],
          highlightEdgeIds: ['c->bf'],
        },
        {
          title: 'Base62 無碰撞極速編碼',
          narration: '建立連結時直接將遞增 ID 轉成 7 碼英數短碼，徹底免除重試撞碼的寫入延遲。',
          highlightNodeIds: ['b62', 'db'],
          highlightEdgeIds: ['c->b62', 'b62->db'],
        },
        {
          title: '熱門轉址直接記憶體秒回',
          narration: '把爆紅短網址留在 Redis Cache，讓轉址延遲壓在個位數毫秒內。',
          highlightNodeIds: ['cache'],
          highlightEdgeIds: ['bf->cache', 'cache->db'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 短網址轉址 5ms 秒開',
        narration: '亂猜短碼的爬蟲撞上 Bloom Filter 灰頭土臉，資料庫讀取負載暴跌 92%。',
        industryResult: '真實世界：Bitly 每天處理數億次低延遲轉址與統計分析請求。',
      },
    },
  },
  9: {
    stage: 9,
    chapter: 'Ch. 9',
    title: 'Web Crawler',
    nodes: [
      { id: 'uf', label: 'URL Frontier', x: 80, y: 110, role: '依優先權與網站禮貌度排程待爬連結。', kind: 'async' },
      { id: 'dns', label: 'DNS Cache', x: 210, y: 55, role: '本機快取網域解析避免拖慢下載器。', kind: 'edge' },
      { id: 'dl', label: 'HTML Fetcher', x: 210, y: 160, role: '並行下載網頁內容並防範 Spider Trap。', kind: 'service' },
      { id: 'bf', label: 'Bloom Filter', x: 360, y: 110, role: '快速去重已爬網址與指紋避免無限迴圈。', kind: 'data' },
      { id: 'st', label: 'Content Store', x: 465, y: 110, role: '寫入解析後的網頁快照與索引庫。', kind: 'data' },
    ],
    edges: [
      { from: 'uf', to: 'dns' },
      { from: 'uf', to: 'dl' },
      { from: 'dl', to: 'bf' },
      { from: 'bf', to: 'st' },
    ],
    story: {
      incident: {
        title: '爬蟲跌進無限日曆迴圈被全網封鎖',
        visualType: 'DATA_BOTTLENECK',
        narration: '沒做好去重與禮貌排程，爬蟲把某個小網站的動態日曆一路爬到西元 9999 年，對方管理員氣到封你 IP。',
        realWorldCase: '搜尋引擎業界經典的「Spider Trap（爬蟲陷阱）」與禮貌政策設計課題',
      },
      resolutionSteps: [
        {
          title: 'URL Frontier 禮貌排程',
          narration: '把同網域請求放進專屬佇列拉開間隔，並先經過本機 DNS Cache 省去解析拖延。',
          highlightNodeIds: ['uf', 'dns'],
          highlightEdgeIds: ['uf->dns'],
        },
        {
          title: 'HTML Fetcher 設下深度上限',
          narration: '並行抓取同時限制網址長度與重導次數，遇到無限動態頁面立刻掉頭。',
          highlightNodeIds: ['dl'],
          highlightEdgeIds: ['uf->dl'],
        },
        {
          title: 'Bloom Filter 秒去重並落盤',
          narration: '已經見過的網址與內容指紋直接跳過，乾淨資料才寫入 Content Store。',
          highlightNodeIds: ['bf', 'st'],
          highlightEdgeIds: ['dl->bf', 'bf->st'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 禮貌高效的全球索引管線',
        narration: '終於沒再收到任何站長寄來的抗議信，索引覆蓋率還順便創下歷史新高。',
        industryResult: '真實世界：Googlebot 靠分散式 Frontier 與 robots.txt 規則和平抓取十億級網頁。',
      },
    },
  },
  10: {
    stage: 10,
    chapter: 'Ch. 10',
    title: 'Notification System',
    nodes: [
      { id: 'svc', label: 'Trigger Svc', x: 66, y: 110, role: '驗證用戶偏好設定並送出通知事件。', kind: 'client' },
      { id: 'mq', label: 'Kafka Queue', x: 196, y: 110, role: '削峰解耦各渠道推播負載，防止下游堵塞。', kind: 'async' },
      { id: 'wk', label: 'APNs / FCM', x: 332, y: 65, role: '多平台 Worker 平行對接外部推播供應商。', kind: 'service' },
      { id: 'dlq', label: 'DLQ Retry', x: 332, y: 160, role: '隔離失敗訊息並執行指數退避安全重試。', kind: 'async' },
      { id: 'usr', label: 'Devices', x: 458, y: 110, role: '接收推播、簡訊或 Email 的終端裝置。', kind: 'client' },
    ],
    edges: [
      { from: 'svc', to: 'mq' },
      { from: 'mq', to: 'wk' },
      { from: 'wk', to: 'dlq', label: '失敗' },
      { from: 'wk', to: 'usr' },
    ],
    story: {
      incident: {
        title: '行銷一鍵群發百萬通知直接癱瘓',
        visualType: 'DATA_BOTTLENECK',
        narration: '雙 12 促銷同步呼叫推播供應商，結果外部 API 一抖動，整套下單服務跟著卡死，還有人凌晨收到五封重複簡訊。',
        realWorldCase: '2018 年夏威夷誤發飛彈警報與大型平台通知重試風暴事故',
      },
      resolutionSteps: [
        {
          title: 'Kafka 佇列徹底削峰解耦',
          narration: '主服務只管把通知丟進 Kafka 就立刻回傳成功，把百萬突發流量壓平給下游慢慢消化。',
          highlightNodeIds: ['svc', 'mq'],
          highlightEdgeIds: ['svc->mq'],
        },
        {
          title: '多渠道 Worker 並行派送',
          narration: 'iOS、Android、Email 各有獨立 Worker 池，哪家供應商掛了都不會拖垮其他渠道。',
          highlightNodeIds: ['wk', 'usr'],
          highlightEdgeIds: ['mq->wk', 'wk->usr'],
        },
        {
          title: 'DLQ 隔離並指數退避重試',
          narration: '失敗訊息先送進死信佇列冷靜一下再重試，既不漏發重要帳單也不會轟炸用戶。',
          highlightNodeIds: ['dlq'],
          highlightEdgeIds: ['wk->dlq'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 推播準時送達不塞車',
        narration: '行銷部高高興興發完促銷，你的下單 API 延遲紋絲不動，手機也沒有再半夜響不停。',
        industryResult: '真實世界：Uber 與 Shopee 皆以事件佇列＋DLQ 支撐億級即時通知。',
      },
    },
  },
  11: {
    stage: 11,
    chapter: 'Ch. 11',
    title: 'News Feed System',
    nodes: [
      { id: 'post', label: 'Post Service', x: 66, y: 110, role: '寫入新貼文並判斷作者是否為名人熱點。', kind: 'client' },
      { id: 'fw', label: 'Fanout-Write', x: 220, y: 55, role: '一般用戶預推至好友 Redis 時間軸快取。', kind: 'async' },
      { id: 'fr', label: 'Fanout-Read', x: 220, y: 165, role: '名人帳號讀取時即時拉取，避免寫爆佇列。', kind: 'service' },
      { id: 'cache', label: 'Feed Cache', x: 380, y: 110, role: '混合結果提供毫秒級首屏動態牆。', kind: 'data' },
    ],
    edges: [
      { from: 'post', to: 'fw', label: '一般' },
      { from: 'post', to: 'fr', label: '名人' },
      { from: 'fw', to: 'cache' },
      { from: 'fr', to: 'cache' },
    ],
    story: {
      incident: {
        title: '頂流發一篇自拍，動態牆當場炸裂',
        visualType: 'HOTKEY_EXPLOSION',
        narration: '擁有八千萬粉絲的巨星突然官宣，純推模式試圖瞬間寫入八千萬個信箱快取，佇列延遲暴衝到 30 分鐘。',
        realWorldCase: 'Taylor Swift 巡演搶票癱瘓與微博頂流官宣「熱點 Key」宕機事故',
      },
      resolutionSteps: [
        {
          title: '一般用戶走 Fanout-on-Write',
          narration: '好友數不多的普通發文直接預推到追蹤者信箱，讓大家滑動態牆時享受毫秒級秒開。',
          highlightNodeIds: ['post', 'fw'],
          highlightEdgeIds: ['post->fw'],
        },
        {
          title: '名人帳號改走 Fanout-on-Read',
          narration: '偵測到頂流發文立刻切換拉模式，等粉絲打開 App 時才即時合併進時間軸，徹底省下八千萬次寫入。',
          highlightNodeIds: ['fr'],
          highlightEdgeIds: ['post->fr'],
        },
        {
          title: '混合匯流進 Feed Cache',
          narration: '在讀取端把預推時間軸與即時名人貼文無縫融合，兼顧極速體驗與極端熱點防護。',
          highlightNodeIds: ['cache'],
          highlightEdgeIds: ['fw->cache', 'fr->cache'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 巨星官宣絲滑不卡頓',
        narration: '粉絲第一時間按讚吃瓜，值班工程師的告警群組居然一片安靜，宛如奇跡。',
        industryResult: '真實世界：X (Twitter) 與 Instagram 皆採用推拉混合扇出模式化解名人問題。',
      },
    },
  },
  12: {
    stage: 12,
    chapter: 'Ch. 12',
    title: 'Chat System',
    nodes: [
      { id: 'c', label: 'Client', x: 58, y: 110, role: '建立雙向全雙工長連線即時收發訊息。', kind: 'client' },
      { id: 'ws', label: 'WebSocket GW', x: 192, y: 110, role: '維護數十萬條在線長連線並路由訊息。', kind: 'edge' },
      { id: 'hb', label: 'Heartbeat', x: 192, y: 38, role: '週期性偵測在線狀態並回收殭屍連線。', kind: 'async' },
      { id: 'kv', label: 'Message KV', x: 342, y: 110, role: '依時間排序寫入海量聊天記錄（Cassandra）。', kind: 'data' },
      { id: 'pn', label: 'Push Svc', x: 458, y: 110, role: '對方離線時自動改走推播通知送達。', kind: 'service' },
    ],
    edges: [
      { from: 'c', to: 'ws' },
      { from: 'hb', to: 'ws' },
      { from: 'ws', to: 'kv' },
      { from: 'ws', to: 'pn', label: '離線' },
    ],
    story: {
      incident: {
        title: '十萬條半開殭屍連線榨乾系統資源',
        visualType: 'SPLIT_BRAIN',
        narration: '早期用短輪詢狂敲伺服器把頻寬燒光，換成長連線後又忘了偵測斷線，File Descriptor 歸零整台當機。',
        realWorldCase: 'Discord 演進至千萬並行連線與 WhatsApp 單機百萬長連線優化實錄',
      },
      resolutionSteps: [
        {
          title: '建立全雙工 WebSocket 閘道',
          narration: '升級成雙向長連線，訊息一送出就立刻推送，告別瘋狂輪詢「有新訊息沒」的笨方法。',
          highlightNodeIds: ['c', 'ws'],
          highlightEdgeIds: ['c->ws'],
        },
        {
          title: 'Heartbeat 保活並清殭屍',
          narration: '定期發送輕量心跳封包，精準判斷誰已斷線離場並立即釋放連線資源。',
          highlightNodeIds: ['hb'],
          highlightEdgeIds: ['hb->ws'],
        },
        {
          title: 'KV 存檔＋離線推播接力',
          narration: '歷史訊息交給高寫入 Cassandra/KV 持久化，對方沒在線就自動轉交 Push Svc 喚醒。',
          highlightNodeIds: ['kv', 'pn'],
          highlightEdgeIds: ['ws->kv', 'ws->pn'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 全球訊息 50ms 即時直達',
        narration: '已讀不回的速度比以前更快了，而伺服器記憶體曲線卻平穩得像一條直線。',
        industryResult: '真實世界：WhatsApp 與 Slack 皆結合長連線閘道與心跳偵測維持超高在線率。',
      },
    },
  },
  13: {
    stage: 13,
    chapter: 'Ch. 13',
    title: 'Search Autocomplete',
    nodes: [
      { id: 'q', label: 'Prefix Query', x: 64, y: 110, role: '每次擊鍵發送低延遲前綴補全查詢。', kind: 'client' },
      { id: 'tk', label: 'Top-K Cache', x: 196, y: 110, role: '記憶體直接命中熱門前綴前 K 筆推薦詞。', kind: 'edge' },
      { id: 'trie', label: 'Trie Tree', x: 332, y: 60, role: '分片樹狀前綴結構支援快速檢索。', kind: 'data' },
      { id: 'agg', label: 'Log Aggregator', x: 332, y: 162, role: '離線彙整搜尋日誌並定期重建 Trie。', kind: 'async' },
      { id: 'out', label: 'Suggestions', x: 458, y: 110, role: '100ms 內回傳最相關建議清單。', kind: 'service' },
    ],
    edges: [
      { from: 'q', to: 'tk' },
      { from: 'tk', to: 'trie' },
      { from: 'agg', to: 'trie' },
      { from: 'trie', to: 'out' },
    ],
    story: {
      incident: {
        title: '每敲一個字就做全表 LIKE 查詢',
        visualType: 'HOTKEY_EXPLOSION',
        narration: '用戶打「iphone」發了 6 次 SQL 模糊搜尋，瞬間把資料庫掃到 100% CPU，推薦詞都打完字了才慢吞吞跳出來。',
        realWorldCase: 'Google Search 每秒百萬級 Instant Autocomplete 前綴檢索架構演進',
      },
      resolutionSteps: [
        {
          title: 'Top-K Cache 秒回熱門前綴',
          narration: '先把「a」、「ip」、「how」這些超高頻前綴的推薦結果預存記憶體，90% 查詢零計算秒回。',
          highlightNodeIds: ['q', 'tk'],
          highlightEdgeIds: ['q->tk'],
        },
        {
          title: 'Trie Tree 專治前綴檢索',
          narration: '把關鍵字組織成樹狀前綴結構，並把各節點先算好 Top-K 清單，時間複雜度降到極致。',
          highlightNodeIds: ['trie', 'out'],
          highlightEdgeIds: ['tk->trie', 'trie->out'],
        },
        {
          title: '離線批次彙整不拖慢查詢',
          narration: '搜尋熱度統計改走 Log Aggregator 定期重建快照，絕不在線上敲字當下去搶鎖。',
          highlightNodeIds: ['agg'],
          highlightEdgeIds: ['agg->trie'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 敲字當下 20ms 絲滑補全',
        narration: '搜尋體驗瞬間飛升，連老闆在簡報 Demo 時打錯字都來得及幫他救回來。',
        industryResult: '真實世界：Google、Amazon 與 Algolia 皆以快取＋分片前綴樹壓低補全延遲。',
      },
    },
  },
  14: {
    stage: 14,
    chapter: 'Ch. 14',
    title: 'Design YouTube',
    nodes: [
      { id: 'up', label: 'Uploader', x: 62, y: 110, role: '上傳原始高畫質影片至物件儲存。', kind: 'client' },
      { id: 'dag', label: 'DAG Transcode', x: 196, y: 110, role: '平行執行切塊、轉碼與浮水印等 DAG 任務。', kind: 'async' },
      { id: 's3', label: 'Object Store', x: 332, y: 62, role: '保存多解析度 HLS 切片檔案。', kind: 'data' },
      { id: 'cdn', label: 'CDN / ABR', x: 332, y: 162, role: '依網速動態降碼率並從邊緣高速串流。', kind: 'edge' },
      { id: 'vw', label: 'Viewers', x: 458, y: 110, role: '全球觀眾流暢觀看低延遲影音。', kind: 'client' },
    ],
    edges: [
      { from: 'up', to: 'dag' },
      { from: 'dag', to: 's3' },
      { from: 's3', to: 'cdn' },
      { from: 'cdn', to: 'vw' },
    ],
    story: {
      incident: {
        title: '直推 4K 原檔把頻寬帳單燒爆',
        visualType: 'DATA_BOTTLENECK',
        narration: '早期直接把 2GB 原片塞給每位手機觀眾，不只捷運上卡成 PPT，月底雲端出口流量帳單還嚇壞整間公司。',
        realWorldCase: 'Netflix Open Connect 與 YouTube 早期全球頻寬優化實戰',
      },
      resolutionSteps: [
        {
          title: 'DAG 平行轉碼切片',
          narration: '上傳後立刻把影片拆成數秒切片，交給 DAG 管線同時產生 360p/720p/1080p/4K 與縮圖。',
          highlightNodeIds: ['up', 'dag'],
          highlightEdgeIds: ['up->dag'],
        },
        {
          title: '多畫質統一存入 Object Store',
          narration: '所有 HLS 切片整齊保存在高耐久物件儲存裡，不再讓應用伺服器親自搬運龐大檔案。',
          highlightNodeIds: ['s3'],
          highlightEdgeIds: ['dag->s3'],
        },
        {
          title: 'CDN 邊緣＋ABR 動態降碼率',
          narration: '觀眾網速掉進電梯時自動無縫切低畫質不卡頓，熱門影片直接從離你最近的邊緣節點秒開。',
          highlightNodeIds: ['cdn', 'vw'],
          highlightEdgeIds: ['s3->cdn', 'cdn->vw'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 全球影音零轉圈且省流 65%',
        narration: '進電梯不再卡在最精采那一秒，財務長看到出口頻寬帳單終於露出了久違的笑容。',
        industryResult: '真實世界：Netflix 甚至自建 Open Connect 邊緣設備進駐 ISP 機房壓低延遲與成本。',
      },
    },
  },
  15: {
    stage: 15,
    chapter: 'Ch. 15',
    title: 'Design Google Drive',
    nodes: [
      { id: 'cli', label: 'Sync Client', x: 64, y: 110, role: '偵測檔案異動並僅計算差異區塊雜湊。', kind: 'client' },
      { id: 'blk', label: 'Block Server', x: 196, y: 62, role: '切塊、壓縮、加密後寫入雲端 S3。', kind: 'service' },
      { id: 'meta', label: 'Metadata DB', x: 196, y: 162, role: '管理檔案版本與區塊清單（強一致性）。', kind: 'data' },
      { id: 'mq', label: 'Notify Svc', x: 344, y: 110, role: '透過長輪詢／WS 即時通知其他裝置同步。', kind: 'async' },
      { id: 'dev', label: 'Other Devices', x: 462, y: 110, role: '僅拉取差異區塊（Delta Sync）完成更新。', kind: 'client' },
    ],
    edges: [
      { from: 'cli', to: 'blk', label: 'Delta' },
      { from: 'cli', to: 'meta' },
      { from: 'meta', to: 'mq' },
      { from: 'mq', to: 'dev' },
    ],
    story: {
      incident: {
        title: '改一個錯字卻重傳 2GB 大簡報',
        visualType: 'TRAFFIC_FLOOD',
        narration: '兩台筆電同時編輯大檔並整包覆寫，頻寬直接塞滿，還不小心把同事熬夜做完的投影片覆蓋掉。',
        realWorldCase: 'Dropbox 早期靠區塊級 Delta Sync 與 S3 架構突破千萬同步用戶的關鍵技術',
      },
      resolutionSteps: [
        {
          title: '切塊上傳差異（Delta Sync）',
          narration: 'Sync Client 只把改動過的那幾 MB 區塊交給 Block Server 壓縮加密上傳，省下 95% 流量。',
          highlightNodeIds: ['cli', 'blk'],
          highlightEdgeIds: ['cli->blk'],
        },
        {
          title: '強一致 Metadata DB 管版本',
          narration: '將檔案目錄與區塊雜湊清單獨立存於強一致資料庫，完美紀錄每一次版本歷史防誤覆寫。',
          highlightNodeIds: ['meta'],
          highlightEdgeIds: ['cli->meta'],
        },
        {
          title: '即時通知多裝置拉取更新',
          narration: '透過 Notify Svc 秒通知其他筆電與手機，大家各自只拉差異區塊瞬間同步完畢。',
          highlightNodeIds: ['mq', 'dev'],
          highlightEdgeIds: ['meta->mq', 'mq->dev'],
        },
      ],
      aftermath: {
        statusLabel: '✅ 改一字 0.3 秒全裝置同步',
        narration: '同事再也沒因為檔案衝突在群組崩潰，你的雲端同步硬碟終於配得上「企業級」三個字。',
        industryResult: '真實世界：Dropbox 與 Google Drive 皆將大檔內容切塊與 Metadata 分離治理。',
      },
    },
  },
  16: {
    stage: 16,
    chapter: 'Ch. 16',
    title: 'The Learning Continues',
    nodes: [
      { id: 'edge', label: 'CDN / GW / RL', x: 76, y: 110, role: '整合快取、分流與雙層限流守護入口。', kind: 'edge' },
      { id: 'svc', label: 'Stateless + WS', x: 206, y: 60, role: '可水平擴容的微服務與即時長連線層。', kind: 'service' },
      { id: 'mq', label: 'Kafka / DLQ', x: 206, y: 162, role: '非同步削峰與安全重試閉環。', kind: 'async' },
      { id: 'kv', label: 'Ring + Quorum', x: 350, y: 110, role: '一致性雜湊與 Quorum W+R>N 保障高可用。', kind: 'data' },
      { id: 'obs', label: 'Multi-DC SLA', x: 462, y: 110, role: '跨區多活與監控告警守住五個 9。', kind: 'data' },
    ],
    edges: [
      { from: 'edge', to: 'svc' },
      { from: 'edge', to: 'mq' },
      { from: 'svc', to: 'kv' },
      { from: 'mq', to: 'kv' },
      { from: 'kv', to: 'obs' },
    ],
    story: {
      incident: {
        title: '複合型黑五全站終極大考',
        visualType: 'SCOPE_CHAOS',
        narration: '整點限時搶購、跨區光纖斷線、名人轉發與 DDoS 同時報到，過去單一招式根本擋不住這場完美風暴。',
        realWorldCase: '2021 年 AWS us-east-1 區域故障與全球雙 11 百萬 QPS 跨區容災實戰',
      },
      resolutionSteps: [
        {
          title: '邊緣防線統合治理',
          narration: 'CDN、API Gateway 與雙層限流共同組成第一道鐵壁，把無效與惡意流量全擋在門外。',
          highlightNodeIds: ['edge'],
          highlightEdgeIds: ['edge->svc', 'edge->mq'],
        },
        {
          title: '同步無狀態＋非同步佇列協奏',
          narration: '核心體驗走 Stateless/WebSocket 秒回，耗時與爆量寫入全進 Kafka＋DLQ 優雅削峰。',
          highlightNodeIds: ['svc', 'mq'],
          highlightEdgeIds: ['svc->kv', 'mq->kv'],
        },
        {
          title: '多活資料與五個九監控收尾',
          narration: '雜湊環搭配 Quorum 穩住資料一致性，Multi-DC 跨區容災讓整座機房斷電也無感切換。',
          highlightNodeIds: ['kv', 'obs'],
          highlightEdgeIds: ['kv->obs'],
        },
      ],
      aftermath: {
        statusLabel: '🏆 恭喜完成全 16 章架構師試煉！',
        narration: '你已集齊完整分散式系統知識圖鑑！從今天起，週五 17:00 Deploy 也能笑著按下 Merge 按鈕。',
        industryResult: '真實世界：頂尖雲端系統沒有銀彈，只有依場景不斷權衡與演進的架構思維。',
      },
    },
  },
};
