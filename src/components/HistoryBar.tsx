import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ScrollText,
  Sparkles,
  Swords,
  Wrench,
  Zap,
} from 'lucide-react';
import { BattleLogEntry } from '../types/game';
import { CardArt } from './CardArt';

interface Props {
  entries: BattleLogEntry[];
}

interface HoveredState {
  entry: BattleLogEntry;
  top: number;
}

const ACTION_LABELS: Record<BattleLogEntry['actionType'], string> = {
  PLAY_CARD: '部署',
  ATTACK: '攻擊',
  SPELL: '施放',
  SCALE_UP: '強化',
  COMBO: '連動',
  FATIGUE: '疲勞',
  CIRCUIT_BREAKER: '觸發',
};

function renderTileVisual(entry: BattleLogEntry) {
  if (entry.sourceTemplateId) {
    return (
      <CardArt
        card={{
          templateId: entry.sourceTemplateId,
          faction: entry.actor === 'BOSS' ? 'BOSS' : 'PLAYER',
          kind: entry.actionType === 'SPELL' ? 'SPELL' : 'MINION',
        }}
        size={18}
      />
    );
  }
  switch (entry.actionType) {
    case 'SCALE_UP':
      return <Wrench size={16} color="#fef08a" />;
    case 'COMBO':
      return <Sparkles size={16} color="#fde047" />;
    case 'CIRCUIT_BREAKER':
      return <Zap size={16} color="#facc15" />;
    case 'FATIGUE':
      return <AlertTriangle size={16} color="#fca5a5" />;
    default:
      return <Swords size={16} color="#fff" />;
  }
}

export const HistoryBar: React.FC<Props> = ({ entries }) => {
  const [hovered, setHovered] = useState<HoveredState | null>(null);

  // Show newest entries first so the latest combat action is always visible at the top
  const ordered = [...entries].reverse();

  return (
    <aside className="history-bar" aria-label="戰鬥歷史紀錄">
      <div className="history-bar-header" title="戰鬥歷史">
        <ScrollText size={14} color="#fde047" />
      </div>

      <div className="history-bar-scroll">
        {ordered.length === 0 ? (
          <div className="history-empty">—</div>
        ) : (
          ordered.map((entry, idx) => {
            const prev = idx > 0 ? ordered[idx - 1] : null;
            const showTurnDivider = !prev || prev.turn !== entry.turn;
            const actorClass =
              entry.actor === 'PLAYER'
                ? 'hist-player'
                : entry.actor === 'BOSS'
                  ? 'hist-boss'
                  : 'hist-system';

            return (
              <React.Fragment key={entry.id}>
                {showTurnDivider && (
                  <div className="history-turn-pill">T{entry.turn}</div>
                )}
                <div
                  className={`history-tile ${actorClass}`}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clampedTop = Math.min(
                      window.innerHeight - 132,
                      Math.max(16, rect.top + rect.height / 2 - 48)
                    );
                    setHovered({ entry, top: clampedTop });
                  }}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div className="history-tile-inner">
                    {renderTileVisual(entry)}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      {hovered && (
        <div
          className={`history-popover ${
            hovered.entry.actor === 'BOSS'
              ? 'pop-boss'
              : hovered.entry.actor === 'SYSTEM'
                ? 'pop-system'
                : 'pop-player'
          }`}
          style={{ top: `${hovered.top}px` }}
        >
          <div className="hist-pop-turn">第 {hovered.entry.turn} 回合</div>

          <div className="hist-pop-flow">
            <div className="hist-pop-node">
              <div className="hist-pop-icon">{renderTileVisual(hovered.entry)}</div>
              <span>{hovered.entry.sourceName}</span>
            </div>

            {hovered.entry.targetName && (
              <>
                <div className="hist-pop-action">
                  <ArrowRight size={13} />
                  <span>{ACTION_LABELS[hovered.entry.actionType]}</span>
                </div>
                <div className="hist-pop-node">
                  {hovered.entry.targetTemplateId && (
                    <div className="hist-pop-icon">
                      <CardArt
                        card={{
                          templateId: hovered.entry.targetTemplateId,
                          faction: hovered.entry.actor === 'BOSS' ? 'PLAYER' : 'BOSS',
                          kind: 'MINION',
                        }}
                        size={16}
                      />
                    </div>
                  )}
                  <span>{hovered.entry.targetName}</span>
                </div>
              </>
            )}
          </div>

          <div className="hist-pop-result">{hovered.entry.resultText}</div>
        </div>
      )}
    </aside>
  );
};
