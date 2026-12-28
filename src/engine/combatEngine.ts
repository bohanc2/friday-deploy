import { evaluateDeckArchetypes } from '../data/archetypes';
import { BOSS_CATALOG } from '../data/bosses';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
} from '../data/cards';
import { STAGE_SPEC_DECISIONS, SYNERGY_DEFS } from '../data/learning';
import {
  ENDLESS_STARTER_DECK,
  buildEndlessBossForWave,
  getAvailabilityInfo,
  pickEndlessRewards,
} from '../data/endless';
import {
  DAILY_DEFAULT_DECK,
  getDailyChallenge,
  getTodayDateString,
} from '../data/daily';
import {
  CHAOS_REVERSAL_CONFIGS,
  isChaosEligibleStage,
} from '../data/chaosReversal';
import {
  createEmptyThreatTagStats,
  findMatchingProblemTags,
  getCardSolvesReason,
  getCardSolvesTags,
  getCardThreatTags,
  isHardIncidentCard,
} from '../data/problemTags';
import {
  addThreatDamage,
  canUseManualHotfix,
  evaluateUnitCounter,
  upsertHardIncident,
} from './problemCounters';
import {
  computeArchitectureChain,
  computeArchitectTargetSlot,
  getEnemyChainAttackInfo,
  getUnitArchTier,
  getUnitChainAttackInfo,
} from './architectureChain';
import {
  createEmptyBoard,
  findFirstEmptySlot,
  findSlotByUnitId,
  findUnitById,
  getLiveUnits,
  isValidEmptySlot,
  normalizeBoard,
} from './boardSlots';
import {
  BattleActionTag,
  BattleLogEntry,
  BoardSlot,
  BoardUnit,
  CardDef,
  CardInstance,
  CombatEvent,
  CombatPreview,
  DeckArchetype,
  GAME_CONFIG,
  GameState,
  RelicId,
  StageNumber,
} from '../types/game';

function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeCardInstance(
  catalog: Record<string, CardDef>,
  templateId: string,
  idNum: number
): CardInstance {
  const def = catalog[templateId];
  if (!def) {
    throw new Error(`Unknown card templateId: ${templateId}`);
  }
  return { ...def, instanceId: `card_${idNum}` };
}

function addTag(tags: BattleActionTag[], tag: BattleActionTag): BattleActionTag[] {
  return tags.includes(tag) ? tags : [...tags, tag];
}

function appendLog(
  log: BattleLogEntry[],
  entry: Omit<BattleLogEntry, 'id'>,
  nextIdRef: { value: number }
): BattleLogEntry[] {
  const next = [...log, { ...entry, id: `log_${nextIdRef.value++}` }];
  return next.length > 60 ? next.slice(next.length - 60) : next;
}

function appendSystemLogs(
  log: BattleLogEntry[],
  turn: number,
  events: CombatEvent[],
  nextIdRef: { value: number }
): BattleLogEntry[] {
  let nextLog = log;
  for (const evt of events) {
    if (evt.type === 'SYNERGY_TRIGGERED' && evt.text) {
      nextLog = appendLog(
        nextLog,
        {
          turn,
          actor: 'SYSTEM',
          actionType: 'COMBO',
          sourceName: evt.text,
          resultText: evt.text,
        },
        nextIdRef
      );
    } else if (evt.type === 'ARCHETYPE_RESONANCE' && evt.text) {
      nextLog = appendLog(
        nextLog,
        {
          turn,
          actor: 'SYSTEM',
          actionType: 'COMBO',
          sourceName: '流派共鳴',
          resultText: evt.text,
        },
        nextIdRef
      );
    } else if (evt.type === 'CIRCUIT_BREAKER') {
      nextLog = appendLog(
        nextLog,
        {
          turn,
          actor: 'SYSTEM',
          actionType: 'CIRCUIT_BREAKER',
          sourceName: '熔斷保護',
          targetName: 'SLA (<30)',
          resultText: '抽 2 牌 +2 金幣',
        },
        nextIdRef
      );
    } else if (evt.type === 'FATIGUE_DAMAGE') {
      const isBoss = evt.targetId === 'BOSS';
      nextLog = appendLog(
        nextLog,
        {
          turn,
          actor: isBoss ? 'BOSS' : 'PLAYER',
          actionType: 'FATIGUE',
          sourceName: isBoss ? '敵方牌庫耗盡' : '我方牌庫耗盡',
          targetName: isBoss ? 'Boss HP' : 'SLA',
          resultText: isBoss ? `Boss -${evt.value ?? 0} HP` : `SLA -${evt.value ?? 0}`,
        },
        nextIdRef
      );
    }
  }
  return nextLog;
}

function formatHitSummary(name: string, calc: SingleHitCalc): string {
  if (calc.shieldBreaks) return `${name} 破盾`;
  if (calc.reborns) return `${name} 多活復活`;
  if (calc.dies) return `${name} 陣亡`;
  if (calc.blocked) return `${name} 限流 ${calc.damageTaken}`;
  return `${name} -${calc.damageTaken}`;
}

function liveUnits(units: readonly BoardSlot[]): BoardUnit[] {
  return getLiveUnits(units);
}

export function hasBoardTemplate(units: readonly BoardSlot[], templateId: string): boolean {
  return units.some((u) => u && !u.isDying && u.templateId === templateId);
}

export function hasActiveComponent(
  board: readonly BoardSlot[],
  activeStrategies: string[],
  templateId: string
): boolean {
  return hasBoardTemplate(board, templateId) || activeStrategies.includes(templateId);
}

export function isSynergyActive(
  units: readonly BoardSlot[],
  synergyId: string,
  activeStrategies: string[] = []
): boolean {
  const def = SYNERGY_DEFS.find((s) => s.id === synergyId);
  if (!def) return false;
  return def.requiredTemplates.every((tpl) =>
    hasActiveComponent(units, activeStrategies, tpl)
  );
}

export function hasRelic(state: GameState, relicId: RelicId): boolean {
  return Boolean(state.endlessRun?.relics.includes(relicId));
}

export function getEffectiveCardCost(state: GameState, card: CardInstance): number {
  let cost = card.cost;
  if (state.activeSpec?.effects.turnManaDiscount) {
    cost -= state.activeSpec.effects.turnManaDiscount;
  }
  // Endless Relic: FinOps discount (-1 for cost >= 4)
  if (card.cost >= 4 && hasRelic(state, 'finops_discount')) {
    cost -= 1;
  }
  // Daily Modifier: Cloud Price Hike (+1 for cost >= 4)
  if (card.cost >= 4 && state.dailyChallenge?.modifier.id === 'CLOUD_PRICE_HIKE') {
    cost += 1;
  }
  // Combo 1: Nginx LB + Stateless Web -> Auto-Scaling cost -2
  if (
    card.templateId === 'auto_scaling' &&
    isSynergyActive(state.board, 'syn_stateless_autoscale')
  ) {
    cost -= 2;
  }
  return Math.max(0, cost);
}

function getEffectiveMaxManaCap(state: GameState): number {
  return state.activeSpec?.effects.maxManaCapOverride ?? GAME_CONFIG.MAX_MANA;
}

function drawCards(
  deck: CardInstance[],
  hand: CardInstance[],
  count: number
): { deck: CardInstance[]; hand: CardInstance[]; fatigueDraws: number } {
  const nextDeck = [...deck];
  const nextHand = [...hand];
  let fatigueDraws = 0;
  for (let i = 0; i < count; i++) {
    if (nextDeck.length === 0) {
      fatigueDraws++;
      continue;
    }
    const card = nextDeck.shift()!;
    if (nextHand.length < GAME_CONFIG.MAX_HAND_SIZE) {
      nextHand.push(card);
    }
  }
  return { deck: nextDeck, hand: nextHand, fatigueDraws };
}

function applyFatigue(
  currentHp: number,
  currentFatigueCount: number,
  fatigueDraws: number,
  target: 'PLAYER_SLA' | 'BOSS',
  events: CombatEvent[],
  phase: GameState['phase'],
  nextIdRef: { value: number },
  damageReduction = 0
): { hp: number; fatigueCount: number; totalDamage: number } {
  let hp = currentHp;
  let fatigueCount = currentFatigueCount;
  let totalDamage = 0;
  for (let i = 0; i < fatigueDraws; i++) {
    fatigueCount += 1;
    const rawDmg = fatigueCount * GAME_CONFIG.FATIGUE_STEP_DAMAGE;
    const dmg =
      target === 'PLAYER_SLA'
        ? Math.max(0, rawDmg - damageReduction)
        : rawDmg;
    totalDamage += dmg;
    hp = Math.max(0, hp - dmg);
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'FATIGUE_DAMAGE',
      targetId: target,
      value: dmg,
      text:
        target === 'PLAYER_SLA'
          ? `牌庫耗盡！-${dmg} SLA`
          : `敵牌庫耗盡！-${dmg} HP`,
    });
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'SCREEN_SHAKE',
      targetId: target,
    });
  }
  return { hp, fatigueCount, totalDamage };
}

function cardToUnit(
  card: CardInstance,
  owner: 'PLAYER' | 'BOSS',
  state?: GameState
): BoardUnit {
  const eff = owner === 'PLAYER' ? state?.activeSpec?.effects : undefined;
  const enemyEff = owner === 'BOSS' ? state?.activeSpec?.effects : undefined;

  const shardedAtkBonus =
    owner === 'PLAYER' && state?.activeArchetypes?.includes('SHARDED_STORAGE')
      ? 1
      : 0;
  const multiDcShieldBonus =
    owner === 'PLAYER' && state?.activeArchetypes?.includes('MULTI_DC_HA')
      ? 1
      : 0;
  const atkDelta =
    (eff?.playerAtkDelta ?? 0) +
    (enemyEff?.enemyAtkDelta ?? 0) +
    shardedAtkBonus +
    (owner === 'BOSS' && state?.slaPledgeBossBuffed ? 1 : 0);
  const seniorDbaBonus =
    owner === 'PLAYER' &&
    card.category === 'DATABASE' &&
    state &&
    hasRelic(state, 'senior_dba')
      ? 2
      : 0;
  const defDelta = (eff?.playerDefDelta ?? 0) + seniorDbaBonus;

  const finalAtk = Math.max(1, card.atk + atkDelta);
  const finalDef = Math.max(1, card.def + defDelta);

  const hasKeywordShield = card.keyword === 'Shield';
  const relicShield = owner === 'PLAYER' && state && hasRelic(state, 'cdn_edge_shield');
  const grantShield = Boolean(eff?.grantShieldOnDeploy) || Boolean(relicShield);
  const baseShield =
    hasKeywordShield || grantShield ? (eff?.doubleCacheShield ? 2 : 1) : 0;
  const maxShield = baseShield + multiDcShieldBonus;

  return {
    instanceId: card.instanceId,
    templateId: card.templateId,
    name: card.name,
    owner,
    cost: card.cost,
    baseAtk: finalAtk,
    baseDef: finalDef,
    atk: finalAtk,
    def: finalDef,
    maxDef: finalDef,
    keyword: card.keyword,
    shortHint: card.shortHint,
    shield: maxShield,
    maxShield,
    rebornUsed: false,
    hotfixed: false,
    canAttack: false,
    attacksLeft: 0,
    silencedTurns: 0,
    hasAutoScaling: Boolean(card.hasAutoScaling),
    isDying: false,
    solvesTags: card.solvesTags
      ? [...card.solvesTags]
      : owner === 'PLAYER'
        ? getCardSolvesTags(card.templateId)
        : undefined,
    solvesReason: card.solvesReason
      ? { ...card.solvesReason }
      : owner === 'PLAYER'
        ? getCardSolvesReason(card.templateId)
        : undefined,
    threatTags: card.threatTags
      ? [...card.threatTags]
      : owner === 'BOSS'
        ? getCardThreatTags(card.templateId)
        : undefined,
    hardCounterRequired:
      card.hardCounterRequired ?? (owner === 'BOSS' ? isHardIncidentCard(card.templateId) : false),
  };
}

interface SingleHitCalc {
  damageTaken: number;
  afterDef: number;
  dies: boolean;
  reborns: boolean;
  shieldBreaks: boolean;
  blocked: boolean;
}

function computeSingleHit(unit: BoardUnit, rawDamage: number): SingleHitCalc {
  if (rawDamage <= 0) {
    return {
      damageTaken: 0,
      afterDef: unit.def,
      dies: false,
      reborns: false,
      shieldBreaks: false,
      blocked: false,
    };
  }
  if (unit.shield > 0) {
    return {
      damageTaken: 0,
      afterDef: unit.def,
      dies: false,
      reborns: false,
      shieldBreaks: true,
      blocked: false,
    };
  }
  let dmg = rawDamage;
  let blocked = false;
  if (unit.keyword === 'Block' && dmg > GAME_CONFIG.BLOCK_DAMAGE_CAP) {
    dmg = GAME_CONFIG.BLOCK_DAMAGE_CAP;
    blocked = true;
  }
  const rawAfter = unit.def - dmg;
  if (rawAfter <= 0) {
    if (unit.keyword === 'Reborn' && !unit.rebornUsed) {
      return {
        damageTaken: dmg,
        afterDef: 1,
        dies: false,
        reborns: true,
        shieldBreaks: false,
        blocked,
      };
    }
    return {
      damageTaken: dmg,
      afterDef: 0,
      dies: true,
      reborns: false,
      shieldBreaks: false,
      blocked,
    };
  }
  return {
    damageTaken: dmg,
    afterDef: rawAfter,
    dies: false,
    reborns: false,
    shieldBreaks: false,
    blocked,
  };
}

/**
 * Delayed death removal: marks lethal hits as `isDying: true` and `def: 0`
 * so the UI can play the 280ms shatter/fade animation before purgeDeadUnits() splices them out!
 */
function applyHitCalc(
  unit: BoardUnit,
  calc: SingleHitCalc,
  events: CombatEvent[],
  tags: BattleActionTag[],
  phase: GameState['phase'],
  nextIdRef: { value: number }
): { unit: BoardUnit; rebornTriggered: boolean; tags: BattleActionTag[] } {
  let nextTags = tags;
  if (calc.shieldBreaks) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'CACHE_HIT',
      targetId: unit.instanceId,
      text: 'Cache Hit!',
    });
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'SHIELD_SHATTER',
      targetId: unit.instanceId,
    });
    if (unit.owner === 'PLAYER') {
      nextTags = addTag(nextTags, 'SHIELD_CACHE_HIT');
    }
    return {
      unit: { ...unit, shield: Math.max(0, unit.shield - 1) },
      rebornTriggered: false,
      tags: nextTags,
    };
  }

  if (calc.blocked) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'UNIT_BLOCKED',
      targetId: unit.instanceId,
      value: calc.damageTaken,
      text: `限流 ${calc.damageTaken}`,
    });
    if (unit.owner === 'PLAYER') {
      nextTags = addTag(nextTags, 'BLOCK_CAPPED');
    }
  }

  if (calc.damageTaken > 0) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'UNIT_DAMAGED',
      targetId: unit.instanceId,
      value: calc.damageTaken,
      text: `-${calc.damageTaken}`,
    });
  }

  if (calc.reborns) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'UNIT_REBORN',
      targetId: unit.instanceId,
      text: '多活復活!',
    });
    if (unit.owner === 'PLAYER') {
      nextTags = addTag(nextTags, 'REBORN_SAVED');
    }
    return {
      unit: { ...unit, def: 1, rebornUsed: true, isDying: false },
      rebornTriggered: true,
      tags: nextTags,
    };
  }

  if (calc.dies) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'UNIT_DESTROYED',
      targetId: unit.instanceId,
    });
    return {
      unit: { ...unit, def: 0, isDying: true, canAttack: false, attacksLeft: 0 },
      rebornTriggered: false,
      tags: nextTags,
    };
  }

  return {
    unit: { ...unit, def: calc.afterDef },
    rebornTriggered: false,
    tags: nextTags,
  };
}

/**
 * Removes all units marked `isDying: true` after their 280ms shatter/fade animation finishes.
 */
function applyMultiDcRescue(
  sla: number,
  maxSla: number,
  board: BoardSlot[],
  activeArchetypes: readonly DeckArchetype[],
  alreadyUsed: boolean,
  events: CombatEvent[],
  phase: GameState['phase'],
  nextIdRef: { value: number }
): { sla: number; board: BoardSlot[]; used: boolean } {
  if (
    alreadyUsed ||
    sla <= 0 ||
    sla >= GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD ||
    !activeArchetypes.includes('MULTI_DC_HA')
  ) {
    return { sla, board, used: alreadyUsed };
  }
  const healedSla = Math.min(maxSla, sla + 10);
  const shieldedBoard: BoardSlot[] = normalizeBoard(board).map((u) => {
    if (!u || u.isDying) return u;
    const nextShield = u.shield + 3;
    return {
      ...u,
      shield: nextShield,
      maxShield: Math.max(u.maxShield, nextShield),
    };
  });
  events.push({
    id: `evt_${nextIdRef.value++}`,
    phase,
    type: 'ARCHETYPE_RESONANCE',
    targetId: 'PLAYER_SLA',
    text: '流派! 高可用多活 +10 SLA / 全場 +3 護盾',
  });
  return {
    sla: healedSla,
    board: shieldedBoard,
    used: true,
  };
}

export function purgeDeadUnits(state: GameState): GameState {
  const hasDeadPlayer = state.board.some((u) => Boolean(u?.isDying));
  const hasDeadBoss = state.boss.board.some((u) => Boolean(u?.isDying));
  if (!hasDeadPlayer && !hasDeadBoss) return state;

  // Replace dying units with null IN PLACE — never compress or shift neighboring slots!
  const nextBoard: BoardSlot[] = normalizeBoard(state.board).map((u) =>
    u && u.isDying ? null : u
  );
  const nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board).map((u) =>
    u && u.isDying ? null : u
  );
  return {
    ...state,
    board: nextBoard,
    boss: {
      ...state.boss,
      board: nextBossBoard,
    },
    resolutionStep: state.resolutionStep + 1,
  };
}

export function hasDyingUnits(state: GameState): boolean {
  return (
    state.board.some((u) => Boolean(u?.isDying)) ||
    state.boss.board.some((u) => Boolean(u?.isDying))
  );
}

function recordSlaBreachIfNeeded(
  state: Pick<
    GameState,
    'slaPledgeSigned' | 'slaDamagedThisTurn' | 'slaCleanTurnsStreak' | 'slaPenaltyPending'
  >,
  prevSla: number,
  nextSla: number,
  events: CombatEvent[],
  phase: GameState['phase'],
  nextIdRef: { value: number }
): {
  slaDamagedThisTurn: boolean;
  slaCleanTurnsStreak: number;
  slaPenaltyPending: boolean;
} {
  if (!state.slaPledgeSigned || nextSla >= prevSla) {
    return {
      slaDamagedThisTurn: state.slaDamagedThisTurn,
      slaCleanTurnsStreak: state.slaCleanTurnsStreak,
      slaPenaltyPending: state.slaPenaltyPending,
    };
  }
  if (!state.slaDamagedThisTurn) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'SLA_CONTRACT_PENALTY',
      targetId: 'PLAYER_SLA',
      text: '⚠️ SLA 違約罰款：下回合 Budget -1',
    });
  }
  return {
    slaDamagedThisTurn: true,
    slaCleanTurnsStreak: 0,
    slaPenaltyPending: true,
  };
}

function checkCircuitBreaker(
  state: {
    sla: number;
    circuitBreakerTriggered: boolean;
    slaPledgeSigned?: boolean;
    deck: CardInstance[];
    hand: CardInstance[];
    fatigueCount: number;
    pendingBonusMana: number;
    actionTags: BattleActionTag[];
  },
  events: CombatEvent[],
  phase: GameState['phase'],
  nextIdRef: { value: number }
) {
  if (
    state.sla > 0 &&
    state.sla < GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD &&
    !state.circuitBreakerTriggered &&
    !state.slaPledgeSigned
  ) {
    const drawn = drawCards(
      state.deck,
      state.hand,
      GAME_CONFIG.CIRCUIT_BREAKER_DRAW
    );
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase,
      type: 'CIRCUIT_BREAKER',
      targetId: 'PLAYER_SLA',
      text: '熔斷保護！抽2牌 +2金幣',
    });
    const fat = applyFatigue(
      state.sla,
      state.fatigueCount,
      drawn.fatigueDraws,
      'PLAYER_SLA',
      events,
      phase,
      nextIdRef
    );
    return {
      sla: fat.hp,
      fatigueCount: fat.fatigueCount,
      circuitBreakerTriggered: true,
      deck: drawn.deck,
      hand: drawn.hand,
      pendingBonusMana: state.pendingBonusMana + GAME_CONFIG.CIRCUIT_BREAKER_MANA,
      actionTags: addTag(state.actionTags, 'CIRCUIT_BREAKER_COMEBACK'),
    };
  }
  return {
    sla: state.sla,
    fatigueCount: state.fatigueCount,
    circuitBreakerTriggered: state.circuitBreakerTriggered,
    deck: state.deck,
    hand: state.hand,
    pendingBonusMana: state.pendingBonusMana,
    actionTags: state.actionTags,
  };
}

