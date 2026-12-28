// Quota-proof dashboard summary.
// A scheduled call (SNAPSHOT_SECRET bearer) computes a handful of launch-bound counters and stores them in ONE
// Firestore document (internalStats/summary). The dashboard reads that document through an admin endpoint instead of
// scanning events and users on every open.
//  - Account counts come from Firebase Auth (identitytoolkit), which does not use Firestore read quota.
//  - Event counts use Firestore aggregation count() queries: about 1 read per 1000 index entries, a few reads per run.
//  - A key that fails keeps its previous value and is flagged ok:false. Nothing is ever replaced by zero.
//  - Nothing here deletes or mutates accounts or events.
import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount, serverError } from './_firebaseAdmin.js'
import { listAllAccounts } from './_adminStats.js'

export const LAUNCH_CUTOFF_ISO = '2026-12-02T19:43:00.000Z'
export const LAUNCH_CUTOFF_MS = Date.parse(LAUNCH_CUTOFF_ISO)
export const SUMMARY_PATH = 'internalStats/summary'
export const MIN_RUN_GAP_MS = 30 * 60 * 1000
export const KEYS = ['usersTotal', 'usersGoogle', 'usersAnonymous', 'installs', 'eventsTotal', 'landingVisits']

// Why a cron call was refused, not just that it was. A missing secret, a secret shorter than the floor and a wrong
// secret all answered the same 401, which made "the queue never ran" indistinguishable from "someone guessed": an
// operator reading the log could not tell a misconfiguration from an attack (23 Dec 2026). The reason names the state
// of the server's own configuration, never the secret.
// The comparison lives in one module now: the price cron and the snapshot cron answer to the same secret and
// had two copies of the same guard (24 Dec 2026). Re-exported here so every existing caller keeps its import.
import { secretMatchReason, secretMatches } from './_cronSecret.js'
export { secretMatchReason, secretMatches, MIN_CRON_SECRET_LENGTH } from './_cronSecret.js'

// Auth accounts created since launch. Google = a linked google.com provider. Anonymous = no linked provider,
// no email, no phone and not a custom-auth account (the same rule the app uses for isAnonymous).
export function summarizeLaunchAccounts(users, cutoffMs = LAUNCH_CUTOFF_MS) {
  let total = 0, google = 0, anonymous = 0
  for (const u of users) {
    const created = Number(u.createdAt)
    if (!Number.isFinite(created) || created < cutoffMs) continue
    total++
    const providers = (Array.isArray(u.providerUserInfo) ? u.providerUserInfo : []).map(p => p?.providerId)
    if (providers.includes('google.com')) google++
    else if (!providers.length && !u.email && !u.phoneNumber && u.customAuth !== true) anonymous++
  }
  return { usersTotal: total, usersGoogle: google, usersAnonymous: anonymous }
}

const ts = ms => ({ timestampValue: new Date(ms).toISOString() })
const eq = (field, value) => ({ fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } })
const since = ms => ({ fieldFilter: { field: { fieldPath: 'ts' }, op: 'GREATER_THAN_OR_EQUAL', value: ts(ms) } })
const and = filters => filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } }

// prodOnly counts only rows that say env == 'prod'. Rows written before the build that stamped its environment carry no
// env at all, so they are not counted and nothing is guessed about them: the count starts from the first stamped build.
// It needs the (env, ts) and (env, p, ts) indexes in firestore.indexes.json, which must be deployed before it can answer.
export function eventCountQuery(p, cutoffMs = LAUNCH_CUTOFF_MS, prodOnly = false) {
  const filters = [...(prodOnly ? [eq('env', 'prod')] : []), ...(p ? [eq('p', p)] : []), since(cutoffMs)]
  return {
    structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: 'events' }], where: and(filters) },
      aggregations: [{ alias: 'n', count: {} }]
    }
  }
}

