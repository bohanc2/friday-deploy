import React, { useEffect, useMemo, useRef, useState } from 'react';
import { History, PackageOpen, ScrollText, Sparkles, Terminal, X } from 'lucide-react';
import { sfx } from '../audio/sfx';
import { PLAYER_CARD_CATALOG } from '../data/cards';
import { GachaPullItem, GachaPullResult, isGachaPullLocked } from '../engine/gacha';
import { getLocalizedCardName } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { CARD_TIER_RARITY_META, CardTierRarity, GAME_CONFIG } from '../types/game';
import { PlayerCollection } from '../utils/collection';
import { CardArt } from './CardArt';

interface Props {
  bonusBalance: number;
  collection: PlayerCollection;
  tutorialBannerText?: string;
  onAllCardsRevealed?: () => void;
  onPull: (count: 1 | 10) => GachaPullResult | null;
  onClose: () => void;
}

type GachaViewMode = 'PACK' | 'HISTORY';
type GachaPhase = 'IDLE' | 'DOWNLOADING' | 'BURST' | 'CARDS';

const DOWNLOAD_DURATION_MS = 1550;
const BURST_DURATION_MS = 650;

const MOCK_PACKAGE_LOGS: readonly string[] = [
  'GET https://registry.friday.dev/@infra/manifest.json 200 OK',
  'resolving @friday/nginx-lb@1.27.1 ... cached',
  'fetching @friday/redis-cluster@7.4.0 [4.2 MB]',
  'verifying sha256 checksum for @friday/kafka-broker',
  'downloading @friday/cloudflare-edge-worker@3.8.2',
  'unpacking @friday/postgres-primary-pool@16.4',
  'linking @friday/consistent-hash-ring@2.1.0',
  'compiling @friday/bloom-filter-wasm@1.0.9',
  'checking peerDeps @friday/zookeeper-quorum',
  'warming @friday/cdn-edge-cache [region=global]',
  'seeding @friday/snowflake-id-generator',
  'hydrating @friday/dag-transcoder-pipeline',
  'attaching @friday/ebpf-cilium-kernel-hook',
  'signature verified: DEPLOY_ARTIFACT_READY',
];

const RARITY_COLOR_CLASS: Record<CardTierRarity, string> = {
  BASIC: 'tier-basic',
  PLUS: 'tier-plus',
  PRIME: 'tier-prime',
  APEX: 'tier-apex',
};

