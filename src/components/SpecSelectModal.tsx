import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Scale, Swords } from 'lucide-react';
import { getLocalizedSpecDecision } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { StageNumber } from '../types/game';

interface Props {
  stage: StageNumber;
  onChoose: (optionId: string) => void;
}

export const SpecSelectModal: React.FC<Props> = ({ stage, onChoose }) => {
  const { locale, t } = useI18n();
  const decision = getLocalizedSpecDecision(stage, locale);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const pickedOpt = pickedId
    ? decision.options.find((o) => o.id === pickedId) ?? null
    : null;

  return (
    <div className="lobby-backdrop">
      <div className="spec-modal-card spec-modal-wide">
        <div className="spec-step-pill">
          <Scale size={14} /> {t('specModal.header')}
        </div>
        <h2 className="spec-prompt cr-title">{decision.prompt}</h2>
        {!pickedOpt ? (
          <>
            <p className="spec-blind-hint">{t('specModal.blindHint')}</p>
            <div className="spec-options-grid spec-options-three">
              {decision.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  className={`cr-btn spec-option-btn spec-blind-card spec-idx-${idx}`}
                  onClick={() => setPickedId(opt.id)}
                >
                  <div className="spec-opt-letter">{String.fromCharCode(65 + idx)}</div>
                  <div className="spec-opt-title">
                    <span>{opt.title}</span>
                  </div>
                  <div className="spec-opt-summary">{opt.decisionDesc}</div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div
            className={`spec-reveal-panel ${
              pickedOpt.isGood ? 'verdict-good' : 'verdict-trap'
            }`}
          >
            <div className="spec-verdict-banner">
              {pickedOpt.isGood ? (
                <CheckCircle2 size={22} color="#4ade80" />
              ) : (
                <AlertTriangle size={22} color="#f87171" />
              )}
              <span>
                {pickedOpt.isGood
                  ? t('specModal.goodVerdict')
                  : t('specModal.trapVerdict')}
              </span>
            </div>

            <div className="spec-reveal-choice-title">{pickedOpt.title}</div>

            <div className="spec-reveal-row">
              <span className="spec-reveal-tag">{t('specModal.effectLabel')}</span>
              <span className="spec-reveal-text">{pickedOpt.summary}</span>
            </div>

            <div className="spec-reveal-row lesson">
              <span className="spec-reveal-tag">{t('specModal.lessonLabel')}</span>
              <span className="spec-reveal-text">{pickedOpt.lesson}</span>
            </div>

            <button
              className="cr-btn lobby-battle-btn spec-enter-btn"
              onClick={() => onChoose(pickedOpt.id)}
            >
              <Swords size={18} />
              <span>{t('specModal.enterBattleBtn')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
