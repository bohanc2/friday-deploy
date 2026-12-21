import { GameState } from '../types/game';

export type AchievementId =
  | 'five_nines'
  | 'friday_survivor'
  | 'stack_overflow_2013'
  | 'scaling_memcache'
  | 'ship_now_fix_later'
  | 'zero_downtime_rebalance'
  | 'ticketmaster_survivor'
  | 'thundering_herd_tamer'
  | 'defense_in_depth'
  | 'finops_master';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  hint: string;
  howUnlocked: string;
  realWorldEvent: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'five_nines',
    title: '五個九的奇蹟 (Five Nines)',
    hint: '完美無傷地守住整場服務水位…',
    howUnlocked: '滿血（SLA = 100）通關任意關卡。',
    realWorldEvent: '達成 99.999% 年停機不到 5 分鐘的極致高可用 SLA，運維團隊今晚可以安心睡覺。',
  },
  {
    id: 'friday_survivor',
    title: '週五五點生還者 (Friday 5 PM Survivor)',
    hint: '在系統瀕臨崩潰邊緣絕地反擊…',
    howUnlocked: '觸發過「熔斷保護（<30 SLA）」後仍成功翻盤獲勝。',
    realWorldEvent: '模擬線上 P0 重大事故中緊急降級止血，靠著最後一道防線撐過週末流量。',
  },
  {
    id: 'stack_overflow_2013',
    title: '單機戰神 (Stack Overflow 2013)',
    hint: '在 Ch. 1 少鋪一點機器，改用垂直升級硬扛…',
    howUnlocked: '在 Stage 1 全場同時存在隨從不超過 2 隻，使用過 Scale Up 並獲勝。',
    realWorldEvent: '致敬 Stack Overflow 早期只靠單台頂規 SQL Server 垂直擴容，就扛住千萬月活的傳奇。',
  },
  {
    id: 'scaling_memcache',
    title: '臉書快取工程師 (Scaling Memcache)',
    hint: '同時在場上擺齊「邊緣、分流、快取」鐵三角…',
    howUnlocked: '場上同時存在 Nginx LB、Redis 與 Cloudflare CDN。',
    realWorldEvent: '還原 Facebook 多層快取與邊緣分流架構，把 99% 讀取流量擋在資料庫門外。',
  },
  {
    id: 'ship_now_fix_later',
    title: '技術債滾雪球 (Ship Now, Fix Later)',
    hint: '背負沉重的複製延遲壓力，依然搶在崩潰前贏下來…',
    howUnlocked: '單局因技術債（Debt）累積扣超過 12 點 SLA，最後仍贏得對戰。',
    realWorldEvent: '新創公司為了搶先上線硬吞複製延遲與架構債，雖然痛但至少活下來了。',
  },
  {
    id: 'zero_downtime_rebalance',
    title: '零宕機擴縮容 (Zero-Downtime Rebalance)',
    hint: '在雜湊環上補上足夠的虛擬節點，迎接踢線考驗…',
    howUnlocked: '場上同時有 Consistent Hashing 與 Virtual Nodes，並撐過節點故障踢除。',
    realWorldEvent: '如 Discord 與 Cassandra 叢集動態增減節點，徹底化解傳統取模雜湊的快取雪崩。',
  },
  {
    id: 'ticketmaster_survivor',
    title: '頂流搶票生還者 (Ticketmaster Survivor)',
    hint: '在 Ch. 11 用推拉混合模式正面化解巨星熱點…',
    howUnlocked: '在 Stage 11 同時部署 Fanout-on-Write 與 Fanout-on-Read 並擊敗 Celebrity 熱點。',
    realWorldEvent: '透過推拉混合架構化解 Taylor Swift 搶票等級的超級熱點，避免微博熱搜式癱瘓。',
  },
  {
    id: 'thundering_herd_tamer',
    title: '驚群馴獸師 (Thundering Herd Tamer)',
    hint: '面對敵方全體掃場法術，保住至少兩名隊友全數存活…',
    howUnlocked: '敵方施放 Thundering Herd AOE 後，我方場上至少有 2 隻隨從且無任何隨從陣亡。',
    realWorldEvent: '用快取護盾與限流緩衝頂住大型電商整點搶購的瞬間洪峰。',
  },
  {
    id: 'defense_in_depth',
    title: '雙層鐵壁 (Defense in Depth)',
    hint: '入口閘道配上精準滑動視窗，迎擊邊界暴衝…',
    howUnlocked: '場上同時有 API Gateway 與 Sliding Window，並擋下 Edge Spike 攻擊。',
    realWorldEvent: '如 Cloudflare 與 Stripe 在閘道層精準攔截視窗邊界突發流量，保護核心服務。',
  },
  {
    id: 'finops_master',
    title: '省錢架構師 (FinOps Master)',
    hint: '別急著把金幣花光，多次保留預算觸發彈性擴容並獲勝…',
    howUnlocked: '單局累積觸發至少 3 次 Auto-Scaling 保留預算獎勵並獲勝。',
    realWorldEvent: '不盲目堆砌高價機器，靠彈性擴容在高峰與離峰間替公司省下鉅額雲端帳單。',
  },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
) as Record<AchievementId, AchievementDef>;

/**
 * Pure evaluator: returns achievement IDs earned in the current state that are not yet unlocked.
 */
export function evaluateNewAchievements(
  state: GameState,
  alreadyUnlocked: AchievementId[]
): AchievementId[] {
  const unlockedSet = new Set(alreadyUnlocked);
  const earned: AchievementId[] = [];
  const check = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) earned.push(id);
  };

  const isWin = state.result === 'VICTORY';
  const s = state.matchStats;

  // Mid-battle & victory checks
  check('scaling_memcache', s.hadMemcacheTriad);
  check('zero_downtime_rebalance', s.survivedNodeRehashWithRing);
  check('ticketmaster_survivor', s.defeatedCelebrityWithHybrid);
  check('thundering_herd_tamer', s.survivedThunderingHerd);
  check('defense_in_depth', s.blockedEdgeSpikeDualLimit);

  // Victory-only checks
  check('five_nines', isWin && state.sla >= state.maxSla);
  check('friday_survivor', isWin && state.circuitBreakerTriggered);
  check(
    'stack_overflow_2013',
    isWin && state.stage === 1 && s.maxPlayerBoardCount <= 2 && s.usedScaleUp
  );
  check('ship_now_fix_later', isWin && s.debtDamageTaken > 12);
  check('finops_master', isWin && s.autoScaleTriggers >= 3);

  return earned;
}
