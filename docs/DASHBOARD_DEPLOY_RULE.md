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

## The dashboard's API is the main site's, not its own origin (12/12/2026)

`ijimmy` and `rafeeq-panel` serve the same build, but their own `/api` has no secrets: measured on 12/12/2026,
`ijimmy` carried only `VITE_ANDROID_RELEASE_BUILD` and `VITE_ANDROID_RELEASE_VERSION`, while `rafeeq-eg` carried the
nine secret values (`FIREBASE_SERVICE_ACCOUNT` among them). A relative `/api/...` call made from the panel therefore
returns `503 service_unavailable`, and it does so quietly - the screen just shows an error state.

So dashboard code never fetches a relative `/api` path. It goes through `adminApi(...)` or `apiUrl(...)`, which route
panel hosts to `PROD_API_ORIGIN` (`src/utils/apiBase.js`, `src/utils/panelHosts.js`). Reading `/api/account?action=pack_manifest`
on the panel's own origin is not a check of anything; it tests a path nothing calls.
