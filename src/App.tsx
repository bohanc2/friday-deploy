import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Flame,
  Layers,
  LogOut,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Wrench,
  Zap,
} from 'lucide-react';
import { audioMixer } from './audio/audioMixer';
import { bgm } from './audio/bgm';
import { sfx } from './audio/sfx';
import { BossAvatar } from './components/BossAvatar';
import { CardArt, EnemyCardBack } from './components/CardArt';
import { DeckPile } from './components/DeckPile';
import { EndlessRewardModal } from './components/EndlessRewardModal';
import { HistoryBar } from './components/HistoryBar';
import { LoadingOverlay } from './components/LoadingOverlay';
import { OnboardingTutorial } from './components/OnboardingTutorial';
import { SettingsModal } from './components/SettingsModal';
import { KeywordBadge } from './components/KeywordBadge';
import { P0IncidentModal } from './components/P0IncidentModal';
import { TutorialRewardModal } from './components/Phase2TutorialOverlay';
import { PhysicalCard } from './components/PhysicalCard';
import { ProblemTagBadge } from './components/ProblemTagBadge';
import { SpecSelectModal } from './components/SpecSelectModal';
import { StageBriefing } from './components/StageBriefing';
import { TargetingOverlay } from './components/TargetingOverlay';
import { TitleScreen } from './components/TitleScreen';
import {
  ARCH_TIERS,
  computeArchitectureChain,
  getArchTierBadge,
  getStepMultiplierLabel,
  getUnitArchTier,
  getUnitChainAttackInfo,
} from './engine/architectureChain';
import {
  abortDeployment,
  advanceEnemyPhase,
  applyHotfix,
  applyManualHotfix,
  applySpecDecision,
  canApplyHotfix,
  canPlayCard,
  canScaleUp,
  canSignSlaPledge,
  createChaosReversalState,
  createDailyIncidentState,
  createEndlessRunState,
  createInitialState,
  executeUnitAttack,
  getEffectiveCardCost,
  getValidTargets,
  hasDyingUnits,
  isHotfixUnlocked,
  openSpecSelect,
  peekNextEnemyAttack,
  pickEndlessRewardCard,
  pickEndlessRewardRelic,
  playCard,
  previewCombat,
  purgeDeadUnits,
  selectAttacker,
  setHoveredTarget,
  signSlaPledge,
  startEndTurn,
} from './engine/combatEngine';
import { generatePostBattleReview } from './engine/reviewGenerator';
import {
  BoardUnit,
  CardInstance,
  CombatEvent,
  GAME_CONFIG,
  GameState,
  ProblemTag,
  StageNumber,
} from './types/game';
import { ARCHETYPE_MAP } from './data/archetypes';
import {
  findMatchingProblemTags,
  getCardSolvesReason,
  getCardSolvesTags,
  getCardThreatTags,
} from './data/problemTags';
import {
  canUseManualHotfix,
  evaluateUnitCounter,
  getRecommendedCounterCards,
  getTopThreatTags,
} from './engine/problemCounters';
import { LoadingQuote, getNextLoadingQuote } from './data/loadingQuotes';
import {
  ACHIEVEMENT_MAP,
  AchievementDef,
  AchievementId,
  evaluateNewAchievements,
} from './data/achievements';
import {
  loadUnlockedAchievements,
  mergeUnlockedAchievements,
} from './utils/achievements';
import { PLAYER_CARD_CATALOG, getCardsUnlockedAtStage } from './data/cards';
import { getTodayDateString } from './data/daily';
import { RELIC_CATALOG } from './data/endless';
import {
  DailyProgress,
  loadDailyProgress,
  markDailyCompleted,
} from './utils/dailyProgress';
import {
  EndlessProgress,
  loadEndlessProgress,
  recordEndlessRun,
} from './utils/endlessProgress';
import { evaluateArchitectureGrade } from './engine/gradeEvaluator';
import { GachaPullResult, performGachaPull } from './engine/gacha';
import {
  PlayerCollection,
  craftCard,
  disenchantAllExcess,
  disenchantCard,
  loadCollection,
} from './utils/collection';
import {
  CampaignProgress,
  addBonus,
  getUnlockedFeatures,
  hasSeenStage2ChainHint,
  loadProgress,
  markStage2ChainHintSeen,
  recordBattleOutcome,
  recordChaosOutcome,
  spendBonus,
} from './utils/progress';
import {
  ShopState,
  loadShopState,
  purchaseOrSelectTheme,
} from './utils/shopProgress';
import { SHOP_THEME_ITEMS, ShopThemeId } from './data/shop';
import { buildDailyShareReport } from './utils/shareReport';
import {
  AudioSettings,
  loadAudioSettings,
  saveAudioSettings,
} from './utils/audioSettings';
import {
  DEFAULT_PLAYER_NAME,
  PlayerSettings,
  loadPlayerSettings,
  resetAllGameProgress,
  savePlayerSettings,
} from './utils/settings';
import {
  TutorialPhase2Step,
  claimTutorialPhase1Reward,
  claimTutorialPhase2Reward,
  loadTutorialPhase1Done,
  loadTutorialPhase2Done,
} from './utils/tutorial';
import {
  TransitionController,
  TransitionPhase,
  createTransitionController,
} from './utils/transitionController';
import {
  CustomDeckSlot,
  DeckSlotId,
  addCardToDeck,
  getRecommendedDeck,
  loadDeckSlots,
  removeCardFromDeck,
  saveDeckSlots,
  validateDeck,
} from './utils/decks';
import {
  localizeCombatText,
  localizeDeckWarning,
  localizeDynamicBoss,
  localizePlayerName,
} from './i18n/combatText';
import {
  getLocalizedAchievement,
  getLocalizedCardHint,
  getLocalizedCardName,
  getLocalizedCardTaunt,
  getLocalizedDailyModifier,
  getLocalizedRelic,
  getLocalizedSpecDecision,
  localizeCardInstance,
} from './i18n/localize';
import { useI18n } from './i18n/useI18n';

interface Point {
  x: number;
  y: number;
}

interface LungeAnim {
  id: string;
  unitId: string;
  unit: BoardUnit;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

interface SparkAnim {
  id: string;
  x: number;
  y: number;
}

interface SlamAnim {
  unitId: string;
  dx: number;
  dy: number;
}

interface DrawFlight {
  id: string;
  owner: 'PLAYER' | 'BOSS';
  card?: CardInstance;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

function getAtkClass(u: BoardUnit): string {
  if (u.atk < u.baseAtk) return 'stat-red';
  if (u.atk > u.baseAtk) return 'stat-green';
  return 'stat-white';
}

function getDefClass(u: BoardUnit): string {
  if (u.def < u.maxDef) return 'stat-red';
  if (u.def > u.baseDef) return 'stat-green';
  return 'stat-white';
}

function getElementCenter(el: HTMLElement | null | undefined): Point | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function App() {
  const { locale, t } = useI18n();
  const [progress, setProgress] = useState<CampaignProgress>(() => loadProgress());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadPlayerSettings());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => {
    const loaded = loadAudioSettings();
    audioMixer.applySettings(loaded);
    return loaded;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);
  const [loadingState, setLoadingState] = useState<{
    id: number;
    phase: Exclude<TransitionPhase, 'idle'>;
    quote: LoadingQuote;
    chaosTheme: boolean;
  } | null>(null);
  const loadingMetaRef = useRef<{
    id: number;
    quote: LoadingQuote;
    chaosTheme: boolean;
  } | null>(null);
  const transitionSeqRef = useRef(0);
  const transitionControllerRef = useRef<TransitionController | null>(null);
  const isOnboardingActiveRef = useRef(false);

  if (transitionControllerRef.current === null) {
    transitionControllerRef.current = createTransitionController({
      onPhaseChange: (phase) => {
        if (phase === 'idle') {
          loadingMetaRef.current = null;
          setLoadingState(null);
          return;
        }
        const meta = loadingMetaRef.current;
        if (!meta) return;
        setLoadingState({
          id: meta.id,
          phase,
          quote: meta.quote,
          chaosTheme: meta.chaosTheme,
        });
      },
    });
  }

  useEffect(() => {
    return () => {
      transitionControllerRef.current?.cancel();
    };
  }, []);
  const [endlessProgress, setEndlessProgress] = useState<EndlessProgress>(() =>
    loadEndlessProgress()
  );
  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(() =>
    loadDailyProgress()
  );
  const [shop, setShop] = useState<ShopState>(() => loadShopState());
  const [collection, setCollection] = useState<PlayerCollection>(() => loadCollection());
  const [copiedReport, setCopiedReport] = useState(false);
  const [unlockedAchievements, setUnlockedAchievements] = useState<AchievementId[]>(() =>
    loadUnlockedAchievements()
  );
  const [achievementQueue, setAchievementQueue] = useState<AchievementDef[]>([]);
  const [activeToast, setActiveToast] = useState<AchievementDef | null>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [lobbyTab, setLobbyTab] = useState<'BATTLE' | 'INTEL' | 'STAGES' | 'ENDLESS'>('BATTLE');
  const [deckSlots, setDeckSlots] = useState<CustomDeckSlot[]>(() => loadDeckSlots());
  const [activeSlotId, setActiveSlotId] = useState<DeckSlotId>('slot1');
  const [deckWarning, setDeckWarning] = useState<string | null>(null);
  const [newlyUnlockedCardNames, setNewlyUnlockedCardNames] = useState<string[]>([]);
  const [autoOpenBlueprintStage, setAutoOpenBlueprintStage] = useState<StageNumber | null>(null);
  const [initialSolvesFilter, setInitialSolvesFilter] = useState<'ALL' | ProblemTag | null>(null);
  const [lastOutcomeDelta, setLastOutcomeDelta] = useState<{
    trophyChange: number;
    bonusChange: number;
    overtimePay: boolean;
    earnedFiveNinesBadge: boolean;
    earnedSGradeBonus: boolean;
    isFirstChaosClear?: boolean;
  }>({
    trophyChange: 0,
    bonusChange: 0,
    overtimePay: false,
    earnedFiveNinesBadge: false,
    earnedSGradeBonus: false,
  });
  const [stage2UnlockBanner, setStage2UnlockBanner] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialMandatory, setTutorialMandatory] = useState(false);
  const [tutorialPhase2Step, setTutorialPhase2Step] = useState<TutorialPhase2Step | null>(null);
  const [tutorialPhase2Mandatory, setTutorialPhase2Mandatory] = useState(false);

  const isOnboardingActive =
    (showTutorial && tutorialMandatory) ||
    tutorialPhase2Step !== null;
  isOnboardingActiveRef.current = isOnboardingActive;

  const runTransition = (
    applyChange: () => void,
    options?: { chaosTheme?: boolean; bypassGuard?: boolean }
  ) => {
    const controller = transitionControllerRef.current;
    if (!controller || controller.getPhase() !== 'idle') return;
    if (!options?.bypassGuard && isOnboardingActiveRef.current) {
      applyChange();
      return;
    }
    const quote = getNextLoadingQuote();
    const id = ++transitionSeqRef.current;
    loadingMetaRef.current = {
      id,
      quote,
      chaosTheme: Boolean(options?.chaosTheme),
    };
    controller.run(applyChange);
  };
  const [tutorialRewardModal, setTutorialRewardModal] = useState<{
    phase: 1 | 2;
    bonusAwarded: number;
  } | null>(null);
  const [slaBannerText, setSlaBannerText] = useState<string | null>(null);
  const [chainGlowIds, setChainGlowIds] = useState<Record<string, string>>({});
  const recordedOutcomeKeyRef = useRef<string | null>(null);
  const [state, setState] = useState<GameState>(() =>
    createInitialState(loadProgress().unlockedStage)
  );
  const [hotfixMode, setHotfixMode] = useState(false);
  const [selectedDeployCardId, setSelectedDeployCardId] = useState<string | null>(null);
  const [hoveredHandIdx, setHoveredHandIdx] = useState<number | null>(null);
  const muted = audioSettings.muted;
  const [shaking, setShaking] = useState(false);
  const [bossHitFlash, setBossHitFlash] = useState(false);
  const [bossBubbleText, setBossBubbleText] = useState<string | null>(null);
  const [shatterIds, setShatterIds] = useState<Record<string, boolean>>({});
  const [popups, setPopups] = useState<Record<string, CombatEvent>>({});
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const [eventBeamActive, setEventBeamActive] = useState(false);
  const [cursorPos, setCursorPos] = useState<Point | null>(null);
  const [lunges, setLunges] = useState<LungeAnim[]>([]);
  const [sparks, setSparks] = useState<SparkAnim[]>([]);
  const [impactIds, setImpactIds] = useState<Record<string, boolean>>({});
  const [slamAnims, setSlamAnims] = useState<Record<string, SlamAnim>>({});
  const [slamRings, setSlamRings] = useState<Record<string, boolean>>({});
  const [drawFlights, setDrawFlights] = useState<DrawFlight[]>([]);
  const [hiddenDrawIds, setHiddenDrawIds] = useState<Record<string, boolean>>({});
  const [isPlayerAttacking, setIsPlayerAttacking] = useState(false);

  const elementRefs = useRef<Record<string, HTMLElement | null>>({});
  const lastRectsRef = useRef<Record<string, Point>>({});
  const lastUnitSnapshotRef = useRef<Record<string, BoardUnit>>({});
  const pendingSlamFromRef = useRef<Point | null>(null);
  const prevHandIdsRef = useRef<Set<string>>(new Set());
  const prevBossDeckRef = useRef<{ stage: number; screen: string; count: number }>({
    stage: -1,
    screen: 'BRIEFING',
    count: 0,
  });
  const tauntIdxRef = useRef(0);

