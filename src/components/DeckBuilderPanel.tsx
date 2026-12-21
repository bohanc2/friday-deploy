import React, { useMemo, useState } from 'react';
import {
  Coins,
  Lock,
  Minus,
  Plus,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import { BOSS_CATALOG } from '../data/bosses';
import { BOSS_CARD_CATALOG, PLAYER_CARD_CATALOG } from '../data/cards';
import { getCardKnowledge, SYNERGY_DEFS } from '../data/learning';
import { getArchTierBadge } from '../engine/architectureChain';
import {
  CARD_CATEGORY_LABELS,
  CardCategory,
  CardDef,
  DECK_ARCHETYPE_META,
  DeckArchetype,
  GAME_CONFIG,
  StageNumber,
} from '../types/game';
import {
  CustomDeckSlot,
  DeckSlotId,
  canAddCardToDeck,
  computeManaCurve,
  countCopies,
} from '../utils/decks';
import { CardArt } from './CardArt';
import { KeywordBadge } from './KeywordBadge';

const CATEGORY_TABS: Array<{ id: 'ALL' | CardCategory; label: string }> = [
  { id: 'ALL', label: '全部' },
  { id: 'CACHE', label: CARD_CATEGORY_LABELS.CACHE },
  { id: 'DATABASE', label: CARD_CATEGORY_LABELS.DATABASE },
  { id: 'TRAFFIC', label: CARD_CATEGORY_LABELS.TRAFFIC },
  { id: 'ASYNC', label: CARD_CATEGORY_LABELS.ASYNC },
  { id: 'ALGO', label: CARD_CATEGORY_LABELS.ALGO },
  { id: 'DISTRIBUTED', label: CARD_CATEGORY_LABELS.DISTRIBUTED },
];

const CURVE_LABELS = ['1', '2', '3', '4', '5', '6+'];

const ARCHETYPE_TABS: Array<{ id: 'ALL' | DeckArchetype; label: string }> = [
  { id: 'ALL', label: '全部流派' },
  { id: 'ZERO_DB', label: `${DECK_ARCHETYPE_META.ZERO_DB.icon} ${DECK_ARCHETYPE_META.ZERO_DB.name}` },
  { id: 'EVENT_DRIVEN', label: `${DECK_ARCHETYPE_META.EVENT_DRIVEN.icon} ${DECK_ARCHETYPE_META.EVENT_DRIVEN.name}` },
  { id: 'RESILIENCE', label: `${DECK_ARCHETYPE_META.RESILIENCE.icon} ${DECK_ARCHETYPE_META.RESILIENCE.name}` },
];

interface Props {
  selectedStage: StageNumber;
  unlockedStage: StageNumber;
  shopUnlockedCardIds: string[];
  slots: CustomDeckSlot[];
  activeSlotId: DeckSlotId;
  onSelectSlot: (slotId: DeckSlotId) => void;
  onAddCard: (templateId: string) => void;
  onRemoveCard: (templateId: string) => void;
  onApplyRecommended: () => void;
  onClearDeck: () => void;
}

interface GroupedEntry {
  card: CardDef;
  count: number;
}

function groupCards(
  ids: string[],
  catalog: Record<string, CardDef>
): GroupedEntry[] {
  const map = new Map<string, GroupedEntry>();
  for (const id of ids) {
    const def = catalog[id];
    if (!def) continue;
    const prev = map.get(id);
    if (prev) prev.count += 1;
    else map.set(id, { card: def, count: 1 });
  }
  return Array.from(map.values()).sort(
    (a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name)
  );
}

export const DeckBuilderPanel: React.FC<Props> = ({
  selectedStage,
  unlockedStage,
  shopUnlockedCardIds,
  slots,
  activeSlotId,
  onSelectSlot,
  onAddCard,
  onRemoveCard,
  onApplyRecommended,
  onClearDeck,
}) => {
  const [category, setCategory] = useState<'ALL' | CardCategory>('ALL');
  const [archetypeFilter, setArchetypeFilter] = useState<'ALL' | DeckArchetype>('ALL');
  const [viewBossIntel, setViewBossIntel] = useState(false);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const activeSlot =
    slots.find((s) => s.id === activeSlotId) ?? slots[0];
  const deckCards = activeSlot.cards;
  const boss = BOSS_CATALOG[selectedStage];

  const filteredCollection = useMemo(() => {
    const all = Object.values(PLAYER_CARD_CATALOG);
    const byCat =
      category === 'ALL' ? all : all.filter((c) => c.category === category);
    const byArch =
      archetypeFilter === 'ALL'
        ? byCat
        : byCat.filter((c) => c.archetype === archetypeFilter);
    return byArch.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  }, [category, archetypeFilter]);

  const dominantArchetype = useMemo(() => {
    const counts: Record<DeckArchetype, number> = {
      ZERO_DB: 0,
      EVENT_DRIVEN: 0,
      RESILIENCE: 0,
    };
    for (const id of deckCards) {
      const arch = PLAYER_CARD_CATALOG[id]?.archetype;
      if (arch) counts[arch] += 1;
    }
    const entries = (Object.entries(counts) as Array<[DeckArchetype, number]>).sort(
      (a, b) => b[1] - a[1]
    );
    if (entries[0][1] === 0) return null;
    return {
      meta: DECK_ARCHETYPE_META[entries[0][0]],
      count: entries[0][1],
    };
  }, [deckCards]);

  const groupedDeck = useMemo(
    () => groupCards(deckCards, PLAYER_CARD_CATALOG),
    [deckCards]
  );

  const groupedBoss = useMemo(
    () => groupCards(boss.deckTemplateIds, BOSS_CARD_CATALOG),
    [boss.deckTemplateIds]
  );

  const manaCurve = useMemo(() => computeManaCurve(deckCards), [deckCards]);
  const maxBucket = Math.max(1, ...manaCurve);

  const activeSynergies = useMemo(
    () =>
      SYNERGY_DEFS.filter((syn) =>
        syn.requiredTemplates.every((tpl) => deckCards.includes(tpl))
      ),
    [deckCards]
  );

  const toggleFlip = (templateId: string) => {
    setFlippedIds((prev) => ({ ...prev, [templateId]: !prev[templateId] }));
  };

  return (
    <div className="deck-builder-layout">
      {/* Left / Main Area: Card Collection OR Boss Intel */}
      <div className="db-main-col">
        <div className="db-top-toolbar">
          <div className="db-cat-tabs">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.id}
                className={`cr-btn db-cat-tab ${
                  !viewBossIntel && category === t.id ? 'tab-active' : 'tab-idle'
                }`}
                onClick={() => {
                  setViewBossIntel(false);
                  setCategory(t.id);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            className={`cr-btn db-boss-toggle ${
              viewBossIntel ? 'intel-boss-active' : 'tab-idle'
            }`}
            onClick={() => setViewBossIntel((v) => !v)}
          >
            <Skull size={14} />
            <span>{viewBossIntel ? '返回卡牌庫' : `查看 ${boss.chapter} Boss 情報`}</span>
          </button>
        </div>

        {!viewBossIntel && (
          <div className="db-arch-tabs">
            {ARCHETYPE_TABS.map((t) => (
              <button
                key={t.id}
                className={`cr-btn db-arch-tab ${
                  archetypeFilter === t.id ? `arch-active arch-${t.id}` : 'tab-idle'
                }`}
                onClick={() => setArchetypeFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {!viewBossIntel && activeSynergies.length > 0 && (
          <div className="synergy-strip">
            <Sparkles size={13} color="#fde047" />
            <span>
              已構成連動：
              {activeSynergies.map((s) => `【${s.name}】`).join(' ')}
            </span>
          </div>
        )}

        <div className="db-collection-grid">
          {viewBossIntel
            ? groupedBoss.map(({ card, count }) => {
                const isFlipped = Boolean(flippedIds[`boss_${card.templateId}`]);
                const kb = getCardKnowledge(card.templateId);
                return (
                  <div
                    key={card.templateId}
                    className={`flip-card-scene ${isFlipped ? 'is-flipped' : ''}`}
                    onClick={() => toggleFlip(`boss_${card.templateId}`)}
                  >
                    <div className="flip-card-inner">
                      <div className="flip-face flip-front intel-card-row boss-row">
                        <div className="intel-art-thumb">
                          <CardArt card={card} size={22} />
                        </div>
                        <div className="intel-card-info">
                          <div className="intel-card-head">
                            <span className="intel-card-name">{card.name}</span>
                            <span className="intel-copy-count">×{count}</span>
                            {card.keyword && <KeywordBadge keyword={card.keyword} />}
                          </div>
                          <div className="intel-card-hint">{card.shortHint}</div>
                        </div>
                        <div className="intel-card-stats">
                          <span className="intel-cost-coin">
                            <Coins size={11} /> {card.cost}
                          </span>
                          {card.kind === 'MINION' ? (
                            <span className="intel-atkdef">
                              <Swords size={11} color="#f59e0b" /> {card.atk}{' '}
                              <Shield size={11} color="#16a34a" /> {card.def}
                            </span>
                          ) : (
                            <span className="intel-spell-pill">策略</span>
                          )}
                          <RotateCw size={10} color="#64748b" />
                        </div>
                      </div>
                      <div className="flip-face flip-back">
                        <div className="kb-line">
                          <span className="kb-tag pain">痛點</span>
                          <span>{kb.painPoint}</span>
                        </div>
                        <div className="kb-line">
                          <span className="kb-tag cost">代價</span>
                          <span>{kb.tradeOff}</span>
                        </div>
                        <div className="kb-line">
                          <span className="kb-tag real">案例</span>
                          <span>{kb.realWorld}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            : filteredCollection.map((card) => {
                const reqStage = card.unlockStage ?? 1;
                const shopLocked =
                  Boolean(card.shopExclusive) &&
                  !shopUnlockedCardIds.includes(card.templateId);
                const isLocked = shopLocked || reqStage > unlockedStage;
                const copies = countCopies(deckCards, card.templateId);
                const addable =
                  !isLocked &&
                  canAddCardToDeck(
                    deckCards,
                    card.templateId,
                    unlockedStage,
                    shopUnlockedCardIds
                  );
                const isFlipped = Boolean(flippedIds[card.templateId]);
                const kb = getCardKnowledge(card.templateId);

                return (
                  <div
                    key={card.templateId}
                    className={`db-card-item ${isLocked ? 'is-locked' : ''}`}
                  >
                    <div
                      className={`flip-card-scene ${isFlipped ? 'is-flipped' : ''}`}
                      onClick={() => toggleFlip(card.templateId)}
                      title="點擊翻轉查看知識卡背"
                    >
                      <div className="flip-card-inner">
                        <div className="flip-face flip-front intel-card-row">
                          <div className="intel-art-thumb">
                            <CardArt card={card} size={22} />
                          </div>
                          <div className="intel-card-info">
                            <div className="intel-card-head">
                              <span className="intel-card-name">{card.name}</span>
                              {card.kind === 'MINION' && (() => {
                                const tb = getArchTierBadge(card.templateId);
                                return tb ? (
                                  <span className="intel-tier-chip">{tb.label}</span>
                                ) : null;
                              })()}
                              {card.archetype && (
                                <span
                                  className={`intel-arch-chip arch-${card.archetype}`}
                                  title={DECK_ARCHETYPE_META[card.archetype].bonusText}
                                >
                                  {DECK_ARCHETYPE_META[card.archetype].icon}{' '}
                                  {DECK_ARCHETYPE_META[card.archetype].shortLabel}
                                </span>
                              )}
                              {isLocked ? (
                                <span className="db-lock-chip">
                                  <Lock size={10} />{' '}
                                  {shopLocked ? '架構師商店解鎖' : `解鎖 Ch. ${reqStage} 取得`}
                                </span>
                              ) : (
                                copies > 0 && (
                                  <span className="intel-copy-count">
                                    {copies}/{GAME_CONFIG.MAX_COPIES_PER_CARD}
                                  </span>
                                )
                              )}
                              {card.keyword && <KeywordBadge keyword={card.keyword} />}
                            </div>
                            <div className="intel-card-hint">{card.shortHint}</div>
                          </div>
                          <div className="intel-card-stats">
                            <span className="intel-cost-coin">
                              <Coins size={11} /> {card.cost}
                            </span>
                            {card.kind === 'MINION' ? (
                              <span className="intel-atkdef">
                                <Swords size={11} color="#f59e0b" /> {card.atk}{' '}
                                <Shield size={11} color="#16a34a" /> {card.def}
                              </span>
                            ) : (
                              <span className="intel-spell-pill">策略</span>
                            )}
                            <RotateCw size={10} color="#64748b" />
                          </div>
                        </div>

                        <div className="flip-face flip-back">
                          <div className="kb-line">
                            <span className="kb-tag pain">痛點</span>
                            <span>{kb.painPoint}</span>
                          </div>
                          <div className="kb-line">
                            <span className="kb-tag cost">代價</span>
                            <span>{kb.tradeOff}</span>
                          </div>
                          <div className="kb-line">
                            <span className="kb-tag real">案例</span>
                            <span>{kb.realWorld}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      className={`cr-btn db-add-btn ${addable ? 'add-ok' : 'add-max'}`}
                      disabled={!addable}
                      onClick={() => onAddCard(card.templateId)}
                      title={
                        isLocked
                          ? `需先解鎖 Ch. ${reqStage}`
                          : deckCards.length >= GAME_CONFIG.DECK_SIZE
                            ? '牌組已滿 20 張'
                            : copies >= GAME_CONFIG.MAX_COPIES_PER_CARD
                              ? '同名卡上限 3 張'
                              : '加入牌組'
                      }
                    >
                      {isLocked ? <Lock size={13} /> : <Plus size={14} />}
                      <span>
                        {shopLocked
                          ? '商店'
                          : isLocked
                            ? `Ch.${reqStage}`
                            : copies >= GAME_CONFIG.MAX_COPIES_PER_CARD
                              ? '已滿'
                              : '加入'}
                      </span>
                    </button>
                  </div>
                );
              })}
        </div>
      </div>

      {/* Right Fixed Column: Current Deck X / 20 + Budget Curve */}
      <aside className="db-sidebar">
        <div className="db-slot-row">
          {slots.map((s) => (
            <button
              key={s.id}
              className={`cr-btn db-slot-btn ${
                s.id === activeSlotId ? 'tab-active' : 'tab-idle'
              }`}
              onClick={() => onSelectSlot(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>

        <div className="db-count-header">
          <span className="db-count-label">目前牌組</span>
          <span
            className={`db-count-badge ${
              deckCards.length === GAME_CONFIG.DECK_SIZE ? 'full' : 'incomplete'
            }`}
          >
            {deckCards.length} / {GAME_CONFIG.DECK_SIZE}
          </span>
        </div>

        {/* Dominant Archetype Summary */}
        <div
          className={`db-dominant-arch ${
            dominantArchetype ? `arch-${dominantArchetype.meta.id}` : ''
          }`}
        >
          {dominantArchetype ? (
            <>
              <div className="db-dom-line">
                主力流派：{dominantArchetype.meta.icon} {dominantArchetype.meta.name}（
                {dominantArchetype.count}張）
              </div>
              <div className="db-dom-hint">{dominantArchetype.meta.bonusText}</div>
            </>
          ) : (
            <div className="db-dom-line">主力流派：尚未配置流派核心卡</div>
          )}
        </div>

        {/* Budget Cost Curve (1 ~ 6+) */}
        <div className="mana-curve-box">
          {manaCurve.map((val, idx) => (
            <div key={idx} className="curve-col">
              <span className="curve-val">{val > 0 ? val : ''}</span>
              <div className="curve-track">
                <div
                  className="curve-bar"
                  style={{ height: `${Math.round((val / maxBucket) * 100)}%` }}
                />
              </div>
              <span className="curve-lbl">{CURVE_LABELS[idx]}</span>
            </div>
          ))}
        </div>

        <div className="db-action-row">
          <button
            className="cr-btn db-rec-btn"
            onClick={onApplyRecommended}
            title="一鍵套用本關 20 張推薦牌組"
          >
            套用本關推薦
          </button>
          <button
            className="cr-btn db-clear-btn"
            onClick={onClearDeck}
            title="清空目前牌組"
          >
            <Trash2 size={13} /> 清空
          </button>
        </div>

        <div className="db-deck-list">
          {groupedDeck.length === 0 ? (
            <div className="db-empty-hint">
              點左側「+ 加入」或「套用本關推薦」湊滿 20 張！
            </div>
          ) : (
            groupedDeck.map(({ card, count }) => (
              <div key={card.templateId} className="db-deck-entry">
                <span className="db-entry-cost">{card.cost}</span>
                <span className="db-entry-name">{card.name}</span>
                <span className="db-entry-qty">×{count}</span>
                <button
                  className="cr-btn db-minus-btn"
                  onClick={() => onRemoveCard(card.templateId)}
                  title="移除 1 張"
                >
                  <Minus size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
