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
import {
  PlayerCollection,
  getCraftCost,
  getDisenchantValue,
  getOwnedCount,
  previewExcessDisenchant,
} from '../utils/collection';
import { CardArt } from './CardArt';
import { KeywordBadge } from './KeywordBadge';

const CATEGORY_IDS: Array<'ALL' | CardCategory> = [
  'ALL',
  'CACHE',
  'DATABASE',
  'TRAFFIC',
  'ASYNC',
  'ALGO',
  'DISTRIBUTED',
];

const ARCHETYPE_IDS: Array<'ALL' | DeckArchetype> = [
  'ALL',
  'ZERO_DB',
  'EVENT_DRIVEN',
  'RESILIENCE',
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
}) => {
  const { locale, t } = useI18n();
  const [category, setCategory] = useState<'ALL' | CardCategory>('ALL');
  const [archetypeFilter, setArchetypeFilter] = useState<'ALL' | DeckArchetype>('ALL');
  const [viewBossIntel, setViewBossIntel] = useState(false);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const excessPreview = useMemo(
    () => previewExcessDisenchant(collection),
    [collection]
  );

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
      getLocalizedSynergies(locale).filter((syn) =>
        syn.requiredTemplates.every((tpl) => deckCards.includes(tpl))
      ),
    [deckCards, locale]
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
          <div className="db-arch-tabs">
            {ARCHETYPE_IDS.map((aid) => (
              <button
                key={aid}
                className={`cr-btn db-arch-tab ${
                  archetypeFilter === aid ? `arch-active arch-${aid}` : 'tab-idle'
                }`}
                onClick={() => setArchetypeFilter(aid)}
              >
                {aid === 'ALL'
                  ? t('archetypes.ALL')
                  : `${DECK_ARCHETYPE_META[aid].icon} ${t(`archetypes.${aid}`)}`}
              </button>
            ))}
          </div>
        )}

        {!viewBossIntel && (
          <div className="db-shards-toolbar">
            <span className="db-shards-balance">
              ◆ {t('shards.balanceLabel', { count: collection.shards.toLocaleString() })}
            </span>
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

        <div className="db-collection-grid">
          {viewBossIntel
            ? groupedBoss.map(({ card, count }) => {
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
              })
            : filteredCollection.map((card) => {
                const rarityTier = getCardTierRarity(card.templateId);
                const rarityCls = `tier-${rarityTier.toLowerCase()}`;
                const owned = getOwnedCount(collection, card.templateId);
                const notOwned = owned === 0;
                const craftCost = getCraftCost(card.templateId);
                const disenchantVal = getDisenchantValue(card.templateId);
                const canCraft = collection.shards >= craftCost;
                const copies = countCopies(deckCards, card.templateId);
                const maxAllowed = Math.min(owned, GAME_CONFIG.MAX_COPIES_PER_CARD);
                const addable =
                  !notOwned &&
                  canAddCardToDeck(
                    deckCards,
                    card.templateId,
                    unlockedStage,
                    shopUnlockedCardIds,
                    collection.ownedCounts
                  );
                const isFlipped = Boolean(flippedIds[card.templateId]);
                const kb = getLocalizedKnowledge(card.templateId, locale);

                return (
                  <div
                    key={card.templateId}
                    className={`db-card-item db-rarity-item ${rarityCls} ${
                      notOwned ? 'is-locked' : ''
                    }`}
                  >
                    <div
                      className={`flip-card-scene ${isFlipped ? 'is-flipped' : ''}`}
                      onClick={() => toggleFlip(card.templateId)}
                      title={t('deckBuilder.clickToFlip')}
                    >
                      <div className="flip-card-inner">
                        <div className="flip-face flip-front intel-card-row">
                          <div className={`intel-art-thumb ${rarityCls}`}>
                            <CardArt card={card} size={22} />
                          </div>
                          <div className="intel-card-info">
                            <div className="intel-card-head">
                              <span className="intel-card-name">
                                {getLocalizedCardName(card, locale)}
                              </span>
                              <span className={`db-rarity-badge ${rarityCls}`}>
                                {t(`rarity.${rarityTier}`)}
                              </span>
                              {card.kind === 'MINION' && (() => {
                                const tb = getArchTierBadge(card.templateId);
                                return tb ? (
                                  <span className="intel-tier-chip">
                                    {t(`tiers.${tb.tier}`)}
                                  </span>
                                ) : null;
                              })()}
                              {card.archetype && (
                                <span
                                  className={`intel-arch-chip arch-${card.archetype}`}
                                  title={t(`archetypes.${card.archetype}_bonus`)}
                                >
                                  {DECK_ARCHETYPE_META[card.archetype].icon}{' '}
                                  {t(`archetypes.${card.archetype}`)}
                                </span>
                              )}
                              {notOwned ? (
                                <span className="db-lock-chip">
                                  <Lock size={10} /> {t('shards.notOwnedChip')}
                                </span>
                              ) : (
                                <span className="intel-copy-count">
                                  {t('shards.ownedLabel', { count: owned })} · {copies}/{maxAllowed}
                                </span>
                              )}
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

                    <div className="db-card-btn-col">
                      <button
                        className={`cr-btn db-add-btn ${addable ? 'add-ok' : 'add-max'}`}
                        disabled={!addable}
                        onClick={() => onAddCard(card.templateId)}
                        title={
                          notOwned
                            ? t('shards.notOwnedChip')
                            : deckCards.length >= GAME_CONFIG.DECK_SIZE
                              ? t('deckBuilder.addFullDeckTitle')
                              : copies >= maxAllowed
                                ? t('deckBuilder.addMaxCopiesTitle')
                                : t('deckBuilder.addTitle')
                        }
                      >
                        {notOwned ? <Lock size={13} /> : <Plus size={14} />}
                        <span>
                          {notOwned
                            ? t('shards.notOwnedChip')
                            : copies >= maxAllowed
                              ? t('deckBuilder.addFull')
                              : t('deckBuilder.addBtn')}
                        </span>
                      </button>

                      <div className="db-shard-btn-row">
                        <button
                          className="cr-btn db-mini-shard-btn craft"
                          disabled={!canCraft}
                          onClick={() => onCraftCard(card.templateId)}
                          title={`${t('shards.craftBtn', { cost: craftCost })} ◆`}
                        >
                          +{t('shards.craftBtn', { cost: craftCost })}
                        </button>
                        {owned > 0 && (
                          <button
                            className="cr-btn db-mini-shard-btn dust"
                            onClick={() => onDisenchantCard(card.templateId)}
                            title={`${t('shards.disenchantBtn', { gain: disenchantVal })} ◆`}
                          >
                            {t('shards.disenchantBtn', { gain: disenchantVal })}
                          </button>
                        )}
                      </div>
                    </div>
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

        {/* Dominant Archetype Summary */}
        <div
          className={`db-dominant-arch ${
            dominantArchetype ? `arch-${dominantArchetype.meta.id}` : ''
          }`}
        >
          {dominantArchetype ? (
            <>
              <div className="db-dom-line">
                {t('archetypes.dominantLabel', {
                  icon: dominantArchetype.meta.icon,
                  name: t(`archetypes.${dominantArchetype.meta.id}`),
                  count: dominantArchetype.count,
                })}
              </div>
              <div className="db-dom-hint">
                {t(`archetypes.${dominantArchetype.meta.id}_bonus`)}
              </div>
            </>
          ) : (
            <div className="db-dom-line">{t('archetypes.dominantEmpty')}</div>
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
    </div>
  );
};