const TEMPLATE_ACTION_TAG: Record<string, BattleActionTag> = {
  cdn: 'STAGE1_CDN_CACHE',
  redis: 'STAGE1_CDN_CACHE',
  nginx_lb: 'STAGE1_LB_TAUNT',
  read_replica: 'STAGE1_REPLICA_DEBT',
  qps_calculator: 'STAGE2_QPS_ESTIMATE',
  api_contract: 'STAGE3_FRAMEWORK',
  sla_monitor: 'STAGE3_FRAMEWORK',
  sliding_window_log: 'STAGE4_SLIDING_WINDOW_EDGE',
  token_bucket: 'STAGE4_TOKEN_BUCKET_BURST',
  api_gateway: 'STAGE4_API_GATEWAY',
  consistent_hashing: 'STAGE5_CONSISTENT_HASH_REBORN',
  virtual_nodes: 'STAGE5_VIRTUAL_NODES_TAUNT',
  quorum_consensus: 'STAGE6_QUORUM_SHIELD',
  snowflake_id: 'STAGE7_SNOWFLAKE_ID',
  base62_encoder: 'STAGE8_BASE62_SHORTENER',
  bloom_filter: 'STAGE9_BLOOM_FILTER',
  dlq_retry: 'STAGE10_NOTIFICATION_QUEUE',
  fanout_write: 'STAGE11_FANOUT_HYBRID',
  fanout_read: 'STAGE11_FANOUT_HYBRID',
  websocket_gw: 'STAGE12_WEBSOCKET_HEARTBEAT',
  heartbeat_mgr: 'STAGE12_WEBSOCKET_HEARTBEAT',
  trie_tree: 'STAGE13_TRIE_AUTOCOMPLETE',
  topk_cache: 'STAGE13_TRIE_AUTOCOMPLETE',
  dag_transcoder: 'STAGE14_DAG_TRANSCODER',
  block_server: 'STAGE15_DELTA_SYNC',
  delta_sync: 'STAGE15_DELTA_SYNC',
};

export function createInitialState(
  stage: StageNumber = 1,
  seed: number = Date.now(),
  skipBriefing: boolean = false,
  customDeckIds?: string[]
): GameState {
  const rng = createRng(seed);
  let nextId = 1;

  const isCustomValid =
    Array.isArray(customDeckIds) &&
    customDeckIds.length === GAME_CONFIG.DECK_SIZE &&
    customDeckIds.every((id) => Boolean(PLAYER_CARD_CATALOG[id]));
  const playerTplIds = isCustomValid
    ? customDeckIds!
    : (PLAYER_DECK_BY_STAGE[stage] ?? PLAYER_DECK_BY_STAGE[1]);
  const initialActiveArchetypes = evaluateDeckArchetypes(
    playerTplIds,
    'CAMPAIGN'
  ).activeIds;
  const rawPlayerDeck = playerTplIds.map((tplId) =>
    makeCardInstance(PLAYER_CARD_CATALOG, tplId, nextId++)
  );
  const shuffledPlayerDeck = shuffle(rawPlayerDeck, rng);
  const pDraw = drawCards(shuffledPlayerDeck, [], GAME_CONFIG.INITIAL_HAND_SIZE);

  const bossDef = BOSS_CATALOG[stage] ?? BOSS_CATALOG[1];
  const rawBossDeck = bossDef.deckTemplateIds.map((tplId) =>
    makeCardInstance(BOSS_CARD_CATALOG, tplId, nextId++)
  );
  const shuffledBossDeck = shuffle(rawBossDeck, rng);
  const bDraw = drawCards(shuffledBossDeck, [], GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);

  return {
    mode: 'CAMPAIGN',
    stage,
    screen: skipBriefing ? 'COMBAT' : 'BRIEFING',
    archChainEnabled: true,
    endlessRun: null,
    dailyChallenge: null,
    turn: 1,
    phase: 'PLAYER_TURN',
    result: null,
    resolutionStep: 0,
    activeSpec: null,
    partitionLockActive: false,
    revealedEnemyCardId: null,
    triggeredSynergies: [],
    activeStrategies: [],
    slaPledgeSigned: false,
    slaPledgeBossBuffed: false,
    slaCleanTurnsStreak: 0,
    slaDamagedThisTurn: false,
    slaContractRewardsCount: 0,
    slaPenaltyPending: false,
    sla: GAME_CONFIG.INITIAL_SLA,
    maxSla: GAME_CONFIG.MAX_SLA,
    circuitBreakerTriggered: false,
    mana: GAME_CONFIG.INITIAL_MANA,
    maxMana: GAME_CONFIG.INITIAL_MANA,
    pendingBonusMana: 0,
    unspentManaLastTurn: 0,
    hotfixPoints: GAME_CONFIG.INITIAL_HOTFIX_POINTS,
    scaleUpUsedThisTurn: false,
    deck: pDraw.deck,
    hand: pDraw.hand,
    board: createEmptyBoard(),
    fatigueCount: 0,
    boss: {
      id: bossDef.id,
      stage: bossDef.stage,
      archetype: bossDef.archetype,
      chapter: bossDef.chapter,
      name: bossDef.name,
      title: bossDef.title,
      hp: bossDef.maxHp,
      maxHp: bossDef.maxHp,
      mana: 1,
      maxMana: 1,
      deck: bDraw.deck,
      hand: bDraw.hand,
      board: createEmptyBoard(),
      revealedCard: null,
      playsThisTurn: 0,
      signatureThreat: bossDef.signatureThreat,
      fatigueCount: 0,
      avatarUrl: bossDef.avatarUrl,
      taunts: bossDef.taunts,
    },
    selectedHandCardId: null,
    selectedAttackerId: null,
    hoveredTargetId: null,
    enemyAttackCursor: 0,
    pendingEnemyPlayCardId: null,
    pendingEvents: [],
    actionTags: [],
    activeArchetypes: initialActiveArchetypes,
    activeArchetype: initialActiveArchetypes[0] ?? null,
    edgeCacheFirstShieldUsed: false,
    asyncPeakSpellDrawUsedThisTurn: false,
    cloudNativeRefundUsedThisTurn: false,
    multiDcRescueUsed: false,
    cardsPlayedThisTurn: 0,
    zeroDbMitigatedThisTurn: false,
    eventDrivenTriggeredThisTurn: false,
    resilienceTriggersThisTurn: 0,
    hasEventDrivenCard: false,
    matchStats: {
      maxPlayerBoardCount: 0,
      usedScaleUp: false,
      debtDamageTaken: 0,
      autoScaleTriggers: 0,
      hadMemcacheTriad: false,
      survivedNodeRehashWithRing: false,
      defeatedCelebrityWithHybrid: false,
      survivedThunderingHerd: false,
      blockedEdgeSpikeDualLimit: false,
      totalBudgetSpent: 0,
      maxChainLength: 0,
      bestChainNames: [],
    },
    activeHardIncidents: [],
    manualHotfixUsedThisTurn: false,
    countersTriggeredCount: 0,
    topThreatTagsTaken: createEmptyThreatTagStats(),
    battleLog: [],
    nextId,
  };
}

export function openSpecSelect(state: GameState): GameState {
  if (state.screen !== 'BRIEFING') return state;
  return { ...state, screen: 'SPEC_SELECT' };
}

/**
 * Applies Step-1 Requirement Clarification trade-off and immediately enters COMBAT.
 */
export function applySpecDecision(state: GameState, optionId: string): GameState {
  const decision = STAGE_SPEC_DECISIONS[state.stage];
  const chosen = decision?.options.find((o) => o.id === optionId);
  if (!chosen) return { ...state, screen: 'COMBAT' };

  const eff = chosen.effects;
  let nextId = state.nextId;
  const nextHand = [...state.hand];
  if (eff.bonusStartCardId && nextHand.length < GAME_CONFIG.MAX_HAND_SIZE) {
    nextHand.push(
      makeCardInstance(PLAYER_CARD_CATALOG, eff.bonusStartCardId, nextId++)
    );
  }

  const nextSla = state.sla + (eff.slaBonus ?? 0);
  const nextMaxMana = Math.max(1, state.maxMana + (eff.turn1ManaDelta ?? 0));
  const revealedEnemyCardId =
    eff.revealEnemyCard && state.boss.hand.length > 0
      ? state.boss.hand[0].instanceId
      : null;

  return {
    ...state,
    screen: 'COMBAT',
    activeSpec: chosen,
    hand: nextHand,
    sla: nextSla,
    maxSla: Math.max(state.maxSla, nextSla),
    mana: nextMaxMana,
    maxMana: nextMaxMana,
    revealedEnemyCardId,
    nextId,
  };
}

export function startStageCombat(state: GameState): GameState {
  if (state.screen !== 'BRIEFING' && state.screen !== 'SPEC_SELECT') return state;
  return { ...state, screen: 'COMBAT' };
}

export function canPlayCard(state: GameState, cardInstanceId: string): boolean {
  if (
    state.screen !== 'COMBAT' ||
    state.phase !== 'PLAYER_TURN' ||
    state.result !== null ||
    state.partitionLockActive ||
    hasDyingUnits(state)
  ) {
    return false;
  }
  const card = state.hand.find((c) => c.instanceId === cardInstanceId);
  if (!card) return false;
  const cost = getEffectiveCardCost(state, card);
  if (state.mana < cost) return false;
  if (
    card.kind === 'MINION' &&
    liveUnits(state.board).length >= GAME_CONFIG.MAX_BOARD_SIZE
  ) {
    return false;
  }
  return true;
}

