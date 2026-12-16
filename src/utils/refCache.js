// Quota-safe cache for PUBLIC reference collections only (services, transitData, intercityData).
// Never use it for tickets, messages, families, community or any user content.
import { sanitizeRows, packRowsAcceptable } from './packValidation.js'
import { packClient } from './packClient.js'

export const REF_CACHE_COLLECTIONS = Object.freeze(['services', 'transitData', 'intercityData'])
// Fresh window per collection (no network read inside it). Price-bearing data is shorter than stable guides.
export const REF_TTL_MS = Object.freeze({ services: 24 * 3600e3, transitData: 24 * 3600e3, intercityData: 24 * 3600e3 })
export const REF_FRESH_MS = 48 * 3600e3
export const REF_MANUAL_MIN_MS = 5 * 60 * 1000        // a manual refresh is allowed at most once per 5 min per collection
export const REF_BACKOFF_MS = 15 * 60 * 1000          // after a failed read, do not retry for this long
// Measured, not chosen: the 640 transit rows serialise to 771,963 bytes (754 KB, largest single row 2,456 bytes), so a
// 600-document cap cut 40 of them and a 900 KB cap left 146 KB of headroom for a collection that will keep growing.
// The cap exists to stop an unbounded read, not to drop data: 2000 documents and 2,000,000 bytes is 2.6x the measured
// payload, and tests/refCacheLimits.test.mjs asserts the whole transit collection passes both.
const MAX_DOCS = 2000
const MAX_BYTES = 2000000
const PREFIX = 'rfq_refcache_v1:'
// The byte cap has to be measured in bytes: one Arabic character is one UTF-16 unit and two UTF-8 bytes, so a
// string length check let a payload through at twice the cap. Exported so the limit can be asserted directly.
export const REF_CACHE_MAX_BYTES = MAX_BYTES
export const refCacheFits = txt => new TextEncoder().encode(txt).length <= REF_CACHE_MAX_BYTES
export const REF_READ_TIMEOUT_MS = 12000
const generations = new Map()
const inflight = new Map()
const failedAt = new Map()
const emptyAt = new Map()
const forcedAt = new Map()
const listeners = new Set()
const lastError = new Map()
const notify = () => listeners.forEach(fn => { try { fn() } catch {} })
export function subscribeRefStatus(fn) { listeners.add(fn); return () => listeners.delete(fn) }
// Visible status: at = last successful server fetch (ms) or null; state: 'fresh' | 'stale' | 'builtin'; failed = last read errored
export function getRefStatus(name, now = Date.now()) {
  const c = readRefCache(name, now)
  return { at: c ? c.at : null, state: c ? (c.fresh ? 'fresh' : 'stale') : 'builtin', failed: failedAt.has(name) || lastError.has(name) }
}

const store = () => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }

function plain(value) {
  return JSON.parse(JSON.stringify(value, (k, v) => (v && typeof v === 'object' && typeof v.toMillis === 'function' ? v.toMillis() : v)))
}

export function validateRefDocs(docs) {
  if (!Array.isArray(docs) || docs.length > MAX_DOCS) return false
  const ids = new Set()
  for (const d of docs) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || typeof d.id !== 'string' || !d.id || ids.has(d.id)) return false
    ids.add(d.id)
  }
  return true
}

// Shape is not content. validateRefDocs above only proves the set looks like rows; mergeServiceCatalog spreads each
// row over the built-in row with the same id, so a null or a blank string does not mean "no change", it means "erase
// what the app shipped with". These two checks are the content gate: a row that would render empty, or carry markup,
// is dropped on its own, and a read where nothing survives is treated as a failed read so the last good copy or the
// built-in floor keeps serving. Dropped rows are never cached.
const BAD_REF_TEXT = /<[^>]*>|javascript:|data:text/i
const MAX_REF_STRING = 600
const MAX_REF_DEPTH = 3
// Blank is a finding only where it says "we have no value here". The default is required: a value with no key, an
// unknown key, or any key not listed here must carry something, so a field added later is safe until someone opts it
// out on purpose. An allowlist of required fields fails open; this fails closed.
const OPTIONAL_BLANK_REF = Object.freeze(['link', 'sourceUrl', 'sourceDate', 'source', 'notes'])
function usableRefValue(value, depth, key = '') {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') {
    if (value.length > MAX_REF_STRING || BAD_REF_TEXT.test(value)) return false
    return value.trim().length > 0 || OPTIONAL_BLANK_REF.includes(key)
  }
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'boolean') return true
  if (typeof value !== 'object') return false
  if (depth >= MAX_REF_DEPTH) return false
  if (Array.isArray(value)) return value.every(v => usableRefValue(v, depth + 1, key))
  return Object.entries(value).every(([k, v]) => usableRefValue(v, depth + 1, k))
}
export function refRowUsable(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return false
  if (typeof row.id !== 'string' || !row.id) return false
  return Object.entries(row).every(([key, value]) => usableRefValue(value, 0, key))
}
export function sanitizeRefDocs(docs) {
  if (!Array.isArray(docs)) return { docs: [], dropped: 0 }
  const kept = docs.filter(refRowUsable)
  return { docs: kept, dropped: docs.length - kept.length }
}

