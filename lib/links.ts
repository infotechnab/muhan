import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

/**
 * Returns an absolute, safe URL, or null. Only http(s) is allowed, plus
 * mailto: and tel: when `allowContact` is set. Anything else (javascript:,
 * data:, intent:, …) is dropped. Relative links resolve against `origin`.
 */
export function safeUrl(raw: string | undefined | null, origin: string, allowContact = false): string | null {
  const url = (raw ?? '').trim();
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('/')) return `${origin}${url}`;
  if (allowContact && /^(mailto|tel):/i.test(url)) return url;
  return null;
}

/** Scheme and host of a URL, e.g. https://ntncbcc.org.np */
export function originOf(url: string): string {
  return url.match(/^https?:\/\/[^/]+/i)?.[0] ?? '';
}

export function hostOf(url: string): string {
  return originOf(url).replace(/^https?:\/\//i, '');
}

/** Opens a web page in the in-app browser (a new tab on the web). */
export async function openLink(url: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (/^https?:/i.test(url)) {
      await WebBrowser.openBrowserAsync(url);
    } else {
      await Linking.openURL(url);
    }
  } catch (error) {
    console.warn('Could not open link', error);
  }
}

/**
 * Opens a PDF. Android's in-app browser can't show PDFs, so hand it to the
 * system there (a PDF viewer or the browser's download).
 */
export async function openDocument(url: string): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Linking.openURL(url);
    } catch (error) {
      console.warn('Could not open document', error);
    }
    return;
  }
  await openLink(url);
}
