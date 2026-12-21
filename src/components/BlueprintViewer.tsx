import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FastForward,
  Network,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { sfx } from '../audio/sfx';
import { CHAPTER_BLUEPRINTS } from '../data/learning';
import { BlueprintNode, StageNumber } from '../types/game';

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

const ACT1_MS = 3500;
const ACT2_MS = 7200;
const ACT3_MS = 3000;
const TOTAL_MS = ACT1_MS + ACT2_MS + ACT3_MS; // 13.7s total cinematic story

type StoryAct = 'ACT1' | 'ACT2' | 'ACT3' | 'INTERACTIVE';

export const BlueprintViewer: React.FC<Props> = ({ stage, onClose }) => {
  const blueprint = CHAPTER_BLUEPRINTS[stage];
  const story = blueprint.story;
  const stepCount = story?.resolutionSteps.length ?? 0;

  const [elapsedMs, setElapsedMs] = useState(0);
  const [playing, setPlaying] = useState(Boolean(story));
  const [interactive, setInteractive] = useState(!story);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    blueprint.nodes[0]?.id ?? ''
  );

  const lastCueRef = useRef<string>('');

  const { act, stepIdx } = useMemo((): { act: StoryAct; stepIdx: number } => {
    if (interactive || !story) return { act: 'INTERACTIVE', stepIdx: stepCount - 1 };
    if (elapsedMs < ACT1_MS) return { act: 'ACT1', stepIdx: -1 };
    if (elapsedMs < ACT1_MS + ACT2_MS) {
      const ratio = (elapsedMs - ACT1_MS) / ACT2_MS;
      const idx = Math.min(stepCount - 1, Math.floor(ratio * Math.max(1, stepCount)));
      return { act: 'ACT2', stepIdx: idx };
    }
    if (elapsedMs < TOTAL_MS) return { act: 'ACT3', stepIdx: stepCount - 1 };
    return { act: 'INTERACTIVE', stepIdx: stepCount - 1 };
  }, [elapsedMs, interactive, story, stepCount]);

  // Smooth tick timer for cinematic playback
  useEffect(() => {
    if (!playing || interactive || !story) return;
    const tick = setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= TOTAL_MS) {
          setPlaying(false);
          setInteractive(true);
          return TOTAL_MS;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(tick);
  }, [playing, interactive, story]);

  // Trigger audio cues exactly once per act / step transition
  useEffect(() => {
    if (!playing || !story) return;
    const cueKey = act === 'ACT2' ? `ACT2_${stepIdx}` : act;
    if (lastCueRef.current === cueKey) return;
    lastCueRef.current = cueKey;

    if (act === 'ACT1') sfx.playStoryAlert();
    else if (act === 'ACT2' && stepIdx >= 0) sfx.playStoryStep(stepIdx);
    else if (act === 'ACT3') sfx.playStoryAftermath();
  }, [act, stepIdx, playing, story]);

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

  const handleReplay = () => {
    lastCueRef.current = '';
    setInteractive(false);
    setElapsedMs(0);
    setPlaying(true);
  };

  const handleSkip = () => {
    setPlaying(false);
    setElapsedMs(TOTAL_MS);
    setInteractive(true);
  };

  const jumpToAct = (target: 'ACT1' | 'ACT2' | 'ACT3') => {
    lastCueRef.current = '';
    setInteractive(false);
    if (target === 'ACT1') setElapsedMs(0);
    else if (target === 'ACT2') setElapsedMs(ACT1_MS + 50);
    else setElapsedMs(ACT1_MS + ACT2_MS + 50);
    setPlaying(true);
  };

  const selectedNode = blueprint.nodes.find((n) => n.id === selectedNodeId);
  const progressPct = interactive
    ? 100
    : Math.min(100, Math.round((elapsedMs / TOTAL_MS) * 100));

  const currentStep = act === 'ACT2' && stepIdx >= 0 ? story?.resolutionSteps[stepIdx] : null;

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
              {blueprint.chapter} 架構小劇場 · {blueprint.title}
            </span>
          </div>
          <button className="cr-btn icon-btn" onClick={onClose}>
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
              Act 1 危機起因
            </button>
            <button
              className={`story-act-pill ${act === 'ACT2' ? 'is-now build' : ''}`}
              onClick={() => jumpToAct('ACT2')}
            >
              Act 2 架構反擊
            </button>
            <button
              className={`story-act-pill ${act === 'ACT3' ? 'is-now peace' : ''}`}
              onClick={() => jumpToAct('ACT3')}
            >
              Act 3 戰後後續
            </button>
            {act === 'INTERACTIVE' && (
              <span className="story-act-pill is-now interactive">
                🖱️ 互動藍圖模式（點擊節點複習）
              </span>
            )}
          </div>
        )}

        {/* Main Visual Stage */}
        <div className="blueprint-svg-wrap">
          {act === 'ACT1' && story ? (
            <div className="story-act1-stage">
              <div className="act1-alarm-tag">🚨 P0 事故警報爆發！</div>
              <svg viewBox="0 0 520 175" className="blueprint-svg">
                {/* Smoking overloaded single server */}
                <g className="act1-server-shake">
                  <g className="act1-smoke">
                    <circle cx="330" cy="40" r="14" fill="#94a3b8" stroke="#1e1b4b" strokeWidth="2.5" opacity="0.9" />
                    <circle cx="352" cy="24" r="11" fill="#cbd5e1" stroke="#1e1b4b" strokeWidth="2" opacity="0.82" />
                    <circle cx="312" cy="22" r="9" fill="#64748b" stroke="#1e1b4b" strokeWidth="2" opacity="0.85" />
                  </g>
                  <rect
                    x="284"
                    y="56"
                    width="96"
                    height="92"
                    rx="14"
                    fill="#dc2626"
                    stroke="#1e1b4b"
                    strokeWidth="4"
                  />
                  <rect x="298" y="72" width="68" height="14" rx="4" fill="#450a0a" />
                  <circle cx="310" cy="79" r="3.5" fill="#facc15" />
                  <rect x="298" y="96" width="68" height="14" rx="4" fill="#450a0a" />
                  <circle cx="310" cy="103" r="3.5" fill="#f87171" />
                  <text
                    x="332"
                    y="134"
                    textAnchor="middle"
                    fill="#fef08a"
                    fontSize="12"
                    fontWeight="900"
                  >
                    CPU 100%!
                  </text>
                </g>

                {/* Red slamming traffic orbs */}
                {[0, 0.35, 0.7, 1.05, 1.4].map((delay, idx) => {
                  const yPos = 66 + idx * 18;
                  return (
                    <circle key={idx} r="9" fill="#ef4444" stroke="#fef08a" strokeWidth="2">
                      <animateMotion
                        dur="1.2s"
                        begin={`${delay}s`}
                        repeatCount="indefinite"
                        path={`M 30 ${yPos} L 284 102`}
                      />
                    </circle>
                  );
                })}
                <text x="58" y="44" fill="#991b1b" fontSize="13" fontWeight="900">
                  洪峰流量 10x
                </text>
              </svg>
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
                  <path d="M0,0 L0,6 L8,3 z" fill="#ea580c" />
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
                const stroke = isActive ? '#ea580c' : isLit ? '#1e1b4b' : '#cbd5e1';
                const showPacket = act === 'ACT2' ? isLit : act === 'ACT3';

                return (
                  <g key={idx} opacity={isLit ? 1 : 0.25}>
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
                        fill={act === 'ACT3' ? '#22c55e' : '#facc15'}
                        stroke="#1e1b4b"
                        strokeWidth="1.5"
                      >
                        <animateMotion
                          dur={isActive ? '0.95s' : '1.45s'}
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
                    key={node.id}
                    className={`bp-node-group ${isActive ? 'bp-node-pop' : ''}`}
                    opacity={isLit ? 1 : 0.22}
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
                        stroke="#facc15"
                        strokeWidth="4"
                        opacity="0.9"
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
                真實歷史原型：{story.incident.realWorldCase}
              </div>
            </>
          )}

          {act === 'ACT2' && currentStep && (
            <>
              <div className="story-sub-title">
                🛡️ Step {stepIdx + 1}/{stepCount} · {currentStep.title}
              </div>
              <div>{currentStep.narration}</div>
            </>
          )}

          {act === 'ACT3' && story && (
            <>
              <div className="story-sub-title">{story.aftermath.statusLabel}</div>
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

        {/* Compact Player Controls */}
        {story && (
          <div className="story-controls-bar">
            <button
              className="cr-btn story-ctrl-btn"
              onClick={() => {
                if (interactive) handleReplay();
                else setPlaying((p) => !p);
              }}
            >
              {interactive ? (
                <>
                  <RotateCcw size={14} /> 重播故事
                </>
              ) : playing ? (
                <>
                  <Pause size={14} /> 暫停
                </>
              ) : (
                <>
                  <Play size={14} /> 播放
                </>
              )}
            </button>

            <div className="story-progress-track">
              <div
                className="story-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
              <span
                className="story-seg-dot"
                style={{ left: `${(ACT1_MS / TOTAL_MS) * 100}%` }}
                title="Act 2 架構反擊"
              />
              <span
                className="story-seg-dot"
                style={{ left: `${((ACT1_MS + ACT2_MS) / TOTAL_MS) * 100}%` }}
                title="Act 3 戰後後續"
              />
            </div>

            {!interactive ? (
              <button className="cr-btn story-skip-btn" onClick={handleSkip}>
                <FastForward size={14} /> 跳過動畫
              </button>
            ) : (
              <button className="cr-btn story-ctrl-btn" onClick={handleReplay}>
                <RotateCcw size={14} /> 重溫
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
