// Announcements are the documents in `messages` addressed to 'all'. They were the most expensive read
// the app made: every launch of every install read the whole collection (up to 200 documents) to draw
// a badge, a popup and a list that almost never changed, and that alone is what put the project over
// its free daily reads. The last answer now stays on the device, and the app asks for it again only
// when the owner's signal moved, or when the copy is old enough that a signal nobody wrote would hide
// a message for good.
import { toMillis } from './inboxFilter.js'

export const ANNOUNCEMENTS_LIMIT = 200
// One page of the ordered read. A page is a page, not a ceiling: the read walks on while it has to, so
// no announcement can be pushed out of an inbox by newer ones.
export const ANNOUNCEMENTS_PAGE = 60
// The popup page, ordered by ts, so the newest popup is the first row of it.
export const POPUP_PAGE = 10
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

// {at, revAt, rows, complete} or null. `at` is when the copy was written; `revAt` is the signal it was
// written under, so a signal older than the copy is not a reason to read again. `complete` says the copy
// holds every announcement that existed when it was written, not only the newest page of them.
export function readAnnouncements(uid, nowMs = Date.now()) {
  const s = store(); if (!s) return null
  try {
    const raw = s.getItem(announcementsKey(uid)); if (!raw) return null
    const copy = JSON.parse(raw)
    if (!copy || typeof copy.at !== 'number' || !Array.isArray(copy.rows)) return null
    if (copy.at > nowMs + 60000) return null
    return { at: copy.at, revAt: Number(copy.revAt) || 0, rows: copy.rows, complete: copy.complete === true }
  } catch { return null }
}

export function writeAnnouncements(uid, rows, { revAt = 0, nowMs = Date.now(), complete = true } = {}) {
  const copy = { at: nowMs, revAt: Number(revAt) || 0, rows: Array.isArray(rows) ? rows : [], complete: complete === true }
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

// The page walk, with the query itself injected so it can be driven without a network. A page is not a
// ceiling. The walk reads the newest page, then keeps reading older pages until it meets a document this
// device already holds (a refresh only needs what is new, because the copy on the device holds the rest)
// or until a page comes back short, which is the end of the collection. `complete` says the walk reached
// the end, so the caller knows whether it holds the whole set or only the new part of it.
//
// Sixty was once a silent ceiling: once sixty newer messages existed, a real announcement fell out of
// every inbox. Nothing here can stop at a fixed number.
export async function walkAnnouncementPages({ fetchPage, heldIds = new Set(), stopAtHeld = true, pageSize = ANNOUNCEMENTS_PAGE } = {}) {
  const rows = []
  const seen = new Set()
  let cursor = null
  for (;;) {
    const page = await fetchPage(cursor)
    const list = Array.isArray(page?.rows) ? page.rows : []
    let added = 0
    for (const row of list) {
      if (!row || !row.id || seen.has(row.id)) continue
      seen.add(row.id)
      rows.push(row)
      added += 1
    }
    if (list.length < pageSize) return { rows, complete: true }
    if (stopAtHeld && list.some(row => row && heldIds.has(row.id))) return { rows, complete: false }
    if (!page.cursor || !added) return { rows, complete: false }
    cursor = page.cursor
  }
}

// A popup is the one announcement that cannot wait for the owner's signal, so it keeps its own live
// query. The newest has to be the one that answers: with no order, the ten documents that came back
// were whichever ten the index happened to return, and once ten popups existed a newer one could sit
// outside the page and never cover the screen. Ordered by ts, the newest popup is the first row.
export function popupQuery(db, api) {
  const { collection, limit, orderBy, query, where } = api
  return query(collection(db, 'messages'), where('to', '==', 'all'), where('kind', '==', 'popup'), orderBy('ts', 'desc'), limit(POPUP_PAGE))
}

async function defaultLoad({ held = [], full = false } = {}) {
  const [{ collection, getDocs, limit, orderBy, query, startAfter, where }, { db }] = await Promise.all([
    import('firebase/firestore'), import('../firebase')
  ])
  const base = collection(db, 'messages')
  const heldIds = new Set((Array.isArray(held) ? held : []).map(row => row && row.id).filter(Boolean))
  const walk = (build, pageSize, stopAtHeld) => walkAnnouncementPages({
    heldIds, pageSize, stopAtHeld,
    fetchPage: async cursor => {
      const snapshot = await getDocs(build(cursor))
      return { rows: snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })), cursor: snapshot.docs[snapshot.docs.length - 1] || null }
    },
  })
  if (!orderedUnavailable) {
    try {
      const ordered = cursor => cursor
        ? query(base, where('to', '==', 'all'), orderBy('ts', 'desc'), startAfter(cursor), limit(ANNOUNCEMENTS_PAGE))
        : query(base, where('to', '==', 'all'), orderBy('ts', 'desc'), limit(ANNOUNCEMENTS_PAGE))
      return await walk(ordered, ANNOUNCEMENTS_PAGE, !full)
    } catch (error) {
      if (String(error?.code || '') !== 'failed-precondition') throw error
      orderedUnavailable = true
    }
  }
  // No index yet: the unordered read the app always made, walked to the end as well, so a missing index
  // costs reads and never an announcement. There is no order to meet a document the device already holds
  // at, so this path reads the whole set every time, exactly as it did before the page existed.
  const unordered = cursor => cursor
    ? query(base, where('to', '==', 'all'), startAfter(cursor), limit(ANNOUNCEMENTS_LIMIT))
    : query(base, where('to', '==', 'all'), limit(ANNOUNCEMENTS_LIMIT))
  return await walk(unordered, ANNOUNCEMENTS_LIMIT, false)
}

// Returns the copy to show: the one on the device when it is still good, the fresh one when it was read.
const normalizeRead = value => Array.isArray(value)
  ? { rows: value, complete: true }
  : { rows: Array.isArray(value?.rows) ? value.rows : [], complete: value?.complete === true }

// The copy on the device plus what the read brought back. A row the read returned replaces the copy of
// it, because it came from the server just now; rows the read did not mention stay, because a refresh
// reads only what is new. Nothing deletes a message document, so the set only ever grows.
export function mergeAnnouncementRows(held = [], fresh = []) {
  const byId = new Map()
  for (const row of Array.isArray(held) ? held : []) if (row && row.id) byId.set(row.id, row)
  for (const row of Array.isArray(fresh) ? fresh : []) if (row && row.id) byId.set(row.id, row)
  return [...byId.values()].sort((a, b) => toMillis(b.ts) - toMillis(a.ts))
}

export async function refreshAnnouncements({ uid, signal, load, nowMs = Date.now() } = {}) {
  const copy = readAnnouncements(uid, nowMs)
  if (!announcementsNeedRefresh(copy, { signal, nowMs })) return copy
  if (failedAt && nowMs - failedAt < ANNOUNCEMENTS_BACKOFF_MS) return copy
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const held = copy?.rows || []
      // A copy written before this build held one page, not the whole set, so the first read after the
      // upgrade walks to the end once and an announcement that fell past the old page comes back on the
      // device that lost it. After that a refresh reads only what is newer than what the device holds.
      const read = normalizeRead(await (load || defaultLoad)({ held, full: copy?.complete !== true }))
      const complete = read.complete || copy?.complete === true
      const rows = read.complete ? read.rows : mergeAnnouncementRows(held, read.rows)
      const at = Number(signal?.at)
      return writeAnnouncements(uid, rows, { revAt: Number.isFinite(at) && at > 0 ? at : nowMs, nowMs, complete })
    } catch {
      failedAt = nowMs
      return copy
    } finally {
      inflight = null
    }
  })()
  return inflight
}
