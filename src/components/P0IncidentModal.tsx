import React from 'react';
import { FileText, RotateCcw } from 'lucide-react';
import { GameState } from '../types/game';

interface Props {
  state: GameState;
  playerName: string;
  trophyLost: number;
  onReturnMap: () => void;
  onRetry: () => void;
}

function getIncidentCause(state: GameState): string {
  const lastLossLog = [...state.battleLog]
    .reverse()
    .find(
      (e) =>
        e.resultText.includes('SLA -') ||
        e.actionType === 'FATIGUE' ||
        e.resultText.includes('穿透')
    );
  if (lastLossLog) {
    if (lastLossLog.actionType === 'FATIGUE') {
      return `牌庫資源耗盡（Fatigue 雪崩），最後一次觸發 ${lastLossLog.resultText}`;
    }
    return `遭「${lastLossLog.sourceName}」擊穿最後一道 SLA 防線（${lastLossLog.resultText}）`;
  }
  return `在「${state.boss.name}」高併發衝擊下發生全站不可用事故（SLA 歸零）`;
}

export const P0IncidentModal: React.FC<Props> = ({
  state,
  playerName,
  trophyLost,
  onReturnMap,
  onRetry,
}) => {
  const cause = getIncidentCause(state);

  return (
    <div className="modal-backdrop">
      <div className="p0-report-card" role="dialog" aria-label="P0 重大事故檢討報告">
        <div className="p0-stamp" aria-hidden="true">
          APPROVED
        </div>

        <div className="p0-header-bar">
          <FileText size={20} color="#991b1b" />
          <div>
            <div className="p0-doc-code">DOC-ID: P0-FRI-1700 · CONFIDENTIAL</div>
            <h2 className="p0-title">P0 重大事故檢討報告暨離職申請書</h2>
          </div>
        </div>

        <div className="p0-meta-grid">
          <div className="p0-meta-cell">
            <span className="p0-label">事故關卡</span>
            <span className="p0-val">
              Stage {state.stage} · {state.boss.chapter}
            </span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">簽署條款</span>
            <span className="p0-val p0-red">99.999% SLA（年停機 &lt; 5 分鐘）</span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">實際存活</span>
            <span className="p0-val">僅撐過 {state.turn} 回合（遠超年度配額）</span>
          </div>
          <div className="p0-meta-cell">
            <span className="p0-label">獎盃懲罰</span>
            <span className="p0-val p0-red">
              {trophyLost < 0 ? `${trophyLost} 🏆（雙倍扣除）` : '0 🏆（已扣至谷底）'}
            </span>
          </div>
        </div>

        <div className="p0-cause-box">
          <div className="p0-cause-label">根因分析（Root Cause Analysis）</div>
          <div className="p0-cause-text">{cause}</div>
        </div>

        <div className="p0-sign-note">
          簽署負責人：<strong>{playerName}</strong> ｜ 備註：由於您於第 3 回合後自信簽下五個九並放棄熔斷保護，值班團隊與咖啡機已提出聯合抗議。
        </div>

        <div className="review-actions">
          <button className="cr-btn restart-btn" onClick={onReturnMap}>
            返回地圖檢討
          </button>
          <button className="cr-btn p0-retry-btn" onClick={onRetry}>
            <RotateCcw size={15} /> 重整旗鼓再戰
          </button>
        </div>
      </div>
    </div>
  );
};