export function readRefCache(name, now = Date.now()) {
  const s = store(); if (!s || !REF_CACHE_COLLECTIONS.includes(name)) return null
  try {
    const raw = s.getItem(PREFIX + name); if (!raw) return null
    const o = JSON.parse(raw)
    if (!o || typeof o.at !== 'number' || o.at > now + 60000 || !validateRefDocs(o.docs)) { s.removeItem(PREFIX + name); return null }
    return { docs: o.docs, at: o.at, v: typeof o.v === 'string' ? o.v : null, fresh: now - o.at < REF_TTL_MS[name] }
  } catch { try { s.removeItem(PREFIX + name) } catch {} return null }
}

function writeRefCache(name, docs, now, v = null) {
  const s = store(); if (!s) return
  try {
    const txt = JSON.stringify({ at: now, docs, ...(typeof v === 'string' ? { v } : {}) })
    // Bytes, not UTF-16 code units. Arabic is one unit and two bytes per character, so a length check let a payload
    // through at roughly twice the cap MAX_BYTES claims to enforce: a limit that does not limit is worse than none.
    if (refCacheFits(txt)) s.setItem(PREFIX + name, txt)
  } catch {}
}

export function invalidateRefCache(name) {
  const s = store()
  for (const n of name ? [name] : REF_CACHE_COLLECTIONS) { generations.set(n,(generations.get(n)||0)+1);inflight.delete(n);failedAt.delete(n);emptyAt.delete(n); lastError.delete(n); forcedAt.delete(n); if (s) try { s.removeItem(PREFIX + n) } catch {} }
}

