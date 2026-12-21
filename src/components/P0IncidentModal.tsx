import React from 'react';
import { FileText, RotateCcw } from 'lucide-react';
import {
  localizeCombatText,
  localizeDynamicBoss,
  localizeEntityName,
  localizePlayerName,
} from '../i18n/combatText';
import { useI18n } from '../i18n/useI18n';
import { GameState } from '../types/game';

interface Props {
  state: GameState;
  playerName: string;
  trophyLost: number;
  onReturnMap: () => void;
  onRetry: () => void;
}

export const P0IncidentModal: React.FC<Props> = ({
  state,
  playerName,
  trophyLost,
  onReturnMap,
  onRetry,
}) => {
  const { locale, t } = useI18n();
  const bossName = localizeDynamicBoss({
    boss: state.boss,
    mode: state.mode,
    stage: state.stage,
    locale,
    wave: state.endlessRun?.wave,
    availabilityLabel: state.endlessRun?.availabilityLabel,
    dailyDateStr: state.dailyChallenge?.dateStr,
    dailyModifier: state.dailyChallenge?.modifier,
  }).name;
  const displayEngineer = localizePlayerName(playerName, locale);

  const lastLossLog = [...state.battleLog]
    .reverse()
    .find(
      (e) =>
        e.resultText.includes('SLA -') ||
        e.actionType === 'FATIGUE' ||
        e.resultText.includes('穿透')
    );

  const cause = lastLossLog
    ? lastLossLog.actionType === 'FATIGUE'
      ? t('p0Modal.causeFatigue', {
          text: localizeCombatText(lastLossLog.resultText, locale),
        })
      : t('p0Modal.causeUnit', {
          source: localizeEntityName(
            lastLossLog.sourceName,
            lastLossLog.sourceTemplateId,
            locale
          ),
          text: localizeCombatText(lastLossLog.resultText, locale),
        })
    : t('p0Modal.causeDefault', { boss: bossName });

  return (
    <div className="modal-backdrop">
      <div className="p0-report-card" role="dialog" aria-label={t('p0Modal.title')}>
        <div className="p0-stamp" aria-hidden="true">
          APPROVED
        </div>

        <div className="p0-header-bar">
          <FileText size={20} color="#991b1b" />
          <div>
            <div className="p0-doc-code">{t('p0Modal.docCode')}</div>
            <h2 className="p0-title">{t('p0Modal.title')}</h2>
          </div>
        </div>

        <div className="p0-meta-grid">
          <div className="p0-meta-cell">
            <span className="p0-label">{t('p0Modal.stageLabel')}</span>
            <span className="p0-val">
              Stage {state.stage} · {state.boss.chapter}
            </span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">{t('p0Modal.clauseLabel')}</span>
            <span className="p0-val p0-red">{t('p0Modal.clauseValue')}</span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">{t('p0Modal.uptimeLabel')}</span>
            <span className="p0-val">
              {t('p0Modal.uptimeValue', { turn: state.turn })}
            </span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">{t('p0Modal.penaltyLabel')}</span>
            <span className="p0-val p0-red">
              {trophyLost < 0
                ? t('p0Modal.penaltyValue', { lost: trophyLost })
                : t('p0Modal.penaltyFloor')}
            </span>
          </div>
        </div>

        <div className="p0-cause-box">
          <div className="p0-cause-label">{t('p0Modal.rcaLabel')}</div>
          <div className="p0-cause-text">{cause}</div>
        </div>

        <div className="p0-sign-note">
          {t('p0Modal.signNote', { name: displayEngineer })}
        </div>

        <div className="review-actions">
          <button className="cr-btn restart-btn" onClick={onReturnMap}>
            {t('p0Modal.backBtn')}
          </button>
          <button className="cr-btn p0-retry-btn" onClick={onRetry}>
            <RotateCcw size={15} /> {t('p0Modal.retryBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
