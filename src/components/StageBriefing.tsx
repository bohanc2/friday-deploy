import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Lock,
  Map as MapIcon,
  Network,
  RotateCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, AchievementId } from '../data/achievements';
import { BOSS_CATALOG, STAGE_BRIEFINGS } from '../data/bosses';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  PLAYER_DECK_BY_STAGE,
} from '../data/cards';
import { getCardKnowledge, SYNERGY_DEFS } from '../data/learning';
import { CardDef, StageNumber } from '../types/game';
import { CampaignProgress, getTrophyCount } from '../utils/progress';
import { AchievementModal } from './AchievementModal';
import { BlueprintViewer } from './BlueprintViewer';
import { BossAvatar } from './BossAvatar';
import { CardArt } from './CardArt';
import { KeywordBadge } from './KeywordBadge';

type LobbyTab = 'BATTLE' | 'INTEL' | 'STAGES';

interface Props {
  selectedStage: StageNumber;
  progress: CampaignProgress;
  unlockedAchievements: AchievementId[];
  initialTab?: LobbyTab;
  onSelectStage: (stage: StageNumber) => void;
  onStart: () => void;
}

interface GroupedDeckEntry {
  card: CardDef;
  count: number;
}

function groupDeck(
  templateIds: string[],
  catalog: Record<string, CardDef>
): GroupedDeckEntry[] {
  const map = new Map<string, GroupedDeckEntry>();
  for (const id of templateIds) {
    const def = catalog[id];
    if (!def) continue;
    const existing = map.get(id);
    if (existing) existing.count += 1;
    else map.set(id, { card: def, count: 1 });
  }
  return Array.from(map.values()).sort((a, b) => a.card.cost - b.card.cost);
}

