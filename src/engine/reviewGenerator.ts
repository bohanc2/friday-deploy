import { STAGE_BRIEFINGS } from '../data/bosses';
import { BattleActionTag, GameState } from '../types/game';

const TAG_PRIORITY: BattleActionTag[] = [
  'STAGE4_SLIDING_WINDOW_EDGE',
  'STAGE4_TOKEN_BUCKET_BURST',
  'STAGE6_QUORUM_SHIELD',
  'STAGE5_CONSISTENT_HASH_REBORN',
  'STAGE5_VIRTUAL_NODES_TAUNT',
  'STAGE7_SNOWFLAKE_ID',
  'STAGE8_BASE62_SHORTENER',
  'STAGE9_BLOOM_FILTER',
  'STAGE10_NOTIFICATION_QUEUE',
  'STAGE11_FANOUT_HYBRID',
  'STAGE12_WEBSOCKET_HEARTBEAT',
  'STAGE13_TRIE_AUTOCOMPLETE',
  'STAGE14_DAG_TRANSCODER',
  'STAGE15_DELTA_SYNC',
  'STAGE1_CDN_CACHE',
  'STAGE1_LB_TAUNT',
  'STAGE2_QPS_ESTIMATE',
  'STAGE3_FRAMEWORK',
  'AUTO_SCALING_DISCIPLINE',
  'CIRCUIT_BREAKER_COMEBACK',
  'HOTFIX_CLUTCH',
];

