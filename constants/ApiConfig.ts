// Values come from .env (see .env.example). Expo inlines EXPO_PUBLIC_* variables
// at build time, so restart the dev server / rebuild after changing them.
// Don't put secrets here: anything in the app bundle can be read by users.
// Player calls are authorised with the token from lib/session.ts instead.
const APP_URl = (process.env.EXPO_PUBLIC_APP_URL ?? 'https://ntncbcc.org.np/hwcnepal').replace(/\/$/, '');

const BASE_API_URL = `${APP_URl}/api/v1`;

// Google sign-in. Muhan (com.salyani.muhan) needs its own Android and iOS
// OAuth clients; the web client also needs each web origin registered.
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

// Safety guides and documents come from the NTNC WordPress site.
const WORDPRESS_API_URL = (process.env.EXPO_PUBLIC_WORDPRESS_API_URL ?? 'https://ntncbcc.org.np/wp-json/wp/v2').replace(/\/$/, '');
const WP_GUIDES_CATEGORY = Number(process.env.EXPO_PUBLIC_WP_GUIDES_CATEGORY) || 32;
const WP_DOCUMENTS_CATEGORY = Number(process.env.EXPO_PUBLIC_WP_DOCUMENTS_CATEGORY) || 33;

export {
  BASE_API_URL,
  APP_URl,
  GOOGLE_WEB_CLIENT_ID,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
  WORDPRESS_API_URL,
  WP_GUIDES_CATEGORY,
  WP_DOCUMENTS_CATEGORY,
};
