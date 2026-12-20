import React from 'react';
import { BossArchetype } from '../types/game';

interface Props {
  archetype: BossArchetype;
  name: string;
  avatarUrl?: string;
  className?: string;
}

export const BossAvatar: React.FC<Props> = ({
  archetype,
  name,
  avatarUrl,
  className = '',
}) => {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`boss-avatar-img ${className}`}
        draggable={false}
      />
    );
  }

  if (archetype === 'boss') {
    // Stage 1: Angry Boss in sharp suit, cool sunglasses, steaming coffee cup
    return (
      <svg
        viewBox="0 0 120 120"
        className={`boss-avatar-svg ${className}`}
        aria-label={name}
      >
        <defs>
          <radialGradient id="b1bg" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#ea580c" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#b1bg)" />
        {/* Sunburst rays */}
        <g opacity="0.22" fill="#fff">
          <polygon points="60,60 10,0 38,0" />
          <polygon points="60,60 82,0 110,0" />
          <polygon points="60,60 120,35 120,62" />
          <polygon points="60,60 0,35 0,62" />
        </g>
        {/* Shoulders & Suit */}
        <path
          d="M14 120 C16 88, 34 80, 60 80 C86 80, 104 88, 106 120 Z"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="4"
        />
        {/* White shirt V */}
        <polygon
          points="44,81 60,112 76,81"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="3"
        />
        {/* Red Tie */}
        <polygon
          points="56,82 64,82 66,112 60,119 54,112"
          fill="#ef4444"
          stroke="#7f1d1d"
          strokeWidth="2.5"
        />
        {/* Head */}
        <rect
          x="33"
          y="26"
          width="54"
          height="58"
          rx="24"
          fill="#fdba74"
          stroke="#1e1b4b"
          strokeWidth="4"
        />
        {/* Ears */}
        <circle cx="31" cy="56" r="7" fill="#fb923c" stroke="#1e1b4b" strokeWidth="3.5" />
        <circle cx="89" cy="56" r="7" fill="#fb923c" stroke="#1e1b4b" strokeWidth="3.5" />
        {/* Slicked hair */}
        <path
          d="M31 44 C30 22, 46 15, 63 17 C80 19, 90 29, 89 44 C82 34, 70 31, 60 32 C48 31, 38 35, 31 44 Z"
          fill="#334155"
          stroke="#0f172a"
          strokeWidth="3.5"
        />
        {/* Angry vein */}
        <path
          d="M74 26 L78 30 M82 26 L78 30 M74 34 L78 30 M82 34 L78 30"
          stroke="#dc2626"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Sunglasses */}
        <g>
          <rect
            x="38"
            y="45"
            width="20"
            height="14"
            rx="4"
            fill="#0f172a"
            stroke="#1e1b4b"
            strokeWidth="3"
          />
          <rect
            x="62"
            y="45"
            width="20"
            height="14"
            rx="4"
            fill="#0f172a"
            stroke="#1e1b4b"
            strokeWidth="3"
          />
          <line x1="58" y1="50" x2="62" y2="50" stroke="#0f172a" strokeWidth="3.5" />
          <path d="M42 48 L48 48 L44 55 Z" fill="#38bdf8" opacity="0.65" />
          <path d="M66 48 L72 48 L68 55 Z" fill="#38bdf8" opacity="0.65" />
        </g>
        {/* Furious brows */}
        <path d="M38 40 L56 44" stroke="#1e1b4b" strokeWidth="4" strokeLinecap="round" />
        <path d="M82 40 L64 44" stroke="#1e1b4b" strokeWidth="4" strokeLinecap="round" />
        {/* Shouting angry mouth */}
        <path
          d="M46 70 Q60 60 74 70 Q60 77 46 70 Z"
          fill="#7f1d1d"
          stroke="#1e1b4b"
          strokeWidth="3"
        />
        <rect x="51" y="67" width="18" height="4" rx="1.5" fill="#fff" />
        {/* Steaming Coffee Cup */}
        <g transform="translate(81, 76)">
          <path
            d="M4 12 C-2 12, -2 24, 4 24"
            fill="none"
            stroke="#1e1b4b"
            strokeWidth="4"
          />
          <rect
            x="4"
            y="8"
            width="24"
            height="24"
            rx="4"
            fill="#f8fafc"
            stroke="#1e1b4b"
            strokeWidth="3.5"
          />
          <rect x="7" y="16" width="18" height="6" fill="#dc2626" rx="2" />
          <path
            d="M11 4 Q9 -1 13 -4 M19 4 Q17 -1 21 -4"
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  if (archetype === 'hacker') {
    // Stage 2: Neon DDoS Hacker in hoodie with glowing visor & evil grin
    return (
      <svg
        viewBox="0 0 120 120"
        className={`boss-avatar-svg ${className}`}
        aria-label={name}
      >
        <defs>
          <radialGradient id="b2bg" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#c026d3" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#b2bg)" />
        {/* Neon grid lines */}
        <g stroke="#22d3ee" strokeWidth="1.5" opacity="0.28">
          <line x1="0" y1="25" x2="120" y2="25" />
          <line x1="0" y1="55" x2="120" y2="55" />
          <line x1="0" y1="85" x2="120" y2="85" />
          <line x1="30" y1="0" x2="30" y2="120" />
          <line x1="90" y1="0" x2="90" y2="120" />
        </g>
        {/* Hoodie shoulders */}
        <path
          d="M12 120 C16 82, 34 74, 60 74 C86 74, 104 82, 108 120 Z"
          fill="#0f172a"
          stroke="#22d3ee"
          strokeWidth="3.5"
        />
        {/* Hood */}
        <path
          d="M22 92 C18 46, 30 14, 60 14 C90 14, 102 46, 98 92 C92 78, 86 68, 60 68 C34 68, 28 78, 22 92 Z"
          fill="#1e1b4b"
          stroke="#e879f9"
          strokeWidth="4"
        />
        {/* Shadowed face inside hood */}
        <ellipse
          cx="60"
          cy="56"
          rx="27"
          ry="29"
          fill="#020617"
          stroke="#0f172a"
          strokeWidth="2"
        />
        {/* Glowing neon visor glasses */}
        <path
          d="M34 48 L86 48 L82 61 L64 61 L60 55 L56 61 L38 61 Z"
          fill="#06b6d4"
          stroke="#cffafe"
          strokeWidth="2.5"
        />
        <line x1="40" y1="53" x2="52" y2="53" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="68" y1="53" x2="80" y2="53" stroke="#f0abfc" strokeWidth="2.5" strokeLinecap="round" />
        {/* Wicked neon grin */}
        <path
          d="M44 70 Q60 80 76 68"
          fill="none"
          stroke="#4ade80"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Hoodie drawstrings */}
        <line x1="48" y1="88" x2="48" y2="112" stroke="#e879f9" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="72" y1="88" x2="72" y2="112" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
        {/* Floating warning glyph */}
        <text x="10" y="28" fill="#4ade80" fontSize="14" fontWeight="900">01</text>
        <text x="92" y="34" fill="#f0abfc" fontSize="14" fontWeight="900">!</text>
      </svg>
    );
  }

  // Stage 3: Chaos Engineer hugging a sparking, smoking server rack with manic eyes
  return (
    <svg
      viewBox="0 0 120 120"
      className={`boss-avatar-svg ${className}`}
      aria-label={name}
    >
      <defs>
        <radialGradient id="b3bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#b3bg)" />
      {/* Smoke puffs */}
      <circle cx="92" cy="24" r="11" fill="#e2e8f0" opacity="0.82" />
      <circle cx="102" cy="34" r="8" fill="#cbd5e1" opacity="0.75" />
      <circle cx="24" cy="26" r="9" fill="#f1f5f9" opacity="0.7" />
      {/* Wild spiky hair */}
      <path
        d="M25 54 L18 32 L34 38 L36 16 L50 30 L60 10 L71 30 L85 16 L86 38 L102 32 L95 54 Z"
        fill="#facc15"
        stroke="#1e1b4b"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Head */}
      <circle
        cx="60"
        cy="54"
        r="24"
        fill="#fde68a"
        stroke="#1e1b4b"
        strokeWidth="4"
      />
      {/* Safety Goggles & Manic Eyes */}
      <circle cx="49" cy="50" r="11" fill="#e0f2fe" stroke="#1e1b4b" strokeWidth="3.5" />
      <circle cx="71" cy="50" r="11" fill="#e0f2fe" stroke="#1e1b4b" strokeWidth="3.5" />
      <circle cx="51" cy="50" r="5" fill="#dc2626" />
      <circle cx="69" cy="49" r="3.5" fill="#dc2626" />
      <circle cx="52" cy="48" r="1.8" fill="#fff" />
      <circle cx="70" cy="47" r="1.5" fill="#fff" />
      {/* Crazy grin */}
      <path
        d="M46 65 Q60 76 74 65 Q60 68 46 65 Z"
        fill="#fff"
        stroke="#1e1b4b"
        strokeWidth="3"
      />
      {/* Smoking Server Box being hugged */}
      <g transform="translate(26, 76)">
        <rect
          width="68"
          height="42"
          rx="6"
          fill="#334155"
          stroke="#1e1b4b"
          strokeWidth="4"
        />
        <rect x="8" y="8" width="52" height="8" rx="2" fill="#0f172a" />
        <rect x="8" y="21" width="52" height="8" rx="2" fill="#0f172a" />
        <circle cx="15" cy="12" r="2.5" fill="#ef4444" />
        <circle cx="24" cy="12" r="2.5" fill="#facc15" />
        <circle cx="15" cy="25" r="2.5" fill="#4ade80" />
        <circle cx="24" cy="25" r="2.5" fill="#ef4444" />
        {/* Sparks */}
        <path
          d="M52 2 L57 -8 L61 -1 L68 -7"
          fill="none"
          stroke="#fde047"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* Hands hugging the server */}
      <circle cx="28" cy="96" r="8" fill="#fde68a" stroke="#1e1b4b" strokeWidth="3.5" />
      <circle cx="92" cy="96" r="8" fill="#fde68a" stroke="#1e1b4b" strokeWidth="3.5" />
    </svg>
  );
};
