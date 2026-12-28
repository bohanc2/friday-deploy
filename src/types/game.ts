export const GAME_CONFIG = {
  INITIAL_SLA: 50,
  MAX_SLA: 50,
  CIRCUIT_BREAKER_THRESHOLD: 15,
  CIRCUIT_BREAKER_DRAW: 2,
  CIRCUIT_BREAKER_MANA: 2,
  /** Strictly starts at 2 Budget coins on Turn 1, +1 per turn up to 10 */
  INITIAL_MANA: 2,
  MAX_MANA: 10,
  MAX_BOARD_SIZE: 5,
  MAX_HAND_SIZE: 8,
  INITIAL_HAND_SIZE: 4,
  INITIAL_BOSS_HAND_SIZE: 3,
  DECK_SIZE: 20,
  MAX_COPIES_PER_CARD: 2,
  INITIAL_HOTFIX_POINTS: 2,
  HOTFIX_UNLOCK_TURN: 4,
  HOTFIX_ATK_BUFF: 2,
  HOTFIX_DEF_BUFF: 2,
  SLA_SNAP_UNLOCK_TURN: 3,
  SLA_SNAP_WIN_BONUS: 30,
  SLA_SNAP_LOSS_PENALTY: 60,
  S_GRADE_TROPHY_BONUS: 15,
  BONUS_FIRST_CLEAR: 1000,
  BONUS_REPEAT_CLEAR: 300,
  BONUS_DEFEAT_OVERTIME: 150,
  BONUS_FIRST_S_GRADE: 500,
  TUTORIAL_REWARD_BONUS: 1000,
  GACHA_SINGLE_COST: 100,
  GACHA_TEN_COST: 1000,
  GACHA_APEX_PITY: 50,
  THEME_SHOP_PRICE: 1200,
  OLD_TROPHY_TO_BONUS_RATE: 20,
  CHAIN_STEP_MS: 140,
  BLOCK_DAMAGE_CAP: 5,
  DEBT_SLA_PENALTY: 3,
  FATIGUE_STEP_DAMAGE: 3,
  ENDLESS_WAVE_HEAL: 15,
  AUTO_SCALING_MANA_THRESHOLD: 2,
  CHAOS_MAX_TURNS: 12,
  CHAOS_UNLOCK_MIN_STAGE: 8,
  CHAOS_ARCHITECT_SLA: 50,
  CHAOS_BONUS_FIRST_CLEAR: 600,
  CHAOS_BONUS_REPEAT_CLEAR: 150,
  ENEMY_CHAIN_MAX_MULT: 1.5,
  AI_SCALE_UP_MANA_COST: 2,
  /** Hard counter & problem tag tuning */
  COUNTER_DAMAGE_MULT: 1.5,
  COUNTER_TAKEN_MULT: 0.7,
  HARD_LOCK_DAMAGE_CAP: 1,
  MANUAL_HOTFIX_BUDGET_COST: 3,
  MANUAL_HOTFIX_SLA_COST: 5,
  THUNDERING_HERD_SHIELD_VALUE: 2,
  /** Hold Boss revealed card & speech bubble for 1.8s so players can clearly read both */
  ENEMY_PLAY_REVEAL_MS: 1800,
  ENEMY_MAX_PLAYS_PER_TURN: 2,
  DRAW_ANIM_MS: 540,
  CLASH_IMPACT_MS: 380,
  DEATH_SHATTER_MS: 280,
} as const;

export type StageNumber =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16;

export type BossArchetype = 'boss' | 'hacker' | 'engineer';

export type Keyword = 'Taunt' | 'Shield' | 'Buffer' | 'Reborn' | 'Block' | 'Debt';

export interface KeywordBadgeMeta {
  keyword: Keyword;
  label: string;
  color: string;
  shortDesc: string;
}

