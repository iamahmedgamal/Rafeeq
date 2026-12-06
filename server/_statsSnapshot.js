// Quota-proof dashboard summary.
// A scheduled call (SNAPSHOT_SECRET bearer) computes a handful of launch-bound counters and stores them in ONE
// Firestore document (internalStats/summary). The dashboard reads that document through an admin endpoint instead of
// scanning events and users on every open.
//  - Account counts come from Firebase Auth (identitytoolkit), which does not use Firestore read quota.
//  - Event counts use Firestore aggregation count() queries: about 1 read per 1000 index entries, a few reads per run.
//  - A key that fails keeps its previous value and is flagged ok:false. Nothing is ever replaced by zero.
//  - Nothing here deletes or mutates accounts or events.
import { timingSafeEqual } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount, serverError } from './_firebaseAdmin.js'
import { listAllAccounts } from './_adminStats.js'

export const LAUNCH_CUTOFF_ISO = '2026-12-02T19:43:00.000Z'
export const LAUNCH_CUTOFF_MS = Date.parse(LAUNCH_CUTOFF_ISO)
export const SUMMARY_PATH = 'internalStats/summary'
export const MIN_RUN_GAP_MS = 30 * 60 * 1000
export const KEYS = ['usersTotal', 'usersGoogle', 'usersAnonymous', 'installs', 'eventsTotal', 'landingVisits']

export function secretMatches(header, secret) {
  if (!secret || typeof secret !== 'string' || secret.length < 24) return false
  const given = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : ''
  const a = Buffer.from(given), b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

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

export function eventCountQuery(p, cutoffMs = LAUNCH_CUTOFF_MS) {
  return {
    structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: 'events' }], where: and(p ? [eq('p', p), since(cutoffMs)] : [since(cutoffMs)]) },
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
    if (!secretMatches(req.headers?.authorization, env().SNAPSHOT_SECRET)) return res.status(401).json({ error: 'Unauthorized' })
    const sa = serviceAccount()
    if (!sa) return res.status(503).json({ error: 'not configured' })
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
      const merged = mergeSummary(previous, { values, truncated }, now())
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
    if (!sa) return res.status(503).json({ error: 'not configured' })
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
        ['eventsTotal', eventCountQuery('')]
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
      return res.status(200).json({ ok: true, live: true, asOf, summary: { ...values, asOf, ok, reason }, cutoff: LAUNCH_CUTOFF_ISO })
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
