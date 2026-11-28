# HWC Quiz — Learn & Earn Mobile App

A mobile quiz about wildlife, habitats and human–wildlife coexistence in Nepal. It is the phone version of the **Learn & Earn** web quiz on the HWC Nepal dashboard, and uses the same questions and scores. Part of the HWC Nepal system run with NTNC and built by Salyani Technologies.

**Status:** in development, not yet on the app stores.

## Features

- **Google sign-in**
- **Quiz by region** — National, Mountain, Hill and Tarai Arc Landscape
- Single- and multiple-answer questions, with an explanation after each answer and a progress bar
- **Results** with correct answers, plus quiz **history**
- **Profile** with games played and average score

## Stack

Expo SDK 53, React Native 0.79, React 19, expo-router (file-based routes in `app/`), expo-auth-session for Google sign-in, React context for auth and quiz state.

```
app/            screens: login, (tabs)/home|play|profile, game, results
components/     ProgressBar, OptionButton
context/        AuthContext, QuizContext
constants/      ApiConfig (reads .env), Colors
```

## Run it locally

```bash
cp .env.example .env     # set EXPO_PUBLIC_APP_URL (live or test server)
npm install
npm run dev              # then press a (Android), i (iOS) or w (web)
```

Restart `expo start` after changing `.env`.

**Note:** `EXPO_PUBLIC_*` values are built into the app and anyone can read them, so they must not hold secrets. Access to quiz data should rely on the signed-in user's own token from the API, not on a shared key.

## Build

Builds use [EAS](https://docs.expo.dev/build/introduction/) (`eas.json`):

```bash
npx eas build --profile preview --platform android      # installable APK for testing
npx eas build --profile production --platform android   # Play Store bundle
```

Before the first store release: set the final app name, icon, slug, URL scheme and package ID in `app.json` (they still carry template values).

## Related repositories

- [hwc_nepal_webdashboard_laravel](https://github.com/infotechnab/hwc_nepal_webdashboard_laravel) — dashboard, web quiz and the API this app uses
- [hwc_nepal_mobile_react_native](https://github.com/infotechnab/hwc_nepal_mobile_react_native) — conflict reporting and alert app