export const KEYWORD_BADGES: Record<Keyword, KeywordBadgeMeta> = {
  Taunt: {
    keyword: 'Taunt',
    label: '分流',
    color: '#f59e0b',
    shortDesc: '分流：敵方必須先打它',
  },
  Shield: {
    keyword: 'Shield',
    label: '快取',
    color: '#38bdf8',
    shortDesc: '快取：抵擋下一次任何傷害',
  },
  Buffer: {
    keyword: 'Buffer',
    label: '非同步',
    color: '#a855f7',
    shortDesc: '非同步：打出時額外抽 1 張牌',
  },
  Reborn: {
    keyword: 'Reborn',
    label: '多活',
    color: '#10b981',
    shortDesc: '多活：死亡時以 1 耐久復活',
  },
  Block: {
    keyword: 'Block',
    label: '限流',
    color: '#6366f1',
    shortDesc: '限流：單次受傷上限為 5',
  },
  Debt: {
    keyword: 'Debt',
    label: '技術債',
    color: '#ef4444',
    shortDesc: '技術債：回合結束扣 4 SLA',
  },
};

export type CardKind = 'MINION' | 'SPELL';
export type CardFaction = 'PLAYER' | 'BOSS';

export type CardCategory =
  | 'CACHE'
  | 'DATABASE'
  | 'TRAFFIC'
  | 'ASYNC'
  | 'ALGO'
  | 'DISTRIBUTED';

export const CARD_CATEGORY_LABELS: Record<CardCategory, string> = {
  CACHE: '快取',
  DATABASE: '資料庫',
  TRAFFIC: '分流',
  ASYNC: '佇列',
  ALGO: '演算法',
  DISTRIBUTED: '分散式',
};

export type SpellEffectType =
  | 'AOE_DAMAGE'
  | 'SINGLE_DAMAGE_AND_HERO'
  | 'REHASH_SHUFFLE'
  | 'NETWORK_PARTITION'
  | 'BACKPRESSURE'
  | 'SCALE_OUT_BUFF'
  | 'GRANT_SHIELD_ALL'
  | 'GRANT_SHIELD_AND_BUFF'
  | 'CLEANSE_AND_HEAL_SLA'
  | 'DRAW_AND_REDUCE_ENEMY_ATK'
  | 'SNIPE_HIGHEST_ENEMY'
  | 'LIMIT_ENEMY_DAMAGE'
  | 'BUFF_ALL_ATK_AND_DRAW'
  | 'HEAL_SLA_AND_DRAW'
  | 'DISPEL_AND_PIERCE';

export interface SpellEffect {
  type: SpellEffectType;
  value: number;
  secondaryValue?: number;
}

export type DeckArchetype =
  | 'EDGE_CACHE'
  | 'ASYNC_PEAK'
  | 'CLOUD_NATIVE'
  | 'MULTI_DC_HA'
  | 'SHARDED_STORAGE';

export type ProblemTag =
  | 'EDGE_ABUSE'
  | 'TRAFFIC_SPIKE'
  | 'HOT_READ'
  | 'WRITE_SCALE'
  | 'DIST_FAULT'
  | 'CONN_STORM';

export interface ActiveHardIncident {
  templateId: 'network_partition' | 'thundering_herd';
  threatTags: ProblemTag[];
  createdTurn: number;
}

export type CardTierRarity = 'BASIC' | 'PLUS' | 'PRIME' | 'APEX';

export interface CardTierRarityMeta {
  id: CardTierRarity;
  color: string;
  glow: string;
  disenchantShards: number;
  craftShards: number;
  pullRate: number;
}

export const CARD_TIER_RARITY_META: Record<CardTierRarity, CardTierRarityMeta> = {
  BASIC: {
    id: 'BASIC',
    color: '#e2e8f0',
    glow: 'rgba(226, 232, 240, 0.5)',
    disenchantShards: 5,
    craftShards: 20,
    pullRate: 0.85,
  },
  PLUS: {
    id: 'PLUS',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.6)',
    disenchantShards: 20,
    craftShards: 80,
    pullRate: 0.1,
  },
  PRIME: {
    id: 'PRIME',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.72)',
    disenchantShards: 80,
    craftShards: 320,
    pullRate: 0.045,
  },
  APEX: {
    id: 'APEX',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.88)',
    disenchantShards: 300,
    craftShards: 1200,
    pullRate: 0.005,
  },
};

