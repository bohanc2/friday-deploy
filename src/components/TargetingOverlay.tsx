import React from 'react';
import { CombatPreview } from '../types/game';

interface Point {
  x: number;
  y: number;
}

interface Props {
  start: Point | null;
  end: Point | null;
  preview: CombatPreview | null;
  isValidTarget: boolean;
}

function formatOutcome(
  dies: boolean,
  reborns: boolean,
  shieldBreaks: boolean,
  afterDef: number
): string {
  if (shieldBreaks) return '破盾';
  if (reborns) return '復活(1)';
  if (dies) return '✕ 陣亡';
  return `剩 ${afterDef} 耐久`;
}

export const TargetingOverlay: React.FC<Props> = ({
  start,
  end,
  preview,
  isValidTarget,
}) => {
  if (!start || !end) return null;

  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2 - 42;
  const pathD = `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;
  const strokeColor = preview ? (isValidTarget ? '#38bdf8' : '#ef4444') : '#fbbf24';

  const labelX = (start.x + 2 * midX + end.x) / 4;
  const labelY = (start.y + 2 * midY + end.y) / 4;

  return (
    <div className="targeting-overlay" aria-hidden="true">
      <svg className="targeting-svg">
        <defs>
          <marker
            id="atk-arrow"
            markerWidth="10"
            markerHeight="10"
            refX="7"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L9,3 z" fill={strokeColor} />
          </marker>
        </defs>
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4"
          strokeDasharray="10 6"
          markerEnd="url(#atk-arrow)"
          strokeLinecap="round"
        />
        <circle cx={start.x} cy={start.y} r="6" fill={strokeColor} />
      </svg>

      {preview && isValidTarget && (
        <div
          className="targeting-preview-pill"
          style={{ left: `${labelX}px`, top: `${labelY}px` }}
        >
          {preview.isBossTarget ? (
            <span className="pv-boss">
              直擊 Boss -{preview.defenderDamageTaken} HP
              {preview.chainMultiplier && preview.chainMultiplier > 1
                ? ` (×${preview.chainMultiplier.toFixed(1)})`
                : ''}
            </span>
          ) : (
            <>
              {preview.chainMultiplier && preview.chainMultiplier > 1 && (
                <>
                  <span className="pv-chain">×{preview.chainMultiplier.toFixed(1)}</span>
                  <span className="pv-sep">|</span>
                </>
              )}
              <span className={preview.attackerDies ? 'pv-die' : 'pv-ok'}>
                我方：
                {formatOutcome(
                  preview.attackerDies,
                  preview.attackerReborns,
                  preview.attackerShieldBreaks,
                  preview.attackerAfterDef
                )}
              </span>
              <span className="pv-sep">|</span>
              <span className={preview.defenderDies ? 'pv-kill' : 'pv-ok'}>
                敵方：
                {formatOutcome(
                  preview.defenderDies,
                  preview.defenderReborns,
                  preview.defenderShieldBreaks,
                  preview.defenderAfterDef
                )}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
