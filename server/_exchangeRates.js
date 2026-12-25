import { validStoredFxSnapshot } from '../src/utils/fxSnapshot.js'
import { normalizeGenehFx, payloadDiagnosis, GENEH_CODES, GENEH_DISPLAY_MAX_AGE } from '../src/utils/genehFx.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, partialUpdateWrite } from './_firebaseAdmin.js'

export const FX_REFRESH_MS = 60 * 60 * 1000
export const FX_MONTHLY_CAP = 4500
// A provider may ask us to come back later; it may not switch the feature off. Six days of silence came from one
// far-future retry-after that the gate honoured without a ceiling, so no attempt ran and nobody noticed. An hour
// is the longest wait the rate can justify: the CBE publishes once a working day.
export const FX_RETRY_CEILING_MS = 60 * 60 * 1000 // Each reserved bundle uses six calls; hourly demand stays below1000/day.
const FUTURE = 5 * 60 * 1000
const PROVIDER_URL = 'https://api.geneh.app/v1/rates/'
let memory = null
let pending = null

export const validStoredFx = (value, now) => value?.source === 'geneh.app' && validStoredFxSnapshot(value, now)
// What may be shown, as opposed to what counts as today's rate: four days, so the last rate the central bank
// published survives a weekend. The response marks it stale and carries providerUpdatedAt, and the card prints
// that date beside the number.
export const displayableStoredFx = (value, now) => value?.source === 'geneh.app' && validStoredFxSnapshot(value, now, GENEH_DISPLAY_MAX_AGE)

export function fxRefreshDecision(state, now) {
  if (!Number.isFinite(now) || now <= 0) return { allow: false, reason: 'clock' }
  const month = new Date(now).toISOString().slice(0, 7)
  if (state?.month && (typeof state.month !== 'string' || state.month > month)) return { allow: false, reason: 'clock' }
  if (state?.lastAttemptMs !== undefined && (!Number.isFinite(state.lastAttemptMs) || state.lastAttemptMs > now + FUTURE)) return { allow: false, reason: 'clock' }
  const used = state?.month === month ? state.attempts : 0
  if (!Number.isInteger(used) || used < 0 || used >= FX_MONTHLY_CAP) return { allow: false, reason: 'quota' }
  // The hourly window is anchored to the last SUCCESS. An attempt that fails writes no snapshot, so
  // anchoring on the attempt pushed the next try a full hour out and every caller in between was told
  // 'waiting' - a healthy-sounding word for a refresh that had in fact failed.
  const anchor = Number.isFinite(state?.lastSuccessMs) ? state.lastSuccessMs : (state?.lastAttemptMs || 0)
  // A stored retry time further out than the ceiling is not honoured at all: it was written under a rule we no
  // longer accept, and sliding it forward one hour at a time would block forever, since the clamp would always
  // land one hour past whatever "now" asks. Dropping it leaves the hourly window above as the only limit.
  const storedRetry = Number.isFinite(state?.retryAtMs) && state.retryAtMs <= now + FX_RETRY_CEILING_MS ? state.retryAtMs : 0
  const next = Math.max(anchor + FX_REFRESH_MS, storedRetry)
  if (now < next) return { allow: false, reason: 'waiting', retryAtMs: next }
  // retryAtMs means one thing only: the provider asked us to come back at a time. Our own hourly
  // window is derived above and must not be written back as if the provider had set it.
  return { allow: true, month, attempts: used + 1, lastAttemptMs: now }
}

function response(snapshot, stale, reason, retryAtMs, now, detail, lastFailureAt) {
  const safe = displayableStoredFx(snapshot, now) ? snapshot : null
  // A rate past the fresh window is the last published one, not today's. It is served with stale:true and its
  // date rather than dropped: a Thursday number labelled Thursday is information, a blank card is not.
  const beyondFresh = safe ? !validStoredFx(safe, now) : false
  // providerUpdatedAt is the provider's own timestamp (CBE rates can sit unchanged for days);
  // fetchedAt is when OUR last successful refresh ran. UIs must key staleness off fetchedAt only.
  // lastFailureAt answers "since when" from outside the deployment: without it the only way to date an
  // outage was to read the stored row, so a caller saw a 503 and could not tell an hour from a week.
  return { snapshot: safe, stale: Boolean(stale) || beyondFresh, reason, retryAtMs: Number.isFinite(retryAtMs) ? retryAtMs : null, providerUpdatedAt: safe?.updatedAt || null, fetchedAt: safe?.fetchedAt || null, ...(Number.isFinite(lastFailureAt) ? { lastFailureAt } : {}), ...(detail ? { detail } : {}) }
}

