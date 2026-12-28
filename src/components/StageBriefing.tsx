import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Flame,
  Lock,
  Map as MapIcon,
  Network,
  PackageOpen,
  Rocket,
  Swords,
  Wallet,
} from 'lucide-react';
import { ACHIEVEMENTS, AchievementId } from '../data/achievements';
import { STAGE_BRIEFINGS } from '../data/bosses';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../data/cards';
import {
  CHAOS_REVERSAL_CONFIGS,
  isChaosEligibleStage,
  isChaosStageUnlocked,
} from '../data/chaosReversal';
import { GachaPullResult } from '../engine/gacha';
import { localizeDeckWarning, localizePlayerName } from '../i18n/combatText';
import { getLocalizedBoss, getLocalizedBriefing, getLocalizedCardName } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { GAME_CONFIG, ProblemTag, StageNumber } from '../types/game';
import { PlayerCollection } from '../utils/collection';
import { DailyProgress, isDailyCompletedOn } from '../utils/dailyProgress';
import { CustomDeckSlot, DeckSlotId } from '../utils/decks';
import { EndlessProgress } from '../utils/endlessProgress';
import { CampaignProgress, getBonusBalance, getUnlockedFeatures } from '../utils/progress';
import { ShopState } from '../utils/shopProgress';
import { ShopThemeId } from '../data/shop';
import { TutorialPhase2Step } from '../utils/tutorial';
import { AchievementModal } from './AchievementModal';
import { BlueprintViewer } from './BlueprintViewer';
import { BossAvatar } from './BossAvatar';
import { DeckBuilderPanel } from './DeckBuilderPanel';
import { EndlessPanel } from './EndlessPanel';
import { GachaModal } from './GachaModal';
import { Phase2TutorialOverlay } from './Phase2TutorialOverlay';
import { TrophyLabModal } from './TrophyLabModal';

type LobbyTab = 'BATTLE' | 'INTEL' | 'STAGES' | 'ENDLESS';

interface Props {
  selectedStage: StageNumber;
  playerName: string;
  progress: CampaignProgress;
  endlessProgress: EndlessProgress;
  dailyProgress: DailyProgress;
  shop: ShopState;
  collection: PlayerCollection;
  unlockedAchievements: AchievementId[];
  initialTab?: LobbyTab;
  autoOpenBlueprintStage?: StageNumber | null;
  deckSlots: CustomDeckSlot[];
  activeSlotId: DeckSlotId;
  deckWarning: string | null;
  onSelectStage: (stage: StageNumber) => void;
  onTabChange?: (tab: LobbyTab) => void;
  onMainTabTransition?: (next: 'BATTLE' | 'STAGES' | 'ENDLESS') => void;
  onAutoBlueprintConsumed?: () => void;
  initialSolvesFilter?: 'ALL' | ProblemTag | null;
  onInitialSolvesConsumed?: () => void;
  onSelectSlot: (slotId: DeckSlotId) => void;
  onAddCard: (templateId: string) => void;
  onRemoveCard: (templateId: string) => void;
  onCraftCard: (templateId: string) => void;
  onDisenchantCard: (templateId: string) => void;
  onDisenchantAllExcess: () => void;
  onGachaPull: (count: 1 | 10) => GachaPullResult | null;
  onApplyRecommended: () => void;
  onClearDeck: () => void;
  onSelectOrBuyTheme: (themeId: ShopThemeId) => void;
  onStart: () => void;
  onStartChaos: (stage: StageNumber) => void;
  onStartEndless: () => void;
  onStartDaily: () => void;
  onStartTutorial: () => void;
  onOpenSettings: () => void;
  tutorialPhase2Step?: TutorialPhase2Step | null;
  tutorialPhase2Mandatory?: boolean;
  onTutorialAdvancePhase2?: (next: TutorialPhase2Step) => void;
  onTutorialCompletePhase2?: () => void;
  onTutorialSkipPhase2?: () => void;
}

