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

async function runDeletions(env) {
  const r = await fetch(`${BASE}/api/account`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.CRON_SECRET}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'run_deletions' })
  })
  const body = await r.text()
  console.log(`cron run_deletions -> ${r.status} ${body.slice(0, 300)}`)
  return { status: r.status, body }
}

async function runAutomation(env) {
  const r = await fetch(`${BASE}/api/automation`, {
    headers: { Authorization: `Bearer ${env.CRON_SECRET}` }
  })
  console.log(`cron automation -> ${r.status}`)
  return { status: r.status }
}

async function runSchoolSync(env) {
  const r = await fetch(`${BASE}/api/sync-schools`, {
    headers: { Authorization: `Bearer ${env.CRON_SECRET}` }
  })
  console.log(`cron sync-schools -> ${r.status}`)
  return { status: r.status }
}

async function runJob(cron, env) {
  if (cron === '0 2 * * *') {
    return { job: 'automation', automation: await runAutomation(env) }
  }
  if (cron === '0 3 * * *') {
    // Each job is isolated: a failure in one must never skip the other.
    let deletions
    try {
      deletions = await runDeletions(env)
    } catch (e) {
      console.log(`cron run_deletions threw: ${e && e.message}`)
      deletions = { status: 0, error: String(e && e.message) }
    }
    let sync
    try {
      sync = await runSchoolSync(env)
    } catch (e) {
      console.log(`cron sync-schools threw: ${e && e.message}`)
      sync = { status: 0, error: String(e && e.message) }
    }
    return { job: 'deletions+sync-schools', deletions, sync }
  }
  return { job: 'unmapped', cron }
}

export default {
  async scheduled(event, env) {
    await runJob(event.cron, env)
  }
}
