// Values come from .env (see .env.example). Expo inlines EXPO_PUBLIC_* variables
// at build time, so restart the dev server / rebuild after changing them.
// Note: anything here ships inside the app and can be read by users, so
// X_API_KEY is not a real secret. Replace it with per-user tokens later.
const APP_URl = (process.env.EXPO_PUBLIC_APP_URL ?? 'https://ntncbcc.org.np/hwcnepal').replace(/\/$/, '');

const BASE_API_URL = `${APP_URl}/api/v1`;

const X_API_KEY = process.env.EXPO_PUBLIC_X_API_KEY ?? '';

export {BASE_API_URL, X_API_KEY, APP_URl};