// Storage CAS reserves an attempt before any provider call. Failed calls/crashes consume the slot.
// Dependencies make concurrency/quota/error behavior testable without a live database or credentials.
export async function refreshSharedFx({ read, reserve, finish, upstream, now = Date.now() }) {
  const row = await read()
  const state = row?.state || {}
  if (validStoredFx(state.snapshot, now) && now - Date.parse(state.snapshot.fetchedAt) < FX_REFRESH_MS) return response(state.snapshot, false, 'cache', state.retryAtMs, now)
  const plan = fxRefreshDecision(state, now)
  // While waiting, carry the last failure instead of a bare 'waiting': a silent wait is indistinguishable
  // from a healthy one.
  if (!plan.allow) return response(state.snapshot, true, plan.reason, plan.retryAtMs || state.retryAtMs, now, plan.reason === 'waiting' ? state.lastFailure : undefined, state.lastFailureAt)
  const reserved = await reserve(row, { ...state, month: plan.month, attempts: plan.attempts, lastAttemptMs: now, ...(Number.isFinite(plan.retryAtMs) ? { retryAtMs: plan.retryAtMs } : {}) })
  if (!reserved) {
    const winner = (await read())?.state || {}
    return response(winner.snapshot, true, 'pending', winner.retryAtMs, now, winner.lastFailure, winner.lastFailureAt)
  }
  const base = Number.isFinite(plan.retryAtMs) ? plan.retryAtMs : 0
  let retryAtMs = base
  try {
    const result = await upstream()
    if (result.status === 429) {
      const seconds = Number(result.retryAfter)
      const asked = Number.isFinite(seconds) && seconds >= 0 ? now + seconds * 1000 : Date.parse(result.retryAfter)
      if (Number.isFinite(asked)) {
        const until = Math.min(asked, now + FX_RETRY_CEILING_MS)
        if (until < asked) console.error('retry_clamped from=' + new Date(asked).toISOString() + ' to=' + new Date(until).toISOString())
        retryAtMs = Math.max(retryAtMs, until)
      }
    }
    if (!result.ok) throw Error('upstream_' + result.status)
    // A payload whose central-bank date is older than the fresh window is still the last published rate, and it is
    // exactly what the card is supposed to show on a weekend with its date on it. Refusing it here would leave
    // nothing stored to display at all, which is how a Thursday rate became a blank card.
    const snapshot = normalizeGenehFx(result.body, now, GENEH_DISPLAY_MAX_AGE)
    // Logged before the throw, so the next person can tell our age rule from their broken body without the key.
    if (!snapshot) console.error('fx_payload_rejected ' + JSON.stringify({ status: result.status, ...payloadDiagnosis(result.body, now) }))
    if (!snapshot) throw Error('invalid')
    const saved = await finish(reserved, { snapshot, retryAtMs, lastSuccessMs: now })
    // Do not claim durable success if the state write failed. The reserved slot still holds.
    if (!saved) return response(state.snapshot, true, 'storage', retryAtMs, now)
    return response(snapshot, false, 'refreshed', retryAtMs, now)
  } catch (error) {
    console.error('fx_refresh_failed', String(error?.message || error).slice(0, 80))
    const detail = String(error?.message || error).replace(/[^A-Za-z0-9_ :.-]/g, '').slice(0, 40)
    // Record why it failed on the durable row, so the next caller can say it out loud. A silent failure to write
    // this is how the outage lost its start date: the row kept a failure from six days earlier and every caller
    // read that as the latest one. If the write does not land, say so in the log with the time it was for.
    const recorded = await finish(reserved, { lastFailure: detail, lastFailureAt: now, ...(retryAtMs > base ? { retryAtMs } : {}) }).catch(() => false)
    if (!recorded) console.error('fx_failure_not_recorded detail=' + detail + ' at=' + new Date(now).toISOString())
    return response(state.snapshot, true, 'unavailable', retryAtMs, now, detail, now)
  }
}

// A failed Firestore call used to surface as the word 'storage' alone, so the cron log could not say
// whether it was a 429, a 403 or a 500. The operation and the HTTP status travel in the message now.
const fsFail = (op, r) => { throw Error(`storage ${op} ${r.status}`) }

