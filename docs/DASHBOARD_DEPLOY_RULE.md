# Dashboard deploy rule (05/12/2026)

Cloudflare Pages projects `ijimmy` and `rafeeq-panel` are both connected to GitHub `iamahmedgamal/Rafeeq`,
build command `npm run build`, production branch `main`. Every push to `main` rebuilds production on BOTH,
from main's tree. Pushes to other branches (dash1) only make previews.

What happened on 05/12/2026: main e263c50 was pushed at 18:05 UTC and replaced the dash1 ad_hoc dashboard
(946fdce) with main's older dashboard (chunk index-v0SxUTfd.js) on both projects.

Rule:
1. main must carry the dashboard tree at the moment of the single release push.
2. Every push to main is followed immediately by an ad_hoc deploy of the dashboard to BOTH projects, with
   `--commit-hash` and `--commit-message`, then a readback: fetch the served index.html, read the index chunk
   hash, md5 the served bundle, and confirm it is the expected one. The deploy tool's success message is not proof.
3. Do not change Cloudflare project settings to avoid this, and do not merge a branch into main only to fix it
   (a main push can fire the Android workflow).
4. The app's update check reads /api/account?action=android_release. Static /version.json is a pinned stale
   floor: leave it, and do not press the dashboard button that fills release settings from it.

## The gate is in the build script, not in the project settings (20/12/2026)

Rule 3 above still stands: the Cloudflare projects are not reconfigured to solve a queue problem. Instead `npm run build`
runs `scripts/build-gate.mjs` first. The gate reads the sha of the last deployed build from that project's own
`build-info.json`, asks GitHub which files changed between it and the commit being built, and finishes without a build
when every one of them is outside what the site is built from - `docs/`, `tests/`, `.github/`, `app/`, `.claude/`, and
markdown that is not served from `public/` or `src/`.

Every uncertainty builds: not on Cloudflare, no commit sha, no previous build, no file list, a truncated file list, a
failed request, or a single changed input. A build that was not needed costs minutes; a build that was skipped when it
was needed leaves the site on an old bundle, which is the failure this file exists to prevent.

The previous chain is kept as `npm run build:full`. `RFQ_BUILD_GATE=off` or `--force` runs it regardless.

The gate is in the build script, and exiting **1** when it skips is deliberate: a red deployment on a commit that
changes no build input is the correct behaviour. A build that exits 0 without producing `dist/` either fails the
deployment anyway or publishes an empty one, and the second outcome is the site going down for a docs commit.

Measured on 20/12/2026, locally: `npm run prebuild` 5 s, the full build 24 s, and the gate's two requests 0.6 s
(128 ms for `build-info.json`, 472 ms for the compare). On Cloudflare the dependency install still happens before the
gate; what the gate removes is the build steps, not `npm ci`.

## The dashboard's API is the main site's, not its own origin (12/12/2026)

`ijimmy` and `rafeeq-panel` serve the same build, but their own `/api` has no secrets: measured on 12/12/2026,
`ijimmy` carried only `VITE_ANDROID_RELEASE_BUILD` and `VITE_ANDROID_RELEASE_VERSION`, while `rafeeq-eg` carried the
nine secret values (`FIREBASE_SERVICE_ACCOUNT` among them). A relative `/api/...` call made from the panel therefore
returns `503 service_unavailable`, and it does so quietly - the screen just shows an error state.

So dashboard code never fetches a relative `/api` path. It goes through `adminApi(...)` or `apiUrl(...)`, which route
panel hosts to `PROD_API_ORIGIN` (`src/utils/apiBase.js`, `src/utils/panelHosts.js`). Reading `/api/account?action=pack_manifest`
on the panel's own origin is not a check of anything; it tests a path nothing calls.
