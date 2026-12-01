# Muhan

Muhan is a learning platform for nature, the environment and conservation in Nepal. Park visitors, guides, local people, students and researchers use it to check how much they know with challenges, talk with each other in the community, and take part in conservation: keeping parks, forests and towns clean, managing waste, behaving wisely in the jungle, staying safe around wildlife and reporting wildlife sightings to park staff. Wildlife safety is one theme among several.

Store listing text (English and Nepali) is in [store/listing.md](store/listing.md).

Learning and the community come first: they lead the tab bar and the home screen. Learn shows only the challenges for now (see [Guides and documents](#guides-and-documents-hidden-for-now)). Conflict reporting is taken out of the app for now (see [Conflict reporting](#conflict-reporting-taken-out-for-now)).

One Expo app runs on **Android, iOS and the web**. It replaces two older apps:

- [hwc_nepal_quiz_react_native_expo](https://github.com/infotechnab/hwc_nepal_quiz_react_native_expo): the HWC quiz app. Its code and Git history are the starting point of this repository.
- [hwc_nepal_mobile_react_native](https://github.com/infotechnab/hwc_nepal_mobile_react_native): the HWC conflict reporting app. Its screens were rebuilt here; the conflict report itself is taken out for now.

Built by Salyani Technologies. The data and API come from the Muhan dashboard ([infotechnab/muhan-dashboard](https://github.com/infotechnab/muhan-dashboard), a private repository). The app has no built-in server: every build is told which dashboard to use (`EXPO_PUBLIC_APP_URL`).

**Status:** in development. Not on the app stores yet.

## What it does

Today:

- Google or guest sign-in
- The whole app in English or Nepali (follows the phone's language; switch on the sign-in screen or in Profile)
- Home: banners that open Learn, Community and Report, your quiz progress, and the newest community posts
- Help, About and the privacy policy, from Profile (the privacy policy also from the sign-in screen). They open the dashboard's contact form, homepage and privacy page unless set otherwise
- "Check how much you know" challenges in English and Nepali: Wildlife safety, Waste and cleanliness, Forest and park behaviour, Environment and climate, Civic sense, or a mixed challenge. Each has 50+ questions on common myths and must-know facts (seeded by the dashboard), with an explanation after each answer
- Results, games played and average score
- Guides and documents from a WordPress site, with search and offline copies: hidden for now, see below
- Phone + OTP sign-in for reporting, from Profile: sign in, create an account, membership status and requests
- Report tab: emergency numbers, and wildlife sighting reports with a map, the phone's location and up to 3 photos
- My reports: the reporter's sightings and where they stand, including whether park staff have checked each one (and why, if they didn't accept it)
- My Journal, from Profile: what the reporter's sightings did (checked, waiting, not accepted) and the species they have seen
- Levels and badges, in My Journal: a level (Newcomer, Explorer, Tracker, Guardian) needs both quizzes passed and sightings park staff checked, and the card shows what the next level needs. Badges: Profile ready, Jungle ready, First sighting, 25 species, 10 helpful answers, 10 animals named. Public profiles show the level and the badges earned
- Send later: reports that can't be sent (no connection, server busy) are kept on the phone and sent when it can
- Tabs: Home, Learn, Community, Report, Profile
- Nearby wildlife alerts on Android and iOS: a push notification when a dangerous animal is reported within 5 km (opt-in, from Profile). The distance is the dashboard's `SIGHTING_ALERT_RADIUS_KM`, and the alerts text says 5 km, so they change together
- Public profiles, from Profile: a name to show, role (visitor, local resident, nature or tour guide, researcher, student), parks and languages. Guides and researchers send a licence or letter for staff to check. A checked guide can show the number they sign in with, never another one. Only people aged 16 or older can make a profile public.
- Find a guide or expert, from Home and Profile: the public profiles, by role and park, checked ones first. A profile shows how many of the person's sightings staff checked, and how many species. Signed-in members can report a profile to park staff (a fake guide, rude, unsafe, advertising)
- Community tab: tips, questions and "What is this?" photos, by kind and park. Anyone can read. Posting and answering need a public profile (16+). Until a member has two posts or answers showing, each new one waits for park staff (checked guides and researchers don't wait). Anything that names a rare animal or a nest or den always waits, and three reports hide a post or answer until staff look. The person who asked can choose the best answer, and checked guides and members from the Tracker level can mark answers helpful. Photos are sent without their location. My posts shows whether each post shows and why not

## Guides and documents (hidden for now)

Learn has one section, the challenges. The Guides and Documents tabs, and Home's "Read safety guides" button, are hidden but not deleted: `components/learn/ArticleList.tsx`, `app/article/[id].tsx` and `lib/wordpress.ts` are unchanged. To bring them back, set `READING_PAUSED` to `false` in `constants/features.ts`; they then show whenever `EXPO_PUBLIC_WORDPRESS_API_URL` is set. The Report tab's link to the park emergency numbers (a WordPress article) still shows when WordPress is set.

## Conflict reporting (taken out for now)

The app no longer offers conflict reports: Learn and Community lead, and the Report tab has wildlife sightings only. Nothing is deleted, so it can come back:

- The conflict report screen is parked in `components/conflict/ConflictReportScreen.tsx` (with its steps in `components/conflict/` and the logic in `lib/conflict.ts`). It is not a route while it lives there.
- `components/ConflictOverview.tsx` (the conflict numbers by animal) is no longer on Home.
- My reports fetches sightings only (`lib/myReports.ts`); `toConflict()` is kept.
- Conflict reports already waiting in a phone's outbox are still sent, and a saved draft is still deleted when the dashboard changes.
- The dashboard still accepts conflict reports (`conflict/insert`), keeps its conflict records for staff, and still serves `overview`.

To bring it back: move the screen to `app/report/conflict.tsx`, add `<Stack.Screen name="report/conflict" />` in `app/_layout.tsx`, put the conflict card back on the Report tab, the Conflicts filter and conflict list back in My reports, and `<ConflictOverview />` back on Home. The commit that took it out shows each change.

## Stack

Expo SDK 58, React Native 0.88, React 19, expo-router (file-based routes in `app/`), TypeScript, React context for state, i18next for English and Nepali text. Fonts: Mukta (English and Nepali).

```
app/            screens (expo-router)
brand/          Muhan logo kit: app icons, splash and logos (see brand/README.md)
components/     shared UI: Button, ChoiceChips, ConflictOverview (not shown for now), FormField, HtmlContent, LanguageToggle, OptionButton, ProgressBar, StartProblem (shown instead of the app when no dashboard is set, or the old dashboard's data can't be deleted); map/ (location picker); achievements/ (level card, badges); community/ (author line, report panel, small actions); conflict/ (the parked conflict report); home/ (banners, community preview); learn/, phone/ and profile/ for those screens
constants/      ApiConfig (reads .env), features (Learn shows challenges only for now), Colors (the Muhan kit's colours, the same tokens as the dashboard)
context/        AuthContext (quiz sign-in), QuizContext, ReporterContext (phone sign-in for reporting)
i18n/           English (en.ts) and Nepali (ne.ts) text, language setup
lib/            session storage, API helpers (dashboard, WordPress), links
```

### Text and translations

All screen text lives in `i18n/en.ts` and `i18n/ne.ts`. Use `const { t } = useTranslation()` and `t('section.key')` in screens. TypeScript fails the build if a key is missing from `ne.ts` or a screen uses a key that doesn't exist. The Nepali text needs a review by a native speaker before release.

### Two sign-ins

- **Quiz:** Google or guest (`AuthContext`). Anyone can play without giving a phone number.
- **Reporting:** mobile number + SMS code (`ReporterContext`, screens in `app/phone/`), against the dashboard's `/api/v1/login`, `register` and `validate`. Park staff need a number to follow up on a report.

To count quizzes towards a level, the two are linked in My Journal ("Count my quizzes"): the quiz sign-in asks the dashboard for a one-time code and the reporting sign-in sends it back (`lib/achievements.ts`), so both must be signed in on the same device. Each quiz account counts for one phone number.

Each has its own token in `lib/session.ts`. On Android and iOS tokens are kept in the Keychain / Keystore (expo-secure-store). On the web they stay in memory only, because browser storage can be read by any script on the page, so reloading the page signs out.

### When the dashboard changes

On Android and iOS the app saves things that belong to one dashboard: the two sign-ins (and with them the quiz progress), the outbox of reports not sent yet, the nearby alert settings and the conflict report draft. The outbox and the draft are matched to the reporter by id, and a new dashboard's database gives the same ids to other people.

So the app also saves the address of the dashboard it saved them for. When a build has another `EXPO_PUBLIC_APP_URL`, `lib/serverData.ts` deletes all of them when the app starts, before any of it is loaded or sent. If unsent reports or a draft were deleted, the person is told once. They are counted before anything is deleted, and the count goes into the notice only when everything is deleted, so a failed try can't lose the count or add it twice. If a build for the old address comes next, it says only what that try actually deleted. As that try may already have asked the old dashboard to sign the phone out (below), that build also signs out of the quiz and sends the alert settings again. If something can't be checked or deleted, the app shows an error with Try again instead of starting. The one exception is the outbox's folder of photos and documents: if it can't be deleted, the start goes on, and the outbox deletes those files when it loads, as its list no longer points to them.

It also asks the old dashboard (`https` only) to end this phone's quiz sign-in (`logout/google`) and to stop sending it nearby alerts (`DELETE alerts/device` with its push token). It doesn't call the reporting `logout`, because that signs the account out everywhere (on hwctest, the HWC Nepal app too) and deletes every phone's alerts. That one token is left unused, as after an uninstall: no phone has it any more.

- Data saved by builds from before this check is deleted once in the same way, as there is no telling which dashboard it was for.
- The language and the saved safety guides stay.
- The web app saves none of this, so nothing changes there.
- It goes by the address alone, so a database that is reset behind the same address isn't noticed.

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

All settings are environment variables; `.env.example` lists them with example values. None of them is a secret: `EXPO_PUBLIC_*` values end up in the app, where anyone can read them.

| Variable | What it is |
| --- | --- |
| `EXPO_PUBLIC_APP_URL` | The Muhan dashboard's address, e.g. `https://muhan-dashboard.salyani.org`, or `http://localhost:8000` for a dashboard on your computer (from the Android emulator, `http://10.0.2.2:8000`, or run `adb reverse tcp:8000 tcp:8000` and keep localhost). **Required:** without it the app shows a "not set up" screen and sends nothing, preview and store builds on EAS stop, and the web container doesn't start |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth web client (also used on the web build) |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google OAuth Android client for `com.salyani.muhan` |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google OAuth iOS client for `com.salyani.muhan` |
| `EXPO_PUBLIC_WORDPRESS_API_URL` | WordPress REST API for safety guides and documents, e.g. NTNC's `https://ntncbcc.org.np/wp-json/wp/v2`. Empty turns them off: Learn has quizzes only, Home loses its guides button, and the Report tab loses its park emergency numbers link (that post is on the same site) |
| `EXPO_PUBLIC_WP_GUIDES_CATEGORY` | WordPress category ID of the safety guides (32) |
| `EXPO_PUBLIC_WP_DOCUMENTS_CATEGORY` | WordPress category ID of the documents (33) |
| `EXPO_PUBLIC_EMERGENCY_ARTICLE_ID` | WordPress post with the park emergency numbers (796), on the site above |
| `EXPO_PUBLIC_WEB_URL` | Muhan's own web address, `https://muhan.salyani.com` |
| `EXPO_PUBLIC_ABOUT_URL`, `EXPO_PUBLIC_HELP_URL`, `EXPO_PUBLIC_PRIVACY_URL` | Pages for About, Help and the privacy policy. Empty: the dashboard's homepage, `/contact` and `/privacy` |
| `EXPO_PUBLIC_MAP_TILE_URL`, `EXPO_PUBLIC_MAP_ATTRIBUTION`, `EXPO_PUBLIC_MAP_ATTRIBUTION_URL` | Map tiles and their credit line (OpenStreetMap by default) |
| `EXPO_PUBLIC_NEARBY_ALERTS` | `on` to offer nearby wildlife alerts (needs push set up, see below); default `off` |
| `PORT` | Port of the web app's Docker container (default 8080) |
| `COMPOSE_PROJECT_NAME` | Docker Compose project name of the web app (default `muhan-web`) |

Every Google client ID must also be listed in the dashboard's `GOOGLE_QUIZ_CLIENT_IDS`, or the API rejects the sign-in.

On the web, Google sends the sign-in window back to `/oauthredirect`. In Google Cloud, the web client needs the web app's address as an authorised JavaScript origin (for example `https://muhan.salyani.org`) and `https://muhan.salyani.org/oauthredirect` as an authorised redirect URI.

## Web app

The web app is a static site served by nginx in Docker. It listens on `PORT` and reads its settings from the container's environment when it starts, so one image works for the test and the live server.

```bash
cp .env.example .env            # set the values
docker compose up -d --build    # http://127.0.0.1:8080, health check at /healthz
```

Or without Compose:

```bash
docker build -t muhan-web .
docker run -d -p 127.0.0.1:8080:8080 --env-file .env --read-only --tmpfs /tmp --cap-drop ALL muhan-web
```

- `docker/05-muhan-env.envsh` writes `/env.js` with the `EXPO_PUBLIC_*` values when the container starts, and `constants/runtimeEnv.ts` reads it in the browser. Values not set there fall back to the defaults in `constants/ApiConfig.ts`.
- The image has no dashboard address built in, so the container stops when it starts if `EXPO_PUBLIC_APP_URL` is missing or isn't an `https://` address (`http://localhost` is allowed for testing on one computer). `EXPO_PUBLIC_WORDPRESS_API_URL` must be `https://` too when it is set.
- nginx (`docker/default.conf.template`) sends the app's routes to `index.html`, caches the hashed files for a year, and adds security headers, including a Content-Security-Policy that names the dashboard and WordPress servers from the settings.
- Every page has `Cross-Origin-Opener-Policy: same-origin-allow-popups` except `/oauthredirect`, where Google sends the sign-in window back: with the policy there, the browser cuts that window off from the app and Google sign-in can't finish. A proxy in front must not add its own opener policy.
- The container runs as a normal user and works with a read-only file system. TLS and the domain name are handled by the server's reverse proxy.
- The dashboard must allow the web app's address for CORS on `/api/v1`.
- The Compose project is called `muhan-web` (`COMPOSE_PROJECT_NAME`), whatever the folder is called. A copy started before it had that name runs under the folder's name, and its container keeps the port: run `docker compose down` once before updating, or `docker compose -p <old name> down` after (`docker compose ls` lists the names).

## Phone apps

Android and iOS builds use [EAS](https://docs.expo.dev/build/introduction/) (`eas.json`). App ID: `com.salyani.muhan`.

Once, with the Expo account that owns the project (`salyanideveloper`):

1. `npx eas-cli init` links the project and adds its id to `app.json` (`extra.eas.projectId`). If it can't write the file, add the id there by hand.
2. Set the `EXPO_PUBLIC_*` values for each EAS environment (development, preview, production) on expo.dev, or with `npx eas-cli env:create`. Preview and production builds stop if `EXPO_PUBLIC_APP_URL` isn't the dashboard's `https://` address (`app.config.ts`); development builds take it from your `.env`.
   - **Google sign-in** needs an OAuth client per platform in Google Cloud (Credentials):
     - **Android:** package name `com.salyani.muhan` and the SHA-1 of the signing key EAS uses (expo.dev > Credentials > Android; add Google Play's app signing SHA-1 too once the app is on Play). Under the client's **Advanced settings**, turn on **Enable custom URI scheme**: the app gets the result back at `com.salyani.muhan:/oauthredirect`.
     - **iOS:** bundle ID `com.salyani.muhan`.
     - Put their IDs in `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and list all three IDs in the dashboard's `GOOGLE_QUIZ_CLIENT_IDS` as `web,android,ios` (commas, no spaces). The values are built into the app, so make a new build after changing them.
3. For push notifications (nearby alerts):
   - **Android:** add an Android app `com.salyani.muhan` to a Firebase project, download its `google-services.json` and upload it as a **file** environment variable named `GOOGLE_SERVICES_JSON` (`app.config.ts` passes it to the build). Then upload the Firebase service account key for FCM V1 with `npx eas-cli credentials` (Android > push notifications).
   - **iOS:** `npx eas-cli credentials` creates the push key (APNs) with the Apple developer account.
   - Then set `EXPO_PUBLIC_NEARBY_ALERTS=on` for the environments that should offer alerts.

Then:

```bash
npx eas-cli build --profile development --platform android   # development build, for testing with `npm run dev`
npx eas-cli build --profile preview --platform android       # installable APK for testers
npx eas-cli build --profile production --platform all        # store builds (version numbers go up on their own)
```

Signing keys and push credentials stay in EAS; `.gitignore` keeps them out of the repository.

## Release page and test builds

The release page is a small static page in `site/` where testers get the app: an Android APK, the iPhone test through TestFlight, and links to the web app (which stays at its own address) and, for staff, the dashboard. It is published on GitHub Pages at https://infotechnab.github.io/muhan/ by `.github/workflows/pages.yml` whenever `site/`, `app.json` or a release changes. It has no scripts and no outside requests; `scripts/build-release-page.mjs` fills in the version, the newest Android build and the links when it is published.

To see it locally: `node scripts/build-release-page.mjs`, then open `_site/index.html`.

The same page can run on our own server (for example at muhan.salyani.org, with the web app at its own address) from `site/docker-compose.yml`: copy `site/.env.example` to `site/.env`, set the values, then `docker compose up -d --build` in `site/`. The container writes the page from its environment when it starts, and asks GitHub for the newest Android build then (restart it to show a newer build's details; the Download button always gets the newest one). It listens on `PORT` (8081), runs read-only, and answers `/healthz`.

Once, in the repository's **Settings**:

1. **Pages > Build and deployment > Source:** GitHub Actions.
2. Optional **Actions variables** (Secrets and variables > Actions > Variables):

| Variable | What it does |
| --- | --- |
| `WEB_APP_URL` | The web app's address. Default `https://muhan.salyani.org` |
| `DASHBOARD_URL` | The Muhan dashboard, linked for park and municipality staff. Default `https://muhan-dashboard.salyani.org` |
| `PRIVACY_URL` | The privacy policy. Default `https://muhan-dashboard.salyani.org/privacy` |
| `IOS_TESTFLIGHT_URL` | The public TestFlight link (`https://testflight.apple.com/join/...`). Empty: the iPhone card says "coming soon" |
| `ALLOW_INDEXING` | `true` lets search engines list the page. Leave it unset while Muhan is in testing |

Change the "What's new" list in `site/index.html` with each version, and `version` in `app.json`.

### Test builds for Android and iPhone

**Android.** Actions > **Android test build** > Run workflow builds an APK on EAS (the `preview` profile), publishes it as a GitHub release with the file `muhan.apk`, and updates the release page, whose Download button always gets the newest one. It needs, once:

1. The steps under [Phone apps](#phone-apps): `npx eas-cli init` (commit the `projectId` it adds to `app.json`) and the `EXPO_PUBLIC_*` values in the **preview** EAS environment. The first preview build makes the Android signing key on EAS; keep it there, as every later build must be signed with the same key to install over the last one.
2. An Expo access token (expo.dev > Account settings > Access tokens; a robot user's token is best) saved as the repository **secret** `EXPO_TOKEN`.

Preview builds count up their version code on their own (`autoIncrement`), so a newer APK installs over an older one.

**iPhone.** Apple only lets testers install an app through TestFlight (or the App Store), and both need a paid Apple Developer Program membership (99 USD a year). Once there is one:

1. Make the app `com.salyani.muhan` in App Store Connect, and put its Apple ID in `eas.json` under `submit.production.ios.ascAppId`.
2. `npx eas-cli build --platform ios --profile production --auto-submit` on a computer the first time: EAS asks for the Apple sign-in, makes the certificates and sends the build to TestFlight.
3. In App Store Connect > TestFlight, make an external testing group, add the build (Apple reviews the first one, usually within a day) and turn on its **public link**.
4. Save that link as the Actions variable `IOS_TESTFLIGHT_URL` and run the **Release page** workflow (or push any change to `site/`).

Until then the release page sends iPhone users to the web app, which they can add to the Home Screen from Safari.

## Checks

```bash
npx tsc --noEmit
npx expo export --platform android
```

GitHub Actions runs the same on every pull request.
