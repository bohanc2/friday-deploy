import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  Network,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { sfx } from '../audio/sfx';
import { getLocalizedBlueprint } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';
import { BlueprintNode, IncidentVisualType, StageNumber } from '../types/game';
import { computeStoryStepDwellMs } from '../utils/tutorial';

interface Props {
  stage: StageNumber;
  onClose: () => void;
}

const NODE_COLORS: Record<BlueprintNode['kind'], string> = {
  client: '#38bdf8',
  edge: '#facc15',
  service: '#4ade80',
  data: '#fb923c',
  async: '#c084fc',
};

type StorySlide =
  | { act: 'ACT1'; stepIdx: -1; label: string }
  | { act: 'ACT2'; stepIdx: number; label: string }
  | { act: 'ACT3'; stepIdx: number; label: string }
  | { act: 'INTERACTIVE'; stepIdx: number; label: string };

const IncidentSvgScene: React.FC<{ visualType: IncidentVisualType }> = ({
  visualType,
}) => {
  const { t } = useI18n();
  if (visualType === 'HOTKEY_EXPLOSION') {
    return (
      <svg viewBox="0 0 520 175" className="blueprint-svg">
        <text x="260" y="20" textAnchor="middle" fill="#991b1b" fontSize="12" fontWeight="900">
          🔥 {t('blueprint.svgHotkeyTitle')}
        </text>
        {/* Idle side nodes */}
        <g opacity="0.6">
          <rect x="40" y="106" width="84" height="44" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <text x="82" y="126" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="800">Node B</text>
          <text x="82" y="140" textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="700">{t('blueprint.svgIdleCpu', { pct: 2 })}</text>
        </g>
        <g opacity="0.6">
          <rect x="396" y="106" width="84" height="44" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
          <text x="438" y="126" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="800">Node C</text>
          <text x="438" y="140" textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="700">{t('blueprint.svgIdleCpu', { pct: 1 })}</text>
        </g>
        {/* Giant pulsing Hotkey star magnetizing traffic */}
        <g className="act1-server-shake">
          <circle cx="260" cy="96" r="52" fill="rgba(239,68,68,0.22)" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="6 4" />
          <polygon
            points="260,36 274,70 310,72 282,96 290,132 260,113 230,132 238,96 210,72 246,70"
            fill="#ef4444"
            stroke="#fef08a"
            strokeWidth="3"
          />
          <text x="260" y="92" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">
            HOTKEY
          </text>
          <text x="260" y="106" textAnchor="middle" fill="#fef08a" fontSize="9" fontWeight="900">
            {t('blueprint.svgOverheat')}
          </text>
        </g>
        {/* All red beams converging onto center */}
        {[
          'M 40 42 L 236 86',
          'M 130 34 L 246 78',
          'M 480 42 L 284 86',
          'M 390 34 L 274 78',
          'M 260 170 L 260 120',
        ].map((path, i) => (
          <circle key={i} r="5.5" fill="#fb923c" stroke="#fef08a" strokeWidth="1.5">
            <animateMotion dur="0.95s" begin={`${i * 0.16}s`} repeatCount="indefinite" path={path} />
          </circle>
        ))}
      </svg>
    );
  }

  if (visualType === 'SPLIT_BRAIN') {
    return (
      <svg viewBox="0 0 520 175" className="blueprint-svg">
        <text x="260" y="20" textAnchor="middle" fill="#991b1b" fontSize="12" fontWeight="900">
          ⚡ {t('blueprint.svgSplitTitle')}
        </text>
        {/* Left DC */}
        <rect x="44" y="54" width="144" height="92" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="3.5" />
        <text x="116" y="80" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="900">DC-A (Leader?)</text>
        <rect x="68" y="92" width="96" height="32" rx="8" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
        <text x="116" y="113" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="900">{t('blueprint.svgWriteX1')}</text>

        {/* Right DC */}
        <rect x="332" y="54" width="144" height="92" rx="14" fill="#1e293b" stroke="#fb923c" strokeWidth="3.5" />
        <text x="404" y="80" textAnchor="middle" fill="#fdba74" fontSize="12" fontWeight="900">DC-B (Leader?)</text>
        <rect x="356" y="92" width="96" height="32" rx="8" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
        <text x="404" y="113" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="900">{t('blueprint.svgWriteX2')}</text>

        {/* Lightning fissure down the middle */}
        <polyline
          points="266,34 246,72 272,88 242,126 268,162"
          fill="none"
          stroke="#facc15"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="bp-flash-stroke"
        />
        <rect x="210" y="64" width="100" height="24" rx="8" fill="#dc2626" stroke="#1e1b4b" strokeWidth="2.5" />
        <text x="260" y="80" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">
          SYNC ERR!
        </text>
      </svg>
    );
  }

  if (visualType === 'DATA_BOTTLENECK') {
    return (
      <svg viewBox="0 0 520 175" className="blueprint-svg">
        <text x="260" y="20" textAnchor="middle" fill="#991b1b" fontSize="12" fontWeight="900">
          🧱 {t('blueprint.svgBottleTitle')}
        </text>
        {/* Funnel / narrow pipe */}
        <polygon points="34,54 270,54 316,78 486,78 486,120 316,120 270,144 34,144" fill="#0f172a" stroke="#475569" strokeWidth="3" />
        {/* Giant jammed block */}
        <g className="act1-server-shake">
          <rect x="252" y="60" width="84" height="78" rx="10" fill="#dc2626" stroke="#fef08a" strokeWidth="3" />
          <text x="294" y="94" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">4K / 2GB</text>
          <text x="294" y="110" textAnchor="middle" fill="#fef08a" fontSize="9.5" fontWeight="900">{t('blueprint.svgBlocked')}</text>
        </g>
        {/* Queued red blocks backing up */}
        {[58, 96, 134, 172, 210].map((xPos, i) => (
          <rect
            key={xPos}
            x={xPos}
            y={76 - (i % 2) * 8}
            width="28"
            height="46"
            rx="6"
            fill={i >= 3 ? '#ef4444' : '#f97316'}
            stroke="#1e1b4b"
            strokeWidth="2"
            opacity={0.92}
          />
        ))}
        <text x="148" y="164" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="900">
          ▲ {t('blueprint.svgQueueOverflow')}
        </text>
        <text x="412" y="103" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="800">
          {t('blueprint.svgDownstreamStuck')}
        </text>
      </svg>
    );
  }

  if (visualType === 'SCOPE_CHAOS') {
    const notes = [
      { x: 56, y: 46, r: -10, txt: t('blueprint.svgSticky1') },
      { x: 386, y: 44, r: 9, txt: t('blueprint.svgSticky2') },
      { x: 46, y: 118, r: 7, txt: t('blueprint.svgSticky3') },
      { x: 392, y: 118, r: -8, txt: t('blueprint.svgSticky4') },
    ];
    return (
      <svg viewBox="0 0 520 175" className="blueprint-svg">
        <text x="260" y="20" textAnchor="middle" fill="#991b1b" fontSize="12" fontWeight="900">
          🌀 {t('blueprint.svgScopeTitle')}
        </text>
        {/* Jagged red lines targeting center */}
        {[
          [116, 60, 232, 86],
          [388, 60, 288, 86],
          [112, 130, 232, 108],
          [392, 130, 288, 108],
        ].map(([x1, y1, x2, y2], idx) => (
          <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 4" />
        ))}
        {/* Panicked central architect node */}
        <g className="act1-server-shake">
          <circle cx="260" cy="96" r="36" fill="#334155" stroke="#facc15" strokeWidth="3.5" />
          <text x="260" y="92" textAnchor="middle" fill="#fef08a" fontSize="22" fontWeight="900">?</text>
          <text x="260" y="114" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="900">{t('blueprint.svgArchitectPanic')}</text>
        </g>
        {/* Flying sticky notes */}
        {notes.map((n) => (
          <g key={n.txt} transform={`translate(${n.x}, ${n.y}) rotate(${n.r})`}>
            <rect width="84" height="32" rx="6" fill="#fef08a" stroke="#1e1b4b" strokeWidth="2.5" />
            <text x="42" y="20" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="900">
              {n.txt}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  // Default: TRAFFIC_FLOOD
  return (
    <svg viewBox="0 0 520 175" className="blueprint-svg">
      <g className="act1-server-shake">
        <g className="act1-smoke">
          <circle cx="330" cy="40" r="14" fill="#94a3b8" stroke="#1e1b4b" strokeWidth="2.5" opacity="0.9" />
          <circle cx="352" cy="24" r="11" fill="#cbd5e1" stroke="#1e1b4b" strokeWidth="2" opacity="0.82" />
          <circle cx="312" cy="22" r="9" fill="#64748b" stroke="#1e1b4b" strokeWidth="2" opacity="0.85" />
        </g>
        <rect x="284" y="56" width="96" height="92" rx="14" fill="#dc2626" stroke="#1e1b4b" strokeWidth="4" />
        <rect x="298" y="72" width="68" height="14" rx="4" fill="#450a0a" />
        <circle cx="310" cy="79" r="3.5" fill="#facc15" />
        <rect x="298" y="96" width="68" height="14" rx="4" fill="#450a0a" />
        <circle cx="310" cy="103" r="3.5" fill="#f87171" />
        <text x="332" y="134" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="900">
          CPU 100%!
        </text>
      </g>
      {[0, 0.25, 0.5, 0.75, 1.0, 1.25].map((delay, idx) => {
        const yPos = 60 + idx * 17;
        return (
          <circle key={idx} r="8.5" fill="#ef4444" stroke="#fef08a" strokeWidth="2">
            <animateMotion dur="1.1s" begin={`${delay}s`} repeatCount="indefinite" path={`M 26 ${yPos} L 284 102`} />
          </circle>
        );
      })}
      <text x="58" y="34" fill="#991b1b" fontSize="13" fontWeight="900">
        {t('blueprint.svgFloodTitle')}
      </text>
    </svg>
  );
};

export const BlueprintViewer: React.FC<Props> = ({ stage, onClose }) => {
  const { locale, t } = useI18n();
  const blueprint = getLocalizedBlueprint(stage, locale);
  const story = blueprint.story;

  const slides: StorySlide[] = useMemo(() => {
    if (!story) return [{ act: 'INTERACTIVE', stepIdx: -1, label: t('blueprint.interactivePill') }];
    const list: StorySlide[] = [{ act: 'ACT1', stepIdx: -1, label: t('blueprint.act1Pill') }];
    story.resolutionSteps.forEach((st, idx) => {
      list.push({
        act: 'ACT2',
        stepIdx: idx,
        label: `Act 2 Step ${idx + 1}/${story.resolutionSteps.length} · ${st.title}`,
      });
    });
    list.push({ act: 'ACT3', stepIdx: story.resolutionSteps.length - 1, label: t('blueprint.act3Pill') });
    list.push({ act: 'INTERACTIVE', stepIdx: story.resolutionSteps.length - 1, label: t('blueprint.interactivePill') });
    return list;
  }, [story, t]);

  const [slideIdx, setSlideIdx] = useState(0);
  // Default MANUAL-FIRST reading pace — auto-play is opt-in!
  const [autoPlay, setAutoPlay] = useState(false);
  const [slideProgressPct, setSlideProgressPct] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    blueprint.nodes[0]?.id ?? ''
  );

  const lastCueRef = useRef<string>('');
  const currentSlide = slides[slideIdx] ?? slides[slides.length - 1];
  const { act, stepIdx } = currentSlide;
  const interactive = act === 'INTERACTIVE';
  const stepCount = story?.resolutionSteps.length ?? 0;

  const currentStep =
    act === 'ACT2' && stepIdx >= 0 ? story?.resolutionSteps[stepIdx] ?? null : null;

  const activeTextForDwell = useMemo(() => {
    if (!story) return '';
    if (act === 'ACT1') return `${story.incident.title}${story.incident.narration}${story.incident.realWorldCase}`;
    if (act === 'ACT2' && currentStep) return `${currentStep.title}${currentStep.narration}`;
    if (act === 'ACT3') return `${story.aftermath.statusLabel}${story.aftermath.narration}${story.aftermath.industryResult}`;
    return '';
  }, [act, story, currentStep]);

  const dwellMs = useMemo(
    () => computeStoryStepDwellMs(activeTextForDwell),
    [activeTextForDwell]
  );

  const goNext = () => {
    setSlideProgressPct(0);
    setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
  };

  const goPrev = () => {
    setSlideProgressPct(0);
    setSlideIdx((i) => Math.max(0, i - 1));
  };

  // Optional Auto-Play mode with generous dynamic dwell (6.5s - 9.5s per slide)
  useEffect(() => {
    if (!autoPlay || interactive || !story) {
      setSlideProgressPct(0);
      return;
    }
    const startAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      const pct = Math.min(100, (elapsed / dwellMs) * 100);
      setSlideProgressPct(pct);
      if (elapsed >= dwellMs) {
        setSlideIdx((i) => {
          const next = Math.min(slides.length - 1, i + 1);
          if (slides[next]?.act === 'INTERACTIVE') setAutoPlay(false);
          return next;
        });
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [autoPlay, slideIdx, dwellMs, interactive, story, slides]);

  // Keyboard shortcuts: Space / ArrowRight => Next, ArrowLeft => Prev, Esc => Close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (!interactive && (e.key === 'ArrowRight' || e.key === ' ')) {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' && slideIdx > 0) {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactive, slideIdx, slides.length]);

  // Audio cue per slide transition
  useEffect(() => {
    if (!story) return;
    const cueKey = `${act}_${stepIdx}`;
    if (lastCueRef.current === cueKey) return;
    lastCueRef.current = cueKey;

    if (act === 'ACT1') sfx.playStoryAlert();
    else if (act === 'ACT2' && stepIdx >= 0) sfx.playStoryStep(stepIdx);
    else if (act === 'ACT3') sfx.playStoryAftermath();
  }, [act, stepIdx, story]);

  // Compute lit nodes and edges up to current Act 2 step
  const { litNodeSet, activeNodeSet, litEdgeSet, activeEdgeSet } = useMemo(() => {
    const litNodes = new Set<string>();
    const activeNodes = new Set<string>();
    const litEdges = new Set<string>();
    const activeEdges = new Set<string>();

    if (!story || act === 'ACT3' || act === 'INTERACTIVE') {
      blueprint.nodes.forEach((n) => litNodes.add(n.id));
      blueprint.edges.forEach((e) => litEdges.add(`${e.from}->${e.to}`));
      return {
        litNodeSet: litNodes,
        activeNodeSet: activeNodes,
        litEdgeSet: litEdges,
        activeEdgeSet: activeEdges,
      };
    }

    if (act === 'ACT2') {
      for (let i = 0; i <= stepIdx; i++) {
        const st = story.resolutionSteps[i];
        if (!st) continue;
        st.highlightNodeIds.forEach((id) => {
          litNodes.add(id);
          if (i === stepIdx) activeNodes.add(id);
        });
        st.highlightEdgeIds.forEach((eid) => {
          litEdges.add(eid);
          if (i === stepIdx) activeEdges.add(eid);
        });
      }
    }

    return {
      litNodeSet: litNodes,
      activeNodeSet: activeNodes,
      litEdgeSet: litEdges,
      activeEdgeSet: activeEdges,
    };
  }, [story, act, stepIdx, blueprint.nodes, blueprint.edges]);

  const jumpToAct = (target: 'ACT1' | 'ACT2' | 'ACT3') => {
    const idx = slides.findIndex((s) => s.act === target);
    if (idx >= 0) {
      setSlideProgressPct(0);
      setSlideIdx(idx);
    }
  };

  const handleReplay = () => {
    lastCueRef.current = '';
    setSlideProgressPct(0);
    setSlideIdx(0);
  };

  const handleSkip = () => {
    setAutoPlay(false);
    setSlideProgressPct(0);
    setSlideIdx(slides.length - 1);
  };

  const selectedNode = blueprint.nodes.find((n) => n.id === selectedNodeId);
  const overallPct = Math.round(((slideIdx + 1) / slides.length) * 100);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`blueprint-modal-card story-mode ${
          act === 'ACT1' ? 'scene-alert' : act === 'ACT3' ? 'scene-peace' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="blueprint-header">
          <div className="blueprint-title-row">
            <Network size={20} color="#facc15" />
            <span className="cr-title">
              {t('blueprint.title', {
                chapter: blueprint.chapter,
                title: blueprint.title,
              })}
            </span>
          </div>
          <button className="cr-btn icon-btn" onClick={onClose} aria-label={t('common.close')}>
            <X size={15} />
          </button>
        </div>

        {/* Act Badge Strip */}
        {story && (
          <div className="story-act-pills">
            <button
              className={`story-act-pill ${act === 'ACT1' ? 'is-now alert' : ''}`}
              onClick={() => jumpToAct('ACT1')}
            >
              {t('blueprint.act1Pill')}
            </button>
            <button
              className={`story-act-pill ${act === 'ACT2' ? 'is-now build' : ''}`}
              onClick={() => jumpToAct('ACT2')}
            >
              {t('blueprint.act2Pill')}
            </button>
            <button
              className={`story-act-pill ${act === 'ACT3' ? 'is-now peace' : ''}`}
              onClick={() => jumpToAct('ACT3')}
            >
              {t('blueprint.act3Pill')}
            </button>
            {act === 'INTERACTIVE' && (
              <span className="story-act-pill is-now interactive">
                🖱️ {t('blueprint.interactivePill')}
              </span>
            )}
          </div>
        )}

        {/* Main Visual Stage */}
        <div className="blueprint-svg-wrap">
          {act === 'ACT1' && story ? (
            <div className="story-act1-stage">
              <div className="act1-alarm-tag">🚨 {t('blueprint.alarmTag')}</div>
              <IncidentSvgScene visualType={story.incident.visualType} />
            </div>
          ) : (
            <svg viewBox="0 0 520 210" className="blueprint-svg">
              <defs>
                <marker
                  id="bp-arrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L8,3 z" fill="#1e1b4b" />
                </marker>
                <marker
                  id="bp-arrow-lit"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L8,3 z" fill="#38bdf8" />
                </marker>
              </defs>

              {blueprint.edges.map((edge, idx) => {
                const from = blueprint.nodes.find((n) => n.id === edge.from);
                const to = blueprint.nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const edgeKey = `${edge.from}->${edge.to}`;
                const isLit = litEdgeSet.has(edgeKey);
                const isActive = activeEdgeSet.has(edgeKey);
                const mx = (from.x + to.x) / 2;
                const my = (from.y + to.y) / 2 - 8;
                const stroke = isActive ? '#38bdf8' : isLit ? '#1e1b4b' : '#cbd5e1';
                const showPacket = act === 'ACT2' ? isLit : act === 'ACT3';
                const transformsTraffic =
                  act === 'ACT2' && (activeNodeSet.has(edge.from) || activeNodeSet.has(edge.to));
                const packetColor =
                  act === 'ACT3'
                    ? '#22c55e'
                    : transformsTraffic && activeNodeSet.has(edge.to)
                      ? '#ef4444'
                      : '#38bdf8';

                return (
                  <g key={idx} opacity={isLit ? 1 : 0.22}>
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={stroke}
                      strokeWidth={isActive ? 4.5 : 3}
                      markerEnd={isActive ? 'url(#bp-arrow-lit)' : 'url(#bp-arrow)'}
                    />
                    {showPacket && (
                      <circle
                        r={isActive ? 5.5 : 4.2}
                        fill={packetColor}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      >
                        <animateMotion
                          dur={isActive ? '1.15s' : '1.5s'}
                          repeatCount="indefinite"
                          path={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
                        />
                      </circle>
                    )}
                    {edge.label && (
                      <text
                        x={mx}
                        y={my}
                        textAnchor="middle"
                        fill="#1e1b4b"
                        fontSize="10"
                        fontWeight="900"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {blueprint.nodes.map((node) => {
                const isLit = litNodeSet.has(node.id);
                const isActive = activeNodeSet.has(node.id);
                const isSelected = interactive && node.id === selectedNodeId;
                const fill = NODE_COLORS[node.kind];

                return (
                  <g
                    key={`${node.id}_${isActive ? `drop_${stepIdx}` : 'idle'}`}
                    className={`bp-node-group ${isActive ? 'bp-node-drop-in' : ''}`}
                    opacity={isLit ? 1 : 0.2}
                    onClick={() => {
                      if (interactive) setSelectedNodeId(node.id);
                    }}
                    style={{ cursor: interactive ? 'pointer' : 'default' }}
                  >
                    {isActive && (
                      <rect
                        x={node.x - 53}
                        y={node.y - 27}
                        width="106"
                        height="54"
                        rx="15"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="4"
                        opacity="0.92"
                      />
                    )}
                    <rect
                      x={node.x - 48}
                      y={node.y - 22}
                      width="96"
                      height="44"
                      rx="12"
                      fill={fill}
                      stroke={isSelected ? '#ef4444' : '#1e1b4b'}
                      strokeWidth={isSelected || isActive ? 4 : 3}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      fill="#1e1b4b"
                      fontSize="11"
                      fontWeight="900"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Subtitle / Interactive Role Box */}
        <div
          className={`blueprint-role-box ${
            act === 'ACT1' ? 'sub-alert' : act === 'ACT3' ? 'sub-peace' : ''
          }`}
        >
          {act === 'ACT1' && story && (
            <>
              <div className="story-sub-title">🔥 {story.incident.title}</div>
              <div>{story.incident.narration}</div>
              <div className="story-case-tag">
                {t('blueprint.realWorldPrefix')}
                {story.incident.realWorldCase}
              </div>
            </>
          )}

          {act === 'ACT2' && currentStep && (
            <>
              <div className="story-sub-title">
                🛡️{' '}
                {t('blueprint.stepLabel', {
                  cur: stepIdx + 1,
                  total: stepCount,
                  title: currentStep.title,
                })}
                <span className="story-transform-hint">
                  🔴 {t('blueprint.transformHint')}
                </span>
              </div>
              <div>{currentStep.narration}</div>
            </>
          )}

          {act === 'ACT3' && story && (
            <>
              <div className="story-sub-title">✅ {story.aftermath.statusLabel}</div>
              <div>{story.aftermath.narration}</div>
              <div className="story-case-tag peace">
                {story.aftermath.industryResult}
              </div>
            </>
          )}

          {act === 'INTERACTIVE' && (
            <>
              <strong>{selectedNode?.label}：</strong>
              <span>{selectedNode?.role}</span>
            </>
          )}
        </div>

        {/* Manual-First Player Controls + Optional Auto-Play */}
        {story && (
          <div className="story-controls-bar">
            <button
              className="cr-btn story-ctrl-btn"
              disabled={slideIdx === 0}
              onClick={goPrev}
            >
              <ArrowLeft size={14} /> {t('blueprint.prevBtn')}
            </button>

            <div className="story-progress-track">
              <div
                className="story-progress-fill"
                style={{ width: `${overallPct}%` }}
              />
              {autoPlay && !interactive && (
                <div
                  className="story-dwell-bar"
                  style={{ width: `${slideProgressPct}%` }}
                />
              )}
            </div>

            {!interactive ? (
              <>
                <button
                  className={`cr-btn story-ctrl-btn ${autoPlay ? 'autoplay-on' : ''}`}
                  onClick={() => setAutoPlay((v) => !v)}
                >
                  {autoPlay ? <Pause size={13} /> : <Play size={13} />}
                  <span>
                    {autoPlay ? t('blueprint.autoPlaying') : t('blueprint.autoPlay')}
                  </span>
                </button>
                <button
                  className="cr-btn story-next-btn"
                  onClick={goNext}
                >
                  <span>{t('blueprint.nextBtn')}</span>
                  <ArrowRight size={14} />
                </button>
                <button
                  className="cr-btn story-skip-btn"
                  onClick={handleSkip}
                >
                  <FastForward size={13} /> {t('blueprint.skipBtn')}
                </button>
              </>
            ) : (
              <button className="cr-btn story-ctrl-btn" onClick={handleReplay}>
                <RotateCcw size={14} /> {t('blueprint.replayBtn')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
