import React, { useState } from 'react';
import { Network, X } from 'lucide-react';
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

export const BlueprintViewer: React.FC<Props> = ({ stage, onClose }) => {
  const blueprint = CHAPTER_BLUEPRINTS[stage];
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    blueprint.nodes[0]?.id ?? ''
  );
  const selectedNode = blueprint.nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="blueprint-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="blueprint-header">
          <div className="blueprint-title-row">
            <Network size={20} color="#facc15" />
            <span className="cr-title">
              {blueprint.chapter} 架構藍圖 · {blueprint.title}
            </span>
          </div>
          <button className="cr-btn icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="blueprint-svg-wrap">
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
            </defs>

            {blueprint.edges.map((edge, idx) => {
              const from = blueprint.nodes.find((n) => n.id === edge.from);
              const to = blueprint.nodes.find((n) => n.id === edge.to);
              if (!from || !to) return null;
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2 - 8;
              return (
                <g key={idx}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="#1e1b4b"
                    strokeWidth="3"
                    markerEnd="url(#bp-arrow)"
                  />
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
              const isSelected = node.id === selectedNodeId;
              const fill = NODE_COLORS[node.kind];
              return (
                <g
                  key={node.id}
                  className="bp-node-group"
                  onClick={() => setSelectedNodeId(node.id)}
                >
                  <rect
                    x={node.x - 48}
                    y={node.y - 22}
                    width="96"
                    height="44"
                    rx="12"
                    fill={fill}
                    stroke={isSelected ? '#ef4444' : '#1e1b4b'}
                    strokeWidth={isSelected ? 4 : 3}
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
        </div>

        <div className="blueprint-role-box">
          <strong>{selectedNode?.label}：</strong>
          <span>{selectedNode?.role}</span>
        </div>
      </div>
    </div>
  );
};
