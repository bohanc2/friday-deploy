import React from 'react';
import { Shield, Sparkles, Swords } from 'lucide-react';
import { CardInstance } from '../types/game';
import { getArchTierBadge } from '../engine/architectureChain';
import { getCardTierRarity } from '../data/cards';
import { getLocalizedCardHint, getLocalizedCardName } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { CardArt } from './CardArt';
import { KeywordBadge } from './KeywordBadge';

export function getCardRarityClass(card: CardInstance): string {
  if (card.faction === 'BOSS' || card.rarity === 'BOSS') return 'rarity-boss';
  if (card.kind === 'SPELL' || card.rarity === 'PURPLE') return 'rarity-spell';
  if (card.rarity === 'GOLD') return 'rarity-gold';
  return 'rarity-blue';
}

interface Props {
  card: CardInstance;
  playable?: boolean;
  isHovered?: boolean;
  style?: React.CSSProperties;
  className?: string;
  showTooltip?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const PhysicalCard: React.FC<Props> = ({
  card,
  playable = true,
  isHovered = false,
  style,
  className = '',
  showTooltip = true,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { locale, t } = useI18n();
  const rarity = getCardRarityClass(card);
  const displayName = getLocalizedCardName(card, locale);
  const displayHint = getLocalizedCardHint(card, locale);
  const tierBadge =
    card.faction === 'PLAYER' && card.kind === 'MINION'
      ? getArchTierBadge(card.templateId)
      : null;
  const cardTierRarity =
    card.faction === 'PLAYER' ? getCardTierRarity(card.templateId) : null;
  const nameSizeClass =
    displayName.length >= 15 ? 'name-xs' : displayName.length >= 11 ? 'name-sm' : '';

  return (
    <div
      style={style}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`phys-card ${rarity} ${
        cardTierRarity ? `tier-frame-${cardTierRarity.toLowerCase()}` : ''
      } ${playable ? 'playable' : 'unplayable'} ${
        isHovered ? 'hovered' : ''
      } ${className}`}
    >
      {showTooltip && <div className="phys-tooltip">{displayHint}</div>}

      {/* Top-Left 3D Gold Budget Coin Cost Badge */}
      <div className="budget-coin-gem">
        <span className="budget-coin-text">{card.cost}</span>
      </div>

      {/* Top Name Banner — dedicated space, never overlaps coin or tier badge */}
      <div className={`phys-name ${nameSizeClass}`} title={displayName}>
        {displayName}
      </div>

      {/* Center 50% Cartoon Artwork + Corner Badges inside Art Frame */}
      <div className="phys-art-slot">
        <CardArt card={card} size={32} />
        {cardTierRarity && (
          <span
            className={`card-rarity-dot tier-${cardTierRarity.toLowerCase()}`}
            title={t(`rarity.${cardTierRarity}`)}
          >
            {cardTierRarity === 'APEX'
              ? '★'
              : cardTierRarity === 'PRIME'
                ? '◆'
                : cardTierRarity === 'PLUS'
                  ? '▲'
                  : '●'}
          </span>
        )}
        {tierBadge && (
          <div className="card-tier-badge">
            {t(`tiers.${tierBadge.tier}`)}
          </div>
        )}
        {card.kind === 'SPELL' && (
          <div className="phys-spell-badge">
            <Sparkles size={10} /> {t('common.strategy')}
          </div>
        )}
      </div>

      {/* Keyword Badge */}
      <div className="phys-badge-row">
        {card.keyword ? <KeywordBadge keyword={card.keyword} /> : <span className="phys-spacer" />}
      </div>

      {/* Bottom Corner ATK / DEF Badges */}
      {card.kind === 'MINION' ? (
        <div className="phys-stats">
          <div className="stat-gem atk-gem">
            <Swords size={12} strokeWidth={2.8} />
            <span>{card.atk}</span>
          </div>
          <div className="stat-gem def-gem">
            <Shield size={12} strokeWidth={2.8} />
            <span>{card.def}</span>
          </div>
        </div>
      ) : (
        <div className="phys-spell-footer">STRATEGY</div>
      )}
    </div>
  );
};