  // Helper to launch a 3-phase card-body lunge and trigger impact effects at exact 380ms collision
  const launchLungeVisual = (sourceId: string, targetId: string, key: string) => {
    const sPt =
      getElementCenter(elementRefs.current[sourceId]) ??
      lastRectsRef.current[sourceId];
    const tPt =
      getElementCenter(elementRefs.current[targetId]) ??
      lastRectsRef.current[targetId];
    const snap = lastUnitSnapshotRef.current[sourceId];
    if (!sPt || !tPt || !snap) return;

    const lunge: LungeAnim = {
      id: `lng_${key}`,
      unitId: sourceId,
      unit: snap,
      startX: sPt.x,
      startY: sPt.y,
      dx: tPt.x - sPt.x,
      dy: tPt.y - sPt.y,
    };
    setLunges((cur) => [...cur, lunge]);
    setTimeout(() => {
      setLunges((cur) => cur.filter((l) => l.id !== lunge.id));
    }, 670);

    // Impact sparks, shake, red flash & clash SFX precisely at collision (380ms)
    setTimeout(() => {
      sfx.playClash();
      const spark: SparkAnim = { id: `spk_${key}`, x: tPt.x, y: tPt.y };
      setSparks((cur) => [...cur, spark]);
      setImpactIds((cur) => ({ ...cur, [targetId]: true }));
      if (targetId === 'BOSS') {
        setBossHitFlash(true);
        setTimeout(() => setBossHitFlash(false), 340);
      }
      setTimeout(() => {
        setSparks((cur) => cur.filter((s) => s.id !== spark.id));
      }, 320);
      setTimeout(() => {
        setImpactIds((cur) => {
          const next = { ...cur };
          delete next[targetId];
          return next;
        });
      }, 340);
    }, GAME_CONFIG.CLASH_IMPACT_MS);
  };