export const StageBriefing: React.FC<Props> = ({
  selectedStage,
  playerName,
  progress,
  endlessProgress,
  dailyProgress,
  shop,
  collection,
  unlockedAchievements,
  initialTab = 'BATTLE',
  autoOpenBlueprintStage = null,
  deckSlots,
  activeSlotId,
  deckWarning,
  onSelectStage,
  onTabChange,
  onMainTabTransition,
  onAutoBlueprintConsumed,
  initialSolvesFilter = null,
  onInitialSolvesConsumed,
  onSelectSlot,
  onAddCard,
  onRemoveCard,
  onCraftCard,
  onDisenchantCard,
  onDisenchantAllExcess,
  onGachaPull,
  onApplyRecommended,
  onClearDeck,
  onSelectOrBuyTheme,
  onStart,
  onStartChaos,
  onStartEndless,
  onStartDaily,
  onStartTutorial,
  onOpenSettings,
  tutorialPhase2Step = null,
  tutorialPhase2Mandatory = false,
  onTutorialAdvancePhase2,
  onTutorialCompletePhase2,
  onTutorialSkipPhase2,
}) => {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<LobbyTab>(initialTab);
  const [blueprintStage, setBlueprintStage] = useState<StageNumber | null>(null);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showGacha, setShowGacha] = useState(false);
  const [lobbyMode, setLobbyMode] = useState<'STANDARD' | 'CHAOS'>('STANDARD');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isChaosStageUnlocked(progress.clearedStages, selectedStage)) {
      setLobbyMode('STANDARD');
    }
  }, [progress.clearedStages, selectedStage]);

  useEffect(() => {
    if (autoOpenBlueprintStage !== null) {
      setBlueprintStage(autoOpenBlueprintStage);
      onAutoBlueprintConsumed?.();
    }
  }, [autoOpenBlueprintStage, onAutoBlueprintConsumed]);

  const changeTab = (next: LobbyTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  const changeMainTab = (next: 'BATTLE' | 'STAGES' | 'ENDLESS') => {
    if (next === tab) return;
    if (onMainTabTransition && !tutorialPhase2Step) {
      onMainTabTransition(next);
      return;
    }
    changeTab(next);
  };

  const briefing = getLocalizedBriefing(selectedStage, locale);
  const boss = getLocalizedBoss(selectedStage, locale);
  const displayPlayerName = localizePlayerName(playerName, locale);
  const bonusBalance = getBonusBalance(progress);
  const features = getUnlockedFeatures(progress);
  const progressPct = (progress.clearedStages.length / 16) * 100;
  const activeDeck =
    deckSlots.find((s) => s.id === activeSlotId)?.cards ?? deckSlots[0]?.cards ?? [];
  const deckCount = activeDeck.length;
  const deckReady = deckCount === GAME_CONFIG.DECK_SIZE;
  const dailyDone = isDailyCompletedOn(dailyProgress);

  return (
    <div className="lobby-backdrop">
      <div className={`lobby-shell ${tab === 'INTEL' ? 'wide-mode' : ''}`}>
        <header className="lobby-top-bar">
          <div className="lobby-progress-pill">
            <span className="arena-num">
              {t('lobby.stageProgress', { stage: progress.unlockedStage })}
            </span>
          </div>

          <div className="lobby-progress-track-wrap">
            <div className="lobby-progress-track">
              <div
                className="lobby-progress-fill"
                style={{ width: `${Math.max(6, progressPct)}%` }}
              />
            </div>
            <span className="lobby-progress-label">
              {t('lobby.clearedCount', { count: progress.clearedStages.length })}
            </span>
          </div>

          <div className="lobby-top-badges">
            <button
              className={`cr-btn lobby-daily-btn ${dailyDone ? 'done' : ''} ${!features.dailyIncident ? 'feature-locked-btn' : ''}`}
              disabled={!features.dailyIncident}
              onClick={() => {
                if (features.dailyIncident) onStartDaily();
              }}
              title={
                features.dailyIncident
                  ? t('lobby.dailyTooltip')
                  : t('lobby.unlockAfterStage3')
              }
            >
              {features.dailyIncident ? (
                <>
                  <Flame size={15} color={dailyDone ? '#bbf7d0' : '#fef08a'} />
                  <span>{dailyDone ? t('lobby.dailyDone') : t('lobby.dailyBtn')}</span>
                  <span className="daily-streak-chip">
                    🔥 {t('lobby.dailyStreak', { days: dailyProgress.streak })}
                  </span>
                </>
              ) : (
                <>
                  <Lock size={14} />
                  <span>{t('lobby.dailyBtn')}</span>
                  <span className="lock-sub-chip">{t('lobby.unlockAfterStage3')}</span>
                </>
              )}
            </button>
            {lobbyMode !== 'CHAOS' && (
              <button
                className="cr-btn lobby-gacha-btn"
                onClick={() => setShowGacha(true)}
                title={t('gacha.title')}
              >
                <PackageOpen size={15} color="#fef08a" />
                <span>{t('gacha.openBtn')}</span>
                <span className="gacha-pity-chip">
                  {collection.pityCount}/{GAME_CONFIG.GACHA_APEX_PITY}
                </span>
              </button>
            )}
            <button
              className="cr-btn lobby-trophy-pill lobby-trophy-btn"
              onClick={() => setShowShop(true)}
              title={t('trophyLab.title')}
            >
              <Wallet size={15} color="#4ade80" />
              <span className="arena-num">${bonusBalance.toLocaleString()}</span>
              <span className="trophy-shop-tag">{t('common.shop')}</span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={() => setShowAchievements(true)}
              title={t('lobby.achievementsTooltip')}
            >
              <span>🏆</span>
              <span className="arena-num">
                {unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={onStartTutorial}
              title={t('lobby.tutorialTooltip')}
            >
              <span>❓ {t('lobby.tutorialBtn')}</span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={onOpenSettings}
              title={t('lobby.settingsTooltip', { name: displayPlayerName })}
            >
              <span>⚙️ {displayPlayerName}</span>
            </button>
          </div>
        </header>

        <main className="lobby-body">
          {tab === 'BATTLE' && (() => {
            const chaosEligible = isChaosEligibleStage(selectedStage);
            const chaosUnlocked = isChaosStageUnlocked(progress.clearedStages, selectedStage);
            const isChaosView = lobbyMode === 'CHAOS' && chaosEligible && chaosUnlocked;
            const chaosCfg = isChaosView ? CHAOS_REVERSAL_CONFIGS[selectedStage] : null;
            const countGrouped = (ids: string[], catalog: typeof PLAYER_CARD_CATALOG) => {
              const map = new Map<string, { name: string; count: number; cost: number }>();
              for (const id of ids) {
                const def = catalog[id];
                if (!def) continue;
                const prev = map.get(id);
                if (prev) prev.count += 1;
                else map.set(id, { name: getLocalizedCardName(def, locale), count: 1, cost: def.cost });
              }
              return Array.from(map.values()).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
            };

            return (
              <div className={`arena-showcase ${isChaosView ? 'chaos-showcase' : ''}`}>
                {chaosEligible && (
                  <div className="lobby-mode-toggle" role="tablist">
                    <button
                      className={`cr-btn mode-toggle-btn ${!isChaosView ? 'active-std' : ''}`}
                      onClick={() => setLobbyMode('STANDARD')}
                    >
                      <Swords size={14} /> {t('lobby.standardModeBtn')}
                    </button>
                    <button
                      className={`cr-btn mode-toggle-btn chaos-toggle ${isChaosView ? 'active-chaos' : ''} ${!chaosUnlocked ? 'is-locked' : ''}`}
                      disabled={!chaosUnlocked}
                      onClick={() => chaosUnlocked && setLobbyMode('CHAOS')}
                      title={!chaosUnlocked ? t('lobby.chaosLockedHint', { stage: selectedStage }) : t('lobby.chaosMapTooltip')}
                    >
                      {!chaosUnlocked && <Lock size={13} />}
                      <Flame size={14} />{' '}
                      <span>
                        {chaosUnlocked
                          ? t('lobby.chaosModeBtn')
                          : `${t('lobby.chaosModeBtn')} · ${t('lobby.chaosLockedHint', { stage: selectedStage })}`}
                      </span>
                    </button>
                  </div>
                )}

                {isChaosView && chaosCfg ? (
                  <div className="chaos-preview-card">
                    <div className="chaos-fixed-ribbon">
                      <Flame size={14} />
                      <span>{t('lobby.chaosFixedBadge')}</span>
                    </div>
                    <h1 className="arena-crest-title cr-title">
                      {briefing.chapter} · {briefing.themeTitle}
                    </h1>
                    <div className="arena-boss-subtitle">
                      {t('combat.chaosPressureLabel', { hp: chaosCfg.chaosHp, max: chaosCfg.chaosHp })}
                      {' · '}
                      {t('combat.architectSlaLabel', { hp: chaosCfg.architectSla, max: chaosCfg.architectSla })}
                    </div>
                    <div className="chaos-deck-preview-grid">
                      <div className="chaos-deck-col you">
                        <div className="chaos-deck-col-title">{t('lobby.chaosDeckYouTitle')}</div>
                        <div className="chaos-deck-chips">
                          {countGrouped(chaosCfg.chaosDeck, BOSS_CARD_CATALOG).map((c) => (
                            <span key={c.name} className="chaos-preview-chip red">
                              {c.cost}·{c.name} ×{c.count}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="chaos-deck-col foe">
                        <div className="chaos-deck-col-title">{t('lobby.chaosDeckEnemyTitle')}</div>
                        <div className="chaos-deck-chips">
                          {countGrouped(chaosCfg.architectDeck, PLAYER_CARD_CATALOG).map((c) => (
                            <span key={c.name} className="chaos-preview-chip blue">
                              {c.cost}·{c.name} ×{c.count}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="arena-crest-card">
                    <div className="arena-ribbon-tag">
                      {t('lobby.arenaRibbon', {
                        stage: selectedStage,
                        chapter: briefing.chapter,
                      })}
                    </div>

                    <div className="boss-shield-frame lobby-hero-frame">
                      <BossAvatar
                        archetype={boss.archetype}
                        name={boss.name}
                        avatarUrl={boss.avatarUrl}
                      />
                    </div>

                    <h1 className="arena-crest-title cr-title">
                      {briefing.themeTitle}
                    </h1>
                    <div className="arena-boss-subtitle">
                      {boss.name} · {t('common.hp', { hp: boss.maxHp })}
                    </div>

                    <div className="arena-threat-strip">
                      ⚠️ {briefing.bossSignature}
                    </div>

                    <div className="arena-counter-row">
                      {briefing.recommendedCounters.map((name) => (
                        <span key={name} className="counter-chip">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="lobby-battle-actions">
                  {isChaosView ? (
                    <button
                      className="cr-btn lobby-battle-btn chaos-start-btn"
                      onClick={() => onStartChaos(selectedStage)}
                    >
                      <Flame size={22} />
                      <span>{t('lobby.chaosStartBtn')}</span>
                    </button>
                  ) : (
                    <>
                      <button className="cr-btn lobby-battle-btn" onClick={onStart}>
                        <Swords size={22} />
                        <span>{t('lobby.battleBtn')}</span>
                      </button>
                      <button
                        className="cr-btn lobby-intel-btn"
                        onClick={() => {
                          changeTab('INTEL');
                          if (tutorialPhase2Step === 'PROMPT_INTEL') {
                            onTutorialAdvancePhase2?.('DECK_GUIDE');
                          }
                        }}
                      >
                        <BookOpen size={20} />
                        <span>{t('lobby.deckIntelBtn')}</span>
                        <span
                          className={`deck-count-pill ${deckReady ? 'ready' : 'warn'}`}
                        >
                          {deckCount}/{GAME_CONFIG.DECK_SIZE}
                        </span>
                        {!deckReady && (
                          <span
                            className="deck-warn-dot"
                            aria-label={t('lobby.deckIncompleteAria')}
                          />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {deckWarning && (
            <div className="deck-warning-banner" role="alert">
              <AlertTriangle size={16} />
              <span>{localizeDeckWarning(deckWarning, locale)}</span>
            </div>
          )}

          {tab === 'INTEL' && (
            <div className="intel-wrap-with-back">
              <div className="intel-back-bar">
                <button
                  className="cr-btn intel-back-btn"
                  onClick={() => changeTab('BATTLE')}
                >
                  <ArrowLeft size={16} />
                  <span>{t('lobby.backToLobby')}</span>
                </button>
                <span className="intel-stage-label">
                  Arena {selectedStage} · {briefing.chapter} {briefing.shortTitle}
                </span>
              </div>
              <DeckBuilderPanel
                selectedStage={selectedStage}
                unlockedStage={progress.unlockedStage}
                shopUnlockedCardIds={shop.unlockedCardIds}
                collection={collection}
                slots={deckSlots}
                activeSlotId={activeSlotId}
                onSelectSlot={onSelectSlot}
                onAddCard={onAddCard}
                onRemoveCard={onRemoveCard}
                onCraftCard={onCraftCard}
                onDisenchantCard={onDisenchantCard}
                onDisenchantAllExcess={onDisenchantAllExcess}
                onApplyRecommended={onApplyRecommended}
                onClearDeck={onClearDeck}
                initialSolvesFilter={initialSolvesFilter}
                onInitialSolvesConsumed={onInitialSolvesConsumed}
              />
            </div>
          )}

          {tab === 'STAGES' && (
            <div className="stages-map-panel">
              <div className="stages-map-grid">
                {STAGE_BRIEFINGS.map((rawB) => {
                  const b = getLocalizedBriefing(rawB.stage, locale);
                  const unlocked = b.stage <= progress.unlockedStage;
                  const cleared = progress.clearedStages.includes(b.stage);
                  const hasFiveNines = (progress.fiveNinesStages ?? []).includes(b.stage);
                  const bestGrade = progress.bestGrades?.[b.stage];
                  const isCurrent = b.stage === selectedStage;
                  return (
                    <div
                      key={b.stage}
                      className={`stage-map-cell ${
                        !unlocked ? 'cell-locked' : ''
                      }`}
                    >
                      <button
                        disabled={!unlocked}
                        className={`cr-btn stage-map-card ${
                          !unlocked
                            ? 'map-locked'
                            : isCurrent
                              ? 'map-selected'
                              : cleared
                                ? 'map-cleared'
                                : 'map-unlocked'
                        }`}
                        onClick={() => {
                          if (!unlocked) return;
                          onSelectStage(b.stage);
                          changeTab('BATTLE');
                        }}
                      >
                        <div className="map-card-top">
                          <span className="node-ch">{b.chapter}</span>
                          {!unlocked ? (
                            <Lock size={14} />
                          ) : cleared ? (
                            <CheckCircle2 size={14} color="#fef08a" />
                          ) : null}
                        </div>
                        <span className="node-title">
                          {unlocked ? b.shortTitle : t('common.locked')}
                        </span>
                        {(hasFiveNines || bestGrade === 'S') && (
                          <div className="map-badges-row">
                            {bestGrade === 'S' && (
                              <span
                                className="s-grade-map-badge"
                                title={t('lobby.sGradeBadgeTitle')}
                              >
                                S
                              </span>
                            )}
                            {hasFiveNines && (
                              <span
                                className="five-nines-map-badge"
                                title={t('lobby.fiveNinesBadgeTitle')}
                              >
                                99.999%
                              </span>
                            )}
                          </div>
                        )}
                      </button>

                      {cleared && (
                        <button
                          className="cr-btn blueprint-mini-btn"
                          onClick={() => setBlueprintStage(b.stage)}
                          title={t('lobby.blueprintTooltip', { chapter: b.chapter })}
                        >
                          <Network size={12} /> {t('lobby.blueprintBtn')}
                        </button>
                      )}

                      {isChaosStageUnlocked(progress.clearedStages, b.stage) && (() => {
                        const chaosCleared = (progress.clearedChaosStages ?? []).includes(b.stage);
                        const bestT = progress.bestChaosTurns?.[b.stage];
                        return (
                          <button
                            className={`cr-btn chaos-map-mini-btn ${chaosCleared ? 'is-chaos-cleared' : ''}`}
                            onClick={() => {
                              onSelectStage(b.stage);
                              setLobbyMode('CHAOS');
                              changeTab('BATTLE');
                            }}
                            title={t('lobby.chaosMapTooltip')}
                          >
                            <Flame size={11} />{' '}
                            <span>
                              {chaosCleared && bestT
                                ? t('lobby.chaosMapClearedBtn', { turn: bestT })
                                : t('lobby.chaosMapBtn')}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {tab === 'ENDLESS' && (
            <EndlessPanel
              progress={endlessProgress}
              onStartEndless={onStartEndless}
            />
          )}
        </main>

        <nav className="lobby-bottom-nav lobby-bottom-nav-3">
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'BATTLE' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => changeMainTab('BATTLE')}
          >
            <Swords size={18} />
            <span>{t('lobby.navBattle')}</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'STAGES' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => changeMainTab('STAGES')}
          >
            <MapIcon size={18} />
            <span>{t('lobby.navStages')}</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              !features.endlessMode
                ? 'nav-locked feature-locked-btn'
                : tab === 'ENDLESS'
                  ? 'nav-active'
                  : 'nav-idle'
            }`}
            disabled={!features.endlessMode}
            onClick={() => {
              if (features.endlessMode) changeMainTab('ENDLESS');
            }}
            title={
              features.endlessMode
                ? t('lobby.navEndless')
                : t('lobby.unlockAfterStage3')
            }
          >
            {features.endlessMode ? (
              <>
                <Rocket size={18} />
                <span>{t('lobby.navEndless')}</span>
              </>
            ) : (
              <>
                <Lock size={15} />
                <span>{t('lobby.navEndlessLocked')}</span>
              </>
            )}
          </button>
        </nav>
      </div>

      {blueprintStage !== null && (
        <BlueprintViewer
          stage={blueprintStage}
          onClose={() => setBlueprintStage(null)}
        />
      )}

      {showAchievements && (
        <AchievementModal
          unlockedIds={unlockedAchievements}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {showShop && (
        <TrophyLabModal
          bonusBalance={bonusBalance}
          shop={shop}
          onSelectOrBuyTheme={onSelectOrBuyTheme}
          onClose={() => setShowShop(false)}
        />
      )}

      {showGacha && (
        <GachaModal
          bonusBalance={bonusBalance}
          collection={collection}
          tutorialBannerText={
            tutorialPhase2Step === 'PROMPT_GACHA'
              ? t('tutorial.phase2GachaInsideBanner')
              : undefined
          }
          onPull={onGachaPull}
          onClose={() => {
            setShowGacha(false);
            if (tutorialPhase2Step === 'PROMPT_GACHA') {
              onTutorialAdvancePhase2?.('PROMPT_INTEL');
            }
          }}
        />
      )}

      {tutorialPhase2Step && (
        <Phase2TutorialOverlay
          step={tutorialPhase2Step}
          mandatory={tutorialPhase2Mandatory}
          isGachaOpen={showGacha}
          onOpenGacha={() => setShowGacha(true)}
          onOpenIntel={() => {
            changeTab('INTEL');
            onTutorialAdvancePhase2?.('DECK_GUIDE');
          }}
          onComplete={() => onTutorialCompletePhase2?.()}
          onSkip={() => onTutorialSkipPhase2?.()}
        />
      )}
    </div>
  );
};
