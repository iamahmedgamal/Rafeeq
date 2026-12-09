// Announcements are the documents in `messages` addressed to 'all'. They were the most expensive read
// the app made: every launch of every install read the whole collection (up to 200 documents) to draw
// a badge, a popup and a list that almost never changed, and that alone is what put the project over
// its free daily reads. The last answer now stays on the device, and the app asks for it again only
// when the owner's signal moved, or when the copy is old enough that a signal nobody wrote would hide
// a message for good. The one read that has to be the whole collection — the first one, on a new
// install or after this build replaced the one-page copy — is bounded per launch and continued by the
// next launch from where it stopped, so a cold start is a few pages, not the collection.
import { toMillis } from './inboxFilter.js'

export const ANNOUNCEMENTS_LIMIT = 200
// One page of the ordered read. A page is a page, not a ceiling: the read walks on while it has to, so
// no announcement can be pushed out of an inbox by newer ones.
export const ANNOUNCEMENTS_PAGE = 60
// How much of a first full walk one launch may read. A new install, and a device that still holds the
// single page an older build kept, has to read the whole collection once to be sure nothing fell past
// that page; reading it all in one launch is the cold-start cost, and on a large set it is also the
// launch that never finishes. Three pages (180 documents) finishes an ordinary set in two launches and
// stays bounded whatever the set holds. It is a budget, not a ceiling: the copy remembers the document
// it stopped after and the next launch continues from there, so nothing is skipped and nothing is read
// twice.
export const ANNOUNCEMENTS_FILL_PAGES = 3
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

// Where an unfinished full walk stopped: the ts of the last document it read and that document's id, the
// two values the ordered query needs to continue exactly after it. `tsJSON` is the Firestore timestamp as
// it survives JSON, so it can be rebuilt into a cursor; `ms` is the same instant as a number, for a
// document whose ts is not a Firestore timestamp. A cursor that cannot be rebuilt is dropped rather than
// guessed at, and the walk starts from the newest document again: that costs a re-read, never a document.
const cursorOf = value => {
  if (!value || typeof value !== 'object') return null
  if (typeof value.id !== 'string' || !value.id) return null
  return {
    tsJSON: value.tsJSON && typeof value.tsJSON === 'object' ? value.tsJSON : null,
    ms: Number(value.ms) || 0,
    id: value.id,
  }
}

// The same cursor built from a row that was just read, for the copy to keep. Exported so a test can hold
// the two forms against each other.
export function announcementCursorOf(row) {
  if (!row || !row.id) return null
  const ts = row.ts
  const tsJSON = ts && typeof ts.toJSON === 'function' ? ts.toJSON() : null
  const ms = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : toMillis(ts)
  return cursorOf({ tsJSON, ms, id: String(row.id) })
}

// {at, revAt, rows, complete, cursor, safety} or null. `at` is when the copy was written; `revAt` is the
// signal it was written under, so a signal older than the copy is not a reason to read again. `complete`
// says the copy holds every announcement that existed when it was written, not only the newest page of
// them; `cursor` is where an unfinished walk stopped, and `safety` says the one unordered read has
// answered (it is undefined on a copy written before it existed).
export function readAnnouncements(uid, nowMs = Date.now()) {
  const s = store(); if (!s) return null
  try {
    const raw = s.getItem(announcementsKey(uid)); if (!raw) return null
    const copy = JSON.parse(raw)
    if (!copy || typeof copy.at !== 'number' || !Array.isArray(copy.rows)) return null
    if (copy.at > nowMs + 60000) return null
    return {
      at: copy.at,
      revAt: Number(copy.revAt) || 0,
      rows: copy.rows,
      complete: copy.complete === true,
      cursor: cursorOf(copy.cursor),
      safety: typeof copy.safety === 'boolean' ? copy.safety : undefined,
    }
  } catch { return null }
}

