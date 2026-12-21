import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Flame,
  Layers,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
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
import { OnboardingTutorial } from './components/OnboardingTutorial';
import { SettingsModal } from './components/SettingsModal';
import { KeywordBadge } from './components/KeywordBadge';
import { P0IncidentModal } from './components/P0IncidentModal';
import { PhysicalCard } from './components/PhysicalCard';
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
  advanceEnemyPhase,
  applyHotfix,
  applySpecDecision,
  canApplyHotfix,
  canPlayCard,
  canSignSlaPledge,
  createDailyIncidentState,
  createEndlessRunState,
  createInitialState,
  executeUnitAttack,
  getEffectiveCardCost,
  getValidTargets,
  hasDyingUnits,
  isHotfixUnlocked,
  isResilienceResonanceActive,
  isZeroDbResonanceActive,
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
  DECK_ARCHETYPE_META,
  GAME_CONFIG,
  GameState,
  StageNumber,
} from './types/game';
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
import {
  CampaignProgress,
  getTrophyCount,
  getUnlockedFeatures,
  hasSeenStage2ChainHint,
  loadProgress,
  markStage2ChainHintSeen,
  recordBattleOutcome,
} from './utils/progress';
import {
  ShopState,
  loadShopState,
  purchaseOrSelectTheme,
  purchaseShopCard,
} from './utils/shopProgress';
import { ShopThemeId } from './data/shop';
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
  loadTutorialCompleted,
  setTutorialCompleted,
} from './utils/tutorial';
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
  const [progress, setProgress] = useState<CampaignProgress>(() => loadProgress());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadPlayerSettings());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => {
    const loaded = loadAudioSettings();
    audioMixer.applySettings(loaded);
    return loaded;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [endlessProgress, setEndlessProgress] = useState<EndlessProgress>(() =>
    loadEndlessProgress()
  );
  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(() =>
    loadDailyProgress()
  );
  const [shop, setShop] = useState<ShopState>(() => loadShopState());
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
  const [lastOutcomeDelta, setLastOutcomeDelta] = useState<{
    trophyChange: number;
    earnedFiveNinesBadge: boolean;
    earnedSGradeBonus: boolean;
  }>({ trophyChange: 0, earnedFiveNinesBadge: false, earnedSGradeBonus: false });
  const [stage2UnlockBanner, setStage2UnlockBanner] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [slaBannerText, setSlaBannerText] = useState<string | null>(null);
  const [chainGlowIds, setChainGlowIds] = useState<Record<string, string>>({});
  const recordedOutcomeKeyRef = useRef<string | null>(null);
  const [state, setState] = useState<GameState>(() =>
    createInitialState(loadProgress().unlockedStage)
  );
  const [hotfixMode, setHotfixMode] = useState(false);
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
    for (const u of state.board) lastUnitSnapshotRef.current[u.instanceId] = u;
    for (const u of state.boss.board) lastUnitSnapshotRef.current[u.instanceId] = u;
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
        const cardTaunt = state.boss.revealedCard?.tauntLine;
        const fallback = state.boss.taunts;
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
        setSlaBannerText('⚠️ 99.999% SLA 已簽署：風險與獎勵翻倍！');
        setTimeout(() => setSlaBannerText(null), 2600);
      } else if (evt.type === 'SLA_CONTRACT_REWARD') {
        sfx.playCombo();
        setSlaBannerText('✅ SLA 契約達標！+2 Budget、全體節點 +1/+1');
        setTimeout(() => setSlaBannerText(null), 2600);
      } else if (evt.type === 'SLA_CONTRACT_PENALTY') {
        sfx.playInvalid();
        setShaking(true);
        setTimeout(() => setShaking(false), 380);
        setSlaBannerText('⚠️ SLA 違約罰款：下回合 Budget -1');
        setTimeout(() => setSlaBannerText(null), 2400);
      } else if (evt.type === 'SYNERGY_TRIGGERED') {
        sfx.playCombo();
        if (evt.text) {
          setComboBanner(evt.text);
          setTimeout(() => setComboBanner(null), 1500);
        }
      } else if (evt.type === 'ARCHETYPE_RESONANCE') {
        const text = evt.text ?? '流派共鳴觸發！';
        if (text.includes('邊緣快取')) sfx.playArchetypeResonance('ZERO_DB');
        else if (text.includes('非同步削峰')) {
          sfx.playArchetypeResonance('EVENT_DRIVEN');
          setEventBeamActive(true);
          setTimeout(() => setEventBeamActive(false), 950);
        } else {
          sfx.playArchetypeResonance('RESILIENCE');
        }
        setComboBanner(text);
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
  }, [state.pendingEvents, state.boss.taunts, state.boss.revealedCard?.tauntLine]);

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
                earnedFiveNinesBadge: outcome.earnedFiveNinesBadge,
                earnedSGradeBonus: outcome.earnedSGradeBonus,
              });
              if (
                state.result === 'VICTORY' &&
                outcome.progress.unlockedStage > prev.unlockedStage
              ) {
                const freshCards = getCardsUnlockedAtStage(
                  outcome.progress.unlockedStage
                ).map((c) => c.name);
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
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [state.selectedAttackerId]);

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
    const attacker = state.board.find((u) => u.instanceId === state.selectedAttackerId);
    if (!attacker) return null;
    if (state.hoveredTargetId === 'BOSS') {
      return previewCombat(attacker, 'BOSS', state.board, state);
    }
    const defender = state.boss.board.find((u) => u.instanceId === state.hoveredTargetId);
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
      !loadTutorialCompleted()
    ) {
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
      const t = window.setTimeout(() => setStage2UnlockBanner(false), 6500);
      return () => window.clearTimeout(t);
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
      if (validateDeck(updatedCards).valid) {
        setDeckWarning(null);
      }
      return next;
    });
  };

  const handleSelectSlot = (slotId: DeckSlotId) => {
    setActiveSlotId(slotId);
    const chosen = deckSlots.find((s) => s.id === slotId)?.cards ?? [];
    if (validateDeck(chosen).valid) setDeckWarning(null);
  };

  const handleAddCard = (templateId: string) => {
    updateActiveSlotCards((cards) =>
      addCardToDeck(cards, templateId, progress.unlockedStage, shop.unlockedCardIds)
    );
  };

  const handleBuyShopCard = (templateId: string) => {
    sfx.playAchievement();
    setShop((prev) => purchaseShopCard(prev, getTrophyCount(progress), templateId));
  };

  const handleSelectOrBuyTheme = (themeId: ShopThemeId) => {
    sfx.playHotfix();
    setShop((prev) => purchaseOrSelectTheme(prev, getTrophyCount(progress), themeId));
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
    setHoveredHandIdx(null);
    setBossBubbleText(null);
    setIsPlayerAttacking(false);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({ trophyChange: 0, earnedFiveNinesBadge: false, earnedSGradeBonus: false });
    setSlaBannerText(null);
    setStage2UnlockBanner(false);
    setCopiedReport(false);
    recordedOutcomeKeyRef.current = null;
    setLobbyTab(tab);
    tauntIdxRef.current = 0;
    const validCustom = validateDeck(activeDeck).valid ? activeDeck : undefined;
    setState(createInitialState(stage, Date.now(), false, validCustom));
  };

  const handleStartEndless = () => {
    setHotfixMode(false);
    setHoveredHandIdx(null);
    setBossBubbleText(null);
    setIsPlayerAttacking(false);
    setSlaBannerText(null);
    setCopiedReport(false);
    recordedOutcomeKeyRef.current = null;
    sfx.playStartGame();
    setState(createEndlessRunState(Date.now()));
  };

  const handleStartDaily = () => {
    setHotfixMode(false);
    setHoveredHandIdx(null);
    setBossBubbleText(null);
    setIsPlayerAttacking(false);
    setSlaBannerText(null);
    setCopiedReport(false);
    recordedOutcomeKeyRef.current = null;
    sfx.playStartGame();
    const validCustom = validateDeck(activeDeck).valid ? activeDeck : undefined;
    setState(createDailyIncidentState(getTodayDateString(), validCustom));
  };

  const handleOpenTutorial = () => {
    setHotfixMode(false);
    setHoveredHandIdx(null);
    const stage1Rec = getRecommendedDeck(1);
    const fresh = createInitialState(1, Date.now(), true, stage1Rec);
    setState({ ...fresh, archChainEnabled: unlockedFeatures.archChain });
    setShowTutorial(true);
  };

  const handleCloseTutorial = () => {
    setTutorialCompleted(true);
    setShowTutorial(false);
  };

  const handleSavePlayerName = (rawName: string) => {
    setSettings(savePlayerSettings({ playerName: rawName }));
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
    setUnlockedAchievements(loadUnlockedAchievements());
    const freshSlots = loadDeckSlots();
    setDeckSlots(freshSlots);
    setActiveSlotId(freshSlots[0].id);
    setDeckWarning(null);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({ trophyChange: 0, earnedFiveNinesBadge: false, earnedSGradeBonus: false });
    setSlaBannerText(null);
    setStage2UnlockBanner(false);
    setHotfixMode(false);
    setShowTutorial(false);
    setShowSettings(false);
    setLobbyTab('BATTLE');
    recordedOutcomeKeyRef.current = null;
    setState(createInitialState(1));
    setShowTitle(true);
  };

  const handleCopyDailyReport = async () => {
    const dateStr = state.dailyChallenge?.dateStr ?? getTodayDateString();
    const text = buildDailyShareReport(state, dateStr, settings.playerName);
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
        setDeckWarning(check.reason ?? '牌組需滿 20 張才能出戰');
        setLobbyTab('INTEL');
        return;
      }
    }
    setDeckWarning(null);
    setNewlyUnlockedCardNames([]);
    setLastOutcomeDelta({ trophyChange: 0, earnedFiveNinesBadge: false, earnedSGradeBonus: false });
    setSlaBannerText(null);
    recordedOutcomeKeyRef.current = null;
    const deckToUse = canCustom ? activeDeck : getRecommendedDeck(state.stage);
    const skipSpec = !unlockedFeatures.specSelect;
    setState((prev) => {
      const fresh = createInitialState(prev.stage, Date.now(), skipSpec, deckToUse);
      const withGate: GameState = {
        ...fresh,
        archChainEnabled: unlockedFeatures.archChain,
      };
      return skipSpec ? withGate : openSpecSelect(withGate);
    });
  };

  const handleChooseSpec = (optionId: string) => {
    sfx.playDeploy();
    setState((prev) => applySpecDecision(prev, optionId));
  };

  const handlePlayCard = (instanceId: string) => {
    if (isPlayerAttacking || !canPlayCard(state, instanceId)) return;
    const card = state.hand.find((c) => c.instanceId === instanceId);
    pendingSlamFromRef.current =
      getElementCenter(elementRefs.current[`hand_${instanceId}`]) ??
      getElementCenter(elementRefs.current['PLAYER_HAND']);
    if (card?.kind === 'SPELL') sfx.playSpell();
    else sfx.playDeploy();
    setHotfixMode(false);
    setHoveredHandIdx(null);
    setState((prev) => playCard(prev, instanceId));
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

    const attackerUnit = state.board.find((u) => u.instanceId === attackerId);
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

  if (showTitle) {
    return (
      <TitleScreen
        muted={muted}
        onToggleMute={toggleMute}
        onEnterLobby={() => {
          audioMixer.ensureContext();
          audioMixer.applySettings(audioSettings);
          bgm.start();
          setShowTitle(false);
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
          unlockedAchievements={unlockedAchievements}
          initialTab={lobbyTab}
          autoOpenBlueprintStage={autoOpenBlueprintStage}
          deckSlots={deckSlots}
          activeSlotId={activeSlotId}
          deckWarning={deckWarning}
          onSelectStage={(s) => handleSelectStage(s, lobbyTab)}
          onTabChange={setLobbyTab}
          onAutoBlueprintConsumed={() => setAutoOpenBlueprintStage(null)}
          onSelectSlot={handleSelectSlot}
          onAddCard={handleAddCard}
          onRemoveCard={handleRemoveCard}
          onApplyRecommended={handleApplyRecommended}
          onClearDeck={handleClearDeck}
          onBuyShopCard={handleBuyShopCard}
          onSelectOrBuyTheme={handleSelectOrBuyTheme}
          onStart={handleOpenSpecSelect}
          onStartEndless={handleStartEndless}
          onStartDaily={handleStartDaily}
          onStartTutorial={handleOpenTutorial}
          onOpenSettings={() => setShowSettings(true)}
        />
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
        {activeToast && (
          <div className="achievement-toast" role="status">
            <div className="ach-toast-title">
              🏆 隱藏成就解鎖：{activeToast.title}
            </div>
            <div className="ach-toast-desc">{activeToast.realWorldEvent}</div>
          </div>
        )}
      </>
    );
  }

  if (state.screen === 'SPEC_SELECT') {
    return <SpecSelectModal stage={state.stage} onChoose={handleChooseSpec} />;
  }

  const hotfixUnlocked = isHotfixUnlocked(state);
  const bossHpPct = Math.max(0, (state.boss.hp / state.boss.maxHp) * 100);
  const isResolving =
    state.phase !== 'PLAYER_TURN' && state.phase !== 'GAME_OVER';
  const bossTargetable =
    Boolean(state.selectedAttackerId) && validTargets.includes('BOSS');
  const enemyHasTaunt = state.boss.board.some(
    (u) => !u.isDying && u.keyword === 'Taunt'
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
  const handCount = state.hand.length;
  const maxSpreadDeg = Math.min(26, Math.max(0, (handCount - 1) * 5));
  const enemyHandCount = state.boss.hand.length;
  const enemySpreadDeg = Math.min(36, Math.max(12, (enemyHandCount - 1) * 14));
  const effectiveCap = state.activeSpec?.effects.maxManaCapOverride ?? GAME_CONFIG.MAX_MANA;

  return (
    <div
      className={`arena ${shaking ? 'screen-shake' : ''}`}
      onContextMenu={(e) => {
        if (state.selectedAttackerId) {
          e.preventDefault();
          setState((prev) => selectAttacker(prev, null));
        }
      }}
    >
      {/* Hearthstone-style Left Vertical History Bar */}
      <HistoryBar entries={state.battleLog} />

      {/* Top Royal Blue Ribbon */}
      <header className="top-bar">
        <div className="brand">
          <Flame size={19} color="#facc15" fill="#ea580c" />
          <span className="cr-title" style={{ fontSize: '0.98rem' }}>
            FRIDAY DEPLOY
          </span>
          <span className="stage-pill">
            {state.mode === 'ENDLESS' && state.endlessRun
              ? `🚀 IPO Wave ${state.endlessRun.wave} · ${state.endlessRun.availabilityLabel}`
              : state.mode === 'DAILY' && state.dailyChallenge
                ? `🔥 每日 P0 · ${state.dailyChallenge.dateStr}`
                : `Stage ${state.stage} · ${state.boss.chapter}`}
          </span>
          <span className="turn-pill">第 {state.turn} 回合</span>
          {state.mode === 'DAILY' && state.dailyChallenge && (
            <span
              className="daily-mod-pill"
              title={state.dailyChallenge.modifier.description}
            >
              {state.dailyChallenge.modifier.badgeLabel}
            </span>
          )}
          {state.mode === 'ENDLESS' &&
            state.endlessRun &&
            state.endlessRun.relics.length > 0 && (
              <span
                className="endless-relic-bar"
                title={state.endlessRun.relics
                  .map((r) => `${RELIC_CATALOG[r].name}：${RELIC_CATALOG[r].description}`)
                  .join('\n')}
              >
                {state.endlessRun.relics.map((r) => RELIC_CATALOG[r].emoji).join(' ')}
              </span>
            )}
          {state.activeSpec && (
            <span className="active-spec-badge" title={state.activeSpec.summary}>
              {state.activeSpec.badgeLabel}
            </span>
          )}
          <span className="phase-hint-pill">
            {state.partitionLockActive
              ? '⚠️ CP 分區鎖定：本回合無法出牌'
              : state.phase === 'PLAYER_TURN'
                ? state.selectedAttackerId
                  ? '點敵方節點或 Boss（右鍵取消）'
                  : '點綠框節點攻擊目標'
                : state.phase === 'ENEMY_PLAY_REVEAL'
                  ? '對手出牌中...'
                  : '對手行動中...'}
          </span>
        </div>
        <div className="top-controls">
          <button
            className="cr-btn icon-btn"
            onClick={() => setShowTutorial(true)}
            title="重看互動式新手教學"
          >
            ❓ 教學
          </button>
          <button
            className="cr-btn icon-btn"
            onClick={() => setShowSettings(true)}
            title={`系統設定（${settings.playerName}）`}
          >
            ⚙️ 設定
          </button>
          <button
            className="cr-btn icon-btn"
            onClick={() => handleSelectStage(state.stage, 'INTEL')}
          >
            <BookOpen size={13} /> 情報
          </button>
          <button
            className="cr-btn icon-btn"
            onClick={() => handleSelectStage(state.stage, 'BATTLE')}
          >
            <Layers size={13} /> 大廳
          </button>
          <button
            className="cr-btn icon-btn"
            onClick={() => {
              if (state.mode === 'ENDLESS') {
                handleStartEndless();
                return;
              }
              if (state.mode === 'DAILY') {
                handleStartDaily();
                return;
              }
              setHotfixMode(false);
              setBossBubbleText(null);
              const check = validateDeck(activeDeck);
              if (!check.valid) {
                setDeckWarning(check.reason ?? '牌組需滿 20 張才能出戰');
                handleSelectStage(state.stage, 'INTEL');
                return;
              }
              setState(
                openSpecSelect(
                  createInitialState(state.stage, Date.now(), false, activeDeck)
                )
              );
            }}
          >
            <RotateCcw size={13} /> 重開
          </button>
          <button className="cr-btn icon-btn" onClick={toggleMute}>
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </header>

      {/* Non-blocking Top-Center Hidden Achievement Toast (3.5s) */}
      {activeToast && (
        <div className="achievement-toast" role="status">
          <div className="ach-toast-title">
            🏆 隱藏成就解鎖：{activeToast.title}
          </div>
          <div className="ach-toast-desc">{activeToast.realWorldEvent}</div>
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
          <span>✨ 新機制解鎖：由左至右串接 T1→T5 架構鏈觸發倍率</span>
        </div>
      )}

      {comboBanner && (
        <div className="combo-banner">
          <Sparkles size={16} color="#fef08a" />
          <span>{comboBanner}</span>
        </div>
      )}

      {/* Boss Stage Row */}
      <section className="boss-stage-row">
        <div className="boss-side-info">
          <div className="boss-budget-pill arena-num">
            <Coins size={15} color="#fde047" />
            <span>
              敵方 Budget {state.boss.mana} / {state.boss.maxMana}
            </span>
          </div>
          <div className="boss-threat-tag">{state.boss.signatureThreat}</div>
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
            <div className="floating-pop dmg">{popups['BOSS'].text}</div>
          )}
          {bossBubbleText && (
            <div className="comic-bubble">{bossBubbleText}</div>
          )}

          <div className="boss-shield-frame">
            <BossAvatar
              archetype={state.boss.archetype}
              name={state.boss.name}
              avatarUrl={state.boss.avatarUrl}
            />
          </div>
          <div className="boss-nameplate arena-num">{state.boss.name}</div>
          <div className="boss-hp-bar">
            <div className="boss-hp-fill" style={{ width: `${bossHpPct}%` }} />
            <div className="boss-hp-text arena-num">
              {state.boss.hp} / {state.boss.maxHp}
            </div>
          </div>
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
                const t = enemyHandCount > 1 ? idx / (enemyHandCount - 1) - 0.5 : 0;
                const angle = -t * enemySpreadDeg;
                const yOffset = Math.abs(t) * 18;
                const xOffset = t * 14;
                const isRevealed = state.revealedEnemyCardId === c.instanceId;
                return isRevealed ? (
                  <div
                    key={c.instanceId}
                    className="enemy-revealed-mini"
                    title={`302 透視：${c.name}（${c.cost}金幣）`}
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
            <div className="enemy-hand-label">敵方手牌 ×{enemyHandCount}</div>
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
            {Array.from({ length: GAME_CONFIG.MAX_BOARD_SIZE }).map((_, idx) => {
              const unit = state.boss.board[idx];
              if (!unit) {
                return (
                  <div key={`e_empty_${idx}`} className="pedestal-empty">
                    敵陣 {idx + 1}
                  </div>
                );
              }
              const isTarget =
                Boolean(state.selectedAttackerId) &&
                validTargets.includes(unit.instanceId);
              const pop = popups[unit.instanceId];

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
                  } ${isTarget ? 'valid-target' : ''} ${
                    impactIds[unit.instanceId] ? 'impact-shake' : ''
                  } ${unit.isDying ? 'dying-shatter' : ''} ${
                    lunges.some((l) => l.unitId === unit.instanceId)
                      ? 'hidden-during-lunge'
                      : ''
                  }`}
                >
                  <div className="phys-tooltip">{unit.shortHint}</div>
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
                      {pop.text}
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
                  <div className="token-name">{unit.name}</div>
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
              <span className="arch-chain-title">架構鏈</span>
              <div className="arch-chain-dots">
                {ARCH_TIERS.map((t, idx) => {
                  const inChain = activeChain.tiers.includes(t.tier);
                  const onBoard = state.board.some(
                    (u) => !u.isDying && getUnitArchTier(u.templateId) === t.tier
                  );
                  return (
                    <span key={t.tier} className="arch-chain-step">
                      <span
                        className={`arch-tier-pill ${
                          inChain ? 'lit' : onBoard ? 'present' : ''
                        }`}
                      >
                        T{t.tier} {t.shortLabel}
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
                  ? '5連 ×2.5 完整架構!'
                  : activeChain.length >= 2
                    ? `${activeChain.length}連 ×${activeChain.multiplier.toFixed(1)}`
                    : activeChain.length === 1
                      ? `T${activeChain.tiers[0]} ${ARCH_TIERS[activeChain.tiers[0] - 1].shortLabel} ×1.0`
                      : '由左至右遞增串接'}
              </span>
            </div>
          )}

          {(() => {
            const zeroDbLit = isZeroDbResonanceActive(state.board);
            const resilienceIndices = state.board
              .map((u, i) =>
                !u.isDying && PLAYER_CARD_CATALOG[u.templateId]?.archetype === 'RESILIENCE'
                  ? i
                  : -1
              )
              .filter((i) => i >= 0);
            const resilienceLit = isResilienceResonanceActive(state.board);
            const meshPairs: Array<[number, number]> = [];
            if (resilienceLit) {
              for (let a = 0; a < resilienceIndices.length - 1; a++) {
                meshPairs.push([resilienceIndices[a], resilienceIndices[a + 1]]);
              }
              if (resilienceIndices.length >= 3) {
                meshPairs.push([
                  resilienceIndices[0],
                  resilienceIndices[resilienceIndices.length - 1],
                ]);
              }
            }
            const activeMeta = state.activeArchetype
              ? DECK_ARCHETYPE_META[state.activeArchetype]
              : null;

            return (
              <section
                className={`board-section player-board ${
                  zeroDbLit ? 'arch-zero-db-active' : ''
                } ${resilienceLit ? 'arch-resilience-active' : ''}`}
              >
                {activeMeta && (
                  <div
                    className={`archetype-live-pill arch-${activeMeta.id}`}
                    title={activeMeta.bonusText}
                  >
                    {activeMeta.icon} {activeMeta.name}共鳴中
                  </div>
                )}

                {resilienceLit && (
                  <svg
                    className="resilience-mesh-svg"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {meshPairs.map(([fromIdx, toIdx]) => {
                      const x1 = (fromIdx + 0.5) * 20;
                      const x2 = (toIdx + 0.5) * 20;
                      return (
                        <line
                          key={`${fromIdx}-${toIdx}`}
                          x1={x1}
                          y1={50}
                          x2={x2}
                          y2={50}
                          className="resilience-mesh-line"
                        />
                      );
                    })}
                    {resilienceIndices.map((idx) => (
                      <circle
                        key={`node_${idx}`}
                        cx={(idx + 0.5) * 20}
                        cy={50}
                        r={2.2}
                        className="resilience-mesh-node"
                      />
                    ))}
                  </svg>
                )}

                {Array.from({ length: GAME_CONFIG.MAX_BOARD_SIZE }).map((_, idx) => {
              const unit = state.board[idx];
              if (!unit) {
                return (
                  <div key={`p_empty_${idx}`} className="pedestal-empty">
                    <span>部署位 {idx + 1}</span>
                    {idx === 0 && state.archChainEnabled !== false && (
                      <small className="pedestal-hint">左→右遞增串接</small>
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
                  } ${ready && !hotfixMode ? 'ready-attack' : ''} ${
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
                  <div className="phys-tooltip">{unit.shortHint}</div>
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
                      {pop.text}
                    </div>
                  )}

                  {unit.keyword && (
                    <div className="token-kw-corner">
                      <KeywordBadge keyword={unit.keyword} />
                    </div>
                  )}

                  {unit.silencedTurns > 0 ? (
                    <span className="token-status-badge isolated">隔離</span>
                  ) : ready ? (
                    <span className="token-status-badge ready">可攻</span>
                  ) : (
                    <span className="token-status-badge sleep">待機</span>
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
                        {unitTierBadge.label}
                      </span>
                    )}
                  </div>
                  <div className="token-name">{unit.name}</div>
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
              SLA {state.sla}/{state.maxSla}
            </span>
            {popups['PLAYER_SLA'] && (
              <div className="floating-pop buff">{popups['PLAYER_SLA'].text}</div>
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
                Budget 金幣 {state.mana} / {state.maxMana}（上限 {effectiveCap}）
                {hoveredCardCost > 0
                  ? ` · 花費 ${hoveredCardCost}，剩 ${state.mana - hoveredCardCost}`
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
              ? `99.999% 契約 (${state.slaCleanTurnsStreak}/2 無傷)`
              : `熔斷 ${state.circuitBreakerTriggered ? '已觸發' : `待機(<${GAME_CONFIG.CIRCUIT_BREAKER_THRESHOLD})`}`}
          </span>
        </div>

        <div className="hud-actions">
          {unlockedFeatures.slaContract &&
            state.turn >= GAME_CONFIG.SLA_SNAP_UNLOCK_TURN && (
              <button
              className={`cr-btn sla-snap-btn ${
                state.slaPledgeSigned ? 'signed' : ''
              }`}
              disabled={isResolving || isPlayerAttacking || state.slaPledgeSigned}
              onClick={handleSignSlaPledge}
              title={
                state.circuitBreakerTriggered
                  ? '簽署後 Boss 攻擊 +1，贏得雙倍獎盃，落敗扣 60 獎盃！'
                  : '簽署後停用熔斷保護，贏得雙倍獎盃，落敗扣 60 獎盃！'
              }
            >
              {state.slaPledgeSigned
                ? '✅ 五個九契約生效'
                : '📜 簽署 99.999% SLA（獎盃 ×2）'}
            </button>
            )}

          <div className="scale-up-wrap">
            <div className="scale-up-tooltip">
              垂直擴容：幫單一節點加 CPU/RAM，+2/+2 並補滿快取
            </div>
            <button
              className={`cr-btn hotfix-btn ${hotfixMode ? 'active' : ''}`}
              disabled={
                isResolving ||
                !hotfixUnlocked ||
                state.hotfixPoints <= 0 ||
                state.board.length === 0
              }
              onClick={() => {
                setState((prev) => selectAttacker(prev, null));
                setHotfixMode((m) => !m);
              }}
            >
              <Wrench size={15} />
              {hotfixUnlocked
                ? `Scale Up (${state.hotfixPoints})`
                : 'Scale Up (T4解鎖)'}
            </button>
          </div>

          <button
            className="cr-btn end-turn-btn"
            disabled={isResolving || isPlayerAttacking || dyingNow || state.phase === 'GAME_OVER'}
            onClick={handleEndTurn}
          >
            {isResolving ? '對手行動中...' : '結束回合'}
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
            const t = handCount > 1 ? idx / (handCount - 1) - 0.5 : 0;
            const baseRotate = t * maxSpreadDeg;
            const baseY = Math.abs(t) * Math.abs(t) * 32;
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
                <PhysicalCard
                  card={displayCard}
                  playable={playable}
                  isHovered={isHovered}
                  onClick={() => handlePlayCard(card.instanceId)}
                />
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
            <div className="token-name">{l.unit.name}</div>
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
          <div className="reveal-banner">對手打出！</div>
          <PhysicalCard
            card={state.boss.revealedCard}
            playable
            showTooltip={false}
          />
          <div className="reveal-hint-pill">
            {state.boss.revealedCard.shortHint}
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
              💥 新創公司止步於 Wave {state.endlessRun.wave}
            </div>
            <div className="endless-nearmiss-box">
              <div>
                達成可用性：<strong>{state.endlessRun.availabilityLabel}</strong>
              </div>
              <div className="nearmiss-hint">
                距離下一個九（{state.endlessRun.nextAvailabilityLabel}）只差 1 波！
              </div>
              <div className="nearmiss-best">
                歷史最高：Wave {endlessProgress.bestWave}（{endlessProgress.bestAvailability}）
              </div>
            </div>
            <div className="review-actions">
              <button
                className="cr-btn restart-btn"
                onClick={() => handleSelectStage(state.stage, 'ENDLESS')}
              >
                返回無盡大廳
              </button>
              <button
                className="cr-btn endless-instant-btn"
                onClick={handleStartEndless}
              >
                ⚡ 1 秒重開新創公司
              </button>
            </div>
          </div>
        </div>
      ) : state.phase === 'GAME_OVER' && state.result === 'DEFEAT' && state.slaPledgeSigned ? (
        <P0IncidentModal
          state={state}
          playerName={settings.playerName}
          trophyLost={lastOutcomeDelta.trophyChange}
          onReturnMap={() => handleSelectStage(state.stage, 'STAGES')}
          onRetry={() => {
            recordedOutcomeKeyRef.current = null;
            setLastOutcomeDelta({ trophyChange: 0, earnedFiveNinesBadge: false, earnedSGradeBonus: false });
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
                  ? `🏆 Stage ${state.stage} 通關！`
                  : '💥 系統雪崩！SLA 歸零'}
              </div>
              <div style={{ color: '#fde68a', fontSize: '0.86rem', fontWeight: 800 }}>
                戰後覆盤卡 · {state.boss.chapter} · 第 {state.turn} 回合
                {state.result === 'VICTORY' ? ' · 已解鎖章節架構藍圖！' : ''}
              </div>
              {state.result === 'VICTORY' && (
                <div className="arch-grade-report-card">
                  <div className={`grade-stamp-badge grade-${battleGradeReport.grade}`}>
                    {battleGradeReport.grade}
                  </div>
                  <div className="grade-details-col">
                    <div className="grade-header-row">
                      <span>架構師評級報告</span>
                      <strong className="arena-num">{battleGradeReport.totalScore} / 100</strong>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>可用性（SLA {Math.min(50, Math.max(0, state.sla))}/50）</span>
                      <span>{battleGradeReport.availabilityScore} / 40</span>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>
                        FinOps 成本（${battleGradeReport.totalBudgetSpent} / 標準 ${battleGradeReport.parBudget}）
                      </span>
                      <span>{battleGradeReport.finOpsScore} / 35</span>
                    </div>
                    <div className="grade-breakdown-row">
                      <span>架構完整度（最高 {battleGradeReport.maxChainLength} 連）</span>
                      <span>{battleGradeReport.archScore} / 25</span>
                    </div>
                  </div>
                </div>
              )}
              {state.result === 'VICTORY' && lastOutcomeDelta.trophyChange > 0 && (
                <div className="trophy-earn-pill">
                  🏆 +{lastOutcomeDelta.trophyChange} 獎盃
                  {lastOutcomeDelta.earnedFiveNinesBadge ? '（99.999% 徽章解鎖！）' : ''}
                  {lastOutcomeDelta.earnedSGradeBonus ? '（首次 S 級 +15！）' : ''}
                </div>
              )}
              {state.result === 'VICTORY' && state.mode === 'DAILY' && state.dailyChallenge && (
                <div className="daily-share-box">
                  <pre className="daily-report-preview">
                    {buildDailyShareReport(state, state.dailyChallenge.dateStr, settings.playerName)}
                  </pre>
                  <button
                    className="cr-btn daily-copy-btn"
                    onClick={handleCopyDailyReport}
                  >
                    {copiedReport ? '✅ 已複製！' : '📋 複製戰報分享'}
                  </button>
                </div>
              )}
              <div className="review-summary">{generatePostBattleReview(state)}</div>
              {state.result === 'VICTORY' && newlyUnlockedCardNames.length > 0 && (
                <div className="unlock-cards-banner">
                  🎉 解鎖新卡牌：{newlyUnlockedCardNames.join('、')}
                </div>
              )}
              <div className="review-actions">
                <button
                  className="cr-btn restart-btn"
                  onClick={() => {
                    if (state.result === 'VICTORY' && state.mode === 'CAMPAIGN') {
                      setAutoOpenBlueprintStage(state.stage);
                    }
                    handleSelectStage(
                      state.stage,
                      state.mode === 'DAILY' ? 'BATTLE' : 'STAGES'
                    );
                  }}
                >
                  {state.mode === 'DAILY'
                    ? '返回大廳'
                    : state.result === 'VICTORY'
                      ? '查看解鎖藍圖'
                      : '返回地圖'}
                </button>
                {state.result === 'VICTORY' && state.mode === 'CAMPAIGN' && nextStage && (
                  <button
                    className="cr-btn next-stage-btn"
                    onClick={() => handleSelectStage(nextStage, 'BATTLE')}
                  >
                    下一關（Stage {nextStage}）
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
      {showTutorial && (
        <OnboardingTutorial
          onComplete={handleCloseTutorial}
          onSkip={handleCloseTutorial}
        />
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
}

export default App;
