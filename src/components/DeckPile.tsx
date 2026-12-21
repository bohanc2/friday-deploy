import React from 'react';
import { AlertTriangle, Layers } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { GAME_CONFIG } from '../types/game';

interface Props {
  owner: 'PLAYER' | 'BOSS';
  count: number;
  fatigueCount: number;
  pileRef?: (el: HTMLDivElement | null) => void;
}

export const DeckPile: React.FC<Props> = ({
  owner,
  count,
  fatigueCount,
  pileRef,
}) => {
  const { t } = useI18n();
  const isEmpty = count <= 0;
  // Visible 3D thickness layers shrink as deck empties (0..5 layers)
  const layers = isEmpty ? 0 : Math.min(5, Math.max(1, Math.ceil(count / 2)));
  const nextFatigue = (fatigueCount + 1) * GAME_CONFIG.FATIGUE_STEP_DAMAGE;

  return (
    <div
      ref={pileRef}
      className={`deck-pile ${owner === 'BOSS' ? 'deck-boss' : 'deck-player'} ${
        isEmpty ? 'deck-pile-empty' : ''
      }`}
      title={
        isEmpty
          ? t('deckPile.fatigueNext', { dmg: nextFatigue })
          : `${owner === 'BOSS' ? t('deckPile.bossLabel') : t('deckPile.playerLabel')}: ${count}`
      }
    >
      {isEmpty ? (
        <div className="deck-empty-frame">
          <AlertTriangle size={16} color="#fef08a" />
          <span className="deck-empty-text">{t('deckPile.empty')}</span>
          <span className="deck-fatigue-next">-{nextFatigue}</span>
        </div>
      ) : (
        <div className="deck-stack-visual">
          {Array.from({ length: layers }).map((_, i) => (
            <div
              key={i}
              className="deck-stack-layer"
              style={{
                transform: `translateY(${-i * 3}px)`,
                zIndex: i + 1,
              }}
            />
          ))}
          <div
            className="deck-stack-top"
            style={{
              transform: `translateY(${-layers * 3}px)`,
              zIndex: layers + 2,
            }}
          >
            <Layers size={13} opacity={0.85} />
            <span className="deck-count-num arena-num">{count}</span>
          </div>
        </div>
      )}
    </div>
  );
};