export function writeAnnouncements(uid, rows, { revAt = 0, nowMs = Date.now(), complete = true, cursor = null, safety } = {}) {
  const copy = { at: nowMs, revAt: Number(revAt) || 0, rows: Array.isArray(rows) ? rows : [], complete: complete === true }
  const point = cursorOf(cursor)
  if (point) copy.cursor = point
  if (typeof safety === 'boolean') copy.safety = safety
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

// A copy that has not finished its first full walk, or that still owes the one unordered read, is not a
// settled copy: the next launch continues it whatever the signal says, or an unfinished fill would wait
// out a twelve-hour TTL. A settled copy is still read again only when the signal moved or it aged out.
export function announcementsUnsettled(copy) {
  if (!copy) return false
  return copy.complete !== true || copy.safety === false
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
// the end, so the caller knows whether it holds the whole set or only the new part of it. `maxPages` is a
// budget for one launch: the walk stops there and hands back the document to continue after, and the next
// launch resumes from it, so a bounded launch still reaches every document in the end.
//
// Sixty was once a silent ceiling: once sixty newer messages existed, a real announcement fell out of
// every inbox. Nothing here can stop at a fixed number.
export async function walkAnnouncementPages({ fetchPage, heldIds = new Set(), stopAtHeld = true, pageSize = ANNOUNCEMENTS_PAGE, maxPages = 0, startCursor = null } = {}) {
  const rows = []
  const seen = new Set()
  let cursor = startCursor
  let pages = 0
  for (;;) {
    const page = await fetchPage(cursor)
    pages += 1
    const list = Array.isArray(page?.rows) ? page.rows : []
    let added = 0
    for (const row of list) {
      if (!row || !row.id || seen.has(row.id)) continue
      seen.add(row.id)
      rows.push(row)
      added += 1
    }
    if (list.length < pageSize) return { rows, complete: true, cursor: null }
    if (stopAtHeld && list.some(row => row && heldIds.has(row.id))) return { rows, complete: false, cursor: null }
    if (!page.cursor || !added) return { rows, complete: false, cursor: page.cursor || null }
    cursor = page.cursor
    if (maxPages > 0 && pages >= maxPages) return { rows, complete: false, cursor }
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

// The read itself, with the database and the Firestore API handed in, so the code the app runs can also be
// run against a real Firestore without the app's own initialization.
export function announcementsLoader({ db, api }) {
  const { collection, documentId, getDocs, limit, orderBy, query, startAfter, Timestamp, where } = api
  return async function load({ held = [], full = false, cursor = null, safety = false } = {}) {
  const base = collection(db, 'messages')
  const heldIds = new Set((Array.isArray(held) ? held : []).map(row => row && row.id).filter(Boolean))
  // The ordered read continues exactly after the last document it read: by that document's ts, and then by
  // its id. Two documents can share a ts, and the collection is ordered by document id after the ts, so a
  // cursor on the ts alone would either read the rest of that instant twice or step over it. Ordering by
  // documentId() descending is the direction the index already sorts in: the index that serves this query,
  // messages(to, ts), is sorted by __name__ in the direction of its last field ("By default, the __name__
  // field is sorted in the same direction of the last sorted field in the index definition",
  // https://firebase.google.com/docs/firestore/query-data/index-overview), so this needs no new index. If
  // it ever does, the index changes and not the query.
  const resumeValue = point => {
    if (!point) return null
    if (point.tsJSON) { try { return Timestamp.fromJSON(point.tsJSON) } catch { return null } }
    if (point.ms) return Timestamp.fromMillis(point.ms)
    return null
  }
  const orderedPage = point => {
    const parts = [where('to', '==', 'all'), orderBy('ts', 'desc'), orderBy(documentId(), 'desc')]
    const value = resumeValue(point)
    if (point && value) parts.push(startAfter(value, String(point.id)))
    parts.push(limit(ANNOUNCEMENTS_PAGE))
    return query(base, ...parts)
  }
  const page = snapshot => snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }))
  // The ordered walk carries the document to continue after, so a launch can hand it to the next one.
  const walkOrdered = (stopAtHeld, maxPages, startCursor) => walkAnnouncementPages({
    heldIds, pageSize: ANNOUNCEMENTS_PAGE, stopAtHeld, maxPages, startCursor,
    fetchPage: async point => {
      const snapshot = await getDocs(orderedPage(point))
      const last = snapshot.docs[snapshot.docs.length - 1]
      return { rows: page(snapshot), cursor: last ? announcementCursorOf({ id: last.id, ts: last.data().ts }) : null }
    },
  })
  // The unordered walk has no order to resume in, so its cursor stays inside one launch.
  const walkUnordered = () => walkAnnouncementPages({
    heldIds, pageSize: ANNOUNCEMENTS_LIMIT, stopAtHeld: false,
    fetchPage: async point => {
      const snapshot = await getDocs(point
        ? query(base, where('to', '==', 'all'), startAfter(point), limit(ANNOUNCEMENTS_LIMIT))
        : query(base, where('to', '==', 'all'), limit(ANNOUNCEMENTS_LIMIT)))
      return { rows: page(snapshot), cursor: snapshot.docs[snapshot.docs.length - 1] || null }
    },
  })
  // The one read the ordered walk cannot do for itself: a message addressed to everyone that has no ts at
  // all. orderBy('ts') leaves such a document out of the result entirely, and `filterMessagesForUser` shows
  // it when it is marked sticky. This is not a defect in the ordered query, it is a condition in the data:
  // nothing under src writes `sticky`, so a message like that is written from outside the app (the console
  // or the API), and the app still has to show it. Asking for that field finds exactly the documents the
  // ordered read cannot return — one small read, not a scan of the collection — and it walks on while a
  // page comes back full, so a hand-written message cannot fall past a fixed number either. The flag is
  // recorded only after the read answers, so a failed attempt is tried again rather than written off.
  let safetyDone = safety === true
  let safetyRows = []
  if (!safetyDone) {
    try {
      safetyRows = (await walkAnnouncementPages({
        pageSize: ANNOUNCEMENTS_LIMIT,
        stopAtHeld: false,
        fetchPage: async point => {
          const snapshot = await getDocs(point
            ? query(base, where('to', '==', 'all'), where('sticky', '==', true), startAfter(point), limit(ANNOUNCEMENTS_LIMIT))
            : query(base, where('to', '==', 'all'), where('sticky', '==', true), limit(ANNOUNCEMENTS_LIMIT)))
          return { rows: page(snapshot), cursor: snapshot.docs[snapshot.docs.length - 1] || null }
        },
      })).rows
      safetyDone = true
    } catch { safetyDone = false; safetyRows = [] }
  }
  const collect = async read => ({
    rows: safetyRows.length ? [...read.rows, ...safetyRows] : read.rows,
    complete: read.complete,
    cursor: read.cursor,
    safety: safetyDone,
  })
  if (!orderedUnavailable) {
    try {
      // A refresh asks for what is new and stops at a document the device already holds. A fill asks for
      // the whole set and stops only when it reaches the end or runs out of this launch's budget.
      return await collect(await walkOrdered(!full, full ? ANNOUNCEMENTS_FILL_PAGES : 0, full ? cursor : null))
    } catch (error) {
      if (String(error?.code || '') !== 'failed-precondition') throw error
      orderedUnavailable = true
    }
  }
  // No index yet: the unordered read the app always made, walked to the end as well, so a missing index
  // costs reads and never an announcement. There is no order to meet a document the device already holds
  // at, so this path reads the whole set in one launch, exactly as it did before the page existed; the
  // deploy that carries the index is what takes it off this path. It reads every document with no order,
  // so a message with no ts is already in what it returns.
  return await collect(await walkUnordered())
  }
}

async function defaultLoad(options) {
  const [api, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')])
  return announcementsLoader({ db, api })(options)
}

// Returns the copy to show: the one on the device when it is still good, the fresh one when it was read.
const normalizeRead = value => Array.isArray(value)
  ? { rows: value, complete: true }
  : { rows: Array.isArray(value?.rows) ? value.rows : [], complete: value?.complete === true, cursor: value?.cursor || null, safety: value?.safety }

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
  if (!announcementsUnsettled(copy) && !announcementsNeedRefresh(copy, { signal, nowMs })) return copy
  if (failedAt && nowMs - failedAt < ANNOUNCEMENTS_BACKOFF_MS) return copy
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const held = copy?.rows || []
      // A copy written before this build held one page, not the whole set, so the first read after the
      // upgrade walks to the end once — a bounded part of it per launch, from where the last launch
      // stopped — and an announcement that fell past the old page comes back on the device that lost it.
      // After that a refresh reads only what is newer than what the device holds.
      const fill = copy?.complete !== true
      const read = normalizeRead(await (load || defaultLoad)({
        held, full: fill, cursor: fill ? copy?.cursor || null : null, safety: copy?.safety === true,
      }))
      let complete
      let cursor = null
      if (read.complete) complete = true
      else if (fill) { complete = false; cursor = read.cursor || null }
      else complete = copy?.complete === true
      // The rows are merged and never replaced, for the same reason the walk can stop at a document the
      // device holds: a row the device has and this read did not mention is still on the server. It is also
      // what keeps a message with no ts — which the ordered read cannot return — on the device once the
      // safety read has brought it in.
      const rows = mergeAnnouncementRows(held, read.rows)
      const safety = read.safety === true || (read.safety === undefined && copy?.safety !== false)
      const at = Number(signal?.at)
      return writeAnnouncements(uid, rows, { revAt: Number.isFinite(at) && at > 0 ? at : nowMs, nowMs, complete, cursor, safety })
    } catch {
      failedAt = nowMs
      return copy
    } finally {
      inflight = null
    }
  })()
  return inflight
}
