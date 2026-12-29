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
export const TRANSPORT_CRONS = ['0 5 * * *', '0 14 * * *']

// 05:00Z is 07:00 in Cairo - past the 02:30Z floor the source needs before a read is worth starting, and early enough
// that a slow night still finishes inside the day. 14:00Z is the safety net: if the first fire died (or the read it
// started failed), the second one asks again. Running twice costs a checkout and a decision, because the workflow skips
// a day the index already holds.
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
