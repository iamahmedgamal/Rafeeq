// The transport read, started by a clock that keeps its promises.
//
// GitHub's scheduler on this repository does not deliver: measured 29 Dec 2026 over the last thirty transport-daily
// runs, `schedule` started **none** of them (twenty-nine workflow_dispatch and one push), and transport-clock's own
// `*/20` cron arrived every three to seven hours (21:34Z, 01:37Z, 08:50Z, 09:58Z). So every day since 28 December was
// opened by a person or by an agent watching - which is the thing that has to stop (Ahmed, through main, 29 Dec 2026:
// «مش هنقعد إحنا نجرى وراه»).
//
// Cloudflare's cron does deliver, it is free on the Workers plan, and this project already has a Worker with crons on
// it (workers/hijri-watch). So the transport read joins that Worker as two more schedules rather than becoming a second
// deployment to keep an eye on.
//
// What this file does and does not do: it starts the workflow and nothing else. The read, the gate and the publish all
// live in .github/workflows/transport-daily.yml, and the clock inside it (transport-clock) still decides which day is
// owed. This is a trigger with a dedupe, not a second scheduler with its own opinion about days.
// Four fires, one expression. A Free-plan account gets **5 cron triggers in total** (developers.cloudflare.com/workers/
// platform/limits, read 29 Dec 2026: "Number of Cron Triggers per account | 5"), and this Worker already spends two of
// them (the sighting night and the hourly snapshot). Four separate transport crons would make six. One expression with
// four hours costs one, and the handler compares the whole string, so the hours stay distinguishable from the others.
export const TRANSPORT_CRON = '30 5,8,14,20 * * *'

// Why these hours (main, 29 Dec 2026, after the measurement that a passed travel date answers `[]` for ever):
//   05:30Z = 07:30 Cairo - past the 02:30Z floor the source needs, and early enough that a slow read still finishes.
//   08:30Z = 10:30 Cairo - the second morning attempt. One attempt in the morning is not a plan when a failure costs
//                           the whole day: the day is only readable until Cairo midnight.
//   14:30Z = 16:30 Cairo - the afternoon repair, for a morning that died half way.
//   20:30Z = 22:30 Cairo - the last dispatch that can still finish before midnight (75-minute pass budget + 15 minutes
//                           of margin), and past the 20:00Z hour the workflow allows a day's last attempt.
//
// All four are at :30 past. Cairo is UTC+2 in winter and UTC+3 under the DST Egypt restored in 2023, so a fixed UTC hour
// is only right for half the year: when the clocks go forward the last fire has to become 19:30Z, or it lands at 23:30
// Cairo with half an hour to midnight. Written here so the next person changes one number rather than discovering it.
export const GH_REPO = 'iamahmedgamal/Rafeeq'
export const GH_WORKFLOW = 'transport-daily.yml'
export const GH_REF = 'main'

const api = (path) => `https://api.github.com/repos/${GH_REPO}${path}`

const headers = (token) => ({
  authorization: `Bearer ${token}`,
  accept: 'application/vnd.github+json',
  'x-github-api-version': '2022-11-28',
  'user-agent': 'rafeeq-transport-cron',
})

/**
 * Is a read already on its way? A second dispatch while one is running is not harmless: both would write the same
 * checkpoint branch and the slower one would publish a day the faster one had already moved past.
 */
export async function transportRunInFlight(env, fetchImpl = fetch) {
  for (const status of ['in_progress', 'queued']) {
    const response = await fetchImpl(api(`/actions/workflows/${GH_WORKFLOW}/runs?status=${status}&per_page=1`), {
      headers: headers(env.GH_TOKEN),
    })
    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw Error(`transport-cron: could not read the run list (${response.status}) ${String(body).slice(0, 120)}`)
    }
    const body = await response.json().catch(() => null)
    const runs = Array.isArray(body?.workflow_runs) ? body.workflow_runs : []
    if (runs.length) return runs[0]
  }
  return null
}

export async function dispatchTransportDaily(env, fetchImpl = fetch) {
  if (!env.GH_TOKEN) {
    console.error('transport-cron: GH_TOKEN is not set on the Worker')
    throw Error('transport-cron: not configured')
  }
  const running = await transportRunInFlight(env, fetchImpl)
  if (running) {
    console.log(JSON.stringify({ skipped: 'a run is already on its way', run: running.id, status: running.status }))
    return { dispatched: false, reason: 'in-flight', run: running.id }
  }
  const response = await fetchImpl(api(`/actions/workflows/${GH_WORKFLOW}/dispatches`), {
    method: 'POST',
    headers: { ...headers(env.GH_TOKEN), 'content-type': 'application/json' },
    body: JSON.stringify({ ref: GH_REF }),
  })
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    console.error('transport-cron: the dispatch failed', response.status, String(body).slice(0, 200))
    throw Error(`transport-cron: dispatch failed (${response.status})`)
  }
  console.log(JSON.stringify({ dispatched: true, workflow: GH_WORKFLOW, ref: GH_REF, at: new Date().toISOString() }))
  return { dispatched: true }
}
