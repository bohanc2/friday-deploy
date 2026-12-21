import React, { useState } from 'react';
import { AlertTriangle, Check, Save, Settings, Trash2, X } from 'lucide-react';
import { MAX_PLAYER_NAME_LENGTH } from '../utils/settings';

interface Props {
  playerName: string;
  onSaveName: (name: string) => void;
  onResetProgress: (keepPlayerName: boolean) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  playerName,
  onSaveName,
  onResetProgress,
  onClose,
}) => {
  const [draftName, setDraftName] = useState(playerName);
  const [savedToast, setSavedToast] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [keepNameOnReset, setKeepNameOnReset] = useState(true);

  const canConfirmReset = confirmInput.trim().toUpperCase() === 'RESET';

  const handleSave = () => {
    onSaveName(draftName);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="settings-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="遊戲設定"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <div className="settings-title-row">
            <Settings size={20} color="#facc15" />
            <h2 className="cr-title" style={{ fontSize: '1.1rem', margin: 0 }}>
              系統設定
            </h2>
          </div>
          <button
            className="cr-btn icon-btn"
            onClick={onClose}
            aria-label="關閉設定"
          >
            <X size={15} />
          </button>
        </div>

        {/* Engineer Name */}
        <section className="settings-section">
          <label className="settings-label" htmlFor="player-name-input">
            工程師玩家姓名（用於 P0 檢討報告簽署、戰報與個人標示）
          </label>
          <div className="settings-name-row">
            <input
              id="player-name-input"
              type="text"
              maxLength={MAX_PLAYER_NAME_LENGTH}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              placeholder="輸入工程師姓名"
              className="settings-text-input"
            />
            <span className="settings-char-count">
              {draftName.length}/{MAX_PLAYER_NAME_LENGTH}
            </span>
            <button className="cr-btn settings-save-btn" onClick={handleSave}>
              {savedToast ? <Check size={14} /> : <Save size={14} />}
              <span>{savedToast ? '已儲存' : '儲存'}</span>
            </button>
          </div>
        </section>

        {/* Danger Zone: Reset Progress */}
        <section className="settings-danger-zone">
          <div className="settings-danger-head">
            <AlertTriangle size={16} color="#fca5a5" />
            <span>危險操作區</span>
          </div>

          {!confirmOpen ? (
            <div className="settings-reset-row">
              <span className="settings-danger-desc">
                清空本機存檔並回到標題畫面重新開始。
              </span>
              <button
                className="cr-btn settings-reset-btn"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 size={14} />
                <span>重置所有遊戲進度</span>
              </button>
            </div>
          ) : (
            <div className="settings-confirm-box" role="alertdialog" aria-label="確認重置進度">
              <div className="settings-confirm-text">
                確定要永久清除以下資料嗎？此操作無法復原：
              </div>
              <ul className="settings-wipe-list">
                <li>16 關戰役解鎖進度與 S / A / B 評級紀錄</li>
                <li>所有自訂 20 張牌組</li>
                <li>獎盃數量與架構師商店已購買商品／主題</li>
                <li>隱藏成就、無盡最高波次與每日 P0 連續打卡天數</li>
              </ul>

              <label className="settings-keep-checkbox">
                <input
                  type="checkbox"
                  checked={keepNameOnReset}
                  onChange={(e) => setKeepNameOnReset(e.target.checked)}
                />
                <span>保留目前的工程師姓名（{playerName}）</span>
              </label>

              <div className="settings-confirm-input-row">
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder="輸入 RESET 以啟用清除"
                  className="settings-text-input danger"
                />
                <button
                  className="cr-btn settings-cancel-btn"
                  onClick={() => {
                    setConfirmOpen(false);
                    setConfirmInput('');
                  }}
                >
                  取消
                </button>
                <button
                  className={`cr-btn settings-reset-btn ${canConfirmReset ? '' : 'is-disabled'}`}
                  disabled={!canConfirmReset}
                  onClick={() => {
                    if (!canConfirmReset) return;
                    onResetProgress(keepNameOnReset);
                  }}
                >
                  確認徹底清除
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
