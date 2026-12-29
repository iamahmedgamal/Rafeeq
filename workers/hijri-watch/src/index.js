// One job, once every twenty minutes across the Cairo night: ask our own api to look at Dar al-Ifta.
//
// The Worker never touches dar-alifta.org. The window, the twenty-minute gap, the page reads and the writing all
// live in the route, so this file stays a trigger and nothing else. A failed look or a night that closed with no
// statement throws, which marks the cron run failed and shows up in the Workers dashboard the same night.
// The hourly trigger rebuilds the dashboard snapshot. Same Worker, same secret, different cron: the build lives on
// Cloudflare next to the numbers it counts, so it needs no second secret and no GitHub copy of one (main, 28 Dec 2026).
import { TRANSPORT_CRONS, dispatchTransportDaily } from './transport-cron.js'

export const SNAPSHOT_CRON = '0 * * * *'

export async function rebuildSnapshot(env, fetchImpl = fetch) {
  const base = String(env.API_BASE || '').replace(/\/+$/, '')
  if (!base || !env.CRON_SECRET) {
    console.error('snapshot-cron: API_BASE or CRON_SECRET is missing')
    throw Error('snapshot-cron: not configured')
  }
  const response = await fetchImpl(`${base}/api/account`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.CRON_SECRET}`, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'stats_snapshot' })
  })
  const body = await response.text()
  if (!response.ok) {
    console.error('snapshot-cron: route failed', response.status, body.slice(0, 200))
    throw Error('snapshot-cron: route failed')
  }
  let result = null
  try { result = JSON.parse(body) } catch { throw Error('snapshot-cron: route did not answer with JSON') }
  // `skipped: 'recent'` is the route's own guard against a second rebuild inside its window, and it is not a failure.
  if (result?.ok === false && !result?.skipped) throw Error('snapshot-cron: the snapshot was not rebuilt')
  return result
}

export default {
  async scheduled(event, env, ctx) {
    // The transport read: two fires a day, on a clock that actually delivers (workers/hijri-watch/src/transport-cron.js).
    if (TRANSPORT_CRONS.includes(String(event?.cron || '').trim())) return dispatchTransportDaily(env)
    if (String(event?.cron || '').trim() === SNAPSHOT_CRON) return rebuildSnapshot(env)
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
