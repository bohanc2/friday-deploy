import React from 'react';
import { LoadingQuote } from '../data/loadingQuotes';
import { useI18n } from '../i18n/useI18n';
import { TransitionPhase } from '../utils/transitionController';

interface Props {
  phase: Exclude<TransitionPhase, 'idle'>;
  quote: LoadingQuote;
  chaosTheme?: boolean;
}

/**
 * Fixed 3000ms screen-transition loader controlled by TransitionController:
 * - entering (0–160ms): fades in to solid opacity 1 over the OLD screen
 * - loading (200ms+rAF–2750ms): holds solid opacity 1 while NEW screen mounts behind it
 * - exiting (2750–3000ms): fades out 250ms revealing the already-rendered new screen
 */
export const LoadingOverlay: React.FC<Props> = ({
  phase,
  quote,
  chaosTheme = false,
}) => {
  const { locale } = useI18n();
  const quoteText = locale === 'zh-TW' ? quote.zhTW : quote.en;

  return (
    <div
      className={`loading-overlay phase-${phase} ${chaosTheme ? 'is-chaos' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={quote.chapterLabel}
      data-phase={phase}
    >
      <div className="loading-stage">
        <div className="loading-brand-tag">FRIDAY DEPLOY</div>

        {/* Pipeline track + running SVG engineer */}
        <div className="loading-track-wrap">
          <div className="loading-runner-rail">
            <div className="loading-runner-mover">
              {/* Trailing code sparks */}
              <div className="runner-trail" aria-hidden="true">
                <span className="trail-glyph g1">{'{}'}</span>
                <span className="trail-glyph g2">0</span>
                <span className="trail-glyph g3">1</span>
              </div>

              <svg
                className="runner-engineer-svg"
                viewBox="0 0 84 82"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="laptopGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={chaosTheme ? '#fda4af' : '#7dd3fc'} />
                    <stop offset="100%" stopColor={chaosTheme ? '#f43f5e' : '#38bdf8'} />
                  </linearGradient>
                </defs>

                {/* Back leg */}
                <g className="eng-leg-back">
                  <line x1="34" y1="52" x2="22" y2="70" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
                  <line x1="22" y1="70" x2="14" y2="74" stroke="#e2e8f0" strokeWidth="5.5" strokeLinecap="round" />
                </g>

                {/* Front leg */}
                <g className="eng-leg-front">
                  <line x1="38" y1="52" x2="48" y2="68" stroke="#cbd5e1" strokeWidth="6.5" strokeLinecap="round" />
                  <line x1="48" y1="68" x2="58" y2="74" stroke="#f8fafc" strokeWidth="5.5" strokeLinecap="round" />
                </g>

                {/* Torso hoodie */}
                <path
                  d="M28 32 C28 28 45 28 46 33 L45 53 L29 53 Z"
                  fill={chaosTheme ? '#be123c' : '#2563eb'}
                  stroke="#0f172a"
                  strokeWidth="2.5"
                />

                {/* Head + hair + focused eyes */}
                <circle cx="40" cy="19" r="10.5" fill="#fde68a" stroke="#0f172a" strokeWidth="2.5" />
                <path
                  d="M30 16 C31 7 49 7 50 16 C46 13 36 13 30 16 Z"
                  fill="#1e293b"
                />
                <circle cx="44" cy="19" r="1.5" fill="#0f172a" />
                <circle cx="48.5" cy="19" r="1.5" fill="#0f172a" />

                {/* Arm cradling laptop */}
                <path
                  d="M42 36 L54 42 L60 40"
                  fill="none"
                  stroke={chaosTheme ? '#f43f5e' : '#38bdf8'}
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Glowing open laptop */}
                <g className="eng-laptop">
                  {/* Screen */}
                  <polygon
                    points="56,28 73,26 75,40 58,42"
                    fill="url(#laptopGlow)"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                  {/* Screen code lines */}
                  <line x1="60" y1="31" x2="70" y2="30" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="61" y1="35" x2="68" y2="34" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
                  {/* Base keyboard */}
                  <polygon
                    points="50,42 74,40 77,44 52,46"
                    fill="#cbd5e1"
                    stroke="#0f172a"
                    strokeWidth="2"
                  />
                </g>

                {/* Sweat drop */}
                <path
                  d="M31 12 Q28 16 31 19 Q34 16 31 12 Z"
                  fill="#7dd3fc"
                  className="eng-sweat"
                />
              </svg>
            </div>
          </div>

          <div className="loading-pipeline-track">
            <div className="loading-pipeline-dashes" />
            <div className="loading-pipeline-fill" />
          </div>
        </div>

        {/* Rotating Chapter Badge + System Design Quote */}
        <div className="loading-quote-box">
          <div className="loading-chapter-pill">{quote.chapterLabel}</div>
          <p className="loading-quote-text">{quoteText}</p>
        </div>
      </div>
    </div>
  );
};
