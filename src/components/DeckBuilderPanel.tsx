import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Plus,
  Minus,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_MAP,
  MAX_ACTIVE_ARCHETYPES,
  MAX_POSSIBLE_ARCHETYPE_WEIGHT,
  evaluateDeckArchetypes,
  getArchetypesForCard,
} from '../data/archetypes';
import { BOSS_CATALOG } from '../data/bosses';
import {
  BOSS_CARD_CATALOG,
  PLAYER_CARD_CATALOG,
  getCardTierRarity,
} from '../data/cards';
import { getArchTierBadge } from '../engine/architectureChain';
import {
  getLocalizedCardHint,
  getLocalizedCardName,
  getLocalizedKnowledge,
  getLocalizedSynergies,
} from '../i18n/localize';
import { localizeDeckSlotName } from '../i18n/combatText';
import { useI18n } from '../i18n/useI18n';
import {
  CardCategory,
  CardDef,
  CardInstance,
  DeckArchetype,
  GAME_CONFIG,
  ProblemTag,
  StageNumber,
} from '../types/game';
import { ALL_PROBLEM_TAGS, PROBLEM_TAG_META, getCardSolvesTags } from '../data/problemTags';
import {
  CustomDeckSlot,
  DeckSlotId,
  canAddCardToDeck,
  computeManaCurve,
  countCopies,
} from '../utils/decks';
import {
  PlayerCollection,
  getCraftCost,
  getDisenchantValue,
  getOwnedCount,
  previewExcessDisenchant,
} from '../utils/collection';
import { CardArt } from './CardArt';
import { KeywordBadge } from './KeywordBadge';
import { PhysicalCard } from './PhysicalCard';
import { ProblemTagBadge } from './ProblemTagBadge';

const CATEGORY_IDS: Array<'ALL' | CardCategory> = [
  'ALL',
  'CACHE',
  'DATABASE',
  'TRAFFIC',
  'ASYNC',
  'ALGO',
  'DISTRIBUTED',
];

const ARCHETYPE_FILTER_IDS: Array<'ALL' | DeckArchetype> = [
  'ALL',
  ...ARCHETYPE_DEFS.map((d) => d.id),
];

const CURVE_LABELS = ['1', '2', '3', '4', '5', '6+'];

interface Props {
  selectedStage: StageNumber;
  unlockedStage: StageNumber;
  shopUnlockedCardIds: string[];
  collection: PlayerCollection;
  slots: CustomDeckSlot[];
  activeSlotId: DeckSlotId;
  onSelectSlot: (slotId: DeckSlotId) => void;
  onAddCard: (templateId: string) => void;
  onRemoveCard: (templateId: string) => void;
  onCraftCard: (templateId: string) => void;
  onDisenchantCard: (templateId: string) => void;
  onDisenchantAllExcess: () => void;
  onApplyRecommended: () => void;
  onClearDeck: () => void;
  initialSolvesFilter?: 'ALL' | ProblemTag | null;
  onInitialSolvesConsumed?: () => void;
}

interface GroupedEntry {
  card: CardDef;
  count: number;
}

