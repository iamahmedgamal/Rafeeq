// One job, once every twenty minutes across the Cairo night: ask our own api to look at Dar al-Ifta.
//
// The Worker never touches dar-alifta.org. The window, the twenty-minute gap, the page reads and the writing all
// live in the route, so this file stays a trigger and nothing else. A failed look or a night that closed with no
// statement throws, which marks the cron run failed and shows up in the Workers dashboard the same night.
export default {
  async scheduled(event, env, ctx) {
    const base = String(env.API_BASE || '').replace(/\/+$/, '')
    if (!base || !env.CRON_SECRET) {
      console.error('hijri-watch: API_BASE or CRON_SECRET is missing')
      throw Error('hijri-watch: not configured')
    }
    const response = await fetch(`${base}/api/account?action=hijri_watch_cron`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CRON_SECRET}`, 'content-type': 'application/json' }
    })
    const body = await response.text()
    if (!response.ok) {
      console.error('hijri-watch: route failed', response.status, body.slice(0, 200))
      throw Error('hijri-watch: route failed')
    }
    let result = null
    try { result = JSON.parse(body) } catch { throw Error('hijri-watch: route did not answer with JSON') }
    if (result.missed) {
      console.error('hijri-watch: a night passed with no statement', JSON.stringify(result.missed))
      throw Error('hijri-watch: missed night')
    }
  }
}
