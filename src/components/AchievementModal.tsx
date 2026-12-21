import React from 'react';
import { Lock, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, AchievementId } from '../data/achievements';

interface Props {
  unlockedIds: AchievementId[];
  onClose: () => void;
}

export const AchievementModal: React.FC<Props> = ({ unlockedIds, onClose }) => {
  const unlockedSet = new Set(unlockedIds);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="achievement-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="achievement-modal-header">
          <div className="achievement-title-row">
            <Trophy size={22} color="#fef08a" fill="#f59e0b" />
            <span className="cr-title">
              隱藏成就（{unlockedIds.length} / {ACHIEVEMENTS.length}）
            </span>
          </div>
          <button className="cr-btn icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="achievement-list-grid">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`ach-card ${isUnlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="ach-card-head">
                  {isUnlocked ? (
                    <Trophy size={16} color="#92400e" fill="#f59e0b" />
                  ) : (
                    <Lock size={15} color="#94a3b8" />
                  )}
                  <span className="ach-card-title">
                    {isUnlocked ? ach.title : '???'}
                  </span>
                </div>

                {isUnlocked ? (
                  <>
                    <div className="ach-how">{ach.howUnlocked}</div>
                    <div className="ach-event">{ach.realWorldEvent}</div>
                  </>
                ) : (
                  <div className="ach-hint">線索：{ach.hint}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