export function playCard(
  state: GameState,
  cardInstanceId: string,
  targetSlot?: number
): GameState {
  if (!canPlayCard(state, cardInstanceId)) return state;

  const idx = state.hand.findIndex((c) => c.instanceId === cardInstanceId);
  const card = state.hand[idx];
  const paidCost = getEffectiveCardCost(state, card);
  const nextHand = state.hand.filter((_, i) => i !== idx);
  let nextDeck = state.deck;
  let finalHand = nextHand;
  let nextBoard: BoardSlot[] = normalizeBoard(state.board);
  let nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board);
  let nextSla = state.sla;
  let nextFatigueCount = state.fatigueCount;
  let nextTags = state.actionTags;
  let nextTriggered = [...state.triggeredSynergies];
  let nextActiveStrategies = [...state.activeStrategies];
  const nextIdRef = { value: state.nextId };
  const events: CombatEvent[] = [];
  let chaosSpellBossDmg = 0;
  let nextEdgeFirstShieldUsed = state.edgeCacheFirstShieldUsed;
  let nextAsyncSpellDrawUsed = state.asyncPeakSpellDrawUsedThisTurn;
  let nextCloudRefundUsed = state.cloudNativeRefundUsedThisTurn;
  let cloudNativeRefundMana = 0;
  let nextActiveHardIncidents = [...state.activeHardIncidents];
  let nextCountersTriggered = state.countersTriggeredCount;
  let nextPartitionLock = state.partitionLockActive;
  let counterBonusMana = 0;

  const mappedTag = TEMPLATE_ACTION_TAG[card.templateId];
  if (mappedTag) nextTags = addTag(nextTags, mappedTag);

  if (card.kind === 'MINION') {
    const slot =
      typeof targetSlot === 'number' ? targetSlot : findFirstEmptySlot(nextBoard);
    if (!isValidEmptySlot(nextBoard, slot)) return state;

    const unit = cardToUnit(card, 'PLAYER', state);
    if (
      state.activeArchetypes.includes('EDGE_CACHE') &&
      !nextEdgeFirstShieldUsed
    ) {
      unit.shield += 3;
      unit.maxShield = Math.max(unit.maxShield, unit.shield);
      nextEdgeFirstShieldUsed = true;
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'ARCHETYPE_RESONANCE',
        targetId: unit.instanceId,
        text: '流派! 邊緣快取首部署 +3 護盾',
      });
    }
    if (
      state.activeArchetypes.includes('CLOUD_NATIVE') &&
      !nextCloudRefundUsed &&
      card.cost >= 4
    ) {
      cloudNativeRefundMana = 1;
      nextCloudRefundUsed = true;
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'ARCHETYPE_RESONANCE',
        targetId: unit.instanceId,
        text: '流派! 雲原生高費返還 +1 Budget',
      });
    }
    nextBoard[slot] = unit;
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'CARD_DEPLOYED',
      targetId: unit.instanceId,
      text: card.name,
    });

    // Trophy Lab Legendary: Envoy Proxy grants cache shield to adjacent occupied slots!
    if (card.templateId === 'envoy_proxy') {
      const defaultShieldMax = state.activeSpec?.effects.doubleCacheShield ? 2 : 1;
      [slot - 1, slot + 1].forEach((nIdx) => {
        const neighbor = nIdx >= 0 && nIdx < nextBoard.length ? nextBoard[nIdx] : null;
        if (neighbor && !neighbor.isDying) {
          const nextMax = Math.max(neighbor.maxShield, defaultShieldMax);
          nextBoard[nIdx] = { ...neighbor, maxShield: nextMax, shield: nextMax };
          events.push({
            id: `evt_${nextIdRef.value++}`,
            phase: 'PLAYER_TURN',
            type: 'AUTO_SCALING_BUFF',
            targetId: neighbor.instanceId,
            text: 'Sidecar 護盾!',
          });
        }
      });
    }

    // Combo 8: Base62 + Redis -> Base62 gets +1/+2
    if (
      card.templateId === 'base62_encoder' &&
      hasBoardTemplate(nextBoard, 'redis')
    ) {
      const base = nextBoard[slot];
      if (base) {
        nextBoard[slot] = {
          ...base,
          atk: base.atk + 1,
          def: base.def + 2,
          maxDef: base.maxDef + 2,
        };
      }
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'SYNERGY_TRIGGERED',
        targetId: unit.instanceId,
        text: 'Combo! 極速短網址 +1/+2',
      });
    }

    // Combo 3: Fanout-on-Write + Fanout-on-Read -> Hybrid mode +1/+1 to all!
    if (
      isSynergyActive(nextBoard, 'syn_hybrid_fanout', nextActiveStrategies) &&
      !nextTriggered.includes('syn_hybrid_fanout')
    ) {
      nextTriggered.push('syn_hybrid_fanout');
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying
          ? u
          : { ...u, atk: u.atk + 1, def: u.def + 1, maxDef: u.maxDef + 1 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'SYNERGY_TRIGGERED',
        targetId: unit.instanceId,
        text: 'Combo! 混合扇出全體 +1/+1',
      });
    }

    // Announce newly completed combos once
    for (const syn of SYNERGY_DEFS) {
      if (
        syn.id !== 'syn_hybrid_fanout' &&
        isSynergyActive(nextBoard, syn.id, nextActiveStrategies) &&
        !nextTriggered.includes(syn.id)
      ) {
        nextTriggered.push(syn.id);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'SYNERGY_TRIGGERED',
          targetId: unit.instanceId,
          text: `Combo! ${syn.name}`,
        });
      }
    }

    const curLiveCount = liveUnits(nextBoard).length;
    const hadTriad =
      state.matchStats.hadMemcacheTriad ||
      (hasBoardTemplate(nextBoard, 'nginx_lb') &&
        hasBoardTemplate(nextBoard, 'redis') &&
        hasBoardTemplate(nextBoard, 'cdn'));
    const curChain = computeArchitectureChain(nextBoard);
    const nextBestChain =
      curChain.length > state.matchStats.bestChainNames.length
        ? curChain.nodes.map((n) => ({
            templateId: n.templateId,
            name: n.name,
            tier: getUnitArchTier(n.templateId) ?? 3,
          }))
        : state.matchStats.bestChainNames;
    state = {
      ...state,
      matchStats: {
        ...state.matchStats,
        maxPlayerBoardCount: Math.max(state.matchStats.maxPlayerBoardCount, curLiveCount),
        hadMemcacheTriad: hadTriad,
        maxChainLength: Math.max(state.matchStats.maxChainLength, curChain.length),
        bestChainNames: nextBestChain,
      },
    };

    if (card.keyword === 'Buffer') {
      const drawn = drawCards(nextDeck, finalHand, 1);
      nextDeck = drawn.deck;
      finalHand = drawn.hand;
      nextTags = addTag(nextTags, 'BUFFER_TEMPO');
      if (drawn.fatigueDraws > 0) {
        const fat = applyFatigue(
          nextSla,
          nextFatigueCount,
          drawn.fatigueDraws,
          'PLAYER_SLA',
          events,
          'PLAYER_TURN',
          nextIdRef
        );
        nextSla = fat.hp;
        nextFatigueCount = fat.fatigueCount;
      }
    }
  } else if (card.spellEffect) {
    if (!nextActiveStrategies.includes(card.templateId)) {
      nextActiveStrategies.push(card.templateId);
    }
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SPELL_CAST',
      text: card.name,
    });
    const eff = card.spellEffect;
    const shieldMax = state.activeSpec?.effects.doubleCacheShield ? 2 : 1;

    const doDraw = (count: number) => {
      if (count <= 0) return;
      const drawn = drawCards(nextDeck, finalHand, count);
      nextDeck = drawn.deck;
      finalHand = drawn.hand;
      nextTags = addTag(nextTags, 'BUFFER_TEMPO');
      if (drawn.fatigueDraws > 0) {
        const fat = applyFatigue(
          nextSla,
          nextFatigueCount,
          drawn.fatigueDraws,
          'PLAYER_SLA',
          events,
          'PLAYER_TURN',
          nextIdRef
        );
        nextSla = fat.hp;
        nextFatigueCount = fat.fatigueCount;
      }
    };

    if (
      state.activeArchetypes.includes('ASYNC_PEAK') &&
      !nextAsyncSpellDrawUsed
    ) {
      nextAsyncSpellDrawUsed = true;
      doDraw(1);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'ARCHETYPE_RESONANCE',
        text: '流派! 非同步削峰策略抽 1 牌',
      });
    }

    if (eff.type === 'SCALE_OUT_BUFF') {
      const buff = eff.value;
      nextBoard = nextBoard.map((u) => {
        if (!u || u.isDying) return u;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `+${buff}/+${buff}`,
        });
        return { ...u, atk: u.atk + buff, def: u.def + buff, maxDef: u.maxDef + buff };
      });
    } else if (eff.type === 'BACKPRESSURE') {
      const dmg = eff.value;
      const atkDrop = eff.secondaryValue ?? 0;
      nextBossBoard = nextBossBoard.map((eUnit) => {
        if (!eUnit || eUnit.isDying) return eUnit;
        const calc = computeSingleHit(eUnit, dmg);
        const applied = applyHitCalc(
          eUnit,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        return {
          ...applied.unit,
          atk: applied.unit.isDying ? 0 : Math.max(1, applied.unit.atk - atkDrop),
        };
      });
    } else if (eff.type === 'GRANT_SHIELD_ALL') {
      const defBuff = eff.value;
      nextBoard = nextBoard.map((u) => {
        if (!u || u.isDying) return u;
        const newMaxShield = Math.max(u.maxShield, shieldMax);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `快取護盾 +0/+${defBuff}`,
        });
        return {
          ...u,
          def: u.def + defBuff,
          maxDef: u.maxDef + defBuff,
          maxShield: newMaxShield,
          shield: newMaxShield,
        };
      });
    } else if (eff.type === 'GRANT_SHIELD_AND_BUFF') {
      const atkBuff = eff.value;
      const defBuff = eff.secondaryValue ?? eff.value;
      nextBoard = nextBoard.map((u) => {
        if (!u || u.isDying) return u;
        const newMaxShield = Math.max(u.maxShield, shieldMax);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `護盾 +${atkBuff}/+${defBuff}`,
        });
        return {
          ...u,
          atk: u.atk + atkBuff,
          def: u.def + defBuff,
          maxDef: u.maxDef + defBuff,
          maxShield: newMaxShield,
          shield: newMaxShield,
        };
      });
    } else if (eff.type === 'CLEANSE_AND_HEAL_SLA') {
      const heal = eff.value;
      nextSla = Math.min(state.maxSla, nextSla + heal);
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying ? u : { ...u, silencedTurns: 0, canAttack: u.attacksLeft > 0 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'AUTO_SCALING_BUFF',
        targetId: 'PLAYER_SLA',
        text: `淨化 +${heal} SLA`,
      });
    } else if (eff.type === 'DRAW_AND_REDUCE_ENEMY_ATK') {
      const drawCount = eff.value;
      const atkDrop = eff.secondaryValue ?? 1;
      nextBossBoard = nextBossBoard.map((eUnit) =>
        !eUnit || eUnit.isDying ? eUnit : { ...eUnit, atk: Math.max(1, eUnit.atk - atkDrop) }
      );
      doDraw(drawCount);
    } else if (eff.type === 'SNIPE_HIGHEST_ENEMY') {
      const dmg = eff.value;
      const drawCount = eff.secondaryValue ?? 0;
      let targetIdx = -1;
      let maxAtk = -1;
      nextBossBoard.forEach((u, i) => {
        if (u && !u.isDying && u.atk > maxAtk) {
          maxAtk = u.atk;
          targetIdx = i;
        }
      });
      if (targetIdx >= 0 && nextBossBoard[targetIdx]) {
        const tgt = nextBossBoard[targetIdx]!;
        const calc = computeSingleHit(tgt, dmg);
        const applied = applyHitCalc(
          tgt,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        nextBossBoard[targetIdx] = applied.unit;
        if (
          state.stage === 11 &&
          applied.unit.templateId === 'celebrity_hotkey' &&
          Boolean(applied.unit.isDying) &&
          hasActiveComponent(nextBoard, nextActiveStrategies, 'fanout_write') &&
          hasActiveComponent(nextBoard, nextActiveStrategies, 'fanout_read')
        ) {
          state = {
            ...state,
            matchStats: { ...state.matchStats, defeatedCelebrityWithHybrid: true },
          };
        }
      }
      doDraw(drawCount);
    } else if (eff.type === 'LIMIT_ENEMY_DAMAGE') {
      const dmg = eff.value;
      const defBuff = eff.secondaryValue ?? 0;
      nextBossBoard = nextBossBoard.map((eUnit) => {
        if (!eUnit || eUnit.isDying) return eUnit;
        const calc = computeSingleHit(eUnit, dmg);
        const applied = applyHitCalc(
          eUnit,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        return applied.unit;
      });
      if (defBuff > 0) {
        nextBoard = nextBoard.map((u) =>
          !u || u.isDying
            ? u
            : { ...u, def: u.def + defBuff, maxDef: u.maxDef + defBuff }
        );
      }
    } else if (eff.type === 'BUFF_ALL_ATK_AND_DRAW') {
      const atkBuff = eff.value;
      const drawCount = eff.secondaryValue ?? 0;
      nextBoard = nextBoard.map((u) => {
        if (!u || u.isDying) return u;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `+${atkBuff}/+0`,
        });
        return { ...u, atk: u.atk + atkBuff };
      });
      doDraw(drawCount);
    } else if (eff.type === 'HEAL_SLA_AND_DRAW') {
      const heal = eff.value;
      const drawCount = eff.secondaryValue ?? 0;
      nextSla = Math.min(state.maxSla, nextSla + heal);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'AUTO_SCALING_BUFF',
        targetId: 'PLAYER_SLA',
        text: `+${heal} SLA`,
      });
      doDraw(drawCount);
    } else if (eff.type === 'DISPEL_AND_PIERCE') {
      // Trophy Lab Legendary: eBPF / Cilium strips all enemy ATK buffs & pierces shields!
      const pierceDmg = eff.value;
      nextBossBoard = nextBossBoard.map((eUnit) => {
        if (!eUnit || eUnit.isDying) return eUnit;
        const stripped = {
          ...eUnit,
          atk: Math.min(eUnit.atk, eUnit.baseAtk),
          shield: 0,
        };
        const calc = computeSingleHit(stripped, pierceDmg);
        const applied = applyHitCalc(
          stripped,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        return applied.unit;
      });
    } else if (eff.type === 'AOE_DAMAGE') {
      // Chaos Reversal: Player disaster AOE hits enemy Architect board
      const dmg = eff.value;
      nextBossBoard = nextBossBoard.map((eUnit) => {
        if (!eUnit || eUnit.isDying) return eUnit;
        const calc = computeSingleHit(eUnit, dmg);
        const applied = applyHitCalc(
          eUnit,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        return applied.unit;
      });
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'SCREEN_SHAKE',
      });
    } else if (eff.type === 'REHASH_SHUFFLE') {
      // Chaos Reversal: AOE damage + random fixed-5-slot swap (preserves null gaps, never compresses left!)
      const dmg = eff.value;
      nextBossBoard = nextBossBoard.map((eUnit) => {
        if (!eUnit || eUnit.isDying) return eUnit;
        const calc = computeSingleHit(eUnit, dmg);
        const applied = applyHitCalc(
          eUnit,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        return applied.unit;
      });
      nextBossBoard = rehashShuffleSlots(
        nextBossBoard,
        state.nextId + state.turn * 97 + (state.cardsPlayedThisTurn + 1) * 31
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'SCREEN_SHAKE',
      });
    } else if (eff.type === 'SINGLE_DAMAGE_AND_HERO') {
      // Chaos Reversal: DDoS Spike hits Taunt/highest-ATK enemy unit + direct Architect SLA damage
      const tauntIdx = nextBossBoard.findIndex(
        (u) => Boolean(u && !u.isDying && u.keyword === 'Taunt')
      );
      let targetIdx = tauntIdx;
      if (targetIdx === -1) {
        let maxAtk = -1;
        nextBossBoard.forEach((u, i) => {
          if (u && !u.isDying && u.atk > maxAtk) {
            maxAtk = u.atk;
            targetIdx = i;
          }
        });
      }
      if (targetIdx >= 0 && nextBossBoard[targetIdx]) {
        const tgt = nextBossBoard[targetIdx]!;
        const calc = computeSingleHit(tgt, eff.value);
        const applied = applyHitCalc(
          tgt,
          calc,
          events,
          nextTags,
          'PLAYER_TURN',
          nextIdRef
        );
        nextTags = applied.tags;
        nextBossBoard[targetIdx] = applied.unit;
      }
      const heroDmg = eff.secondaryValue ?? 0;
      if (heroDmg > 0) {
        chaosSpellBossDmg += heroDmg;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'BOSS_DAMAGE',
          targetId: 'BOSS',
          value: heroDmg,
          text: `-${heroDmg}`,
        });
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'SCREEN_SHAKE',
          targetId: 'BOSS',
        });
      }
    } else if (eff.type === 'NETWORK_PARTITION') {
      // Chaos Reversal: freeze/isolate highest-ATK living non-silenced Architect node (breaks chain!)
      let bestIdx = -1;
      for (let i = 0; i < nextBossBoard.length; i++) {
        const u = nextBossBoard[i];
        if (!u || u.isDying || u.templateId === 'google_spanner') continue;
        if (
          bestIdx === -1 ||
          (u.silencedTurns === 0 && (nextBossBoard[bestIdx]?.silencedTurns ?? 0) > 0) ||
          (u.silencedTurns === (nextBossBoard[bestIdx]?.silencedTurns ?? 0) &&
            u.atk > (nextBossBoard[bestIdx]?.atk ?? -1))
        ) {
          bestIdx = i;
        }
      }
      if (bestIdx >= 0 && nextBossBoard[bestIdx]) {
        const tgt = nextBossBoard[bestIdx]!;
        const freezeTurns = Math.max(2, eff.value);
        nextBossBoard[bestIdx] = {
          ...tgt,
          silencedTurns: freezeTurns,
          canAttack: false,
          attacksLeft: 0,
        };
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'UNIT_PARTITIONED',
          targetId: tgt.instanceId,
          text: '網路分區隔離!',
        });
      }
    }

    // Soft counter & hard incident resolution for player Strategy cards
    if (state.mode !== 'CHAOS_REVERSAL') {
      const cardSolves = card.solvesTags ?? getCardSolvesTags(card.templateId);
      if (cardSolves.length > 0) {
        let clearedAnyHard = false;
        let matchedAnyThreat = false;

        // 1) Clear matching active spell hard incidents (network_partition / thundering_herd)
        const remainingIncidents = [];
        for (const inc of nextActiveHardIncidents) {
          const hit = findMatchingProblemTags(cardSolves, inc.threatTags);
          if (hit.length > 0) {
            clearedAnyHard = true;
            matchedAnyThreat = true;
            nextCountersTriggered += 1;
            if (inc.templateId === 'network_partition') {
              nextPartitionLock = false;
              nextBoard = nextBoard.map((u) =>
                !u || u.isDying
                  ? u
                  : { ...u, silencedTurns: 0, canAttack: u.attacksLeft > 0 }
              );
              events.push({
                id: `evt_${nextIdRef.value++}`,
                phase: 'PLAYER_TURN',
                type: 'HARD_INCIDENT_CLEARED',
                text: 'Partition Cleared!',
              });
            } else if (inc.templateId === 'thundering_herd') {
              counterBonusMana += 1;
              nextBossBoard = nextBossBoard.map((u) =>
                !u || u.isDying ? u : { ...u, shield: 0 }
              );
              events.push({
                id: `evt_${nextIdRef.value++}`,
                phase: 'PLAYER_TURN',
                type: 'HARD_INCIDENT_CLEARED',
                text: 'Herd Shattered! +1 Budget',
              });
            }
          } else {
            remainingIncidents.push(inc);
          }
        }
        nextActiveHardIncidents = remainingIncidents;

        // 2) Clear matching hard minion incidents on enemy board (spider_trap / clock_skew)
        nextBossBoard = nextBossBoard.map((eUnit) => {
          if (!eUnit || eUnit.isDying || !eUnit.hardCounterRequired) return eUnit;
          const eThreats = eUnit.threatTags ?? getCardThreatTags(eUnit.templateId);
          if (findMatchingProblemTags(cardSolves, eThreats).length === 0) return eUnit;
          clearedAnyHard = true;
          matchedAnyThreat = true;
          nextCountersTriggered += 1;
          if (eUnit.templateId === 'spider_trap') {
            doDraw(1);
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'PLAYER_TURN',
              type: 'HARD_INCIDENT_CLEARED',
              targetId: eUnit.instanceId,
              text: 'Trap Cleared! +1 Draw',
            });
          } else if (eUnit.templateId === 'clock_skew') {
            nextBoard = nextBoard.map((u) =>
              !u || u.isDying ? u : { ...u, atk: Math.max(u.atk, u.baseAtk) }
            );
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'PLAYER_TURN',
              type: 'HARD_INCIDENT_CLEARED',
              targetId: eUnit.instanceId,
              text: 'Clock Synced!',
            });
          }
          return {
            ...eUnit,
            def: 0,
            shield: 0,
            isDying: true,
            canAttack: false,
            attacksLeft: 0,
          };
        });

        // 3) Check soft counter hit against any living enemy minion
        if (!matchedAnyThreat) {
          matchedAnyThreat = nextBossBoard.some((eUnit) => {
            if (!eUnit || eUnit.isDying) return false;
            const eThreats = eUnit.threatTags ?? getCardThreatTags(eUnit.templateId);
            return findMatchingProblemTags(cardSolves, eThreats).length > 0;
          });
        }

        if (matchedAnyThreat) {
          if (!clearedAnyHard) nextCountersTriggered += 1;
          let brokeShield = false;
          nextBossBoard = nextBossBoard.map((eUnit) => {
            if (brokeShield || !eUnit || eUnit.isDying || eUnit.shield <= 0) return eUnit;
            brokeShield = true;
            return { ...eUnit, shield: Math.max(0, eUnit.shield - 2) };
          });
          if (brokeShield) {
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'PLAYER_TURN',
              type: 'COUNTER_HIT',
              text: 'Counter! -2 Enemy Shield',
            });
          } else {
            nextSla = Math.min(state.maxSla, nextSla + 1);
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'PLAYER_TURN',
              type: 'COUNTER_HIT',
              targetId: 'PLAYER_SLA',
              text: 'Counter! +1 SLA',
            });
          }
        }
      }
    }

    // Combo 3: Hybrid Fanout announcement when playing Fanout-on-Write / Read Strategy
    if (
      isSynergyActive(nextBoard, 'syn_hybrid_fanout', nextActiveStrategies) &&
      !nextTriggered.includes('syn_hybrid_fanout')
    ) {
      nextTriggered.push('syn_hybrid_fanout');
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying
          ? u
          : { ...u, atk: u.atk + 1, def: u.def + 1, maxDef: u.maxDef + 1 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'SYNERGY_TRIGGERED',
        text: 'Combo! 混合扇出全體 +1/+1',
      });
    }

    // Announce newly completed Strategy synergies
    for (const syn of SYNERGY_DEFS) {
      if (
        syn.id !== 'syn_hybrid_fanout' &&
        isSynergyActive(nextBoard, syn.id, nextActiveStrategies) &&
        !nextTriggered.includes(syn.id)
      ) {
        nextTriggered.push(syn.id);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'SYNERGY_TRIGGERED',
          text: `Combo! ${syn.name}`,
        });
      }
    }
  }

  const nextCardsPlayed = state.cardsPlayedThisTurn + 1;
  const nextBossHpAfterPlay = Math.max(0, state.boss.hp - chaosSpellBossDmg);

  const multiDcAfterPlay = applyMultiDcRescue(
    nextSla,
    state.maxSla,
    nextBoard,
    state.activeArchetypes,
    state.multiDcRescueUsed,
    events,
    'PLAYER_TURN',
    nextIdRef
  );
  nextSla = multiDcAfterPlay.sla;
  nextBoard = multiDcAfterPlay.board;

  const cbAfterPlay = checkCircuitBreaker(
    {
      sla: nextSla,
      circuitBreakerTriggered: state.circuitBreakerTriggered,
      slaPledgeSigned: state.slaPledgeSigned,
      deck: nextDeck,
      hand: finalHand,
      fatigueCount: nextFatigueCount,
      pendingBonusMana: state.pendingBonusMana,
      actionTags: nextTags,
    },
    events,
    'PLAYER_TURN',
    nextIdRef
  );

  const nextLogBase = appendLog(
    state.battleLog,
    {
      turn: state.turn,
      actor: 'PLAYER',
      actionType: card.kind === 'SPELL' ? 'SPELL' : 'PLAY_CARD',
      sourceName: card.name,
      sourceTemplateId: card.templateId,
      targetName: card.kind === 'SPELL' ? '戰場' : '我方場地',
      resultText: card.kind === 'SPELL' ? card.shortHint : `部署 ${card.atk}/${card.def}`,
    },
    nextIdRef
  );
  const nextBattleLog = appendSystemLogs(nextLogBase, state.turn, events, nextIdRef);

  const bossDmgThisPlay = Math.max(0, state.boss.hp - nextBossHpAfterPlay);
  const nextTotalArchDmg = (state.totalArchitectSlaDamage ?? 0) + bossDmgThisPlay;
  const nextPlayerMana = Math.max(
    0,
    Math.min(12, state.mana - paidCost + cloudNativeRefundMana + counterBonusMana)
  );

  if (nextBossHpAfterPlay <= 0) {
    return {
      ...state,
      sla: cbAfterPlay.sla,
      fatigueCount: cbAfterPlay.fatigueCount,
      mana: nextPlayerMana,
      deck: cbAfterPlay.deck,
      hand: cbAfterPlay.hand,
      board: nextBoard,
      boss: { ...state.boss, hp: 0, board: nextBossBoard },
      triggeredSynergies: nextTriggered,
      activeStrategies: nextActiveStrategies,
      partitionLockActive: nextPartitionLock,
      activeHardIncidents: nextActiveHardIncidents,
      countersTriggeredCount: nextCountersTriggered,
      edgeCacheFirstShieldUsed: nextEdgeFirstShieldUsed,
      asyncPeakSpellDrawUsedThisTurn: nextAsyncSpellDrawUsed,
      cloudNativeRefundUsedThisTurn: nextCloudRefundUsed,
      multiDcRescueUsed: multiDcAfterPlay.used,
      cardsPlayedThisTurn: nextCardsPlayed,
      totalArchitectSlaDamage: nextTotalArchDmg,
      phase: 'GAME_OVER',
      screen: 'GAME_OVER',
      result: 'VICTORY',
      selectedHandCardId: null,
      selectedAttackerId: null,
      pendingEvents: events,
      actionTags: cbAfterPlay.actionTags,
      matchStats: {
        ...state.matchStats,
        totalBudgetSpent: state.matchStats.totalBudgetSpent + paidCost,
      },
      battleLog: nextBattleLog,
      nextId: nextIdRef.value,
    };
  }

  if (cbAfterPlay.sla <= 0) {
    return {
      ...state,
      sla: 0,
      fatigueCount: cbAfterPlay.fatigueCount,
      mana: nextPlayerMana,
      deck: cbAfterPlay.deck,
      hand: cbAfterPlay.hand,
      board: nextBoard,
      boss: { ...state.boss, hp: nextBossHpAfterPlay, board: nextBossBoard },
      triggeredSynergies: nextTriggered,
      activeStrategies: nextActiveStrategies,
      partitionLockActive: nextPartitionLock,
      activeHardIncidents: nextActiveHardIncidents,
      countersTriggeredCount: nextCountersTriggered,
      edgeCacheFirstShieldUsed: nextEdgeFirstShieldUsed,
      asyncPeakSpellDrawUsedThisTurn: nextAsyncSpellDrawUsed,
      cloudNativeRefundUsedThisTurn: nextCloudRefundUsed,
      multiDcRescueUsed: multiDcAfterPlay.used,
      cardsPlayedThisTurn: nextCardsPlayed,
      totalArchitectSlaDamage: nextTotalArchDmg,
      chaosDefeatReason:
        state.mode === 'CHAOS_REVERSAL' ? 'PRESSURE_DEPLETED' : null,
      phase: 'GAME_OVER',
      screen: 'GAME_OVER',
      result: 'DEFEAT',
      selectedHandCardId: null,
      selectedAttackerId: null,
      pendingEvents: events,
      actionTags: cbAfterPlay.actionTags,
      battleLog: nextBattleLog,
      nextId: nextIdRef.value,
    };
  }

  return {
    ...state,
    sla: cbAfterPlay.sla,
    fatigueCount: cbAfterPlay.fatigueCount,
    circuitBreakerTriggered: cbAfterPlay.circuitBreakerTriggered,
    pendingBonusMana: cbAfterPlay.pendingBonusMana,
    mana: nextPlayerMana,
    deck: cbAfterPlay.deck,
    hand: cbAfterPlay.hand,
    board: nextBoard,
    boss: { ...state.boss, hp: nextBossHpAfterPlay, board: nextBossBoard },
    triggeredSynergies: nextTriggered,
    activeStrategies: nextActiveStrategies,
    partitionLockActive: nextPartitionLock,
    activeHardIncidents: nextActiveHardIncidents,
    countersTriggeredCount: nextCountersTriggered,
    edgeCacheFirstShieldUsed: nextEdgeFirstShieldUsed,
    asyncPeakSpellDrawUsedThisTurn: nextAsyncSpellDrawUsed,
    cloudNativeRefundUsedThisTurn: nextCloudRefundUsed,
    multiDcRescueUsed: multiDcAfterPlay.used,
    cardsPlayedThisTurn: nextCardsPlayed,
    totalArchitectSlaDamage: nextTotalArchDmg,
    selectedHandCardId: null,
    selectedAttackerId: null,
    pendingEvents: events,
    actionTags: cbAfterPlay.actionTags,
    matchStats: {
      ...state.matchStats,
      totalBudgetSpent: state.matchStats.totalBudgetSpent + paidCost,
    },
    battleLog: nextBattleLog,
    nextId: nextIdRef.value,
  };
}

export function isHotfixUnlocked(state: GameState): boolean {
  return state.turn >= GAME_CONFIG.HOTFIX_UNLOCK_TURN;
}

export function canSignSlaPledge(state: GameState): boolean {
  if (state.mode === 'CHAOS_REVERSAL') return false;
  return (
    state.screen === 'COMBAT' &&
    state.phase === 'PLAYER_TURN' &&
    state.result === null &&
    state.turn >= GAME_CONFIG.SLA_SNAP_UNLOCK_TURN &&
    !state.slaPledgeSigned
  );
}

/**
 * Marvel Snap style double-stakes pledge:
 * - Unlocks on Turn 3+, once per match.
 * - Disables future Circuit Breaker protection; if already triggered, buffs Boss ATK +1 permanently.
 * - Doubles trophies on win (+30 bonus first 99.999% clear) and deducts 60 on loss (min 0).
 */
export function signSlaPledge(state: GameState): GameState {
  if (!canSignSlaPledge(state)) return state;
  const nextIdRef = { value: state.nextId };
  const buffBoss = state.circuitBreakerTriggered;
  const nextBossBoard = buffBoss
    ? normalizeBoard(state.boss.board).map((u) => (!u || u.isDying ? u : { ...u, atk: u.atk + 1 }))
    : state.boss.board;

  const events: CombatEvent[] = [
    {
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SLA_PLEDGE_SIGNED',
      targetId: 'PLAYER_SLA',
      text: buffBoss
        ? '99.999% SLA 已簽署！敵方攻擊 +1'
        : '99.999% SLA 已簽署！熔斷保護停用',
    },
    {
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SCREEN_SHAKE',
    },
  ];

  const nextBattleLog = appendLog(
    state.battleLog,
    {
      turn: state.turn,
      actor: 'SYSTEM',
      actionType: 'COMBO',
      sourceName: '99.999% SLA',
      targetName: '雙倍獎盃契約',
      resultText: buffBoss ? 'Boss +1 攻擊，風險翻倍' : '熔斷停用，風險翻倍',
    },
    nextIdRef
  );

  return {
    ...state,
    slaPledgeSigned: true,
    slaPledgeBossBuffed: buffBoss,
    boss: { ...state.boss, board: nextBossBoard },
    pendingEvents: events,
    battleLog: nextBattleLog,
    nextId: nextIdRef.value,
  };
}

