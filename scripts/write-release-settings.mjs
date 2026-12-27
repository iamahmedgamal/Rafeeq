// Writes the release fields `settings/app` must carry, from the manifest the release just published (21 Dec 2026).
//
// The app learns that an update exists from /api/account?action=app_update, which reads settings/app. Those fields used
// to be typed into a dashboard form by hand and had drifted to 2.10.56/398 while the published release was 2.12.0/462, so
// every device was told about a release two versions old. This step is the writer: one manifest in, six fields out.
//
// It fails loudly when it cannot write. A release that publishes an APK and leaves the app unaware of it is the failure
// this script exists to prevent, so a missing credential is an error and not a skip.
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getServiceAccount, getGoogleAccessToken, partialUpdateWrite } from '../server/_firebaseAdmin.js'
import { releaseSettingsFields, floorProblem, apkLinkProblem, androidReleaseDoc } from './android-release-manifest.mjs'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const [manifestPath, repo] = args.filter(arg => !arg.startsWith('--'))
if (!manifestPath) {
  console.error('usage: node scripts/write-release-settings.mjs <android-release.json> [repo] [--dry-run]')
  process.exit(2)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
// The floor is a promise that a build someone is on can still be replaced. Writing a floor above the build the public
// channel actually serves locks out everyone below it with no version to move to, so the floor is checked against the
// live release at the moment of writing and refused if it would sit above it (21 Dec 2026). What the owner is running
// himself is not the number that matters here; what the website serves is.
// The floor stays 0 until the Play build reaches the same version (owner, 21 Dec 2026). A floor above the Play build
// locks out everyone who installed from the store: they cannot install the website APK over it (different signature), so
// they would be told to update with nothing they can update to. `mandatory` is the switch that makes the screen
// unskippable; the floor is the switch that refuses to run the app at all, and it stays down until the store catches up.
const requestedFloor = Number(process.env.MIN_SUPPORTED_BUILD || 0)
const publicRelease = await (async () => {
  try {
    const r = await fetch('https://rafeeq-eg.pages.dev/api/account?action=android_release&v=' + Date.now())
    if (!r.ok) return { ok: false, status: r.status }
    const j = await r.json()
    return { ok: true, build: Number(j.build) }
  } catch (e) { return { ok: false, error: String((e && e.message) || e) } }
})()
if (!publicRelease.ok || !Number.isFinite(publicRelease.build)) {
  console.error('::error::could not read the public release channel (' + JSON.stringify(publicRelease) + '), so the floor cannot be checked and settings/app was not written.')
  process.exit(1)
}
// mandatory on this channel (owner, 21 Dec 2026): everyone who has the app is told to update, not invited to. It is safe
// for store installs because a Play build never reaches the APK path at all - UpdateCard.kt returns the default policy and
// a null manifest when BuildConfig.PLAY_BUILD is set - and the floor stays 0, so the only thing mandatory changes is
// whether the update screen can be dismissed.
// A forced screen behind a link that does not serve the build is a locked app, so the switch is set only after the
// published URL answers with a real download of the manifest's own bytes. If it does not, the release still reaches
// devices as optional and this step fails loudly rather than walling anyone.
const requestedMode = process.env.UPDATE_MODE || 'mandatory'
let updateMode = requestedMode
let linkIssue = ''
if (requestedMode === 'mandatory') {
  linkIssue = await apkLinkProblem(manifest)
  if (linkIssue) updateMode = 'optional'
}
const fields = releaseSettingsFields({ ...manifest, repo: repo || manifest.repo || 'iamahmedgamal/Rafeeq-eg' }, { updateMode, minSupportedBuild: requestedFloor })
const floorIssue = floorProblem(fields.minSupportedBuild, publicRelease.build)
if (floorIssue) {
  console.error(`::error::${floorIssue}: minSupportedBuild ${fields.minSupportedBuild}, public channel serves ${publicRelease.build}. Every device below the floor would be told to update with nothing to move to. Lower the floor or publish the build first.`)
  process.exit(1)
}

// --dry-run prints the six fields the manifest resolves to and what the channel serves now, and writes nothing. It needs
// no credential, so the values can be read and compared before anyone commits them.
if (dryRun) {
  console.log('dry run, nothing written. settings/app would become: ' + JSON.stringify(fields, null, 1))
  console.log('the channel serves now: ' + (await (async () => {
    try {
      const r = await fetch('https://rafeeq-eg.pages.dev/api/account?action=app_update&v=' + Date.now())
      if (!r.ok) return 'app_update answered ' + r.status
      const j = await r.json()
      return `${j.release && j.release.version}/${j.release && j.release.build} ${j.updateMode} floor ${j.minSupportedBuild}`
    } catch (e) { return 'app_update could not be read: ' + String((e && e.message) || e).slice(0, 120) }
  })()))
  process.exit(0)
}

// The deploy environment carries the Firebase service account as FCM_SERVICE_ACCOUNT_JSON; FIREBASE_SERVICE_ACCOUNT is
// what the server reads at runtime. Both are the same credential, so the step accepts either and invents no new secret
// (21 Dec 2026). If the account it finds cannot write Firestore, the write below fails and says so - that is a permission
// fact, not something to paper over.
const sa = (() => {
  const fromEnv = (() => { try { return getServiceAccount() } catch { return null } })()
  if (fromEnv && fromEnv.project_id) return fromEnv
  for (const name of ['FCM_SERVICE_ACCOUNT_JSON', 'GOOGLE_SERVICE_ACCOUNT_JSON']) {
    const raw = String(process.env[name] || '').trim()
    if (!raw) continue
    try { const parsed = JSON.parse(raw); if (parsed && parsed.project_id) return parsed } catch {}
  }
  return null
})()
if (!sa) {
  console.error('::error::No Firebase service account in the environment (looked for FIREBASE_SERVICE_ACCOUNT and FCM_SERVICE_ACCOUNT_JSON), so settings/app was not written and the app will not learn about this release.')
  process.exit(1)
}

let token = ''
try {
  token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
} catch (e) {
  // A credential that cannot sign is a fact to report, not a stack trace to leave in the log: the release is public and
  // the app does not know about it, and whoever reads this needs to know that in one line.
  console.error('::error::the service account could not mint a Firestore token (' + String((e && e.message) || e).slice(0, 160) + '), so settings/app was not written.')
  process.exit(1)
}
if (!token) {
  console.error('::error::could not obtain a Firestore access token, so settings/app was not written.')
  process.exit(1)
}

// A merge write of exactly these six fields: the rest of settings/app (referral awards, pack switches) is not ours here.
// The audit row rides in the same commit, because a writer that leaves no trace is a hole: the dashboard's publish path
// writes publish_settings with detail and by, and a script that moved the same document without one made "who changed
// this" unanswerable (owner's rule, 24 Dec 2026). `by` names the writer honestly - a script has no staff address.
const root = `projects/${sa.project_id}/databases/(default)/documents`
const publishedAt = new Date().toISOString()
const res = await fetch(`https://firestore.googleapis.com/v1/${root}:commit`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ writes: [
    partialUpdateWrite(`${root}/settings/app`, fields),
    // 27 Dec 2026: android_release is served from this document, and until now only that endpoint's own background refresh
    // wrote it - from the receipt as GitHub's CDN returned it. When the receipt and the APK were replaced together, the
    // refresh never landed and the endpoint kept serving the old build under a link that already served the new one. Both
    // documents come from the same manifest now, in one commit.
    partialUpdateWrite(`${root}/settings/androidRelease`, androidReleaseDoc(manifest, publishedAt)),
    partialUpdateWrite(`${root}/auditLog/${randomUUID()}`, { action: 'publish_settings', detail: 'app', ts: publishedAt, by: 'script:write-release-settings' }, { exists: false }),
    partialUpdateWrite(`${root}/auditLog/${randomUUID()}`, { action: 'publish_settings', detail: 'androidRelease', ts: publishedAt, by: 'script:write-release-settings' }, { exists: false })
  ] }),
})
if (!res.ok) {
  console.error(`::error::settings/app was not written (${res.status}). The release is published; the app will not learn about it until this succeeds.`)
  console.error((await res.text()).slice(0, 500))
  process.exit(1)
}
console.log('settings/app updated: ' + JSON.stringify(fields))
// What the app will actually read. The endpoint is stale-while-revalidate, so it may still serve the previous document
// for up to its short TTL; this prints which answer the channel gave at this moment instead of assuming the write landed
// in the cache too.
const served = await (async () => {
  try {
    const r = await fetch('https://rafeeq-eg.pages.dev/api/account?action=app_update&v=' + Date.now())
    if (!r.ok) return 'app_update answered ' + r.status
    const j = await r.json()
    return `app_update serves ${j.release && j.release.version}/${j.release && j.release.build} ${j.updateMode} floor ${j.minSupportedBuild}`
  } catch (e) { return 'app_update could not be read: ' + String((e && e.message) || e).slice(0, 120) }
})()
console.log(served)
if (linkIssue) {
  console.error(`::error::${manifest.apkUrl} did not serve the build (${linkIssue}), so settings/app was written as optional, not mandatory. Devices are told about the release and can still skip it. Fix the link, then set UPDATE_MODE=mandatory.`)
  process.exit(1)
}
