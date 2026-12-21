export type Locale = 'en' | 'zh-TW';

export const LOCALE_STORAGE_KEY = 'friday_deploy_locale_v1';
export const DEFAULT_LOCALE: Locale = 'en';

/**
 * Native self-names for language switchers, kept outside en.ts so en.ts
 * stays strictly CJK-free for automated i18n regression tests.
 */
export const LOCALE_NATIVE_LABELS = {
  en: 'English',
  'zh-TW': '繁體中文',
  enShort: 'EN',
  zhShort: '繁中',
} as const;

export type TranslationParams = Record<string, string | number>;
