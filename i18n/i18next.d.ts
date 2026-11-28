import 'i18next';
import type en from './en';

// Type-checks every t('…') key against the English text.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof en;
    };
  }
}
