import React from 'react';
import { Scale, Sparkles } from 'lucide-react';
import { STAGE_SPEC_DECISIONS } from '../data/learning';
import { StageNumber } from '../types/game';

interface Props {
  stage: StageNumber;
  onChoose: (optionId: string) => void;
}

export const SpecSelectModal: React.FC<Props> = ({ stage, onChoose }) => {
  const decision = STAGE_SPEC_DECISIONS[stage];

  return (
    <div className="lobby-backdrop">
      <div className="spec-modal-card">
        <div className="spec-step-pill">
          <Scale size={14} /> Step 1 · 需求澄清（二選一）
        </div>
        <h2 className="spec-prompt cr-title">{decision.prompt}</h2>

        <div className="spec-options-grid">
          {decision.options.map((opt, idx) => (
            <button
              key={opt.id}
              className={`cr-btn spec-option-btn ${
                idx === 0 ? 'spec-opt-a' : 'spec-opt-b'
              }`}
              onClick={() => onChoose(opt.id)}
            >
              <div className="spec-opt-title">
                <Sparkles size={16} />
                <span>{opt.title}</span>
              </div>
              <div className="spec-opt-badge">{opt.badgeLabel}</div>
              <div className="spec-opt-summary">{opt.summary}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
