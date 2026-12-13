// Standalone Cloudflare Worker replacing the two Vercel crons.
// Dashboard: Workers & Pages -> Create -> Worker -> paste this, then Settings ->
// Triggers -> Cron Triggers: "0 2 * * *" and "0 3 * * *". Add secret CRON_SECRET
// (same value as the Pages project variable).
export default {
  async scheduled(event, env) {
    const targets = {
      '0 2 * * *': '/api/automation',
      '0 3 * * *': '/api/sync-schools'
    }
    const path = targets[event.cron]
    if (!path) return
    await fetch('https://rafeeq-eg.pages.dev' + path, {
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` }
    })
    // Account-deletion queue rides the 2am run: due requests execute, failures retry, day-before reminders go out.
    if (event.cron === '0 2 * * *') {
      await fetch('https://rafeeq-eg.pages.dev/api/account', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CRON_SECRET}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_deletions' })
      })
    }
  }
}
