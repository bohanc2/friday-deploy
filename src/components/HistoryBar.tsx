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
import { CARDS_EN } from '../i18n/data/cardsEn';
import { useI18n } from '../i18n/useI18n';
import { BattleLogEntry } from '../types/game';
import { CardArt } from './CardArt';

interface Props {
  entries: BattleLogEntry[];
}

interface HoveredState {
  entry: BattleLogEntry;
  top: number;
}

const TARGET_EN: Record<string, string> = {
  '我方場地': 'Your Board',
  '敵方場地': 'Enemy Board',
  '戰場': 'Arena',
  '熔斷保護': 'Circuit Breaker',
  '流派共鳴': 'Archetype Resonance',
  '牌庫耗盡': 'Deck Exhausted',
};

function localizeEntityName(
  name: string,
  templateId: string | undefined,
  locale: 'en' | 'zh-TW'
): string {
  if (locale !== 'en') return name;
  if (templateId && CARDS_EN[templateId]?.name) {
    return CARDS_EN[templateId].name!;
  }
  return TARGET_EN[name] ?? name.replace('共鳴! ', 'Resonance! ').replace('邊緣快取首攻', 'Edge Cache first hit').replace('非同步削峰', 'Async Peak-Shave').replace('高可用多活', 'Multi-Active HA');
}

function localizeResultText(
  entry: BattleLogEntry,
  locale: 'en' | 'zh-TW'
): string {
  if (locale !== 'en') return entry.resultText;
  if (entry.sourceTemplateId && CARDS_EN[entry.sourceTemplateId]?.shortHint && entry.actionType === 'SPELL') {
    return CARDS_EN[entry.sourceTemplateId].shortHint;
  }
  return entry.resultText
    .replace('部署 ', 'Deploy ')
    .replace('（擊破）', ' (KO)')
    .replace('擊破', 'KO')
    .replace('陣亡', 'Destroyed')
    .replace('破盾', 'Shield Break')
    .replace('架構鏈', 'Chain')
    .replace('抽 2 牌 +2 金幣', 'Draw 2 +2 Budget')
    .replace('抽1牌', 'Draw 1')
    .replace('穿透', 'piercing')
    .replace('全體+1攻', '+1 ATK all')
    .replace('共鳴! 邊緣快取首攻 -2', 'Resonance! Edge Cache -2 first hit')
    .replace('共鳴! 高可用多活', 'Resonance! Multi-Active HA')
    .replace('共鳴! 非同步削峰', 'Resonance! Async Peak-Shave')
    .replace('補滿快取', 'Cache full');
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
            {localizeResultText(hovered.entry, locale)}
          </div>
        </div>
      )}
    </aside>
  );
};
