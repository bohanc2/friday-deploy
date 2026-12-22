import React, { useEffect, useState } from 'react';
import { ChevronRight, HelpCircle, X } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { ONBOARDING_STEPS } from '../utils/tutorial';

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Props {
  /** When true (forced first run), hides Skip/Close buttons and blocks Escape skip */
  mandatory?: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const PAD = 8;

function measureTargets(selectors: string[]): RectBox[] {
  const boxes: RectBox[] = [];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    boxes.push({
      x: Math.max(0, r.left - PAD),
      y: Math.max(0, r.top - PAD),
      w: Math.min(window.innerWidth - Math.max(0, r.left - PAD), r.width + PAD * 2),
      h: Math.min(window.innerHeight - Math.max(0, r.top - PAD), r.height + PAD * 2),
    });
  }
  return boxes;
}

export const OnboardingTutorial: React.FC<Props> = ({
  mandatory = false,
  onComplete,
  onSkip,
}) => {
  const { t } = useI18n();
  const [stepIndex, setStepIndex] = useState(0);
  const [rects, setRects] = useState<RectBox[]>([]);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });

  const step = ONBOARDING_STEPS[stepIndex];
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;
  const stepNum = stepIndex + 1;
  const stepTitle = t(`tutorial.step${stepNum}Title`);
  const stepBody = t(`tutorial.step${stepNum}Body`);

  useEffect(() => {
    const refresh = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setRects(measureTargets(step.selectors));
    };
    refresh();
    const t = window.setTimeout(refresh, 120);
    window.addEventListener('resize', refresh);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', refresh);
    };
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!mandatory) onSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isLast) onComplete();
        else setStepIndex((i) => Math.min(ONBOARDING_STEPS.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLast, mandatory, onComplete, onSkip]);

  // Compute smart clamped tooltip bubble position
  const bubbleStyle: React.CSSProperties = (() => {
    const bw = Math.min(360, vp.w - 28);
    if (rects.length === 0 || step.preferredSide === 'center') {
      return {
        width: bw,
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }
    const primary = rects[0];
    if (step.preferredSide === 'right') {
      const left = Math.min(vp.w - bw - 16, primary.x + primary.w + 18);
      const top = Math.max(20, Math.min(vp.h - 210, primary.y + 40));
      return { width: bw, left, top };
    }
    // Preferred top: sit cleanly above primary highlight
    const left = Math.max(
      14,
      Math.min(vp.w - bw - 14, primary.x + primary.w / 2 - bw / 2)
    );
    const estH = 185;
    if (step.preferredSide === 'top' && primary.y - estH - 16 >= 12) {
      return { width: bw, left, top: primary.y - estH - 14 };
    }
    if (primary.y + primary.h + estH + 16 <= vp.h) {
      return { width: bw, left, top: primary.y + primary.h + 14 };
    }
    return {
      width: bw,
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
    };
  })();

  return (
    <div className="tutorial-overlay" role="dialog" aria-modal="true" aria-label={t('lobby.tutorialBtn')}>
      <svg
        className="tutorial-spotlight-svg"
        width={vp.w}
        height={vp.h}
        viewBox={`0 0 ${vp.w} ${vp.h}`}
      >
        <defs>
          <mask id="tutorial-spotlight-mask">
            <rect x="0" y="0" width={vp.w} height={vp.h} fill="white" />
            {rects.map((r, i) => (
              <rect
                key={i}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx="14"
                fill="black"
              />
            ))}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={vp.w}
          height={vp.h}
          fill="rgba(2, 6, 23, 0.74)"
          mask="url(#tutorial-spotlight-mask)"
        />
        {rects.map((r, i) => (
          <rect
            key={`ring_${i}`}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            rx="14"
            fill="none"
            stroke="#facc15"
            strokeWidth="3"
            className="tutorial-highlight-ring"
          />
        ))}
      </svg>

      <div className="tutorial-bubble" style={bubbleStyle}>
        <div className="tutorial-bubble-head">
          <div className="tutorial-step-label">
            <HelpCircle size={15} color="#facc15" />
            <span>
              {t('tutorial.label', {
                cur: stepIndex + 1,
                total: ONBOARDING_STEPS.length,
              })}
            </span>
          </div>
          {!mandatory && (
            <button
              className="tutorial-close-x"
              onClick={onSkip}
              title={t('tutorial.skipBtn')}
              aria-label={t('tutorial.skipBtn')}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <h3 className="tutorial-bubble-title">{stepTitle}</h3>
        <p className="tutorial-bubble-body">{stepBody}</p>

        <div className="tutorial-dots-row">
          {ONBOARDING_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`tutorial-dot ${idx === stepIndex ? 'active' : idx < stepIndex ? 'done' : ''}`}
            />
          ))}
        </div>

        <div className="tutorial-actions">
          {!mandatory && (
            <button className="cr-btn tutorial-skip-btn" onClick={onSkip}>
              {t('tutorial.skipBtn')}
            </button>
          )}
          <button
            className="cr-btn tutorial-next-btn"
            onClick={() => {
              if (isLast) onComplete();
              else setStepIndex((i) => i + 1);
            }}
          >
            <span>
              {isLast
                ? t('tutorial.doneBtn')
                : t('tutorial.nextBtn', {
                    cur: stepIndex + 1,
                    total: ONBOARDING_STEPS.length,
                  })}
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
