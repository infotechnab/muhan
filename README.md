# Muhan

Muhan helps people in Nepal live safely alongside wildlife. Park visitors, guides, buffer-zone residents, students and researchers use it to learn what to do around wild animals, play quizzes, and report human–wildlife conflicts and sightings to park staff.

One Expo app runs on **Android, iOS and the web**. It replaces two older apps:

- [hwc_nepal_quiz_react_native_expo](https://github.com/infotechnab/hwc_nepal_quiz_react_native_expo): the HWC quiz app. Its code and Git history are the starting point of this repository.
- [hwc_nepal_mobile_react_native](https://github.com/infotechnab/hwc_nepal_mobile_react_native): the HWC conflict reporting app. Its screens are being rebuilt here.

Built by Salyani Technologies. The data and API come from the [HWC Nepal dashboard](https://github.com/infotechnab/hwc_nepal_webdashboard_laravel).

**Status:** in development. Not on the app stores yet.

## What it does

Today:

- Google or guest sign-in
- The whole app in English or Nepali (follows the phone's language; switch on the sign-in screen or in Profile)
- Public overview of human–wildlife conflicts by animal, on Home
- Quizzes by region (National, Mountain, Hill, Tarai Arc Landscape), in English and Nepali, with explanations after each answer
- Results, games played and average score
- Safety guides and documents from the NTNC website, with search. The last ones opened can be read offline.
- Phone + OTP sign-in for reporting, from Profile: sign in, create an account, membership status
- Report tab: emergency numbers, and wildlife sighting reports with a map, the phone's location and up to 3 photos

Being moved in from the conflict app (see the merge plan):

- Conflicts by type, with filters
- Conflict reports (people, livestock, crops, property) with photos
- My reports, membership, notifications

## Stack

Expo SDK 53, React Native 0.79, React 19, expo-router (file-based routes in `app/`), TypeScript, React context for state, i18next for English and Nepali text. Fonts: Mukta (English and Nepali).

```
app/            screens (expo-router)
brand/          Muhan logo kit: app icons, splash and logos (see brand/README.md)
components/     shared UI: Button, ChoiceChips, ConflictOverview, FormField, HtmlContent, LanguageToggle, OptionButton, ProgressBar; map/ (location picker); learn/, phone/ and profile/ for those screens
constants/      ApiConfig (reads .env), Colors (theme tokens)
context/        AuthContext (quiz sign-in), QuizContext, ReporterContext (phone sign-in for reporting)
i18n/           English (en.ts) and Nepali (ne.ts) text, language setup
lib/            session storage, API helpers (dashboard, WordPress), links
```

### Text and translations

All screen text lives in `i18n/en.ts` and `i18n/ne.ts`. Use `const { t } = useTranslation()` and `t('section.key')` in screens. TypeScript fails the build if a key is missing from `ne.ts` or a screen uses a key that doesn't exist. The Nepali text needs a review by a native speaker before release.

### Two sign-ins

- **Quiz:** Google or guest (`AuthContext`). Anyone can play without giving a phone number.
- **Reporting:** mobile number + SMS code (`ReporterContext`, screens in `app/phone/`), against the dashboard's `/api/v1/login`, `register` and `validate`. Park staff need a number to follow up on a report.

Each has its own token in `lib/session.ts`. On Android and iOS tokens are kept in the Keychain / Keystore (expo-secure-store). On the web they stay in memory only, because browser storage can be read by any script on the page, so reloading the page signs out.

### The location map

`components/map/` is a small [Leaflet](https://leafletjs.com) page with OpenStreetMap tiles. Android and iOS show it in a WebView, the web in a sandboxed iframe, so one map works everywhere without a Google Maps key. Leaflet loads from unpkg with a pinned version and Subresource Integrity hash. The page and the app only exchange checked JSON messages (`ready`, `move`, `set`).

OpenStreetMap's tiles are free for light use. If Muhan gets heavy traffic, set `EXPO_PUBLIC_MAP_TILE_URL` and `EXPO_PUBLIC_MAP_ATTRIBUTION` to a tile provider's.

Photos are resized to at most 1600 px and saved again as JPEG before upload, which also removes their EXIF data (the phone's GPS position and model).

### Articles from WordPress

Safety guides and documents are WordPress posts. `components/HtmlContent.tsx` turns a post's HTML into native components and never runs it: scripts, forms and embeds are dropped, and links and images must be `http(s)` (phone and email links are allowed in text). Don't render post HTML any other way, such as in a WebView or with `dangerouslySetInnerHTML`.

## Run it locally

```bash
cp .env.example .env     # set the API server and Google client IDs
npm install
npm run dev              # then press a (Android), i (iOS) or w (web)
```

Restart `npm run dev` after changing `.env`.

`EXPO_PUBLIC_*` values are built into the app, so anyone can read them. Never put secrets there. Player data is protected by each player's own API token, which is kept in the phone's secure storage (and only in memory on the web).

## Configuration

| Variable | What it is |
| --- | --- |
| `EXPO_PUBLIC_APP_URL` | Dashboard / API base URL, e.g. `https://hwctest.salyani.org` |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth web client (also used on the web build) |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google OAuth Android client for `com.salyani.muhan` |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google OAuth iOS client for `com.salyani.muhan` |
| `EXPO_PUBLIC_WORDPRESS_API_URL` | WordPress REST API for safety guides and documents, e.g. `https://ntncbcc.org.np/wp-json/wp/v2` |
| `EXPO_PUBLIC_WP_GUIDES_CATEGORY` | WordPress category ID of the safety guides (32) |
| `EXPO_PUBLIC_WP_DOCUMENTS_CATEGORY` | WordPress category ID of the documents (33) |

Every Google client ID must also be listed in the dashboard's `GOOGLE_QUIZ_CLIENT_IDS`, or the API rejects the sign-in.

## Build

Builds use [EAS](https://docs.expo.dev/build/introduction/) (`eas.json`). Run `npx eas init` once to link the project.

```bash
npx eas build --profile preview --platform android      # installable APK for testing
npx eas build --profile production --platform all       # store builds
npx expo export --platform web                          # static web build in dist/
```

App ID: `com.salyani.muhan` on Android and iOS.

## Checks

```bash
npx tsc --noEmit
npx expo export --platform android
```

GitHub Actions runs the same on every pull request.
