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

const sa = (() => { try { return getServiceAccount() } catch { return null } })()
if (!sa || !sa.project_id) {
  console.error('::error::FIREBASE_SERVICE_ACCOUNT is not set, so settings/app was not written and the app will not learn about this release. Set the credential and re-run this step.')
  process.exit(1)
}

const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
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
