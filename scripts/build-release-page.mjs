// Builds the release page (site/), which the web app's container serves at
// the site's root, with the web app itself under /app.
//
//   node scripts/build-release-page.mjs
//
// The container runs this when it starts (docker/05-muhan-env.envsh). Settings,
// all optional:
//
//   WEB_APP_URL          the Muhan web app: a path on this site or an https
//                        address, default /app/
//   DASHBOARD_URL        the Muhan dashboard for staff (https), default https://muhan-dashboard.salyani.org
//   PRIVACY_URL          the privacy policy (https), default the dashboard's /privacy
//   IOS_TESTFLIGHT_URL   the public TestFlight link (https://testflight.apple.com/join/...);
//                        empty shows "coming soon" on the iPhone card
//   ALLOW_INDEXING       "true" lets search engines index the page; off while Muhan is in testing
//   FETCH_ANDROID_RELEASE "true" asks GitHub for the latest release, and shows
//                        its muhan.apk; if there is none or GitHub can't be
//                        reached, the Android card says "coming soon"
//   ANDROID_RELEASE_JSON for trying the page out: a file with a release
//                        (`gh api repos/OWNER/REPO/releases/latest`) to use instead
//   GITHUB_REPOSITORY    owner/repo, default infotechnab/muhan
//   OUT_DIR              default _site
//
// No dependencies: Node 20 or later.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = join(root, 'site');
const outDir = resolve(root, process.env.OUT_DIR || '_site');
const APK_NAME = 'muhan.apk';

function env(name, fallback = '') {
  const value = (process.env[name] ?? '').trim();
  return value || fallback;
}

function httpsUrl(name, fallback, allowedHost) {
  const value = env(name, fallback);
  if (!value) return '';
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not a web address: ${value}`);
  }
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !local) || url.username || url.password) {
    throw new Error(`${name} must be an https:// address (or http://localhost for testing) without a user name: ${value}`);
  }
  if (allowedHost && url.hostname !== allowedHost) {
    throw new Error(`${name} must be on ${allowedHost}: ${value}`);
  }
  return url.href;
}

const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const repository = env('GITHUB_REPOSITORY', 'infotechnab/muhan');
if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
  throw new Error(`GITHUB_REPOSITORY must be owner/repo: ${repository}`);
}
const repoUrl = `https://github.com/${repository}`;
// A path on this site ("/app/"), or an https address elsewhere.
const webAppSetting = env('WEB_APP_URL', '/app/');
const webAppUrl = /^\/(?![/\\])[\w./-]*$/.test(webAppSetting) ? webAppSetting : httpsUrl('WEB_APP_URL');
const dashboardUrl = httpsUrl('DASHBOARD_URL', 'https://muhan-dashboard.salyani.org');
const privacyUrl = httpsUrl('PRIVACY_URL', 'https://muhan-dashboard.salyani.org/privacy');
const testFlightUrl = httpsUrl('IOS_TESTFLIGHT_URL', '', 'testflight.apple.com');
const allowIndexing = env('ALLOW_INDEXING') === 'true';

const appJson = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
const version = String(appJson.expo?.version ?? '');
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`app.json expo.version is not x.y.z: ${version}`);
}

function pickApk(release) {
  const apk = (release?.assets ?? []).find((asset) => asset.name === APK_NAME);
  return apk ? { release, apk } : null;
}

async function fetchRelease() {
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'muhan-release-page' },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404) return null; // no release yet
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    return pickApk(await response.json());
  } catch (error) {
    console.warn(`Couldn't get the latest Android build (${error.message}); showing it as coming soon.`);
    return null;
  }
}

function readRelease() {
  const file = env('ANDROID_RELEASE_JSON');
  if (!file || !existsSync(file)) return null;
  const text = readFileSync(file, 'utf8').trim();
  if (!text) return null;
  let release;
  try {
    release = JSON.parse(text);
  } catch {
    console.warn(`${file} is not JSON; showing the Android card as coming soon.`);
    return null;
  }
  return pickApk(release);
}

