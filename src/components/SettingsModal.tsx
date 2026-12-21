import React, { useState } from 'react';
import { AlertTriangle, Check, Globe, Save, Settings, Trash2, Volume2, X } from 'lucide-react';
import { LOCALE_NATIVE_LABELS } from '../i18n/types';
import { useI18n } from '../i18n/useI18n';
import { AudioSettings } from '../utils/audioSettings';
import { MAX_PLAYER_NAME_LENGTH } from '../utils/settings';

interface Props {
  playerName: string;
  audioSettings: AudioSettings;
  onChangeAudioSettings: (next: AudioSettings) => void;
  onTestSfx: () => void;
  onSaveName: (name: string) => void;
  onResetProgress: (keepPlayerName: boolean) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  playerName,
  audioSettings,
  onChangeAudioSettings,
  onTestSfx,
  onSaveName,
  onResetProgress,
  onClose,
}) => {
  const { locale, setLocale, t } = useI18n();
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
        aria-label={t('settings.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <div className="settings-title-row">
            <Settings size={20} color="#facc15" />
            <h2 className="cr-title" style={{ fontSize: '1.1rem', margin: 0 }}>
              {t('settings.title')}
            </h2>
          </div>
          <button
            className="cr-btn icon-btn"
            onClick={onClose}
            aria-label={t('settings.closeAria')}
          >
            <X size={15} />
          </button>
        </div>

        {/* Language Segmented Switch */}
        <section className="settings-section">
          <div className="settings-audio-head">
            <span className="settings-audio-title">
              <Globe size={16} color="#facc15" />
              {t('settings.langLabel')}
            </span>
            <div className="settings-lang-segment" role="group" aria-label={t('settings.langLabel')}>
              <button
                className={`cr-btn settings-lang-btn ${locale === 'en' ? 'is-active' : ''}`}
                onClick={() => setLocale('en')}
              >
                {LOCALE_NATIVE_LABELS.en}
              </button>
              <button
                className={`cr-btn settings-lang-btn ${locale === 'zh-TW' ? 'is-active' : ''}`}
                onClick={() => setLocale('zh-TW')}
              >
                {LOCALE_NATIVE_LABELS['zh-TW']}
              </button>
            </div>
          </div>
        </section>

        {/* Engineer Name */}
        <section className="settings-section">
          <label className="settings-label" htmlFor="player-name-input">
            {t('settings.nameLabel')}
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
              placeholder={t('settings.namePlaceholder')}
              className="settings-text-input"
            />
            <span className="settings-char-count">
              {draftName.length}/{MAX_PLAYER_NAME_LENGTH}
            </span>
            <button className="cr-btn settings-save-btn" onClick={handleSave}>
              {savedToast ? <Check size={14} /> : <Save size={14} />}
              <span>{savedToast ? t('common.saved') : t('common.save')}</span>
            </button>
          </div>
        </section>

        {/* 3-Track Audio Volume Settings */}
        <section className="settings-section">
          <div className="settings-audio-head">
            <span className="settings-audio-title">
              <Volume2 size={16} color="#38bdf8" />
              {t('settings.audioTitle')}
            </span>
            <label className="settings-mute-toggle">
              <input
                type="checkbox"
                checked={audioSettings.muted}
                onChange={(e) =>
                  onChangeAudioSettings({
                    ...audioSettings,
                    muted: e.target.checked,
                  })
                }
              />
              <span>{t('settings.muteAll')}</span>
            </label>
          </div>

          <div className="settings-slider-row">
            <div className="settings-slider-label">
              <span>{t('settings.masterVol')}</span>
              <span className="settings-slider-pct">
                {Math.round(audioSettings.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audioSettings.masterVolume}
              className="settings-range-input"
              onChange={(e) =>
                onChangeAudioSettings({
                  ...audioSettings,
                  masterVolume: Number(e.target.value),
                })
              }
              onPointerUp={onTestSfx}
              onKeyUp={onTestSfx}
            />
          </div>

          <div className="settings-slider-row">
            <div className="settings-slider-label">
              <span>{t('settings.sfxVol')}</span>
              <span className="settings-slider-pct">
                {Math.round(audioSettings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audioSettings.sfxVolume}
              className="settings-range-input"
              onChange={(e) =>
                onChangeAudioSettings({
                  ...audioSettings,
                  sfxVolume: Number(e.target.value),
                })
              }
              onPointerUp={onTestSfx}
              onKeyUp={onTestSfx}
            />
          </div>

          <div className="settings-slider-row">
            <div className="settings-slider-label">
              <span>{t('settings.bgmVol')}</span>
              <span className="settings-slider-pct">
                {Math.round(audioSettings.bgmVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={audioSettings.bgmVolume}
              className="settings-range-input"
              onChange={(e) =>
                onChangeAudioSettings({
                  ...audioSettings,
                  bgmVolume: Number(e.target.value),
                })
              }
            />
          </div>
        </section>

        {/* Danger Zone: Reset Progress */}
        <section className="settings-danger-zone">
          <div className="settings-danger-head">
            <AlertTriangle size={16} color="#fca5a5" />
            <span>{t('settings.dangerTitle')}</span>
          </div>

          {!confirmOpen ? (
            <div className="settings-reset-row">
              <span className="settings-danger-desc">
                {t('settings.dangerDesc')}
              </span>
              <button
                className="cr-btn settings-reset-btn"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 size={14} />
                <span>{t('settings.resetBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="settings-confirm-box" role="alertdialog" aria-label={t('settings.confirmTitle')}>
              <div className="settings-confirm-text">
                {t('settings.confirmIntro')}
              </div>
              <ul className="settings-wipe-list">
                <li>{t('settings.wipe1')}</li>
                <li>{t('settings.wipe2')}</li>
                <li>{t('settings.wipe3')}</li>
                <li>{t('settings.wipe4')}</li>
              </ul>

              <label className="settings-keep-checkbox">
                <input
                  type="checkbox"
                  checked={keepNameOnReset}
                  onChange={(e) => setKeepNameOnReset(e.target.checked)}
                />
                <span>{t('settings.keepName', { name: playerName })}</span>
              </label>

              <div className="settings-confirm-input-row">
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={t('settings.confirmPlaceholder')}
                  className="settings-text-input danger"
                />
                <button
                  className="cr-btn settings-cancel-btn"
                  onClick={() => {
                    setConfirmOpen(false);
                    setConfirmInput('');
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  className={`cr-btn settings-reset-btn ${canConfirmReset ? '' : 'is-disabled'}`}
                  disabled={!canConfirmReset}
                  onClick={() => {
                    if (!canConfirmReset) return;
                    onResetProgress(keepNameOnReset);
                  }}
                >
                  {t('settings.confirmAction')}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