async function storageDependencies(key) {
  const account = getServiceAccount()
  if (!account) throw Error('configuration')
  const token = await getGoogleAccessToken(account, ['https://www.googleapis.com/auth/datastore'])
  const root = `projects/${account.project_id}/databases/(default)/documents`
  const base = 'https://firestore.googleapis.com/v1/' + root
  const name = root + '/internalFx/genehCbeSell'
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
  const commit = async (fields, precondition) => {
    const r = await fetch(base + ':commit', { method: 'POST', headers, signal: AbortSignal.timeout(6000), body: JSON.stringify({ writes: [partialUpdateWrite(name, fields, precondition)] }) })
    if (r.status === 409 || r.status === 412) return null
    if (!r.ok) fsFail('commit', r)
    const result = await r.json()
    return result.writeResults?.[0]?.updateTime || null
  }
  return {
    read: async () => {
      const r = await fetch(base + '/internalFx/genehCbeSell', { headers, signal: AbortSignal.timeout(6000) })
      if (r.status === 404) return null
      if (!r.ok) fsFail('read', r)
      const doc = await r.json()
      if (!doc.updateTime) throw Error('storage read no updateTime')
      return { state: fromFsDoc(doc), version: doc.updateTime }
    },
    reserve: (row, fields) => commit(fields, row ? { updateTime: row.version } : { exists: false }),
    finish: async (version, fields) => Boolean(await commit(fields, { updateTime: version })),
    upstream: async () => {
      const rows = []
      const signal = AbortSignal.timeout(18000)
      for (const code of GENEH_CODES) {
        if (rows.length) await new Promise(resolve => setTimeout(resolve, 1500))
        const r = await fetch(PROVIDER_URL + code.toLowerCase(), { headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', 'User-Agent': 'Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)' }, signal })
        if (!r.ok) return { ok: false, status: r.status, retryAfter: r.headers.get('retry-after'), body: null }
        rows.push(await r.json())
      }
      return { ok: true, status: 200, body: rows }
    }
  }
}

// Secret-guarded hourly refresh (public-repo cron workflow). Bypasses user auth by design;
// the hourly slot gate in fxRefreshDecision still bounds upstream calls to one per hour.
export async function refreshFxFromCron() {
  const key = process.env.GENEH_API_KEY
  if (!key) return { ok: false, reason: 'configuration' }
  const deps = await storageDependencies(key)
  const r = await refreshSharedFx({ ...deps, now: Date.now() })
  // retryAtMs is the gate's own answer to "when may this try again". Without it a caller sees only
  // "waiting" and cannot tell a spent hourly slot from a provider cooldown.
  return { ok: Boolean(r.snapshot) && !r.stale, reason: r.reason, detail: r.detail || null,
           retryAtMs: Number.isFinite(r.retryAtMs) ? r.retryAtMs : null,
           fetchedAt: r.snapshot?.fetchedAt || null }
}

export async function handleExchangeRates(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300')
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' })
  if (req.query?.action !== 'exchange_rates_geneh_v1' || Object.keys(req.query || {}).some(key => key !== 'action')) return res.status(400).json({ error: 'request' })
  const key = process.env.GENEH_API_KEY
  if (!key) return res.status(503).json({ error: 'fx_unavailable', code: 'fx_unavailable' })
  try {
    // The rate is public information and the home strip shows it beside the
    // weather for guests too, so this read needs no token. Upstream stays
    // bounded by the hourly slot gate in fxRefreshDecision.
    const now = Date.now()
    if (memory && now < memory.until && validStoredFx(memory.result.snapshot, now)) return res.status(200).json(memory.result)
    if (!pending) pending = (async () => {
      const deps = await storageDependencies(key)
      const result = await refreshSharedFx({ ...deps, now })
      if (result.snapshot) memory = { result, until: now + Math.min(600000, Math.max(1000, (result.retryAtMs || now + 60000) - now)) }
      return result
    })().finally(() => { pending = null })
    const result = await pending
    // 503 says the server is down. When the provider has no rate we can vouch for, the server is up and the
    // answer is "no number today": 200 with available:false, the reason, and since when. A 503 here turned a
    // quiet upstream into what looks like an outage and hid the cause from every caller.
    return res.status(200).json({ ...result, available: Boolean(result.snapshot) })
  } catch (error) {
    console.error('fx_handler_failed', String(error?.message || error).slice(0, 80))
    return res.status(503).json({ error: 'fx_unavailable', code: 'fx_unavailable' })
  }
}