export function canScaleUp(state: GameState): boolean {
  if (state.phase !== 'PLAYER_TURN' || state.result !== null) return false;
  if (!isHotfixUnlocked(state) || state.hotfixPoints <= 0) return false;
  if (state.scaleUpUsedThisTurn) return false;
  return state.board.some((u) => Boolean(u && !u.isDying));
}

export function canApplyHotfix(state: GameState, unitInstanceId: string): boolean {
  if (!canScaleUp(state)) return false;
  return state.board.some((u) => Boolean(u && u.instanceId === unitInstanceId && !u.isDying));
}

export function applyHotfix(state: GameState, unitInstanceId: string): GameState {
  if (!canApplyHotfix(state, unitInstanceId)) return state;
  const nextIdRef = { value: state.nextId };
  const events: CombatEvent[] = [];
  const defaultShieldMax = state.activeSpec?.effects.doubleCacheShield ? 2 : 1;

  let nextBoard: BoardSlot[] = normalizeBoard(state.board).map((u) => {
    if (!u || u.instanceId !== unitInstanceId) return u;
    const newMaxShield = Math.max(u.maxShield, defaultShieldMax);
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'HOTFIX_APPLIED',
      targetId: u.instanceId,
      text: 'Scale Up +2/+2',
    });
    return {
      ...u,
      atk: u.atk + GAME_CONFIG.HOTFIX_ATK_BUFF,
      def: u.def + GAME_CONFIG.HOTFIX_DEF_BUFF,
      maxDef: u.maxDef + GAME_CONFIG.HOTFIX_DEF_BUFF,
      maxShield: newMaxShield,
      shield: newMaxShield,
      hotfixed: true,
    };
  });

  if (state.activeArchetypes.includes('CLOUD_NATIVE')) {
    nextBoard = nextBoard.map((u) =>
      !u || u.isDying
        ? u
        : {
            ...u,
            atk: u.atk + 1,
            def: u.def + 1,
            maxDef: u.maxDef + 1,
          }
    );
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'ARCHETYPE_RESONANCE',
      text: '流派! 雲原生擴縮全體 +1/+1',
    });
  }

  const scaledUnit = findUnitById(nextBoard, unitInstanceId);
  const nextBattleLog = appendLog(
    state.battleLog,
    {
      turn: state.turn,
      actor: 'PLAYER',
      actionType: 'SCALE_UP',
      sourceName: 'Scale Up',
      targetName: scaledUnit?.name ?? '元件',
      targetTemplateId: scaledUnit?.templateId,
      resultText: '+2/+2 補滿快取',
    },
    nextIdRef
  );

  return {
    ...state,
    hotfixPoints: state.hotfixPoints - 1,
    scaleUpUsedThisTurn: true,
    board: nextBoard,
    selectedAttackerId: null,
    pendingEvents: events,
    actionTags: addTag(state.actionTags, 'HOTFIX_CLUTCH'),
    matchStats: { ...state.matchStats, usedScaleUp: true },
    battleLog: nextBattleLog,
    nextId: nextIdRef.value,
  };
}

export function selectAttacker(state: GameState, unitInstanceId: string | null): GameState {
  if (state.phase !== 'PLAYER_TURN' || state.result !== null || hasDyingUnits(state)) {
    return state;
  }
  if (unitInstanceId === null || state.selectedAttackerId === unitInstanceId) {
    return { ...state, selectedAttackerId: null, hoveredTargetId: null };
  }
  const unit = state.board.find((u) => u && u.instanceId === unitInstanceId && !u.isDying);
  if (!unit || !unit.canAttack || unit.attacksLeft <= 0 || unit.silencedTurns > 0) {
    return state;
  }
  return {
    ...state,
    selectedAttackerId: unitInstanceId,
    selectedHandCardId: null,
    hoveredTargetId: null,
  };
}

export function setHoveredTarget(state: GameState, targetId: string | null): GameState {
  if (state.hoveredTargetId === targetId) return state;
  return { ...state, hoveredTargetId: targetId };
}

export function getValidTargets(state: GameState, attackerId: string): string[] {
  const attacker = state.board.find((u) => u && u.instanceId === attackerId && !u.isDying);
  if (!attacker || !attacker.canAttack || attacker.attacksLeft <= 0 || attacker.silencedTurns > 0) {
    return [];
  }
  const liveEnemy = liveUnits(state.boss.board);
  const enemyTaunts = liveEnemy.filter((u) => u.keyword === 'Taunt');
  if (enemyTaunts.length > 0) {
    return enemyTaunts.map((u) => u.instanceId);
  }
  return [...liveEnemy.map((u) => u.instanceId), 'BOSS'];
}

function getBossChainArmorReduction(
  state: GameState | undefined,
  defender: BoardUnit | 'BOSS',
  inChain: boolean
): number {
  if (!state || state.archChainEnabled === false || inChain || defender === 'BOSS') return 0;
  if (defender.maxDef < 5) return 0;
  if (
    state.mode === 'DAILY' ||
    (state.mode === 'CAMPAIGN' && state.stage >= 10) ||
    (state.mode === 'ENDLESS' && (state.endlessRun?.wave ?? 1) >= 4)
  ) {
    return 2;
  }
  if (
    (state.mode === 'CAMPAIGN' && state.stage >= 5) ||
    (state.mode === 'ENDLESS' && (state.endlessRun?.wave ?? 1) >= 2)
  ) {
    return 1;
  }
  return 0;
}

export function previewCombat(
  attacker: BoardUnit,
  defender: BoardUnit | 'BOSS',
  playerBoard?: readonly BoardSlot[],
  state?: GameState
): CombatPreview {
  const chainInfo =
    playerBoard && state?.archChainEnabled !== false
      ? getUnitChainAttackInfo(playerBoard, attacker)
      : { damage: attacker.atk, multiplier: 1.0, inChain: false };
  const armorReduce = getBossChainArmorReduction(state, defender, chainInfo.inChain);
  const counterInfo = evaluateUnitCounter(
    attacker,
    defender,
    state?.activeHardIncidents ?? [],
    state?.mode === 'CHAOS_REVERSAL'
  );

  let finalDmg = Math.max(1, chainInfo.damage - armorReduce);
  if (counterInfo.hardIncidentLocked) {
    finalDmg = GAME_CONFIG.HARD_LOCK_DAMAGE_CAP;
  } else if (counterInfo.isCounter && defender !== 'BOSS') {
    finalDmg = Math.min(24, Math.ceil(finalDmg * GAME_CONFIG.COUNTER_DAMAGE_MULT));
  }

  if (defender === 'BOSS') {
    const bossDmg = counterInfo.hardIncidentLocked
      ? GAME_CONFIG.HARD_LOCK_DAMAGE_CAP
      : chainInfo.damage;
    return {
      attackerId: attacker.instanceId,
      targetId: 'BOSS',
      isBossTarget: true,
      attackerDamageTaken: 0,
      attackerAfterDef: attacker.def,
      attackerDies: false,
      attackerReborns: false,
      attackerShieldBreaks: false,
      chainMultiplier: chainInfo.multiplier,
      defenderDamageTaken: bossDmg,
      defenderAfterDef: 0,
      defenderDies: false,
      defenderReborns: false,
      defenderShieldBreaks: false,
      isCounter: counterInfo.isCounter,
      matchedTags: counterInfo.matchedTags,
      requiresHardCounter: counterInfo.requiresHardCounter,
      hardIncidentLocked: counterInfo.hardIncidentLocked,
      counterReason:
        counterInfo.isCounter
          ? attacker.solvesReason ?? getCardSolvesReason(attacker.templateId)
          : undefined,
    };
  }

  const incomingCounterDmg =
    counterInfo.isCounter && defender.atk > 0
      ? Math.max(1, Math.ceil(defender.atk * GAME_CONFIG.COUNTER_TAKEN_MULT))
      : defender.atk;

  const defHit = computeSingleHit(defender, finalDmg);
  const atkHit = computeSingleHit(attacker, incomingCounterDmg);

  return {
    attackerId: attacker.instanceId,
    targetId: defender.instanceId,
    isBossTarget: false,
    attackerDamageTaken: atkHit.damageTaken,
    attackerAfterDef: atkHit.afterDef,
    attackerDies: atkHit.dies,
    attackerReborns: atkHit.reborns,
    attackerShieldBreaks: atkHit.shieldBreaks,
    chainMultiplier: chainInfo.multiplier,
    defenderDamageTaken: defHit.damageTaken,
    defenderAfterDef: defHit.afterDef,
    defenderDies: defHit.dies,
    defenderReborns: defHit.reborns,
    defenderShieldBreaks: defHit.shieldBreaks,
    isCounter: counterInfo.isCounter,
    matchedTags: counterInfo.matchedTags,
    requiresHardCounter: counterInfo.requiresHardCounter,
    hardIncidentLocked: counterInfo.hardIncidentLocked,
    counterReason:
      counterInfo.isCounter
        ? attacker.solvesReason ?? getCardSolvesReason(attacker.templateId)
        : undefined,
  };
}

export function executeUnitAttack(
  state: GameState,
  attackerId: string,
  targetId: string
): GameState {
  if (state.phase !== 'PLAYER_TURN' || state.result !== null) return state;

  const validTargets = getValidTargets(state, attackerId);
  const nextIdRef = { value: state.nextId };
  const events: CombatEvent[] = [];

  if (!validTargets.includes(targetId)) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'INVALID_TARGET',
      targetId,
      text: '先解分流!',
    });
    return { ...state, pendingEvents: events, nextId: nextIdRef.value };
  }

  const attackerIdx = findSlotByUnitId(state.board, attackerId);
  const attacker = state.board[attackerIdx];
  if (attackerIdx === -1 || !attacker) return state;
  const chainInfo =
    state.archChainEnabled !== false
      ? getUnitChainAttackInfo(state.board, attacker)
      : { damage: attacker.atk, multiplier: 1.0, inChain: false };
  const scaledAtk = chainInfo.damage;
  const chainTag =
    chainInfo.multiplier > 1 ? ` (架構鏈 ×${chainInfo.multiplier.toFixed(1)})` : '';
  let nextBoard: BoardSlot[] = normalizeBoard(state.board);
  let nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board);
  let nextDeck = state.deck;
  let nextHand = state.hand;
  let nextMana = state.mana;
  let nextBossHp = state.boss.hp;
  let nextTags = state.actionTags;
  let nextActiveHardIncidents = [...state.activeHardIncidents];
  let nextPartitionLock = state.partitionLockActive;
  let nextCountersTriggered = state.countersTriggeredCount;

  const bossCounterEval = evaluateUnitCounter(
    attacker,
    targetId === 'BOSS' ? 'BOSS' : (state.boss.board.find((u) => u?.instanceId === targetId) ?? 'BOSS'),
    nextActiveHardIncidents,
    state.mode === 'CHAOS_REVERSAL'
  );

  // Clear active spell hard incidents when hit by matching unit attack (against minion OR Boss)
  if (state.mode !== 'CHAOS_REVERSAL' && bossCounterEval.clearsSpellIncidents.length > 0) {
    const clearSet = new Set(bossCounterEval.clearsSpellIncidents);
    nextActiveHardIncidents = nextActiveHardIncidents.filter(
      (inc) => !clearSet.has(inc.templateId)
    );
    if (clearSet.has('network_partition')) {
      nextPartitionLock = false;
      nextCountersTriggered += 1;
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying ? u : { ...u, silencedTurns: 0, canAttack: u.attacksLeft > 0 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'HARD_INCIDENT_CLEARED',
        text: 'Partition Cleared!',
      });
    }
    if (clearSet.has('thundering_herd')) {
      nextCountersTriggered += 1;
      nextMana = Math.min(12, nextMana + 1);
      nextBossBoard = nextBossBoard.map((u) =>
        !u || u.isDying ? u : { ...u, shield: 0 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'HARD_INCIDENT_CLEARED',
        text: 'Herd Shattered! +1 Budget',
      });
    }
  }

  if (targetId === 'BOSS') {
    const bossHitDmg = bossCounterEval.hardIncidentLocked
      ? GAME_CONFIG.HARD_LOCK_DAMAGE_CAP
      : scaledAtk;
    nextBossHp = Math.max(0, nextBossHp - bossHitDmg);
    nextBoard[attackerIdx] = { ...attacker, canAttack: false, attacksLeft: 0 };
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'BOSS_DAMAGE',
      sourceId: attackerId,
      targetId: 'BOSS',
      value: bossHitDmg,
      text: bossCounterEval.hardIncidentLocked
        ? `-${bossHitDmg} (Locked)`
        : chainInfo.multiplier > 1
          ? `-${bossHitDmg} ×${chainInfo.multiplier.toFixed(1)}`
          : `-${bossHitDmg}`,
    });
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SCREEN_SHAKE',
      targetId: 'BOSS',
    });

    const nextTotalArchDmg =
      (state.totalArchitectSlaDamage ?? 0) + (state.boss.hp - nextBossHp);
    if (nextBossHp <= 0) {
      if (nextBoard.some((u) => u && !u.isDying && u.keyword === 'Debt')) {
        nextTags = addTag(nextTags, 'DEBT_FINISH');
      }
      const winLog = appendLog(
        state.battleLog,
        {
          turn: state.turn,
          actor: 'PLAYER',
          actionType: 'ATTACK',
          sourceName: attacker.name,
          sourceTemplateId: attacker.templateId,
          targetName: state.boss.name,
          resultText: `Boss -${bossHitDmg} HP${chainTag}（擊破）`,
        },
        nextIdRef
      );
      if (state.mode === 'ENDLESS' && state.endlessRun) {
        const reward = pickEndlessRewards(
          state.endlessRun.wave,
          state.endlessRun.relics,
          Date.now() + nextIdRef.value
        );
        return {
          ...state,
          mana: nextMana,
          board: nextBoard,
          boss: { ...state.boss, hp: 0, board: nextBossBoard },
          activeHardIncidents: nextActiveHardIncidents,
          partitionLockActive: nextPartitionLock,
          countersTriggeredCount: nextCountersTriggered,
          totalArchitectSlaDamage: nextTotalArchDmg,
          endlessRun: {
            ...state.endlessRun,
            rewardCards: reward.rewardCards,
            rewardRelics: reward.rewardRelics,
            cardPicked: false,
            relicPicked: reward.rewardRelics.length === 0,
          },
          selectedAttackerId: null,
          hoveredTargetId: null,
          phase: 'GAME_OVER',
          screen: 'ENDLESS_REWARD',
          result: 'VICTORY',
          pendingEvents: events,
          actionTags: nextTags,
          battleLog: winLog,
          nextId: nextIdRef.value,
        };
      }
      return {
        ...state,
        mana: nextMana,
        board: nextBoard,
        boss: { ...state.boss, hp: 0, board: nextBossBoard },
        activeHardIncidents: nextActiveHardIncidents,
        partitionLockActive: nextPartitionLock,
        countersTriggeredCount: nextCountersTriggered,
        totalArchitectSlaDamage: nextTotalArchDmg,
        selectedAttackerId: null,
        hoveredTargetId: null,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'VICTORY',
        pendingEvents: events,
        actionTags: nextTags,
        battleLog: winLog,
        nextId: nextIdRef.value,
      };
    }

    const faceLog = appendLog(
      state.battleLog,
      {
        turn: state.turn,
        actor: 'PLAYER',
        actionType: 'ATTACK',
        sourceName: attacker.name,
        sourceTemplateId: attacker.templateId,
        targetName: state.boss.name,
        resultText: `Boss -${bossHitDmg} HP${chainTag}`,
      },
      nextIdRef
    );

    return {
      ...state,
      mana: nextMana,
      board: nextBoard,
      boss: { ...state.boss, hp: nextBossHp, board: nextBossBoard },
      activeHardIncidents: nextActiveHardIncidents,
      partitionLockActive: nextPartitionLock,
      countersTriggeredCount: nextCountersTriggered,
      totalArchitectSlaDamage: nextTotalArchDmg,
      selectedAttackerId: null,
      hoveredTargetId: null,
      pendingEvents: events,
      actionTags: nextTags,
      battleLog: faceLog,
      nextId: nextIdRef.value,
    };
  }

  const defenderIdx = findSlotByUnitId(nextBossBoard, targetId);
  const defender = nextBossBoard[defenderIdx];
  if (defenderIdx === -1 || !defender) return state;
  const armorReduce = getBossChainArmorReduction(state, defender, chainInfo.inChain);
  let unitClashDmg = Math.max(1, scaledAtk - armorReduce);
  let counterAttackDmg = defender.atk;

  if (bossCounterEval.hardIncidentLocked) {
    unitClashDmg = GAME_CONFIG.HARD_LOCK_DAMAGE_CAP;
  } else if (bossCounterEval.isCounter) {
    unitClashDmg = Math.min(24, Math.ceil(unitClashDmg * GAME_CONFIG.COUNTER_DAMAGE_MULT));
    if (defender.atk > 0) {
      counterAttackDmg = Math.max(1, Math.ceil(defender.atk * GAME_CONFIG.COUNTER_TAKEN_MULT));
    }
    nextCountersTriggered += 1;
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'COUNTER_HIT',
      targetId: defender.instanceId,
      value: unitClashDmg,
      text: 'COUNTER ×1.5!',
    });
  }

  const defCalc = computeSingleHit(defender, unitClashDmg);
  const atkCalc = computeSingleHit(attacker, counterAttackDmg);

  events.push({
    id: `evt_${nextIdRef.value++}`,
    phase: 'PLAYER_TURN',
    type: 'UNIT_CLASH',
    sourceId: attackerId,
    targetId,
  });

  const defApplied = applyHitCalc(
    defender,
    defCalc,
    events,
    nextTags,
    'PLAYER_TURN',
    nextIdRef
  );
  nextTags = defApplied.tags;

  // SHARDED_STORAGE passive: attacking a shielded target deals +2 piercing damage to DEF!
  let finalDefUnit = defApplied.unit;
  if (
    defender.shield > 0 &&
    state.activeArchetypes.includes('SHARDED_STORAGE') &&
    !finalDefUnit.isDying
  ) {
    const piercedDef = finalDefUnit.def - 2;
    if (piercedDef <= 0) {
      if (finalDefUnit.keyword === 'Reborn' && !finalDefUnit.rebornUsed) {
        finalDefUnit = { ...finalDefUnit, def: 1, rebornUsed: true };
      } else {
        finalDefUnit = {
          ...finalDefUnit,
          def: 0,
          isDying: true,
          canAttack: false,
          attacksLeft: 0,
        };
      }
    } else {
      finalDefUnit = { ...finalDefUnit, def: piercedDef };
    }
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'ARCHETYPE_RESONANCE',
      targetId: defender.instanceId,
      value: 2,
      text: '流派! 分片儲存 +2 穿透傷害',
    });
  }

  const atkApplied = applyHitCalc(
    { ...attacker, canAttack: false, attacksLeft: 0 },
    atkCalc,
    events,
    nextTags,
    'PLAYER_TURN',
    nextIdRef
  );
  nextTags = atkApplied.tags;

  // Combo 7: Kafka + DLQ -> DLQ Reborn draws 1 card
  if (
    atkApplied.rebornTriggered &&
    attacker.templateId === 'dlq_retry' &&
    isSynergyActive(nextBoard, 'syn_kafka_dlq')
  ) {
    const drawn = drawCards(nextDeck, nextHand, 1);
    nextDeck = drawn.deck;
    nextHand = drawn.hand;
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SYNERGY_TRIGGERED',
      targetId: attacker.instanceId,
      text: 'Combo! 削峰重試抽 1 牌',
    });
  }

  // Hard minion instant resolution when hit by countering unit (spider_trap / clock_skew)
  if (
    state.mode !== 'CHAOS_REVERSAL' &&
    defender.hardCounterRequired &&
    bossCounterEval.matchedTags.length > 0
  ) {
    if (defender.templateId === 'spider_trap') {
      const drawn = drawCards(nextDeck, nextHand, 1);
      nextDeck = drawn.deck;
      nextHand = drawn.hand;
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'HARD_INCIDENT_CLEARED',
        targetId: defender.instanceId,
        text: 'Trap Cleared! +1 Draw',
      });
    } else if (defender.templateId === 'clock_skew') {
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying ? u : { ...u, atk: Math.max(u.atk, u.baseAtk) }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'HARD_INCIDENT_CLEARED',
        targetId: defender.instanceId,
        text: 'Clock Synced!',
      });
    }
    finalDefUnit = {
      ...finalDefUnit,
      def: 0,
      shield: 0,
      isDying: true,
      canAttack: false,
      attacksLeft: 0,
    };
  }

  // Keep dying units on board until purgeDeadUnits() runs after 280ms shatter animation!
  nextBossBoard[defenderIdx] = finalDefUnit;
  nextBoard[attackerIdx] = atkApplied.unit;

  const killedCelebrityWithHybrid =
    state.stage === 11 &&
    defender.templateId === 'celebrity_hotkey' &&
    Boolean(finalDefUnit.isDying) &&
    hasActiveComponent(nextBoard, state.activeStrategies, 'fanout_write') &&
    hasActiveComponent(nextBoard, state.activeStrategies, 'fanout_read');

  const counterNote = bossCounterEval.isCounter
    ? ' (COUNTER!)'
    : bossCounterEval.hardIncidentLocked
      ? ' (REQ. COUNTER)'
      : '';
  const clashSummary = `${formatHitSummary(defender.name, defCalc)}${chainTag}${counterNote}`;
  const atkLog = appendLog(
    state.battleLog,
    {
      turn: state.turn,
      actor: 'PLAYER',
      actionType: 'ATTACK',
      sourceName: attacker.name,
      sourceTemplateId: attacker.templateId,
      targetName: defender.name,
      targetTemplateId: defender.templateId,
      resultText: clashSummary,
    },
    nextIdRef
  );

  return {
    ...state,
    mana: nextMana,
    deck: nextDeck,
    hand: nextHand,
    board: nextBoard,
    boss: { ...state.boss, board: nextBossBoard },
    activeHardIncidents: nextActiveHardIncidents,
    partitionLockActive: nextPartitionLock,
    countersTriggeredCount: nextCountersTriggered,
    matchStats: killedCelebrityWithHybrid
      ? { ...state.matchStats, defeatedCelebrityWithHybrid: true }
      : state.matchStats,
    selectedAttackerId: null,
    hoveredTargetId: null,
    pendingEvents: events,
    actionTags: nextTags,
    battleLog: appendSystemLogs(atkLog, state.turn, events, nextIdRef),
    nextId: nextIdRef.value,
  };
}