// The users collection is the population. One aggregation per provider value, so a dashboard open costs a handful of
// index reads instead of a collection scan.
export function userCountQuery(provider) {
  // Firestore's RunAggregationQuery wants `aggregations` as a sibling of `structuredQuery`, not inside it. Nested the
  // other way every users count answered 400 "Unknown name aggregations", which the panel could only render as an
  // unreadable cell. The events query below had the same shape.
  const structuredQuery = { from: [{ collectionId: 'users' }] }
  if (provider) structuredQuery.where = eq('provider', provider)
  return { structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', count: {} }] } }
}

export async function readAggregateCount(base, headers, query, fetcher = fetch) {
  const r = await fetcher(`${base}:runAggregationQuery`, { method: 'POST', headers, body: JSON.stringify(query), signal: AbortSignal.timeout(15000) })
  if (!r.ok) {
    // The provider's own words are the cause. «aggregate failed» on its own hid which field or index Firestore refused,
    // so the body is kept and carried into the reason the panel prints.
    let detail = ''
    try { detail = String(await r.text() || '').replace(/\s+/g, ' ').trim().slice(0, 200) } catch {}
    throw Object.assign(new Error(detail || 'aggregate failed'), { status: r.status, detail })
  }
  const payload = await r.json()
  const value = payload?.[0]?.result?.aggregateFields?.n?.integerValue
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    let shape = ''
    try { shape = JSON.stringify(payload).slice(0, 160) } catch {}
    throw Object.assign(new Error('invalid aggregate response: ' + shape), { code: 'invalid-response' })
  }
  return Number(value)
}

// A per-day series for the two charts. Firestore aggregation cannot group by day, so the snapshot asks one bounded
// question per day: how many events, and how many first opens, fell inside that Cairo day. The days are cut on the
// Cairo calendar because every other number on that screen is, and a chart whose days disagree with its cards is a
// second, quieter wrong number.
export const SERIES_DAYS = 14
const cairoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
const dayOf = ms => cairoDate.format(new Date(ms))

// The first millisecond whose Cairo date is the same as this instant's. Binary search, because the offset changes
// twice a year and a fixed +2 would be wrong for half of it.
export function cairoDayStart(ms) {
  const target = dayOf(ms)
  let lo = ms - 36 * 3600e3, hi = ms
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2)
    if (dayOf(mid) === target) hi = mid; else lo = mid
  }
  return hi
}

// Oldest first, ending with the day that contains nowMs. Days before the launch cutoff are dropped: a day with no
// app in it is not a day with zero activity.
export function seriesWindows(nowMs, days = SERIES_DAYS, cutoffMs = LAUNCH_CUTOFF_MS) {
  const out = []
  let end = cairoDayStart(nowMs) + 24 * 3600e3
  for (let i = 0; i < days; i++) {
    const start = cairoDayStart(end - 1)
    if (start + 24 * 3600e3 <= cutoffMs) break
    out.unshift({ date: dayOf(start), from: Math.max(start, cutoffMs), to: end })
    end = start
  }
  return out
}

export function seriesQuery(p, fromMs, toMs, prodOnly = false) {
  const filters = [{ fieldFilter: { field: { fieldPath: 'ts' }, op: 'GREATER_THAN_OR_EQUAL', value: ts(fromMs) } },
                   { fieldFilter: { field: { fieldPath: 'ts' }, op: 'LESS_THAN', value: ts(toMs) } }]
  if (p) filters.unshift(eq('p', p))
  // Production rows only: rows from before env was stamped carry none, so they are not in the series and nothing is
  // guessed about them. Needs the (env, p, ts) and (env, ts) indexes.
  if (prodOnly) filters.unshift(eq('env', 'prod'))
  return { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'events' }], where: and(filters) }, aggregations: [{ alias: 'n', count: {} }] } }
}

export function encodeSummary(summary) {
  const fields = { asOf: { stringValue: summary.asOf }, truncated: { booleanValue: Boolean(summary.truncated) }, cutoff: { stringValue: LAUNCH_CUTOFF_ISO } }
  const ok = {}, asOfKey = {}
  for (const key of KEYS) {
    if (Number.isSafeInteger(summary[key])) fields[key] = { integerValue: String(summary[key]) }
    ok[key] = { booleanValue: summary.ok?.[key] === true }
    if (summary.keyAsOf?.[key]) asOfKey[key] = { stringValue: summary.keyAsOf[key] }
  }
  fields.ok = { mapValue: { fields: ok } }
  fields.keyAsOf = { mapValue: { fields: asOfKey } }
  // The series rides with the summary and is dropped when it is not an array of real days: a chart must never be
  // fed a row that no read produced.
  if (summary.seriesEnv === 'prod') fields.seriesEnv = { stringValue: 'prod' }
  if (Array.isArray(summary.series) && summary.series.length) {
    fields.series = { arrayValue: { values: summary.series.map(row => ({ mapValue: { fields: {
      date: { stringValue: String(row.date) },
      events: { integerValue: String(row.events) },
      firstOpens: { integerValue: String(row.firstOpens) }
    } } })) } }
  }
  return { fields }
}