export interface CardDef {
  templateId: string;
  name: string;
  kind: CardKind;
  faction: CardFaction;
  category?: CardCategory;
  archetype?: DeckArchetype;
  /** Collectible pyramid rarity tier (BASIC / PLUS / PRIME / APEX) for player cards */
  tierRarity?: CardTierRarity;
  cost: number;
  atk: number;
  def: number;
  keyword?: Keyword;
  /** Concise 1-line hover tooltip (<= 15 Chinese chars) */
  shortHint: string;
  stage?: StageNumber;
  /** Chapter stage number (1..16) required to unlock this card in Deck Builder */
  unlockStage?: StageNumber;
  chapterRef?: string;
  spellEffect?: SpellEffect;
  /** Special passive: gains +1/+1 & refills shield if player ends turn with >= 2 unspent mana */
  hasAutoScaling?: boolean;
  /** Optional shop-only flag; must be bought in Trophy Lab to add to custom deck */
  shopExclusive?: boolean;
  /** Gold border highlight for flagship tech cards */
  rarity?: 'GOLD' | 'BLUE' | 'PURPLE' | 'BOSS';
  /** Dramatic comic declaration spoken by Boss when playing this card */
  tauntLine?: string;
  /** Problem types this player card counters (1-2 tags) */
  solvesTags?: ProblemTag[];
  /** Concise bilingual cause-effect explanation for why this card counters its tags */
  solvesReason?: { en: string; zhTW: string };
  /** Problem types this enemy card/incident represents */
  threatTags?: ProblemTag[];
  /** True for representative hard incidents that lock non-countering attacks */
  hardCounterRequired?: boolean;
}

export interface CardInstance extends CardDef {
  instanceId: string;
}

export interface BoardUnit {
  instanceId: string;
  templateId: string;
  name: string;
  owner: CardFaction;
  cost: number;
  baseAtk: number;
  baseDef: number;
  atk: number;
  def: number;
  maxDef: number;
  keyword?: Keyword;
  shortHint: string;
  shield: number;
  maxShield: number;
  rebornUsed: boolean;
  hotfixed: boolean;
  canAttack: boolean;
  attacksLeft: number;
  silencedTurns: number;
  hasAutoScaling: boolean;
  /** True while playing death shatter animation before purgeDeadUnits() removes it from board */
  isDying?: boolean;
  solvesTags?: ProblemTag[];
  solvesReason?: { en: string; zhTW: string };
  threatTags?: ProblemTag[];
  hardCounterRequired?: boolean;
}

/** Fixed 5-slot battlefield cell: either an occupying unit or null (empty slot). */
export type BoardSlot = BoardUnit | null;

export interface BossState {
  id: string;
  stage: StageNumber;
  archetype: BossArchetype;
  chapter: string;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  deck: CardInstance[];
  hand: CardInstance[];
  /** Always fixed-length 5 slots (0..4); dead units become null without shifting neighbors */
  board: BoardSlot[];
  revealedCard: CardInstance | null;
  playsThisTurn: number;
  signatureThreat: string;
  /** Escalating fatigue draw counter (5, 10, 15, 20...) when Boss deck is empty */
  fatigueCount: number;
  /** Optional Scale Up charges used by AI Architect in CHAOS_REVERSAL */
  hotfixPoints?: number;
  /** Limits AI Architect Scale Up to once per turn */
  scaleUpUsedThisTurn?: boolean;
  avatarUrl?: string;
  taunts: string[];
}

export type GameMode = 'CAMPAIGN' | 'ENDLESS' | 'DAILY' | 'CHAOS_REVERSAL';

export type ChaosDefeatReason = 'PRESSURE_DEPLETED' | 'TURN_LIMIT';