async function defaultFirestoreFetch(name) {
  const [{ collection, getDocs, limit, query }, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')])
  // Bounded read: never pull more than the cache itself would accept.
  return getDocs(query(collection(db, name), limit(MAX_DOCS)))
}

// A session whose first answer says the manifest endpoint is not there stops asking: that is a fact about the
// deployment, and one request per launch is the cost of finding out. A server that cannot answer is not that fact.
// It is the database behind the endpoint being unwell, and the one thing not to do then is read that same database
// instead: that is how an exhausted quota turned into every device asking Firestore for a whole collection, on the
// one day it could not serve. So an answer of 5xx, 429, network or an unreadable body buys a backoff rather than a
// session-long switch, and it never falls through to Firestore in the same call. After three of them one full-size
// read is allowed for the session, so an endpoint that stays broken all day does not leave the app on built-in data.
const PACK_BACKOFF_MS = 15 * 60e3
const PACK_FAILURES_BEFORE_FALLBACK = 3
const PACK_UNAVAILABLE = new Set(['unavailable', 'network', 'unreadable'])
let packUnavailable = false
let packRetryAt = 0
let packFailures = 0
let sessionFallbackUsed = false
export function __resetPackAvailabilityForTests() {
  packUnavailable = false; packRetryAt = 0; packFailures = 0; sessionFallbackUsed = false
}
export const rowsToDocs = rows => rows.map(row => ({ id: row.id, data: () => row }))

// Pack first, Firestore second. The fallback is what makes this shippable before the endpoints are deployed: an
// install that gets no pack reads exactly what it reads today, and one that gets a pack pays no Firestore read.
export async function fetchRefSnapshot(name, { packLoader, firestoreLoader, now = Date.now } = {}) {
  const readFirestore = firestoreLoader || defaultFirestoreFetch
  // One attempt for the session, at the full bound the Firestore read always used: a partial set that looks
  // complete is worse than the built-in data it would replace.
  const oneFullRead = () => { sessionFallbackUsed = true; return readFirestore(name) }
  if (!packUnavailable) {
    // Inside the backoff the pack is not asked again, and Firestore is not asked either: the last answer said the
    // database could not serve, so the screen keeps its own data until the window is over.
    if (now() < packRetryAt) return null
    const pack = packLoader || (n => packClient.load(n, { accept: packRowsAcceptable(n) }))
    try {
      const result = await pack(name)
      const value = result && result.value
      if (value && Array.isArray(value.rows)) { packFailures = 0; packRetryAt = 0; return { empty: value.rows.length === 0, docs: rowsToDocs(value.rows), version: typeof result.version === 'string' ? result.version : null } }
      const reason = result && result.reason
      if (reason === 'no-manifest') packUnavailable = true
      else if (PACK_UNAVAILABLE.has(reason)) {
        packFailures += 1
        packRetryAt = now() + PACK_BACKOFF_MS
        if (packFailures >= PACK_FAILURES_BEFORE_FALLBACK && !sessionFallbackUsed) return oneFullRead()
        return null
      }
    } catch {
      packFailures += 1
      packRetryAt = now() + PACK_BACKOFF_MS
      if (packFailures >= PACK_FAILURES_BEFORE_FALLBACK && !sessionFallbackUsed) return oneFullRead()
      return null
    }
  }
  return readFirestore(name)
}

// Which pack version the server says is current, without downloading a pack. Null means "no answer": offline, no
// manifest endpoint, or inside the backoff after a failure - and in every one of those cases the copy on the device
// is the best answer there is, so the caller keeps it instead of falling through to a Firestore read.
let versionLoader = null
export function __setPackVersionLoaderForTests(fn) { versionLoader = fn }
async function currentPackVersion(name, now) {
  if (now() < packRetryAt) return null
  const read = versionLoader || (n => packClient.version(n))
  try {
    const v = await read(name)
    return typeof v === 'string' && v ? v.toLowerCase() : null
  } catch { return null }
}

async function defaultFetch(name) { return fetchRefSnapshot(name) }

// Returns docs [{id,...data}] or null (caller keeps its built-in data). Never throws.
export async function loadRefCollection(name, { fetcher, now = () => Date.now(), force = false, timeoutMs = REF_READ_TIMEOUT_MS } = {}) {
  if (!REF_CACHE_COLLECTIONS.includes(name)) return null
  const cached = readRefCache(name, now())
  if (cached?.fresh && !force) {
    // A fresh copy used to be the end of the story: a price edited in the dashboard waited out REF_TTL_MS, a day for
    // services and transit. It is now the cheap half of the answer. The manifest says which version is current (a few
    // hundred bytes, cached five minutes and cached again at the edge), and only a version that differs from the one
    // this copy came from buys a download. A copy with no version on it - written before this change, or read from
    // Firestore - is replaced once, and carries its version from then on.
    const current = await currentPackVersion(name, now)
    if (!current || current === cached.v) return cached.docs
  }
  const lastFail = failedAt.get(name)
  if (lastFail && now() - lastFail < REF_BACKOFF_MS) return cached ? cached.docs : null
  const lastEmpty = emptyAt.get(name)
  if (lastEmpty && cached && now() - lastEmpty < REF_BACKOFF_MS && !force) return cached.docs
  if (inflight.has(name)) return inflight.get(name)
  const generation=generations.get(name)||0
  const current=()=>generation===(generations.get(name)||0)
  let timer
  const run = (async () => {
    try {
      const snap = await Promise.race([Promise.resolve().then(()=>fetcher ? fetcher(name) : defaultFetch(name)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Reference read timeout')),timeoutMs)})])
      if(!current())return null
      const rows = plain(snap.docs.map(d => ({ ...d.data(), id: d.id })))
      // An empty read keeps the last good copy (a transient empty result must not wipe it) and pauses re-reading for the backoff window.
      // With no cached copy, empty = no overrides and the built-ins apply.
      if (snap.empty) { failedAt.delete(name);lastError.delete(name); if (cached) { emptyAt.set(name, now()); return cached.docs } return null }
      if (!validateRefDocs(rows)) { failedAt.set(name, now()); return cached ? cached.docs : null }
      const { docs, dropped } = sanitizeRefDocs(rows)
      // The generic check above answers "would this render as a hole". These rules answer "does this row mean something
      // the screen can handle" - an unknown transit type, a train with no number, half a coordinate. A row that fails
      // is dropped on its own, exactly like a blank one, and never reaches the cache.
      const checked = sanitizeRows(name, docs)
      const droppedRows = dropped + checked.dropped
      // Nothing usable survived: refuse the whole read rather than publish an empty set over a good one.
      if (!checked.docs.length) { failedAt.set(name, now()); lastError.set(name, 1); return cached ? cached.docs : null }
      failedAt.delete(name); lastError.delete(name); emptyAt.delete(name); if (droppedRows) lastError.set(name, 1); writeRefCache(name, checked.docs, now(), snap && typeof snap.version === 'string' ? snap.version : null); return checked.docs
    } catch {
      if(!current())return null
      failedAt.set(name, now()); lastError.set(name, 1); return cached ? cached.docs : null
    } finally { clearTimeout(timer);if(current()){inflight.delete(name);notify()} }
  })()
  inflight.set(name, run)
  return run
}

// Deliberate refresh: bypasses freshness but keeps dedup, error backoff and a 5 minute minimum between manual refreshes.
export async function refreshRefCollection(name, opts = {}) {
  const t = (opts.now || (() => Date.now()))()
  const last = forcedAt.get(name)
  if (!REF_CACHE_COLLECTIONS.includes(name) || (last && t - last < REF_MANUAL_MIN_MS)) return { ok: false, throttled: true }
  forcedAt.set(name, t)
  const docs = await loadRefCollection(name, { ...opts, force: true })
  return { ok: !failedAt.has(name), docs }
}

export function __resetRefCacheForTests() { inflight.clear(); generations.clear(); failedAt.clear(); emptyAt.clear(); forcedAt.clear(); lastError.clear(); listeners.clear(); versionLoader = null; packUnavailable = false; packRetryAt = 0; packFailures = 0; sessionFallbackUsed = false }