const WorshipApexIllustration: React.FC = () => (
  <svg
    className="gacha-worship-svg"
    viewBox="0 0 460 190"
    role="img"
    aria-label="Golden APEX card surrounded by worshiping engineers"
  >
    <defs>
      <radialGradient id="gachaHolyAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
        <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="gachaApexCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="42%" stopColor="#facc15" />
        <stop offset="78%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id="gachaRayGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Spinning holy light rays */}
    <g transform="translate(230 78)">
      <g className="gacha-holy-rays">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
          <polygon
            key={angle}
            points="-9,0 9,0 28,-115 -28,-115"
            fill="url(#gachaRayGrad)"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
    </g>

    {/* Pulsing halo */}
    <circle className="gacha-holy-aura" cx="230" cy="78" r="68" fill="url(#gachaHolyAura)" />

    {/* Floating golden particles */}
    <g className="gacha-particles" fill="#fef08a">
      <circle className="gp gp-1" cx="155" cy="52" r="2.6" />
      <circle className="gp gp-2" cx="305" cy="48" r="3" />
      <circle className="gp gp-3" cx="182" cy="112" r="2.2" />
      <circle className="gp gp-4" cx="282" cy="108" r="2.4" />
      <circle className="gp gp-5" cx="136" cy="96" r="2" />
      <circle className="gp gp-6" cx="326" cy="88" r="2.3" />
    </g>

    {/* Altar horizon glow */}
    <ellipse cx="230" cy="172" rx="185" ry="18" fill="rgba(251, 191, 36, 0.16)" />
    <ellipse cx="230" cy="174" rx="110" ry="10" fill="rgba(254, 240, 138, 0.25)" />

    {/* Floating APEX Golden Card */}
    <g className="gacha-floating-card">
      <rect
        x="194"
        y="30"
        width="72"
        height="98"
        rx="10"
        fill="url(#gachaApexCardGrad)"
        stroke="#451a03"
        strokeWidth="3.5"
      />
      <rect
        x="200"
        y="36"
        width="60"
        height="86"
        rx="6"
        fill="rgba(69, 26, 3, 0.24)"
        stroke="#fef9c3"
        strokeWidth="1.6"
      />
      {/* Star/Crown emblem */}
      <polygon
        points="230,52 236,66 251,67 239,76 243,91 230,83 217,91 221,76 209,67 224,66"
        fill="#fef9c3"
        stroke="#78350f"
        strokeWidth="1.8"
      />
      <rect x="210" y="99" width="40" height="14" rx="4" fill="#451a03" />
      <text
        x="230"
        y="109.5"
        textAnchor="middle"
        fill="#fde047"
        fontSize="9.5"
        fontWeight="900"
        letterSpacing="1.2"
      >
        APEX
      </text>
    </g>

    {/* Left silhouette engineers praising */}
    <g className="gacha-worshipers left" fill="#0f172a" stroke="#fde047" strokeOpacity="0.4" strokeWidth="1.2">
      {/* Far left kneeling */}
      <g className="worshiper w-1">
        <circle cx="88" cy="138" r="8" />
        <path d="M88 146 L76 172 L98 172 Z" />
        <path d="M85 151 L106 130" strokeWidth="4.2" strokeLinecap="round" stroke="#0f172a" />
        <path d="M82 151 L68 134" strokeWidth="4.2" strokeLinecap="round" stroke="#0f172a" />
      </g>
      {/* Mid left standing hands high */}
      <g className="worshiper w-2">
        <circle cx="132" cy="128" r="9" />
        <path d="M132 137 L119 173 L145 173 Z" />
        <path d="M126 144 L112 118" strokeWidth="4.6" strokeLinecap="round" stroke="#0f172a" />
        <path d="M138 144 L154 116" strokeWidth="4.6" strokeLinecap="round" stroke="#0f172a" />
      </g>
      {/* Inner left bowing */}
      <g className="worshiper w-3">
        <circle cx="176" cy="144" r="8" />
        <path d="M171 151 L155 174 L188 174 Z" />
        <path d="M177 152 L196 138" strokeWidth="4" strokeLinecap="round" stroke="#0f172a" />
      </g>
    </g>

    {/* Right silhouette engineers praising */}
    <g className="gacha-worshipers right" fill="#0f172a" stroke="#fde047" strokeOpacity="0.4" strokeWidth="1.2">
      {/* Inner right bowing */}
      <g className="worshiper w-4">
        <circle cx="284" cy="144" r="8" />
        <path d="M289 151 L272 174 L305 174 Z" />
        <path d="M283 152 L264 138" strokeWidth="4" strokeLinecap="round" stroke="#0f172a" />
      </g>
      {/* Mid right standing hands high */}
      <g className="worshiper w-5">
        <circle cx="328" cy="128" r="9" />
        <path d="M328 137 L315 173 L341 173 Z" />
        <path d="M322 144 L306 116" strokeWidth="4.6" strokeLinecap="round" stroke="#0f172a" />
        <path d="M334 144 L348 118" strokeWidth="4.6" strokeLinecap="round" stroke="#0f172a" />
      </g>
      {/* Far right kneeling */}
      <g className="worshiper w-6">
        <circle cx="372" cy="138" r="8" />
        <path d="M372 146 L362 172 L384 172 Z" />
        <path d="M375 151 L354 130" strokeWidth="4.2" strokeLinecap="round" stroke="#0f172a" />
        <path d="M378 151 L392 134" strokeWidth="4.2" strokeLinecap="round" stroke="#0f172a" />
      </g>
    </g>
  </svg>
);

