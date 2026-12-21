import React, { useState } from 'react';
import {
  Activity,
  Binary,
  Box,
  Bug,
  Calculator,
  Clock,
  Cpu,
  Database,
  FileCode,
  Filter,
  Flame,
  Gauge,
  GitFork,
  Globe,
  HardDrive,
  HeartPulse,
  KeyRound,
  Layers,
  Link2,
  MessageSquare,
  Network,
  Radar,
  RefreshCw,
  Search,
  Send,
  Server,
  Shield,
  Sparkles,
  Split,
  Timer,
  TrendingUp,
  Unplug,
  Video,
  Workflow,
  Zap,
} from 'lucide-react';
import { CardDef } from '../types/game';

interface Props {
  card: Pick<CardDef, 'templateId' | 'faction' | 'kind' | 'keyword'>;
  size?: number;
}

/**
 * Simple Icons CDN brand logos (white icon on vibrant card background) with automatic SVG fallback.
 */
const BRAND_SLUGS: Record<string, string> = {
  redis: 'redis',
  topk_cache: 'redis',
  memcached: 'memcached',
  nginx_lb: 'nginx',
  cdn: 'cloudflare',
  dns_resolver: 'cloudflare',
  geodns: 'cloudflare',
  kafka: 'apachekafka',
  rabbitmq: 'rabbitmq',
  dlq_retry: 'rabbitmq',
  read_replica: 'postgresql',
  postgres_sql: 'postgresql',
  sharded_mysql: 'postgresql',
  mongodb: 'mongodb',
  neo4j_graph: 'neo4j',
  cassandra: 'apachecassandra',
  dynamodb: 'amazondynamodb',
  auto_scaling: 'kubernetes',
  k8s_hpa: 'kubernetes',
  block_server: 'amazons3',
  sla_monitor: 'prometheus',
  api_contract: 'openapiinitiative',
  api_gateway: 'envoyproxy',
  maglev_lb: 'google',
  apns_fcm_worker: 'firebase',
  websocket_gw: 'socketdotio',
  delta_sync: 'googledrive',
  abr_hls: 'youtube',
  quorum_consensus: 'apachecassandra',
  zookeeper: 'apachezookeeper',
  multi_dc: 'googlecloud',
};

const ART_BG: Record<string, string> = {
  auto_scaling: 'linear-gradient(145deg, #326ce5, #1e3a8a)',
  k8s_hpa: 'linear-gradient(145deg, #326ce5, #6d28d9)',
  multi_dc: 'linear-gradient(145deg, #facc15, #ea580c)',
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
  leaking_bucket: 'linear-gradient(145deg, #0ea5e9, #1e3a8a)',
  gossip_protocol: 'linear-gradient(145deg, #a855f7, #581c87)',
  merkle_tree: 'linear-gradient(145deg, #14b8a6, #115e59)',
  zookeeper: 'linear-gradient(145deg, #f59e0b, #78350f)',
  kafka: 'linear-gradient(145deg, #475569, #0f172a)',
  stateless_web: 'linear-gradient(145deg, #38bdf8, #1d4ed8)',
  nginx_lb: 'linear-gradient(145deg, #009639, #065f46)',
  cdn: 'linear-gradient(145deg, #f38020, #b45309)',
  redis: 'linear-gradient(145deg, #dc382d, #991b1b)',
  read_replica: 'linear-gradient(145deg, #4169e1, #1e3a8a)',
  qps_calculator: 'linear-gradient(145deg, #fcd34d, #b45309)',
  sharded_mysql: 'linear-gradient(145deg, #336791, #1e3a8a)',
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
  snowflake_id: 'linear-gradient(145deg, #67e8f9, #0284c7)',
  uuid_v4: 'linear-gradient(145deg, #5eead4, #0f766e)',
  base62_encoder: 'linear-gradient(145deg, #facc15, #ca8a04)',
  bloom_filter: 'linear-gradient(145deg, #818cf8, #3730a3)',
  url_frontier: 'linear-gradient(145deg, #fbbf24, #ea580c)',
  dns_resolver: 'linear-gradient(145deg, #f38020, #c2410c)',
  dlq_retry: 'linear-gradient(145deg, #ff6600, #9a3412)',
  apns_fcm_worker: 'linear-gradient(145deg, #f59e0b, #b45309)',
  fanout_write: 'linear-gradient(145deg, #fbbf24, #0284c7)',
  fanout_read: 'linear-gradient(145deg, #f59e0b, #b45309)',
  websocket_gw: 'linear-gradient(145deg, #334155, #0f172a)',
  heartbeat_mgr: 'linear-gradient(145deg, #f472b6, #047857)',
  trie_tree: 'linear-gradient(145deg, #34d399, #0284c7)',
  topk_cache: 'linear-gradient(145deg, #dc382d, #7f1d1d)',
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
  edge_spike: 'linear-gradient(145deg, #facc15, #dc2626)',
  retry_storm: 'linear-gradient(145deg, #ea580c, #7c2d12)',
  celebrity_hotkey: 'linear-gradient(145deg, #fb923c, #dc2626)',
  split_brain_write: 'linear-gradient(145deg, #ef4444, #581c87)',
};