export type GameScreen =
  | 'BRIEFING'
  | 'SPEC_SELECT'
  | 'COMBAT'
  | 'ENDLESS_REWARD'
  | 'GAME_OVER';

export type RelicId =
  | 'aws_free_tier'
  | 'senior_dba'
  | 'pagerduty_alerts'
  | 'chaos_engineering'
  | 'cdn_edge_shield'
  | 'finops_discount';

export interface RelicDef {
  id: RelicId;
  name: string;
  emoji: string;
  description: string;
}

export interface EndlessRunState {
  wave: number;
  runDeckIds: string[];
  relics: RelicId[];
  rewardCards: string[];
  rewardRelics: RelicId[];
  cardPicked: boolean;
  relicPicked: boolean;
  availabilityLabel: string;
  nextAvailabilityLabel: string;
}

export type DailyModifierId =
  | 'CLOUD_PRICE_HIKE'
  | 'DOUBLE_11_SPIKE'
  | 'FLAKY_NETWORK'
  | 'SLO_CRUNCH'
  | 'DDOS_MONDAY';

export interface DailyModifierDef {
  id: DailyModifierId;
  name: string;
  badgeLabel: string;
  description: string;
}

export interface DailyChallengeConfig {
  dateStr: string;
  seed: number;
  bossName: string;
  bossArchetype: BossArchetype;
  bossHp: number;
  deckTemplateIds: string[];
  modifier: DailyModifierDef;
  taunts: string[];
}

export type TurnPhase =
  | 'PLAYER_TURN'
  | 'ENEMY_DRAW'
  | 'ENEMY_PLAY_REVEAL'
  | 'ENEMY_PLAY_RESOLVE'
  | 'ENEMY_ATTACK'
  | 'NEXT_TURN'
  | 'GAME_OVER';

export type GameResult = 'VICTORY' | 'DEFEAT' | null;

export interface CombatPreview {
  attackerId: string;
  targetId: string;
  isBossTarget: boolean;
  attackerDamageTaken: number;
  attackerAfterDef: number;
  attackerDies: boolean;
  attackerReborns: boolean;
  attackerShieldBreaks: boolean;
  /** Applied Architecture Chain multiplier (1.0 when not in a >=2 chain) */
  chainMultiplier?: number;
  defenderDamageTaken: number;
  defenderAfterDef: number;
  defenderDies: boolean;
  defenderReborns: boolean;
  defenderShieldBreaks: boolean;
  isCounter?: boolean;
  matchedTags?: ProblemTag[];
  requiresHardCounter?: boolean;
  hardIncidentLocked?: boolean;
  counterReason?: { en: string; zhTW: string };
}

export type CombatEventType =
  | 'CARD_DEPLOYED'
  | 'SPELL_CAST'
  | 'BOSS_CARD_REVEAL'
  | 'UNIT_CLASH'
  | 'CACHE_HIT'
  | 'SHIELD_SHATTER'
  | 'UNIT_DAMAGED'
  | 'UNIT_BLOCKED'
  | 'UNIT_DESTROYED'
  | 'UNIT_REBORN'
  | 'UNIT_PARTITIONED'
  | 'SLA_DAMAGE'
  | 'BOSS_DAMAGE'
  | 'CIRCUIT_BREAKER'
  | 'HOTFIX_APPLIED'
  | 'AUTO_SCALING_BUFF'
  | 'DEBT_TRIGGERED'
  | 'FATIGUE_DAMAGE'
  | 'SYNERGY_TRIGGERED'
  | 'SLA_PLEDGE_SIGNED'
  | 'SLA_CONTRACT_REWARD'
  | 'SLA_CONTRACT_PENALTY'
  | 'ARCHETYPE_RESONANCE'
  | 'COUNTER_HIT'
  | 'HARD_INCIDENT_CLEARED'
  | 'MANUAL_HOTFIX'
  | 'INVALID_TARGET'
  | 'SCREEN_SHAKE';

export interface CombatEvent {
  id: string;
  phase: TurnPhase;
  type: CombatEventType;
  targetId?: string;
  sourceId?: string;
  value?: number;
  text?: string;
}