/**
 * Emergency fallback (Manual Hotfix): once per player turn when a hard incident is active.
 * Spends 3 Budget (or 5 SLA if Budget < 3 and SLA > 5).
 * Removes the selected incident, or defaults to spell incidents (oldest first) -> leftmost hard minion.
 * Hard minions removed via Manual Hotfix clear directly to null without shifting neighboring slots.
 */
export function applyManualHotfix(
  state: GameState,
  targetId?: string
): GameState {
  const avail = canUseManualHotfix(state);
  if (!avail.allowed || avail.targets.length === 0) return state;

  const picked =
    (targetId ? avail.targets.find((t) => t.id === targetId) : undefined) ??
    avail.targets[0];

  const nextIdRef = { value: state.nextId };
  const events: CombatEvent[] = [];
  let nextMana = state.mana;
  let nextSla = state.sla;
  let nextBoard: BoardSlot[] = normalizeBoard(state.board);
  let nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board);
  let nextActiveHardIncidents = [...state.activeHardIncidents];
  let nextPartitionLock = state.partitionLockActive;

  if (avail.costMode === 'BUDGET') {
    nextMana = Math.max(0, nextMana - GAME_CONFIG.MANUAL_HOTFIX_BUDGET_COST);
  } else if (avail.costMode === 'SLA') {
    nextSla = Math.max(1, nextSla - GAME_CONFIG.MANUAL_HOTFIX_SLA_COST);
  }

  let targetName = picked.templateId;
  if (picked.kind === 'SPELL') {
    nextActiveHardIncidents = nextActiveHardIncidents.filter(
      (inc) => inc.templateId !== picked.templateId
    );
    if (picked.templateId === 'network_partition') {
      nextPartitionLock = false;
      nextBoard = nextBoard.map((u) =>
        !u || u.isDying ? u : { ...u, silencedTurns: 0, canAttack: u.attacksLeft > 0 }
      );
      targetName = 'Network Partition';
    } else if (picked.templateId === 'thundering_herd') {
      nextBossBoard = nextBossBoard.map((u) =>
        !u || u.isDying ? u : { ...u, shield: 0 }
      );
      targetName = 'Thundering Herd';
    }
  } else {
    const slot =
      typeof picked.slot === 'number'
        ? picked.slot
        : findSlotByUnitId(nextBossBoard, picked.id);
    if (slot >= 0 && slot < nextBossBoard.length) {
      const unit = nextBossBoard[slot];
      if (unit) targetName = unit.name;
      // Preserve fixed 5-slot positions: set cleared slot strictly to null (no left-shift!)
      nextBossBoard[slot] = null;
      if (picked.templateId === 'clock_skew') {
        nextBoard = nextBoard.map((u) =>
          !u || u.isDying ? u : { ...u, atk: Math.max(u.atk, u.baseAtk) }
        );
      }
    }
  }

  const costLabel =
    avail.costMode === 'BUDGET'
      ? `-${GAME_CONFIG.MANUAL_HOTFIX_BUDGET_COST} Budget`
      : `-${GAME_CONFIG.MANUAL_HOTFIX_SLA_COST} SLA`;

  events.push({
    id: `evt_${nextIdRef.value++}`,
    phase: 'PLAYER_TURN',
    type: 'MANUAL_HOTFIX',
    targetId: picked.kind === 'MINION' ? picked.id : 'BOSS',
    text: `Manual Hotfix (${costLabel})`,
  });
  events.push({
    id: `evt_${nextIdRef.value++}`,
    phase: 'PLAYER_TURN',
    type: 'HARD_INCIDENT_CLEARED',
    targetId: picked.kind === 'MINION' ? picked.id : undefined,
    text: `${targetName} Cleared!`,
  });

  const hotfixLog = appendLog(
    state.battleLog,
    {
      turn: state.turn,
      actor: 'PLAYER',
      actionType: 'MANUAL_HOTFIX',
      sourceName: 'Manual Hotfix',
      targetName,
      resultText: `${costLabel} -> Cleared`,
    },
    nextIdRef
  );

  return {
    ...state,
    mana: nextMana,
    sla: nextSla,
    board: nextBoard,
    boss: { ...state.boss, board: nextBossBoard },
    activeHardIncidents: nextActiveHardIncidents,
    partitionLockActive: nextPartitionLock,
    manualHotfixUsedThisTurn: true,
    selectedAttackerId: null,
    hoveredTargetId: null,
    pendingEvents: events,
    battleLog: appendSystemLogs(hotfixLog, state.turn, events, nextIdRef),
    nextId: nextIdRef.value,
  };
}

/**
 * Deterministic fixed-5-slot shuffle for Chaos Reversal REHASH_SHUFFLE.
 * Strictly preserves array length 5 and null empty slots (NEVER compresses left).
 */
export function rehashShuffleSlots(
  board: readonly BoardSlot[],
  seed: number
): BoardSlot[] {
  const arr = normalizeBoard(board);
  const rng = createRng(seed);
  const occupiedBefore = arr.map((u) => (u ? u.instanceId : null));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  const hasAnyUnit = occupiedBefore.some(Boolean);
  const unchanged =
    hasAnyUnit && arr.every((u, i) => (u ? u.instanceId : null) === occupiedBefore[i]);
  if (unchanged) {
    const firstOcc = arr.findIndex((u) => u !== null);
    if (firstOcc >= 0) {
      const swapWith = (firstOcc + 1) % arr.length;
      const tmp = arr[firstOcc];
      arr[firstOcc] = arr[swapWith];
      arr[swapWith] = tmp;
    }
  }
  return arr;
}

const DEFENSIVE_STRATEGY_TYPES = new Set([
  'CLEANSE_AND_HEAL_SLA',
  'HEAL_SLA_AND_DRAW',
  'GRANT_SHIELD_ALL',
  'GRANT_SHIELD_AND_BUFF',
  'BACKPRESSURE',
  'LIMIT_ENEMY_DAMAGE',
  'DRAW_AND_REDUCE_ENEMY_ATK',
]);

function chooseArchitectCard(state: GameState): CardInstance | null {
  const affordable = state.boss.hand.filter((c) => {
    if (c.cost > state.boss.mana) return false;
    if (
      c.kind === 'MINION' &&
      liveUnits(state.boss.board).length >= GAME_CONFIG.MAX_BOARD_SIZE
    ) {
      return false;
    }
    return true;
  });
  if (affordable.length === 0) return null;

  const existingTiers = new Set<number>();
  for (const u of state.boss.board) {
    if (u && !u.isDying && u.silencedTurns === 0) {
      const tier = getUnitArchTier(u.templateId);
      if (tier !== null) existingTiers.add(tier);
    }
  }

  const lowSla = state.boss.hp <= 25;
  const enemyUnits = liveUnits(state.board).length;
  const ownUnits = liveUnits(state.boss.board).length;

  const score = (c: CardInstance): number => {
    if (c.kind === 'SPELL') {
      const t = c.spellEffect?.type ?? '';
      if (lowSla && DEFENSIVE_STRATEGY_TYPES.has(t)) return 60 + c.cost * 5;
      if (t === 'CLEANSE_AND_HEAL_SLA' || t === 'HEAL_SLA_AND_DRAW') {
        const hasSilenced = state.boss.board.some((u) => u && !u.isDying && u.silencedTurns > 0);
        return hasSilenced || lowSla ? 55 + c.cost * 4 : 22 + c.cost * 3;
      }
      if (
        (t === 'GRANT_SHIELD_ALL' ||
          t === 'GRANT_SHIELD_AND_BUFF' ||
          t === 'SCALE_OUT_BUFF' ||
          t === 'BUFF_ALL_ATK_AND_DRAW') &&
        ownUnits > 0
      ) {
        return 30 + ownUnits * 6 + c.cost * 3;
      }
      if (
        (t === 'BACKPRESSURE' ||
          t === 'LIMIT_ENEMY_DAMAGE' ||
          t === 'DRAW_AND_REDUCE_ENEMY_ATK' ||
          t === 'SNIPE_HIGHEST_ENEMY' ||
          t === 'DISPEL_AND_PIERCE') &&
        enemyUnits > 0
      ) {
        return 28 + enemyUnits * 6 + c.cost * 3;
      }
      return 12 + c.cost * 2;
    }
    const tier = getUnitArchTier(c.templateId);
    const tierBonus = tier !== null && !existingTiers.has(tier) ? 18 : 0;
    const tauntBonus = lowSla && c.keyword === 'Taunt' ? 20 : 0;
    return 25 + c.cost * 5 + c.atk + c.def + tierBonus + tauntBonus;
  };

  return [...affordable].sort((a, b) => score(b) - score(a))[0];
}

function resolveArchitectSpell(
  card: CardInstance,
  bossBoard: BoardSlot[],
  playerBoard: BoardSlot[],
  bossHp: number,
  bossMaxHp: number,
  bossDeck: CardInstance[],
  bossHand: CardInstance[],
  events: CombatEvent[],
  nextTags: BattleActionTag[],
  nextIdRef: { value: number }
): {
  bossBoard: BoardSlot[];
  playerBoard: BoardSlot[];
  bossHp: number;
  bossDeck: CardInstance[];
  bossHand: CardInstance[];
  tags: BattleActionTag[];
} {
  let nextBossBoard = normalizeBoard(bossBoard);
  let nextPlayerBoard = normalizeBoard(playerBoard);
  let nextBossHp = bossHp;
  let nextBossDeck = bossDeck;
  let nextBossHand = bossHand;
  let tags = nextTags;
  const eff = card.spellEffect;

  const drawArch = (n: number) => {
    if (n <= 0) return;
    const drawn = drawCards(nextBossDeck, nextBossHand, n);
    nextBossDeck = drawn.deck;
    nextBossHand = drawn.hand;
  };

  const hitChaosUnit = (u: BoardUnit, dmg: number, atkDrop = 0): BoardUnit => {
    const calc = computeSingleHit(u, dmg);
    const applied = applyHitCalc(
      u,
      calc,
      events,
      tags,
      'ENEMY_PLAY_RESOLVE',
      nextIdRef
    );
    tags = applied.tags;
    return atkDrop > 0 && !applied.unit.isDying
      ? { ...applied.unit, atk: Math.max(1, applied.unit.atk - atkDrop) }
      : applied.unit;
  };

  switch (eff?.type) {
    case 'CLEANSE_AND_HEAL_SLA': {
      nextBossHp = Math.min(bossMaxHp, nextBossHp + eff.value);
      nextBossBoard = nextBossBoard.map((u) =>
        !u || u.isDying ? u : { ...u, silencedTurns: 0, canAttack: u.attacksLeft > 0 }
      );
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_PLAY_RESOLVE',
        type: 'AUTO_SCALING_BUFF',
        targetId: 'BOSS',
        text: `淨化 +${eff.value} SLA`,
      });
      break;
    }
    case 'HEAL_SLA_AND_DRAW': {
      nextBossHp = Math.min(bossMaxHp, nextBossHp + eff.value);
      drawArch(eff.secondaryValue ?? 1);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_PLAY_RESOLVE',
        type: 'AUTO_SCALING_BUFF',
        targetId: 'BOSS',
        text: `+${eff.value} SLA`,
      });
      break;
    }
    case 'GRANT_SHIELD_ALL': {
      const defBuff = eff.value;
      nextBossBoard = nextBossBoard.map((u) => {
        if (!u || u.isDying) return u;
        const maxS = Math.max(u.maxShield, 1);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_PLAY_RESOLVE',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `快取護盾 +0/+${defBuff}`,
        });
        return { ...u, def: u.def + defBuff, maxDef: u.maxDef + defBuff, maxShield: maxS, shield: maxS };
      });
      break;
    }
    case 'GRANT_SHIELD_AND_BUFF': {
      const atkBuff = eff.value;
      const defBuff = eff.secondaryValue ?? eff.value;
      nextBossBoard = nextBossBoard.map((u) => {
        if (!u || u.isDying) return u;
        const maxS = Math.max(u.maxShield, 1);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_PLAY_RESOLVE',
          type: 'AUTO_SCALING_BUFF',
          targetId: u.instanceId,
          text: `護盾 +${atkBuff}/+${defBuff}`,
        });
        return {
          ...u,
          atk: u.atk + atkBuff,
          def: u.def + defBuff,
          maxDef: u.maxDef + defBuff,
          maxShield: maxS,
          shield: maxS,
        };
      });
      break;
    }
    case 'SCALE_OUT_BUFF': {
      const buff = eff.value;
      nextBossBoard = nextBossBoard.map((u) =>
        !u || u.isDying
          ? u
          : { ...u, atk: u.atk + buff, def: u.def + buff, maxDef: u.maxDef + buff }
      );
      break;
    }
    case 'BUFF_ALL_ATK_AND_DRAW': {
      const atkBuff = eff.value;
      nextBossBoard = nextBossBoard.map((u) =>
        !u || u.isDying ? u : { ...u, atk: u.atk + atkBuff }
      );
      drawArch(eff.secondaryValue ?? 1);
      break;
    }
    case 'BACKPRESSURE': {
      const dmg = eff.value;
      const atkDrop = eff.secondaryValue ?? 0;
      nextPlayerBoard = nextPlayerBoard.map((u) =>
        !u || u.isDying ? u : hitChaosUnit(u, dmg, atkDrop)
      );
      break;
    }
    case 'LIMIT_ENEMY_DAMAGE': {
      const dmg = eff.value;
      const defBuff = eff.secondaryValue ?? 0;
      nextPlayerBoard = nextPlayerBoard.map((u) =>
        !u || u.isDying ? u : hitChaosUnit(u, dmg)
      );
      if (defBuff > 0) {
        nextBossBoard = nextBossBoard.map((u) =>
          !u || u.isDying ? u : { ...u, def: u.def + defBuff, maxDef: u.maxDef + defBuff }
        );
      }
      break;
    }
    case 'DRAW_AND_REDUCE_ENEMY_ATK': {
      const atkDrop = eff.secondaryValue ?? 1;
      nextPlayerBoard = nextPlayerBoard.map((u) =>
        !u || u.isDying ? u : { ...u, atk: Math.max(1, u.atk - atkDrop) }
      );
      drawArch(eff.value);
      break;
    }
    case 'SNIPE_HIGHEST_ENEMY': {
      let bestIdx = -1;
      let maxAtk = -1;
      nextPlayerBoard.forEach((u, i) => {
        if (u && !u.isDying && u.atk > maxAtk) {
          maxAtk = u.atk;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0 && nextPlayerBoard[bestIdx]) {
        nextPlayerBoard[bestIdx] = hitChaosUnit(nextPlayerBoard[bestIdx]!, eff.value);
      }
      drawArch(eff.secondaryValue ?? 0);
      break;
    }
    case 'DISPEL_AND_PIERCE': {
      nextPlayerBoard = nextPlayerBoard.map((u) => {
        if (!u || u.isDying) return u;
        const stripped = { ...u, atk: Math.min(u.atk, u.baseAtk), shield: 0 };
        return hitChaosUnit(stripped, eff.value);
      });
      break;
    }
    default: {
      // Safe defensive fallback so unknown/future strategies never deadlock or no-op
      nextBossHp = Math.min(bossMaxHp, nextBossHp + 2);
      drawArch(1);
      break;
    }
  }

  return {
    bossBoard: nextBossBoard,
    playerBoard: nextPlayerBoard,
    bossHp: nextBossHp,
    bossDeck: nextBossDeck,
    bossHand: nextBossHand,
    tags,
  };
}

function chooseBossCard(state: GameState): CardInstance | null {
  if (state.mode === 'CHAOS_REVERSAL') {
    return chooseArchitectCard(state);
  }
  const affordable = state.boss.hand.filter((c) => {
    if (c.cost > state.boss.mana) return false;
    if (
      c.kind === 'MINION' &&
      liveUnits(state.boss.board).length >= GAME_CONFIG.MAX_BOARD_SIZE
    ) {
      return false;
    }
    return true;
  });

  if (affordable.length === 0) return null;

  if (liveUnits(state.board).length >= 3) {
    const aoe = affordable.find(
      (c) =>
        c.kind === 'SPELL' &&
        (c.spellEffect?.type === 'AOE_DAMAGE' ||
          c.spellEffect?.type === 'REHASH_SHUFFLE')
    );
    if (aoe) return aoe;
  }

  const sorted = [...affordable].sort((a, b) => {
    const score = (c: CardInstance) => {
      if (c.kind === 'MINION') return c.cost * 10 + c.atk + c.def;
      if (c.spellEffect?.type === 'NETWORK_PARTITION') {
        return liveUnits(state.board).length > 0 ? 35 : 5;
      }
      if (c.spellEffect?.type === 'AOE_DAMAGE') {
        return liveUnits(state.board).length >= 2 ? 38 : 10;
      }
      return c.cost * 9 + 4;
    };
    return score(b) - score(a);
  });

  return sorted[0];
}

