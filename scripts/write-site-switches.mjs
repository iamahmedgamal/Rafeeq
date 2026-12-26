// Writes the two settings that decide where the website sends a person who wants the app (26 Dec 2026).
//
// `playStoreEnabled` and `playStoreUrl` are read by the landing page and the install page through
// /api/account?action=site_settings, and by nothing else. They were dashboard-only: the switch existed, the code that
// honours it existed, and the only way to publish it was a staff login. This is the writer, so the decision the owner
// makes can be carried out by the same dispatch that carries a release.
//
// It writes two fields and one audit row, and it refuses a URL that is not Rafeeq's own listing: a store button that
// points at another app, a search page or a 404 is worse than no store button at all.
import { randomUUID } from 'node:crypto'
import { getServiceAccount, getGoogleAccessToken, partialUpdateWrite } from '../server/_firebaseAdmin.js'
import { isRafeeqPlayListing } from '../src/utils/playListing.js'

const args = process.argv.slice(2)
const value = name => {
  const i = args.indexOf(`--${name}`)
  return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : ''
}
const dryRun = args.includes('--dry-run')

const enabledRaw = value('play-enabled')
const url = value('play-url').trim()
if (!['true', 'false'].includes(enabledRaw)) {
  console.error('usage: node scripts/write-site-switches.mjs --play-enabled true|false --play-url <listing> [--dry-run]')
  process.exit(2)
}
const enabled = enabledRaw === 'true'
// A URL is only meaningful with the switch on, and the switch is only meaningful with a listing the site will render.
// An "on" with a URL the site refuses is the silent no-op this writer exists to prevent.
if (enabled && !isRafeeqPlayListing(url)) {
  console.error(`::error::${JSON.stringify(url)} is not Rafeeq's Play listing (https://play.google.com/store/apps/details?id=eg.rafeeq.app), so nothing was written.`)
  process.exit(1)
}
const fields = { playStoreEnabled: enabled, ...(url ? { playStoreUrl: url } : {}) }

if (dryRun) {
  console.log('dry run, nothing written. settings/app would become: ' + JSON.stringify(fields, null, 1))
  process.exit(0)
}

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
  console.error('::error::No Firebase service account in the environment (looked for FIREBASE_SERVICE_ACCOUNT and FCM_SERVICE_ACCOUNT_JSON), so settings/app was not written.')
  process.exit(1)
}

let token = ''
try {
  token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
} catch (e) {
  console.error('::error::the service account could not mint a Firestore token (' + String((e && e.message) || e).slice(0, 160) + '), so settings/app was not written.')
  process.exit(1)
}
if (!token) {
  console.error('::error::could not obtain a Firestore access token, so settings/app was not written.')
  process.exit(1)
}

// The audit row rides in the same commit, and `by` names the writer honestly: a script has no staff address.
const root = `projects/${sa.project_id}/databases/(default)/documents`
const at = new Date().toISOString()
const res = await fetch(`https://firestore.googleapis.com/v1/${root}:commit`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ writes: [
    partialUpdateWrite(`${root}/settings/app`, fields),
    partialUpdateWrite(`${root}/auditLog/${randomUUID()}`, { action: 'publish_settings', detail: 'app', ts: at, by: 'script:write-site-switches' }, { exists: false })
  ] }),
})
if (!res.ok) {
  console.error(`::error::settings/app was not written (${res.status}).`)
  console.error((await res.text()).slice(0, 500))
  process.exit(1)
}
console.log('settings/app updated: ' + JSON.stringify(fields))

// What the site will actually read. The endpoint is edge-cached, so this prints the answer the channel gave at this
// moment instead of assuming the write landed in the cache too.
const served = await (async () => {
  try {
    const r = await fetch('https://rafeeq-eg.pages.dev/api/account?action=site_settings&v=' + Date.now())
    if (!r.ok) return 'site_settings answered ' + r.status
    const j = await r.json()
    const s = (j && j.settings) || {}
    return `site_settings serves playStoreEnabled=${JSON.stringify(s.playStoreEnabled)} playStoreUrl=${JSON.stringify(s.playStoreUrl)}`
  } catch (e) { return 'site_settings could not be read: ' + String((e && e.message) || e).slice(0, 120) }
})()
console.log(served)
