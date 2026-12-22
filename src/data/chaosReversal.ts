import { GAME_CONFIG, StageNumber } from '../types/game';
import { PLAYER_DECK_BY_STAGE } from './cards';

export type ChaosStageNumber = 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export interface ChaosReversalConfig {
  stage: ChaosStageNumber;
  /** Player's Chaos Pressure starting & max HP (45..60) */
  chaosHp: number;
  /** AI Architect's starting & max SLA (50) */
  architectSla: number;
  /** Fixed 20-card disaster deck played by the human player (from BOSS_CARD_CATALOG) */
  chaosDeck: string[];
  /** Fixed 20-card defense deck played by the AI Architect (from PLAYER_DECK_BY_STAGE) */
  architectDeck: string[];
}

export const CHAOS_REVERSAL_CONFIGS: Record<ChaosStageNumber, ChaosReversalConfig> = {
  8: {
    stage: 8,
    chaosHp: 45,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'hash_collision', 'hash_collision', 'hash_collision',
      'bot_crawler', 'bot_crawler', 'bot_crawler',
      'static_asset_flood', 'static_asset_flood',
      'db_rw_bottleneck', 'db_rw_bottleneck',
      'ddos_burst', 'ddos_burst', 'ddos_burst',
      'thundering_herd', 'thundering_herd',
      'edge_spike', 'edge_spike',
      'network_partition',
      'single_server_spike', 'single_server_spike',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[8]],
  },
  9: {
    stage: 9,
    chaosHp: 46,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'spider_trap', 'spider_trap', 'spider_trap',
      'bot_crawler', 'bot_crawler', 'bot_crawler',
      'ddos_burst', 'ddos_burst',
      'retry_storm', 'retry_storm',
      'thundering_herd', 'thundering_herd',
      'network_partition', 'network_partition',
      'clock_skew', 'clock_skew',
      'hash_collision', 'hash_collision',
      'edge_spike', 'edge_spike',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[9]],
  },
  10: {
    stage: 10,
    chaosHp: 48,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'push_storm', 'push_storm', 'push_storm',
      'retry_storm', 'retry_storm', 'retry_storm',
      'ddos_burst', 'ddos_burst', 'ddos_burst',
      'bot_crawler', 'bot_crawler',
      'thundering_herd', 'thundering_herd',
      'node_crash_rehash', 'node_crash_rehash',
      'qps_tsunami', 'qps_tsunami',
      'network_partition',
      'zombie_conn', 'zombie_conn',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[10]],
  },
  11: {
    stage: 11,
    chaosHp: 50,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'celebrity_hotkey', 'celebrity_hotkey', 'celebrity_hotkey',
      'push_storm', 'push_storm',
      'static_asset_flood', 'static_asset_flood',
      'db_rw_bottleneck', 'db_rw_bottleneck',
      'thundering_herd', 'thundering_herd',
      'node_crash_rehash', 'node_crash_rehash',
      'ddos_burst', 'ddos_burst',
      'hot_prefix', 'hot_prefix',
      'edge_spike', 'edge_spike',
      'network_partition',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[11]],
  },
  12: {
    stage: 12,
    chaosHp: 52,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'zombie_conn', 'zombie_conn', 'zombie_conn',
      'network_partition', 'network_partition', 'network_partition',
      'retry_storm', 'retry_storm',
      'push_storm', 'push_storm',
      'thundering_herd', 'thundering_herd',
      'ddos_burst', 'ddos_burst',
      'split_brain_write', 'split_brain_write',
      'node_crash_rehash', 'node_crash_rehash',
      'clock_skew', 'clock_skew',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[12]],
  },
  13: {
    stage: 13,
    chaosHp: 54,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'hot_prefix', 'hot_prefix', 'hot_prefix',
      'bot_crawler', 'bot_crawler',
      'edge_spike', 'edge_spike', 'edge_spike',
      'db_rw_bottleneck', 'db_rw_bottleneck',
      'thundering_herd', 'thundering_herd',
      'ddos_burst', 'ddos_burst',
      'celebrity_hotkey', 'celebrity_hotkey',
      'qps_tsunami', 'qps_tsunami',
      'node_crash_rehash', 'node_crash_rehash',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[13]],
  },
  14: {
    stage: 14,
    chaosHp: 56,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'cdn_egress_bill', 'cdn_egress_bill', 'cdn_egress_bill',
      'static_asset_flood', 'static_asset_flood',
      'push_storm', 'push_storm',
      'db_rw_bottleneck', 'db_rw_bottleneck',
      'thundering_herd', 'thundering_herd',
      'retry_storm', 'retry_storm',
      'ddos_burst', 'ddos_burst',
      'qps_tsunami', 'qps_tsunami',
      'node_crash_rehash', 'node_crash_rehash',
      'network_partition',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[14]],
  },
  15: {
    stage: 15,
    chaosHp: 58,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'conflict_file', 'conflict_file', 'conflict_file',
      'network_partition', 'network_partition', 'network_partition',
      'cdn_egress_bill', 'cdn_egress_bill',
      'split_brain_write', 'split_brain_write',
      'node_crash_rehash', 'node_crash_rehash',
      'thundering_herd', 'thundering_herd',
      'ddos_burst', 'ddos_burst',
      'clock_skew', 'clock_skew',
      'retry_storm', 'retry_storm',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[15]],
  },
  16: {
    stage: 16,
    chaosHp: 60,
    architectSla: GAME_CONFIG.CHAOS_ARCHITECT_SLA,
    chaosDeck: [
      'edge_spike', 'edge_spike',
      'celebrity_hotkey', 'celebrity_hotkey',
      'network_partition', 'network_partition',
      'node_crash_rehash', 'node_crash_rehash',
      'thundering_herd', 'thundering_herd',
      'split_brain_write',
      'cdn_egress_bill', 'cdn_egress_bill',
      'ddos_burst', 'ddos_burst',
      'conflict_file',
      'hot_prefix',
      'zombie_conn',
      'spider_trap',
      'qps_tsunami',
    ],
    architectDeck: [...PLAYER_DECK_BY_STAGE[16]],
  },
};

export function isChaosEligibleStage(stage: StageNumber): stage is ChaosStageNumber {
  return stage >= GAME_CONFIG.CHAOS_UNLOCK_MIN_STAGE && stage <= 16;
}

export function isChaosStageUnlocked(
  clearedStages: readonly StageNumber[],
  stage: StageNumber
): boolean {
  return isChaosEligibleStage(stage) && clearedStages.includes(stage);
}
