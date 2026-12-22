import React, { useEffect, useState } from 'react';
import { ChevronRight, Sparkles, Trophy, X } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { TutorialPhase2Step } from '../utils/tutorial';

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 8;

function measureSelector(selector: string): RectBox | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  const x = Math.max(0, r.left - PAD);
  const y = Math.max(0, r.top - PAD);
  return {
    x,
    y,
    w: Math.min(window.innerWidth - x, r.width + PAD * 2),
    h: Math.min(window.innerHeight - y, r.height + PAD * 2),
  };
}

interface Phase2Props {
  step: TutorialPhase2Step;
  mandatory: boolean;
  isGachaOpen: boolean;
  onOpenGacha: () => void;
  onOpenIntel: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

export const Phase2TutorialOverlay: React.FC<Phase2Props> = ({
  step,
  mandatory,
  isGachaOpen,
  onOpenGacha,
  onOpenIntel,
  onComplete,
  onSkip,
}) => {
  const { t } = useI18n();
  const [deckSubStep, setDeckSubStep] = useState<0 | 1>(0);
  const [rect, setRect] = useState<RectBox | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    if (step !== 'DECK_GUIDE') setDeckSubStep(0);
  }, [step]);

  const targetSelector =
    step === 'PROMPT_GACHA'
      ? '.lobby-gacha-btn'
      : step === 'PROMPT_INTEL'
        ? '.lobby-intel-btn'
        : deckSubStep === 0
          ? '.hs-card-wall'
          : '.db-shards-toolbar';

  useEffect(() => {
    if (step === 'PROMPT_GACHA' && isGachaOpen) return;
    const refresh = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setRect(measureSelector(targetSelector));
    };
    refresh();
    const id = window.setTimeout(refresh, 140);
    window.addEventListener('resize', refresh);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('resize', refresh);
    };
  }, [step, targetSelector, isGachaOpen]);

  // Inside Gacha Modal during Step A: show non-blocking top banner only!
  if (step === 'PROMPT_GACHA' && isGachaOpen) {
    return null;
  }

  const title =
    step === 'PROMPT_GACHA'
      ? t('tutorial.phase2GachaTitle')
      : step === 'PROMPT_INTEL'
        ? t('tutorial.phase2IntelTitle')
        : deckSubStep === 0
          ? t('tutorial.phase2Deck1Title')
          : t('tutorial.phase2Deck2Title');

  const body =
    step === 'PROMPT_GACHA'
      ? t('tutorial.phase2GachaBody')
      : step === 'PROMPT_INTEL'
        ? t('tutorial.phase2IntelBody')
        : deckSubStep === 0
          ? t('tutorial.phase2Deck1Body')
          : t('tutorial.phase2Deck2Body');

  const bw = Math.min(360, vp.w - 28);
  const bubbleStyle: React.CSSProperties = (() => {
    if (!rect) {
      return {
        width: bw,
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }
    const estH = 185;
    if (step === 'DECK_GUIDE' && deckSubStep === 0) {
      // Float neatly to the right over the sidebar area or bottom-right
      const left = Math.min(vp.w - bw - 18, Math.max(14, rect.x + rect.w - bw - 16));
      const top = Math.max(16, Math.min(vp.h - estH - 16, rect.y + 18));
      return { width: bw, left, top };
    }
    const left = Math.max(14, Math.min(vp.w - bw - 14, rect.x + rect.w / 2 - bw / 2));
    if (rect.y + rect.h + estH + 20 <= vp.h) {
      return { width: bw, left, top: rect.y + rect.h + 14 };
    }
    if (rect.y - estH - 20 >= 12) {
      return { width: bw, left, top: rect.y - estH - 14 };
    }
    return {
      width: bw,
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
    };
  })();

  const isClickThroughStep = step === 'PROMPT_GACHA' || step === 'PROMPT_INTEL';

  return (
    <div
      className={`tutorial-overlay ${isClickThroughStep ? 'is-passthrough' : ''}`}
      role="dialog"
      aria-modal="false"
    >
      {/* 4-panel dark mask with a true clickable hole when prompting Gacha/Intel */}
      {rect ? (
        <>
          <div
            className="tut-mask-panel"
            style={{ top: 0, left: 0, width: vp.w, height: rect.y }}
          />
          <div
            className="tut-mask-panel"
            style={{
              top: rect.y + rect.h,
              left: 0,
              width: vp.w,
              height: Math.max(0, vp.h - (rect.y + rect.h)),
            }}
          />
          <div
            className="tut-mask-panel"
            style={{ top: rect.y, left: 0, width: rect.x, height: rect.h }}
          />
          <div
            className="tut-mask-panel"
            style={{
              top: rect.y,
              left: rect.x + rect.w,
              width: Math.max(0, vp.w - (rect.x + rect.w)),
              height: rect.h,
            }}
          />
          <div
            className="tut-hole-ring"
            style={{ top: rect.y, left: rect.x, width: rect.w, height: rect.h }}
          />
        </>
      ) : (
        <div className="tut-mask-panel" style={{ inset: 0 }} />
      )}

      <div className="tutorial-bubble phase2-bubble" style={bubbleStyle}>
        <div className="tutorial-bubble-head">
          <div className="tutorial-step-label">
            <Sparkles size={15} color="#facc15" />
            <span>{t('tutorial.phase2Badge')}</span>
          </div>
          {!mandatory && (
            <button
              className="tutorial-close-x"
              onClick={onSkip}
              aria-label={t('tutorial.skipBtn')}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <h3 className="tutorial-bubble-title">{title}</h3>
        <p className="tutorial-bubble-body">{body}</p>

        <div className="tutorial-actions">
          {!mandatory && (
            <button className="cr-btn tutorial-skip-btn" onClick={onSkip}>
              {t('tutorial.skipBtn')}
            </button>
          )}

          {step === 'PROMPT_GACHA' && (
            <button className="cr-btn tutorial-next-btn" onClick={onOpenGacha}>
              <span>{t('tutorial.phase2OpenGachaBtn')}</span>
              <ChevronRight size={15} />
            </button>
          )}

          {step === 'PROMPT_INTEL' && (
            <button className="cr-btn tutorial-next-btn" onClick={onOpenIntel}>
              <span>{t('tutorial.phase2OpenIntelBtn')}</span>
              <ChevronRight size={15} />
            </button>
          )}

          {step === 'DECK_GUIDE' && deckSubStep === 0 && (
            <button
              className="cr-btn tutorial-next-btn"
              onClick={() => setDeckSubStep(1)}
            >
              <span>{t('common.next')}</span>
              <ChevronRight size={15} />
            </button>
          )}

          {step === 'DECK_GUIDE' && deckSubStep === 1 && (
            <button className="cr-btn tutorial-next-btn" onClick={onComplete}>
              <span>
                {mandatory
                  ? t('tutorial.phase2DoneBtn')
                  : t('tutorial.phase2ReplayFinishBtn')}
              </span>
              <ChevronRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface RewardModalProps {
  phase: 1 | 2;
  bonusAwarded: number;
  onAction: () => void;
}

export const TutorialRewardModal: React.FC<RewardModalProps> = ({
  phase,
  bonusAwarded,
  onAction,
}) => {
  const { t } = useI18n();
  return (
    <div className="modal-backdrop tut-reward-backdrop">
      <div className="tut-reward-card" role="dialog" aria-modal="true">
        <div className="tut-reward-badge">
          <Trophy size={16} />
          <span>
            {phase === 1
              ? t('tutorial.phase1RewardBadge')
              : t('tutorial.phase2RewardBadge')}
          </span>
        </div>
        <h2 className="cr-title tut-reward-title">
          {phase === 1
            ? t('tutorial.phase1RewardTitle')
            : t('tutorial.phase2RewardTitle')}
        </h2>
        {bonusAwarded > 0 && (
          <div className="tut-reward-amount arena-num">
            +${bonusAwarded.toLocaleString()}
          </div>
        )}
        <p className="tut-reward-body">
          {phase === 1
            ? t('tutorial.phase1RewardBody')
            : t('tutorial.phase2RewardBody')}
        </p>
        <button className="cr-btn tut-reward-btn" onClick={onAction}>
          <span>
            {phase === 1
              ? t('tutorial.phase1NextBtn')
              : t('tutorial.phase2FinishBtn')}
          </span>
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};