export type BattleActionTag =
  | 'STAGE1_CDN_CACHE'
  | 'STAGE1_LB_TAUNT'
  | 'STAGE1_REPLICA_DEBT'
  | 'STAGE2_QPS_ESTIMATE'
  | 'STAGE3_FRAMEWORK'
  | 'STAGE4_SLIDING_WINDOW_EDGE'
  | 'STAGE4_TOKEN_BUCKET_BURST'
  | 'STAGE4_API_GATEWAY'
  | 'STAGE5_CONSISTENT_HASH_REBORN'
  | 'STAGE5_VIRTUAL_NODES_TAUNT'
  | 'STAGE6_QUORUM_SHIELD'
  | 'STAGE6_SURVIVED_PARTITION'
  | 'STAGE7_SNOWFLAKE_ID'
  | 'STAGE8_BASE62_SHORTENER'
  | 'STAGE9_BLOOM_FILTER'
  | 'STAGE10_NOTIFICATION_QUEUE'
  | 'STAGE11_FANOUT_HYBRID'
  | 'STAGE12_WEBSOCKET_HEARTBEAT'
  | 'STAGE13_TRIE_AUTOCOMPLETE'
  | 'STAGE14_DAG_TRANSCODER'
  | 'STAGE15_DELTA_SYNC'
  | 'AUTO_SCALING_DISCIPLINE'
  | 'HOTFIX_CLUTCH'
  | 'CIRCUIT_BREAKER_COMEBACK'
  | 'TAUNT_ABSORBED'
  | 'SHIELD_CACHE_HIT'
  | 'BLOCK_CAPPED'
  | 'REBORN_SAVED'
  | 'BUFFER_TEMPO'
  | 'DEBT_FINISH';

export interface StageBriefingInfo {
  stage: StageNumber;
  bossId: string;
  chapter: string;
  themeTitle: string;
  shortTitle: string;
  bossSignature: string;
  recommendedCounters: string[];
  reviewWin: string;
  reviewLoss: string;
}

export interface SpecEffect {
  turn1ManaDelta?: number;
  maxManaCapOverride?: number;
  bonusStartCardId?: string;
  doubleCacheShield?: boolean;
  partitionLocksPlay?: boolean;
  enemyNoiseDamage?: number;
  turnManaDiscount?: number;
  revealEnemyCard?: boolean;
  enemyAtkDelta?: number;
  playerAtkDelta?: number;
  playerDefDelta?: number;
  slaBonus?: number;
  /** Extra draw at turn start */
  extraTurnDraw?: boolean;
  /** Reduce Boss spell AOE damage */
  aoeDamageReduce?: number;
  /** All player units start with cache shield */
  grantShieldOnDeploy?: boolean;
}

export interface SpecOption {
  id: string;
  title: string;
  /** Decision rationale shown BEFORE picking (no numeric stats spoiled) */
  decisionDesc: string;
  /** True for a sound architectural decision; false for an anti-pattern trap */
  isGood: boolean;
  badgeLabel: string;
  summary: string;
  /** Concise real-world engineering takeaway revealed AFTER picking */
  lesson: string;
  effects: SpecEffect;
}

export interface StageSpecDecision {
  stage: StageNumber;
  prompt: string;
  options: [SpecOption, SpecOption, SpecOption];
}

export interface SynergyDef {
  id: string;
  name: string;
  requiredTemplates: string[];
  effectSummary: string;
  stageHint?: string;
}

export interface CardKnowledge {
  painPoint: string;
  tradeOff: string;
  realWorld: string;
}

export interface BlueprintNode {
  id: string;
  label: string;
  x: number;
  y: number;
  role: string;
  kind: 'client' | 'edge' | 'service' | 'data' | 'async';
}

export interface BlueprintEdge {
  from: string;
  to: string;
  label?: string;
}

