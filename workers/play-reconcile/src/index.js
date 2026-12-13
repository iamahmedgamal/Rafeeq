// The clock for the Google Play subscription lifecycle. Both jobs live in api/promo.js behind CRON_SECRET; this
// Worker only says when, and a failure here is loud in the log instead of a green run over nothing.
//
// 03:05 UTC is the daily full pass over every Google-backed subscription. Every other hour is the due pass: the
// records whose term ends within two hours or ended within the last day, which is where a renewal or a refund has
// just changed the answer. The ack retry rides along every hour because Google refunds an unacknowledged purchase
// after three days.
export default {
  async scheduled(event, env) {
    const base = env.API_BASE || 'https://rafeeq-eg.pages.dev'
    const secret = env.CRON_SECRET
    if (!secret) {
      console.error('CRON_SECRET is not set on this Worker: nothing was scheduled')
      return
    }
    const hour = new Date(event.scheduledTime).getUTCHours()
    const calls = [
      ['play_reconcile', { action: 'play_reconcile', mode: hour === 3 ? 'full' : 'due' }],
      ['play_ack_retry', { action: 'play_ack_retry' }]
    ]
    for (const [name, body] of calls) {
      try {
        const response = await fetch(base + '/api/promo', {
          method: 'POST',
          headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        })
        const text = await response.text()
        if (!response.ok) console.error(name, response.status, text.slice(0, 400))
        else console.log(name, text.slice(0, 400))
      } catch (error) {
        console.error(name, String(error))
      }
    }
  }
}
