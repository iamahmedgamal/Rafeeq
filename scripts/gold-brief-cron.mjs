// The daily gold brief: prepared, and off.
//
// 29 Dec 2026 (main): prepare the path, do not switch it on. This sends a notification to people, and that is the
// owner's decision, not a schedule's. So the gate is explicit, it defaults to off, and it is read from the environment
// rather than assumed: with `RAFEEQ_DAILY_GOLD_ENABLED` unset, this prints one notice line and exits green having sent
// nothing at all.
//
// The route is the one that already exists (`action=daily_gold` in api/notify.js, `handleDailyGoldCron`), called
// in-process with a secret generated here, so there is one gold path and not a second implementation.
import { handleDailyGoldCron } from '../server/_dailyPriceBrief.js'
import { recordRun } from './automationRun.mjs'

const startedAt = Date.now()
const fail = (message) => {
  console.error(`::error::${message}`)
  process.exit(1)
}

const enabled = String(process.env.RAFEEQ_DAILY_GOLD_ENABLED || '').trim().toLowerCase() === 'true'
if (!enabled) {
  console.log('::notice::the daily gold brief is prepared and switched off: RAFEEQ_DAILY_GOLD_ENABLED is not true. Nothing was sent and nothing was recorded as a run.')
  process.exit(0)
}

const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()
if (!raw) fail('RAFEEQ_DAILY_GOLD_ENABLED is true but FCM_SERVICE_ACCOUNT_JSON is empty, so the brief cannot be built or sent.')

// The gold route reads its credential from FIREBASE_SERVICE_ACCOUNT, not from the FCM variable this repository names.
process.env.FIREBASE_SERVICE_ACCOUNT = raw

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
  await handleDailyGoldCron({ method: 'GET', headers: { authorization: `Bearer ${CRON}` }, query: { action: 'daily_gold' } }, res)
} catch (error) {
  fail(`the gold route threw before answering: ${error?.message || error}`)
}
console.log(JSON.stringify({ status, payload }))
await recordRun({
  jobId: 'daily_gold',
  status: status === 200 ? 'success' : 'warning',
  processedCount: Number(payload?.sent) || 0,
  durationMs: Date.now() - startedAt,
  summary: { http: status, sent: payload?.sent ?? null, skipped: payload?.skipped ?? null, reason: payload?.reason ?? null },
})
if (status !== 200) fail(`the gold route answered HTTP ${status}: ${JSON.stringify(payload)}`)
