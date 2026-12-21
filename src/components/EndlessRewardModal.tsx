import React from 'react';
import { Sparkles } from 'lucide-react';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { RELIC_CATALOG } from '../data/endless';
import { getLocalizedCardHint, getLocalizedRelic } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { EndlessRunState, RelicId } from '../types/game';
import { PhysicalCard } from './PhysicalCard';

interface Props {
  run: EndlessRunState;
  slaAfterWave: number;
  maxSla: number;
  onPickCard: (templateId: string) => void;
  onPickRelic: (relicId: RelicId) => void;
}

export const EndlessRewardModal: React.FC<Props> = ({
  run,
  slaAfterWave,
  maxSla,
  onPickCard,
  onPickRelic,
}) => {
  const { locale, t } = useI18n();
  const pickingRelic = run.cardPicked && !run.relicPicked && run.rewardRelics.length > 0;
  const healedPreview = Math.min(maxSla, slaAfterWave + 15);

  return (
    <div className="modal-backdrop">
      <div className="reward-modal-card" role="dialog" aria-label={t('endless.rewardTitle', { wave: run.wave })}>
        <div className="reward-wave-pill">
          ✅ {t('endless.rewardTitle', { wave: run.wave })} · {run.availabilityLabel}
        </div>

        {!pickingRelic ? (
          <>
            <h2 className="reward-title cr-title">
              <Sparkles size={20} color="#fde047" /> {t('endless.pickCard')}
            </h2>
            <p className="reward-subtitle">
              {run.runDeckIds.length} cards · SLA → {healedPreview}/{maxSla}
            </p>
            <div className="reward-cards-row">
              {run.rewardCards.map((tplId) => {
                const def = PLAYER_CARD_CATALOG[tplId];
                if (!def) return null;
                return (
                  <button
                    key={tplId}
                    className="reward-card-choice"
                    onClick={() => onPickCard(tplId)}
                  >
                    <PhysicalCard
                      card={{ ...def, instanceId: `rew_${tplId}` }}
                      playable
                      showTooltip={false}
                    />
                    <div className="reward-card-hint">
                      {getLocalizedCardHint(def, locale)}
                    </div>
                    <span className="cr-btn reward-pick-pill">{t('endless.pickCard')}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h2 className="reward-title cr-title">
              🏺 {t('endless.pickRelic')}
            </h2>
            <div className="reward-relics-row">
              {run.rewardRelics.map((rid) => {
                const relic = getLocalizedRelic(RELIC_CATALOG[rid], locale);
                return (
                  <button
                    key={rid}
                    className="cr-btn reward-relic-card"
                    onClick={() => onPickRelic(rid)}
                  >
                    <div className="relic-big-emoji">{relic.emoji}</div>
                    <div className="relic-name">{relic.name}</div>
                    <div className="relic-desc">{relic.description}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
