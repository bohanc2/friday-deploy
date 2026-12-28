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
import { localizeCombatText, localizeEntityName } from '../i18n/combatText';
import { CARDS_EN } from '../i18n/data/cardsEn';
import { useI18n } from '../i18n/useI18n';
import { BattleLogEntry } from '../types/game';
import { CardArt } from './CardArt';

interface Props {
  entries: BattleLogEntry[];
  isChaosMode?: boolean;
}

interface HoveredState {
  entry: BattleLogEntry;
  top: number;
}

function localizeResultText(
  entry: BattleLogEntry,
  locale: 'en' | 'zh-TW',
  isChaosMode = false
): string {
  let out = entry.resultText;
  if (isChaosMode) {
    out = out
      .replace(/Boss -(\d+) HP/g, locale === 'en' ? 'Architect SLA -$1' : '架構師 SLA -$1')
      .replace(/^SLA -(\d+)/, locale === 'en' ? 'Chaos Pressure -$1' : '混亂壓力 -$1');
  }
  if (locale !== 'en') return out;
  if (entry.sourceTemplateId && CARDS_EN[entry.sourceTemplateId]?.shortHint && entry.actionType === 'SPELL') {
    return CARDS_EN[entry.sourceTemplateId].shortHint;
  }
  return localizeCombatText(out, locale);
}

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
    case 'MANUAL_HOTFIX':
      return <Wrench size={16} color={entry.actionType === 'MANUAL_HOTFIX' ? '#fda4af' : '#fef08a'} />;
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

export const HistoryBar: React.FC<Props> = ({ entries, isChaosMode = false }) => {
  const { locale, t } = useI18n();
  const [hovered, setHovered] = useState<HoveredState | null>(null);

  const actionLabel = (type: BattleLogEntry['actionType']): string => {
    switch (type) {
      case 'PLAY_CARD':
        return t('history.actPlay');
      case 'ATTACK':
        return t('history.actAttack');
      case 'SPELL':
        return t('history.actSpell');
      case 'SCALE_UP':
        return t('history.actScaleUp');
      case 'COMBO':
        return t('history.actCombo');
      case 'FATIGUE':
        return t('history.actFatigue');
      case 'CIRCUIT_BREAKER':
        return t('history.actCb');
      case 'MANUAL_HOTFIX':
        return t('history.actManualHotfix');
    }
  };

  // Show newest entries first so the latest combat action is always visible at the top
  const ordered = [...entries].reverse();

  return (
    <aside className="history-bar" aria-label={t('history.title')}>
      <div className="history-bar-header" title={t('history.title')}>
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
                  <div className="history-turn-pill">
                    {t('history.turnTag', { turn: entry.turn })}
                  </div>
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
          <div className="hist-pop-turn">
            {t('common.turn', { turn: hovered.entry.turn })}
          </div>

          <div className="hist-pop-flow">
            <div className="hist-pop-node">
              <div className="hist-pop-icon">{renderTileVisual(hovered.entry)}</div>
              <span>
                {localizeEntityName(
                  hovered.entry.sourceName,
                  hovered.entry.sourceTemplateId,
                  locale
                )}
              </span>
            </div>

            {hovered.entry.targetName && (
              <>
                <div className="hist-pop-action">
                  <ArrowRight size={13} />
                  <span>{actionLabel(hovered.entry.actionType)}</span>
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
                  <span>
                    {localizeEntityName(
                      hovered.entry.targetName,
                      hovered.entry.targetTemplateId,
                      locale
                    )}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="hist-pop-result">
            {localizeResultText(hovered.entry, locale, isChaosMode)}
          </div>
        </div>
      )}
    </aside>
  );
};
