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
import { BOSS_CATALOG, STAGE_BRIEFINGS } from '../data/bosses';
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

  const briefing =
    STAGE_BRIEFINGS.find((b) => b.stage === selectedStage) ?? STAGE_BRIEFINGS[0];
  const boss = BOSS_CATALOG[selectedStage];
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
              Stage {progress.unlockedStage} / 16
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
              通關 {progress.clearedStages.length} / 16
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
                  ? '挑戰今日固定種子 P0 事故'
                  : '通關 Stage 3 解鎖每日 P0 事故'
              }
            >
              {features.dailyIncident ? (
                <>
                  <Flame size={15} color={dailyDone ? '#bbf7d0' : '#fef08a'} />
                  <span>{dailyDone ? '每日已通關' : '每日 P0'}</span>
                  <span className="daily-streak-chip">🔥 {dailyProgress.streak}天</span>
                </>
              ) : (
                <>
                  <Lock size={14} />
                  <span>每日 P0</span>
                  <span className="lock-sub-chip">通關 Stage 3 解鎖</span>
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
                  ? '開啟架構師商店 Trophy Lab'
                  : '通關 Stage 3 解鎖獎盃商店'
              }
            >
              <Trophy size={16} color="#fef08a" fill="#f59e0b" />
              <span className="arena-num">{getAvailableTrophies(trophies, shop)}</span>
              <span className="trophy-shop-tag">
                {features.trophyShop ? '商店' : '🔒 Stage 4'}
              </span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={() => setShowAchievements(true)}
              title="檢視隱藏成就"
            >
              <span>🏆</span>
              <span className="arena-num">
                {unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={onStartTutorial}
              title="重看互動式新手教學"
            >
              <span>❓ 教學</span>
            </button>
            <button
              className="cr-btn lobby-ach-btn"
              onClick={onOpenSettings}
              title={`設定（目前玩家：${playerName}）`}
            >
              <span>⚙️ {playerName}</span>
            </button>
          </div>
        </header>

        <main className="lobby-body">
          {tab === 'BATTLE' && (
            <div className="arena-showcase">
              <div className="arena-crest-card">
                <div className="arena-ribbon-tag">
                  Arena {selectedStage} · {briefing.chapter}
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
                  {boss.name} · HP {boss.maxHp}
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
                  <span>開始對戰 (BATTLE)</span>
                </button>
                {features.customDeck ? (
                  <button
                    className="cr-btn lobby-intel-btn"
                    onClick={() => changeTab('INTEL')}
                  >
                    <BookOpen size={20} />
                    <span>本關牌組與情報</span>
                    <span
                      className={`deck-count-pill ${deckReady ? 'ready' : 'warn'}`}
                    >
                      {deckCount}/{GAME_CONFIG.DECK_SIZE}
                    </span>
                    {!deckReady && <span className="deck-warn-dot" aria-label="牌組未滿 20 張" />}
                  </button>
                ) : (
                  <button
                    className="cr-btn lobby-intel-btn feature-locked-btn"
                    disabled
                    title="通關 Stage 3 解鎖 20 張自訂組牌與情報"
                  >
                    <Lock size={17} />
                    <span>20張組牌 · 通關 Stage 3 解鎖</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {deckWarning && (
            <div className="deck-warning-banner" role="alert">
              <AlertTriangle size={16} />
              <span>{deckWarning}</span>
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
                  <span>返回關卡大廳</span>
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
                {STAGE_BRIEFINGS.map((b) => {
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
                          {unlocked ? b.shortTitle : '未解鎖'}
                        </span>
                        {(hasFiveNines || bestGrade === 'S') && (
                          <div className="map-badges-row">
                            {bestGrade === 'S' && (
                              <span
                                className="s-grade-map-badge"
                                title="此關已達成 FinOps S 級評級"
                              >
                                S
                              </span>
                            )}
                            {hasFiveNines && (
                              <span
                                className="five-nines-map-badge"
                                title="已於 99.999% SLA 契約下通關"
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
                          title={`檢視 ${b.chapter} 架構藍圖`}
                        >
                          <Network size={12} /> 藍圖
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
            <span>戰場</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'STAGES' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => changeTab('STAGES')}
          >
            <MapIcon size={18} />
            <span>戰役地圖</span>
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
                ? '進入無盡 IPO 模式'
                : '通關 Stage 3 解鎖無盡 IPO 模式'
            }
          >
            {features.endlessMode ? (
              <>
                <Rocket size={18} />
                <span>無盡 IPO</span>
              </>
            ) : (
              <>
                <Lock size={15} />
                <span>無盡 IPO（通關 Stage 3 解鎖）</span>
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