export const CardArt: React.FC<Props> = ({ card, size = 32 }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = BRAND_SLUGS[card.templateId];
  const bg =
    ART_BG[card.templateId] ??
    (card.faction === 'BOSS'
      ? 'linear-gradient(145deg, #ef4444, #7f1d1d)'
      : 'linear-gradient(145deg, #38bdf8, #1d4ed8)');

  const renderFallbackIcon = () => {
    const p = { size, strokeWidth: 2.5, color: '#ffffff' };
    switch (card.templateId) {
      case 'auto_scaling': return <TrendingUp {...p} />;
      case 'k8s_hpa': return <Sparkles {...p} />;
      case 'multi_dc': return <Globe {...p} />;
      case 'browser_cache': return <HardDrive {...p} />;
      case 'memcached': return <Zap {...p} />;
      case 'postgres_sql': return <Database {...p} />;
      case 'mongodb': return <Box {...p} />;
      case 'neo4j_graph': return <GitFork {...p} />;
      case 'cassandra': return <Database {...p} />;
      case 'dynamodb': return <KeyRound {...p} />;
      case 'geodns': return <Globe {...p} />;
      case 'maglev_lb': return <Split {...p} />;
      case 'rabbitmq': return <Send {...p} />;
      case 'fixed_window': return <Timer {...p} />;
      case 'leaking_bucket': return <Activity {...p} />;
      case 'gossip_protocol': return <MessageSquare {...p} />;
      case 'merkle_tree': return <Network {...p} />;
      case 'zookeeper': return <Shield {...p} />;
      case 'kafka':
      case 'hinted_handoff':
      case 'dlq_retry': return <Layers {...p} />;
      case 'stateless_web': return <Cpu {...p} />;
      case 'nginx_lb':
      case 'api_gateway':
      case 'virtual_nodes':
      case 'fanout_read': return <Split {...p} />;
      case 'cdn':
      case 'dns_resolver': return <Globe {...p} />;
      case 'redis':
      case 'quorum_consensus':
      case 'topk_cache': return <Shield {...p} />;
      case 'read_replica':
      case 'sharded_mysql':
      case 'db_rw_bottleneck': return <Database {...p} />;
      case 'qps_calculator': return <Calculator {...p} />;
      case 'api_contract': return <FileCode {...p} />;
      case 'sla_monitor': return <Radar {...p} />;
      case 'token_bucket':
      case 'abr_hls': return <Gauge {...p} />;
      case 'sliding_window_log': return <Timer {...p} />;
      case 'backpressure': return <Activity {...p} />;
      case 'consistent_hashing': return <RefreshCw {...p} />;
      case 'snowflake_id': return <Binary {...p} />;
      case 'uuid_v4': return <KeyRound {...p} />;
      case 'base62_encoder': return <Link2 {...p} />;
      case 'bloom_filter': return <Filter {...p} />;
      case 'url_frontier': return <Network {...p} />;
      case 'apns_fcm_worker': return <Send {...p} />;
      case 'fanout_write': return <Zap {...p} />;
      case 'websocket_gw': return <MessageSquare {...p} />;
      case 'heartbeat_mgr': return <HeartPulse {...p} />;
      case 'trie_tree': return <Search {...p} />;
      case 'dag_transcoder': return <Workflow {...p} />;
      case 'block_server': return <Box {...p} />;
      case 'delta_sync': return <Video {...p} />;
      case 'thundering_herd':
      case 'celebrity_hotkey':
      case 'hot_prefix': return <Flame {...p} />;
      case 'single_server_spike':
      case 'qps_tsunami': return <Server {...p} />;
      case 'static_asset_flood':
      case 'cdn_egress_bill': return <HardDrive {...p} />;
      case 'bot_crawler':
      case 'spider_trap': return <Bug {...p} />;
      case 'edge_spike':
      case 'ddos_burst':
      case 'push_storm': return <Zap {...p} />;
      case 'retry_storm':
      case 'scope_creep': return <Activity {...p} />;
      case 'split_brain_write':
      case 'conflict_file': return <GitFork {...p} />;
      case 'node_crash_rehash':
      case 'hash_collision': return <Network {...p} />;
      case 'network_partition':
      case 'zombie_conn': return <Unplug {...p} />;
      case 'clock_skew': return <Clock {...p} />;
      default: return <Cpu {...p} />;
    }
  };

  return (
    <div className="card-art-frame" style={{ background: bg }}>
      <div className="card-art-shine" />
      <div className="card-art-glyph">
        {slug && !imgFailed ? (
          <img
            src={`https://cdn.simpleicons.org/${slug}/ffffff`}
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
