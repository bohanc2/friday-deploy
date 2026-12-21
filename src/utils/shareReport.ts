import { GameState } from '../types/game';
import { evaluateArchitectureGrade } from '../engine/gradeEvaluator';
import type { Locale } from '../i18n/types';

const TIER_EMOJI: Record<number, string> = {
  1: '🟦',
  2: '🟨',
  3: '🟥',
  4: '🟩',
  5: '🟪',
};

const COMPACT_NAME: Record<string, string> = {
  cdn: 'CDN',
  geodns: 'GeoDNS',
  dns_resolver: 'DNS',
  browser_cache: 'BrowserCache',
  nginx_lb: 'LB',
  api_gateway: 'APIGW',
  maglev_lb: 'Maglev',
  url_frontier: 'Frontier',
  sla_monitor: 'Prom',
  stateless_web: 'Web',
  redis: 'Redis',
  memcached: 'Memcached',
  topk_cache: 'TopK',
  auto_scaling: 'K8s',
  websocket_gw: 'WS',
  multi_dc: 'MultiDC',
  zookeeper: 'ZK',
  kafka: 'Kafka',
  rabbitmq: 'RabbitMQ',
  dlq_retry: 'DLQ',
  apns_fcm_worker: 'FCM',
  dag_transcoder: 'DAG',
  postgres_sql: 'PG',
  read_replica: 'Replica',
  mongodb: 'Mongo',
  neo4j_graph: 'Neo4j',
  cassandra: 'Cassandra',
  dynamodb: 'DDB',
  block_server: 'S3',
  sharded_mysql: 'ShardedDB',
  envoy_proxy: 'Envoy',
  google_spanner: 'Spanner',
};

export function determineDailyTitle(
  state: GameState,
  locale: Locale = 'zh-TW'
): string {
  if (locale === 'en') {
    if (state.sla >= state.maxSla) return 'Five Nines Guardian';
    if (state.circuitBreakerTriggered) return 'Circuit Breaker Clutch';
    if (state.matchStats.bestChainNames.length >= 4) return 'Distributed Architect';
    if (state.turn <= 5) return 'Throughput Overlord';
    if (state.matchStats.autoScaleTriggers >= 2 || state.matchStats.totalBudgetSpent <= 18) {
      return 'FinOps Saver';
    }
    return 'On-Call Survivor';
  }
  if (state.sla >= state.maxSla) return '五個九守護者';
  if (state.circuitBreakerTriggered) return '熔斷絕地反擊者';
  if (state.matchStats.bestChainNames.length >= 4) return '分散式架構大師';
  if (state.turn <= 5) return '暴力輸出狂';
  if (state.matchStats.autoScaleTriggers >= 2 || state.matchStats.totalBudgetSpent <= 18) {
    return 'FinOps 省錢架構師';
  }
  return '值班生還者';
}

export function buildDailyShareReport(
  state: GameState,
  dateStr: string,
  playerName?: string,
  locale: Locale = 'zh-TW'
): string {
  const nodes = state.matchStats.bestChainNames;
  const chainLine =
    nodes.length > 0
      ? nodes
          .map(
            (n) =>
              `${TIER_EMOJI[n.tier] ?? '⬜'}${COMPACT_NAME[n.templateId] ?? n.name}`
          )
          .join(' ➔ ')
      : locale === 'en'
        ? 'Single-Server Solo'
        : '單機硬扛流';

  const title = determineDailyTitle(state, locale);
  const gradeReport = evaluateArchitectureGrade(state);

  if (locale === 'en') {
    return [
      `🔥 Friday Deploy Daily #${dateStr}`,
      ...(playerName ? [`👨‍💻 On-Call Engineer: ${playerName}`] : []),
      `📊 SLA: ${state.sla}/${state.maxSla} | 💰 Cost: $${state.matchStats.totalBudgetSpent} | ⏱️ ${state.turn} turns`,
      `🏗️ Core Chain: ${chainLine}`,
      `🏅 Grade: ${gradeReport.grade} (${gradeReport.totalScore} pts)`,
      `🏆 Title: ${title}`,
      '🔗 https://bohanc2.github.io/friday-deploy/',
    ].join('\n');
  }

  return [
    `🔥 Friday Deploy Daily #${dateStr}`,
    ...(playerName ? [`👨‍💻 值班工程師：${playerName}`] : []),
    `📊 SLA: ${state.sla}/${state.maxSla} | 💰 總花費: $${state.matchStats.totalBudgetSpent} | ⏱️ ${state.turn} 回合解決`,
    `🏗️ 核心架構鏈：${chainLine}`,
    `🏅 評級：${gradeReport.grade} (${gradeReport.totalScore}分)`,
    `🏆 稱號：${title}`,
    '🔗 https://bohanc2.github.io/friday-deploy/',
  ].join('\n');
}
