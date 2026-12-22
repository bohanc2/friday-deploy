import React, { useState } from 'react';
import {
  Activity,
  AlarmClock,
  AlertOctagon,
  ArrowDownToLine,
  ArrowUpCircle,
  BellRing,
  Binary,
  Blocks,
  Bug,
  Calculator,
  Clock,
  Compass,
  CopyX,
  Cpu,
  Crown,
  DatabaseZap,
  DollarSign,
  Droplets,
  FileWarning,
  Filter,
  Flame,
  Gauge,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  GitMerge,
  Globe,
  HardDrive,
  Hash,
  HeartPulse,
  Infinity as InfinityIcon,
  KeyRound,
  Layers,
  Link2,
  ListOrdered,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Network,
  Orbit,
  Radar,
  Radio,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Send,
  ServerCrash,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Split,
  SquareKanban,
  Swords,
  Timer,
  TrendingUp,
  Unplug,
  Waves,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react';
import { CardDef } from '../types/game';

interface Props {
  card: Pick<CardDef, 'templateId' | 'faction' | 'kind' | 'keyword'>;
  size?: number;
}

/**
 * Simple Icons CDN brand logos — strictly 1:1 unique per product card (never reused across cards).
 */
export const BRAND_SLUGS: Record<string, string> = {
  redis: 'redis',
  memcached: 'memcached',
  nginx_lb: 'nginx',
  cdn: 'cloudflare',
  kafka: 'apachekafka',
  rabbitmq: 'rabbitmq',
  postgres_sql: 'postgresql',
  read_replica: 'mysql',
  sharded_mysql: 'cockroachlabs',
  mongodb: 'mongodb',
  neo4j_graph: 'neo4j',
  cassandra: 'apachecassandra',
  dynamodb: 'amazondynamodb',
  auto_scaling: 'kubernetes',
  block_server: 'amazons3',
  sla_monitor: 'prometheus',
  api_contract: 'openapiinitiative',
  api_gateway: 'envoyproxy',
  maglev_lb: 'google',
  apns_fcm_worker: 'firebase',
  websocket_gw: 'socketdotio',
  delta_sync: 'googledrive',
  abr_hls: 'youtube',
  zookeeper: 'apachezookeeper',
  multi_dc: 'googlecloud',
  envoy_proxy: 'istio',
  google_spanner: 'googlecloudspanner',
};

/**
 * Strictly unique visual identifier per card across both Player and Boss catalogs.
 * Brand cards use `brand:<slug>`, bespoke algorithm/disaster cards use `icon:<name>`.
 */
export const CARD_VISUAL_KEYS: Record<string, string> = {
  // === Real Product Brand Logos (25 unique) ===
  redis: 'brand:redis',
  memcached: 'brand:memcached',
  nginx_lb: 'brand:nginx',
  cdn: 'brand:cloudflare',
  kafka: 'brand:apachekafka',
  rabbitmq: 'brand:rabbitmq',
  postgres_sql: 'brand:postgresql',
  read_replica: 'brand:mysql',
  sharded_mysql: 'brand:cockroachlabs',
  mongodb: 'brand:mongodb',
  neo4j_graph: 'brand:neo4j',
  cassandra: 'brand:apachecassandra',
  dynamodb: 'brand:amazondynamodb',
  auto_scaling: 'brand:kubernetes',
  block_server: 'brand:amazons3',
  sla_monitor: 'brand:prometheus',
  api_contract: 'brand:openapiinitiative',
  api_gateway: 'brand:envoyproxy',
  maglev_lb: 'brand:google',
  apns_fcm_worker: 'brand:firebase',
  websocket_gw: 'brand:socketdotio',
  delta_sync: 'brand:googledrive',
  abr_hls: 'brand:youtube',
  zookeeper: 'brand:apachezookeeper',
  multi_dc: 'brand:googlecloud',

  // === Player Non-Brand Nodes & Strategy Cards (29 unique) ===
  browser_cache: 'icon:hard-drive',
  dns_resolver: 'icon:compass',
  topk_cache: 'icon:list-ordered',
  geodns: 'icon:map-pin',
  url_frontier: 'icon:radar',
  dlq_retry: 'icon:rotate-ccw',
  hinted_handoff: 'icon:git-commit-horizontal',
  dag_transcoder: 'icon:workflow',
  fixed_window: 'icon:square-kanban',
  bloom_filter: 'icon:filter',
  uuid_v4: 'icon:key-round',
  token_bucket: 'icon:gauge',
  leaking_bucket: 'icon:droplets',
  base62_encoder: 'icon:link-2',
  snowflake_id: 'icon:binary',
  qps_calculator: 'icon:calculator',
  backpressure: 'icon:arrow-down-to-line',
  sliding_window_log: 'icon:timer',
  trie_tree: 'icon:search',
  stateless_web: 'icon:cpu',
  heartbeat_mgr: 'icon:heart-pulse',
  gossip_protocol: 'icon:radio',
  consistent_hashing: 'icon:orbit',
  virtual_nodes: 'icon:blocks',
  merkle_tree: 'icon:git-merge',
  fanout_read: 'icon:split',
  fanout_write: 'icon:megaphone',
  k8s_hpa: 'icon:arrow-up-circle',
  quorum_consensus: 'icon:scale',

  // === Boss Cards (22 unique) ===
  thundering_herd: 'icon:waves',
  ddos_burst: 'icon:zap',
  node_crash_rehash: 'icon:shuffle',
  network_partition: 'icon:unplug',
  single_server_spike: 'icon:server-crash',
  static_asset_flood: 'icon:layers',
  db_rw_bottleneck: 'icon:lock',
  bot_crawler: 'icon:bug',
  qps_tsunami: 'icon:trending-up',
  scope_creep: 'icon:file-warning',
  edge_spike: 'icon:activity',
  retry_storm: 'icon:refresh-cw',
  celebrity_hotkey: 'icon:crown',
  split_brain_write: 'icon:git-fork',
  clock_skew: 'icon:clock',
  hash_collision: 'icon:hash',
  spider_trap: 'icon:infinity',
  push_storm: 'icon:bell-ring',
  zombie_conn: 'icon:alarm-clock',
  hot_prefix: 'icon:flame',
  cdn_egress_bill: 'icon:dollar-sign',
  conflict_file: 'icon:copy-x',
  envoy_proxy: 'brand:istio',
  google_spanner: 'brand:googlecloudspanner',
  ebpf_cilium: 'icon:terminal',
};

const ART_BG: Record<string, string> = {
  auto_scaling: 'linear-gradient(145deg, #326ce5, #1e3a8a)',
  k8s_hpa: 'linear-gradient(145deg, #326ce5, #6d28d9)',
  multi_dc: 'linear-gradient(145deg, #0ea5e9, #1d4ed8)',
  browser_cache: 'linear-gradient(145deg, #38bdf8, #0369a1)',
  memcached: 'linear-gradient(145deg, #10b981, #047857)',
  postgres_sql: 'linear-gradient(145deg, #336791, #1e3a8a)',
  mongodb: 'linear-gradient(145deg, #47a248, #166534)',
  neo4j_graph: 'linear-gradient(145deg, #008cc1, #1e3a8a)',
  cassandra: 'linear-gradient(145deg, #1287b1, #0c4a6e)',
  dynamodb: 'linear-gradient(145deg, #4053d6, #1e1b4b)',
  geodns: 'linear-gradient(145deg, #f38020, #9a3412)',
  maglev_lb: 'linear-gradient(145deg, #4285f4, #1e3a8a)',
  rabbitmq: 'linear-gradient(145deg, #ff6600, #9a3412)',
  fixed_window: 'linear-gradient(145deg, #64748b, #1e293b)',
  leaking_bucket: 'linear-gradient(145deg, #0ea5e9, #1e40af)',
  gossip_protocol: 'linear-gradient(145deg, #a855f7, #581c87)',
  merkle_tree: 'linear-gradient(145deg, #14b8a6, #115e59)',
  zookeeper: 'linear-gradient(145deg, #f59e0b, #78350f)',
  kafka: 'linear-gradient(145deg, #475569, #0f172a)',
  stateless_web: 'linear-gradient(145deg, #38bdf8, #1d4ed8)',
  nginx_lb: 'linear-gradient(145deg, #009639, #065f46)',
  cdn: 'linear-gradient(145deg, #f38020, #b45309)',
  redis: 'linear-gradient(145deg, #dc382d, #991b1b)',
  read_replica: 'linear-gradient(145deg, #00758f, #1e3a8a)',
  qps_calculator: 'linear-gradient(145deg, #f59e0b, #b45309)',
  sharded_mysql: 'linear-gradient(145deg, #6933ff, #312e81)',
  api_contract: 'linear-gradient(145deg, #6ba539, #15803d)',
  sla_monitor: 'linear-gradient(145deg, #e6522c, #9a3412)',
  token_bucket: 'linear-gradient(145deg, #818cf8, #4338ca)',
  sliding_window_log: 'linear-gradient(145deg, #60a5fa, #1e40af)',
  api_gateway: 'linear-gradient(145deg, #ac6199, #581c87)',
  backpressure: 'linear-gradient(145deg, #e879f9, #7e22ce)',
  consistent_hashing: 'linear-gradient(145deg, #34d399, #047857)',
  virtual_nodes: 'linear-gradient(145deg, #fcd34d, #ea580c)',
  quorum_consensus: 'linear-gradient(145deg, #1287b1, #1e3a8a)',
  hinted_handoff: 'linear-gradient(145deg, #a78bfa, #5b21b6)',
  snowflake_id: 'linear-gradient(145deg, #06b6d4, #0369a1)',
  uuid_v4: 'linear-gradient(145deg, #14b8a6, #0f766e)',
  base62_encoder: 'linear-gradient(145deg, #facc15, #ca8a04)',
  bloom_filter: 'linear-gradient(145deg, #6366f1, #3730a3)',
  url_frontier: 'linear-gradient(145deg, #fbbf24, #ea580c)',
  dns_resolver: 'linear-gradient(145deg, #0ea5e9, #0284c7)',
  dlq_retry: 'linear-gradient(145deg, #f97316, #9a3412)',
  apns_fcm_worker: 'linear-gradient(145deg, #f59e0b, #b45309)',
  fanout_write: 'linear-gradient(145deg, #fbbf24, #d97706)',
  fanout_read: 'linear-gradient(145deg, #8b5cf6, #5b21b6)',
  websocket_gw: 'linear-gradient(145deg, #334155, #0f172a)',
  heartbeat_mgr: 'linear-gradient(145deg, #ec4899, #9d174d)',
  trie_tree: 'linear-gradient(145deg, #10b981, #0284c7)',
  topk_cache: 'linear-gradient(145deg, #ef4444, #991b1b)',
  dag_transcoder: 'linear-gradient(145deg, #f97316, #7e22ce)',
  abr_hls: 'linear-gradient(145deg, #ff0000, #991b1b)',
  block_server: 'linear-gradient(145deg, #569a31, #166534)',
  delta_sync: 'linear-gradient(145deg, #4285f4, #1d4ed8)',
  thundering_herd: 'linear-gradient(145deg, #ef4444, #7f1d1d)',
  ddos_burst: 'linear-gradient(145deg, #d946ef, #701a75)',
  node_crash_rehash: 'linear-gradient(145deg, #dc2626, #3b0764)',
  network_partition: 'linear-gradient(145deg, #9333ea, #1e1b4b)',
  single_server_spike: 'linear-gradient(145deg, #f97316, #9a3412)',
  static_asset_flood: 'linear-gradient(145deg, #fb7185, #9f1239)',
  db_rw_bottleneck: 'linear-gradient(145deg, #b91c1c, #450a0a)',
  bot_crawler: 'linear-gradient(145deg, #f43f5e, #881337)',
  qps_tsunami: 'linear-gradient(145deg, #ea580c, #7f1d1d)',
  scope_creep: 'linear-gradient(145deg, #eab308, #991b1b)',
  edge_spike: 'linear-gradient(145deg, #facc15, #dc2626)',
  retry_storm: 'linear-gradient(145deg, #ea580c, #7c2d12)',
  celebrity_hotkey: 'linear-gradient(145deg, #fb923c, #dc2626)',
  split_brain_write: 'linear-gradient(145deg, #ef4444, #581c87)',
  clock_skew: 'linear-gradient(145deg, #a855f7, #7f1d1d)',
  hash_collision: 'linear-gradient(145deg, #be123c, #4c0519)',
  spider_trap: 'linear-gradient(145deg, #9f1239, #3b0764)',
  push_storm: 'linear-gradient(145deg, #f43f5e, #9a3412)',
  zombie_conn: 'linear-gradient(145deg, #475569, #7f1d1d)',
  hot_prefix: 'linear-gradient(145deg, #f97316, #991b1b)',
  cdn_egress_bill: 'linear-gradient(145deg, #dc2626, #78350f)',
  conflict_file: 'linear-gradient(145deg, #b91c1c, #312e81)',
  envoy_proxy: 'linear-gradient(145deg, #466bb0, #1e3a8a)',
  google_spanner: 'linear-gradient(145deg, #4285f4, #0f766e)',
  ebpf_cilium: 'linear-gradient(145deg, #10b981, #064e3b)',
};

/**
 * Light hex overrides for brand logos whose official colors are too dark
 * to read cleanly against the unified dark neutral #162033 card art frame.
 */
const BRAND_ICON_COLOR: Record<string, string> = {
  apachekafka: 'e2e8f0',
  websocket_gw: 'e2e8f0',
  socketdotio: 'e2e8f0',
  envoyproxy: '93c5fd',
  apachezookeeper: '86efac',
  amazondynamodb: '60a5fa',
  postgresql: '60a5fa',
  mysql: '38bdf8',
  cockroachlabs: '67e8f9',
  memcached: 'a7f3d0',
};

/** Vivid accent icon colors for Lucide fallback glyphs on unified dark #162033 player frames */
const FALLBACK_ICON_COLOR: Record<string, string> = {
  browser_cache: '#38bdf8',
  dns_resolver: '#7dd3fc',
  topk_cache: '#fb7185',
  geodns: '#38bdf8',
  url_frontier: '#fbbf24',
  dlq_retry: '#fb923c',
  hinted_handoff: '#c4b5fd',
  dag_transcoder: '#c084fc',
  fixed_window: '#93c5fd',
  bloom_filter: '#818cf8',
  uuid_v4: '#2dd4bf',
  token_bucket: '#fbbf24',
  leaking_bucket: '#22d3ee',
  base62_encoder: '#fde047',
  snowflake_id: '#67e8f9',
  qps_calculator: '#93c5fd',
  backpressure: '#e879f9',
  sliding_window_log: '#60a5fa',
  trie_tree: '#34d399',
  stateless_web: '#7dd3fc',
  heartbeat_mgr: '#f472b6',
  gossip_protocol: '#c084fc',
  consistent_hashing: '#34d399',
  virtual_nodes: '#fbbf24',
  merkle_tree: '#a78bfa',
  fanout_read: '#c084fc',
  fanout_write: '#fbbf24',
  k8s_hpa: '#60a5fa',
  quorum_consensus: '#38bdf8',
  envoy_proxy: '#60a5fa',
  google_spanner: '#34d399',
  ebpf_cilium: '#4ade80',
  redis: '#f87171',
  memcached: '#34d399',
  nginx_lb: '#4ade80',
  cdn: '#fb923c',
  kafka: '#e2e8f0',
  rabbitmq: '#fb923c',
  postgres_sql: '#60a5fa',
  read_replica: '#38bdf8',
  sharded_mysql: '#67e8f9',
  mongodb: '#4ade80',
  neo4j_graph: '#38bdf8',
  cassandra: '#7dd3fc',
  dynamodb: '#60a5fa',
  auto_scaling: '#60a5fa',
  block_server: '#86efac',
  sla_monitor: '#fb923c',
  api_contract: '#86efac',
  api_gateway: '#c084fc',
  maglev_lb: '#60a5fa',
  apns_fcm_worker: '#fbbf24',
  websocket_gw: '#e2e8f0',
  delta_sync: '#60a5fa',
  abr_hls: '#f87171',
  zookeeper: '#86efac',
  multi_dc: '#60a5fa',
};

export const CardArt: React.FC<Props> = ({ card, size = 32 }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = BRAND_SLUGS[card.templateId];
  const isBoss = card.faction === 'BOSS';
  // Unify ALL player card art frames to one crisp dark neutral base so logos stand out cleanly
  const bg = isBoss
    ? ART_BG[card.templateId] ?? 'linear-gradient(145deg, #ef4444, #7f1d1d)'
    : '#162033';
  const iconColor = isBoss
    ? '#ffffff'
    : FALLBACK_ICON_COLOR[card.templateId] ?? '#7dd3fc';
  const brandSrc = slug
    ? BRAND_ICON_COLOR[slug]
      ? `https://cdn.simpleicons.org/${slug}/${BRAND_ICON_COLOR[slug]}`
      : isBoss
        ? `https://cdn.simpleicons.org/${slug}/ffffff`
        : `https://cdn.simpleicons.org/${slug}`
    : null;

  const renderFallbackIcon = () => {
    const p = { size, strokeWidth: 2.4, color: iconColor };
    switch (card.templateId) {
      // Player unique icons + offline fallbacks for brand cards
      case 'browser_cache': return <HardDrive {...p} />;
      case 'dns_resolver': return <Compass {...p} />;
      case 'topk_cache': return <ListOrdered {...p} />;
      case 'geodns': return <MapPin {...p} />;
      case 'url_frontier': return <Radar {...p} />;
      case 'dlq_retry': return <RotateCcw {...p} />;
      case 'hinted_handoff': return <GitCommitHorizontal {...p} />;
      case 'dag_transcoder': return <Workflow {...p} />;
      case 'fixed_window': return <SquareKanban {...p} />;
      case 'bloom_filter': return <Filter {...p} />;
      case 'uuid_v4': return <KeyRound {...p} />;
      case 'token_bucket': return <Gauge {...p} />;
      case 'leaking_bucket': return <Droplets {...p} />;
      case 'base62_encoder': return <Link2 {...p} />;
      case 'snowflake_id': return <Binary {...p} />;
      case 'qps_calculator': return <Calculator {...p} />;
      case 'backpressure': return <ArrowDownToLine {...p} />;
      case 'sliding_window_log': return <Timer {...p} />;
      case 'trie_tree': return <Search {...p} />;
      case 'stateless_web': return <Cpu {...p} />;
      case 'heartbeat_mgr': return <HeartPulse {...p} />;
      case 'gossip_protocol': return <Radio {...p} />;
      case 'consistent_hashing': return <Orbit {...p} />;
      case 'virtual_nodes': return <Blocks {...p} />;
      case 'merkle_tree': return <GitMerge {...p} />;
      case 'fanout_read': return <Split {...p} />;
      case 'fanout_write': return <Megaphone {...p} />;
      case 'k8s_hpa': return <ArrowUpCircle {...p} />;
      case 'quorum_consensus': return <Scale {...p} />;

      // Brand offline fallbacks
      case 'redis': return <DatabaseZap {...p} />;
      case 'memcached': return <SlidersHorizontal {...p} />;
      case 'nginx_lb': return <GitBranch {...p} />;
      case 'cdn': return <Globe {...p} />;
      case 'kafka': return <Webhook {...p} />;
      case 'rabbitmq': return <Send {...p} />;
      case 'postgres_sql': return <ShieldCheck {...p} />;
      case 'read_replica': return <Network {...p} />;
      case 'sharded_mysql': return <Sparkles {...p} />;
      case 'mongodb': return <Layers {...p} />;
      case 'neo4j_graph': return <GitFork {...p} />;
      case 'cassandra': return <Swords {...p} />;
      case 'dynamodb': return <KeyRound {...p} />;
      case 'auto_scaling': return <TrendingUp {...p} />;
      case 'block_server': return <HardDrive {...p} />;
      case 'sla_monitor': return <AlertOctagon {...p} />;
      case 'api_contract': return <FileWarning {...p} />;
      case 'api_gateway': return <ShieldAlert {...p} />;
      case 'maglev_lb': return <Split {...p} />;
      case 'apns_fcm_worker': return <BellRing {...p} />;
      case 'websocket_gw': return <MessageSquare {...p} />;
      case 'delta_sync': return <RefreshCw {...p} />;
      case 'abr_hls': return <Activity {...p} />;
      case 'zookeeper': return <ShieldCheck {...p} />;
      case 'multi_dc': return <Globe {...p} />;

      // Boss unique icons
      case 'thundering_herd': return <Waves {...p} />;
      case 'ddos_burst': return <Zap {...p} />;
      case 'node_crash_rehash': return <Shuffle {...p} />;
      case 'network_partition': return <Unplug {...p} />;
      case 'single_server_spike': return <ServerCrash {...p} />;
      case 'static_asset_flood': return <Layers {...p} />;
      case 'db_rw_bottleneck': return <Lock {...p} />;
      case 'bot_crawler': return <Bug {...p} />;
      case 'qps_tsunami': return <TrendingUp {...p} />;
      case 'scope_creep': return <FileWarning {...p} />;
      case 'edge_spike': return <Activity {...p} />;
      case 'retry_storm': return <RefreshCw {...p} />;
      case 'celebrity_hotkey': return <Crown {...p} />;
      case 'split_brain_write': return <GitFork {...p} />;
      case 'clock_skew': return <Clock {...p} />;
      case 'hash_collision': return <Hash {...p} />;
      case 'spider_trap': return <InfinityIcon {...p} />;
      case 'push_storm': return <BellRing {...p} />;
      case 'zombie_conn': return <AlarmClock {...p} />;
      case 'hot_prefix': return <Flame {...p} />;
      case 'cdn_egress_bill': return <DollarSign {...p} />;
      case 'conflict_file': return <CopyX {...p} />;
      case 'envoy_proxy': return <Network {...p} />;
      case 'google_spanner': return <Globe {...p} />;
      case 'ebpf_cilium': return <Terminal {...p} />;
      default: return <Cpu {...p} />;
    }
  };

  return (
    <div className="card-art-frame" style={{ background: bg }}>
      {!isBoss ? null : <div className="card-art-shine" />}
      <div className="card-art-glyph">
        {brandSrc && !imgFailed ? (
          <img
            src={brandSrc}
            alt={card.templateId}
            width={size}
            height={size}
            className="brand-logo-img"
            onError={() => setImgFailed(true)}
            draggable={false}
          />
        ) : (
          renderFallbackIcon()
        )}
      </div>
    </div>
  );
};

export const EnemyCardBack: React.FC<{
  style?: React.CSSProperties;
  className?: string;
}> = ({ style, className = '' }) => (
  <div className={`enemy-card-back-3d ${className}`} style={style}>
    <svg viewBox="0 0 44 62" className="card-back-svg" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="40"
        height="58"
        rx="5"
        fill="none"
        stroke="#facc15"
        strokeWidth="2.2"
        opacity="0.82"
      />
      <circle cx="22" cy="31" r="11" fill="#581c87" stroke="#facc15" strokeWidth="2.5" />
      <circle cx="22" cy="31" r="4" fill="#facc15" />
      <g stroke="#facc15" strokeWidth="2.5" strokeLinecap="round">
        <line x1="22" y1="15" x2="22" y2="19" />
        <line x1="22" y1="43" x2="22" y2="47" />
        <line x1="6" y1="31" x2="10" y2="31" />
        <line x1="34" y1="31" x2="38" y2="31" />
        <line x1="11" y1="20" x2="14" y2="23" />
        <line x1="30" y1="39" x2="33" y2="42" />
        <line x1="33" y1="20" x2="30" y2="23" />
        <line x1="14" y1="39" x2="11" y2="42" />
      </g>
    </svg>
  </div>
);
