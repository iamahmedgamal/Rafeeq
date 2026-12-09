// Announcements are the documents in `messages` addressed to 'all'. They were the most expensive read
// the app made: every launch of every install read the whole collection (up to 200 documents) to draw
// a badge, a popup and a list that almost never changed, and that alone is what put the project over
// its free daily reads. The last answer now stays on the device, and the app asks for it again only
// when the owner's signal moved, or when the copy is old enough that a signal nobody wrote would hide
// a message for good.
import { toMillis } from './inboxFilter.js'

export const ANNOUNCEMENTS_LIMIT = 200
// With the index in place a refresh reads the newest page, not the whole collection.
export const ANNOUNCEMENTS_PAGE = 60
// A message sent from the Firebase console skips the send path that writes the signal, so a copy is
// re-read at least this often whatever the signal says.
export const ANNOUNCEMENTS_TTL_MS = 12 * 3600e3
// No signal on the document at all means the panel that writes it is not in use, so the console is the
// likely sender and the copy is not trusted for long.
export const ANNOUNCEMENTS_NO_SIGNAL_TTL_MS = 2 * 3600e3
// A failed read is not retried on every launch: the same free-tier read would fail again.
export const ANNOUNCEMENTS_BACKOFF_MS = 15 * 60e3
const PREFIX = 'rfq_announcements_v1:'

const store = () => {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

export function announcementsKey(uid) { return PREFIX + (uid || 'anon') }

// {at, revAt, rows} or null. `at` is when the copy was written; `revAt` is the signal it was written
// under, so a signal older than the copy is not a reason to read again.
export function readAnnouncements(uid, nowMs = Date.now()) {
  const s = store(); if (!s) return null
  try {
    const raw = s.getItem(announcementsKey(uid)); if (!raw) return null
    const copy = JSON.parse(raw)
    if (!copy || typeof copy.at !== 'number' || !Array.isArray(copy.rows)) return null
    if (copy.at > nowMs + 60000) return null
    return { at: copy.at, revAt: Number(copy.revAt) || 0, rows: copy.rows }
  } catch { return null }
}

export function writeAnnouncements(uid, rows, { revAt = 0, nowMs = Date.now() } = {}) {
  const copy = { at: nowMs, revAt: Number(revAt) || 0, rows: Array.isArray(rows) ? rows : [] }
  const s = store()
  if (s) { try { s.setItem(announcementsKey(uid), JSON.stringify(copy)) } catch {} }
  return copy
}

export function clearAnnouncements(uid) {
  const s = store(); if (!s) return
  try { s.removeItem(announcementsKey(uid)) } catch {}
}

// signal: the settings/app state ({state: 'pending'|'ready'|'failed', at}). Only a moved signal
// justifies a read, and a read that could not answer falls back to reading the collection rather than
// leaving an announcement on the server: a message that never appears is worse than a read too many.
export function announcementsNeedRefresh(copy, { signal, nowMs = Date.now() } = {}) {
  const state = signal?.state || 'pending'
  if (!copy) return true
  if (state === 'failed') return true
  const ttl = state === 'ready' && signal.at === null ? ANNOUNCEMENTS_NO_SIGNAL_TTL_MS : ANNOUNCEMENTS_TTL_MS
  if (nowMs - copy.at > ttl) return true
  if (state !== 'ready' || signal.at === null) return false
  return Number(signal.at) > Number(copy.revAt || 0)
}

// The next scheduled announcement still in the future, so a session that stays open reveals it on time
// without reading the collection again: the row is already in the copy.
export function nextScheduledAt(rows = [], nowMs = Date.now()) {
  let next = 0
  for (const row of Array.isArray(rows) ? rows : []) {
    const at = Number(row?.scheduledForMs) || 0
    if (at > nowMs && (!next || at < next)) next = at
  }
  return next
}

let inflight = null
let failedAt = 0
export function __resetAnnouncementsForTests() { inflight = null; failedAt = 0 }

// The newest page, ordered. That query needs the composite index messages(to, ts); until it is deployed
// the read answers failed-precondition, and the app falls back to the unordered read it always used and
// stops asking for the ordered one for the rest of the session, so a missing index costs one failed
// request and never an empty inbox.
let orderedUnavailable = false
export function __resetOrderedAvailabilityForTests() { orderedUnavailable = false }

async function defaultLoad() {
  const [{ collection, getDocs, limit, orderBy, query, where }, { db }] = await Promise.all([
    import('firebase/firestore'), import('../firebase')
  ])
  const base = collection(db, 'messages')
  if (!orderedUnavailable) {
    try {
      const ordered = await getDocs(query(base, where('to', '==', 'all'), orderBy('ts', 'desc'), limit(ANNOUNCEMENTS_PAGE)))
      return ordered.docs.map(doc => ({ ...doc.data(), id: doc.id }))
    } catch (error) {
      if (String(error?.code || '') !== 'failed-precondition') throw error
      orderedUnavailable = true
    }
  }
  const snapshot = await getDocs(query(base, where('to', '==', 'all'), limit(ANNOUNCEMENTS_LIMIT)))
  return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }))
}

// Returns the copy to show: the one on the device when it is still good, the fresh one when it was read.
export async function refreshAnnouncements({ uid, signal, load, nowMs = Date.now() } = {}) {
  const copy = readAnnouncements(uid, nowMs)
  if (!announcementsNeedRefresh(copy, { signal, nowMs })) return copy
  if (failedAt && nowMs - failedAt < ANNOUNCEMENTS_BACKOFF_MS) return copy
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const rows = await (load || defaultLoad)()
      const at = Number(signal?.at)
      return writeAnnouncements(uid, rows, { revAt: Number.isFinite(at) && at > 0 ? at : nowMs, nowMs })
    } catch {
      failedAt = nowMs
      return copy
    } finally {
      inflight = null
    }
  })()
  return inflight
}
