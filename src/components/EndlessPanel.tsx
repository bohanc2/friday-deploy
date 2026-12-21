import React from 'react';
import { Rocket, Trophy, Zap } from 'lucide-react';
import { ENDLESS_STARTER_DECK, RELIC_CATALOG } from '../data/endless';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { EndlessProgress } from '../utils/endlessProgress';

interface Props {
  progress: EndlessProgress;
  onStartEndless: () => void;
}

export const EndlessPanel: React.FC<Props> = ({ progress, onStartEndless }) => {
  const starterSummary = Array.from(
    ENDLESS_STARTER_DECK.reduce((acc, id) => {
      acc.set(id, (acc.get(id) ?? 0) + 1);
      return acc;
    }, new Map<string, number>()).entries()
  );

  return (
    <div className="endless-lobby-card">
      <div className="endless-hero-badge">🚀 從 0 到 IPO · Endless On-Call</div>
      <h2 className="endless-title cr-title">無盡值班生存戰</h2>
      <p className="endless-desc">
        從 <strong>10 張陽春單機牌組</strong> 起步，每過一波晉升可用性等級、挑選 1 張進階架構卡，偶數波額外獲得 <strong>架構遺物（Relics）</strong>！
      </p>

      <div className="endless-records-row">
        <div className="endless-record-pill">
          <Trophy size={16} color="#fef08a" />
          <span>歷史最高：Wave {progress.bestWave}</span>
        </div>
        <div className="endless-record-pill">
          <Zap size={16} color="#38bdf8" />
          <span>最高可用性：{progress.bestAvailability}</span>
        </div>
      </div>

      <div className="endless-starter-box">
        <div className="endless-sub-label">初始 10 張單機牌組</div>
        <div className="endless-starter-chips">
          {starterSummary.map(([id, qty]) => (
            <span key={id} className="starter-chip">
              {PLAYER_CARD_CATALOG[id]?.name ?? id} ×{qty}
            </span>
          ))}
        </div>
      </div>

      <div className="endless-relic-preview">
        {Object.values(RELIC_CATALOG).slice(0, 4).map((r) => (
          <span key={r.id} className="relic-mini-tag" title={r.description}>
            {r.emoji} {r.name}
          </span>
        ))}
      </div>

      <button className="cr-btn endless-start-btn" onClick={onStartEndless}>
        <Rocket size={21} />
        <span>開始創業（Wave 1）</span>
      </button>
    </div>
  );
};
