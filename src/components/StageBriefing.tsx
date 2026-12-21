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
  Rocket,
  Swords,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, AchievementId } from '../data/achievements';
import { STAGE_BRIEFINGS } from '../data/bosses';
import { localizeDeckWarning, localizePlayerName } from '../i18n/combatText';
import { getLocalizedBoss, getLocalizedBriefing } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { GAME_CONFIG, StageNumber } from '../types/game';
import { DailyProgress, isDailyCompletedOn } from '../utils/dailyProgress';
import { CustomDeckSlot, DeckSlotId } from '../utils/decks';
import { EndlessProgress } from '../utils/endlessProgress';
import { CampaignProgress, getTrophyCount, getUnlockedFeatures } from '../utils/progress';
import { ShopState, getAvailableTrophies } from '../utils/shopProgress';
import { ShopThemeId } from '../data/shop';
import { AchievementModal } from './AchievementModal';
import { BlueprintViewer } from './BlueprintViewer';
import { BossAvatar } from './BossAvatar';
import { DeckBuilderPanel } from './DeckBuilderPanel';
import { EndlessPanel } from './EndlessPanel';
import { TrophyLabModal } from './TrophyLabModal';

type LobbyTab = 'BATTLE' | 'INTEL' | 'STAGES' | 'ENDLESS';

interface Props {
  selectedStage: StageNumber;
  playerName: string;
  progress: CampaignProgress;
  endlessProgress: EndlessProgress;
  dailyProgress: DailyProgress;
  shop: ShopState;
  unlockedAchievements: AchievementId[];
  initialTab?: LobbyTab;
  autoOpenBlueprintStage?: StageNumber | null;
  deckSlots: CustomDeckSlot[];
  activeSlotId: DeckSlotId;
  deckWarning: string | null;
  onSelectStage: (stage: StageNumber) => void;
  onTabChange?: (tab: LobbyTab) => void;
  onAutoBlueprintConsumed?: () => void;
  onSelectSlot: (slotId: DeckSlotId) => void;
  onAddCard: (templateId: string) => void;
  onRemoveCard: (templateId: string) => void;
  onApplyRecommended: () => void;
  onClearDeck: () => void;
  onBuyShopCard: (templateId: string) => void;
  onSelectOrBuyTheme: (themeId: ShopThemeId) => void;
  onStart: () => void;
  onStartEndless: () => void;
  onStartDaily: () => void;
  onStartTutorial: () => void;
  onOpenSettings: () => void;
}

export const StageBriefing: React.FC<Props> = ({
  selectedStage,
  playerName,
  progress,
  endlessProgress,
  dailyProgress,
  shop,
  unlockedAchievements,
  initialTab = 'BATTLE',
  autoOpenBlueprintStage = null,
  deckSlots,
  activeSlotId,
  deckWarning,
  onSelectStage,
  onTabChange,
  onAutoBlueprintConsumed,
  onSelectSlot,
  onAddCard,
  onRemoveCard,
  onApplyRecommended,
  onClearDeck,
  onBuyShopCard,
  onSelectOrBuyTheme,
  onStart,
  onStartEndless,
  onStartDaily,
  onStartTutorial,
  onOpenSettings,
}) => {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<LobbyTab>(initialTab);
  const [blueprintStage, setBlueprintStage] = useState<StageNumber | null>(null);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showShop, setShowShop] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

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

  const briefing = getLocalizedBriefing(selectedStage, locale);
  const boss = getLocalizedBoss(selectedStage, locale);
  const displayPlayerName = localizePlayerName(playerName, locale);
  const trophies = getTrophyCount(progress);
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
            <button
              className={`cr-btn lobby-trophy-pill lobby-trophy-btn ${!features.trophyShop ? 'feature-locked-btn' : ''}`}
              disabled={!features.trophyShop}
              onClick={() => {
                if (features.trophyShop) setShowShop(true);
              }}
              title={
                features.trophyShop
                  ? t('lobby.trophyShopTooltip')
                  : t('lobby.unlockAfterStage3')
              }
            >
              <Trophy size={16} color="#fef08a" fill="#f59e0b" />
              <span className="arena-num">{getAvailableTrophies(trophies, shop)}</span>
              <span className="trophy-shop-tag">
                {features.trophyShop ? t('common.shop') : `🔒 ${t('lobby.shopLockedTag')}`}
              </span>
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
          {tab === 'BATTLE' && (
            <div className="arena-showcase">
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

              <div className="lobby-battle-actions">
                <button className="cr-btn lobby-battle-btn" onClick={onStart}>
                  <Swords size={22} />
                  <span>{t('lobby.battleBtn')}</span>
                </button>
                {features.customDeck ? (
                  <button
                    className="cr-btn lobby-intel-btn"
                    onClick={() => changeTab('INTEL')}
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
                ) : (
                  <button
                    className="cr-btn lobby-intel-btn feature-locked-btn"
                    disabled
                    title={t('lobby.deckLockedTooltip')}
                  >
                    <Lock size={17} />
                    <span>{t('lobby.deckLockedBtn')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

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
                slots={deckSlots}
                activeSlotId={activeSlotId}
                onSelectSlot={onSelectSlot}
                onAddCard={onAddCard}
                onRemoveCard={onRemoveCard}
                onApplyRecommended={onApplyRecommended}
                onClearDeck={onClearDeck}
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
            onClick={() => changeTab('BATTLE')}
          >
            <Swords size={18} />
            <span>{t('lobby.navBattle')}</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'STAGES' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => changeTab('STAGES')}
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
              if (features.endlessMode) changeTab('ENDLESS');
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
          totalTrophies={trophies}
          shop={shop}
          onBuyCard={onBuyShopCard}
          onSelectOrBuyTheme={onSelectOrBuyTheme}
          onClose={() => setShowShop(false)}
        />
      )}
    </div>
  );
};
