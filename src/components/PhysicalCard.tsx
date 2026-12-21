import React from 'react';
import { Shield, Sparkles, Swords } from 'lucide-react';
import { CardInstance } from '../types/game';
import { getArchTierBadge } from '../engine/architectureChain';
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
  const rarity = getCardRarityClass(card);
  const tierBadge =
    card.faction === 'PLAYER' && card.kind === 'MINION'
      ? getArchTierBadge(card.templateId)
      : null;

  return (
    <div
      style={style}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`phys-card ${rarity} ${playable ? 'playable' : 'unplayable'} ${
        isHovered ? 'hovered' : ''
      } ${className}`}
    >
      {showTooltip && <div className="phys-tooltip">{card.shortHint}</div>}

      {/* Top-Left 3D Gold Budget Coin Cost Badge */}
      <div className="budget-coin-gem">
        <span className="budget-coin-text">{card.cost}</span>
      </div>

      {/* Top-Right Architecture Chain Tier Badge (Node cards only) */}
      {tierBadge && (
        <div className="card-tier-badge" title="架構鏈層級（由左至右遞增串接）">
          {tierBadge.label}
        </div>
      )}

      {/* Top Name Banner */}
      <div className="phys-name">{card.name}</div>

      {/* Center 50% Cartoon Artwork */}
      <div className="phys-art-slot">
        <CardArt card={card} size={34} />
        {card.kind === 'SPELL' && (
          <div className="phys-spell-badge">
            <Sparkles size={11} /> 策略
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