export type IncidentVisualType =
  | 'TRAFFIC_FLOOD'
  | 'HOTKEY_EXPLOSION'
  | 'SPLIT_BRAIN'
  | 'DATA_BOTTLENECK'
  | 'SCOPE_CHAOS';

export interface BlueprintStoryIncident {
  title: string;
  narration: string;
  realWorldCase: string;
  visualType: IncidentVisualType;
}

export interface BlueprintStoryStep {
  title: string;
  narration: string;
  highlightNodeIds: string[];
  highlightEdgeIds: string[];
}

export interface BlueprintStoryAftermath {
  statusLabel: string;
  narration: string;
  industryResult: string;
}

export interface BlueprintStory {
  incident: BlueprintStoryIncident;
  resolutionSteps: BlueprintStoryStep[];
  aftermath: BlueprintStoryAftermath;
}

export interface ChapterBlueprint {
  stage: StageNumber;
  chapter: string;
  title: string;
  nodes: BlueprintNode[];
  edges: BlueprintEdge[];
  story?: BlueprintStory;
}

export type BattleLogActor = 'PLAYER' | 'BOSS' | 'SYSTEM';

export type BattleLogActionType =
  | 'PLAY_CARD'
  | 'ATTACK'
  | 'SPELL'
  | 'SCALE_UP'
  | 'COMBO'
  | 'MANUAL_HOTFIX'
  | 'FATIGUE'
  | 'CIRCUIT_BREAKER';

export interface BattleLogEntry {
  id: string;
  turn: number;
  actor: BattleLogActor;
  actionType: BattleLogActionType;
  sourceName: string;
  sourceTemplateId?: string;
  targetName?: string;
  targetTemplateId?: string;
  resultText: string;
}

export type ArchitectureGrade = 'S' | 'A' | 'B';

export interface ArchitectureGradeReport {
  grade: ArchitectureGrade;
  totalScore: number;
  availabilityScore: number;
  finOpsScore: number;
  archScore: number;
  parBudget: number;
  totalBudgetSpent: number;
  maxChainLength: number;
}

export interface MatchStats {
  maxPlayerBoardCount: number;
  usedScaleUp: boolean;
  debtDamageTaken: number;
  autoScaleTriggers: number;
  hadMemcacheTriad: boolean;
  survivedNodeRehashWithRing: boolean;
  defeatedCelebrityWithHybrid: boolean;
  survivedThunderingHerd: boolean;
  blockedEdgeSpikeDualLimit: boolean;
  totalBudgetSpent: number;
  maxChainLength: number;
  bestChainNames: Array<{ templateId: string; name: string; tier: number }>;
}

