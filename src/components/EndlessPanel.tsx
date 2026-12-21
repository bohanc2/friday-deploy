import React from 'react';
import { Rocket, Trophy, Zap } from 'lucide-react';
import { ENDLESS_STARTER_DECK, RELIC_CATALOG } from '../data/endless';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { getLocalizedRelic } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { EndlessProgress } from '../utils/endlessProgress';

interface Props {
  progress: EndlessProgress;
  onStartEndless: () => void;
}

export const EndlessPanel: React.FC<Props> = ({ progress, onStartEndless }) => {
  const { locale, t } = useI18n();
  const starterSummary = Array.from(
    ENDLESS_STARTER_DECK.reduce((acc, id) => {
      acc.set(id, (acc.get(id) ?? 0) + 1);
      return acc;
    }, new Map<string, number>()).entries()
  );

  return (
    <div className="endless-lobby-card">
      <div className="endless-hero-badge">🚀 {t('endless.title')}</div>
      <h2 className="endless-title cr-title">{t('endless.title')}</h2>
      <p className="endless-desc">{t('endless.subtitle')}</p>

      <div className="endless-records-row">
        <div className="endless-record-pill">
          <Trophy size={16} color="#fef08a" />
          <span>{t('endless.bestWave', { wave: progress.bestWave })}</span>
        </div>
        <div className="endless-record-pill">
          <Zap size={16} color="#38bdf8" />
          <span>{t('endless.bestAvail', { avail: progress.bestAvailability })}</span>
        </div>
      </div>

      <div className="endless-starter-box">
        <div className="endless-sub-label">Starter 10</div>
        <div className="endless-starter-chips">
          {starterSummary.map(([id, qty]) => (
            <span key={id} className="starter-chip">
              {PLAYER_CARD_CATALOG[id]?.name ?? id} ×{qty}
            </span>
          ))}
        </div>
      </div>

      <div className="endless-relic-preview">
        {Object.values(RELIC_CATALOG).slice(0, 4).map((raw) => {
          const r = getLocalizedRelic(raw, locale);
          return (
            <span key={r.id} className="relic-mini-tag" title={r.description}>
              {r.emoji} {r.name}
            </span>
          );
        })}
      </div>

      <button className="cr-btn endless-start-btn" onClick={onStartEndless}>
        <Rocket size={21} />
        <span>{t('endless.startBtn')}</span>
      </button>
    </div>
  );
};