export const StageBriefing: React.FC<Props> = ({
  selectedStage,
  progress,
  unlockedAchievements,
  initialTab = 'BATTLE',
  onSelectStage,
  onStart,
}) => {
  const [tab, setTab] = useState<LobbyTab>(initialTab);
  const [intelSide, setIntelSide] = useState<'PLAYER' | 'BOSS'>('PLAYER');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [blueprintStage, setBlueprintStage] = useState<StageNumber | null>(null);
  const [showAchievements, setShowAchievements] = useState(false);

  const briefing =
    STAGE_BRIEFINGS.find((b) => b.stage === selectedStage) ?? STAGE_BRIEFINGS[0];
  const boss = BOSS_CATALOG[selectedStage];
  const trophies = getTrophyCount(progress);
  const progressPct = (progress.clearedStages.length / 16) * 100;

  const playerDeckIds = PLAYER_DECK_BY_STAGE[selectedStage] ?? [];
  const playerDeckList = useMemo(
    () => groupDeck(playerDeckIds, PLAYER_CARD_CATALOG),
    [playerDeckIds]
  );
  const bossDeckList = useMemo(
    () => groupDeck(boss.deckTemplateIds, BOSS_CARD_CATALOG),
    [boss.deckTemplateIds]
  );

  const deckSynergies = useMemo(
    () =>
      SYNERGY_DEFS.filter((syn) =>
        syn.requiredTemplates.every((tpl) => playerDeckIds.includes(tpl))
      ),
    [playerDeckIds]
  );

  const toggleFlip = (templateId: string) => {
    setFlippedIds((prev) => ({ ...prev, [templateId]: !prev[templateId] }));
  };

  return (
    <div className="lobby-backdrop">
      <div className="lobby-shell">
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
            <div className="lobby-trophy-pill">
              <Trophy size={16} color="#fef08a" fill="#f59e0b" />
              <span className="arena-num">{trophies}</span>
            </div>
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

              <button className="cr-btn lobby-battle-btn" onClick={onStart}>
                <Swords size={22} />
                <span>開始對戰 (BATTLE)</span>
              </button>
            </div>
          )}

          {tab === 'INTEL' && (
            <div className="intel-panel">
              <div className="intel-toggle-row">
                <button
                  className={`cr-btn intel-toggle-btn ${
                    intelSide === 'PLAYER' ? 'tab-active' : 'tab-idle'
                  }`}
                  onClick={() => setIntelSide('PLAYER')}
                >
                  🛡️ 我方牌組（點卡翻看知識背面）
                </button>
                <button
                  className={`cr-btn intel-toggle-btn ${
                    intelSide === 'BOSS' ? 'intel-boss-active' : 'tab-idle'
                  }`}
                  onClick={() => setIntelSide('BOSS')}
                >
                  💀 敵方情報（{boss.deckTemplateIds.length} 張）
                </button>
              </div>

              {intelSide === 'PLAYER' && deckSynergies.length > 0 && (
                <div className="synergy-strip">
                  <Sparkles size={14} color="#fde047" />
                  <span>
                    本關連動：
                    {deckSynergies
                      .map((s) => `【${s.name}】${s.effectSummary}`)
                      .join(' ｜ ')}
                  </span>
                </div>
              )}

              <div className="intel-grid">
                {(intelSide === 'PLAYER' ? playerDeckList : bossDeckList).map(
                  ({ card, count }) => {
                    const isFlipped = Boolean(flippedIds[card.templateId]);
                    const knowledge = getCardKnowledge(card.templateId);
                    return (
                      <div
                        key={card.templateId}
                        className={`flip-card-scene ${isFlipped ? 'is-flipped' : ''}`}
                        onClick={() => toggleFlip(card.templateId)}
                        title="點擊翻轉查看知識卡背"
                      >
                        <div className="flip-card-inner">
                          {/* Front Face */}
                          <div
                            className={`flip-face flip-front intel-card-row ${
                              intelSide === 'BOSS' ? 'boss-row' : ''
                            }`}
                          >
                            <div className="intel-art-thumb">
                              <CardArt card={card} size={22} />
                            </div>
                            <div className="intel-card-info">
                              <div className="intel-card-head">
                                <span className="intel-card-name">
                                  {card.name}
                                </span>
                                <span className="intel-copy-count">
                                  ×{count}
                                </span>
                                {card.keyword && (
                                  <KeywordBadge keyword={card.keyword} />
                                )}
                              </div>
                              <div className="intel-card-hint">
                                {card.shortHint}
                              </div>
                            </div>
                            <div className="intel-card-stats">
                              <span className="intel-cost-coin">
                                <Coins size={12} /> {card.cost}
                              </span>
                              {card.kind === 'MINION' ? (
                                <span className="intel-atkdef">
                                  <Swords size={11} color="#f59e0b" /> {card.atk}{' '}
                                  <Shield size={11} color="#16a34a" /> {card.def}
                                </span>
                              ) : (
                                <span className="intel-spell-pill">法術</span>
                              )}
                              <RotateCw size={11} color="#64748b" />
                            </div>
                          </div>

                          {/* Back Face — Concise 3-line Knowledge Essence */}
                          <div className="flip-face flip-back">
                            <div className="kb-line">
                              <span className="kb-tag pain">痛點</span>
                              <span>{knowledge.painPoint}</span>
                            </div>
                            <div className="kb-line">
                              <span className="kb-tag cost">代價</span>
                              <span>{knowledge.tradeOff}</span>
                            </div>
                            <div className="kb-line">
                              <span className="kb-tag real">案例</span>
                              <span>{knowledge.realWorld}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {tab === 'STAGES' && (
            <div className="stages-map-panel">
              <div className="stages-map-grid">
                {STAGE_BRIEFINGS.map((b) => {
                  const unlocked = b.stage <= progress.unlockedStage;
                  const cleared = progress.clearedStages.includes(b.stage);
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
                          setTab('BATTLE');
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
        </main>

        <nav className="lobby-bottom-nav">
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'BATTLE' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => setTab('BATTLE')}
          >
            <Swords size={18} />
            <span>戰場</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'INTEL' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => setTab('INTEL')}
          >
            <BookOpen size={18} />
            <span>牌組與情報</span>
          </button>
          <button
            className={`cr-btn lobby-nav-btn ${
              tab === 'STAGES' ? 'nav-active' : 'nav-idle'
            }`}
            onClick={() => setTab('STAGES')}
          >
            <MapIcon size={18} />
            <span>戰役地圖</span>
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
    </div>
  );
};
