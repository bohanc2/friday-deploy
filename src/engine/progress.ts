export {
  getUnlockedFeatures,
  hasSeenStage2ChainHint,
  markStage2ChainHintSeen,
  type UnlockedFeatures,
  type CampaignProgress,
} from '../utils/progress';

export {
  AUDIO_SETTINGS_STORAGE_KEY,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  computeEffectiveBgmGain,
  computeEffectiveSfxGain,
  loadAudioSettings,
  saveAudioSettings,
  type AudioSettings,
} from '../utils/audioSettings';