export function startEndTurn(state: GameState): GameState {
  if (state.screen !== 'COMBAT' || state.phase !== 'PLAYER_TURN' || state.result !== null) {
    return state;
  }

  const clean = purgeDeadUnits(state);
  const nextIdRef = { value: clean.nextId };
  const events: CombatEvent[] = [];
  let nextTags = clean.actionTags;
  let nextBoard = [...clean.board];
  let nextSla = clean.sla;
  const unspentMana = clean.mana;

  let autoScaleAdded = 0;
  // Auto-Scaling passive
  if (unspentMana >= GAME_CONFIG.AUTO_SCALING_MANA_THRESHOLD) {
    let triggered = false;
    nextBoard = nextBoard.map((u) => {
      if (!u || u.isDying || !u.hasAutoScaling) return u;
      triggered = true;
      autoScaleAdded += 1;
      const newMaxShield = Math.max(u.maxShield, clean.activeSpec?.effects.doubleCacheShield ? 2 : 1);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'PLAYER_TURN',
        type: 'AUTO_SCALING_BUFF',
        targetId: u.instanceId,
        text: '擴容 +1/+1!',
      });
      return {
        ...u,
        atk: u.atk + 1,
        def: u.def + 1,
        maxDef: u.maxDef + 1,
        maxShield: newMaxShield,
        shield: newMaxShield,
      };
    });
    if (triggered) nextTags = addTag(nextTags, 'AUTO_SCALING_DISCIPLINE');
  }

  // Combo 4: WebSocket + Heartbeat -> +2 SLA at end of turn
  if (isSynergyActive(nextBoard, 'syn_ws_keepalive', clean.activeStrategies)) {
    nextSla = Math.min(clean.maxSla, nextSla + 2);
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SYNERGY_TRIGGERED',
      targetId: 'PLAYER_SLA',
      text: 'Combo! 長連線保活 +2 SLA',
    });
  }

  // Debt (Read Replica replication lag) — Google Spanner immunizes board from Debt!
  const hasSpanner = hasBoardTemplate(nextBoard, 'google_spanner');
  const pagerDutyReduce = hasRelic(clean, 'pagerduty_alerts') ? 2 : 0;
  let debtDamage = 0;
  if (!hasSpanner) {
    for (const unit of nextBoard) {
      if (unit && !unit.isDying && unit.keyword === 'Debt') {
        const dmg = Math.max(0, GAME_CONFIG.DEBT_SLA_PENALTY - pagerDutyReduce);
        debtDamage += dmg;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'PLAYER_TURN',
          type: 'DEBT_TRIGGERED',
          targetId: unit.instanceId,
          value: dmg,
          text: dmg > 0 ? `複製延遲 -${dmg}` : 'PagerDuty 擋債!',
        });
      }
    }
  }

  const prevSlaBeforeDebt = nextSla;
  nextSla = Math.max(0, nextSla - debtDamage);
  const debtRes = applyMultiDcRescue(
    nextSla,
    clean.maxSla,
    nextBoard,
    clean.activeArchetypes,
    clean.multiDcRescueUsed,
    events,
    'PLAYER_TURN',
    nextIdRef
  );
  nextSla = debtRes.sla;
  nextBoard = debtRes.board;
  const debtBreach = recordSlaBreachIfNeeded(
    clean,
    prevSlaBeforeDebt,
    Math.max(0, prevSlaBeforeDebt - debtDamage),
    events,
    'PLAYER_TURN',
    nextIdRef
  );
  if (debtDamage > 0) {
    events.push({
      id: `evt_${nextIdRef.value++}`,
      phase: 'PLAYER_TURN',
      type: 'SLA_DAMAGE',
      targetId: 'PLAYER_SLA',
      value: debtDamage,
      text: `-${debtDamage} SLA`,
    });
  }

  const cb = checkCircuitBreaker(
    {
      sla: nextSla,
      circuitBreakerTriggered: clean.circuitBreakerTriggered,
      slaPledgeSigned: clean.slaPledgeSigned,
      deck: clean.deck,
      hand: clean.hand,
      fatigueCount: clean.fatigueCount,
      pendingBonusMana: clean.pendingBonusMana,
      actionTags: nextTags,
    },
    events,
    'PLAYER_TURN',
    nextIdRef
  );

  const endTurnLog = appendSystemLogs(clean.battleLog, clean.turn, events, nextIdRef);

  if (cb.sla <= 0) {
    return {
      ...clean,
      sla: 0,
      fatigueCount: cb.fatigueCount,
      board: nextBoard,
      unspentManaLastTurn: unspentMana,
      selectedHandCardId: null,
      selectedAttackerId: null,
      hoveredTargetId: null,
      partitionLockActive: false,
      phase: 'GAME_OVER',
      screen: 'GAME_OVER',
      result: 'DEFEAT',
      resolutionStep: clean.resolutionStep + 1,
      pendingEvents: events,
      actionTags: cb.actionTags,
      battleLog: endTurnLog,
      nextId: nextIdRef.value,
    };
  }

  return {
    ...clean,
    sla: cb.sla,
    fatigueCount: cb.fatigueCount,
    board: nextBoard,
    deck: cb.deck,
    hand: cb.hand,
    circuitBreakerTriggered: cb.circuitBreakerTriggered,
    slaDamagedThisTurn: debtBreach.slaDamagedThisTurn,
    slaCleanTurnsStreak: debtBreach.slaCleanTurnsStreak,
    slaPenaltyPending: debtBreach.slaPenaltyPending,
    multiDcRescueUsed: debtRes.used,
    pendingBonusMana: cb.pendingBonusMana,
    unspentManaLastTurn: unspentMana,
    selectedHandCardId: null,
    selectedAttackerId: null,
    hoveredTargetId: null,
    partitionLockActive: false,
    phase: 'ENEMY_DRAW',
    resolutionStep: clean.resolutionStep + 1,
    enemyAttackCursor: 0,
    pendingEnemyPlayCardId: null,
    pendingEvents: events,
    actionTags: cb.actionTags,
    matchStats: {
      ...clean.matchStats,
      autoScaleTriggers: clean.matchStats.autoScaleTriggers + autoScaleAdded,
      debtDamageTaken: clean.matchStats.debtDamageTaken + debtDamage,
    },
    battleLog: endTurnLog,
    nextId: nextIdRef.value,
  };
}

/**
 * Helper to peek the next enemy attacker for the UI 380ms pre-impact lunge animation!
 */
export function peekNextEnemyAttack(
  state: GameState
): { sourceId: string; targetId: string } | null {
  if (state.phase !== 'ENEMY_ATTACK' || hasDyingUnits(state)) return null;
  let cursor = state.enemyAttackCursor;
  let attackerIdx = -1;
  while (cursor < state.boss.board.length) {
    const candidate = state.boss.board[cursor];
    if (
      candidate &&
      !candidate.isDying &&
      candidate.canAttack &&
      candidate.attacksLeft > 0 &&
      candidate.silencedTurns === 0
    ) {
      attackerIdx = cursor;
      break;
    }
    cursor++;
  }
  if (attackerIdx === -1) return null;
  const attacker = state.boss.board[attackerIdx];
  if (!attacker) return null;

  const liveP = state.board
    .map((u, i) => (u && !u.isDying ? { u, i } : null))
    .filter((x): x is { u: BoardUnit; i: number } => x !== null);
  const taunts = liveP.filter(({ u }) => u.keyword === 'Taunt');
  if (taunts.length > 0) {
    return { sourceId: attacker.instanceId, targetId: taunts[0].u.instanceId };
  }
  const kill = liveP.find(({ u }) => u.def <= attacker.atk && u.shield === 0);
  if (kill) {
    return { sourceId: attacker.instanceId, targetId: kill.u.instanceId };
  }
  return { sourceId: attacker.instanceId, targetId: 'PLAYER_SLA' };
}

