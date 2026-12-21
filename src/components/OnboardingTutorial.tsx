import React, { useEffect, useState } from 'react';
import { ChevronRight, HelpCircle, X } from 'lucide-react';
import { ONBOARDING_STEPS } from '../utils/tutorial';

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Props {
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

export const OnboardingTutorial: React.FC<Props> = ({ onComplete, onSkip }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [rects, setRects] = useState<RectBox[]>([]);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });

  const step = ONBOARDING_STEPS[stepIndex];
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;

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
        onSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isLast) onComplete();
        else setStepIndex((i) => Math.min(ONBOARDING_STEPS.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLast, onComplete, onSkip]);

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
    <div className="tutorial-overlay" role="dialog" aria-modal="true" aria-label="互動式新手教學">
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
              新手導覽 · {stepIndex + 1} / {ONBOARDING_STEPS.length}
            </span>
          </div>
          <button
            className="tutorial-close-x"
            onClick={onSkip}
            title="跳過教學"
            aria-label="跳過教學"
          >
            <X size={15} />
          </button>
        </div>

        <h3 className="tutorial-bubble-title">{step.title}</h3>
        <p className="tutorial-bubble-body">{step.body}</p>

        <div className="tutorial-dots-row">
          {ONBOARDING_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`tutorial-dot ${idx === stepIndex ? 'active' : idx < stepIndex ? 'done' : ''}`}
            />
          ))}
        </div>

        <div className="tutorial-actions">
          <button className="cr-btn tutorial-skip-btn" onClick={onSkip}>
            跳過教學
          </button>
          <button
            className="cr-btn tutorial-next-btn"
            onClick={() => {
              if (isLast) onComplete();
              else setStepIndex((i) => i + 1);
            }}
          >
            <span>
              {isLast
                ? '開始對戰！'
                : `下一步 (${stepIndex + 1}/${ONBOARDING_STEPS.length})`}
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
