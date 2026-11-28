// Values come from .env (see .env.example). Expo inlines EXPO_PUBLIC_* variables
// at build time, so restart the dev server / rebuild after changing them.
// Don't put secrets here: anything in the app bundle can be read by users.
// Player calls are authorised with the token from lib/session.ts instead.
const APP_URl = (process.env.EXPO_PUBLIC_APP_URL ?? 'https://ntncbcc.org.np/hwcnepal').replace(/\/$/, '');

const BASE_API_URL = `${APP_URl}/api/v1`;

export {BASE_API_URL, APP_URl};
