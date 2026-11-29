import { setting } from '@/constants/runtimeEnv';

// Values come from .env (see .env.example). Expo inlines EXPO_PUBLIC_* variables
// at build time, so restart the dev server / rebuild after changing them.
// The web app's Docker image can also set them when it starts (runtimeEnv.ts).
// Don't put secrets here: anything in the app bundle can be read by users.
// Player calls are authorised with the token from lib/session.ts instead.

/** An http(s) address without the trailing slash, or '' if it isn't one. */
function webAddress(value: string | undefined): string {
  const url = (value ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s/?#]+[^\s]*$/i.test(url) ? url : '';
}

// The Muhan dashboard, which serves the API. There is no built-in default, so
// that a build can't talk to another organisation's server by mistake: without
// it the app shows a "not set up" screen (app/_layout.tsx), EAS builds stop
// (app.config.ts) and the web container doesn't start (docker/05-muhan-env.envsh).
const APP_URL = webAddress(setting('EXPO_PUBLIC_APP_URL', process.env.EXPO_PUBLIC_APP_URL));
const HAS_SERVER = APP_URL !== '';

const BASE_API_URL = `${APP_URL}/api/v1`;

// Google sign-in. Muhan (com.salyani.muhan) needs its own Android and iOS
// OAuth clients; the web client also needs each web origin registered.
const GOOGLE_WEB_CLIENT_ID =
  setting(
    'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  ) ?? '';
const GOOGLE_ANDROID_CLIENT_ID =
  setting(
    'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID',
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  ) ?? '';
const GOOGLE_IOS_CLIENT_ID =
  setting(
    'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID',
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  ) ?? '';

// Safety guides and documents come from a WordPress site's REST API (see
// .env.example). Without it they are off: Learn has quizzes only, and Home's
// guides button and the Report tab's park emergency numbers (a post on the
// same site) are hidden.
const WORDPRESS_API_URL = webAddress(
  setting(
    'EXPO_PUBLIC_WORDPRESS_API_URL',
    process.env.EXPO_PUBLIC_WORDPRESS_API_URL,
  ),
);
const HAS_WORDPRESS = WORDPRESS_API_URL !== '';
const WP_GUIDES_CATEGORY =
  Number(
    setting(
      'EXPO_PUBLIC_WP_GUIDES_CATEGORY',
      process.env.EXPO_PUBLIC_WP_GUIDES_CATEGORY,
    ),
  ) || 32;
const WP_DOCUMENTS_CATEGORY =
  Number(
    setting(
      'EXPO_PUBLIC_WP_DOCUMENTS_CATEGORY',
      process.env.EXPO_PUBLIC_WP_DOCUMENTS_CATEGORY,
    ),
  ) || 33;

// Map tiles for picking a location. OpenStreetMap's tile servers are fine for
// light use; switch to a paid provider (same {z}/{x}/{y} URL form) if traffic grows.
const MAP_TILE_URL =
  setting('EXPO_PUBLIC_MAP_TILE_URL', process.env.EXPO_PUBLIC_MAP_TILE_URL) ||
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAP_ATTRIBUTION =
  setting(
    'EXPO_PUBLIC_MAP_ATTRIBUTION',
    process.env.EXPO_PUBLIC_MAP_ATTRIBUTION,
  ) || '© OpenStreetMap contributors';
const MAP_ATTRIBUTION_URL =
  setting(
    'EXPO_PUBLIC_MAP_ATTRIBUTION_URL',
    process.env.EXPO_PUBLIC_MAP_ATTRIBUTION_URL,
  ) || 'https://www.openstreetmap.org/copyright';

// Muhan's web address. The phone apps' map sends it as the page address, since
// tile servers ask apps to identify themselves.
const WEB_URL =
  webAddress(setting('EXPO_PUBLIC_WEB_URL', process.env.EXPO_PUBLIC_WEB_URL)) ||
  'https://muhan.salyani.com';

// Pages that Profile and the sign-in screen link to. By default they are the
// dashboard's public pages: its homepage, contact form and privacy notice.
const ABOUT_URL =
  webAddress(setting('EXPO_PUBLIC_ABOUT_URL', process.env.EXPO_PUBLIC_ABOUT_URL)) ||
  (HAS_SERVER ? `${APP_URL}/` : '');
const HELP_URL =
  webAddress(setting('EXPO_PUBLIC_HELP_URL', process.env.EXPO_PUBLIC_HELP_URL)) ||
  (HAS_SERVER ? `${APP_URL}/contact` : '');
const PRIVACY_URL =
  webAddress(setting('EXPO_PUBLIC_PRIVACY_URL', process.env.EXPO_PUBLIC_PRIVACY_URL)) ||
  (HAS_SERVER ? `${APP_URL}/privacy` : '');

// The WordPress post with park emergency phone numbers. Off with the guides.
const EMERGENCY_ARTICLE_ID =
  Number(
    setting(
      'EXPO_PUBLIC_EMERGENCY_ARTICLE_ID',
      process.env.EXPO_PUBLIC_EMERGENCY_ARTICLE_ID,
    ),
  ) || 796;

export {
  BASE_API_URL,
  APP_URL,
  HAS_SERVER,
  GOOGLE_WEB_CLIENT_ID,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
  WORDPRESS_API_URL,
  HAS_WORDPRESS,
  WP_GUIDES_CATEGORY,
  WP_DOCUMENTS_CATEGORY,
  MAP_TILE_URL,
  MAP_ATTRIBUTION,
  MAP_ATTRIBUTION_URL,
  WEB_URL,
  ABOUT_URL,
  HELP_URL,
  PRIVACY_URL,
  EMERGENCY_ARTICLE_ID,
};