const TAG_SENTENCES: Partial<Record<BattleActionTag, { win: string; loss: string }>> = {
  STAGE4_SLIDING_WINDOW_EDGE: {
    win: '你用 Sliding Window Log 精準消除了視窗邊界突發流量（Edge Spike），避免後端被打穿。',
    loss: 'Sliding Window Log 專治 Edge Spike 邊界突發，下次搭配 API Gateway 分流更穩。',
  },
  STAGE4_TOKEN_BUCKET_BURST: {
    win: '你用 Token Bucket 允許短時間突發流量（Burst Traffic）並壓低單傷上限，穩穩守住 SLA。',
    loss: 'Token Bucket 能平滑 Burst Traffic，但若遇邊界暴衝請配合 Sliding Window Log。',
  },
  STAGE5_CONSISTENT_HASH_REBORN: {
    win: '你部署 Consistent Hashing 在節點故障 Rehashing 後迅速復原，維持住核心戰力。',
    loss: 'Consistent Hashing 減少重洗衝擊，下次搭配 Virtual Nodes 分散熱點更能撐場。',
  },
  STAGE5_VIRTUAL_NODES_TAUNT: {
    win: '你利用 Virtual Nodes 均勻分散 Celebrity Hotkey 壓力，避免單一節點遭集中爆破。',
    loss: 'Virtual Nodes 順利扛下熱點流量，但別一次鋪超過 3 隻防範驚群效應。',
  },
  STAGE6_QUORUM_SHIELD: {
    win: '你以 Quorum W+R>N 守住強一致性護盾，扛下分散式衝突後反敗為勝。',
    loss: 'Quorum W+R>N 擋下了關鍵一擊，面對 Network Partition 可搭配 Hinted Handoff。',
  },
  STAGE7_SNOWFLAKE_ID: {
    win: '你以 Snowflake ID 實現無鎖趨勢遞增生成，輕鬆碾壓高併發主鍵衝突。',
    loss: '時鐘偏移干擾了單機節點，搭配 UUID v4 與 Snowflake ID 可避免衝突。',
  },
  STAGE8_BASE62_SHORTENER: {
    win: '你用 Base62 Encoder 搭配快取高速回應短網址請求，順利通過壓測。',
    loss: '短網址查詢壓力過高，記得優先讓 Bloom Filter 在入口擋掉無效查詢。',
  },
  STAGE9_BLOOM_FILTER: {
    win: '你透過 Bloom Filter 精準過濾無效請求與重複網址，避免資料庫被打穿。',
    loss: 'Bloom Filter 有效限流，下次記得結合 URL Frontier 控制排程節奏。',
  },
  STAGE10_NOTIFICATION_QUEUE: {
    win: '你善用 Dead Letter Queue 承接失敗重試，成功消化百萬推播風暴。',
    loss: '推播重試風暴壓垮防線，記得搭配 Kafka 非同步解耦下游服務。',
  },
  STAGE11_FANOUT_HYBRID: {
    win: '你混用 Fanout-on-Write 與 Fanout-on-Read，成功化解名人帳號億級粉絲熱點。',
    loss: '名人帳號寫入風暴塞滿場地，先用 Fanout-on-Read 分流保護記憶體。',
  },
  STAGE12_WEBSOCKET_HEARTBEAT: {
    win: '你以 WebSocket 維持低延遲雙向連線，搭配 Heartbeat 自動重連穩住即時聊天室。',
    loss: '半開連線耗盡資源，善用 Heartbeat 偵測並重連異常節點。',
  },
  STAGE13_TRIE_AUTOCOMPLETE: {
    win: '你靠 Trie Prefix Tree 搭配 Top-K Cache 在毫秒內扛下熱門前綴暴衝。',
    loss: '熱門前綴打穿搜尋節點，優先佈署 Top-K Cache 保護後端。',
  },
  STAGE14_DAG_TRANSCODER: {
    win: '你運用 DAG Transcoder 平行轉碼並控管輸出節奏，成功守住 YouTube 影音平台。',
    loss: '4K 頻寬與轉碼成本爆表，搭配 CDN 與 Adaptive HLS 限流更有效。',
  },
  STAGE15_DELTA_SYNC: {
    win: '你用 Block Server 切塊搭配 Delta Sync 僅同步差異，輕鬆化解檔案衝突。',
    loss: '全檔重傳拖垮系統，善用 Delta Sync 與 Quorum 確保一致性。',
  },
  STAGE1_CDN_CACHE: {
    win: '你用 CDN 與 Redis 擋下 Static Asset 海首波衝擊，替後端省下大量算力。',
    loss: '快取擋下第一波流量，建議再補 Nginx LB 分流保護核心節點。',
  },
  STAGE1_LB_TAUNT: {
    win: '你以 Nginx LB 分流吸收主要火力，讓應用層安全擴展並反擊獲勝。',
    loss: 'Nginx LB 扛下大量傷害，記得保留聖水避免驚群效應 AOE 清場。',
  },
  AUTO_SCALING_DISCIPLINE: {
    win: '你刻意保留 ≥2 聖水觸發 Auto-Scaling 擴容，完美閃過盲目鋪場被清台的陷阱！',
    loss: '保留金幣觸發了 Auto-Scaling，下次優先點擊敵方高攻節點解場。',
  },
  CIRCUIT_BREAKER_COMEBACK: {
    win: '你在 SLA 跌破 30 時觸發熔斷保護，靠補牌與額外聖水逆轉整場對局！',
    loss: '熔斷保護爭取到最後喘息空間，下次提早用分流卡交換敵方節點。',
  },
  HOTFIX_CLUTCH: {
    win: '你在第 4 回合後果斷執行 Scale Up（垂直擴容）升級單一節點並補滿快取，鎖定勝局。',
    loss: '你運用了 Scale Up（垂直擴容）搶救節點，建議搭配分流避免被驚群效應掃場。',
  },
};

/**
 * Strictly returns 1 concise sentence referencing the real Alex Xu System Design concept.
 */
export function generatePostBattleReview(state: GameState): string {
  const isWin = state.result === 'VICTORY';
  for (const tag of TAG_PRIORITY) {
    if (state.actionTags.includes(tag) && TAG_SENTENCES[tag]) {
      return isWin ? TAG_SENTENCES[tag]!.win : TAG_SENTENCES[tag]!.loss;
    }
  }
  const stageMeta = STAGE_BRIEFINGS.find((b) => b.stage === state.stage);
  if (stageMeta) {
    return isWin ? stageMeta.reviewWin : stageMeta.reviewLoss;
  }
  return isWin
    ? `你在 ${state.turn} 回合內守住 SLA，順利通關 ${state.boss.chapter}！`
    : `系統在第 ${state.turn} 回合耗盡 SLA，善用分流與限流優先解場再挑戰！`;
}
