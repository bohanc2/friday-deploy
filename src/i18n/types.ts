export type Locale = 'en' | 'zh-TW';

export const LOCALE_STORAGE_KEY = 'friday_deploy_locale_v1';
export const DEFAULT_LOCALE: Locale = 'en';

export type TranslationParams = Record<string, string | number>;