export interface GameState {
  mode: GameMode;
  stage: StageNumber;
  screen: GameScreen;
  /** When false (Stage 1 before Ch.2 unlock), chain HUD/animations/damage multiplier pause while maxChainLength still tracks */
  archChainEnabled?: boolean;
  /** Present when mode === 'ENDLESS' */
  endlessRun: EndlessRunState | null;
  /** Present when mode === 'DAILY' */
  dailyChallenge: DailyChallengeConfig | null;
  /** Max turns allowed in CHAOS_REVERSAL before Architect wins (default 12) */
  chaosMaxTurns?: number;
  /** Cumulative direct damage dealt to Architect SLA in CHAOS_REVERSAL */
  totalArchitectSlaDamage?: number;
  /** Specific defeat reason in CHAOS_REVERSAL */
  chaosDefeatReason?: ChaosDefeatReason | null;
  turn: number;
  phase: TurnPhase;
  result: GameResult;
  /** Strictly monotonic counter incremented on every state-machine phase step (prevents React effect deadlocks!) */
  resolutionStep: number;
  /** Active Step-1 Requirement Clarification trade-off chosen for this match */
  activeSpec: SpecOption | null;
  /** True for 1 player turn if CP spec was locked out by Network Partition */
  partitionLockActive: boolean;
  /** Optional enemy hand card revealed by specs like 302 Temporary Redirect */
  revealedEnemyCardId: string | null;
  /** Tracked active synergy IDs already popped for announcement */
  triggeredSynergies: string[];
  /** Strategy card templateIds played this match (enables synergies/achievements for Strategy spells) */
  activeStrategies: string[];
  /** Marvel Snap style mid-battle double-stakes 99.999% SLA pledge */
  slaPledgeSigned: boolean;
  /** True if signing SLA after Circuit Breaker already fired gave Boss permanent +1 ATK */
  slaPledgeBossBuffed: boolean;
  /** Consecutive turns without SLA taking direct damage while pledge is active */
  slaCleanTurnsStreak: number;
  /** True if SLA took direct damage since the last player turn started */
  slaDamagedThisTurn: boolean;
  /** Number of times the 2-clean-turn SLA bonus (+2 Budget, +1/+1) has triggered */
  slaContractRewardsCount: number;
  /** True when a breach penalty (-1 Budget next turn) is queued */
  slaPenaltyPending: boolean;
  sla: number;
  maxSla: number;
  circuitBreakerTriggered: boolean;
  mana: number;
  maxMana: number;
  pendingBonusMana: number;
  unspentManaLastTurn: number;
  hotfixPoints: number;
  /** Limits Scale Up to once per player turn */
  scaleUpUsedThisTurn: boolean;
  deck: CardInstance[];
  hand: CardInstance[];
  /** Always fixed-length 5 slots (0..4); dead units become null without shifting neighbors */
  board: BoardSlot[];
  /** Escalating fatigue draw counter (5, 10, 15, 20...) when Player deck is empty */
  fatigueCount: number;
  boss: BossState;
  selectedHandCardId: string | null;
  selectedAttackerId: string | null;
  hoveredTargetId: string | null;
  enemyAttackCursor: number;
  pendingEnemyPlayCardId: string | null;
  pendingEvents: CombatEvent[];
  actionTags: BattleActionTag[];
  /** Up to 2 full 5-card archetypes activated by the player's 20-card deck (disabled in CHAOS_REVERSAL) */
  activeArchetypes: DeckArchetype[];
  /** Primary active archetype (activeArchetypes[0] ?? null) */
  activeArchetype: DeckArchetype | null;
  /** True once EDGE_CACHE's first-deployed-node +3 shield bonus has fired this match */
  edgeCacheFirstShieldUsed: boolean;
  /** True once ASYNC_PEAK's first-strategy-card extra draw has fired this player turn */
  asyncPeakSpellDrawUsedThisTurn: boolean;
  /** True once CLOUD_NATIVE's first cost>=4 minion +1 Budget refund has fired this player turn */
  cloudNativeRefundUsedThisTurn: boolean;
  /** True once MULTI_DC_HA's emergency +10 SLA / +3 shields rescue has fired this match */
  multiDcRescueUsed: boolean;
  /** Number of cards played by the player in the current turn */
  cardsPlayedThisTurn: number;
  /** True once EDGE_CACHE first-hit mitigation (-2) has triggered during the current enemy turn */
  zeroDbMitigatedThisTurn: boolean;
  /** Legacy turn flag kept for state resets */
  eventDrivenTriggeredThisTurn: boolean;
  /** Legacy counter kept for state resets */
  resilienceTriggersThisTurn: number;
  /** Legacy flag kept for state resets */
  hasEventDrivenCard: boolean;
  /** Per-match telemetry for evaluating Hidden Achievements */
  matchStats: MatchStats;
  /** Active non-minion hard incidents (network_partition, thundering_herd), max 1 per templateId */
  activeHardIncidents: ActiveHardIncident[];
  /** Limits Manual Hotfix fallback to once per player turn */
  manualHotfixUsedThisTurn: boolean;
  /** Count of soft/hard problem counters triggered by the player this match */
  countersTriggeredCount: number;
  /** Cumulative damage taken per ProblemTag for post-match RCA hints */
  topThreatTagsTaken: Record<ProblemTag, number>;
  /** Turn-by-turn combat history rendered in the left HistoryBar */
  battleLog: BattleLogEntry[];
  nextId: number;
}