export function decodeSummary(doc) {
  const f = doc?.fields
  if (!f || typeof f.asOf?.stringValue !== 'string') return null
  const out = { asOf: f.asOf.stringValue, truncated: f.truncated?.booleanValue === true, ok: {}, keyAsOf: {} }
  for (const key of KEYS) {
    const raw = f[key]?.integerValue
    out[key] = /^\d+$/.test(String(raw)) ? Number(raw) : null
    out.ok[key] = f.ok?.mapValue?.fields?.[key]?.booleanValue === true
    const at = f.keyAsOf?.mapValue?.fields?.[key]?.stringValue
    if (at) out.keyAsOf[key] = at
  }
  const rows = f.series?.arrayValue?.values
  if (Array.isArray(rows) && rows.length) {
    const clean = rows.map(row => {
      const g = row?.mapValue?.fields || {}
      const date = g.date?.stringValue, events = g.events?.integerValue, firstOpens = g.firstOpens?.integerValue
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || !/^\d+$/.test(String(events)) || !/^\d+$/.test(String(firstOpens))) return null
      return { date, events: Number(events), firstOpens: Number(firstOpens) }
    }).filter(Boolean)
    // A series whose every row was malformed is no series at all: an empty array would chart as a real flat zero.
    if (clean.length) { out.series = clean; if (f.seriesEnv?.stringValue === 'prod') out.seriesEnv = 'prod' }
  }
  return out
}

// Merge fresh values over the previous summary. A failed key keeps its old number and old timestamp.
export function mergeSummary(previous, fresh, now = Date.now()) {
  const asOf = new Date(now).toISOString()
  const out = { asOf, truncated: Boolean(fresh.truncated), ok: {}, keyAsOf: {} }
  for (const key of KEYS) {
    if (Number.isSafeInteger(fresh.values?.[key])) {
      out[key] = fresh.values[key]; out.ok[key] = true; out.keyAsOf[key] = asOf
    } else {
      out[key] = Number.isSafeInteger(previous?.[key]) ? previous[key] : null
      out.ok[key] = false
      if (previous?.keyAsOf?.[key]) out.keyAsOf[key] = previous.keyAsOf[key]
    }
  }
  // A partial series is not merged into a full one: half a chart reads as a drop in activity that never happened.
  // The environment the series was counted over travels with it. A kept previous series keeps its own marker, so an old
  // unfiltered series is never relabelled as production by being carried forward.
  if (Array.isArray(fresh.series) && fresh.series.length) { out.series = fresh.series; if (fresh.seriesEnv === 'prod') out.seriesEnv = 'prod' }
  else if (Array.isArray(previous?.series) && previous.series.length) { out.series = previous.series; if (previous.seriesEnv === 'prod') out.seriesEnv = 'prod' }
  return out
}

