import React, { useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { sfx } from '../audio/sfx';
import { LOCALE_NATIVE_LABELS } from '../i18n/types';
import { useI18n } from '../i18n/useI18n';

interface Props {
  muted: boolean;
  onToggleMute: () => void;
  onEnterLobby: () => void;
}

const WARNING_BADGES = [
  { text: '500 Error', cls: 'wb-1', tone: 'red' },
  { text: '429', cls: 'wb-2', tone: 'gold' },
  { text: 'OOM', cls: 'wb-3', tone: 'red' },
  { text: '99.999%', cls: 'wb-4', tone: 'gold' },
  { text: 'TIMEOUT', cls: 'wb-5', tone: 'red' },
  { text: 'P0 !', cls: 'wb-6', tone: 'gold' },
];

export const TitleScreen: React.FC<Props> = ({
  muted,
  onToggleMute,
  onEnterLobby,
}) => {
  const { locale, setLocale, t } = useI18n();
  const [launching, setLaunching] = useState(false);

  const handleStart = () => {
    if (launching) return;
    sfx.playStartGame();
    setLaunching(true);
    setTimeout(() => {
      onEnterLobby();
    }, 700);
  };

  return (
    <div className={`title-screen ${launching ? 'is-launching' : ''}`}>
      {/* Sunburst radial rays & diagonal speed lines */}
      <div className="title-sunburst" aria-hidden="true" />
      <div className="title-speed-lines" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className={`speed-line sl-${i + 1}`} />
        ))}
      </div>

      {/* Floating Warning Badges */}
      <div className="title-warning-layer" aria-hidden="true">
        {WARNING_BADGES.map((b) => (
          <div key={b.text} className={`floating-warn-badge ${b.cls} tone-${b.tone}`}>
            <span className="warn-dot" />
            <span>{b.text}</span>
          </div>
        ))}
      </div>

      {/* Top-Right Language & Mute Controls */}
      <div className="title-top-right-controls">
        <button
          className="cr-btn icon-btn title-lang-btn"
          onClick={() => setLocale(locale === 'en' ? 'zh-TW' : 'en')}
          title={t('title.langToggleTitle')}
        >
          {locale === 'en' ? LOCALE_NATIVE_LABELS.zhShort : LOCALE_NATIVE_LABELS.enShort}
        </button>
        <button
          className="cr-btn icon-btn title-mute-btn"
          onClick={onToggleMute}
          title={muted ? t('title.unmuteTitle') : t('title.muteTitle')}
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>

      {/* Center Stage Content */}
      <div className="title-content">
        {/* Giant 3D Logo */}
        <header className="title-logo-wrap">
          <div className="title-pill-sub">SYSTEM DESIGN DECKBUILDER</div>
          <h1 className="title-logo-3d" data-text="FRIDAY DEPLOY">
            FRIDAY DEPLOY
          </h1>
          <div className="title-tagline">{t('title.subtitle')}</div>
        </header>

        {/* Animated Pure-SVG Cartoon Chase Scene */}
        <div className="chase-stage" role="img" aria-label={t('title.chaseAria')}>
          <div className="chase-ground-track">
            <div className="chase-ground-stripes" />
          </div>

          <svg
            viewBox="0 0 820 290"
            className="chase-svg"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="laptopGlow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>
              <linearGradient id="megaGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </defs>

            {/* === REAR CHASERS GROUP (Angry Boss + 2 Clients) === */}
            <g className="chasers-group">
              {/* Dust clouds behind chasers */}
              <g className="dust-puff dust-a">
                <circle cx="88" cy="238" r="14" fill="#fef9c3" stroke="#1e1b4b" strokeWidth="3" opacity="0.88" />
                <circle cx="106" cy="244" r="10" fill="#fde68a" stroke="#1e1b4b" strokeWidth="2.5" opacity="0.85" />
              </g>

              {/* Client 1 (Left-back, shouting "改需求!") */}
              <g className="runner-client-1">
                {/* Speech Bubble */}
                <g className="bubble-float-1">
                  <rect x="42" y="42" width="96" height="36" rx="12" fill="#fff" stroke="#1e1b4b" strokeWidth="4" />
                  <polygon points="86,78 96,92 104,78" fill="#fff" stroke="#1e1b4b" strokeWidth="3.5" strokeLinejoin="round" />
                  <rect x="85" y="74" width="20" height="8" fill="#fff" />
                  <text x="90" y="66" textAnchor="middle" fill="#dc2626" fontSize="14.5" fontWeight="900">
                    {t('title.speech3')}
                  </text>
                </g>

                {/* Legs */}
                <path d="M90 215 L72 248" stroke="#1e293b" strokeWidth="11" strokeLinecap="round" className="leg-swing-a" />
                <path d="M104 215 L122 248" stroke="#1e293b" strokeWidth="11" strokeLinecap="round" className="leg-swing-b" />
                {/* Body (Green hoodie) */}
                <rect x="74" y="156" width="46" height="62" rx="16" fill="#22c55e" stroke="#1e1b4b" strokeWidth="4" />
                {/* Pointing arm */}
                <path d="M116 172 L156 160" stroke="#fdba74" strokeWidth="10" strokeLinecap="round" />
                <circle cx="159" cy="159" r="6" fill="#fdba74" stroke="#1e1b4b" strokeWidth="3" />
                {/* Head */}
                <circle cx="97" cy="128" r="28" fill="#fdba74" stroke="#1e1b4b" strokeWidth="4" />
                {/* Hair */}
                <path d="M70 124 C74 96, 120 96, 124 122 C112 110, 86 112, 70 124 Z" fill="#92400e" stroke="#1e1b4b" strokeWidth="3.5" />
                {/* Angry brows & eyes */}
                <path d="M84 122 L96 128 M112 122 L100 128" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="92" cy="132" r="3.5" fill="#1e1b4b" />
                <circle cx="106" cy="132" r="3.5" fill="#1e1b4b" />
                {/* Shouting mouth */}
                <ellipse cx="100" cy="146" rx="9" ry="6" fill="#7f1d1d" stroke="#1e1b4b" strokeWidth="2.5" />
              </g>

              {/* Client 2 (Middle-back, shouting "SLA 爆了!") */}
              <g className="runner-client-2">
                <g className="bubble-float-2">
                  <rect x="148" y="16" width="112" height="36" rx="12" fill="#fef08a" stroke="#1e1b4b" strokeWidth="4" />
                  <polygon points="196,52 204,68 214,52" fill="#fef08a" stroke="#1e1b4b" strokeWidth="3.5" strokeLinejoin="round" />
                  <rect x="195" y="48" width="20" height="8" fill="#fef08a" />
                  <text x="204" y="40" textAnchor="middle" fill="#b91c1c" fontSize="13.5" fontWeight="900">
                    {t('title.speech2')}
                  </text>
                </g>

                <path d="M188 215 L170 248" stroke="#312e81" strokeWidth="11" strokeLinecap="round" className="leg-swing-b" />
                <path d="M202 215 L220 248" stroke="#312e81" strokeWidth="11" strokeLinecap="round" className="leg-swing-a" />
                <rect x="172" y="156" width="46" height="62" rx="16" fill="#a855f7" stroke="#1e1b4b" strokeWidth="4" />
                {/* Raised angry arm */}
                <path d="M214 166 L246 144" stroke="#fdba74" strokeWidth="10" strokeLinecap="round" />
                <circle cx="249" cy="141" r="6" fill="#fdba74" stroke="#1e1b4b" strokeWidth="3" />
                {/* Head */}
                <circle cx="195" cy="128" r="27" fill="#fed7aa" stroke="#1e1b4b" strokeWidth="4" />
                <path d="M168 122 C172 95, 218 96, 222 120 C208 106, 182 108, 168 122 Z" fill="#1e293b" stroke="#1e1b4b" strokeWidth="3.5" />
                {/* Glasses */}
                <rect x="180" y="121" width="14" height="10" rx="3" fill="#e0f2fe" stroke="#1e1b4b" strokeWidth="2.5" />
                <rect x="198" y="121" width="14" height="10" rx="3" fill="#e0f2fe" stroke="#1e1b4b" strokeWidth="2.5" />
                <line x1="194" y1="126" x2="198" y2="126" stroke="#1e1b4b" strokeWidth="2.5" />
                <path d="M180 116 L195 121 M213 116 L198 121" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M187 143 Q198 135 208 145" fill="none" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" />
              </g>

              {/* Angry Product Boss with Megaphone ("週五 17:00 上線!") */}
              <g className="runner-boss">
                {/* Megaphone Shout Bubble */}
                <g className="bubble-float-boss">
                  <rect x="276" y="42" width="166" height="42" rx="14" fill="#ef4444" stroke="#1e1b4b" strokeWidth="4" />
                  <polygon points="348,84 358,100 370,84" fill="#ef4444" stroke="#1e1b4b" strokeWidth="3.5" strokeLinejoin="round" />
                  <rect x="346" y="80" width="26" height="8" fill="#ef4444" />
                  <text x="359" y="69" textAnchor="middle" fill="#fef08a" fontSize="14" fontWeight="900">
                    {t('title.banner')}
                  </text>
                </g>

                {/* Suit Legs */}
                <path d="M300 212 L278 248" stroke="#0f172a" strokeWidth="13" strokeLinecap="round" className="leg-swing-a" />
                <path d="M318 212 L342 248" stroke="#0f172a" strokeWidth="13" strokeLinecap="round" className="leg-swing-b" />
                {/* Suit Body */}
                <path d="M278 144 C282 132, 336 132, 342 144 L346 218 L274 218 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
                {/* Shirt & Flying Red Tie */}
                <polygon points="296,144 312,188 328,144" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
                <path d="M309 146 L317 146 L300 186 L290 198 L292 180 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
                {/* Head */}
                <rect x="278" y="82" width="60" height="62" rx="26" fill="#fb923c" stroke="#1e1b4b" strokeWidth="4" />
                {/* Slicked hair */}
                <path d="M278 102 C280 76, 336 74, 340 100 C324 88, 294 88, 278 102 Z" fill="#334155" stroke="#0f172a" strokeWidth="3.5" />
                {/* Angry Vein */}
                <path d="M324 88 L328 92 M332 88 L328 92 M324 96 L328 92 M332 96 L328 92" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
                {/* Sunglasses */}
                <rect x="286" y="102" width="21" height="14" rx="4" fill="#0f172a" stroke="#1e1b4b" strokeWidth="3" />
                <rect x="311" y="102" width="21" height="14" rx="4" fill="#0f172a" stroke="#1e1b4b" strokeWidth="3" />
                <line x1="307" y1="108" x2="311" y2="108" stroke="#1e1b4b" strokeWidth="3" />
                <line x1="291" y1="106" x2="299" y2="106" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                {/* Megaphone Arm */}
                <path d="M332 162 L366 138" stroke="#1e293b" strokeWidth="12" strokeLinecap="round" />
                <g transform="translate(362 118) rotate(-14)">
                  <polygon points="0,12 36,-4 36,34 0,18" fill="url(#megaGrad)" stroke="#1e1b4b" strokeWidth="3.5" strokeLinejoin="round" />
                  <rect x="-8" y="10" width="12" height="14" rx="3" fill="#475569" stroke="#1e1b4b" strokeWidth="3" />
                  {/* Sound wave lines */}
                  <path d="M44 4 L54 -2 M46 15 L58 15 M44 26 L54 32" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
                </g>
              </g>
            </g>

            {/* === SPRINTING EXHAUSTED ENGINEER (Front Right) === */}
            <g className="runner-engineer">
              {/* Panic speed streaks behind engineer */}
              <g stroke="#fef08a" strokeWidth="4" strokeLinecap="round" opacity="0.85">
                <line x1="486" y1="140" x2="532" y2="140" />
                <line x1="472" y1="176" x2="526" y2="176" />
                <line x1="494" y1="214" x2="538" y2="214" />
              </g>

              {/* Big cartoon dust puff */}
              <g className="dust-puff dust-b">
                <circle cx="534" cy="240" r="16" fill="#fff" stroke="#1e1b4b" strokeWidth="3" />
                <circle cx="514" cy="246" r="11" fill="#fef08a" stroke="#1e1b4b" strokeWidth="2.5" />
              </g>

              {/* Sprinting Legs + Attached Sneakers */}
              <g className="eng-leg-a">
                <path d="M582 212 L546 248" stroke="#1d4ed8" strokeWidth="14" strokeLinecap="round" />
                <ellipse cx="542" cy="250" rx="12" ry="7" fill="#ef4444" stroke="#1e1b4b" strokeWidth="3" />
              </g>
              <g className="eng-leg-b">
                <path d="M602 212 L642 246" stroke="#1d4ed8" strokeWidth="14" strokeLinecap="round" />
                <ellipse cx="648" cy="248" rx="12" ry="7" fill="#ef4444" stroke="#1e1b4b" strokeWidth="3" />
              </g>

              {/* Leaning Hoodie Body */}
              <g transform="rotate(11 595 170)">
                <rect x="562" y="138" width="66" height="74" rx="22" fill="#2563eb" stroke="#1e1b4b" strokeWidth="4.5" />
                {/* Hoodie stripe */}
                <path d="M588 142 L588 176 M602 142 L602 172" stroke="#93c5fd" strokeWidth="3.5" strokeLinecap="round" />
                {/* Head */}
                <circle cx="598" cy="100" r="35" fill="#fde68a" stroke="#1e1b4b" strokeWidth="4.5" />
                {/* Wild spiky messy dev hair */}
                <path
                  d="M562 96 C556 66, 578 52, 594 64 C598 44, 624 50, 620 68 C638 62, 642 84, 628 92 C616 74, 582 72, 562 96 Z"
                  fill="#0f172a"
                  stroke="#1e1b4b"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                {/* Heavy dark circles under panicked eyes */}
                <ellipse cx="594" cy="107" rx="10" ry="6" fill="#64748b" opacity="0.55" />
                <ellipse cx="618" cy="107" rx="10" ry="6" fill="#64748b" opacity="0.55" />
                {/* Wide panicked eyes */}
                <circle cx="594" cy="102" r="8" fill="#fff" stroke="#1e1b4b" strokeWidth="3" />
                <circle cx="618" cy="102" r="8" fill="#fff" stroke="#1e1b4b" strokeWidth="3" />
                <circle cx="597" cy="102" r="3.2" fill="#1e1b4b" />
                <circle cx="621" cy="102" r="3.2" fill="#1e1b4b" />
                {/* Wavy screaming mouth */}
                <ellipse cx="608" cy="122" rx="11" ry="8" fill="#7f1d1d" stroke="#1e1b4b" strokeWidth="3" />
                <rect x="601" y="117" width="14" height="4" rx="1" fill="#fff" />

                {/* Flying sweat drops */}
                <g className="sweat-drops">
                  <path d="M556 76 C550 86, 562 92, 560 80 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.5" />
                  <path d="M548 104 C540 112, 552 118, 552 108 Z" fill="#7dd3fc" stroke="#1e1b4b" strokeWidth="2" />
                  <path d="M642 74 C648 84, 636 90, 638 78 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.5" />
                </g>

                {/* Hugging Arms + Smoking Laptop */}
                <g transform="translate(612 146) rotate(-8)">
                  {/* Rising smoke puffs from overheating laptop */}
                  <g className="laptop-smoke">
                    <circle cx="38" cy="-16" r="11" fill="#cbd5e1" stroke="#1e1b4b" strokeWidth="2.5" opacity="0.92" />
                    <circle cx="54" cy="-34" r="14" fill="#94a3b8" stroke="#1e1b4b" strokeWidth="2.5" opacity="0.85" />
                    <circle cx="32" cy="-50" r="9" fill="#e2e8f0" stroke="#1e1b4b" strokeWidth="2" opacity="0.8" />
                  </g>
                  {/* Laptop screen */}
                  <rect x="6" y="0" width="58" height="40" rx="6" fill="#334155" stroke="#1e1b4b" strokeWidth="4" />
                  <rect x="12" y="6" width="46" height="28" rx="3" fill="url(#laptopGlow)" />
                  <text x="35" y="25" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="900">
                    500!
                  </text>
                  {/* Laptop base */}
                  <polygon points="-2,40 66,40 72,50 -8,50" fill="#94a3b8" stroke="#1e1b4b" strokeWidth="3.5" strokeLinejoin="round" />
                  {/* Sparks */}
                  <path d="M60 4 L72 -4 M64 16 L76 14" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" className="laptop-spark" />
                  {/* Clinging hand */}
                  <circle cx="8" cy="24" r="8.5" fill="#fde68a" stroke="#1e1b4b" strokeWidth="3.5" />
                </g>
              </g>
            </g>
          </svg>
        </div>

        {/* Big 3D Yellow Jelly Start Button */}
        <button
          className="cr-btn title-start-btn"
          onClick={handleStart}
          disabled={launching}
        >
          <Play size={26} fill="currentColor" strokeWidth={2.6} />
          <span>{launching ? t('title.launching') : t('title.playBtn')}</span>
        </button>
      </div>

      {/* Arena Gate Doors Overlay for Launch Transition */}
      <div className="arena-gate gate-left" aria-hidden="true" />
      <div className="arena-gate gate-right" aria-hidden="true" />
    </div>
  );
};
