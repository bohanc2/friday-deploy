import React from 'react';
import {
  Database,
  Flame,
  Network,
  ShieldAlert,
  Wifi,
  Zap,
} from 'lucide-react';
import { PROBLEM_TAG_META } from '../data/problemTags';
import { useI18n } from '../i18n/useI18n';
import { ProblemTag } from '../types/game';

interface Props {
  tag: ProblemTag;
  mode?: 'solve' | 'threat';
  compact?: boolean;
  reason?: string;
}

function renderTagIcon(iconKey: (typeof PROBLEM_TAG_META)[ProblemTag]['iconKey'], size: number) {
  switch (iconKey) {
    case 'shield-alert':
      return <ShieldAlert size={size} strokeWidth={2.5} />;
    case 'zap':
      return <Zap size={size} strokeWidth={2.5} />;
    case 'flame':
      return <Flame size={size} strokeWidth={2.5} />;
    case 'database':
      return <Database size={size} strokeWidth={2.5} />;
    case 'network':
      return <Network size={size} strokeWidth={2.5} />;
    case 'wifi':
      return <Wifi size={size} strokeWidth={2.5} />;
  }
}

export const ProblemTagBadge: React.FC<Props> = ({
  tag,
  mode = 'solve',
  compact = false,
  reason,
}) => {
  const { locale } = useI18n();
  const meta = PROBLEM_TAG_META[tag];
  const label = compact
    ? locale === 'zh-TW'
      ? meta.shortZh
      : meta.shortEn
    : locale === 'zh-TW'
      ? meta.labelZh
      : meta.labelEn;
  const fullLabel = locale === 'zh-TW' ? meta.labelZh : meta.labelEn;
  const titleText = reason ? `${fullLabel}: ${reason}` : fullLabel;

  return (
    <span
      className={`ptag-chip ptag-${mode} ${compact ? 'is-compact' : ''}`}
      style={{
        color: meta.color,
        borderColor: mode === 'threat' ? meta.color : `${meta.color}88`,
        backgroundColor: meta.bg,
      }}
      title={titleText}
    >
      {renderTagIcon(meta.iconKey, compact ? 9 : 11)}
      <span>{label}</span>
    </span>
  );
};