export const GachaModal: React.FC<Props> = ({
  bonusBalance,
  collection,
  tutorialBannerText,
  onAllCardsRevealed,
  onPull,
  onClose,
}) => {
  const { locale, t } = useI18n();
  const [viewMode, setViewMode] = useState<GachaViewMode>('PACK');
  const [phase, setPhase] = useState<GachaPhase>('IDLE');
  const [lastResult, setLastResult] = useState<GachaPullResult | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [downloadPct, setDownloadPct] = useState(0);
  const [logCount, setLogCount] = useState(1);

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const isAnimating = phase === 'DOWNLOADING' || phase === 'BURST';
  const pullLocked = isGachaPullLocked(Boolean(lastResult), isAnimating, revealed);
  const hasUnflippedCards =
    phase === 'CARDS' && Boolean(lastResult) && revealed.some((open) => !open);

  const handleDoPull = (count: 1 | 10) => {
    if (pullLocked) return;
    const res = onPull(count);
    if (!res) return;

    clearTimers();
    setViewMode('PACK');
    setLastResult(res);
    setRevealed(res.items.map(() => false));
    setDownloadPct(0);
    setLogCount(1);
    setPhase('DOWNLOADING');
    sfx.playDeploy();

    const startTime = Date.now();
    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const ratio = Math.min(1, elapsed / DOWNLOAD_DURATION_MS);
      setDownloadPct(Math.round(ratio * 100));
      setLogCount(Math.min(MOCK_PACKAGE_LOGS.length, Math.max(1, Math.ceil(ratio * MOCK_PACKAGE_LOGS.length))));
    }, 55);

    const burstTimer = window.setTimeout(() => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setDownloadPct(100);
      setLogCount(MOCK_PACKAGE_LOGS.length);
      setPhase('BURST');

      if (res.highestRarity === 'APEX') sfx.playAchievement();
      else if (res.highestRarity === 'PRIME') sfx.playCombo();
      else if (res.highestRarity === 'PLUS') sfx.playHotfix();
      else sfx.playCardReveal();

      const cardsTimer = window.setTimeout(() => {
        setPhase('CARDS');
      }, BURST_DURATION_MS);
      timersRef.current.push(cardsTimer);
    }, DOWNLOAD_DURATION_MS);

    timersRef.current.push(burstTimer);
  };

  const revealOne = (idx: number) => {
    if (phase !== 'CARDS' || revealed[idx]) return;
    sfx.playCardReveal();
    setRevealed((prev) => {
      const next = prev.map((v, i) => (i === idx ? true : v));
      if (next.length > 0 && next.every(Boolean)) {
        onAllCardsRevealed?.();
      }
      return next;
    });
  };

  const newestFirstHistory = useMemo(
    () => [...collection.gachaHistory].reverse(),
    [collection.gachaHistory]
  );

  const glowClass =
    phase !== 'IDLE' && phase !== 'DOWNLOADING' && lastResult
      ? `pack-glow-${lastResult.highestRarity.toLowerCase()}`
      : '';

  const burstShakeClass =
    phase === 'BURST' && lastResult?.highestRarity === 'APEX'
      ? 'apex-burst-shake'
      : '';

  const burstLabel = useMemo(() => {
    if (!lastResult) return '';
    if (lastResult.highestRarity === 'APEX') return t('gacha.burstApex');
    if (lastResult.highestRarity === 'PRIME') return t('gacha.burstPrime');
    if (lastResult.highestRarity === 'PLUS') return t('gacha.burstPlus');
    return t('gacha.burstBasic');
  }, [lastResult, t]);

  const formatTimestamp = (ts: number) => {
    if (!ts) return '--';
    try {
      return new Date(ts).toLocaleString(locale === 'zh-TW' ? 'zh-TW' : 'en-US', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '--';
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`gacha-modal-card ${glowClass} ${burstShakeClass}`}
        role="dialog"
        aria-label={t('gacha.title')}
        onClick={(e) => e.stopPropagation()}
      >
        {tutorialBannerText && (
          <div className="gacha-tutorial-banner" role="status">
            <Sparkles size={15} color="#fde047" />
            <span>{tutorialBannerText}</span>
          </div>
        )}
        <div className="gacha-header">
          <div className="gacha-title-wrap">
            <PackageOpen size={22} color="#fbbf24" />
            <h2 className="cr-title gacha-title">{t('gacha.title')}</h2>
          </div>
          <div className="gacha-stats-row">
            <span className="gacha-stat-pill bonus-pill">
              ${bonusBalance.toLocaleString()}
            </span>
            <span className="gacha-stat-pill shard-pill">
              ◆ {collection.shards.toLocaleString()}
            </span>
            <span className="gacha-stat-pill pity-pill">
              {t('gacha.pityLabel', {
                cur: collection.pityCount,
                max: GAME_CONFIG.GACHA_APEX_PITY,
              })}
            </span>
          </div>
          <div className="gacha-header-actions">
            <button
              className={`cr-btn gacha-history-btn ${viewMode === 'HISTORY' ? 'is-active' : ''}`}
              onClick={() => setViewMode((m) => (m === 'PACK' ? 'HISTORY' : 'PACK'))}
            >
              <History size={14} />
              <span>
                {viewMode === 'HISTORY' ? t('gacha.historyBackBtn') : t('gacha.historyBtn')}
              </span>
            </button>
            <button
              className="cr-btn icon-btn"
              onClick={onClose}
              aria-label={t('common.close')}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {viewMode === 'PACK' ? (
          <>
            <div className="gacha-rates-strip">
              <span className="rate-chip tier-basic">BASIC 85%</span>
              <span className="rate-chip tier-plus">PLUS 10%</span>
              <span className="rate-chip tier-prime">PRIME 4.5%</span>
              <span className="rate-chip tier-apex">APEX 0.5%</span>
              <span className="rate-guarantee-note">{t('gacha.guaranteeNote')}</span>
            </div>

            <div className="gacha-stage-area">
              {phase === 'IDLE' && (
                <div className="gacha-worship-stage">
                  <WorshipApexIllustration />
                  <div className="gacha-empty-title">{t('gacha.readyTitle')}</div>
                  <div className="gacha-empty-sub">{t('gacha.readySub')}</div>
                </div>
              )}

              {phase === 'DOWNLOADING' && (
                <div className="gacha-terminal-box">
                  <div className="gacha-terminal-head">
                    <Terminal size={16} />
                    <span>{t('gacha.downloadingTitle')}</span>
                    <span className="gacha-terminal-pct">{downloadPct}%</span>
                  </div>
                  <div className="gacha-terminal-progress">
                    <div
                      className="gacha-terminal-progress-fill"
                      style={{ width: `${downloadPct}%` }}
                    />
                  </div>
                  <div className="gacha-terminal-logs">
                    {MOCK_PACKAGE_LOGS.slice(0, logCount)
                      .slice(-6)
                      .map((line, i) => (
                        <div key={`${line}_${i}`} className="gacha-log-line">
                          <span className="gacha-log-prompt">&gt;</span> {line}
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {phase === 'BURST' && lastResult && (
                <div
                  className={`gacha-burst-overlay burst-${lastResult.highestRarity.toLowerCase()}`}
                >
                  <div className="gacha-burst-ring" />
                  <div className="gacha-burst-core">
                    <Sparkles size={34} />
                    <div className="gacha-burst-tier">{lastResult.highestRarity}</div>
                    <div className="gacha-burst-label">{burstLabel}</div>
                  </div>
                </div>
              )}

              {phase === 'CARDS' && lastResult && (
                <div
                  className={`gacha-cards-grid ${
                    lastResult.items.length === 1 ? 'single-pull' : ''
                  }`}
                >
                  {lastResult.items.map((item: GachaPullItem, idx: number) => {
                    const isOpen = revealed[idx];
                    const def = PLAYER_CARD_CATALOG[item.templateId];
                    const meta = CARD_TIER_RARITY_META[item.rarity];
                    const cls = RARITY_COLOR_CLASS[item.rarity];
                    return (
                      <button
                        key={`${item.templateId}_${idx}`}
                        className={`gacha-flip-slot ${isOpen ? 'is-open' : 'is-closed'} ${cls}`}
                        onClick={() => revealOne(idx)}
                        style={{ '--rarity-color': meta.color } as React.CSSProperties}
                      >
                        {!isOpen ? (
                          <div className="gacha-card-back">
                            <PackageOpen size={24} />
                            <span>{t('gacha.clickToFlip')}</span>
                          </div>
                        ) : (
                          <div className={`gacha-card-front ${cls}`}>
                            {item.isNew && <span className="gacha-new-tag">NEW</span>}
                            <span className={`gacha-rarity-tag ${cls}`}>{item.rarity}</span>
                            <div className="gacha-art-wrap">
                              <CardArt card={def} size={28} />
                            </div>
                            <div className="gacha-card-name">
                              {getLocalizedCardName(def, locale)}
                            </div>
                            <div className="gacha-card-cost">${def.cost}</div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {hasUnflippedCards && (
              <div className="gacha-lock-hint">
                <Sparkles size={14} />
                <span>{t('gacha.flipAllToPullHint')}</span>
              </div>
            )}

            <div className="gacha-actions-row">
              <button
                className="cr-btn gacha-pull-btn pull-one"
                disabled={pullLocked || bonusBalance < GAME_CONFIG.GACHA_SINGLE_COST}
                onClick={() => handleDoPull(1)}
              >
                {t('gacha.pullOneBtn', { cost: GAME_CONFIG.GACHA_SINGLE_COST })}
              </button>
              <button
                className="cr-btn gacha-pull-btn pull-ten"
                disabled={pullLocked || bonusBalance < GAME_CONFIG.GACHA_TEN_COST}
                onClick={() => handleDoPull(10)}
              >
                <Sparkles size={16} />
                {t('gacha.pullTenBtn', { cost: GAME_CONFIG.GACHA_TEN_COST })}
              </button>
            </div>
          </>
        ) : (
          <div className="gacha-history-panel">
            <div className="gacha-history-head">
              <span className="gacha-history-title">
                <ScrollText size={16} />
                {t('gacha.historyTitle')}
              </span>
              <span className="gacha-history-total">
                {t('gacha.historyTotal', { count: newestFirstHistory.length })}
              </span>
            </div>

            {newestFirstHistory.length === 0 ? (
              <div className="gacha-history-empty">{t('gacha.historyEmpty')}</div>
            ) : (
              <div className="gacha-history-list">
                {newestFirstHistory.map((entry) => {
                  const def = PLAYER_CARD_CATALOG[entry.templateId];
                  const cls = RARITY_COLOR_CLASS[entry.rarity];
                  const displayName = def
                    ? getLocalizedCardName(def, locale)
                    : entry.name;
                  return (
                    <div
                      key={`${entry.pullNumber}_${entry.templateId}`}
                      className={`gacha-history-row ${cls}`}
                    >
                      <span className="gh-pull-num">
                        {t('gacha.historyPullNum', { num: entry.pullNumber })}
                      </span>
                      <span className={`rate-chip gh-rarity ${cls}`}>{entry.rarity}</span>
                      <span className="gh-card-name">{displayName}</span>
                      {entry.isNew && <span className="gh-new-badge">NEW</span>}
                      <span className="gh-type-badge">
                        {entry.pullType === 'TEN'
                          ? t('gacha.historyTen')
                          : t('gacha.historySingle')}
                      </span>
                      <span className="gh-time">{formatTimestamp(entry.timestamp)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