const androidRelease = env('FETCH_ANDROID_RELEASE') === 'true' ? await fetchRelease() : readRelease();

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kathmandu' });
}

function androidCard() {
  const found = androidRelease;
  if (!found) {
    return `          <div class="card soon">
            <h3>Android</h3>
            <span class="badge">Coming soon</span>
            <p class="muted">The first Android test build is on its way. Until then, use the web app in your phone's browser.</p>
          </div>`;
  }
  const { release, apk } = found;
  const sizeMb = Math.max(1, Math.round(Number(apk.size) / 1e6));
  const details = [release.name || release.tag_name, formatDate(release.published_at), `${sizeMb}&nbsp;MB`]
    .filter(Boolean)
    .map((part, i) => (i === 2 ? part : escapeHtml(part)))
    .join(' · ');
  const download = `${repoUrl}/releases/latest/download/${APK_NAME}`;
  return `          <div class="card">
            <h3>Android</h3>
            <p class="muted">${details}</p>
            <a class="button" href="${escapeHtml(download)}">Download for Android</a>
            <details>
              <summary>How to install</summary>
              <ol>
                <li>Open this page on your Android phone and tap Download. If the browser warns about the file type, choose Download anyway.</li>
                <li>Open ${APK_NAME}. When Android asks, allow installs from this source, then tap Install.</li>
                <li>If Play Protect warns about an unknown app, tap More details, then Install anyway.</li>
              </ol>
              <p class="muted">A newer build installs over the old one and keeps what you've saved.</p>
            </details>
          </div>`;
}

function iosCard() {
  if (!testFlightUrl) {
    return `          <div class="card soon">
            <h3>iPhone</h3>
            <span class="badge">Coming soon</span>
            <p class="muted">iPhone test builds will come through TestFlight, Apple's app for trying apps before they're in the App Store. Until then, use the web app: in Safari, tap Share, then Add to Home Screen.</p>
          </div>`;
  }
  return `          <div class="card">
            <h3>iPhone</h3>
            <p class="muted">Test builds through TestFlight, Apple's app for trying apps before they're in the App Store.</p>
            <a class="button" href="${escapeHtml(testFlightUrl)}">Join the test on iPhone</a>
            <details>
              <summary>How to install</summary>
              <ol>
                <li>Install TestFlight from the App Store.</li>
                <li>Open the link on your iPhone and tap Accept, then Install.</li>
                <li>Open Muhan from your home screen. New test builds show up in TestFlight.</li>
              </ol>
              <p class="muted">Each build works for 90 days, and a newer one installs over it.</p>
            </details>
          </div>`;
}

const values = {
  ROBOTS: allowIndexing ? '' : '<meta name="robots" content="noindex">',
  ANDROID_CARD: androidCard(),
  IOS_CARD: iosCard(),
  WEB_APP_URL: escapeHtml(webAppUrl),
  WEB_APP_HOST: webAppUrl.startsWith('/') ? '' : `<p class="small muted">${escapeHtml(new URL(webAppUrl).host)}</p>`,
  PRIVACY_URL: escapeHtml(privacyUrl),
  DASHBOARD_URL: escapeHtml(dashboardUrl),
  RELEASES_URL: escapeHtml(`${repoUrl}/releases`),
  SOURCE_URL: escapeHtml(repoUrl),
  VERSION: escapeHtml(version),
};

let html = readFileSync(join(siteDir, 'index.html'), 'utf8');
html = html.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => {
  if (!(key in values)) throw new Error(`site/index.html uses an unknown value: ${match}`);
  return values[key];
});

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(siteDir, 'img'), join(outDir, 'img'), { recursive: true });
cpSync(join(siteDir, 'style.css'), join(outDir, 'style.css'));
writeFileSync(join(outDir, 'index.html'), html);
// Serve the files as they are, without Jekyll.
writeFileSync(join(outDir, '.nojekyll'), '');

console.log(`Release page built in ${outDir} (version ${version}, Android ${androidRelease ? 'build available' : 'coming soon'}, iPhone ${testFlightUrl ? 'TestFlight' : 'coming soon'}).`);
