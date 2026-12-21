import React from 'react';
import { Sparkles } from 'lucide-react';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { RELIC_CATALOG } from '../data/endless';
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
  const pickingRelic = run.cardPicked && !run.relicPicked && run.rewardRelics.length > 0;
  const healedPreview = Math.min(maxSla, slaAfterWave + 25);

  return (
    <div className="modal-backdrop">
      <div className="reward-modal-card" role="dialog" aria-label="波次獎勵選擇">
        <div className="reward-wave-pill">
          ✅ Wave {run.wave} 通關！可用性晉升至 {run.availabilityLabel}
        </div>

        {!pickingRelic ? (
          <>
            <h2 className="reward-title cr-title">
              <Sparkles size={20} color="#fde047" /> 選擇 1 張進階卡牌加入牌庫
            </h2>
            <p className="reward-subtitle">
              目前牌庫 {run.runDeckIds.length} 張（無上限） · 下波 SLA 回復至 {healedPreview}/{maxSla}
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
                    <div className="reward-card-hint">{def.shortHint}</div>
                    <span className="cr-btn reward-pick-pill">選擇此卡</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h2 className="reward-title cr-title">
              🏺 偶數波獎勵：選擇 1 個架構遺物
            </h2>
            <p className="reward-subtitle">永久生效至本局結束！</p>
            <div className="reward-relics-row">
              {run.rewardRelics.map((rid) => {
                const relic = RELIC_CATALOG[rid];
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