export function advanceEnemyPhase(state: GameState): GameState {
  if (state.result !== null || state.phase === 'GAME_OVER') return state;
  if (state.phase === 'PLAYER_TURN') return startEndTurn(state);

  const nextIdRef = { value: state.nextId };
  const events: CombatEvent[] = [];
  let nextTags = state.actionTags;
  const nextStep = state.resolutionStep + 1;

  if (state.phase === 'ENEMY_DRAW') {
    const nextBossMaxMana = Math.min(GAME_CONFIG.MAX_MANA, state.boss.maxMana + 1);
    const drawn = drawCards(state.boss.deck, state.boss.hand, 1);
    const bossFat = applyFatigue(
      state.boss.hp,
      state.boss.fatigueCount,
      drawn.fatigueDraws,
      'BOSS',
      events,
      'ENEMY_DRAW',
      nextIdRef
    );
    const bossFatDmg = Math.max(0, state.boss.hp - bossFat.hp);
    const nextTotalArchDmgFromFat =
      (state.totalArchitectSlaDamage ?? 0) + bossFatDmg;
    const revealedId =
      state.activeSpec?.effects.revealEnemyCard && drawn.hand.length > 0
        ? drawn.hand[0].instanceId
        : state.revealedEnemyCardId;

    let tempBoss = {
      ...state.boss,
      hp: bossFat.hp,
      fatigueCount: bossFat.fatigueCount,
      maxMana: nextBossMaxMana,
      mana: nextBossMaxMana,
      deck: drawn.deck,
      hand: drawn.hand,
      playsThisTurn: 0,
      scaleUpUsedThisTurn: false,
      revealedCard: null,
    };
    let scaleUpLog = state.battleLog;

    // Chaos Reversal AI Architect Scale Up: Turn 4+, max 1/turn, max 2 charges, pays 2 AI mana!
    if (
      state.mode === 'CHAOS_REVERSAL' &&
      bossFat.hp > 0 &&
      state.turn >= GAME_CONFIG.HOTFIX_UNLOCK_TURN &&
      (tempBoss.hotfixPoints ?? 0) > 0 &&
      !tempBoss.scaleUpUsedThisTurn &&
      tempBoss.mana >= GAME_CONFIG.AI_SCALE_UP_MANA_COST
    ) {
      let pickIdx = -1;
      tempBoss.board.forEach((u, i) => {
        if (!u || u.isDying) return;
        const best = pickIdx >= 0 ? tempBoss.board[pickIdx] : null;
        if (
          !best ||
          u.def > best.def ||
          (u.def === best.def && u.atk > best.atk)
        ) {
          pickIdx = i;
        }
      });
      if (pickIdx >= 0 && tempBoss.board[pickIdx]) {
        const tgt = tempBoss.board[pickIdx]!;
        const newMaxShield = Math.max(tgt.maxShield, 1);
        const nextBoard = normalizeBoard(tempBoss.board);
        nextBoard[pickIdx] = {
          ...tgt,
          atk: tgt.atk + GAME_CONFIG.HOTFIX_ATK_BUFF,
          def: tgt.def + GAME_CONFIG.HOTFIX_DEF_BUFF,
          maxDef: tgt.maxDef + GAME_CONFIG.HOTFIX_DEF_BUFF,
          maxShield: newMaxShield,
          shield: newMaxShield,
          hotfixed: true,
        };
        tempBoss = {
          ...tempBoss,
          board: nextBoard,
          mana: tempBoss.mana - GAME_CONFIG.AI_SCALE_UP_MANA_COST,
          hotfixPoints: (tempBoss.hotfixPoints ?? 1) - 1,
          scaleUpUsedThisTurn: true,
        };
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_DRAW',
          type: 'HOTFIX_APPLIED',
          targetId: tgt.instanceId,
          text: 'Scale Up +2/+2',
        });
        scaleUpLog = appendLog(
          scaleUpLog,
          {
            turn: state.turn,
            actor: 'BOSS',
            actionType: 'SCALE_UP',
            sourceName: 'Scale Up',
            targetName: tgt.name,
            targetTemplateId: tgt.templateId,
            resultText: '+2/+2 補滿快取',
          },
          nextIdRef
        );
      }
    }

    if (bossFat.hp <= 0) {
      if (state.mode === 'ENDLESS' && state.endlessRun) {
        const reward = pickEndlessRewards(
          state.endlessRun.wave,
          state.endlessRun.relics,
          Date.now() + nextIdRef.value
        );
        return {
          ...state,
          boss: tempBoss,
          totalArchitectSlaDamage: nextTotalArchDmgFromFat,
          endlessRun: {
            ...state.endlessRun,
            rewardCards: reward.rewardCards,
            rewardRelics: reward.rewardRelics,
            cardPicked: false,
            relicPicked: reward.rewardRelics.length === 0,
          },
          revealedEnemyCardId: revealedId,
          phase: 'GAME_OVER',
          screen: 'ENDLESS_REWARD',
          result: 'VICTORY',
          resolutionStep: nextStep,
          pendingEvents: events,
          battleLog: appendSystemLogs(scaleUpLog, state.turn, events, nextIdRef),
          nextId: nextIdRef.value,
        };
      }
      return {
        ...state,
        boss: tempBoss,
        totalArchitectSlaDamage: nextTotalArchDmgFromFat,
        revealedEnemyCardId: revealedId,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'VICTORY',
        resolutionStep: nextStep,
        pendingEvents: events,
        battleLog: appendSystemLogs(scaleUpLog, state.turn, events, nextIdRef),
        nextId: nextIdRef.value,
      };
    }
    const nextState: GameState = {
      ...state,
      boss: tempBoss,
      totalArchitectSlaDamage: nextTotalArchDmgFromFat,
      revealedEnemyCardId: revealedId,
      resolutionStep: nextStep,
      pendingEvents: events,
      battleLog: appendSystemLogs(scaleUpLog, state.turn, events, nextIdRef),
      nextId: nextIdRef.value,
    };
    const cardToPlay = chooseBossCard(nextState);
    if (cardToPlay) {
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_PLAY_REVEAL',
        type: 'BOSS_CARD_REVEAL',
        text: cardToPlay.name,
      });
      return {
        ...nextState,
        boss: { ...tempBoss, revealedCard: cardToPlay },
        pendingEnemyPlayCardId: cardToPlay.instanceId,
        phase: 'ENEMY_PLAY_REVEAL',
        resolutionStep: nextStep,
        pendingEvents: events,
        nextId: nextIdRef.value,
      };
    }

    return {
      ...nextState,
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
      resolutionStep: nextStep,
    };
  }

  if (state.phase === 'ENEMY_PLAY_REVEAL') {
    const card = state.boss.revealedCard;
    if (!card) {
      return {
        ...state,
        phase: 'ENEMY_ATTACK',
        enemyAttackCursor: 0,
        resolutionStep: nextStep,
      };
    }

    let nextBossHand = state.boss.hand.filter((c) => c.instanceId !== card.instanceId);
    let nextBossDeck = state.boss.deck;
    let nextBossHp = state.boss.hp;
    let nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board);
    let nextPlayerBoard: BoardSlot[] = normalizeBoard(state.board);
    let nextSla = state.sla;
    let nextPartitionLock = state.partitionLockActive;
    let nextMatchStats = state.matchStats;
    let nextActiveHardIncidents = [...state.activeHardIncidents];
    let nextTopThreatTags = state.topThreatTagsTaken;

    if (card.kind === 'MINION') {
      const bossSlot =
        state.mode === 'CHAOS_REVERSAL'
          ? computeArchitectTargetSlot(nextBossBoard, card.templateId)
          : findFirstEmptySlot(nextBossBoard);
      if (bossSlot !== -1) {
        const unit = cardToUnit(card, 'BOSS', state);
        nextBossBoard[bossSlot] = unit;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_PLAY_RESOLVE',
          type: 'CARD_DEPLOYED',
          targetId: unit.instanceId,
          text: card.name,
        });
        if (state.mode === 'CHAOS_REVERSAL' && card.keyword === 'Buffer') {
          const extra = drawCards(nextBossDeck, nextBossHand, 1);
          nextBossDeck = extra.deck;
          nextBossHand = extra.hand;
        }
      }

      // Combo 3: Celebrity Hotkey punishes solo Fanout-on-Write (without Fanout-on-Read!)
      if (
        card.templateId === 'celebrity_hotkey' &&
        hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'fanout_write') &&
        !hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'fanout_read')
      ) {
        nextSla = Math.max(0, nextSla - 4);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_PLAY_RESOLVE',
          type: 'SLA_DAMAGE',
          targetId: 'PLAYER_SLA',
          value: 4,
          text: '熱點反傷 -4 SLA',
        });
      }
    } else if (card.spellEffect) {
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_PLAY_RESOLVE',
        type: 'SPELL_CAST',
        text: card.name,
      });
      if (state.mode === 'CHAOS_REVERSAL') {
        const archRes = resolveArchitectSpell(
          card,
          nextBossBoard,
          nextPlayerBoard,
          nextBossHp,
          state.boss.maxHp,
          nextBossDeck,
          nextBossHand,
          events,
          nextTags,
          nextIdRef
        );
        nextBossBoard = archRes.bossBoard;
        nextPlayerBoard = archRes.playerBoard;
        nextBossHp = archRes.bossHp;
        nextBossDeck = archRes.bossDeck;
        nextBossHand = archRes.bossHand;
        nextTags = archRes.tags;
      } else {
        const eff = card.spellEffect;
        if (eff.type === 'AOE_DAMAGE' || eff.type === 'REHASH_SHUFFLE') {
          const preLiveCount = liveUnits(nextPlayerBoard).length;
          const hadRingPair =
            hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'consistent_hashing') &&
            hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'virtual_nodes');
          let dmg = Math.max(1, eff.value - (state.activeSpec?.effects.aoeDamageReduce ?? 0));
          if (state.activeArchetypes.includes('ASYNC_PEAK')) {
            dmg = Math.max(0, dmg - 2);
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'ENEMY_PLAY_RESOLVE',
              type: 'ARCHETYPE_RESONANCE',
              text: '流派! 非同步削峰 AOE -2',
            });
          }
          // Combo 5: Consistent Hashing + Quorum halves Node Rehashing damage
          if (
            eff.type === 'REHASH_SHUFFLE' &&
            isSynergyActive(nextPlayerBoard, 'syn_consistent_quorum', state.activeStrategies)
          ) {
            dmg = Math.ceil(dmg / 2);
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'ENEMY_PLAY_RESOLVE',
              type: 'SYNERGY_TRIGGERED',
              text: 'Combo! 強一致多活減傷',
            });
          }

          nextPlayerBoard = nextPlayerBoard.map((pUnit) => {
            if (!pUnit || pUnit.isDying) return pUnit;
            const calc = computeSingleHit(pUnit, dmg);
            if (calc.damageTaken > 0) {
              nextTopThreatTags = addThreatDamage(
                nextTopThreatTags,
                card.threatTags ?? getCardThreatTags(card.templateId),
                calc.damageTaken
              );
            }
            const applied = applyHitCalc(
              pUnit,
              calc,
              events,
              nextTags,
              'ENEMY_PLAY_RESOLVE',
              nextIdRef
            );
            nextTags = applied.tags;
            return applied.unit;
          });

          // Activate deduplicated hard incident for thundering_herd (grants persistent enemy shields)
          if (card.templateId === 'thundering_herd') {
            const up = upsertHardIncident(
              nextActiveHardIncidents,
              'thundering_herd',
              state.turn
            );
            nextActiveHardIncidents = up.list;
            nextBossBoard = nextBossBoard.map((eUnit) => {
              if (!eUnit || eUnit.isDying) return eUnit;
              const nextShield = Math.max(
                eUnit.shield,
                GAME_CONFIG.THUNDERING_HERD_SHIELD_VALUE
              );
              return {
                ...eUnit,
                maxShield: Math.max(eUnit.maxShield, nextShield),
                shield: nextShield,
              };
            });
          }

          const postLiveCount = liveUnits(nextPlayerBoard).length;
          if (
            eff.type === 'AOE_DAMAGE' &&
            preLiveCount >= 2 &&
            postLiveCount === preLiveCount
          ) {
            nextMatchStats = { ...nextMatchStats, survivedThunderingHerd: true };
          }
          if (eff.type === 'REHASH_SHUFFLE' && hadRingPair && postLiveCount > 0) {
            nextMatchStats = { ...nextMatchStats, survivedNodeRehashWithRing: true };
          }
          events.push({
            id: `evt_${nextIdRef.value++}`,
            phase: 'ENEMY_PLAY_RESOLVE',
            type: 'SCREEN_SHAKE',
          });
        } else if (eff.type === 'SINGLE_DAMAGE_AND_HERO') {
          const liveIdx = nextPlayerBoard.findIndex((u) => Boolean(u && !u.isDying));
          if (liveIdx >= 0 && nextPlayerBoard[liveIdx]) {
            const tgt = nextPlayerBoard[liveIdx]!;
            const calc = computeSingleHit(tgt, eff.value);
            const applied = applyHitCalc(
              tgt,
              calc,
              events,
              nextTags,
              'ENEMY_PLAY_RESOLVE',
              nextIdRef
            );
            nextTags = applied.tags;
            nextPlayerBoard[liveIdx] = applied.unit;
          }
          const heroDmg = eff.secondaryValue ?? 0;
          nextSla = Math.max(0, nextSla - heroDmg);
          if (heroDmg > 0) {
            nextTopThreatTags = addThreatDamage(
              nextTopThreatTags,
              card.threatTags ?? getCardThreatTags(card.templateId),
              heroDmg
            );
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'ENEMY_PLAY_RESOLVE',
              type: 'SLA_DAMAGE',
              targetId: 'PLAYER_SLA',
              value: heroDmg,
              text: `-${heroDmg} SLA`,
            });
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'ENEMY_PLAY_RESOLVE',
              type: 'SCREEN_SHAKE',
            });
          }
        } else if (eff.type === 'NETWORK_PARTITION') {
          // Combo 4: WebSocket + Heartbeat grants immunity to Network Partition!
          if (isSynergyActive(nextPlayerBoard, 'syn_ws_keepalive', state.activeStrategies)) {
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'ENEMY_PLAY_RESOLVE',
              type: 'SYNERGY_TRIGGERED',
              text: 'Combo! 長連線免疫隔離',
            });
          } else {
            if (card.templateId === 'network_partition') {
              const up = upsertHardIncident(
                nextActiveHardIncidents,
                'network_partition',
                state.turn
              );
              nextActiveHardIncidents = up.list;
            }
            if (state.activeSpec?.effects.partitionLocksPlay) {
              nextPartitionLock = true;
            }
            let bestIdx = -1;
            for (let i = 0; i < nextPlayerBoard.length; i++) {
              const u = nextPlayerBoard[i];
              if (!u || u.isDying || u.templateId === 'google_spanner') continue;
              if (bestIdx === -1 || u.atk > (nextPlayerBoard[bestIdx]?.atk ?? -1)) {
                bestIdx = i;
              }
            }
            if (bestIdx >= 0 && nextPlayerBoard[bestIdx]) {
              const target = nextPlayerBoard[bestIdx]!;
              nextPlayerBoard[bestIdx] = {
                ...target,
                silencedTurns: eff.value,
                canAttack: false,
              };
              nextTags = addTag(nextTags, 'STAGE6_SURVIVED_PARTITION');
              events.push({
                id: `evt_${nextIdRef.value++}`,
                phase: 'ENEMY_PLAY_RESOLVE',
                type: 'UNIT_PARTITIONED',
                targetId: target.instanceId,
                text: '網路分區隔離!',
              });
            }
          }
        }
      }
    }

    const prevSlaBeforePlay = state.sla;
    const playRes = applyMultiDcRescue(
      nextSla,
      state.maxSla,
      nextPlayerBoard,
      state.activeArchetypes,
      state.multiDcRescueUsed,
      events,
      'ENEMY_PLAY_RESOLVE',
      nextIdRef
    );
    nextPlayerBoard = playRes.board;
    const cb = checkCircuitBreaker(
      {
        sla: playRes.sla,
        circuitBreakerTriggered: state.circuitBreakerTriggered,
        slaPledgeSigned: state.slaPledgeSigned,
        deck: state.deck,
        hand: state.hand,
        fatigueCount: state.fatigueCount,
        pendingBonusMana: state.pendingBonusMana,
        actionTags: nextTags,
      },
      events,
      'ENEMY_PLAY_RESOLVE',
      nextIdRef
    );
    const playBreach = recordSlaBreachIfNeeded(
      state,
      prevSlaBeforePlay,
      cb.sla,
      events,
      'ENEMY_PLAY_RESOLVE',
      nextIdRef
    );

    const bossPlayLogBase = appendLog(
      state.battleLog,
      {
        turn: state.turn,
        actor: 'BOSS',
        actionType: card.kind === 'SPELL' ? 'SPELL' : 'PLAY_CARD',
        sourceName: card.name,
        sourceTemplateId: card.templateId,
        targetName: card.kind === 'SPELL' ? '我方場地' : '敵方場地',
        resultText: card.kind === 'SPELL' ? card.shortHint : `部署 ${card.atk}/${card.def}`,
      },
      nextIdRef
    );
    const bossPlayLog = appendSystemLogs(bossPlayLogBase, state.turn, events, nextIdRef);

    if (cb.sla <= 0) {
      return {
        ...state,
        sla: 0,
        fatigueCount: cb.fatigueCount,
        partitionLockActive: nextPartitionLock,
        activeHardIncidents: nextActiveHardIncidents,
        topThreatTagsTaken: nextTopThreatTags,
        board: nextPlayerBoard,
        boss: {
          ...state.boss,
          hp: nextBossHp,
          deck: nextBossDeck,
          mana: Math.max(0, state.boss.mana - card.cost),
          hand: nextBossHand,
          board: nextBossBoard,
          revealedCard: null,
          playsThisTurn: state.boss.playsThisTurn + 1,
        },
        chaosDefeatReason:
          state.mode === 'CHAOS_REVERSAL' ? 'PRESSURE_DEPLETED' : null,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'DEFEAT',
        resolutionStep: nextStep,
        pendingEvents: events,
        actionTags: cb.actionTags,
        battleLog: bossPlayLog,
        nextId: nextIdRef.value,
      };
    }

    return {
      ...state,
      sla: playRes.sla,
      fatigueCount: cb.fatigueCount,
      partitionLockActive: nextPartitionLock,
      activeHardIncidents: nextActiveHardIncidents,
      topThreatTagsTaken: nextTopThreatTags,
      deck: cb.deck,
      hand: cb.hand,
      circuitBreakerTriggered: cb.circuitBreakerTriggered,
      slaDamagedThisTurn: playBreach.slaDamagedThisTurn,
      slaCleanTurnsStreak: playBreach.slaCleanTurnsStreak,
      slaPenaltyPending: playBreach.slaPenaltyPending,
      multiDcRescueUsed: playRes.used,
      pendingBonusMana: cb.pendingBonusMana,
      board: nextPlayerBoard,
      boss: {
        ...state.boss,
        hp: nextBossHp,
        deck: nextBossDeck,
        mana: Math.max(0, state.boss.mana - card.cost),
        hand: nextBossHand,
        board: nextBossBoard,
        revealedCard: null,
        playsThisTurn: state.boss.playsThisTurn + 1,
      },
      pendingEnemyPlayCardId: null,
      phase: 'ENEMY_PLAY_RESOLVE',
      resolutionStep: nextStep,
      pendingEvents: events,
      actionTags: cb.actionTags,
      matchStats: nextMatchStats,
      battleLog: bossPlayLog,
      nextId: nextIdRef.value,
    };
  }

  if (state.phase === 'ENEMY_PLAY_RESOLVE') {
    if (state.boss.playsThisTurn < GAME_CONFIG.ENEMY_MAX_PLAYS_PER_TURN) {
      const nextCard = chooseBossCard(state);
      if (nextCard) {
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_PLAY_REVEAL',
          type: 'BOSS_CARD_REVEAL',
          text: nextCard.name,
        });
        return {
          ...state,
          boss: { ...state.boss, revealedCard: nextCard },
          pendingEnemyPlayCardId: nextCard.instanceId,
          phase: 'ENEMY_PLAY_REVEAL',
          resolutionStep: nextStep,
          pendingEvents: events,
          nextId: nextIdRef.value,
        };
      }
    }

    return {
      ...state,
      phase: 'ENEMY_ATTACK',
      enemyAttackCursor: 0,
      resolutionStep: nextStep,
      pendingEvents: [],
    };
  }

  if (state.phase === 'ENEMY_ATTACK') {
    let cursor = state.enemyAttackCursor;
    let attackerIdx = -1;
    while (cursor < state.boss.board.length) {
      const candidate = state.boss.board[cursor];
      if (
        candidate &&
        !candidate.isDying &&
        candidate.canAttack &&
        candidate.attacksLeft > 0 &&
        candidate.silencedTurns === 0
      ) {
        attackerIdx = cursor;
        break;
      }
      cursor++;
    }

    if (attackerIdx === -1) {
      return {
        ...state,
        phase: 'NEXT_TURN',
        resolutionStep: nextStep,
        pendingEvents: [],
      };
    }

    const attacker = state.boss.board[attackerIdx];
    if (!attacker) {
      return {
        ...state,
        phase: 'NEXT_TURN',
        resolutionStep: nextStep,
        pendingEvents: [],
      };
    }
    let nextBossBoard: BoardSlot[] = normalizeBoard(state.boss.board);
    let nextPlayerBoard: BoardSlot[] = normalizeBoard(state.board);
    let nextDeck = state.deck;
    let nextHand = state.hand;
    let nextBonusMana = state.pendingBonusMana;
    let nextSla = state.sla;
    let nextMatchStats = state.matchStats;
    let nextTopThreatTags = state.topThreatTagsTaken;

    // Calculate incoming damage with enemy Architect chain (capped ×1.5) & mitigations
    const enemyChainInfo =
      state.mode === 'CHAOS_REVERSAL'
        ? getEnemyChainAttackInfo(nextBossBoard, attacker)
        : { damage: attacker.atk, multiplier: 1.0, inChain: false };
    let incomingAtk = enemyChainInfo.damage;
    const enemyChainTag =
      enemyChainInfo.multiplier > 1
        ? ` (架構鏈 ×${enemyChainInfo.multiplier.toFixed(1)})`
        : '';
    let nextZeroDbMitigated = state.zeroDbMitigatedThisTurn;
    if (!nextZeroDbMitigated && state.activeArchetypes.includes('EDGE_CACHE')) {
      incomingAtk = Math.max(0, incomingAtk - 2);
      nextZeroDbMitigated = true;
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'ARCHETYPE_RESONANCE',
        text: '流派! 邊緣快取首攻 -2',
      });
    }
    // Combo 2: Bloom Filter + Redis halves crawler damage
    if (
      attacker.templateId === 'bot_crawler' &&
      isSynergyActive(nextPlayerBoard, 'syn_cache_penetration', state.activeStrategies)
    ) {
      incomingAtk = Math.ceil(incomingAtk / 2);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SYNERGY_TRIGGERED',
        text: 'Combo! 快取防穿透減傷',
      });
    }
    // Combo 6: API Gateway + Sliding Window mitigates Edge Spike (-2 dmg, +1 coin)
    if (
      attacker.templateId === 'edge_spike' &&
      isSynergyActive(nextPlayerBoard, 'syn_dual_ratelimit', state.activeStrategies)
    ) {
      incomingAtk = Math.max(1, incomingAtk - 2);
      nextBonusMana += 1;
      nextMatchStats = { ...nextMatchStats, blockedEdgeSpikeDualLimit: true };
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SYNERGY_TRIGGERED',
        text: 'Combo! 雙層限流 +1金幣',
      });
    }
    // Combo 9: Cloudflare CDN + Adaptive HLS caps 4K Egress at 3
    if (
      attacker.templateId === 'cdn_egress_bill' &&
      isSynergyActive(nextPlayerBoard, 'syn_cdn_abr', state.activeStrategies)
    ) {
      incomingAtk = Math.min(3, incomingAtk);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SYNERGY_TRIGGERED',
        text: 'Combo! 影音省流上限3',
      });
    }

    const noise = state.activeSpec?.effects.enemyNoiseDamage ?? 0;
    if (noise > 0) {
      nextSla = Math.max(0, nextSla - noise);
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SLA_DAMAGE',
        targetId: 'PLAYER_SLA',
        value: noise,
        text: `-${noise} 穿透`,
      });
    }

    const livePlayer = nextPlayerBoard
      .map((u, i) => (u && !u.isDying ? { u, i } : null))
      .filter((x): x is { u: BoardUnit; i: number } => x !== null);
    const tauntEntries = livePlayer.filter(({ u }) => u.keyword === 'Taunt');

    const bypassWithoutTaunt =
      state.mode === 'DAILY' ||
      state.mode === 'ENDLESS' ||
      state.mode === 'CHAOS_REVERSAL' ||
      (state.mode === 'CAMPAIGN' && state.stage >= 3);

    let targetPlayerIdx = -1;
    if (tauntEntries.length > 0) {
      targetPlayerIdx = tauntEntries[0].i;
      nextTags = addTag(nextTags, 'TAUNT_ABSORBED');
    } else if (!bypassWithoutTaunt && livePlayer.length > 0) {
      const killEntry = livePlayer.find(
        ({ u }) => u.def <= incomingAtk && u.shield === 0
      );
      if (killEntry) targetPlayerIdx = killEntry.i;
    }

    let bossAtkTargetName = state.mode === 'CHAOS_REVERSAL' ? '混亂壓力' : 'SLA';
    let bossAtkTargetTemplateId: string | undefined;
    let bossAtkResult =
      state.mode === 'CHAOS_REVERSAL'
        ? `SLA -${incomingAtk}${enemyChainTag}`
        : `SLA -${incomingAtk}`;

    if (targetPlayerIdx >= 0 && nextPlayerBoard[targetPlayerIdx]) {
      const defender = nextPlayerBoard[targetPlayerIdx]!;
      bossAtkTargetName = defender.name;
      bossAtkTargetTemplateId = defender.templateId;
      const defCalc = computeSingleHit(defender, incomingAtk);
      bossAtkResult = formatHitSummary(defender.name, defCalc);
      if (defCalc.damageTaken > 0) {
        nextTopThreatTags = addThreatDamage(
          nextTopThreatTags,
          attacker.threatTags ?? getCardThreatTags(attacker.templateId),
          defCalc.damageTaken
        );
      }
      const atkCalc = computeSingleHit(attacker, defender.atk);

      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'UNIT_CLASH',
        sourceId: attacker.instanceId,
        targetId: defender.instanceId,
      });

      const defApplied = applyHitCalc(
        defender,
        defCalc,
        events,
        nextTags,
        'ENEMY_ATTACK',
        nextIdRef
      );
      nextTags = defApplied.tags;

      const atkApplied = applyHitCalc(
        { ...attacker, canAttack: false, attacksLeft: 0 },
        atkCalc,
        events,
        nextTags,
        'ENEMY_ATTACK',
        nextIdRef
      );
      nextTags = atkApplied.tags;

      if (
        defApplied.rebornTriggered &&
        defender.templateId === 'dlq_retry' &&
        isSynergyActive(nextPlayerBoard, 'syn_kafka_dlq')
      ) {
        const drawn = drawCards(nextDeck, nextHand, 1);
        nextDeck = drawn.deck;
        nextHand = drawn.hand;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'ENEMY_ATTACK',
          type: 'SYNERGY_TRIGGERED',
          targetId: defender.instanceId,
          text: 'Combo! 削峰重試抽 1 牌',
        });
      }

      // Mark dying units in-place — purged after 280ms shatter animation!
      nextPlayerBoard[targetPlayerIdx] = defApplied.unit;
      nextBossBoard[attackerIdx] = atkApplied.unit;
      if (
        state.stage === 11 &&
        attacker.templateId === 'celebrity_hotkey' &&
        Boolean(atkApplied.unit.isDying) &&
        hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'fanout_write') &&
        hasActiveComponent(nextPlayerBoard, state.activeStrategies, 'fanout_read')
      ) {
        nextMatchStats = { ...nextMatchStats, defeatedCelebrityWithHybrid: true };
      }
      cursor = attackerIdx + 1;
    } else {
      nextSla = Math.max(0, nextSla - incomingAtk);
      nextTopThreatTags = addThreatDamage(
        nextTopThreatTags,
        attacker.threatTags ?? getCardThreatTags(attacker.templateId),
        incomingAtk
      );
      nextBossBoard[attackerIdx] = { ...attacker, canAttack: false, attacksLeft: 0 };
      cursor = attackerIdx + 1;
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SLA_DAMAGE',
        sourceId: attacker.instanceId,
        targetId: 'PLAYER_SLA',
        value: incomingAtk,
        text: `-${incomingAtk} SLA`,
      });
      events.push({
        id: `evt_${nextIdRef.value++}`,
        phase: 'ENEMY_ATTACK',
        type: 'SCREEN_SHAKE',
      });
    }

    const prevSlaBeforeAtk = state.sla;
    const atkRes = applyMultiDcRescue(
      nextSla,
      state.maxSla,
      nextPlayerBoard,
      state.activeArchetypes,
      state.multiDcRescueUsed,
      events,
      'ENEMY_ATTACK',
      nextIdRef
    );
    nextPlayerBoard = atkRes.board;
    const cb = checkCircuitBreaker(
      {
        sla: atkRes.sla,
        circuitBreakerTriggered: state.circuitBreakerTriggered,
        slaPledgeSigned: state.slaPledgeSigned,
        deck: nextDeck,
        hand: nextHand,
        fatigueCount: state.fatigueCount,
        pendingBonusMana: nextBonusMana,
        actionTags: nextTags,
      },
      events,
      'ENEMY_ATTACK',
      nextIdRef
    );
    const atkBreach = recordSlaBreachIfNeeded(
      state,
      prevSlaBeforeAtk,
      cb.sla,
      events,
      'ENEMY_ATTACK',
      nextIdRef
    );

    const bossAtkLogBase = appendLog(
      state.battleLog,
      {
        turn: state.turn,
        actor: 'BOSS',
        actionType: 'ATTACK',
        sourceName: attacker.name,
        sourceTemplateId: attacker.templateId,
        targetName: bossAtkTargetName,
        targetTemplateId: bossAtkTargetTemplateId,
        resultText: bossAtkResult,
      },
      nextIdRef
    );
    const bossAtkLog = appendSystemLogs(bossAtkLogBase, state.turn, events, nextIdRef);

    if (cb.sla <= 0) {
      return {
        ...state,
        sla: 0,
        fatigueCount: cb.fatigueCount,
        board: nextPlayerBoard,
        topThreatTagsTaken: nextTopThreatTags,
        boss: { ...state.boss, board: nextBossBoard },
        chaosDefeatReason:
          state.mode === 'CHAOS_REVERSAL' ? 'PRESSURE_DEPLETED' : null,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'DEFEAT',
        resolutionStep: nextStep,
        pendingEvents: events,
        actionTags: cb.actionTags,
        battleLog: bossAtkLog,
        nextId: nextIdRef.value,
      };
    }

    return {
      ...state,
      sla: atkRes.sla,
      fatigueCount: cb.fatigueCount,
      deck: cb.deck,
      hand: cb.hand,
      circuitBreakerTriggered: cb.circuitBreakerTriggered,
      slaDamagedThisTurn: atkBreach.slaDamagedThisTurn,
      slaCleanTurnsStreak: atkBreach.slaCleanTurnsStreak,
      slaPenaltyPending: atkBreach.slaPenaltyPending,
      zeroDbMitigatedThisTurn: nextZeroDbMitigated,
      multiDcRescueUsed: atkRes.used,
      pendingBonusMana: cb.pendingBonusMana,
      topThreatTagsTaken: nextTopThreatTags,
      board: nextPlayerBoard,
      boss: { ...state.boss, board: nextBossBoard },
      enemyAttackCursor: cursor,
      resolutionStep: nextStep,
      pendingEvents: events,
      actionTags: cb.actionTags,
      matchStats: nextMatchStats,
      battleLog: bossAtkLog,
      nextId: nextIdRef.value,
    };
  }

  if (state.phase === 'NEXT_TURN') {
    const nextTurn = state.turn + 1;
    const chaosLimit = state.chaosMaxTurns ?? GAME_CONFIG.CHAOS_MAX_TURNS;
    if (state.mode === 'CHAOS_REVERSAL' && nextTurn > chaosLimit) {
      return {
        ...state,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'DEFEAT',
        chaosDefeatReason: 'TURN_LIMIT',
        resolutionStep: nextStep,
        pendingEvents: events,
        nextId: nextIdRef.value,
      };
    }
    const cap = getEffectiveMaxManaCap(state);
    const nextMaxMana = Math.min(cap, state.maxMana + 1);
    const penalty = state.slaPenaltyPending ? -1 : 0;
    const drawn = drawCards(state.deck, state.hand, 1);
    const fat = applyFatigue(
      state.sla,
      state.fatigueCount,
      drawn.fatigueDraws,
      'PLAYER_SLA',
      events,
      'NEXT_TURN',
      nextIdRef,
      hasRelic(state, 'pagerduty_alerts') ? 2 : 0
    );

    // Check SLA breach from fatigue draw before evaluating clean-turn contract streak
    const fatBreach = recordSlaBreachIfNeeded(
      state,
      state.sla,
      fat.hp,
      events,
      'NEXT_TURN',
      nextIdRef
    );
    const fatRes = applyMultiDcRescue(
      fat.hp,
      state.maxSla,
      state.board,
      state.activeArchetypes,
      state.multiDcRescueUsed,
      events,
      'NEXT_TURN',
      nextIdRef
    );

    // Dynamic 99.999% SLA Contract: 2 consecutive clean turns => +2 Budget & +1/+1 all!
    let nextCleanStreak = fatBreach.slaCleanTurnsStreak;
    let nextRewardsCount = state.slaContractRewardsCount;
    let contractBonusMana = 0;
    let contractBoardBuff = 0;
    if (state.slaPledgeSigned && !fatBreach.slaDamagedThisTurn) {
      nextCleanStreak += 1;
      if (nextCleanStreak >= 2) {
        nextCleanStreak = 0;
        nextRewardsCount += 1;
        contractBonusMana = 2;
        contractBoardBuff = 1;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'NEXT_TURN',
          type: 'SLA_CONTRACT_REWARD',
          targetId: 'PLAYER_SLA',
          text: '✅ SLA 契約達標！+2 金幣、全體 +1/+1',
        });
      }
    }

    const hasSpiderTrap =
      state.mode !== 'CHAOS_REVERSAL' &&
      state.boss.board.some((u) => u && !u.isDying && u.templateId === 'spider_trap');
    const hasClockSkew =
      state.mode !== 'CHAOS_REVERSAL' &&
      state.boss.board.some((u) => u && !u.isDying && u.templateId === 'clock_skew');
    const hasThunderingHerd =
      state.mode !== 'CHAOS_REVERSAL' &&
      state.activeHardIncidents.some((inc) => inc.templateId === 'thundering_herd');

    let nextTopThreatTags = state.topThreatTagsTaken;
    let trapSlaDmg = 0;
    let trapManaDrain = 0;
    if (hasSpiderTrap) {
      if (nextMaxMana + state.pendingBonusMana + penalty + contractBonusMana > 1) {
        trapManaDrain = 1;
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'NEXT_TURN',
          type: 'SLA_CONTRACT_PENALTY',
          text: 'Spider Trap: -1 Budget',
        });
      } else {
        trapSlaDmg = 2;
        nextTopThreatTags = addThreatDamage(nextTopThreatTags, ['EDGE_ABUSE'], trapSlaDmg);
        events.push({
          id: `evt_${nextIdRef.value++}`,
          phase: 'NEXT_TURN',
          type: 'SLA_DAMAGE',
          targetId: 'PLAYER_SLA',
          value: trapSlaDmg,
          text: 'Spider Trap: -2 SLA',
        });
      }
    }

    const nextMana = Math.max(
      1,
      Math.min(
        12,
        nextMaxMana + state.pendingBonusMana + penalty + contractBonusMana - trapManaDrain
      )
    );

    const clockSkewTargetIdx = hasClockSkew
      ? state.board.findIndex((u) => Boolean(u && !u.isDying && u.atk > 1))
      : -1;

    // Daily Modifier: FLAKY_NETWORK forces a 1-turn Network Partition every 3 turns
    let forcedPartitionIdx = -1;
    if (
      state.dailyChallenge?.modifier.id === 'FLAKY_NETWORK' &&
      nextTurn % 3 === 0
    ) {
      let maxAtk = -1;
      state.board.forEach((u, i) => {
        if (u && !u.isDying && u.templateId !== 'google_spanner' && u.atk > maxAtk) {
          maxAtk = u.atk;
          forcedPartitionIdx = i;
        }
      });
    }

    const hasS3DeltaCombo = isSynergyActive(
      state.board,
      'syn_s3_delta',
      state.activeStrategies
    );
    const refreshUnits = (units: readonly BoardSlot[], isPlayer: boolean): BoardSlot[] =>
      normalizeBoard(units).map((u, idx) => {
        if (!u || u.isDying) return null;
        const hitFlaky = isPlayer && idx === forcedPartitionIdx;
          const nextSilenced = hitFlaky ? 1 : Math.max(0, u.silencedTurns - 1);
          if (hitFlaky) {
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'NEXT_TURN',
              type: 'UNIT_PARTITIONED',
              targetId: u.instanceId,
              text: '網路不穩隔離!',
            });
          }
          const refillDelta =
            isPlayer && hasS3DeltaCombo && u.templateId === 'delta_sync' && u.shield < u.maxShield;
          if (refillDelta) {
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'NEXT_TURN',
              type: 'SYNERGY_TRIGGERED',
              targetId: u.instanceId,
              text: 'Combo! 增量護盾補回',
            });
          }
          const buff = isPlayer ? contractBoardBuff : 0;
          const skewDrop = isPlayer && idx === clockSkewTargetIdx ? 1 : 0;
          if (skewDrop > 0) {
            events.push({
              id: `evt_${nextIdRef.value++}`,
              phase: 'NEXT_TURN',
              type: 'UNIT_DAMAGED',
              targetId: u.instanceId,
              text: 'Clock Skew: -1 ATK',
            });
          }
          const herdShield =
            !isPlayer && hasThunderingHerd
              ? Math.max(u.shield, GAME_CONFIG.THUNDERING_HERD_SHIELD_VALUE)
              : u.shield;
          return {
            ...u,
            atk: Math.max(1, u.atk + buff - skewDrop),
            def: u.def + buff,
            maxDef: u.maxDef + buff,
            maxShield: Math.max(u.maxShield, herdShield),
            silencedTurns: nextSilenced,
            canAttack: nextSilenced === 0,
            attacksLeft: nextSilenced === 0 ? 1 : 0,
            shield: refillDelta ? u.maxShield : herdShield,
          };
        });

    const cb = checkCircuitBreaker(
      {
        sla: Math.max(0, fatRes.sla - trapSlaDmg),
        circuitBreakerTriggered: state.circuitBreakerTriggered,
        slaPledgeSigned: state.slaPledgeSigned,
        deck: drawn.deck,
        hand: drawn.hand,
        fatigueCount: fat.fatigueCount,
        pendingBonusMana: 0,
        actionTags: nextTags,
      },
      events,
      'NEXT_TURN',
      nextIdRef
    );

    const nextTurnLog = appendSystemLogs(state.battleLog, nextTurn, events, nextIdRef);

    if (cb.sla <= 0) {
      return {
        ...state,
        sla: 0,
        fatigueCount: cb.fatigueCount,
        chaosDefeatReason:
          state.mode === 'CHAOS_REVERSAL' ? 'PRESSURE_DEPLETED' : null,
        phase: 'GAME_OVER',
        screen: 'GAME_OVER',
        result: 'DEFEAT',
        resolutionStep: nextStep,
        pendingEvents: events,
        actionTags: cb.actionTags,
        battleLog: nextTurnLog,
        nextId: nextIdRef.value,
      };
    }

    return {
      ...state,
      turn: nextTurn,
      phase: 'PLAYER_TURN',
      sla: cb.sla,
      fatigueCount: cb.fatigueCount,
      circuitBreakerTriggered: cb.circuitBreakerTriggered,
      slaCleanTurnsStreak: nextCleanStreak,
      slaDamagedThisTurn: false,
      slaContractRewardsCount: nextRewardsCount,
      slaPenaltyPending: false,
      resolutionStep: nextStep,
      maxMana: nextMaxMana,
      mana: nextMana,
      scaleUpUsedThisTurn: false,
      manualHotfixUsedThisTurn: false,
      topThreatTagsTaken: nextTopThreatTags,
      pendingBonusMana: cb.pendingBonusMana,
      deck: cb.deck,
      hand: cb.hand,
      board: refreshUnits(fatRes.board, true),
      cardsPlayedThisTurn: 0,
      zeroDbMitigatedThisTurn: false,
      asyncPeakSpellDrawUsedThisTurn: false,
      cloudNativeRefundUsedThisTurn: false,
      multiDcRescueUsed: fatRes.used,
      eventDrivenTriggeredThisTurn: false,
      resilienceTriggersThisTurn: 0,
      boss: {
        ...state.boss,
        board: refreshUnits(state.boss.board, false),
        revealedCard: null,
        playsThisTurn: 0,
        scaleUpUsedThisTurn: false,
      },
      enemyAttackCursor: 0,
      pendingEnemyPlayCardId: null,
      pendingEvents: events,
      actionTags: cb.actionTags,
      battleLog: nextTurnLog,
      nextId: nextIdRef.value,
    };
  }

  return state;
}