function toPreviewInstance(def: CardDef): CardInstance {
  return {
    ...def,
    instanceId: `preview_${def.templateId}`,
  };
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
  collection,
  slots,
  activeSlotId,
  onSelectSlot,
  onAddCard,
  onRemoveCard,
  onCraftCard,
  onDisenchantCard,
  onDisenchantAllExcess,
  onApplyRecommended,
  onClearDeck,
  initialSolvesFilter = null,
  onInitialSolvesConsumed,
}) => {
  const { locale, t } = useI18n();
  const [category, setCategory] = useState<'ALL' | CardCategory>('ALL');
  const [archetypeFilter, setArchetypeFilter] = useState<'ALL' | DeckArchetype>('ALL');
  const [solvesFilter, setSolvesFilter] = useState<'ALL' | ProblemTag>('ALL');
  const [viewBossIntel, setViewBossIntel] = useState(false);

  useEffect(() => {
    if (initialSolvesFilter) {
      setSolvesFilter(initialSolvesFilter);
      setViewBossIntel(false);
      onInitialSolvesConsumed?.();
    }
  }, [initialSolvesFilter, onInitialSolvesConsumed]);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [wallFeedback, setWallFeedback] = useState<{
    text: string;
    kind: 'ok' | 'warn';
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = (text: string, kind: 'ok' | 'warn') => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setWallFeedback({ text, kind });
    feedbackTimerRef.current = window.setTimeout(() => setWallFeedback(null), 1800);
  };

  const excessPreview = useMemo(
    () => previewExcessDisenchant(collection),
    [collection]
  );

  const activeSlot = slots.find((s) => s.id === activeSlotId) ?? slots[0];
  const deckCards = activeSlot.cards;
  const boss = BOSS_CATALOG[selectedStage];

  const filteredCollection = useMemo(() => {
    const all = Object.values(PLAYER_CARD_CATALOG);
    const byCat =
      category === 'ALL' ? all : all.filter((c) => c.category === category);
    const byArch =
      archetypeFilter === 'ALL'
        ? byCat
        : byCat.filter((c) => ARCHETYPE_MAP[archetypeFilter].cards.includes(c.templateId));
    const bySolves =
      solvesFilter === 'ALL'
        ? byArch
        : byArch.filter((c) =>
            (c.solvesTags ?? getCardSolvesTags(c.templateId)).includes(solvesFilter)
          );
    return bySolves.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  }, [category, archetypeFilter, solvesFilter]);

  const archEval = useMemo(
    () => evaluateDeckArchetypes(deckCards, 'CAMPAIGN'),
    [deckCards]
  );

  const selectedArchEntry = useMemo(
    () =>
      archetypeFilter === 'ALL'
        ? null
        : archEval.entries.find((e) => e.def.id === archetypeFilter) ?? null,
    [archEval, archetypeFilter]
  );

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
      getLocalizedSynergies(locale).filter((syn) =>
        syn.requiredTemplates.every((tpl) => deckCards.includes(tpl))
      ),
    [deckCards, locale]
  );

  const toggleFlip = (templateId: string) => {
    setFlippedIds((prev) => ({ ...prev, [templateId]: !prev[templateId] }));
  };

  const handleTileClick = (card: CardDef) => {
    const owned = getOwnedCount(collection, card.templateId);
    if (owned <= 0) {
      showFeedback(t('deckBuilder.feedbackNotOwned'), 'warn');
      return;
    }
    const copies = countCopies(deckCards, card.templateId);
    const maxAllowed = Math.min(owned, GAME_CONFIG.MAX_COPIES_PER_CARD);
    if (deckCards.length >= GAME_CONFIG.DECK_SIZE) {
      showFeedback(t('deckBuilder.feedbackDeckFull'), 'warn');
      return;
    }
    if (copies >= maxAllowed) {
      showFeedback(
        t('deckBuilder.feedbackMaxCopies', { cur: copies, max: maxAllowed }),
        'warn'
      );
      return;
    }
    if (
      canAddCardToDeck(
        deckCards,
        card.templateId,
        unlockedStage,
        shopUnlockedCardIds,
        collection.ownedCounts
      )
    ) {
      onAddCard(card.templateId);
      showFeedback(
        t('deckBuilder.feedbackAdded', { name: getLocalizedCardName(card, locale) }),
        'ok'
      );
    }
  };

  const inspectedCard = inspectedCardId ? PLAYER_CARD_CATALOG[inspectedCardId] : null;

  return (
    <div className="deck-builder-layout">
      {/* Left / Main Area: Hearthstone Card Wall OR Boss Intel */}
      <div className="db-main-col">
        <div className="db-top-toolbar">
          <div className="db-cat-tabs">
            {CATEGORY_IDS.map((cid) => (
              <button
                key={cid}
                className={`cr-btn db-cat-tab ${
                  !viewBossIntel && category === cid ? 'tab-active' : 'tab-idle'
                }`}
                onClick={() => {
                  setViewBossIntel(false);
                  setCategory(cid);
                }}
              >
                {t(`categories.${cid}`)}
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
            <span>
              {viewBossIntel
                ? t('deckBuilder.backToCollection')
                : t('deckBuilder.viewBossIntel', { chapter: boss.chapter })}
            </span>
          </button>
        </div>

        {!viewBossIntel && (
          <div className="db-solves-filter-row">
            <span className="db-solves-lbl">{t('problemTags.solvesFilterLabel')}</span>
            <button
              className={`cr-btn db-solve-chip ${solvesFilter === 'ALL' ? 'is-active' : 'tab-idle'}`}
              onClick={() => setSolvesFilter('ALL')}
            >
              {t('problemTags.all')}
            </button>
            {ALL_PROBLEM_TAGS.map((tag) => {
              const meta = PROBLEM_TAG_META[tag];
              const active = solvesFilter === tag;
              return (
                <button
                  key={tag}
                  className={`cr-btn db-solve-chip ${active ? 'is-active' : 'tab-idle'}`}
                  style={
                    active
                      ? {
                          borderColor: meta.color,
                          color: meta.color,
                          backgroundColor: meta.bg,
                        }
                      : undefined
                  }
                  onClick={() => setSolvesFilter(tag)}
                >
                  {locale === 'zh-TW' ? meta.labelZh : meta.shortEn}
                </button>
              );
            })}
          </div>
        )}

        {!viewBossIntel && (
          <div className="db-arch-section">
            <div className="db-arch-tabs">
              {ARCHETYPE_FILTER_IDS.map((aid) => {
                if (aid === 'ALL') {
                  return (
                    <button
                      key={aid}
                      className={`cr-btn db-arch-tab ${
                        archetypeFilter === 'ALL' ? 'arch-active arch-ALL' : 'tab-idle'
                      }`}
                      onClick={() => setArchetypeFilter('ALL')}
                    >
                      {t('archetypes.ALL')}
                    </button>
                  );
                }
                const entry = archEval.entries.find((e) => e.def.id === aid)!;
                return (
                  <button
                    key={aid}
                    className={`cr-btn db-arch-tab ${
                      archetypeFilter === aid ? `arch-active arch-${aid}` : 'tab-idle'
                    } ${entry.isComplete ? 'is-set-complete' : ''} ${
                      entry.isActive ? 'is-set-active' : ''
                    }`}
                    onClick={() => setArchetypeFilter(aid)}
                  >
                    <span>
                      {entry.def.icon} {t(`archetypes.${aid}`)}
                    </span>
                    <span className="arch-tab-prog">
                      {entry.count}/5
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className={`db-arch-preview-bar ${
                selectedArchEntry ? `arch-border-${selectedArchEntry.def.id}` : ''
              }`}
            >
              {selectedArchEntry ? (
                <>
                  <div className="db-arch-preview-top">
                    <span className="db-arch-preview-name">
                      {selectedArchEntry.def.icon}{' '}
                      {t(`archetypes.${selectedArchEntry.def.id}`)} ({selectedArchEntry.count}/5)
                    </span>
                    <span className={`db-arch-weight-pill tier-${selectedArchEntry.def.tier.toLowerCase()}`}>
                      {t('archetypes.weightLabel', {
                        weight: selectedArchEntry.def.weight,
                        max: MAX_POSSIBLE_ARCHETYPE_WEIGHT,
                        tier: t(`archetypes.tier${selectedArchEntry.def.tier}`),
                      })}
                    </span>
                  </div>
                  <div className="db-arch-preview-bonus">
                    {t(`archetypes.${selectedArchEntry.def.id}_bonus`)}
                  </div>
                  <div className="db-arch-missing-row">
                    {selectedArchEntry.missingInDeck.length === 0 ? (
                      <span className="db-arch-ready-text">
                        ✅ {t('archetypes.missingNone')}
                      </span>
                    ) : (
                      <>
                        <span className="db-arch-missing-lbl">
                          {t('archetypes.missingLabel')}
                        </span>
                        {selectedArchEntry.missingInDeck.map((tid) => {
                          const def = PLAYER_CARD_CATALOG[tid];
                          if (!def) return null;
                          const ownedCopy = getOwnedCount(collection, tid);
                          return (
                            <button
                              key={tid}
                              className={`arch-missing-chip ${ownedCopy > 0 ? 'owned' : 'unowned'}`}
                              onClick={() => setInspectedCardId(tid)}
                              title={t('deckBuilder.inspectTitle')}
                            >
                              {getLocalizedCardName(def, locale)}
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="db-arch-preview-hint">
                  {t('archetypes.filterHint')}
                </div>
              )}
            </div>
          </div>
        )}

        {!viewBossIntel && (
          <div className="db-shards-toolbar">
            <span className="db-shards-balance">
              ◆ {t('shards.balanceLabel', { count: collection.shards.toLocaleString() })}
            </span>
            <span className="hs-wall-hint">{t('deckBuilder.wallHint')}</span>
            <button
              className="cr-btn db-dust-excess-btn"
              disabled={excessPreview.excessCopies === 0}
              onClick={onDisenchantAllExcess}
              title={t('shards.disenchantExcessTitle')}
            >
              {excessPreview.excessCopies > 0
                ? t('shards.disenchantExcessBtn', {
                    shards: excessPreview.totalShards.toLocaleString(),
                  })
                : t('shards.disenchantExcessNone')}
            </button>
          </div>
        )}

        {!viewBossIntel && activeSynergies.length > 0 && (
          <div className="synergy-strip">
            <Sparkles size={13} color="#fde047" />
            <span>
              {t('deckBuilder.synergyStrip', {
                names: activeSynergies.map((s) => `[${s.name}]`).join(' '),
              })}
            </span>
          </div>
        )}

        {wallFeedback && !viewBossIntel && (
          <div className={`hs-wall-feedback ${wallFeedback.kind}`} role="status">
            {wallFeedback.text}
          </div>
        )}

        {viewBossIntel ? (
          <div className="db-collection-grid">
            {groupedBoss.map(({ card, count }) => {
              const isFlipped = Boolean(flippedIds[`boss_${card.templateId}`]);
              const kb = getLocalizedKnowledge(card.templateId, locale);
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
                          <span className="intel-card-name">
                            {getLocalizedCardName(card, locale)}
                          </span>
                          <span className="intel-copy-count">×{count}</span>
                          {card.keyword && <KeywordBadge keyword={card.keyword} />}
                        </div>
                        <div className="intel-card-hint">
                          {getLocalizedCardHint(card, locale)}
                        </div>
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
                          <span className="intel-spell-pill">{t('common.strategy')}</span>
                        )}
                        <RotateCw size={10} color="#64748b" />
                      </div>
                    </div>
                    <div className="flip-face flip-back">
                      <div className="kb-line">
                        <span className="kb-tag pain">{t('deckBuilder.kbPain')}</span>
                        <span>{kb.painPoint}</span>
                      </div>
                      <div className="kb-line">
                        <span className="kb-tag cost">{t('deckBuilder.kbCost')}</span>
                        <span>{kb.tradeOff}</span>
                      </div>
                      <div className="kb-line">
                        <span className="kb-tag real">{t('deckBuilder.kbReal')}</span>
                        <span>{kb.realWorld}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="hs-card-wall">
            {filteredCollection.map((card) => {
              const rarityTier = getCardTierRarity(card.templateId);
              const rarityCls = `tier-${rarityTier.toLowerCase()}`;
              const owned = getOwnedCount(collection, card.templateId);
              const notOwned = owned === 0;
              const copies = countCopies(deckCards, card.templateId);
              const maxAllowed = Math.min(owned, GAME_CONFIG.MAX_COPIES_PER_CARD);
              const atMax = !notOwned && copies >= maxAllowed;
              const previewInst = toPreviewInstance(card);

              return (
                <div
                  key={card.templateId}
                  className={`hs-wall-tile ${notOwned ? 'is-unowned' : ''} ${
                    atMax ? 'is-maxed' : ''
                  }`}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setInspectedCardId(card.templateId);
                  }}
                >
                  <div
                    className="hs-tile-card-slot"
                    onClick={() => handleTileClick(card)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTileClick(card);
                      }
                    }}
                    title={getLocalizedCardHint(card, locale)}
                  >
                    <PhysicalCard
                      card={previewInst}
                      playable={!notOwned}
                      showTooltip={false}
                      className="hs-wall-phys-card"
                    />
                  </div>

                  <button
                    className="hs-inspect-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectedCardId(card.templateId);
                    }}
                    title={t('deckBuilder.inspectTitle')}
                    aria-label={t('deckBuilder.inspectTitle')}
                  >
                    <Wrench size={12} />
                  </button>

                  <div className="hs-tile-caption">
                    <span className={`hs-rarity-dot ${rarityCls}`} />
                    <span className="hs-caption-text">
                      {notOwned
                        ? t('deckBuilder.notOwnedShort')
                        : t('deckBuilder.ownedShort', {
                            count: Math.min(owned, GAME_CONFIG.MAX_COPIES_PER_CARD),
                          })}
                    </span>
                    {copies > 0 && (
                      <span className="hs-in-deck-pill">×{copies}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
              {localizeDeckSlotName(s.name, locale)}
            </button>
          ))}
        </div>

        <div className="db-count-header">
          <span className="db-count-label">{t('deckBuilder.currentDeck')}</span>
          <span
            className={`db-count-badge ${
              deckCards.length === GAME_CONFIG.DECK_SIZE ? 'full' : 'incomplete'
            }`}
          >
            {deckCards.length} / {GAME_CONFIG.DECK_SIZE}
          </span>
        </div>

        {/* Active Archetypes Summary (max 2) + Compact Set Progress */}
        <div className="db-dominant-arch db-arch-summary-box">
          <div className="db-dom-line">
            {t('archetypes.activeSummaryTitle', {
              cur: archEval.activeIds.length,
              max: MAX_ACTIVE_ARCHETYPES,
            })}
          </div>
          {archEval.activeIds.length === 0 ? (
            <div className="db-dom-hint">{t('archetypes.activeSummaryEmpty')}</div>
          ) : (
            <div className="db-active-arch-list">
              {archEval.activeIds.map((aid) => {
                const def = ARCHETYPE_MAP[aid];
                return (
                  <div
                    key={aid}
                    className={`db-active-arch-pill arch-${aid}`}
                    title={t(`archetypes.${aid}_bonus`)}
                  >
                    {def.icon} {t(`archetypes.${aid}`)} (5/5)
                  </div>
                );
              })}
            </div>
          )}
          <div className="db-arch-mini-grid">
            {archEval.entries.map((entry) => (
              <button
                key={entry.def.id}
                className={`db-arch-mini-chip ${
                  entry.isActive ? 'is-active' : entry.isComplete ? 'is-complete' : ''
                }`}
                onClick={() => setArchetypeFilter(entry.def.id)}
                title={t(`archetypes.${entry.def.id}_bonus`)}
              >
                <span>{entry.def.icon}</span>
                <span className="mini-chip-count">{entry.count}/5</span>
              </button>
            ))}
          </div>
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
            title={t('deckBuilder.applyRecTitle')}
          >
            {t('deckBuilder.applyRec')}
          </button>
          <button
            className="cr-btn db-clear-btn"
            onClick={onClearDeck}
            title={t('deckBuilder.clearTitle')}
          >
            <Trash2 size={13} /> {t('deckBuilder.clearBtn')}
          </button>
        </div>

        <div className="db-deck-list">
          {groupedDeck.length === 0 ? (
            <div className="db-empty-hint">{t('deckBuilder.emptyHint')}</div>
          ) : (
            groupedDeck.map(({ card, count }) => (
              <div key={card.templateId} className="db-deck-entry">
                <span className="db-entry-cost">{card.cost}</span>
                <span className="db-entry-name">
                  {getLocalizedCardName(card, locale)}
                </span>
                <span className="db-entry-qty">×{count}</span>
                <button
                  className="cr-btn db-minus-btn"
                  onClick={() => onRemoveCard(card.templateId)}
                  title={t('deckBuilder.removeOneTitle')}
                >
                  <Minus size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Hearthstone-style Single Card Inspect / Craft / Disenchant Modal */}
      {inspectedCard && (() => {
        const rarityTier = getCardTierRarity(inspectedCard.templateId);
        const rarityCls = `tier-${rarityTier.toLowerCase()}`;
        const owned = getOwnedCount(collection, inspectedCard.templateId);
        const copies = countCopies(deckCards, inspectedCard.templateId);
        const maxAllowed = Math.min(owned, GAME_CONFIG.MAX_COPIES_PER_CARD);
        const craftCost = getCraftCost(inspectedCard.templateId);
        const disenchantVal = getDisenchantValue(inspectedCard.templateId);
        const canCraft = collection.shards >= craftCost;
        const canAdd =
          owned > 0 &&
          canAddCardToDeck(
            deckCards,
            inspectedCard.templateId,
            unlockedStage,
            shopUnlockedCardIds,
            collection.ownedCounts
          );
        const kb = getLocalizedKnowledge(inspectedCard.templateId, locale);
        const tierBadge =
          inspectedCard.kind === 'MINION'
            ? getArchTierBadge(inspectedCard.templateId)
            : null;

        return (
          <div
            className="modal-backdrop hs-inspect-backdrop"
            onClick={() => setInspectedCardId(null)}
          >
            <div
              className={`hs-inspect-modal ${rarityCls}`}
              role="dialog"
              aria-label={getLocalizedCardName(inspectedCard, locale)}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="cr-btn icon-btn hs-inspect-close"
                onClick={() => setInspectedCardId(null)}
                aria-label={t('common.close')}
              >
                <X size={16} />
              </button>

              <div className="hs-inspect-card-stage">
                <div className={`hs-inspect-card-zoom ${owned === 0 ? 'is-unowned' : ''}`}>
                  <PhysicalCard
                    card={toPreviewInstance(inspectedCard)}
                    playable={owned > 0}
                    showTooltip={false}
                  />
                </div>
              </div>

              <div className="hs-inspect-details">
                <div className="hs-inspect-head">
                  <h3 className="cr-title hs-inspect-name">
                    {getLocalizedCardName(inspectedCard, locale)}
                  </h3>
                  <span className={`db-rarity-badge ${rarityCls}`}>
                    {t(`rarity.${rarityTier}`)}
                  </span>
                </div>

                <div className="hs-inspect-meta-row">
                  <span className="hs-meta-chip">
                    {t(`categories.${inspectedCard.category}`)}
                  </span>
                  {tierBadge && (
                    <span className="intel-tier-chip">
                      {t(`tiers.${tierBadge.tier}`)}
                    </span>
                  )}
                  {getArchetypesForCard(inspectedCard.templateId).map((aid) => (
                    <span
                      key={aid}
                      className={`intel-arch-chip arch-${aid}`}
                      title={t(`archetypes.${aid}_bonus`)}
                    >
                      {ARCHETYPE_MAP[aid].icon} {t(`archetypes.${aid}`)}
                    </span>
                  ))}
                  {(inspectedCard.solvesTags ?? getCardSolvesTags(inspectedCard.templateId)).map((tag) => (
                    <ProblemTagBadge
                      key={tag}
                      tag={tag}
                      mode="solve"
                      reason={
                        inspectedCard.solvesReason
                          ? locale === 'zh-TW'
                            ? inspectedCard.solvesReason.zhTW
                            : inspectedCard.solvesReason.en
                          : undefined
                      }
                    />
                  ))}
                  <span className="hs-meta-chip owned-chip">
                    {t('deckBuilder.ownedCountLabel', { count: owned })}
                  </span>
                  <span className="hs-meta-chip deck-chip">
                    {t('deckBuilder.inDeckLabel', {
                      cur: copies,
                      max: Math.max(0, maxAllowed),
                    })}
                  </span>
                </div>

                <div className="hs-inspect-hint">
                  {getLocalizedCardHint(inspectedCard, locale)}
                </div>

                <div className="hs-inspect-kb">
                  <div className="kb-line">
                    <span className="kb-tag pain">{t('deckBuilder.kbPain')}</span>
                    <span>{kb.painPoint}</span>
                  </div>
                  <div className="kb-line">
                    <span className="kb-tag cost">{t('deckBuilder.kbCost')}</span>
                    <span>{kb.tradeOff}</span>
                  </div>
                  <div className="kb-line">
                    <span className="kb-tag real">{t('deckBuilder.kbReal')}</span>
                    <span>{kb.realWorld}</span>
                  </div>
                </div>

                <div className="hs-inspect-shards-bar">
                  <span className="db-shards-balance">
                    ◆ {t('shards.balanceLabel', { count: collection.shards.toLocaleString() })}
                  </span>
                </div>

                <div className="hs-inspect-actions">
                  <button
                    className="cr-btn hs-btn-craft"
                    disabled={!canCraft}
                    onClick={() => onCraftCard(inspectedCard.templateId)}
                  >
                    <Sparkles size={14} />
                    <span>{t('deckBuilder.craftAction', { cost: craftCost })}</span>
                  </button>
                  <button
                    className="cr-btn hs-btn-dust"
                    disabled={owned === 0}
                    onClick={() => onDisenchantCard(inspectedCard.templateId)}
                  >
                    <span>
                      {t('deckBuilder.disenchantAction', { gain: disenchantVal })}
                    </span>
                  </button>
                  <button
                    className="cr-btn hs-btn-add"
                    disabled={!canAdd}
                    onClick={() => handleTileClick(inspectedCard)}
                  >
                    <Plus size={14} />
                    <span>{t('deckBuilder.addBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
