// Writes the release fields `settings/app` must carry, from the manifest the release just published (21 Dec 2026).
//
// The app learns that an update exists from /api/account?action=app_update, which reads settings/app. Those fields used
// to be typed into a dashboard form by hand and had drifted to 2.10.56/398 while the published release was 2.12.0/462, so
// every device was told about a release two versions old. This step is the writer: one manifest in, six fields out.
//
// It fails loudly when it cannot write. A release that publishes an APK and leaves the app unaware of it is the failure
// this script exists to prevent, so a missing credential is an error and not a skip.
import { readFileSync } from 'node:fs'
import { getServiceAccount, getGoogleAccessToken, toFsDoc } from '../server/_firebaseAdmin.js'
import { releaseSettingsFields } from './android-release-manifest.mjs'

const [manifestPath, repo] = process.argv.slice(2)
if (!manifestPath) {
  console.error('usage: node scripts/write-release-settings.mjs <android-release.json> [repo]')
  process.exit(2)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
// 462 is the owner's decision (21 Dec 2026): he is on 462, and anyone at or below it is told to update rather than
// invited. It is a floor, not a version - the release itself still comes from the manifest.
const MIN_SUPPORTED_BUILD = Number(process.env.MIN_SUPPORTED_BUILD || 462)
const fields = releaseSettingsFields({ ...manifest, repo: repo || manifest.repo || 'iamahmedgamal/Rafeeq-eg' }, { updateMode: 'mandatory', minSupportedBuild: MIN_SUPPORTED_BUILD })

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
const mask = Object.keys(fields).map(key => 'updateMask.fieldPaths=' + encodeURIComponent(key)).join('&')
const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/settings/app?${mask}`
const res = await fetch(url, {
  method: 'PATCH',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: toFsDoc(fields) }),
})
if (!res.ok) {
  console.error(`::error::settings/app was not written (${res.status}). The release is published; the app will not learn about it until this succeeds.`)
  console.error((await res.text()).slice(0, 500))
  process.exit(1)
}
console.log('settings/app updated: ' + JSON.stringify(fields))