/**
 * Starts a fresh "From 0 to IPO" Endless On-Call run on Wave 1 with the 10-card starter deck.
 */
export function createEndlessRunState(seed: number = Date.now()): GameState {
  const base = createInitialState(1, seed, true);
  const wave = 1;
  const rng = createRng(seed);
  let nextId = base.nextId;

  const bossCfg = buildEndlessBossForWave(wave, seed);
  const rawPlayerDeck = ENDLESS_STARTER_DECK.map((tpl) =>
    makeCardInstance(PLAYER_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledPlayer = shuffle(rawPlayerDeck, rng);
  const pDraw = drawCards(shuffledPlayer, [], GAME_CONFIG.INITIAL_HAND_SIZE);

  const rawBossDeck = bossCfg.deckTemplateIds.map((tpl) =>
    makeCardInstance(BOSS_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledBoss = shuffle(rawBossDeck, rng);
  const bDraw = drawCards(shuffledBoss, [], GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);
  const avail = getAvailabilityInfo(wave);

  return {
    ...base,
    mode: 'ENDLESS',
    screen: 'COMBAT',
    endlessRun: {
      wave,
      runDeckIds: [...ENDLESS_STARTER_DECK],
      relics: [],
      rewardCards: [],
      rewardRelics: [],
      cardPicked: false,
      relicPicked: false,
      availabilityLabel: avail.current,
      nextAvailabilityLabel: avail.next,
    },
    deck: pDraw.deck,
    hand: pDraw.hand,
    boss: {
      ...base.boss,
      id: `endless_w${wave}`,
      archetype: bossCfg.archetype,
      chapter: `Wave ${wave}`,
      name: bossCfg.name,
      title: bossCfg.signatureThreat,
      hp: bossCfg.hp,
      maxHp: bossCfg.hp,
      mana: 1,
      maxMana: 1,
      deck: bDraw.deck,
      hand: bDraw.hand,
      board: [],
      revealedCard: null,
      playsThisTurn: 0,
      signatureThreat: bossCfg.signatureThreat,
      fatigueCount: 0,
      taunts: bossCfg.taunts,
    },
    nextId,
  };
}

/**
 * Transitions Endless run to the next wave, preserving runDeckIds & relics and healing SLA +25.
 */
export function advanceEndlessToNextWave(
  state: GameState,
  seed: number = Date.now()
): GameState {
  if (!state.endlessRun) return state;
  const nextWave = state.endlessRun.wave + 1;
  const rng = createRng(seed + nextWave * 1013);
  let nextId = state.nextId + 1;
  const relics = state.endlessRun.relics;

  const bossCfg = buildEndlessBossForWave(nextWave, seed);
  const rawPlayerDeck = state.endlessRun.runDeckIds.map((tpl) =>
    makeCardInstance(PLAYER_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledPlayer = shuffle(rawPlayerDeck, rng);
  const openingDrawCount =
    GAME_CONFIG.INITIAL_HAND_SIZE +
    (relics.includes('chaos_engineering') ? 1 : 0);
  const pDraw = drawCards(shuffledPlayer, [], openingDrawCount);

  const rawBossDeck = bossCfg.deckTemplateIds.map((tpl) =>
    makeCardInstance(BOSS_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledBoss = shuffle(rawBossDeck, rng);
  const bDraw = drawCards(shuffledBoss, [], GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);

  const turn1Mana =
    GAME_CONFIG.INITIAL_MANA + (relics.includes('aws_free_tier') ? 1 : 0);
  const healedSla = Math.min(state.maxSla, state.sla + GAME_CONFIG.ENDLESS_WAVE_HEAL);
  const avail = getAvailabilityInfo(nextWave);

  return {
    ...state,
    mode: 'ENDLESS',
    screen: 'COMBAT',
    turn: 1,
    phase: 'PLAYER_TURN',
    result: null,
    resolutionStep: state.resolutionStep + 1,
    partitionLockActive: false,
    revealedEnemyCardId: null,
    triggeredSynergies: [],
    activeStrategies: [],
    slaPledgeSigned: false,
    slaPledgeBossBuffed: false,
    slaCleanTurnsStreak: 0,
    slaDamagedThisTurn: false,
    slaContractRewardsCount: 0,
    slaPenaltyPending: false,
    sla: healedSla,
    circuitBreakerTriggered: false,
    mana: turn1Mana,
    maxMana: turn1Mana,
    pendingBonusMana: 0,
    unspentManaLastTurn: 0,
    hotfixPoints: GAME_CONFIG.INITIAL_HOTFIX_POINTS,
    scaleUpUsedThisTurn: false,
    deck: pDraw.deck,
    hand: pDraw.hand,
    board: createEmptyBoard(),
    fatigueCount: 0,
    activeHardIncidents: [],
    manualHotfixUsedThisTurn: false,
    countersTriggeredCount: 0,
    topThreatTagsTaken: createEmptyThreatTagStats(),
    endlessRun: {
      ...state.endlessRun,
      wave: nextWave,
      rewardCards: [],
      rewardRelics: [],
      cardPicked: false,
      relicPicked: false,
      availabilityLabel: avail.current,
      nextAvailabilityLabel: avail.next,
    },
    boss: {
      ...state.boss,
      id: `endless_w${nextWave}`,
      archetype: bossCfg.archetype,
      chapter: `Wave ${nextWave}`,
      name: bossCfg.name,
      title: bossCfg.signatureThreat,
      hp: bossCfg.hp,
      maxHp: bossCfg.hp,
      mana: 1,
      maxMana: 1,
      deck: bDraw.deck,
      hand: bDraw.hand,
      board: createEmptyBoard(),
      revealedCard: null,
      playsThisTurn: 0,
      signatureThreat: bossCfg.signatureThreat,
      fatigueCount: 0,
      taunts: bossCfg.taunts,
    },
    selectedHandCardId: null,
    selectedAttackerId: null,
    hoveredTargetId: null,
    enemyAttackCursor: 0,
    pendingEnemyPlayCardId: null,
    pendingEvents: [],
    nextId,
  };
}

export function pickEndlessRewardCard(
  state: GameState,
  templateId: string,
  seed: number = Date.now()
): GameState {
  if (!state.endlessRun || state.endlessRun.cardPicked) return state;
  if (!PLAYER_CARD_CATALOG[templateId]) return state;

  const updated: GameState = {
    ...state,
    endlessRun: {
      ...state.endlessRun,
      runDeckIds: [...state.endlessRun.runDeckIds, templateId],
      cardPicked: true,
    },
  };

  if (updated.endlessRun!.relicPicked || updated.endlessRun!.rewardRelics.length === 0) {
    return advanceEndlessToNextWave(updated, seed);
  }
  return updated;
}

export function pickEndlessRewardRelic(
  state: GameState,
  relicId: RelicId,
  seed: number = Date.now()
): GameState {
  if (!state.endlessRun || !state.endlessRun.cardPicked || state.endlessRun.relicPicked) {
    return state;
  }
  const nextRelics = state.endlessRun.relics.includes(relicId)
    ? state.endlessRun.relics
    : [...state.endlessRun.relics, relicId];
  const updated: GameState = {
    ...state,
    endlessRun: {
      ...state.endlessRun,
      relics: nextRelics,
      relicPicked: true,
    },
  };
  return advanceEndlessToNextWave(updated, seed);
}

/**
 * Starts a deterministic Daily P0 Incident seeded by `YYYY-MM-DD`.
 * Uses player's custom 20-card deck if valid, otherwise falls back to DAILY_DEFAULT_DECK.
 */
export function createDailyIncidentState(
  dateStr: string = getTodayDateString(),
  customDeckIds?: string[]
): GameState {
  const daily = getDailyChallenge(dateStr);
  const isCustomValid =
    Array.isArray(customDeckIds) &&
    customDeckIds.length === GAME_CONFIG.DECK_SIZE &&
    customDeckIds.every((id) => Boolean(PLAYER_CARD_CATALOG[id]));
  const deckToUse = isCustomValid ? customDeckIds! : DAILY_DEFAULT_DECK;

  const base = createInitialState(16, daily.seed, true, deckToUse);
  const rng = createRng(daily.seed + 77);
  let nextId = base.nextId;

  const rawBossDeck = daily.deckTemplateIds.map((tpl) =>
    makeCardInstance(BOSS_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledBoss = shuffle(rawBossDeck, rng);
  const bDraw = drawCards(shuffledBoss, [], GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);

  // Apply Daily Modifiers
  const modId = daily.modifier.id;
  if (modId === 'DOUBLE_11_SPIKE') {
    bDraw.hand.push(makeCardInstance(BOSS_CARD_CATALOG, 'thundering_herd', nextId++));
  }
  const startSla = modId === 'SLO_CRUNCH' ? 80 : base.sla;
  const startMana = modId === 'SLO_CRUNCH' ? base.mana + 1 : base.mana;
  const bossStartMana = modId === 'DDOS_MONDAY' ? 2 : 1;

  return {
    ...base,
    mode: 'DAILY',
    screen: 'COMBAT',
    dailyChallenge: daily,
    sla: startSla,
    maxSla: startSla,
    mana: startMana,
    maxMana: startMana,
    boss: {
      ...base.boss,
      id: `daily_${dateStr}`,
      archetype: daily.bossArchetype,
      chapter: `Daily ${dateStr}`,
      name: daily.bossName,
      title: `${daily.modifier.name}：${daily.modifier.description}`,
      hp: daily.bossHp,
      maxHp: daily.bossHp,
      mana: bossStartMana,
      maxMana: bossStartMana,
      deck: bDraw.deck,
      hand: bDraw.hand,
      board: [],
      revealedCard: null,
      playsThisTurn: 0,
      signatureThreat: `${daily.modifier.name}：${daily.modifier.description}`,
      fatigueCount: 0,
      taunts: daily.taunts,
    },
    nextId,
  };
}

/**
 * Starts a Chaos Reversal (Red Team) duel for Stage 8..16 using BOTH sides' fixed 20-card decks.
 * Strictly ignores player custom decks & gacha collection ownership.
 */
export function createChaosReversalState(
  stage: StageNumber,
  seed: number = Date.now()
): GameState {
  if (!isChaosEligibleStage(stage)) {
    throw new Error(`Chaos Reversal mode is only available for Stage 8–16 (got ${stage})`);
  }
  const cfg = CHAOS_REVERSAL_CONFIGS[stage];
  const base = createInitialState(stage, seed, true);
  const rng = createRng(seed);
  let nextId = base.nextId;

  const rawChaosDeck = cfg.chaosDeck.map((tpl) =>
    makeCardInstance(BOSS_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledChaos = shuffle(rawChaosDeck, rng);
  const pDraw = drawCards(shuffledChaos, [], GAME_CONFIG.INITIAL_HAND_SIZE);

  const rawArchDeck = cfg.architectDeck.map((tpl) =>
    makeCardInstance(PLAYER_CARD_CATALOG, tpl, nextId++)
  );
  const shuffledArch = shuffle(rawArchDeck, rng);
  const bDraw = drawCards(shuffledArch, [], GAME_CONFIG.INITIAL_BOSS_HAND_SIZE);

  return {
    ...base,
    mode: 'CHAOS_REVERSAL',
    screen: 'COMBAT',
    archChainEnabled: false,
    chaosMaxTurns: GAME_CONFIG.CHAOS_MAX_TURNS,
    totalArchitectSlaDamage: 0,
    chaosDefeatReason: null,
    sla: cfg.chaosHp,
    maxSla: cfg.chaosHp,
    circuitBreakerTriggered: false,
    slaPledgeSigned: false,
    mana: GAME_CONFIG.INITIAL_MANA,
    maxMana: GAME_CONFIG.INITIAL_MANA,
    deck: pDraw.deck,
    hand: pDraw.hand,
    board: createEmptyBoard(),
    activeArchetypes: [],
    activeArchetype: null,
    edgeCacheFirstShieldUsed: false,
    asyncPeakSpellDrawUsedThisTurn: false,
    cloudNativeRefundUsedThisTurn: false,
    multiDcRescueUsed: false,
    hasEventDrivenCard: false,
    boss: {
      ...base.boss,
      id: `chaos_arch_${stage}`,
      archetype: 'engineer',
      chapter: `Ch. ${stage}`,
      name: `Ch. ${stage} 系統架構師`,
      title: `Chaos Reversal · Ch. ${stage}`,
      hp: cfg.architectSla,
      maxHp: cfg.architectSla,
      mana: GAME_CONFIG.INITIAL_MANA,
      maxMana: GAME_CONFIG.INITIAL_MANA,
      deck: bDraw.deck,
      hand: bDraw.hand,
      board: createEmptyBoard(),
      revealedCard: null,
      playsThisTurn: 0,
      hotfixPoints: GAME_CONFIG.INITIAL_HOTFIX_POINTS,
      scaleUpUsedThisTurn: false,
      signatureThreat: 'T1→T5 架構鏈防衛 · 上限 ×1.5',
      fatigueCount: 0,
      taunts: [
        '我的架構鏈準備好了，放馬過來！',
        '12 回合內打不穿，這個週五就準時上線！',
        '限流、快取、多活全開，穩如磐石！',
      ],
    },
    nextId,
  };
}

export interface AbortDeploymentResult {
  nextState: GameState;
  returnLobbyTab: 'BATTLE' | 'ENDLESS';
  bonusAwarded: 0;
}

/**
 * Safely aborts any active match across CAMPAIGN, CHAOS_REVERSAL, ENDLESS, or DAILY:
 * - Strictly awards $0 (never triggers defeat overtime pay).
 * - Clears all transient match flags (including 99.999% SLA pledge, pending penalties, active spec).
 * - Returns to the corresponding lobby screen (BRIEFING) with clean state.
 */
export function abortDeployment(
  state: GameState,
  seed: number = Date.now()
): AbortDeploymentResult {
  const returnLobbyTab: 'BATTLE' | 'ENDLESS' =
    state.mode === 'ENDLESS' ? 'ENDLESS' : 'BATTLE';
  const fresh = createInitialState(state.stage, seed, false);
  return {
    nextState: {
      ...fresh,
      screen: 'BRIEFING',
      phase: 'PLAYER_TURN',
      result: null,
      slaPledgeSigned: false,
      slaPledgeBossBuffed: false,
      slaCleanTurnsStreak: 0,
      slaDamagedThisTurn: false,
      slaPenaltyPending: false,
      partitionLockActive: false,
      activeSpec: null,
      endlessRun: null,
      dailyChallenge: null,
      chaosDefeatReason: null,
      totalArchitectSlaDamage: 0,
      battleLog: [],
    },
    returnLobbyTab,
    bonusAwarded: 0,
  };
}

/** Synchronous helper for unit tests: auto-purges dying units between steps */
export function resolveFullEnemyTurn(state: GameState): GameState {
  let current = purgeDeadUnits(startEndTurn(state));
  let safety = 0;
  while (
    current.phase !== 'PLAYER_TURN' &&
    current.phase !== 'GAME_OVER' &&
    safety < 35
  ) {
    current = purgeDeadUnits(advanceEnemyPhase(current));
    safety++;
  }
  return purgeDeadUnits(current);
}