  // Unlock Web Audio & start BGM on first user gesture (browser autoplay safe)
  useEffect(() => {
    const unlock = () => {
      audioMixer.ensureContext();
      audioMixer.applySettings(audioSettings);
      bgm.start();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Dynamically shift BGM arrangement layer by screen & combat tension
  useEffect(() => {
    if (
      showTitle ||
      state.screen === 'BRIEFING' ||
      state.screen === 'SPEC_SELECT' ||
      state.screen === 'GAME_OVER' ||
      state.screen === 'ENDLESS_REWARD'
    ) {
      bgm.setMode('LOBBY');
      return;
    }
    if (
      state.slaPledgeSigned ||
      state.sla < GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD
    ) {
      bgm.setMode('HIGH_TENSION');
    } else {
      bgm.setMode('COMBAT');
    }
  }, [showTitle, state.screen, state.slaPledgeSigned, state.sla]);

  // Evaluate Hidden Achievements cleanly whenever state changes (never duplicates!)
  useEffect(() => {
    const newlyEarned = evaluateNewAchievements(state, unlockedAchievements);
    if (newlyEarned.length === 0) return;
    const { updated, fresh } = mergeUnlockedAchievements(
      unlockedAchievements,
      newlyEarned
    );
    if (fresh.length > 0) {
      setUnlockedAchievements(updated);
      setAchievementQueue((cur) => [
        ...cur,
        ...fresh.map((id) => ACHIEVEMENT_MAP[id]),
      ]);
    }
  }, [state, unlockedAchievements]);

  // Display queued achievement toasts sequentially (3.5s each, non-blocking)
  useEffect(() => {
    if (activeToast || achievementQueue.length === 0) return;
    const [next, ...rest] = achievementQueue;
    setActiveToast(next);
    setAchievementQueue(rest);
    sfx.playAchievement();
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [activeToast, achievementQueue]);

  // Snapshot DOM rects and BoardUnits every render
  useEffect(() => {
    for (const [key, el] of Object.entries(elementRefs.current)) {
      const c = getElementCenter(el);
      if (c) lastRectsRef.current[key] = c;
    }
    for (const u of state.board) {
      if (u) lastUnitSnapshotRef.current[u.instanceId] = u;
    }
    for (const u of state.boss.board) {
      if (u) lastUnitSnapshotRef.current[u.instanceId] = u;
    }
  });

  // Trigger 540ms 3D flip flying draw animations for new Player & Boss cards
  useEffect(() => {
    if (state.screen !== 'COMBAT') {
      prevHandIdsRef.current = new Set(state.hand.map((c) => c.instanceId));
      prevBossDeckRef.current = {
        stage: state.stage,
        screen: state.screen,
        count: state.boss.deck.length,
      };
      return;
    }

    const prevIds = prevHandIdsRef.current;
    const enteringCombat =
      prevBossDeckRef.current.screen !== 'COMBAT' ||
      prevBossDeckRef.current.stage !== state.stage;
    const newPlayerCards = enteringCombat
      ? state.hand.slice(0, 2)
      : state.hand.filter((c) => !prevIds.has(c.instanceId));

    const bossDraws = enteringCombat
      ? Math.min(2, state.boss.hand.length)
      : Math.max(0, prevBossDeckRef.current.count - state.boss.deck.length);

    prevHandIdsRef.current = new Set(state.hand.map((c) => c.instanceId));
    prevBossDeckRef.current = {
      stage: state.stage,
      screen: state.screen,
      count: state.boss.deck.length,
    };

    const flights: DrawFlight[] = [];
    const hideMap: Record<string, boolean> = {};
    const now = Date.now();

    const pStart = getElementCenter(elementRefs.current['PLAYER_DECK']);
    const pEnd = getElementCenter(elementRefs.current['PLAYER_HAND']);
    if (pStart && pEnd && newPlayerCards.length > 0) {
      newPlayerCards.slice(0, 2).forEach((card, i) => {
        hideMap[card.instanceId] = true;
        flights.push({
          id: `df_p_${now}_${card.instanceId}`,
          owner: 'PLAYER',
          card,
          startX: pStart.x,
          startY: pStart.y,
          dx: pEnd.x - pStart.x + (i - 0.5) * 44,
          dy: pEnd.y - pStart.y,
        });
      });
    }

    const bStart = getElementCenter(elementRefs.current['BOSS_DECK']);
    const bEnd = getElementCenter(elementRefs.current['BOSS_HAND']);
    if (bStart && bEnd && bossDraws > 0) {
      for (let i = 0; i < Math.min(2, bossDraws); i++) {
        flights.push({
          id: `df_b_${now}_${i}`,
          owner: 'BOSS',
          startX: bStart.x,
          startY: bStart.y,
          dx: bEnd.x - bStart.x - i * 16,
          dy: bEnd.y - bStart.y,
        });
      }
    }

    if (flights.length > 0) {
      if (Object.keys(hideMap).length > 0) {
        setHiddenDrawIds((cur) => ({ ...cur, ...hideMap }));
      }
      setDrawFlights((cur) => [...cur, ...flights]);
      setTimeout(() => {
        const ids = new Set(flights.map((f) => f.id));
        setDrawFlights((cur) => cur.filter((f) => !ids.has(f.id)));
        if (Object.keys(hideMap).length > 0) {
          setHiddenDrawIds((cur) => {
            const next = { ...cur };
            for (const k of Object.keys(hideMap)) delete next[k];
            return next;
          });
        }
      }, GAME_CONFIG.DRAW_ANIM_MS);
    }
  }, [
    state.screen,
    state.stage,
    state.hand,
    state.boss.deck.length,
    state.boss.hand.length,
  ]);

  // Event-driven popups, slam landing, shield shatter, taunts & combo banners
  useEffect(() => {
    if (state.pendingEvents.length === 0) return;

    const nextPopups: Record<string, CombatEvent> = {};
    const nextShatters: Record<string, boolean> = {};
    const newSlams: Record<string, SlamAnim> = {};
    const newSlamRings: Record<string, boolean> = {};
    let shouldShake = false;

    for (const evt of state.pendingEvents) {
      if (evt.type === 'CARD_DEPLOYED' && evt.targetId && pendingSlamFromRef.current) {
        const from = pendingSlamFromRef.current;
        pendingSlamFromRef.current = null;
        const unitId = evt.targetId;
        const to = getElementCenter(elementRefs.current[unitId]);
        if (to) {
          newSlams[unitId] = { unitId, dx: from.x - to.x, dy: from.y - to.y };
          newSlamRings[unitId] = true;
        }
      } else if (evt.type === 'SCREEN_SHAKE') {
        shouldShake = true;
      } else if (evt.type === 'SHIELD_SHATTER' && evt.targetId) {
        nextShatters[evt.targetId] = true;
        sfx.playCacheShatter();
      } else if (evt.type === 'BOSS_CARD_REVEAL') {
        sfx.playCardReveal();
        const revCard = state.boss.revealedCard;
        const cardTaunt = revCard
          ? getLocalizedCardTaunt(revCard, locale)
          : undefined;
        const fallback = localizeDynamicBoss({
          boss: state.boss,
          mode: state.mode,
          stage: state.stage,
          locale,
          wave: state.endlessRun?.wave,
          availabilityLabel: state.endlessRun?.availabilityLabel,
          dailyDateStr: state.dailyChallenge?.dateStr,
          dailyModifier: state.dailyChallenge?.modifier,
        }).taunts;
        const line =
          cardTaunt ??
          (fallback.length > 0
            ? fallback[tauntIdxRef.current++ % fallback.length]
            : null);
        if (line) {
          setBossBubbleText(line);
          setTimeout(() => setBossBubbleText(null), GAME_CONFIG.ENEMY_PLAY_REVEAL_MS);
        }
      } else if (evt.type === 'SPELL_CAST') {
        sfx.playSpell();
      } else if (evt.type === 'FATIGUE_DAMAGE') {
        sfx.playFatigue();
        if (evt.targetId === 'BOSS') setBossHitFlash(true);
      } else if (evt.type === 'INVALID_TARGET') {
        sfx.playInvalid();
      } else if (evt.type === 'CIRCUIT_BREAKER') {
        sfx.playCircuitBreaker();
        nextPopups['PLAYER_SLA'] = evt;
      } else if (evt.type === 'HOTFIX_APPLIED') {
        sfx.playHotfix();
      } else if (evt.type === 'SLA_PLEDGE_SIGNED') {
        sfx.playSlaStamp();
        setShaking(true);
        setTimeout(() => setShaking(false), 450);
        setSlaBannerText(t('combat.slaSignedBanner'));
        setTimeout(() => setSlaBannerText(null), 2600);
      } else if (evt.type === 'SLA_CONTRACT_REWARD') {
        sfx.playCombo();
        setSlaBannerText(t('combat.slaRewardBanner'));
        setTimeout(() => setSlaBannerText(null), 2600);
      } else if (evt.type === 'SLA_CONTRACT_PENALTY') {
        sfx.playInvalid();
        setShaking(true);
        setTimeout(() => setShaking(false), 380);
        setSlaBannerText(t('combat.slaPenaltyBanner'));
        setTimeout(() => setSlaBannerText(null), 2400);
      } else if (evt.type === 'SYNERGY_TRIGGERED') {
        sfx.playCombo();
        if (evt.text) {
          setComboBanner(evt.text);
          setTimeout(() => setComboBanner(null), 1500);
        }
      } else if (evt.type === 'ARCHETYPE_RESONANCE') {
        const text = evt.text ?? '';
        if (text.includes('邊緣快取') || text.includes('Edge Cache')) {
          sfx.playArchetypeResonance('EDGE_CACHE');
        } else if (text.includes('非同步削峰') || text.includes('Async')) {
          sfx.playArchetypeResonance('ASYNC_PEAK');
          setEventBeamActive(true);
          setTimeout(() => setEventBeamActive(false), 950);
        } else if (text.includes('雲原生') || text.includes('Cloud Native')) {
          sfx.playArchetypeResonance('CLOUD_NATIVE');
        } else if (text.includes('分片儲存') || text.includes('Sharded Storage')) {
          sfx.playArchetypeResonance('SHARDED_STORAGE');
        } else {
          sfx.playArchetypeResonance('MULTI_DC_HA');
        }
        setComboBanner(text || t('combat.archetypeResonanceFallback'));
        setTimeout(() => setComboBanner(null), 1900);
      }

      if (evt.targetId && evt.text) {
        nextPopups[evt.targetId] = evt;
      }
    }

    if (Object.keys(newSlams).length > 0) {
      setSlamAnims((cur) => ({ ...cur, ...newSlams }));
      setTimeout(() => {
        setSlamRings((cur) => ({ ...cur, ...newSlamRings }));
        setShaking(true);
        setTimeout(() => setShaking(false), 220);
        setTimeout(() => setSlamRings({}), 400);
      }, 280);
      setTimeout(() => setSlamAnims({}), 400);
    }

    if (shouldShake) {
      setShaking(true);
      setTimeout(() => setShaking(false), 340);
    }
    if (Object.keys(nextShatters).length > 0) {
      setShatterIds(nextShatters);
      setTimeout(() => setShatterIds({}), 460);
    }
    if (Object.keys(nextPopups).length > 0) {
      setPopups(nextPopups);
      setTimeout(() => setPopups({}), 980);
    }
  }, [state.pendingEvents, state.boss.taunts, state.boss.revealedCard, state.mode, state.stage, locale, t]);

  // Auto-purge dying units AFTER their 280ms shatter/fade animation finishes!
  const dyingNow = hasDyingUnits(state);
  useEffect(() => {
    if (!dyingNow) return;
    const timer = setTimeout(() => {
      setState((prev) => purgeDeadUnits(prev));
    }, GAME_CONFIG.DEATH_SHATTER_MS);
    return () => clearTimeout(timer);
  }, [dyingNow, state.resolutionStep]);

  // Two-stage Boss AI turn driver (waits for dying units + plays 380ms lunge BEFORE applying damage!)
  useEffect(() => {
    if (state.screen !== 'COMBAT' && state.screen !== 'GAME_OVER') return;
    if (state.phase === 'PLAYER_TURN' || state.phase === 'GAME_OVER') {
      if (state.result === 'VICTORY' || state.result === 'DEFEAT') {
        const waveKey = state.endlessRun ? `_w${state.endlessRun.wave}` : '';
        const key = `${state.mode}_${state.stage}${waveKey}_${state.turn}_${state.result}_${state.slaPledgeSigned ? 1 : 0}`;
        if (recordedOutcomeKeyRef.current !== key) {
          recordedOutcomeKeyRef.current = key;
          if (state.result === 'VICTORY') sfx.playVictory();
          else sfx.playDefeat();

          if (state.mode === 'ENDLESS' && state.endlessRun) {
            if (state.result === 'DEFEAT') {
              setEndlessProgress((prev) =>
                recordEndlessRun(prev, state.endlessRun!.wave)
              );
            }
          } else if (state.mode === 'DAILY' && state.dailyChallenge) {
            if (state.result === 'VICTORY') {
              setDailyProgress((prev) =>
                markDailyCompleted(prev, state.dailyChallenge!.dateStr)
              );
            }
          } else if (state.mode === 'CHAOS_REVERSAL') {
            setProgress((prev) => {
              const chaosRes = recordChaosOutcome(
                prev,
                state.stage,
                state.result!,
                state.turn
              );
              setLastOutcomeDelta({
                trophyChange: 0,
                bonusChange: chaosRes.bonusChange,
                overtimePay: false,
                earnedFiveNinesBadge: false,
                earnedSGradeBonus: false,
                isFirstChaosClear: chaosRes.isFirstChaosClear,
              });
              return chaosRes.progress;
            });
          } else {
            const gradeReport =
              state.result === 'VICTORY'
                ? evaluateArchitectureGrade(state)
                : undefined;
            setProgress((prev) => {
              const outcome = recordBattleOutcome(
                prev,
                state.stage,
                state.result!,
                state.slaPledgeSigned,
                gradeReport?.grade
              );
              setLastOutcomeDelta({
                trophyChange: outcome.trophyChange,
                bonusChange: outcome.bonusChange,
                overtimePay: outcome.overtimePay,
                earnedFiveNinesBadge: outcome.earnedFiveNinesBadge,
                earnedSGradeBonus: outcome.earnedSGradeBonus,
              });
              if (
                state.result === 'VICTORY' &&
                outcome.progress.unlockedStage > prev.unlockedStage
              ) {
                const freshCards = getCardsUnlockedAtStage(
                  outcome.progress.unlockedStage
                ).map((c) => getLocalizedCardName(c, locale));
                setNewlyUnlockedCardNames(freshCards);
              }
              return outcome.progress;
            });
          }
        }
      }
      return;
    }

    if (dyingNow) return;

    if (state.phase === 'ENEMY_ATTACK') {
      const nextAtk = peekNextEnemyAttack(state);
      if (nextAtk) {
        launchLungeVisual(
          nextAtk.sourceId,
          nextAtk.targetId,
          `e_${state.resolutionStep}_${nextAtk.sourceId}`
        );
        const timer = setTimeout(() => {
          setState((prev) => advanceEnemyPhase(prev));
        }, GAME_CONFIG.CLASH_IMPACT_MS);
        return () => clearTimeout(timer);
      }
    }

    const delay =
      state.phase === 'ENEMY_PLAY_REVEAL'
        ? GAME_CONFIG.ENEMY_PLAY_REVEAL_MS
        : state.phase === 'ENEMY_DRAW'
          ? 340
          : 440;

    const timer = setTimeout(() => {
      setState((prev) => advanceEnemyPhase(prev));
    }, delay);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.screen, state.phase, state.result, state.resolutionStep, dyingNow]);

  // Track cursor while aiming an attack arrow
  useEffect(() => {
    if (!state.selectedAttackerId) return;
    const onMove = (e: MouseEvent) => setCursorPos({ x: e.clientX, y: e.clientY });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setState((prev) => selectAttacker(prev, null));
        setSelectedDeployCardId(null);
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [state.selectedAttackerId]);

  useEffect(() => {
    if (!selectedDeployCardId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDeployCardId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDeployCardId]);

  const validTargets = useMemo(
    () =>
      state.selectedAttackerId
        ? getValidTargets(state, state.selectedAttackerId)
        : [],
    [state]
  );

  // Sync equipped Trophy Lab theme class onto document body
  useEffect(() => {
    document.body.classList.remove('theme-default', 'theme-aws_dark', 'theme-matrix_green');
    document.body.classList.add(`theme-${shop.activeTheme}`);
  }, [shop.activeTheme]);

  const activePreview = useMemo(() => {
    if (!state.selectedAttackerId || !state.hoveredTargetId) return null;
    const attacker = state.board.find((u) => u && u.instanceId === state.selectedAttackerId);
    if (!attacker) return null;
    if (state.hoveredTargetId === 'BOSS') {
      return previewCombat(attacker, 'BOSS', state.board, state);
    }
    const defender = state.boss.board.find((u) => u && u.instanceId === state.hoveredTargetId);
    return defender ? previewCombat(attacker, defender, state.board, state) : null;
  }, [state]);

  const unlockedFeatures = useMemo(
    () => getUnlockedFeatures(progress),
    [progress]
  );

  const battleGradeReport = useMemo(
    () => evaluateArchitectureGrade(state),
    [state]
  );

  useEffect(() => {
    if (
      state.screen === 'COMBAT' &&
      state.mode === 'CAMPAIGN' &&
      state.stage === 1 &&
      !loadTutorialPhase1Done()
    ) {
      setTutorialMandatory(true);
      setShowTutorial(true);
    }
  }, [state.screen, state.mode, state.stage]);

  useEffect(() => {
    if (
      state.screen === 'COMBAT' &&
      state.mode === 'CAMPAIGN' &&
      state.stage === 2 &&
      unlockedFeatures.archChain &&
      !hasSeenStage2ChainHint()
    ) {
      markStage2ChainHintSeen();
      setStage2UnlockBanner(true);
      const timer = window.setTimeout(() => setStage2UnlockBanner(false), 6500);
      return () => window.clearTimeout(timer);
    }
  }, [state.screen, state.mode, state.stage, unlockedFeatures.archChain]);

  const activeChain = useMemo(
    () => computeArchitectureChain(state.board),
    [state.board]
  );

  const activeDeck =
    deckSlots.find((s) => s.id === activeSlotId)?.cards ?? deckSlots[0]?.cards ?? [];

  const updateActiveSlotCards = (updater: (cards: string[]) => string[]) => {
    setDeckSlots((prev) => {
      const next = prev.map((s) =>
        s.id === activeSlotId ? { ...s, cards: updater(s.cards) } : s
      );
      saveDeckSlots(next);
      const updatedCards =
        next.find((s) => s.id === activeSlotId)?.cards ?? [];
      if (validateDeck(updatedCards, collection.ownedCounts).valid) {
        setDeckWarning(null);
      }
      return next;
    });
  };

  const handleSelectSlot = (slotId: DeckSlotId) => {
    setActiveSlotId(slotId);
    const chosen = deckSlots.find((s) => s.id === slotId)?.cards ?? [];
    if (validateDeck(chosen, collection.ownedCounts).valid) setDeckWarning(null);
  };

  const handleAddCard = (templateId: string) => {
    updateActiveSlotCards((cards) =>
      addCardToDeck(
        cards,
        templateId,
        progress.unlockedStage,
        shop.unlockedCardIds,
        collection.ownedCounts
      )
    );
  };

  const handleCraftCard = (templateId: string) => {
    const res = craftCard(collection, templateId);
    if (res.crafted) {
      sfx.playDeploy();
      setCollection(res.collection);
    } else {
      sfx.playInvalid();
    }
  };

  const handleDisenchantCard = (templateId: string) => {
    const res = disenchantCard(collection, templateId);
    if (res.shardsGained > 0) {
      sfx.playCacheShatter();
      setCollection(res.collection);
    }
  };

  const handleDisenchantAllExcess = () => {
    const res = disenchantAllExcess(collection);
    if (res.shardsGained > 0) {
      sfx.playCombo();
      setCollection(res.collection);
    }
  };

  const handleGachaPull = (count: 1 | 10): GachaPullResult | null => {
    const cost =
      count === 1 ? GAME_CONFIG.GACHA_SINGLE_COST : GAME_CONFIG.GACHA_TEN_COST;
    const paid = spendBonus(progress, cost);
    if (!paid.ok) {
      sfx.playInvalid();
      return null;
    }
    setProgress(paid.progress);
    const pullRes = performGachaPull(collection, count);
    setCollection(pullRes.collection);
    return pullRes;
  };

  const handleSelectOrBuyTheme = (themeId: ShopThemeId) => {
    if (shop.unlockedThemes.includes(themeId)) {
      sfx.playHotfix();
      setShop((prev) => purchaseOrSelectTheme(prev, Number.MAX_SAFE_INTEGER, themeId));
      return;
    }
    const item = SHOP_THEME_ITEMS.find((x) => x.id === themeId);
    if (!item) return;
    const paid = spendBonus(progress, item.price);
    if (!paid.ok) {
      sfx.playInvalid();
      return;
    }
    sfx.playAchievement();
    setProgress(paid.progress);
    setShop((prev) => {
      const updated: ShopState = {
        ...prev,
        unlockedThemes: Array.from(new Set([...prev.unlockedThemes, themeId])),
        activeTheme: themeId,
      };
      return purchaseOrSelectTheme(updated, Number.MAX_SAFE_INTEGER, themeId);
    });
  };

  const handleRemoveCard = (templateId: string) => {
    updateActiveSlotCards((cards) => removeCardFromDeck(cards, templateId));
  };

  const handleApplyRecommended = () => {
    updateActiveSlotCards(() => getRecommendedDeck(state.stage));
  };

  const handleClearDeck = () => {
    updateActiveSlotCards(() => []);
  };

  const handleSelectStage = (
    stage: StageNumber,
    tab: 'BATTLE' | 'INTEL' | 'STAGES' | 'ENDLESS' = 'BATTLE'
  ) => {
    setHotfixMode(false);
    setSelectedDeployCardId(null);
    setHoveredHandIdx(null);
    setBossBubbleText(null);
    setIsPlayerAttacking(false);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({
      trophyChange: 0,
      bonusChange: 0,
      overtimePay: false,
      earnedFiveNinesBadge: false,
      earnedSGradeBonus: false,
    });
    setSlaBannerText(null);
    setStage2UnlockBanner(false);
    setCopiedReport(false);
    recordedOutcomeKeyRef.current = null;
    setLobbyTab(tab);
    tauntIdxRef.current = 0;
    const validCustom = validateDeck(activeDeck).valid ? activeDeck : undefined;
    setState(createInitialState(stage, Date.now(), false, validCustom));
  };

  const handleStartChaosReversal = (stage: StageNumber) => {
    runTransition(
      () => {
        setHotfixMode(false);
        setSelectedDeployCardId(null);
        setHoveredHandIdx(null);
        setBossBubbleText(null);
        setIsPlayerAttacking(false);
        setSlaBannerText(null);
        setStage2UnlockBanner(false);
        setCopiedReport(false);
        setLastOutcomeDelta({
          trophyChange: 0,
          bonusChange: 0,
          overtimePay: false,
          earnedFiveNinesBadge: false,
          earnedSGradeBonus: false,
          isFirstChaosClear: false,
        });
        recordedOutcomeKeyRef.current = null;
        sfx.playStartGame();
        setState(createChaosReversalState(stage, Date.now()));
      },
      { chaosTheme: true }
    );
  };

  const handleStartEndless = () => {
    runTransition(() => {
      setHotfixMode(false);
      setSelectedDeployCardId(null);
      setHoveredHandIdx(null);
      setBossBubbleText(null);
      setIsPlayerAttacking(false);
      setSlaBannerText(null);
      setCopiedReport(false);
      recordedOutcomeKeyRef.current = null;
      sfx.playStartGame();
      setState(createEndlessRunState(Date.now()));
    });
  };

  const handleStartDaily = () => {
    runTransition(() => {
      setHotfixMode(false);
      setSelectedDeployCardId(null);
      setHoveredHandIdx(null);
      setBossBubbleText(null);
      setIsPlayerAttacking(false);
      setSlaBannerText(null);
      setCopiedReport(false);
      recordedOutcomeKeyRef.current = null;
      sfx.playStartGame();
      const validCustom = validateDeck(activeDeck).valid ? activeDeck : undefined;
      setState(createDailyIncidentState(getTodayDateString(), validCustom));
    });
  };

  const handleOpenTutorial = () => {
    setHotfixMode(false);
    setHoveredHandIdx(null);
    setTutorialMandatory(false);
    setTutorialPhase2Mandatory(false);
    setTutorialPhase2Step(null);
    const stage1Rec = getRecommendedDeck(1);
    const fresh = createInitialState(1, Date.now(), true, stage1Rec);
    setState({ ...fresh, archChainEnabled: unlockedFeatures.archChain });
    setShowTutorial(true);
  };

  const handleCompleteTutorial = () => {
    const reward = claimTutorialPhase1Reward();
    if (reward.claimedNow && reward.bonusAwarded > 0) {
      sfx.playAchievement();
      setProgress((prev) => addBonus(prev, reward.bonusAwarded));
    }
    const wasMandatory = tutorialMandatory;
    setTutorialMandatory(false);
    setShowTutorial(false);
    handleSelectStage(1, 'BATTLE');
    if (reward.claimedNow || wasMandatory || !loadTutorialPhase2Done()) {
      setTutorialRewardModal({
        phase: 1,
        bonusAwarded: reward.bonusAwarded,
      });
    } else {
      // Replay mode: allow jumping directly into Phase 2 hands-on guide (skippable, no duplicate bonus)
      setTutorialPhase2Mandatory(false);
      setTutorialPhase2Step('PROMPT_GACHA');
    }
  };

  const handleCompleteTutorialPhase2 = () => {
    const reward = claimTutorialPhase2Reward();
    const wasMandatory = tutorialPhase2Mandatory;
    setTutorialPhase2Step(null);
    setTutorialPhase2Mandatory(false);
    if (reward.claimedNow && reward.bonusAwarded > 0) {
      sfx.playAchievement();
      setProgress((prev) => addBonus(prev, reward.bonusAwarded));
      setTutorialRewardModal({
        phase: 2,
        bonusAwarded: reward.bonusAwarded,
      });
    } else if (wasMandatory) {
      setTutorialRewardModal({
        phase: 2,
        bonusAwarded: 0,
      });
    }
  };

  const handleSkipTutorialPhase2 = () => {
    if (tutorialPhase2Mandatory) return;
    setTutorialPhase2Step(null);
    setTutorialPhase2Mandatory(false);
  };

  const handleSkipTutorial = () => {
    if (tutorialMandatory) return;
    setShowTutorial(false);
  };

  const handleSavePlayerName = (rawName: string) => {
    setSettings(savePlayerSettings({ playerName: rawName }));
  };

  const handleConfirmAbort = () => {
    if (showTutorial && tutorialMandatory) return;
    setShowAbortConfirm(false);
    const { nextState, returnLobbyTab } = abortDeployment(state, Date.now());
    runTransition(
      () => {
        setHotfixMode(false);
        setSelectedDeployCardId(null);
        setHoveredHandIdx(null);
        setBossBubbleText(null);
        setIsPlayerAttacking(false);
        setSlaBannerText(null);
        setStage2UnlockBanner(false);
        setCopiedReport(false);
        setNewlyUnlockedCardNames([]);
        setLastOutcomeDelta({
          trophyChange: 0,
          bonusChange: 0,
          overtimePay: false,
          earnedFiveNinesBadge: false,
          earnedSGradeBonus: false,
          isFirstChaosClear: false,
        });
        recordedOutcomeKeyRef.current = null;
        setLobbyTab(returnLobbyTab);
        setState(nextState);
      },
      { chaosTheme: state.mode === 'CHAOS_REVERSAL', bypassGuard: true }
    );
  };

  const handleResetProgress = (keepPlayerName: boolean) => {
    resetAllGameProgress({ keepPlayerName });
    if (!keepPlayerName) {
      setSettings({ playerName: DEFAULT_PLAYER_NAME });
    }
    setProgress(loadProgress());
    setEndlessProgress(loadEndlessProgress());
    setDailyProgress(loadDailyProgress());
    setShop(loadShopState());
    setCollection(loadCollection());
    setUnlockedAchievements(loadUnlockedAchievements());
    const freshSlots = loadDeckSlots();
    setDeckSlots(freshSlots);
    setActiveSlotId(freshSlots[0].id);
    setDeckWarning(null);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({
      trophyChange: 0,
      bonusChange: 0,
      overtimePay: false,
      earnedFiveNinesBadge: false,
      earnedSGradeBonus: false,
    });
    setSlaBannerText(null);
    setStage2UnlockBanner(false);
    setHotfixMode(false);
    setSelectedDeployCardId(null);
    setShowTutorial(false);
    setTutorialMandatory(false);
    setTutorialPhase2Step(null);
    setTutorialPhase2Mandatory(false);
    setTutorialRewardModal(null);
    setShowSettings(false);
    setShowAbortConfirm(false);
    setLobbyTab('BATTLE');
    recordedOutcomeKeyRef.current = null;
    setState(createInitialState(1));
    setShowTitle(true);
  };

  const handleCopyDailyReport = async () => {
    const dateStr = state.dailyChallenge?.dateStr ?? getTodayDateString();
    const displayEngineer = localizePlayerName(settings.playerName, locale);
    const text = buildDailyShareReport(state, dateStr, displayEngineer, locale);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);
  };

  const handleOpenSpecSelect = () => {
    const canCustom = unlockedFeatures.customDeck;
    if (canCustom) {
      const check = validateDeck(activeDeck);
      if (!check.valid) {
        setDeckWarning(localizeDeckWarning(check.reason, locale));
        setLobbyTab('INTEL');
        return;
      }
    }
    setDeckWarning(null);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({
      trophyChange: 0,
      bonusChange: 0,
      overtimePay: false,
      earnedFiveNinesBadge: false,
      earnedSGradeBonus: false,
    });
    setSlaBannerText(null);
    recordedOutcomeKeyRef.current = null;
    const deckToUse = canCustom ? activeDeck : getRecommendedDeck(state.stage);
    const skipSpec = !unlockedFeatures.specSelect;
    runTransition(() => {
      setState((prev) => {
        const fresh = createInitialState(prev.stage, Date.now(), skipSpec, deckToUse);
        const withGate: GameState = {
          ...fresh,
          archChainEnabled: unlockedFeatures.archChain,
        };
        return skipSpec ? withGate : openSpecSelect(withGate);
      });
    });
  };

  const handleChooseSpec = (optionId: string) => {
    sfx.playDeploy();
    setState((prev) => applySpecDecision(prev, optionId));
  };

  const deployCardAt = (instanceId: string, targetIndex?: number) => {
    if (isPlayerAttacking || !canPlayCard(state, instanceId)) return;
    const card = state.hand.find((c) => c.instanceId === instanceId);
    pendingSlamFromRef.current =
      getElementCenter(elementRefs.current[`hand_${instanceId}`]) ??
      getElementCenter(elementRefs.current['PLAYER_HAND']);
    if (card?.kind === 'SPELL') sfx.playSpell();
    else sfx.playDeploy();
    setHotfixMode(false);
    setSelectedDeployCardId(null);
    setHoveredHandIdx(null);
    setState((prev) => playCard(prev, instanceId, targetIndex));
  };

  const handlePlayCard = (instanceId: string) => {
    if (isPlayerAttacking || !canPlayCard(state, instanceId)) return;
    const card = state.hand.find((c) => c.instanceId === instanceId);
    if (!card) return;
    // Spells fire immediately; Minion nodes enter fixed-slot placement mode so player picks any empty slot 1..5!
    const hasEmptySlot = state.board.some((u) => u === null);
    if (card.kind === 'MINION' && hasEmptySlot) {
      setHotfixMode(false);
      setState((prev) => selectAttacker(prev, null));
      setSelectedDeployCardId((cur) => (cur === instanceId ? null : instanceId));
      return;
    }
    deployCardAt(instanceId);
  };

  const handlePlayerUnitClick = (unitId: string) => {
    if (state.phase !== 'PLAYER_TURN' || isPlayerAttacking || dyingNow) return;
    if (hotfixMode) {
      if (canApplyHotfix(state, unitId)) {
        setState((prev) => applyHotfix(prev, unitId));
        setHotfixMode(false);
      }
      return;
    }
    setState((prev) => selectAttacker(prev, unitId));
  };

  // Two-stage player attack: optional Balatro chain sequential glow (~140ms/step) → 380ms lunge → commit damage!
  const handleTargetClick = (targetId: string) => {
    if (
      !state.selectedAttackerId ||
      state.phase !== 'PLAYER_TURN' ||
      isPlayerAttacking ||
      dyingNow
    ) {
      return;
    }
    const attackerId = state.selectedAttackerId;
    const valid = getValidTargets(state, attackerId);
    if (!valid.includes(targetId)) {
      setState((prev) => executeUnitAttack(prev, attackerId, targetId));
      return;
    }

    const attackerUnit = state.board.find((u) => u && u.instanceId === attackerId);
    const chainAttack = attackerUnit
      ? getUnitChainAttackInfo(state.board, attackerUnit)
      : null;

    setState((prev) => selectAttacker(prev, null));
    setIsPlayerAttacking(true);

    const runLungeAndCommit = () => {
      setChainGlowIds({});
      launchLungeVisual(attackerId, targetId, `p_${Date.now()}`);
      setTimeout(() => {
        setState((prev) => executeUnitAttack(prev, attackerId, targetId));
        setIsPlayerAttacking(false);
      }, GAME_CONFIG.CLASH_IMPACT_MS);
    };

    if (
      state.archChainEnabled !== false &&
      chainAttack &&
      chainAttack.inChain &&
      chainAttack.chain.nodes.length >= 2
    ) {
      const nodes = chainAttack.chain.nodes;
      nodes.forEach((node, stepIdx) => {
        setTimeout(() => {
          sfx.playChainStep(stepIdx);
          setChainGlowIds((cur) => ({
            ...cur,
            [node.instanceId]: getStepMultiplierLabel(stepIdx),
          }));
        }, stepIdx * GAME_CONFIG.CHAIN_STEP_MS);
      });
      setTimeout(runLungeAndCommit, nodes.length * GAME_CONFIG.CHAIN_STEP_MS + 140);
    } else {
      runLungeAndCommit();
    }
  };

  const handleSignSlaPledge = () => {
    if (!canSignSlaPledge(state) || isPlayerAttacking || dyingNow) return;
    setState((prev) => signSlaPledge(prev));
  };

  const handleEndTurn = () => {
    if (state.phase !== 'PLAYER_TURN' || isPlayerAttacking || dyingNow) return;
    setHotfixMode(false);
    setSelectedDeployCardId(null);
    setHoveredHandIdx(null);
    setState((prev) => startEndTurn(prev));
  };

  const handleChangeAudioSettings = (next: AudioSettings) => {
    const saved = saveAudioSettings(next);
    setAudioSettings(saved);
    audioMixer.applySettings(saved);
    if (!saved.muted && bgm.isPlaying() === false) {
      bgm.start();
    }
  };

  const toggleMute = () => {
    handleChangeAudioSettings({ ...audioSettings, muted: !audioSettings.muted });
  };

  const renderScreen = () => {
  if (showTitle) {
    return (
      <TitleScreen
        muted={muted}
        onToggleMute={toggleMute}
        onEnterLobby={() => {
          audioMixer.ensureContext();
          audioMixer.applySettings(audioSettings);
          bgm.start();
          if (!loadTutorialPhase1Done()) {
            setShowTitle(false);
            const stage1Rec = getRecommendedDeck(1);
            const fresh = createInitialState(1, Date.now(), true, stage1Rec);
            setState({ ...fresh, archChainEnabled: unlockedFeatures.archChain });
            setTutorialMandatory(true);
            setShowTutorial(true);
          } else if (!loadTutorialPhase2Done()) {
            setShowTitle(false);
            setLobbyTab('BATTLE');
            setTutorialPhase2Mandatory(true);
            setTutorialPhase2Step('PROMPT_GACHA');
          } else {
            runTransition(() => setShowTitle(false), { bypassGuard: true });
          }
        }}
      />
    );
  }

  if (state.screen === 'BRIEFING') {
    return (
      <>
        <StageBriefing
          selectedStage={state.stage}
          playerName={settings.playerName}
          progress={progress}
          endlessProgress={endlessProgress}
          dailyProgress={dailyProgress}
          shop={shop}
          collection={collection}
          unlockedAchievements={unlockedAchievements}
          initialTab={lobbyTab}
          autoOpenBlueprintStage={autoOpenBlueprintStage}
          deckSlots={deckSlots}
          activeSlotId={activeSlotId}
          deckWarning={deckWarning}
          onSelectStage={(s) => handleSelectStage(s, lobbyTab)}
          onTabChange={setLobbyTab}
          onMainTabTransition={(next) =>
            runTransition(() => setLobbyTab(next))
          }
          onAutoBlueprintConsumed={() => setAutoOpenBlueprintStage(null)}
          initialSolvesFilter={initialSolvesFilter}
          onInitialSolvesConsumed={() => setInitialSolvesFilter(null)}
          onSelectSlot={handleSelectSlot}
          onAddCard={handleAddCard}
          onRemoveCard={handleRemoveCard}
          onCraftCard={handleCraftCard}
          onDisenchantCard={handleDisenchantCard}
          onDisenchantAllExcess={handleDisenchantAllExcess}
          onGachaPull={handleGachaPull}
          onApplyRecommended={handleApplyRecommended}
          onClearDeck={handleClearDeck}
          onSelectOrBuyTheme={handleSelectOrBuyTheme}
          onStart={handleOpenSpecSelect}
          onStartChaos={handleStartChaosReversal}
          onStartEndless={handleStartEndless}
          onStartDaily={handleStartDaily}
          onStartTutorial={handleOpenTutorial}
          onOpenSettings={() => setShowSettings(true)}
          tutorialPhase2Step={tutorialPhase2Step}
          tutorialPhase2Mandatory={tutorialPhase2Mandatory}
          onTutorialAdvancePhase2={(next) => setTutorialPhase2Step(next)}
          onTutorialCompletePhase2={handleCompleteTutorialPhase2}
          onTutorialSkipPhase2={handleSkipTutorialPhase2}
        />
        {tutorialRewardModal && (
          <TutorialRewardModal
            phase={tutorialRewardModal.phase}
            bonusAwarded={tutorialRewardModal.bonusAwarded}
            onAction={() => {
              const p = tutorialRewardModal.phase;
              setTutorialRewardModal(null);
              if (p === 1) {
                setLobbyTab('BATTLE');
                setTutorialPhase2Mandatory(!loadTutorialPhase2Done());
                setTutorialPhase2Step('PROMPT_GACHA');
              } else {
                setLobbyTab('BATTLE');
              }
            }}
          />
        )}
        {showAbortConfirm && (
        <div
          className="modal-backdrop abort-confirm-backdrop"
          onClick={() => setShowAbortConfirm(false)}
        >
          <div
            className="abort-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('combat.abortModalTitle')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="abort-confirm-title">
              <LogOut size={18} color="#fb7185" />
              <span>{t('combat.abortModalTitle')}</span>
            </div>
            <p className="abort-confirm-body">{t('combat.abortModalBody')}</p>
            <div className="abort-confirm-actions">
              <button
                className="cr-btn abort-keep-btn"
                onClick={() => setShowAbortConfirm(false)}
              >
                {t('combat.abortCancelBtn')}
              </button>
              <button
                className="cr-btn abort-confirm-btn"
                onClick={handleConfirmAbort}
              >
                {t('combat.abortConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
      {showSettings && (
          <SettingsModal
            playerName={settings.playerName}
            audioSettings={audioSettings}
            onChangeAudioSettings={handleChangeAudioSettings}
            onTestSfx={() => sfx.playTestTick()}
            onSaveName={handleSavePlayerName}
            onResetProgress={handleResetProgress}
            onClose={() => setShowSettings(false)}
          />
        )}
        {activeToast && (() => {
          const toastAch = getLocalizedAchievement(activeToast, locale);
          return (
            <div className="achievement-toast" role="status">
              <div className="ach-toast-title">
                🏆 {t('achievements.toastTitle', { title: toastAch.title })}
              </div>
              <div className="ach-toast-desc">{toastAch.realWorldEvent}</div>
            </div>
          );
        })()}
      </>
    );
  }

  if (state.screen === 'SPEC_SELECT') {
    return <SpecSelectModal stage={state.stage} onChoose={handleChooseSpec} />;
  }

  const hotfixUnlocked = isHotfixUnlocked(state);
  const scaleUpAvailable = canScaleUp(state);
  const selectedDeployCard =
    selectedDeployCardId && state.phase === 'PLAYER_TURN'
      ? state.hand.find((c) => c.instanceId === selectedDeployCardId) ?? null
      : null;
  const previewChainAt = (insertIdx: number) => {
    if (!selectedDeployCard || state.archChainEnabled === false) return null;
    const fakeUnit: BoardUnit = {
      instanceId: '__preview__',
      templateId: selectedDeployCard.templateId,
      owner: 'PLAYER',
      name: selectedDeployCard.name,
      cost: selectedDeployCard.cost,
      atk: selectedDeployCard.atk,
      baseAtk: selectedDeployCard.atk,
      def: selectedDeployCard.def,
      baseDef: selectedDeployCard.def,
      maxDef: selectedDeployCard.def,
      shortHint: selectedDeployCard.shortHint,
      shield: 0,
      maxShield: 0,
      rebornUsed: false,
      hotfixed: false,
      canAttack: false,
      attacksLeft: 0,
      silencedTurns: 0,
      hasAutoScaling: false,
    };
    const next = [...state.board];
    if (next[insertIdx]) return null;
    next[insertIdx] = fakeUnit;
    const simulated = computeArchitectureChain(next);
    return simulated.length >= 2 && simulated.length > activeChain.length
      ? simulated
      : null;
  };
  const bossHpPct = Math.max(0, (state.boss.hp / state.boss.maxHp) * 100);
  const isResolving =
    state.phase !== 'PLAYER_TURN' && state.phase !== 'GAME_OVER';
  const bossTargetable =
    Boolean(state.selectedAttackerId) && validTargets.includes('BOSS');
  const enemyHasTaunt = state.boss.board.some(
    (u) => Boolean(u && !u.isDying && u.keyword === 'Taunt')
  );

  const hoveredCard =
    hoveredHandIdx !== null ? state.hand[hoveredHandIdx] : null;
  const hoveredCardCost =
    hoveredCard && canPlayCard(state, hoveredCard.instanceId)
      ? getEffectiveCardCost(state, hoveredCard)
      : 0;

  const arrowStart = state.selectedAttackerId
    ? getElementCenter(elementRefs.current[state.selectedAttackerId])
    : null;
  const arrowEnd = state.hoveredTargetId
    ? getElementCenter(elementRefs.current[state.hoveredTargetId])
    : cursorPos;

  const nextStage = state.stage < 16 ? ((state.stage + 1) as StageNumber) : null;
  const localizedBossInfo = localizeDynamicBoss({
    boss: state.boss,
    mode: state.mode,
    stage: state.stage,
    locale,
    wave: state.endlessRun?.wave,
    availabilityLabel: state.endlessRun?.availabilityLabel,
    dailyDateStr: state.dailyChallenge?.dateStr,
    dailyModifier: state.dailyChallenge?.modifier,
  });
  const bossDisplayName = localizedBossInfo.name;
  const bossDisplayThreat = localizedBossInfo.signatureThreat;
  const displayEngineerName = localizePlayerName(settings.playerName, locale);
  const localizedDailyMod = state.dailyChallenge
    ? getLocalizedDailyModifier(state.dailyChallenge.modifier, locale)
    : null;
  const localizedActiveSpec = state.activeSpec
    ? getLocalizedSpecDecision(state.stage, locale).options.find(
        (o) => o.id === state.activeSpec?.id
      ) ?? state.activeSpec
    : null;
  const localizedToast = activeToast
    ? getLocalizedAchievement(activeToast, locale)
    : null;
  const handCount = state.hand.length;
  const maxSpreadDeg = Math.min(26, Math.max(0, (handCount - 1) * 5));
  const enemyHandCount = state.boss.hand.length;
  const enemySpreadDeg = Math.min(36, Math.max(12, (enemyHandCount - 1) * 14));
  const effectiveCap = state.activeSpec?.effects.maxManaCapOverride ?? GAME_CONFIG.MAX_MANA;

  return (
    <div
      className={`arena ${state.mode === 'CHAOS_REVERSAL' ? 'chaos-mode' : ''} ${shaking ? 'screen-shake' : ''}`}
      onContextMenu={(e) => {
        if (state.selectedAttackerId || selectedDeployCardId) {
          e.preventDefault();
          setState((prev) => selectAttacker(prev, null));
          setSelectedDeployCardId(null);
        }
      }}
    >
      {/* Hearthstone-style Left Vertical History Bar */}
      <HistoryBar entries={state.battleLog} isChaosMode={state.mode === 'CHAOS_REVERSAL'} />

      {/* Top Royal Blue Ribbon */}
      <header className="top-bar">
        <div className="brand">
          <Flame size={19} color="#facc15" fill="#ea580c" />
          <span className="cr-title" style={{ fontSize: '0.98rem' }}>
            FRIDAY DEPLOY
          </span>
          <span className="stage-pill">
            {state.mode === 'ENDLESS' && state.endlessRun
              ? `🚀 ${t('combat.endlessHeader', {
                  wave: state.endlessRun.wave,
                  avail: state.endlessRun.availabilityLabel,
                })}`
              : state.mode === 'DAILY' && state.dailyChallenge
                ? `🔥 ${t('combat.dailyHeader', {
                    date: state.dailyChallenge.dateStr,
                  })}`
                : state.mode === 'CHAOS_REVERSAL'
                  ? `🔥 ${t('combat.chaosHeader', { stage: state.stage })}`
                  : t('combat.campaignHeader', {
                      stage: state.stage,
                      chapter: state.boss.chapter,
                    })}
          </span>
          <span className={`turn-pill ${state.mode === 'CHAOS_REVERSAL' ? 'chaos-turn-pill' : ''}`}>
            {state.mode === 'CHAOS_REVERSAL'
              ? t('combat.chaosTurnBadge', {
                  turn: state.turn,
                  max: state.chaosMaxTurns ?? GAME_CONFIG.CHAOS_MAX_TURNS,
                })
              : t('combat.turnBadge', { turn: state.turn })}
          </span>
          {state.mode === 'DAILY' && state.dailyChallenge && localizedDailyMod && (
            <span
              className="daily-mod-pill"
              title={localizedDailyMod.description}
            >
              {localizedDailyMod.badgeLabel}
            </span>
          )}
          {state.mode === 'ENDLESS' &&
            state.endlessRun &&
            state.endlessRun.relics.length > 0 && (
              <span
                className="endless-relic-bar"
                title={state.endlessRun.relics
                  .map((r) => {
                    const rel = getLocalizedRelic(RELIC_CATALOG[r], locale);
                    return `${rel.name}: ${rel.description}`;
                  })
                  .join('\n')}
              >
                {state.endlessRun.relics.map((r) => RELIC_CATALOG[r].emoji).join(' ')}
              </span>
            )}
          {localizedActiveSpec && (
            <span className="active-spec-badge" title={localizedActiveSpec.summary}>
              {localizedActiveSpec.badgeLabel}
            </span>
          )}
          <span className="phase-hint-pill">
            {state.partitionLockActive
              ? t('combat.cpLockedHint')
              : selectedDeployCard
                ? t('combat.placeHint')
                : state.phase === 'PLAYER_TURN'
                  ? state.selectedAttackerId
                    ? t('combat.selectTargetHint')
                    : t('combat.selectAttackerHint')
                  : state.phase === 'ENEMY_PLAY_REVEAL'
                    ? t('combat.enemyPlayingHint')
                    : t('combat.enemyActingHint')}
          </span>
        </div>
        <div className="top-controls">
          <button
            className="cr-btn icon-btn"
            onClick={() => setShowTutorial(true)}
            title={t('combat.guideBtnTitle')}
          >
            ❓ {t('combat.guideBtn')}
          </button>
          <button
            className="cr-btn icon-btn"
            onClick={() => setShowSettings(true)}
            title={t('combat.settingsBtnTitle', { name: displayEngineerName })}
          >
            ⚙️ {t('combat.settingsBtn')}
          </button>
          {!(showTutorial && tutorialMandatory) && (
            <button
              className="cr-btn icon-btn abort-btn"
              onClick={() => setShowAbortConfirm(true)}
              title={t('combat.abortTitle')}
            >
              <LogOut size={13} /> {t('combat.abortBtn')}
            </button>
          )}
        </div>
      </header>

      {/* Non-blocking Top-Center Hidden Achievement Toast (3.5s) */}
      {localizedToast && (
        <div className="achievement-toast" role="status">
          <div className="ach-toast-title">
            🏆 {t('achievements.toastTitle', { title: localizedToast.title })}
          </div>
          <div className="ach-toast-desc">{localizedToast.realWorldEvent}</div>
        </div>
      )}

      {/* 99.999% SLA Signed Crimson-Gold Banner */}
      {slaBannerText && (
        <div className="sla-snap-banner" role="alert">
          {slaBannerText}
        </div>
      )}

      {/* Golden Combo Trigger Banner */}
      {stage2UnlockBanner && (
        <div
          className="stage-unlock-hint-banner"
          role="status"
          onClick={() => setStage2UnlockBanner(false)}
        >
          <span>✨ {t('stage2Hint')}</span>
        </div>
      )}

      {comboBanner && (
        <div className="combo-banner">
          <Sparkles size={16} color="#fef08a" />
          <span>{localizeCombatText(comboBanner, locale)}</span>
        </div>
      )}

      {/* Boss Stage Row */}
      <section className="boss-stage-row">
        <div className="boss-side-info">
          <div className="boss-budget-pill arena-num">
            <Coins size={15} color="#fde047" />
            <span>
              {t('combat.enemyBudget', {
                mana: state.boss.mana,
                maxMana: state.boss.maxMana,
              })}
            </span>
          </div>
          <div className="boss-threat-tag">{bossDisplayThreat}</div>
        </div>

        <div
          ref={(el) => {
            elementRefs.current['BOSS'] = el;
          }}
          className={`boss-hero-anchor ${bossTargetable ? 'valid-target' : ''} ${
            state.selectedAttackerId && enemyHasTaunt ? 'taunt-blocked' : ''
          } ${bossHitFlash ? 'boss-hit-flash' : ''}`}
          onClick={() => handleTargetClick('BOSS')}
          onMouseEnter={() => {
            if (state.selectedAttackerId) {
              setState((prev) => setHoveredTarget(prev, 'BOSS'));
            }
          }}
          onMouseLeave={() => {
            if (state.hoveredTargetId === 'BOSS') {
              setState((prev) => setHoveredTarget(prev, null));
            }
          }}
        >
          {popups['BOSS'] && (
            <div className="floating-pop dmg">
              {localizeCombatText(popups['BOSS'].text ?? '', locale)}
            </div>
          )}
          {bossBubbleText && (
            <div className="comic-bubble">{bossBubbleText}</div>
          )}

          <div className="boss-shield-frame">
            <BossAvatar
              archetype={state.boss.archetype}
              name={bossDisplayName}
              avatarUrl={state.boss.avatarUrl}
            />
          </div>
          <div className="boss-nameplate arena-num">{bossDisplayName}</div>
          <div className="boss-hp-bar">
            <div className="boss-hp-fill" style={{ width: `${bossHpPct}%` }} />
            <div className="boss-hp-text arena-num">
              {state.mode === 'CHAOS_REVERSAL'
                ? t('combat.architectSlaLabel', {
                    hp: state.boss.hp,
                    max: state.boss.maxHp,
                  })
                : `${state.boss.hp} / ${state.boss.maxHp}`}
            </div>
          </div>
          {state.mode === 'CHAOS_REVERSAL' && (() => {
            const enemyChain = computeArchitectureChain(state.boss.board);
            if (enemyChain.length === 0) return null;
            const cappedMult = Math.min(GAME_CONFIG.ENEMY_CHAIN_MAX_MULT, enemyChain.multiplier);
            return (
              <div className={`enemy-arch-chain-strip ${enemyChain.length >= 2 ? 'is-lit' : ''}`}>
                <span>
                  {t('combat.enemyChainLabel', {
                    count: enemyChain.length,
                    mult: cappedMult.toFixed(1),
                  })}
                </span>
                <span className="enemy-chain-cap">{t('combat.enemyChainCapNote')}</span>
              </div>
            );
          })()}
        </div>

        <div className="boss-right-cluster">
          <div
            className="enemy-fan-wrap"
            ref={(el) => {
              elementRefs.current['BOSS_HAND'] = el;
            }}
          >
            <div className="enemy-fan">
              {state.boss.hand.map((c, idx) => {
                const norm = enemyHandCount > 1 ? idx / (enemyHandCount - 1) - 0.5 : 0;
                const angle = -norm * enemySpreadDeg;
                const yOffset = Math.abs(norm) * 18;
                const xOffset = norm * 14;
                const isRevealed = state.revealedEnemyCardId === c.instanceId;
                return isRevealed ? (
                  <div
                    key={c.instanceId}
                    className="enemy-revealed-mini"
                    title={t('combat.spyCardTitle', {
                      name: getLocalizedCardName(c, locale),
                      cost: c.cost,
                    })}
                    style={{
                      transform: `translate(${xOffset}px, ${yOffset}px) rotate(${angle}deg)`,
                      zIndex: idx + 1,
                    }}
                  >
                    <CardArt card={c} size={20} />
                    <span>{c.cost}</span>
                  </div>
                ) : (
                  <EnemyCardBack
                    key={c.instanceId}
                    style={{
                      transform: `translate(${xOffset}px, ${yOffset}px) rotate(${angle}deg)`,
                      zIndex: idx + 1,
                    }}
                  />
                );
              })}
            </div>
            <div className="enemy-hand-label">
              {t('combat.enemyHandLabel', { count: enemyHandCount })}
            </div>
          </div>

          <DeckPile
            owner="BOSS"
            count={state.boss.deck.length}
            fatigueCount={state.boss.fatigueCount}
            pileRef={(el) => {
              elementRefs.current['BOSS_DECK'] = el;
            }}
          />
        </div>
      </section>

      {/* Battlefield */}
      <main className="battlefield-wrap">
        <div className="battlefield-inner">
          <section className="board-section enemy-board">
            {state.mode !== 'CHAOS_REVERSAL' &&
              (() => {
                const hotfixAvail = canUseManualHotfix(state);
                const hasAnyHard =
                  state.activeHardIncidents.length > 0 ||
                  state.boss.board.some((u) => Boolean(u && !u.isDying && u.hardCounterRequired));
                if (!hasAnyHard) return null;
                return (
                  <div className="hard-incident-strip" role="status">
                    <div className="hard-incident-pills">
                      {state.activeHardIncidents.map((inc) => (
                        <span key={inc.templateId} className="hard-incident-pill">
                          ⚠{' '}
                          {inc.templateId === 'network_partition'
                            ? t('problemTags.hardIncidentPartition')
                            : t('problemTags.hardIncidentHerd')}
                        </span>
                      ))}
                    </div>
                    <button
                      className={`cr-btn manual-hotfix-btn ${hotfixAvail.allowed ? '' : 'is-disabled'}`}
                      disabled={!hotfixAvail.allowed}
                      title={t('problemTags.manualHotfixTitle')}
                      onClick={() => {
                        sfx.playHotfix();
                        setState((prev) => applyManualHotfix(prev));
                      }}
                    >
                      <Wrench size={12} />
                      <span>{t('problemTags.manualHotfixBtn')}</span>
                      <span className="mh-cost">
                        {hotfixAvail.reason === 'ALREADY_USED'
                          ? t('problemTags.manualHotfixUsed')
                          : hotfixAvail.costMode === 'BUDGET'
                            ? t('problemTags.manualHotfixBudget', {
                                cost: GAME_CONFIG.MANUAL_HOTFIX_BUDGET_COST,
                              })
                            : hotfixAvail.costMode === 'SLA'
                              ? t('problemTags.manualHotfixSla', {
                                  cost: GAME_CONFIG.MANUAL_HOTFIX_SLA_COST,
                                })
                              : t('problemTags.manualHotfixDisabledLow')}
                      </span>
                    </button>
                  </div>
                );
              })()}
            {Array.from({ length: GAME_CONFIG.MAX_BOARD_SIZE }).map((_, idx) => {
              const unit = state.boss.board[idx];
              if (!unit) {
                return (
                  <div key={`e_empty_${idx}`} className="pedestal-empty">
                    {t('combat.enemySlotLabel', { n: idx + 1 })}
                  </div>
                );
              }
              const isTarget =
                Boolean(state.selectedAttackerId) &&
                validTargets.includes(unit.instanceId);
              const pop = popups[unit.instanceId];
              const enemyThreats = unit.threatTags ?? getCardThreatTags(unit.templateId);
              const selAttacker = state.selectedAttackerId
                ? state.board.find((u) => u?.instanceId === state.selectedAttackerId) ?? null
                : null;
              const selSpell =
                !selAttacker && hoveredHandIdx !== null
                  ? state.hand[hoveredHandIdx] ?? null
                  : selectedDeployCard;
              const unitCounterEval =
                state.mode !== 'CHAOS_REVERSAL' && selAttacker
                  ? evaluateUnitCounter(
                      selAttacker,
                      unit,
                      state.activeHardIncidents,
                      false
                    )
                  : null;
              const spellMatchesUnit =
                state.mode !== 'CHAOS_REVERSAL' &&
                Boolean(
                  selSpell &&
                    findMatchingProblemTags(
                      selSpell.solvesTags ?? getCardSolvesTags(selSpell.templateId),
                      enemyThreats
                    ).length > 0
                );
              const showCounterBadge =
                Boolean(unitCounterEval?.isCounter) || spellMatchesUnit;
              const showReqCounterBadge = Boolean(unitCounterEval?.requiresHardCounter);

              return (
                <div
                  key={unit.instanceId}
                  ref={(el) => {
                    elementRefs.current[unit.instanceId] = el;
                  }}
                  onClick={() => handleTargetClick(unit.instanceId)}
                  onMouseEnter={() => {
                    if (state.selectedAttackerId) {
                      setState((prev) => setHoveredTarget(prev, unit.instanceId));
                    }
                  }}
                  onMouseLeave={() => {
                    if (state.hoveredTargetId === unit.instanceId) {
                      setState((prev) => setHoveredTarget(prev, null));
                    }
                  }}
                  className={`minion-token enemy-token ${
                    unit.keyword === 'Taunt' ? 'taunt-unit' : ''
                  } ${unit.hardCounterRequired ? 'hard-incident-unit' : ''} ${
                    showCounterBadge ? 'is-counter-target' : ''
                  } ${showReqCounterBadge ? 'is-locked-target' : ''} ${
                    isTarget ? 'valid-target' : ''
                  } ${
                    impactIds[unit.instanceId] ? 'impact-shake' : ''
                  } ${unit.isDying ? 'dying-shatter' : ''} ${
                    lunges.some((l) => l.unitId === unit.instanceId)
                      ? 'hidden-during-lunge'
                      : ''
                  }`}
                >
                  {showCounterBadge && (
                    <div className="token-counter-badge">
                      ⚡ {t('problemTags.counterBadge')}
                    </div>
                  )}
                  {showReqCounterBadge && !showCounterBadge && (
                    <div className="token-req-counter-badge">
                      ⚠ {t('problemTags.reqCounterBadge')}
                    </div>
                  )}
                  <div className="phys-tooltip">
                    {getLocalizedCardHint(unit, locale)}
                  </div>
                  {unit.shield > 0 && <div className="shield-bubble-dome" />}
                  {shatterIds[unit.instanceId] && (
                    <div className="shield-shatter-ring" />
                  )}
                  {pop && (
                    <div
                      className={`floating-pop ${
                        pop.type === 'UNIT_DAMAGED' ? 'dmg' : ''
                      }`}
                    >
                      {localizeCombatText(pop.text ?? '', locale)}
                    </div>
                  )}
                  {unit.keyword && (
                    <div className="token-kw-corner">
                      <KeywordBadge keyword={unit.keyword} />
                    </div>
                  )}
                  <div className="token-art-wrap">
                    <CardArt
                      card={{
                        templateId: unit.templateId,
                        faction: 'BOSS',
                        kind: 'MINION',
                        keyword: unit.keyword,
                      }}
                      size={26}
                    />
                  </div>
                  <div className="token-name">
                    {getLocalizedCardName(unit, locale)}
                  </div>
                  {enemyThreats.length > 0 && (
                    <div className="token-ptag-row">
                      {enemyThreats.slice(0, 2).map((tag) => (
                        <ProblemTagBadge key={tag} tag={tag} mode="threat" compact />
                      ))}
                    </div>
                  )}
                  <div className="token-stats-bar">
                    <div
                      className={`stat-gem atk-gem ${
                        unit.atk < unit.baseAtk
                          ? 'stat-is-red'
                          : unit.atk > unit.baseAtk
                            ? 'stat-is-green'
                            : ''
                      }`}
                    >
                      <Swords size={11} strokeWidth={2.8} />
                      <span className={getAtkClass(unit)}>{unit.atk}</span>
                    </div>
                    <div
                      className={`stat-gem def-gem ${
                        unit.def < unit.maxDef
                          ? 'stat-is-red'
                          : unit.def > unit.baseDef
                            ? 'stat-is-green'
                            : ''
                      }`}
                    >
                      <Shield size={11} strokeWidth={2.8} />
                      <span className={getDefClass(unit)}>{unit.def}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="arena-river">
            {eventBeamActive && <div className="event-stream-beam" aria-hidden="true" />}
          </div>

          {/* Minimal Live Architecture Chain Indicator (hidden on Stage 1 until unlocked at Stage 2) */}
          {state.archChainEnabled !== false && (
            <div className={`arch-chain-bar ${activeChain.isComplete ? 'complete' : ''}`}>
              <span className="arch-chain-title">{t('combat.archChainTitle')}</span>
              <div className="arch-chain-dots">
                {ARCH_TIERS.map((tierInfo, idx) => {
                  const inChain = activeChain.tiers.includes(tierInfo.tier);
                  const onBoard = state.board.some(
                    (u) => Boolean(u && !u.isDying && getUnitArchTier(u.templateId) === tierInfo.tier)
                  );
                  return (
                    <span key={tierInfo.tier} className="arch-chain-step">
                      <span
                        className={`arch-tier-pill ${
                          inChain ? 'lit' : onBoard ? 'present' : ''
                        }`}
                      >
                        {t(`tiers.${tierInfo.tier}`)}
                      </span>
                      {idx < ARCH_TIERS.length - 1 && (
                        <span className={`arch-tier-arrow ${inChain ? 'lit' : ''}`}>→</span>
                      )}
                    </span>
                  );
                })}
              </div>
              <span
                className={`arch-chain-mult ${
                  activeChain.length >= 2
                    ? 'active'
                    : activeChain.length === 1
                      ? 'single'
                      : ''
                } ${activeChain.isComplete ? 'complete' : ''}`}
              >
                {activeChain.length >= 5
                  ? t('combat.chainComplete')
                  : activeChain.length >= 2
                    ? t('combat.chainCount', {
                        count: activeChain.length,
                        mult: activeChain.multiplier.toFixed(1),
                      })
                    : activeChain.length === 1
                      ? t('combat.chainSingle', {
                          tier: activeChain.tiers[0],
                          label: ARCH_TIERS[activeChain.tiers[0] - 1].shortLabel,
                        })
                      : t('combat.chainHint')}
              </span>
            </div>
          )}

          {(() => {
            const activeArchs = state.activeArchetypes ?? [];
            const hasEdge = activeArchs.includes('EDGE_CACHE');
            const hasMultiDc = activeArchs.includes('MULTI_DC_HA');

            return (
              <section
                className={`board-section player-board ${
                  hasEdge ? 'arch-zero-db-active' : ''
                } ${hasMultiDc ? 'arch-resilience-active' : ''}`}
              >
                {activeArchs.length > 0 && (
                  <div className="archetype-live-pill-row">
                    {activeArchs.map((aid) => {
                      const def = ARCHETYPE_MAP[aid];
                      return (
                        <div
                          key={aid}
                          className={`archetype-live-pill arch-${aid}`}
                          title={t(`archetypes.${aid}_bonus`)}
                        >
                          {def.icon} {t('archetypes.livePill', { name: t(`archetypes.${aid}`) })}
                        </div>
                      );
                    })}
                  </div>
                )}

                {Array.from({ length: GAME_CONFIG.MAX_BOARD_SIZE }).map((_, idx) => {
              const unit = state.board[idx];
              const isPlacing = Boolean(selectedDeployCard);
              if (!unit) {
                const chainBoost = isPlacing ? previewChainAt(idx) : null;
                return (
                  <div
                    key={`p_empty_${idx}`}
                    className={`pedestal-empty ${
                      isPlacing ? 'placement-drop-slot' : ''
                    }`}
                    onClick={() => {
                      if (selectedDeployCard) {
                        deployCardAt(selectedDeployCard.instanceId, idx);
                      }
                    }}
                  >
                    {chainBoost && (
                      <span className="placement-chain-chip">
                        {t('combat.placeChainPreview', {
                          count: chainBoost.length,
                          mult: chainBoost.multiplier.toFixed(1),
                        })}
                      </span>
                    )}
                    <span>
                      {isPlacing
                        ? t('combat.placeHere')
                        : t('combat.slotLabel', { n: idx + 1 })}
                    </span>
                    {idx === 0 && !isPlacing && state.archChainEnabled !== false && (
                      <small className="pedestal-hint">{t('combat.slotHint')}</small>
                    )}
                  </div>
                );
              }
              const unitTierBadge = getArchTierBadge(unit.templateId);
              const ready =
                state.phase === 'PLAYER_TURN' &&
                !unit.isDying &&
                unit.canAttack &&
                unit.attacksLeft > 0 &&
                unit.silencedTurns === 0;
              const isSelected = state.selectedAttackerId === unit.instanceId;
              const isHotfixTarget =
                hotfixMode && canApplyHotfix(state, unit.instanceId);
              const pop = popups[unit.instanceId];
              const slam = slamAnims[unit.instanceId];

              return (
                <div
                  key={unit.instanceId}
                  ref={(el) => {
                    elementRefs.current[unit.instanceId] = el;
                  }}
                  style={
                    slam
                      ? ({
                          '--slam-dx': `${slam.dx}px`,
                          '--slam-dy': `${slam.dy}px`,
                        } as CSSProperties)
                      : undefined
                  }
                  onClick={() => handlePlayerUnitClick(unit.instanceId)}
                  className={`minion-token ${
                    unit.keyword === 'Taunt' ? 'taunt-unit' : ''
                  } ${ready && !hotfixMode && !isPlacing ? 'ready-attack' : ''} ${
                    isSelected ? 'selected-attacker' : ''
                  } ${isHotfixTarget ? 'hotfix-target' : ''} ${
                    chainGlowIds[unit.instanceId] ? 'chain-highlight' : ''
                  } ${
                    unit.silencedTurns > 0 ? 'silenced' : ''
                  } ${impactIds[unit.instanceId] ? 'impact-shake' : ''} ${
                    unit.isDying ? 'dying-shatter' : ''
                  } ${slam ? 'slam-in' : ''} ${
                    lunges.some((l) => l.unitId === unit.instanceId)
                      ? 'hidden-during-lunge'
                      : ''
                  }`}
                >
                  <div className="phys-tooltip">
                    <div>{getLocalizedCardHint(unit, locale)}</div>
                    {(() => {
                      const r = unit.solvesReason ?? getCardSolvesReason(unit.templateId);
                      return r ? (
                        <div className="phys-tooltip-reason">
                          {locale === 'zh-TW' ? r.zhTW : r.en}
                        </div>
                      ) : null;
                    })()}
                  </div>
                  {chainGlowIds[unit.instanceId] && (
                    <div className="chain-mult-pop">
                      {chainGlowIds[unit.instanceId]}
                    </div>
                  )}
                  {slamRings[unit.instanceId] && (
                    <div className="slam-dust-ring" />
                  )}
                  {unit.shield > 0 && (
                    <div className="shield-bubble-dome">
                      {unit.shield > 1 && (
                        <span className="shield-layer-chip">{unit.shield}</span>
                      )}
                    </div>
                  )}
                  {shatterIds[unit.instanceId] && (
                    <div className="shield-shatter-ring" />
                  )}
                  {pop && (
                    <div
                      className={`floating-pop ${
                        pop.type === 'UNIT_DAMAGED' ||
                        pop.type === 'DEBT_TRIGGERED' ||
                        pop.type === 'UNIT_PARTITIONED'
                          ? 'dmg'
                          : pop.type === 'HOTFIX_APPLIED' ||
                              pop.type === 'AUTO_SCALING_BUFF' ||
                              pop.type === 'SYNERGY_TRIGGERED'
                            ? 'buff'
                            : ''
                      }`}
                    >
                      {localizeCombatText(pop.text ?? '', locale)}
                    </div>
                  )}

                  {unit.keyword && (
                    <div className="token-kw-corner">
                      <KeywordBadge keyword={unit.keyword} />
                    </div>
                  )}

                  {unit.silencedTurns > 0 ? (
                    <span className="token-status-badge isolated">
                      {t('combat.statusIsolated')}
                    </span>
                  ) : ready ? (
                    <span className="token-status-badge ready">
                      {t('combat.statusReady')}
                    </span>
                  ) : (
                    <span className="token-status-badge sleep">
                      {t('combat.statusSleep')}
                    </span>
                  )}

                  <div className="token-art-wrap">
                    <CardArt
                      card={{
                        templateId: unit.templateId,
                        faction: 'PLAYER',
                        kind: 'MINION',
                        keyword: unit.keyword,
                      }}
                      size={24}
                    />
                    {unitTierBadge && (
                      <span
                        className={`token-tier-badge ${
                          state.archChainEnabled !== false &&
                          activeChain.unitIds.includes(unit.instanceId) &&
                          activeChain.length >= 2
                            ? 'in-chain'
                            : ''
                        }`}
                      >
                        {t(`tiers.${unitTierBadge.tier}`)}
                      </span>
                    )}
                  </div>
                  <div className="token-name">
                    {getLocalizedCardName(unit, locale)}
                  </div>
                  <div className="token-stats-bar">
                    <div
                      className={`stat-gem atk-gem ${
                        unit.atk < unit.baseAtk
                          ? 'stat-is-red'
                          : unit.atk > unit.baseAtk
                            ? 'stat-is-green'
                            : ''
                      }`}
                    >
                      <Swords size={11} strokeWidth={2.8} />
                      <span className={getAtkClass(unit)}>{unit.atk}</span>
                    </div>
                    <div
                      className={`stat-gem def-gem ${
                        unit.def < unit.maxDef
                          ? 'stat-is-red'
                          : unit.def > unit.baseDef
                            ? 'stat-is-green'
                            : ''
                      }`}
                    >
                      <Shield size={11} strokeWidth={2.8} />
                      <span className={getDefClass(unit)}>{unit.def}</span>
                    </div>
                  </div>
                </div>
              );
            })}
              </section>
            );
          })()}
        </div>
      </main>

      {/* Player HUD */}
      <section className="player-hud">
        <div className="hud-metrics">
          <div
            ref={(el) => {
              elementRefs.current['PLAYER_SLA'] = el;
            }}
            className={`sla-badge ${
              state.sla < GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD ? 'sla-low' : ''
            } ${impactIds['PLAYER_SLA'] ? 'impact-shake' : ''}`}
            style={{ position: 'relative' }}
          >
            <Shield size={18} color="#fff" />
            <span className="sla-val arena-num">
              {state.mode === 'CHAOS_REVERSAL'
                ? t('combat.chaosPressureLabel', {
                    hp: state.sla,
                    max: state.maxSla,
                  })
                : `SLA ${state.sla}/${state.maxSla}`}
            </span>
            {popups['PLAYER_SLA'] && (
              <div className="floating-pop buff">
                {localizeCombatText(popups['PLAYER_SLA'].text ?? '', locale)}
              </div>
            )}
          </div>

          <div className="budget-bar-wrap">
            <div className="budget-coin-badge">
              <Coins size={14} color="#fef08a" />
              <span className="arena-num">{state.mana}</span>
            </div>
            <div>
              <div className="budget-track">
                {Array.from({ length: Math.max(effectiveCap, state.mana) }).map(
                  (_, i) => {
                    const isFilled = i < state.mana;
                    const isSpending =
                      isFilled &&
                      hoveredCardCost > 0 &&
                      i >= state.mana - hoveredCardCost;
                    return (
                      <span
                        key={i}
                        className={`budget-cell ${isFilled ? 'filled' : ''} ${
                          isSpending ? 'spending' : ''
                        }`}
                      />
                    );
                  }
                )}
              </div>
              <div className="budget-caption">
                {t('combat.budgetCaption', {
                  mana: state.mana,
                  maxMana: state.maxMana,
                  cap: effectiveCap,
                })}
                {hoveredCardCost > 0
                  ? t('combat.budgetSpending', {
                      cost: hoveredCardCost,
                      left: state.mana - hoveredCardCost,
                    })
                  : ''}
              </div>
            </div>
          </div>

          <span
            className={`cb-chip ${
              state.slaPledgeSigned ? 'pledged' : ''
            }`}
          >
            <Zap size={12} color="#facc15" />
            {state.slaPledgeSigned
              ? t('combat.cbPledged', { streak: state.slaCleanTurnsStreak })
              : state.circuitBreakerTriggered
                ? t('combat.cbTriggered')
                : t('combat.cbStandby', {
                    threshold: GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD,
                  })}
          </span>
        </div>

        <div className="hud-actions">
          {state.mode !== 'CHAOS_REVERSAL' &&
            unlockedFeatures.slaContract &&
            state.turn >= GAME_CONFIG.SLA_SNAP_UNLOCK_TURN && (
              <button
              className={`cr-btn sla-snap-btn ${
                state.slaPledgeSigned ? 'signed' : ''
              }`}
              disabled={isResolving || isPlayerAttacking || state.slaPledgeSigned}
              onClick={handleSignSlaPledge}
              title={t('combat.signSlaTitle')}
            >
              {state.slaPledgeSigned
                ? `✅ ${t('combat.slaSignedBtn')}`
                : `📜 ${t('combat.signSlaBtn')}`}
            </button>
            )}

          <div className="scale-up-wrap">
            <div className="scale-up-tooltip">
              {state.scaleUpUsedThisTurn
                ? t('combat.scaleUpUsedTitle')
                : t('combat.scaleUpTooltip')}
            </div>
            <button
              className={`cr-btn hotfix-btn ${hotfixMode ? 'active' : ''}`}
              disabled={isResolving || !scaleUpAvailable}
              onClick={() => {
                setSelectedDeployCardId(null);
                setState((prev) => selectAttacker(prev, null));
                setHotfixMode((m) => !m);
              }}
            >
              <Wrench size={15} />
              {!hotfixUnlocked
                ? t('combat.scaleUpLocked')
                : state.scaleUpUsedThisTurn
                  ? t('combat.scaleUpUsed')
                  : t('combat.scaleUpBtn', { pts: state.hotfixPoints })}
            </button>
          </div>

          <button
            className="cr-btn end-turn-btn"
            disabled={isResolving || isPlayerAttacking || dyingNow || state.phase === 'GAME_OVER'}
            onClick={handleEndTurn}
          >
            {isResolving ? t('combat.enemyActingHint') : t('combat.endTurnBtn')}
          </button>
        </div>
      </section>

      {/* Player Arc Fan Hand + Physical 3D Deck Pile */}
      <div className="player-hand-row">
        <section
          className="fan-hand-stage"
          ref={(el) => {
            elementRefs.current['PLAYER_HAND'] = el;
          }}
        >
          {state.hand.map((card, idx) => {
            const effCost = getEffectiveCardCost(state, card);
            const displayCard =
              effCost !== card.cost ? { ...card, cost: effCost } : card;
            const playable = canPlayCard(state, card.instanceId);
            const norm = handCount > 1 ? idx / (handCount - 1) - 0.5 : 0;
            const baseRotate = norm * maxSpreadDeg;
            const baseY = Math.abs(norm) * Math.abs(norm) * 32;
            const isHovered = hoveredHandIdx === idx;
            const isFlyingIn = Boolean(hiddenDrawIds[card.instanceId]);

            let pushX = 0;
            if (hoveredHandIdx !== null && hoveredHandIdx !== idx) {
              pushX = idx < hoveredHandIdx ? -28 : 28;
            }

            const transform = isHovered
              ? 'translateY(-42px) rotate(0deg) scale(1.26)'
              : `translateX(${pushX}px) translateY(${baseY}px) rotate(${baseRotate}deg)`;

            return (
              <div
                key={card.instanceId}
                ref={(el) => {
                  elementRefs.current[`hand_${card.instanceId}`] = el;
                }}
                className="fan-card-slot"
                style={{
                  transform,
                  zIndex: isHovered ? 80 : idx + 1,
                  opacity: isFlyingIn ? 0 : 1,
                }}
                onMouseEnter={() => setHoveredHandIdx(idx)}
                onMouseLeave={() => setHoveredHandIdx(null)}
              >
                <div
                  className={`fan-card-wrap ${
                    selectedDeployCardId === card.instanceId ? 'selected-for-deploy' : ''
                  }`}
                  onDoubleClick={() => deployCardAt(card.instanceId)}
                >
                  <PhysicalCard
                    card={displayCard}
                    playable={playable}
                    isHovered={isHovered || selectedDeployCardId === card.instanceId}
                    onClick={() => handlePlayCard(card.instanceId)}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <div className="player-deck-spot">
          <DeckPile
            owner="PLAYER"
            count={state.deck.length}
            fatigueCount={state.fatigueCount}
            pileRef={(el) => {
              elementRefs.current['PLAYER_DECK'] = el;
            }}
          />
        </div>
      </div>

      {/* 3-Phase Physical Card-Body Lunges */}
      {lunges.map((l) => (
        <div
          key={l.id}
          className="lunge-card-clone"
          style={
            {
              left: `${l.startX}px`,
              top: `${l.startY}px`,
              '--lunge-x': `${l.dx}px`,
              '--lunge-y': `${l.dy}px`,
            } as CSSProperties
          }
        >
          <div
            className={`minion-token ${
              l.unit.owner === 'BOSS' ? 'enemy-token' : ''
            } ${l.unit.keyword === 'Taunt' ? 'taunt-unit' : ''}`}
          >
            {l.unit.keyword && (
              <div className="token-kw-corner">
                <KeywordBadge keyword={l.unit.keyword} />
              </div>
            )}
            <div className="token-art-wrap">
              <CardArt
                card={{
                  templateId: l.unit.templateId,
                  faction: l.unit.owner,
                  kind: 'MINION',
                  keyword: l.unit.keyword,
                }}
                size={26}
              />
            </div>
            <div className="token-name">
              {getLocalizedCardName(l.unit, locale)}
            </div>
            <div className="token-stats-bar">
              <div className="stat-gem atk-gem">
                <Swords size={11} strokeWidth={2.8} />
                <span className={getAtkClass(l.unit)}>{l.unit.atk}</span>
              </div>
              <div className="stat-gem def-gem">
                <Shield size={11} strokeWidth={2.8} />
                <span className={getDefClass(l.unit)}>{l.unit.def}</span>
              </div>
            </div>
          </div>
        </div>
      ))}

      {sparks.map((s) => (
        <div
          key={s.id}
          className="impact-spark-burst"
          style={{ left: `${s.x}px`, top: `${s.y}px` }}
        />
      ))}

      {/* 540ms 3D Flip Flying Draw Card */}
      {drawFlights.map((df) => (
        <div
          key={df.id}
          className={`flying-draw-3d ${df.owner === 'BOSS' ? 'boss' : 'player'}`}
          style={
            {
              left: `${df.startX}px`,
              top: `${df.startY}px`,
              '--draw-dx': `${df.dx}px`,
              '--draw-dy': `${df.dy}px`,
            } as CSSProperties
          }
        >
          <div className="flying-draw-inner">
            <div className="flying-draw-back">
              <Layers size={20} />
            </div>
            {df.owner === 'PLAYER' && df.card && (
              <div className="flying-draw-front">
                <PhysicalCard card={df.card} playable showTooltip={false} />
              </div>
            )}
          </div>
        </div>
      ))}

      {/* 1.8s Center Boss Card Reveal */}
      {state.phase === 'ENEMY_PLAY_REVEAL' && state.boss.revealedCard && (
        <div className="enemy-reveal-overlay">
          <div className="reveal-banner">{t('combat.revealBanner')}</div>
          <PhysicalCard
            card={localizeCardInstance(state.boss.revealedCard, locale)}
            playable
            showTooltip={false}
          />
          <div className="reveal-hint-pill">
            {getLocalizedCardHint(state.boss.revealedCard, locale)}
          </div>
        </div>
      )}

      {state.selectedAttackerId && (
        <TargetingOverlay
          start={arrowStart}
          end={arrowEnd}
          preview={activePreview}
          isValidTarget={
            state.hoveredTargetId
              ? validTargets.includes(state.hoveredTargetId)
              : true
          }
        />
      )}

      {state.screen === 'ENDLESS_REWARD' && state.endlessRun && (
        <EndlessRewardModal
          run={state.endlessRun}
          slaAfterWave={state.sla}
          maxSla={state.maxSla}
          onPickCard={(tpl) => {
            sfx.playDeploy();
            recordedOutcomeKeyRef.current = null;
            setState((prev) => pickEndlessRewardCard(prev, tpl, Date.now()));
          }}
          onPickRelic={(rid) => {
            sfx.playCombo();
            recordedOutcomeKeyRef.current = null;
            setState((prev) => pickEndlessRewardRelic(prev, rid, Date.now()));
          }}
        />
      )}

      {state.phase === 'GAME_OVER' && state.result === 'DEFEAT' && state.mode === 'ENDLESS' && state.endlessRun ? (
        <div className="modal-backdrop">
          <div className="review-card endless-gameover-card">
            <div className="review-title arena-num loss">
              💥 {t('victory.endlessLostTitle', { wave: state.endlessRun.wave })}
            </div>
            <div className="endless-nearmiss-box">
              <div>
                {t('victory.endlessAchieved', {
                  avail: state.endlessRun.availabilityLabel,
                })}
              </div>
              <div className="nearmiss-hint">
                {t('victory.endlessNearMiss', {
                  next: state.endlessRun.nextAvailabilityLabel,
                })}
              </div>
              <div className="nearmiss-best">
                {t('victory.endlessBest', {
                  wave: endlessProgress.bestWave,
                  avail: endlessProgress.bestAvailability,
                })}
              </div>
            </div>
            <div className="review-actions">
              <button
                className="cr-btn restart-btn"
                onClick={() =>
                  runTransition(() => handleSelectStage(state.stage, 'ENDLESS'))
                }
              >
                {t('victory.endlessBackBtn')}
              </button>
              <button
                className="cr-btn endless-instant-btn"
                onClick={handleStartEndless}
              >
                ⚡ {t('victory.endlessRestartBtn')}
              </button>
            </div>
          </div>
        </div>
      ) : state.phase === 'GAME_OVER' && state.result === 'DEFEAT' && state.slaPledgeSigned ? (
        <P0IncidentModal
          state={state}
          playerName={settings.playerName}
          trophyLost={lastOutcomeDelta.trophyChange}
          onReturnMap={() =>
            runTransition(() => handleSelectStage(state.stage, 'STAGES'))
          }
          onRetry={() => {
            recordedOutcomeKeyRef.current = null;
            setLastOutcomeDelta({
              trophyChange: 0,
              bonusChange: 0,
              overtimePay: false,
              earnedFiveNinesBadge: false,
              earnedSGradeBonus: false,
            });
            setSlaBannerText(null);
            setState(
              openSpecSelect(
                createInitialState(
                  state.stage,
                  Date.now(),
                  false,
                  validateDeck(activeDeck).valid ? activeDeck : undefined
                )
              )
            );
          }}
        />
      ) : state.screen === 'GAME_OVER' &&
        state.phase === 'GAME_OVER' &&
        state.result &&
        state.mode === 'CHAOS_REVERSAL' ? (
        <div className="modal-backdrop">
          <div className="review-card chaos-review-card">
            <div
              className={`review-title arena-num ${
                state.result === 'VICTORY' ? 'win' : 'loss'
              }`}
            >
              {state.result === 'VICTORY'
                ? `🔥 ${t('victory.chaosWinTitle', { stage: state.stage })}`
                : state.chaosDefeatReason === 'TURN_LIMIT'
                  ? `🛡️ ${t('victory.chaosLossTitleTurnLimit')}`
                  : `💥 ${t('victory.chaosLossTitlePressure')}`}
            </div>
            <div style={{ color: '#fde68a', fontSize: '0.86rem', fontWeight: 800 }}>
              {t('victory.chaosMeta', {
                chapter: state.boss.chapter,
                turn: state.turn,
                max: state.chaosMaxTurns ?? GAME_CONFIG.CHAOS_MAX_TURNS,
              })}
            </div>
            <div className="chaos-summary-stats">
              <div className="chaos-stat-box">
                <span>
                  {t('victory.chaosTurnsStat', {
                    turn: state.turn,
                    max: state.chaosMaxTurns ?? GAME_CONFIG.CHAOS_MAX_TURNS,
                  })}
                </span>
              </div>
              <div className="chaos-stat-box">
                <span>
                  {t('victory.chaosDamageStat', {
                    dmg: state.totalArchitectSlaDamage ?? 0,
                  })}
                </span>
              </div>
            </div>
            {state.result === 'DEFEAT' && (
              <div className="review-summary">
                {state.chaosDefeatReason === 'TURN_LIMIT'
                  ? t('victory.chaosLossSubTurnLimit')
                  : t('victory.chaosLossSubPressure')}
              </div>
            )}
            {state.result === 'VICTORY' && lastOutcomeDelta.bonusChange > 0 ? (
              <div className="trophy-earn-pill">
                💰 {t('victory.bonusGain', {
                  amount: lastOutcomeDelta.bonusChange.toLocaleString(),
                })}
                {lastOutcomeDelta.isFirstChaosClear
                  ? t('victory.chaosFirstBonus')
                  : t('victory.chaosRepeatBonus')}
              </div>
            ) : (
              <div className="trophy-earn-pill loss-pill">
                {t('victory.chaosNoBonus')}
              </div>
            )}
            <div className="review-actions">
              <button
                className="cr-btn restart-btn"
                onClick={() =>
                  runTransition(() => handleSelectStage(state.stage, 'STAGES'), {
                    chaosTheme: true,
                  })
                }
              >
                {t('victory.returnMapBtn')}
              </button>
              <button
                className="cr-btn chaos-start-btn"
                onClick={() => handleStartChaosReversal(state.stage)}
              >
                <RotateCcw size={15} /> {t('combat.restartBtn')}
              </button>
            </div>
          </div>
        </div>
      ) : (
        state.screen === 'GAME_OVER' &&
        state.phase === 'GAME_OVER' &&
        state.result && (
          <div className="modal-backdrop">
            <div className="review-card">
              <div
                className={`review-title arena-num ${
                  state.result === 'VICTORY' ? 'win' : 'loss'
                }`}
              >
                {state.result === 'VICTORY'
                  ? `🏆 ${t('victory.winTitle', { stage: state.stage })}`
                  : `💥 ${t('victory.lossTitle')}`}
              </div>
              <div style={{ color: '#fde68a', fontSize: '0.86rem', fontWeight: 800 }}>
                {t('victory.reviewMeta', {
                  chapter: state.boss.chapter,
                  turn: state.turn,
                })}
                {state.result === 'VICTORY' ? t('victory.blueprintUnlocked') : ''}
              </div>
              {state.result === 'VICTORY' && (
                <div className="arch-grade-report-card">
                  <div className={`grade-stamp-badge grade-${battleGradeReport.grade}`}>
                    {battleGradeReport.grade}
                  </div>
                  <div className="grade-details-col">
                    <div className="grade-header-row">
                      <span>{t('victory.gradeTitle')}</span>
                      <strong className="arena-num">{battleGradeReport.totalScore} / 100</strong>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>
                        {t('victory.gradeAvailability', {
                          sla: Math.min(50, Math.max(0, state.sla)),
                        })}
                      </span>
                      <span>{battleGradeReport.availabilityScore} / 40</span>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>
                        {t('victory.gradeFinOps', {
                          spent: battleGradeReport.totalBudgetSpent,
                          par: battleGradeReport.parBudget,
                        })}
                      </span>
                      <span>{battleGradeReport.finOpsScore} / 35</span>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>
                        {t('victory.gradeArch', {
                          len: battleGradeReport.maxChainLength,
                        })}
                      </span>
                      <span>{battleGradeReport.archScore} / 25</span>
                    </div>
                  </div>
                </div>
              )}
              {lastOutcomeDelta.bonusChange > 0 && (
                <div className="trophy-earn-pill">
                  💰 {t('victory.bonusGain', {
                    amount: lastOutcomeDelta.bonusChange.toLocaleString(),
                  })}
                  {lastOutcomeDelta.overtimePay ? t('victory.overtimePayTag') : ''}
                  {lastOutcomeDelta.earnedFiveNinesBadge
                    ? t('victory.fiveNinesUnlocked')
                    : ''}
                  {lastOutcomeDelta.earnedSGradeBonus
                    ? t('victory.firstSBonus')
                    : ''}
                </div>
              )}
              {state.result === 'DEFEAT' &&
                state.slaPledgeSigned &&
                lastOutcomeDelta.bonusChange === 0 && (
                  <div className="trophy-earn-pill loss-pill">
                    ⚠️ {t('victory.slaDefeatNoOvertime')}
                  </div>
                )}
              {state.result === 'VICTORY' && state.mode === 'DAILY' && state.dailyChallenge && (
                <div className="daily-share-box">
                  <pre className="daily-report-preview">
                    {buildDailyShareReport(
                      state,
                      state.dailyChallenge.dateStr,
                      displayEngineerName,
                      locale
                    )}
                  </pre>
                  <button
                    className="cr-btn daily-copy-btn"
                    onClick={handleCopyDailyReport}
                  >
                    {copiedReport
                      ? `✅ ${t('victory.copiedReport')}`
                      : `📋 ${t('victory.copyReport')}`}
                  </button>
                </div>
              )}
              <div className="review-summary">
                {generatePostBattleReview(state, locale)}
              </div>
              {state.countersTriggeredCount > 0 && (
                <div className="rca-counter-stat">
                  ⚡ {t('problemTags.countersStat', { count: state.countersTriggeredCount })}
                </div>
              )}
              {state.result === 'DEFEAT' &&
                state.mode !== 'CHAOS_REVERSAL' &&
                (() => {
                  const topTags = getTopThreatTags(state.topThreatTagsTaken, 2);
                  if (topTags.length === 0) return null;
                  const recs = getRecommendedCounterCards(
                    topTags.map((x) => x.tag),
                    PLAYER_CARD_CATALOG,
                    collection.ownedCounts,
                    3
                  );
                  return (
                    <div className="rca-hint-box">
                      <div className="rca-head">
                        <span className="rca-title">{t('problemTags.rcaTitle')}</span>
                        <div className="rca-tags">
                          {topTags.map(({ tag, damage }) => (
                            <span key={tag} className="rca-tag-item">
                              <ProblemTagBadge tag={tag} mode="threat" compact />
                              <small>-{damage}</small>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="rca-bottom">
                        <span className="rca-rec-label">{t('problemTags.rcaCountersLabel')}</span>
                        <div className="rca-rec-cards">
                          {recs.map((c) => (
                            <span key={c.templateId} className="rca-rec-chip">
                              {getLocalizedCardName(c, locale)}
                            </span>
                          ))}
                        </div>
                        <button
                          className="cr-btn rca-jump-btn"
                          onClick={() => {
                            setInitialSolvesFilter(topTags[0].tag);
                            runTransition(() => handleSelectStage(state.stage, 'INTEL'));
                          }}
                        >
                          {t('problemTags.rcaOpenDeckBtn')}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              {state.result === 'VICTORY' && newlyUnlockedCardNames.length > 0 && (
                <div className="unlock-cards-banner">
                  🎉 {t('victory.newCardsUnlocked', {
                    cards: newlyUnlockedCardNames.join(locale === 'en' ? ', ' : '、'),
                  })}
                </div>
              )}
              <div className="review-actions">
                <button
                  className="cr-btn restart-btn"
                  onClick={() => {
                    runTransition(() => {
                      if (state.result === 'VICTORY' && state.mode === 'CAMPAIGN') {
                        setAutoOpenBlueprintStage(state.stage);
                      }
                      handleSelectStage(
                        state.stage,
                        state.mode === 'DAILY' ? 'BATTLE' : 'STAGES'
                      );
                    });
                  }}
                >
                  {state.mode === 'DAILY'
                    ? t('victory.returnLobbyBtn')
                    : state.result === 'VICTORY'
                      ? t('victory.viewBlueprintBtn')
                      : t('victory.returnMapBtn')}
                </button>
                {state.result === 'VICTORY' && state.mode === 'CAMPAIGN' && nextStage && (
                  <button
                    className="cr-btn next-stage-btn"
                    onClick={() =>
                      runTransition(() => handleSelectStage(nextStage, 'BATTLE'))
                    }
                  >
                    {t('victory.nextStageBtn', { stage: nextStage })}
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
      {showTutorial && (
        <OnboardingTutorial
          mandatory={tutorialMandatory}
          onComplete={handleCompleteTutorial}
          onSkip={handleSkipTutorial}
        />
      )}
      {showAbortConfirm && (
        <div
          className="modal-backdrop abort-confirm-backdrop"
          onClick={() => setShowAbortConfirm(false)}
        >
          <div
            className="abort-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('combat.abortModalTitle')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="abort-confirm-title">
              <LogOut size={18} color="#fb7185" />
              <span>{t('combat.abortModalTitle')}</span>
            </div>
            <p className="abort-confirm-body">{t('combat.abortModalBody')}</p>
            <div className="abort-confirm-actions">
              <button
                className="cr-btn abort-keep-btn"
                onClick={() => setShowAbortConfirm(false)}
              >
                {t('combat.abortCancelBtn')}
              </button>
              <button
                className="cr-btn abort-confirm-btn"
                onClick={handleConfirmAbort}
              >
                {t('combat.abortConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
      {showSettings && (
        <SettingsModal
          playerName={settings.playerName}
          audioSettings={audioSettings}
          onChangeAudioSettings={handleChangeAudioSettings}
          onTestSfx={() => sfx.playTestTick()}
          onSaveName={handleSavePlayerName}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
  };

  return (
    <>
      {renderScreen()}
      {loadingState && (
        <LoadingOverlay
          key={loadingState.id}
          phase={loadingState.phase}
          quote={loadingState.quote}
          chaosTheme={loadingState.chaosTheme}
        />
      )}
    </>
  );
}

export default App;
