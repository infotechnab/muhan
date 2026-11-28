import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import en from './en';
import ne from './ne';

export const LANGUAGES = ['en', 'ne'] as const;
export type Language = (typeof LANGUAGES)[number];

// Each language is shown in its own script, whatever the app language is.
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  ne: 'नेपाली',
};

// Not sensitive, so plain AsyncStorage (localStorage on the web) is fine.
const STORAGE_KEY = 'muhan.language';

const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);

function deviceLanguage(): Language {
  try {
    return getLocales()[0]?.languageCode === 'ne' ? 'ne' : 'en';
  } catch {
    return 'en';
  }
}

function setDocumentLanguage(lang: string) {
  // Lets screen readers on the web pick the right voice.
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

i18n.on('languageChanged', setDocumentLanguage);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ne: { translation: ne },
  },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  supportedLngs: LANGUAGES,
  // React already escapes text, so i18next must not escape it again.
  interpolation: { escapeValue: false },
  initAsync: false,
});

/** The language the user picked last time, if any. Call once at start-up. */
export async function restoreLanguage(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (isLanguage(saved) && saved !== i18n.language) {
      await i18n.changeLanguage(saved);
    }
  } catch {
    // Keep the device language if storage can't be read.
  }
}

export async function setLanguage(lang: Language): Promise<void> {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice still applies until the app is closed.
  }
}

export function currentLanguage(): Language {
  return isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : 'en';
}

export default i18n;
