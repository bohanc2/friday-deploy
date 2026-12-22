import React, { useMemo, useState } from 'react';
import { PackageOpen, Sparkles, X } from 'lucide-react';
import { sfx } from '../audio/sfx';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { GachaPullItem, GachaPullResult } from '../engine/gacha';
import { getLocalizedCardName } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { CARD_TIER_RARITY_META, CardTierRarity, GAME_CONFIG } from '../types/game';
import { PlayerCollection } from '../utils/collection';
import { CardArt } from './CardArt';

interface Props {
  bonusBalance: number;
  collection: PlayerCollection;
  onPull: (count: 1 | 10) => GachaPullResult | null;
  onClose: () => void;
}

const RARITY_COLOR_CLASS: Record<CardTierRarity, string> = {
  BASIC: 'tier-basic',
  PLUS: 'tier-plus',
  PRIME: 'tier-prime',
  APEX: 'tier-apex',
};

export const GachaModal: React.FC<Props> = ({
  bonusBalance,
  collection,
  onPull,
  onClose,
}) => {
  const { locale, t } = useI18n();
  const [lastResult, setLastResult] = useState<GachaPullResult | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>([]);

  const handleDoPull = (count: 1 | 10) => {
    const res = onPull(count);
    if (!res) return;
    if (res.highestRarity === 'APEX') sfx.playAchievement();
    else if (res.highestRarity === 'PRIME') sfx.playCombo();
    else sfx.playCardReveal();
    setLastResult(res);
    setRevealed(res.items.map(() => false));
  };

  const revealAll = () => {
    if (!lastResult) return;
    sfx.playDeploy();
    setRevealed(lastResult.items.map(() => true));
  };

  const revealOne = (idx: number) => {
    if (revealed[idx]) return;
    sfx.playCardReveal();
    setRevealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const allRevealed = useMemo(
    () => Boolean(lastResult && revealed.length > 0 && revealed.every(Boolean)),
    [lastResult, revealed]
  );

  const glowClass = lastResult
    ? `pack-glow-${lastResult.highestRarity.toLowerCase()}`
    : '';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`gacha-modal-card ${glowClass}`}
        role="dialog"
        aria-label={t('gacha.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gacha-header">
          <div className="gacha-title-wrap">
            <PackageOpen size={22} color="#fbbf24" />
            <h2 className="cr-title gacha-title">{t('gacha.title')}</h2>
          </div>
          <div className="gacha-stats-row">
            <span className="gacha-stat-pill bonus-pill">
              ${bonusBalance.toLocaleString()}
            </span>
            <span className="gacha-stat-pill shard-pill">
              ◆ {collection.shards.toLocaleString()}
            </span>
            <span className="gacha-stat-pill pity-pill">
              {t('gacha.pityLabel', {
                cur: collection.pityCount,
                max: GAME_CONFIG.GACHA_APEX_PITY,
              })}
            </span>
          </div>
          <button
            className="cr-btn icon-btn"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="gacha-rates-strip">
          <span className="rate-chip tier-basic">BASIC 85%</span>
          <span className="rate-chip tier-plus">PLUS 10%</span>
          <span className="rate-chip tier-prime">PRIME 4.5%</span>
          <span className="rate-chip tier-apex">APEX 0.5%</span>
          <span className="rate-guarantee-note">{t('gacha.guaranteeNote')}</span>
        </div>

        <div className="gacha-stage-area">
          {!lastResult ? (
            <div className="gacha-empty-stage">
              <Sparkles size={40} color="#fde047" />
              <div className="gacha-empty-title">{t('gacha.readyTitle')}</div>
              <div className="gacha-empty-sub">{t('gacha.readySub')}</div>
            </div>
          ) : (
            <>
              <div
                className={`gacha-cards-grid ${
                  lastResult.items.length === 1 ? 'single-pull' : ''
                }`}
              >
                {lastResult.items.map((item: GachaPullItem, idx: number) => {
                  const isOpen = revealed[idx];
                  const def = PLAYER_CARD_CATALOG[item.templateId];
                  const meta = CARD_TIER_RARITY_META[item.rarity];
                  const cls = RARITY_COLOR_CLASS[item.rarity];
                  return (
                    <button
                      key={`${item.templateId}_${idx}`}
                      className={`gacha-flip-slot ${isOpen ? 'is-open' : 'is-closed'} ${cls}`}
                      onClick={() => revealOne(idx)}
                      style={{ '--rarity-color': meta.color } as React.CSSProperties}
                    >
                      {!isOpen ? (
                        <div className="gacha-card-back">
                          <PackageOpen size={24} />
                          <span>{t('gacha.clickToFlip')}</span>
                        </div>
                      ) : (
                        <div className={`gacha-card-front ${cls}`}>
                          {item.isNew && <span className="gacha-new-tag">NEW</span>}
                          <span className={`gacha-rarity-tag ${cls}`}>{item.rarity}</span>
                          <div className="gacha-art-wrap">
                            <CardArt card={def} size={28} />
                          </div>
                          <div className="gacha-card-name">
                            {getLocalizedCardName(def, locale)}
                          </div>
                          <div className="gacha-card-cost">${def.cost}</div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {!allRevealed && (
                <button className="cr-btn gacha-reveal-all-btn" onClick={revealAll}>
                  <Sparkles size={15} /> {t('gacha.revealAllBtn')}
                </button>
              )}
            </>
          )}
        </div>

        <div className="gacha-actions-row">
          <button
            className="cr-btn gacha-pull-btn pull-one"
            disabled={bonusBalance < GAME_CONFIG.GACHA_SINGLE_COST}
            onClick={() => handleDoPull(1)}
          >
            {t('gacha.pullOneBtn', { cost: GAME_CONFIG.GACHA_SINGLE_COST })}
          </button>
          <button
            className="cr-btn gacha-pull-btn pull-ten"
            disabled={bonusBalance < GAME_CONFIG.GACHA_TEN_COST}
            onClick={() => handleDoPull(10)}
          >
            <Sparkles size={16} />
            {t('gacha.pullTenBtn', { cost: GAME_CONFIG.GACHA_TEN_COST })}
          </button>
        </div>
      </div>
    </div>
  );
};
