import React from 'react';
import { Lock, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, AchievementId } from '../data/achievements';
import { getLocalizedAchievement } from '../i18n/localize';
import { useI18n } from '../i18n/useI18n';

interface Props {
  unlockedIds: AchievementId[];
  onClose: () => void;
}

export const AchievementModal: React.FC<Props> = ({ unlockedIds, onClose }) => {
  const { locale, t } = useI18n();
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
              {t('achievements.modalTitle', {
                unlocked: unlockedIds.length,
                total: ACHIEVEMENTS.length,
              })}
            </span>
          </div>
          <button className="cr-btn icon-btn" onClick={onClose} aria-label={t('common.close')}>
            <X size={15} />
          </button>
        </div>

        <div className="achievement-list-grid">
          {ACHIEVEMENTS.map((raw) => {
            const ach = getLocalizedAchievement(raw, locale);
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
                    {isUnlocked ? ach.title : t('achievements.lockedTitle')}
                  </span>
                </div>

                {isUnlocked ? (
                  <>
                    <div className="ach-how">{ach.howUnlocked}</div>
                    <div className="ach-event">{ach.realWorldEvent}</div>
                  </>
                ) : (
                  <div className="ach-hint">
                    {t('achievements.lockedHint', { hint: ach.hint })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
