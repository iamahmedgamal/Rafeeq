// The sighting look, from GitHub Actions, with the Firebase credential the automation already holds.
//
// 29 Dec 2026 (main, on Ahmed's rule): the look that records a new Hijri month ran on a Cloudflare Worker that was never
// deployed - the only deploy workflow failed on its first step because the repository has no Cloudflare token - and the
// Cloudflare cron cannot be seen from here anyway. The worker was only ever two things: an HTTP request to the authority
// and a write to Firestore. Both are reachable with the credential this repository already has.
//
// It calls the same route the worker called (`action=hijri_watch_cron`), in-process, so the window, the page reads, the
// row it writes, the missed-night report and the `lastCheckMs` the panel shows cannot drift between two copies.
//
// Every way this can be unable to work is an error, not a warning: no credential, a refusal, or a night that closed
// with no statement all fail the run.
import { handleHijriMonths } from '../server/_hijriMonthsApi.js'
import { recordRun } from './automationRun.mjs'

const startedAt = Date.now()
const fail = (message) => {
  console.error(`::error::${message}`)
  process.exit(1)
}

const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()
if (!raw) fail('FCM_SERVICE_ACCOUNT_JSON is empty, so the sighting look cannot run. A watcher that cannot run must fail loudly.')
let sa
try {
  sa = JSON.parse(raw)
} catch (error) {
  fail(`FCM_SERVICE_ACCOUNT_JSON is not valid JSON (${error?.message || error}), so the sighting look cannot run.`)
}
for (const field of ['project_id', 'client_email', 'private_key']) {
  if (!sa?.[field]) fail(`FCM_SERVICE_ACCOUNT_JSON has no ${field}, so the sighting look cannot run.`)
}

// The month store reads its credential from FIREBASE_SERVICE_ACCOUNT, not from the FCM variable this repository names.
// The first dispatch proved it: the route answered 503 `store_unavailable` while the right JSON sat under the other
// name. Same secret, same shape - only the name differs, and setting it here is what makes the route reach Firestore.
process.env.FIREBASE_SERVICE_ACCOUNT = raw

// The route answers to a bearer secret and to nothing else. The value is generated here, used in the same request, and
// never leaves this process; the route still runs its constant-time comparison.
const CRON = `actions-${process.pid}-${Date.now()}`
process.env.CRON_SECRET = CRON

let status = 0
let payload = null
const res = {
  status(code) { status = code; return res },
  json(body) { payload = body; return res },
  end() { return res },
  setHeader() { return res },
  getHeader() { return undefined },
}

try {
  await handleHijriMonths({ method: 'POST', headers: { authorization: `Bearer ${CRON}` }, query: { action: 'hijri_watch_cron' } }, res)
} catch (error) {
  fail(`the sighting route threw before answering: ${error?.message || error}`)
}

if (status === 401) fail('the sighting route refused the run (401): the secret this script set did not reach it.')
if (status !== 200) fail(`the sighting route answered HTTP ${status}: ${JSON.stringify(payload)}`)

// The panel can pause the watcher. A paused watcher answers honestly, and that is not a failure.
if (payload?.skipped) {
  console.log(`::notice::the sighting look is paused from the dashboard (${payload.reason || 'paused'}); nothing was looked at.`)
  await recordRun({
    jobId: 'hijri_watch',
    status: 'success',
    processedCount: 0,
    durationMs: Date.now() - startedAt,
    summary: { skipped: payload.reason || 'paused', note: payload.note || 'الفحص متوقف من الداشبورد.' },
  })
  process.exit(0)
}

console.log(JSON.stringify(payload))
// The record the panel reads. `wrote` is the only field that means a month row landed; `checked` says whether the
// window was open at all, so a quiet night and a dead watcher do not look the same in the history.
await recordRun({
  jobId: 'hijri_watch',
  status: payload?.missed ? 'warning' : 'success',
  processedCount: Number(payload?.requests) || 0,
  durationMs: Date.now() - startedAt,
  summary: {
    checked: payload?.checked === true,
    reason: payload?.reason || null,
    wrote: payload?.wrote === true,
    conflict: payload?.conflict === true,
    lastRunAt: payload?.lastRunAt || null,
    window: payload?.window || null,
    missed: payload?.missed || null,
  },
})

if (payload?.missed) fail(`a sighting night closed with no statement: ${JSON.stringify(payload.missed)}`)
