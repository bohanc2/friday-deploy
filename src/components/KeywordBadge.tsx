import React from 'react';
import {
  AlertTriangle,
  Copy,
  DatabaseZap,
  Gauge,
  Shield,
  Split,
} from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { KEYWORD_BADGES, Keyword } from '../types/game';

interface Props {
  keyword: Keyword;
}

const ICONS: Record<Keyword, React.ReactNode> = {
  Taunt: <Split size={12} />,
  Shield: <Shield size={12} />,
  Buffer: <DatabaseZap size={12} />,
  Reborn: <Copy size={12} />,
  Block: <Gauge size={12} />,
  Debt: <AlertTriangle size={12} />,
};

export const KeywordBadge: React.FC<Props> = ({ keyword }) => {
  const { t } = useI18n();
  const meta = KEYWORD_BADGES[keyword];
  return (
    <span className="keyword-badge" style={{ color: meta.color }}>
      {ICONS[keyword]}
      {t(`keywords.${keyword}`)}
    </span>
  );
};
