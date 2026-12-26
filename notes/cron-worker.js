// Standalone Cloudflare Worker running Rafeeq's daily jobs (replaces the Vercel crons).
// Cron triggers (Settings -> Triggers -> Cron Triggers):
//   0 2 * * *  -> GET  /api/automation
//   0 3 * * *  -> POST /api/account { action: "run_deletions" }  then  GET /api/sync-schools
// The deletion queue runs first in the 3am run, in its own request, so the 7-day deletion
// promise never depends on the automation or school-sync jobs finishing. The free plan allows
// 5 cron triggers per account and all 5 are already used (2 here + 3 dashboard snapshots), so
// the deletion call shares the 3am trigger instead of taking a fourth one.
// Secret: CRON_SECRET (same value as the Pages project variable).
const BASE = 'https://rafeeq-eg.pages.dev'

// Do not log whole response bodies: account jobs can return private deletion details.
// A transport failure or backend refusal must mark the invocation failed, not merely print it.
async function callJob(path, name, env, fetcher, options = {}) {
  const r = await fetcher(`${BASE}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${env.CRON_SECRET}`, ...options.headers },
    signal: AbortSignal.timeout(120000)
  })
  let payload
  try { payload = await r.json() } catch { throw new Error(`${name}: HTTP ${r.status}, invalid JSON`) }
  console.log(`cron ${name} -> ${r.status}`)
  // A deliberate dashboard pause is not an outage; the backend returns a specific 409 reason.
  if (name === 'automation' && r.status === 409 && payload?.error === 'job_disabled') {
    return { status: r.status, skipped: 'disabled' }
  }
  if (!r.ok || payload?.ok !== true) throw new Error(`${name}: HTTP ${r.status}, unsuccessful response`)
  if (name === 'automation' && (payload.logged !== true || !['success', 'warning'].includes(payload.report?.status))) {
    throw new Error(`${name}: report or run history unavailable`)
  }
  if (name === 'sync-schools' && payload.auditFailed === true) throw new Error(`${name}: audit write failed`)
  return { status: r.status }
}

async function runDeletions(env, fetcher) {
  return callJob('/api/account', 'run_deletions', env, fetcher, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'run_deletions' })
  })
}
async function runAutomation(env, fetcher) { return callJob('/api/automation', 'automation', env, fetcher) }
async function runSchoolSync(env, fetcher) { return callJob('/api/sync-schools', 'sync-schools', env, fetcher) }

export async function runJob(cron, env, fetcher = fetch) {
  if (cron === '0 2 * * *') {
    return { job: 'automation', automation: await runAutomation(env, fetcher) }
  }
  if (cron === '0 3 * * *') {
    // Each job is isolated: a failure in one must never skip the other.
    let deletions
    try {
      deletions = await runDeletions(env, fetcher)
    } catch (e) {
      console.log(`cron run_deletions threw: ${e && e.message}`)
      deletions = { status: 0, error: String(e && e.message) }
    }
    let sync
    try {
      sync = await runSchoolSync(env, fetcher)
    } catch (e) {
      console.log(`cron sync-schools threw: ${e && e.message}`)
      sync = { status: 0, error: String(e && e.message) }
    }
    const failed = [deletions.error && 'run_deletions', sync.error && 'sync-schools'].filter(Boolean)
    if (failed.length) throw new Error(`cron failed: ${failed.join(', ')}`)
    return { job: 'deletions+sync-schools', deletions, sync }
  }
  return { job: 'unmapped', cron }
}

export default {
  async scheduled(event, env) {
    await runJob(event.cron, env)
  }
}