async function firestoreContext(sa, getToken) {
  const token = await getToken(sa, ['https://www.googleapis.com/auth/datastore'])
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  return { base: `https://firestore.googleapis.com/v1/${root}`, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
}

export async function readStoredSummary(ctx, fetcher = fetch) {
  const r = await fetcher(`${ctx.base}/${SUMMARY_PATH}`, { headers: ctx.headers, signal: AbortSignal.timeout(8000) })
  if (r.status === 404) return null
  if (!r.ok) throw Object.assign(new Error('summary read failed'), { status: r.status })
  return decodeSummary(await r.json())
}

export async function writeStoredSummary(ctx, summary, fetcher = fetch) {
  const r = await fetcher(`${ctx.base}/${SUMMARY_PATH}`, { method: 'PATCH', headers: ctx.headers, body: JSON.stringify(encodeSummary(summary)), signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw Object.assign(new Error('summary write failed'), { status: r.status })
}

export function createSnapshotHandlers({ fetcher = fetch, serviceAccount = getServiceAccount, accessToken = getGoogleAccessToken, staff = requireStaff, now = Date.now, env = () => process.env, listAccounts = listAllAccounts } = {}) {
  async function handleStatsSnapshot(req, res) {
    // Two names can open this endpoint: SNAPSHOT_SECRET, which the GitHub workflow used to carry, and CRON_SECRET,
    // which the Cloudflare Worker already holds for its other cron route. The snapshot is rebuilt by that Worker on its
    // own hourly trigger now (main, 28 Dec 2026), so the secret the Worker already has is the one that must work here,
    // and the GitHub side needs no copy at all. Both comparisons are the same constant-time one, and what is logged is
    // the NAME that matched, never the value.
    const auth = req.headers?.authorization
    const viaSnapshot = secretMatchReason(auth, env().SNAPSHOT_SECRET) === 'ok'
    const viaCron = !viaSnapshot && secretMatchReason(auth, env().CRON_SECRET) === 'ok'
    if (!viaSnapshot && !viaCron) {
      const reason = secretMatchReason(auth, env().SNAPSHOT_SECRET)
      const cronReason = secretMatchReason(auth, env().CRON_SECRET)
      console.warn('[cron] snapshot auth refused', { reason, cronReason, action: 'stats_snapshot' })
      return res.status(401).json({ error: 'Unauthorized', code: `cron_${reason}` })
    }
    console.log('[cron] snapshot auth accepted', { via: viaSnapshot ? 'snapshot_secret' : 'cron_secret', action: 'stats_snapshot' })
    const sa = serviceAccount()
    if (!sa) return res.status(503).json({ error: 'إحصائيات الدخول مش متاحة على الخادم ده.', code: 'stats_snapshot_unavailable' })
    try {
      const ctx = await firestoreContext(sa, accessToken)
      let previous = null
      try { previous = await readStoredSummary(ctx, fetcher) } catch (error) {
        // No previous document readable: with quota out, stop quietly and keep whatever is stored.
        if (error.status === 429) return res.status(200).json({ ok: false, skipped: 'quota' })
        throw error
      }
      if (previous && now() - Date.parse(previous.asOf) < MIN_RUN_GAP_MS) return res.status(200).json({ ok: true, skipped: 'recent', asOf: previous.asOf })
      const values = {}
      let truncated = false, quota = false
      try {
        const authToken = await accessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
        const listed = await listAccounts(sa.project_id, authToken, fetcher)
        truncated = Boolean(listed.truncated)
        Object.assign(values, summarizeLaunchAccounts(listed.users))
      } catch { /* account counts keep their previous values */ }
      // landing_visit logging stopped on 04/12 (download clicks replaced it), so it is no longer counted. The stored landingVisits key keeps its last value.
      const eventQueries = { installs: 'install', eventsTotal: '' }
      for (const [key, p] of Object.entries(eventQueries)) {
        if (quota) break
        try { values[key] = await readAggregateCount(ctx.base, ctx.headers, eventCountQuery(p), fetcher) } catch (error) { if (error.status === 429) quota = true }
      }
      // The series is best-effort and never blocks the totals: if quota runs out mid-series the previous one is kept.
      let series = null
      if (!quota) {
        try {
          const windows = seriesWindows(now())
          const rows = []
          for (const w of windows) {
            const events = await readAggregateCount(ctx.base, ctx.headers, seriesQuery('', w.from, w.to, true), fetcher)
            const firstOpens = await readAggregateCount(ctx.base, ctx.headers, seriesQuery('install', w.from, w.to, true), fetcher)
            rows.push({ date: w.date, events, firstOpens })
          }
          if (rows.length) series = rows
        } catch (error) { if (error.status === 429) quota = true }
      }
      const merged = mergeSummary(previous, { values, truncated, series, seriesEnv: series ? 'prod' : undefined }, now())
      if (!Object.values(merged.ok).some(Boolean)) return res.status(200).json({ ok: false, skipped: quota ? 'quota' : 'no-data' })
      await writeStoredSummary(ctx, merged, fetcher)
      return res.status(200).json({ ok: true, asOf: merged.asOf, updated: Object.keys(merged.ok).filter(k => merged.ok[k]) })
    } catch (error) {
      return serverError(res, error)
    }
  }

  async function handleStatsSummary(req, res) {
    const who = await staff(req, ['analytics', 'settings'])
    if (!who.ok) return res.status(who.status).json({ error: who.error })
    const sa = serviceAccount()
    if (!sa) return res.status(503).json({ error: 'إحصائيات الدخول مش متاحة على الخادم ده.', code: 'stats_snapshot_unavailable' })
    try {
      const ctx = await firestoreContext(sa, accessToken)
      // Counted on open, never read from the stored snapshot: a stored number shown as current is how this dashboard
      // drifted from the truth. The provider split is google.com, anonymous and password; whatever those three do not
      // cover is reported once as usersUnsplit, the documents written before the provider field shipped, so the
      // headline always equals the rows under it and nobody is split into a provider they never declared. A key that
      // fails is null and flagged, never zero.
      const asOf = new Date(now()).toISOString()
      const values = {}, ok = {}
      const queries = [
        ['usersTotal', userCountQuery('')],
        ['usersGoogle', userCountQuery('google.com')],
        ['usersAnonymous', userCountQuery('anonymous')],
        ['usersPassword', userCountQuery('password')],
        ['installs', eventCountQuery('install')],
        ['eventsTotal', eventCountQuery('')],
        // Same two counts over production rows only. Separate keys, so while the indexes are not built these fail with
        // their own reason and the unfiltered numbers above keep arriving, labelled as such by the panel.
        ['installsProd', eventCountQuery('install', LAUNCH_CUTOFF_MS, true)],
        ['eventsProd', eventCountQuery('', LAUNCH_CUTOFF_MS, true)]
      ]
      // A false flag on its own leaves the screen with a bare dash. Every failed key also carries a reason, so the
      // strip can say why instead of asking the reader to guess: quota, denied, not-found or failed.
      const reason = {}
      // The first token stays the class the panel already knows. Anything that is not one of the three named classes
      // carries its cause: the HTTP status, the provider's error code and its own message, so «failed» never stands
      // alone again.
      const whyOf = error => {
        const cls = error?.status === 429 ? 'quota' : error?.status === 403 ? 'denied' : error?.status === 404 ? 'not-found' : 'failed'
        if (cls !== 'failed') return cls
        const parts = []
        if (error?.status) parts.push('http ' + error.status)
        if (error?.code) parts.push(String(error.code))
        const msg = String(error?.detail || error?.message || '').replace(/\s+/g, ' ').trim().slice(0, 140)
        if (msg && msg !== 'aggregate failed') parts.push(msg)
        return parts.length ? cls + ': ' + parts.join(' ') : cls
      }
      for (const [key, query] of queries) {
        try { values[key] = await readAggregateCount(ctx.base, ctx.headers, query, fetcher); ok[key] = true }
        catch (error) { values[key] = null; ok[key] = false; reason[key] = whyOf(error) }
      }
      const split = ['usersGoogle', 'usersAnonymous', 'usersPassword']
      if (Number.isSafeInteger(values.usersTotal) && split.every(k => Number.isSafeInteger(values[k]))) {
        values.usersUnsplit = Math.max(0, values.usersTotal - split.reduce((n, k) => n + values[k], 0))
        ok.usersUnsplit = true
      } else {
        // A null with no reason is a hole in the response, not a rendering choice: name the keys that blocked it.
        const blockers = ['usersTotal', ...split].filter(k => !Number.isSafeInteger(values[k]))
        values.usersUnsplit = null; ok.usersUnsplit = false
        reason.usersUnsplit = 'blocked by ' + blockers.join(', ')
      }
      if (!Object.values(ok).some(Boolean)) {
        // Nothing could be counted: answer with the stored summary and say it is stored, so the dashboard keeps calm
        // numbers it can label honestly instead of going blank.
        const stored = await readStoredSummary(ctx, fetcher)
        return res.status(200).json({ ok: Boolean(stored), live: false, summary: stored, cutoff: LAUNCH_CUTOFF_ISO })
      }
      // The per-day series is stored by the snapshot, not counted on open (28 queries per open would be a different bill).
      // It rides along so the charts have something to draw; one document read, and any failure just omits it.
      let series, seriesEnv, seriesState = 'none'
      try {
        const stored = await readStoredSummary(ctx, fetcher)
        if (stored?.series?.length) { series = stored.series; seriesEnv = stored.seriesEnv === 'prod' ? 'prod' : undefined; seriesState = 'stored' }
      } catch {
        // A read that failed is not a series that was never stored. The charts fall back either way, but the screen
        // has to be able to say which of the two it got instead of drawing an empty line and calling it live.
        seriesState = 'unreadable'
      }
      return res.status(200).json({ ok: true, live: true, asOf, seriesState, summary: { ...values, asOf, ok, reason, seriesState, ...(series ? { series, seriesEnv } : {}) }, cutoff: LAUNCH_CUTOFF_ISO })
    } catch (error) {
      // 200 with ok:false so the dashboard keeps its last numbers calmly instead of showing an error page.
      return res.status(200).json({ ok: false, reason: error?.status === 429 ? 'quota' : 'unavailable' })
    }
  }
  return { handleStatsSnapshot, handleStatsSummary }
}

const defaults = createSnapshotHandlers()
export const handleStatsSnapshot = defaults.handleStatsSnapshot
export const handleStatsSummary = defaults.handleStatsSummary
