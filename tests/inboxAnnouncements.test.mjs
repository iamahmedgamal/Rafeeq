import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ANNOUNCEMENTS_LIMIT, ANNOUNCEMENTS_PAGE, ANNOUNCEMENTS_FILL_PAGES, ANNOUNCEMENTS_TTL_MS, ANNOUNCEMENTS_NO_SIGNAL_TTL_MS, ANNOUNCEMENTS_BACKOFF_MS,
  POPUP_PAGE, announcementCursorOf, announcementsNeedRefresh, announcementsUnsettled, clearAnnouncements, mergeAnnouncementRows, nextScheduledAt, popupQuery,
  readAnnouncements, refreshAnnouncements, walkAnnouncementPages, writeAnnouncements,
  __resetAnnouncementsForTests,
} from '../src/utils/inboxAnnouncements.js'
import {
  appSettingsState, inboxSignalOf, publishAppSettings, publishAppSettingsFailure, subscribeAppSettings,
  __resetAppSettingsSignalForTests,
} from '../src/utils/appSettingsSignal.js'

const ready = at => ({ state: 'ready', at })
const pending = { state: 'pending', at: null }
const failed = { state: 'failed', at: null }
import { markAnnouncementPublished, INBOX_SIGNAL_DOC } from '../src/utils/inboxSignalWrite.js'

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8')

function fakeStorage() {
  const map = new Map()
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    size: () => map.size,
  }
}

const withStorage = storage => { globalThis.localStorage = storage; return storage }

test('a copy is re-read only when the owner signal moved or the copy aged out', () => {
  const now = 1_700_000_000_000
  assert.equal(announcementsNeedRefresh(null, { signal: ready(null), nowMs: now }), true, 'nothing on the device means one read')
  const copy = { at: now - 60_000, revAt: now - 120_000, rows: [] }
  assert.equal(announcementsNeedRefresh(copy, { signal: pending, nowMs: now }), false, 'settings/app not read yet: keep what is here')
  assert.equal(announcementsNeedRefresh(copy, { signal: ready(null), nowMs: now }), false, 'no signal on the document: keep what is here')
  assert.equal(announcementsNeedRefresh(copy, { signal: ready(now - 120_000), nowMs: now }), false, 'the same signal is not news')
  assert.equal(announcementsNeedRefresh(copy, { signal: ready(now - 30_000), nowMs: now }), true, 'a newer signal asks for one read')
  assert.equal(announcementsNeedRefresh(copy, { signal: ready(null), nowMs: copy.at + ANNOUNCEMENTS_TTL_MS + 1 }), true, 'an old copy is re-read anyway')
})

test('a settings document that cannot be read falls back to reading the collection', () => {
  const now = 1_700_000_000_000
  const copy = { at: now - 60_000, revAt: 0, rows: [] }
  assert.equal(announcementsNeedRefresh(copy, { signal: failed, nowMs: now }), true, 'a failed signal read must not freeze an announcement out')
})

test('a document with no signal at all is trusted for two hours, not twelve', () => {
  const now = 1_700_000_000_000
  const copy = { at: now - 60_000, revAt: 0, rows: [] }
  assert.equal(announcementsNeedRefresh(copy, { signal: ready(null), nowMs: copy.at + ANNOUNCEMENTS_NO_SIGNAL_TTL_MS + 1 }), true, 'the console is the likely sender when nothing writes the signal')
  assert.equal(announcementsNeedRefresh({ ...copy, revAt: now }, { signal: ready(now), nowMs: copy.at + ANNOUNCEMENTS_NO_SIGNAL_TTL_MS + 1 }), false, 'the panel is in use, so the longer window applies')
})

test('the copy survives a restart and is cleared for an account that has none', () => {
  const storage = withStorage(fakeStorage())
  assert.equal(readAnnouncements('u1'), null)
  writeAnnouncements('u1', [{ id: 'm1', to: 'all' }], { revAt: 42, nowMs: 1000 })
  const copy = readAnnouncements('u1', 2000)
  assert.deepEqual(copy.rows, [{ id: 'm1', to: 'all' }])
  assert.equal(copy.revAt, 42)
  clearAnnouncements('u1')
  assert.equal(readAnnouncements('u1'), null)
  assert.equal(storage.size(), 0)
})

test('a damaged or future-dated copy is ignored rather than trusted', () => {
  const storage = withStorage(fakeStorage())
  storage.setItem('rfq_announcements_v1:u1', '{not json')
  assert.equal(readAnnouncements('u1'), null)
  storage.setItem('rfq_announcements_v1:u1', JSON.stringify({ at: 9e15, rows: [] }))
  assert.equal(readAnnouncements('u1', 1000), null, 'a timestamp in the future is not a copy')
})

test('the reader reads once, then answers from the device until the signal moves', async () => {
  withStorage(fakeStorage())
  __resetAnnouncementsForTests()
  let loads = 0
  const load = async () => { loads += 1; return [{ id: 'a', to: 'all', ts: 10 }] }

  const first = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load, nowMs: 1000 })
  assert.equal(loads, 1)
  assert.equal(first.rows.length, 1)
  assert.equal(first.revAt, 500)

  const again = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load, nowMs: 2000 })
  assert.equal(loads, 1, 'the same signal must not cost a read')
  assert.equal(again.rows.length, 1)

  await refreshAnnouncements({ uid: 'u1', signal: ready(900), load, nowMs: 3000 })
  assert.equal(loads, 2, 'a moved signal reads once')
})

test('a failed read keeps the copy it had and is not retried on the next launch', async () => {
  withStorage(fakeStorage())
  __resetAnnouncementsForTests()
  writeAnnouncements('u1', [{ id: 'kept', to: 'all' }], { revAt: 1, nowMs: 1000 })
  let loads = 0
  const failing = async () => { loads += 1; throw new Error('quota') }
  const afterFail = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load: failing, nowMs: 2000 })
  assert.equal(afterFail.rows[0].id, 'kept', 'the screen keeps what it had')
  assert.equal(loads, 1)
  await refreshAnnouncements({ uid: 'u1', signal: ready(500), load: failing, nowMs: 2000 + ANNOUNCEMENTS_BACKOFF_MS - 1 })
  assert.equal(loads, 1, 'inside the backoff window nothing is asked again')
  const later = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load: async () => { loads += 1; return [] }, nowMs: 2000 + ANNOUNCEMENTS_BACKOFF_MS + 1 })
  assert.equal(loads, 2)
  // A read that comes back empty does not empty the copy: nothing in the app deletes a message document,
  // so a row the device holds and the read did not mention is still there.
  assert.deepEqual(later.rows.map(row => row.id), ['kept'])
})

test('a scheduled announcement already on the device is revealed when its time comes', () => {
  const now = 1_000_000
  assert.equal(nextScheduledAt([], now), 0)
  assert.equal(nextScheduledAt([{ scheduledForMs: now - 1 }, { scheduledForMs: now + 5000 }], now), now + 5000)
  assert.equal(nextScheduledAt([{ scheduledForMs: now + 9000 }, { scheduledForMs: now + 5000 }], now), now + 5000)
})

test('the signal rides the settings document the shell already reads', () => {
  __resetAppSettingsSignalForTests()
  assert.deepEqual(appSettingsState(), pending, 'nothing read yet is its own state, not "no signal"')
  assert.equal(inboxSignalOf(undefined), null)
  assert.equal(inboxSignalOf({}), null)
  assert.equal(inboxSignalOf({ inboxAt: { seconds: 1_700_000_000, nanoseconds: 0 } }), 1_700_000_000_000)
  const seen = []
  const stop = subscribeAppSettings(state => seen.push(state))
  publishAppSettings({ inboxAt: { seconds: 1_700_000_100, nanoseconds: 0 } })
  assert.deepEqual(seen, [ready(1_700_000_100_000)])
  publishAppSettings({ inboxAt: { seconds: 1_700_000_100, nanoseconds: 0 } })
  assert.equal(seen.length, 1, 'the same answer is not news and must not re-run the inbox effect')
  publishAppSettingsFailure()
  assert.deepEqual(seen[1], failed, 'a failed read is reported so the inbox can fall back')
  stop()
  publishAppSettings({})
  assert.equal(seen.length, 2, 'a detached listener hears nothing')
})

test('writing the signal never throws and never blocks a send', async () => {
  const calls = []
  const ok = await markAnnouncementPublished({ name: 'db' }, {
    set: (reference, payload, options) => { calls.push({ reference, payload, options }); return Promise.resolve() },
    reference: (db, ...path) => ({ db, path }),
    stamp: () => 'STAMP',
  })
  assert.equal(ok, true)
  assert.deepEqual(calls[0].reference.path, [...INBOX_SIGNAL_DOC])
  assert.deepEqual(calls[0].payload, { inboxAt: 'STAMP' })
  assert.deepEqual(calls[0].options, { merge: true })

  const refused = await markAnnouncementPublished({}, {
    set: () => Promise.reject(new Error('permission-denied')),
    reference: () => ({}), stamp: () => 'STAMP',
  })
  assert.equal(refused, false, 'a refused signal is reported, not thrown')
  const broken = await markAnnouncementPublished({}, {
    set: () => { throw new Error('sync') }, reference: () => ({}), stamp: () => 'STAMP',
  })
  assert.equal(broken, false)
})

test('the inbox no longer listens to the whole messages collection', () => {
  const src = read('../src/App.jsx')
  const inbox = src.split('function useInbox(){')[1].split('function Support(')[0]
  assert.equal(inbox.includes("sub('a'"), false, 'announcements must not be a live query on the whole collection')
  assert.ok(inbox.includes('refreshAnnouncements('), 'announcements come from the gated reader')
  assert.ok(inbox.includes('readAnnouncements('), 'the copy on the device is shown first')
  assert.ok(inbox.includes("sub('b'") && inbox.includes("sub('c'"), 'the two personal queries stay live')
  assert.ok(inbox.includes('armScheduled'), 'a scheduled announcement on the device still appears on time')
})

test('a popup is read live and on its own, bounded to a page and ordered so the newest answers', () => {
  const src = read('../src/App.jsx')
  const inbox = src.split('function useInbox(){')[1].split('function Support(')[0]
  assert.ok(inbox.includes("sub('p'"), 'the popup has its own listener')
  assert.ok(inbox.includes('popupQuery(db'), 'the popup query is the ordered helper, not an unordered page')
  const util = read('../src/utils/inboxAnnouncements.js')
  assert.ok(util.includes("where('to', '==', 'all'), where('kind', '==', 'popup'), orderBy('ts', 'desc'), limit(POPUP_PAGE)"), 'the popup query must stay inside what the rules allow and must be ordered')
})

test('the popup query is ordered by ts, so a newer popup cannot sit outside the page', () => {
  const calls = []
  const api = {
    collection: (db, name) => { calls.push(['collection', name]); return { name } },
    where: (field, op, value) => { calls.push(['where', field, op, value]); return { constraint: field } },
    orderBy: (field, direction) => { calls.push(['orderBy', field, direction]); return { constraint: field } },
    limit: count => { calls.push(['limit', count]); return { constraint: 'limit' } },
    query: (...parts) => { calls.push(['query']); return parts },
  }
  popupQuery({}, api)
  assert.deepEqual(calls.map(call => call[0]), ['collection', 'where', 'where', 'orderBy', 'limit', 'query'])
  assert.deepEqual(calls[1], ['where', 'to', '==', 'all'])
  assert.deepEqual(calls[2], ['where', 'kind', '==', 'popup'])
  assert.deepEqual(calls[3], ['orderBy', 'ts', 'desc'], 'without this the ten that come back are whichever ten')
  assert.deepEqual(calls[4], ['limit', POPUP_PAGE])
  assert.equal(POPUP_PAGE, 10)
})

test('a refresh reads the newest page when the index answers, and the whole collection when it does not', () => {
  const src = read('../src/utils/inboxAnnouncements.js')
  assert.ok(src.includes('limit(ANNOUNCEMENTS_PAGE)'), 'the indexed read is a page')
  assert.ok(src.includes("limit(ANNOUNCEMENTS_LIMIT)"), 'the fallback is the read the app always made')
  assert.ok(src.includes("!== 'failed-precondition') throw error"), 'only a missing index falls back, nothing else')
  const load = src.split('export function announcementsLoader(')[1]
  assert.ok(load.indexOf("orderBy('ts', 'desc')") < load.indexOf('limit(ANNOUNCEMENTS_LIMIT)'), 'the ordered read is tried first')
})

test('the ordered read continues after the ts and the document id, on the index that is already declared', () => {
  const src = read('../src/utils/inboxAnnouncements.js')
  const builder = src.split('const orderedPage = point =>')[1].split('return query(base, ...parts)')[0]
  assert.ok(builder.includes("orderBy('ts', 'desc')"), 'the ts orders the set')
  assert.ok(builder.indexOf("orderBy('ts', 'desc')") < builder.indexOf("orderBy(documentId(), 'desc')"), 'the document id breaks a tie on the ts')
  assert.ok(builder.includes('startAfter(value, String(point.id))'), 'the cursor is the ts plus the id, so documents sharing an instant are neither repeated nor skipped')
  assert.ok(src.includes('Timestamp.fromJSON'), 'a timestamp rebuilt from the copy is the same instant, so a launch resumes exactly where the last one stopped')
  const indexes = JSON.parse(read('../firestore.indexes.json'))
  const messages = indexes.indexes.filter(index => index.collectionGroup === 'messages')
  assert.deepEqual(messages.map(index => index.fields.map(field => `${field.fieldPath}:${field.order || field.arrayConfig}`)), [
    ['to:ASCENDING', 'ts:DESCENDING'],
    ['to:ASCENDING', 'kind:ASCENDING', 'ts:DESCENDING'],
    // The personal message read filters on toUids and orders by ts, and an array-contains cannot ride an
    // index that starts with another field, so it declares one of its own. The announcement read above
    // still adds nothing: the declared index already sorts __name__ in the direction of its last field.
    ['toUids:CONTAINS', 'ts:DESCENDING'],
  ], 'the announcement read adds no index: the declared one already sorts __name__ in the direction of its last field')
})

test('a cursor keeps the exact instant of the document it stopped after', async () => {
  const { Timestamp } = await import('firebase/firestore')
  const at = Timestamp.fromMillis(1_700_000_000_123)
  const cursor = announcementCursorOf({ id: 'doc-a', ts: at })
  assert.equal(cursor.id, 'doc-a')
  assert.equal(cursor.ms, 1_700_000_000_123, 'the millisecond form keeps the instant the app sorts on')
  assert.ok(Timestamp.fromJSON(JSON.parse(JSON.stringify(cursor)).tsJSON).isEqual(at), 'and the timestamp survives a copy on the device exactly')
  assert.equal(announcementCursorOf({ id: 'doc-b', ts: 1_700_000_000_123 }).tsJSON, null, 'a plain number has no timestamp form, and the millisecond fallback is what is left')
})

// A fake ordered read over a fixed set of rows: the newest page first, then the next page, exactly as the
// composite index answers, with an opaque cursor the walk hands back on the next call.
function pagedRows(rows) {
  const calls = []
  const fetchPage = async cursor => {
    const start = typeof cursor === 'number' ? cursor : 0
    const page = rows.slice(start, start + ANNOUNCEMENTS_PAGE)
    calls.push(page.length)
    return { rows: page, cursor: page.length ? start + page.length : null }
  }
  return { fetchPage, calls }
}

const announcement = (n, ts) => ({ id: `m${n}`, to: 'all', ts })

test('the ordered read has no ceiling: a real announcement sixty messages old is still read', async () => {
  const rows = Array.from({ length: 130 }, (_, i) => announcement(130 - i, 1_700_000_000_000 + (130 - i)))
  const { fetchPage, calls } = pagedRows(rows)
  const read = await walkAnnouncementPages({ fetchPage, stopAtHeld: false })
  assert.equal(read.rows.length, 130, 'every announcement is read, not only the newest sixty')
  assert.equal(read.complete, true, 'the walk reached the end of the collection')
  assert.deepEqual(read.rows.map(row => row.id), rows.map(row => row.id), 'newest first, in the order the index gave them')
  assert.equal(calls.length, 3, 'three pages: sixty, sixty, ten')
})

test('a refresh reads only what is new once the device holds the whole set', async () => {
  const held = Array.from({ length: 130 }, (_, i) => announcement(i + 1, 1_700_000_000_000 - i))
  const rows = [announcement(131, 1_700_000_000_100), ...held]
  const { fetchPage, calls } = pagedRows(rows)
  const read = await walkAnnouncementPages({ fetchPage, heldIds: new Set(held.map(row => row.id)) })
  assert.equal(calls.length, 1, 'one page is enough: it already meets a document the device holds')
  assert.equal(read.complete, false, 'what came back is the new part, not the whole set')
  const merged = mergeAnnouncementRows(held, read.rows)
  assert.equal(merged.length, 131, 'and nothing the device already had is lost')
  assert.equal(merged[0].id, 'm131', 'the new announcement is on top')
})

test('a burst bigger than one page is read to the end of the burst, not cut at a page', async () => {
  const held = [announcement(1, 1)]
  const burst = Array.from({ length: 61 }, (_, i) => announcement(62 - i, 1000 + (61 - i)))
  const { fetchPage, calls } = pagedRows([...burst, ...held])
  const read = await walkAnnouncementPages({ fetchPage, heldIds: new Set(['m1']) })
  assert.equal(calls.length, 2, 'the second page is read because the first was full of new documents')
  assert.equal(read.rows.length, 62)
  assert.equal(read.rows.some(row => row.id === 'm2'), true, 'the oldest of the burst is not dropped')
})

test('the unordered fallback is walked to the end too, so a missing index has no ceiling either', async () => {
  const rows = Array.from({ length: 300 }, (_, i) => announcement(300 - i, 1_700_000_000_000 + (300 - i)))
  const calls = []
  const fetchPage = async cursor => {
    const start = typeof cursor === 'number' ? cursor : 0
    const page = rows.slice(start, start + ANNOUNCEMENTS_LIMIT)
    calls.push(page.length)
    return { rows: page, cursor: page.length ? start + page.length : null }
  }
  const read = await walkAnnouncementPages({ fetchPage, stopAtHeld: false, pageSize: ANNOUNCEMENTS_LIMIT })
  assert.equal(read.rows.length, 300, 'the unordered read is a page size too, not a ceiling')
  assert.equal(read.complete, true)
  assert.deepEqual(calls, [200, 100])
})

test('a delta read keeps the rows already on the device', async () => {
  withStorage(fakeStorage()); __resetAnnouncementsForTests()
  writeAnnouncements('u1', [announcement(1, 10), announcement(2, 5)], { revAt: 1, nowMs: 1000, complete: true })
  const read = await refreshAnnouncements({ uid: 'u1', signal: ready(500), nowMs: 2000, load: async () => ({ rows: [announcement(3, 20)], complete: false }) })
  assert.deepEqual(read.rows.map(row => row.id), ['m3', 'm1', 'm2'])
  assert.equal(read.complete, true, 'the copy still holds the whole set')
})

test('a copy from before this build is read in full once, so an announcement the old page dropped comes back', async () => {
  const storage = withStorage(fakeStorage()); __resetAnnouncementsForTests()
  storage.setItem('rfq_announcements_v1:u1', JSON.stringify({ at: 1000, revAt: 1, rows: [announcement(1, 10)] }))
  let asked = null
  const read = await refreshAnnouncements({ uid: 'u1', signal: ready(500), nowMs: 2000, load: async options => {
    asked = options
    return { rows: [announcement(1, 10), announcement(61, 1)], complete: true }
  } })
  assert.deepEqual(asked, { held: [announcement(1, 10)], full: true, cursor: null, safety: false }, 'the first read after the upgrade asks for the whole set, and for the one unordered read')
  assert.deepEqual(read.rows.map(row => row.id), ['m1', 'm61'], 'the announcement that fell past the old page is back')
  assert.equal(read.complete, true)
  await refreshAnnouncements({ uid: 'u1', signal: ready(900), nowMs: 3000, load: async options => { asked = options; return { rows: [], complete: false } } })
  assert.equal(asked.full, false, 'and the next refresh asks only for what is new')
})

test('the admin send path marks the announcement published', () => {
  const src = read('../src/AdminAudience.jsx')
  assert.ok(src.includes('markAnnouncementPublished(db)'), 'sending to everyone must move the signal')
  assert.ok(src.indexOf('await batch.commit()') < src.indexOf('markAnnouncementPublished(db)'), 'the message lands first, the signal after it')
})

test('community routes read one page, and the family log reads a recent window', () => {
  const transit = read('../src/components/CommunityTransit.jsx')
  assert.ok(transit.includes('limit(routeLimit)'), 'the routes query must be a page')
  assert.equal(transit.includes('limit(100))'), false)
  assert.ok(transit.includes('ROUTE_LIMIT_FIRST') && transit.includes('setRouteLimit'), 'more routes stay one tap away')
  const family = read('../src/components/FamilyHousehold.jsx')
  assert.ok(family.includes("orderBy('administeredAt', 'desc'), limit(20))"))
  const grants = read('../src/utils/rewardGrants.js')
  assert.ok(grants.includes('limit(50)'), 'the grants read stays one page')
  // The list rides the app shell, so a listener here re-downloaded up to 50 documents on every launch and every
  // reconnect. One read per window instead, and a refresh when the app returns to the screen after that window.
  assert.equal(grants.includes('onSnapshot'), false, 'grants must not hold a live listener')
  assert.ok(grants.includes('GRANTS_TTL_MS') && grants.includes('visibilitychange'), 'a window and a return-to-screen refresh replace it')
})

// A paged read that honours the document it is told to continue after, the way the index does: the fixture
// holds the rows in the order the query returns them, and resuming after a document starts at the row that
// follows it.
function resumableRows(rows) {
  const reads = []
  const fetchPage = async cursor => {
    const start = cursor && cursor.id ? rows.findIndex(row => row.id === cursor.id) + 1 : 0
    const page = rows.slice(start, start + ANNOUNCEMENTS_PAGE)
    reads.push(page.map(row => row.id))
    return { rows: page, cursor: page.length ? announcementCursorOf(page[page.length - 1]) : null }
  }
  return { fetchPage, reads }
}

test('a cold start reads a bounded part of the set per launch, and the next launch continues where it stopped', async () => {
  const rows = Array.from({ length: 300 }, (_, i) => announcement(300 - i, 1_700_000_000_000 + (300 - i)))
  const { fetchPage, reads } = resumableRows(rows)
  const first = await walkAnnouncementPages({ fetchPage, stopAtHeld: false, maxPages: ANNOUNCEMENTS_FILL_PAGES })
  assert.equal(reads.length, ANNOUNCEMENTS_FILL_PAGES, 'one launch reads its budget of pages, not the collection')
  assert.equal(first.rows.length, ANNOUNCEMENTS_FILL_PAGES * ANNOUNCEMENTS_PAGE, '180 documents of the 300, so the launch stays bounded')
  assert.equal(first.complete, false, 'the copy says the set is not fully read')
  assert.equal(first.cursor.id, rows[first.rows.length - 1].id, 'the copy remembers the document it stopped after')
  const second = await walkAnnouncementPages({ fetchPage, stopAtHeld: false, maxPages: ANNOUNCEMENTS_FILL_PAGES, startCursor: first.cursor })
  assert.equal(second.complete, true, 'the next launch reaches the end')
  const all = [...first.rows, ...second.rows].map(row => row.id)
  assert.deepEqual(all, rows.map(row => row.id), 'every document once, in order, with no gap at the boundary')
  assert.equal(new Set(all).size, 300, 'and nothing read twice')
})

test('documents that share one instant are neither repeated nor skipped when a launch resumes', async () => {
  const rows = Array.from({ length: 130 }, (_, i) => ({ id: `m${i + 1}`, to: 'all', ts: 1_700_000_000_000 }))
  const { fetchPage } = resumableRows(rows)
  let cursor = null
  const seen = []
  for (let launch = 0; launch < 5; launch += 1) {
    const read = await walkAnnouncementPages({ fetchPage, stopAtHeld: false, maxPages: 1, startCursor: cursor })
    seen.push(...read.rows.map(row => row.id))
    cursor = read.cursor
    if (read.complete) break
  }
  assert.deepEqual(seen, rows.map(row => row.id), 'sixty documents share the ts, and the id carries the walk past them exactly once')
  assert.equal(new Set(seen).size, 130)
})

test('an unfinished fill continues on the next launch whatever the signal says', async () => {
  withStorage(fakeStorage()); __resetAnnouncementsForTests()
  const asked = []
  const load = async options => {
    asked.push(options)
    if (asked.length === 1) return { rows: [announcement(1, 100), announcement(2, 90)], complete: false, cursor: announcementCursorOf({ id: 'm2', ts: 90 }), safety: true }
    return { rows: [announcement(3, 80)], complete: true, cursor: null, safety: true }
  }
  const first = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load, nowMs: 1000 })
  assert.equal(first.complete, false, 'the copy is not settled yet')
  assert.equal(first.cursor.id, 'm2', 'and it holds the document to continue after')
  const second = await refreshAnnouncements({ uid: 'u1', signal: ready(500), load, nowMs: 2000 })
  assert.equal(asked.length, 2, 'the same signal still continues the fill: an unfinished walk is not a settled copy')
  assert.equal(asked[1].full, true, 'the next launch is still asking for the whole set')
  assert.equal(asked[1].cursor.id, 'm2', 'from where the last one stopped')
  assert.deepEqual(second.rows.map(row => row.id), ['m1', 'm2', 'm3'])
  assert.equal(second.complete, true)
  assert.equal(second.cursor, undefined, 'a finished fill keeps no cursor')
  assert.equal(announcementsUnsettled(second), false)
  await refreshAnnouncements({ uid: 'u1', signal: ready(500), load, nowMs: 3000 })
  assert.equal(asked.length, 2, 'and once it is settled the same signal costs nothing again')
})

test('the one unordered read is written off only after it answers, and what it brings in stays', async () => {
  withStorage(fakeStorage()); __resetAnnouncementsForTests()
  const untimed = { id: 's1', to: 'all', sticky: true }
  const first = await refreshAnnouncements({
    uid: 'u1', signal: ready(500), nowMs: 1000,
    load: async () => ({ rows: [announcement(1, 100)], complete: true, cursor: null, safety: false }),
  })
  assert.equal(first.safety, false, 'a safety read that did not answer is not written off')
  assert.equal(announcementsUnsettled(first), true, 'so the next launch tries it again')
  const second = await refreshAnnouncements({
    uid: 'u1', signal: ready(500), nowMs: 2000,
    load: async () => ({ rows: [announcement(1, 100), untimed], complete: true, cursor: null, safety: true }),
  })
  assert.equal(second.safety, true)
  assert.equal(announcementsUnsettled(second), false)
  assert.ok(second.rows.some(row => row.id === 's1'), 'the message with no ts is on the device')
  const third = await refreshAnnouncements({
    uid: 'u1', signal: ready(900), nowMs: 3000,
    load: async () => ({ rows: [], complete: false, safety: true }),
  })
  assert.ok(third.rows.some(row => row.id === 's1'), 'and a later read that cannot return it does not drop it')
})

test('the message the ordered read cannot return is read by its own field, and only once the read answers', () => {
  const src = read('../src/utils/inboxAnnouncements.js')
  const safety = src.split('let safetyRows = []')[1].split('const collect =')[0]
  assert.ok(safety.includes("where('sticky', '==', true)"), 'the read is aimed at the field that marks the message, not at a page of the collection')
  assert.ok(safety.includes('walkAnnouncementPages'), 'and it walks on while a page comes back full, so it has no fixed ceiling either')
  assert.ok(safety.includes('safetyDone = true'), 'the flag is set at all')
  assert.ok(safety.indexOf('safetyDone = true') > safety.indexOf('walkAnnouncementPages'), 'and only after the read has answered, so a failed attempt is tried again')
  assert.ok(safety.includes('catch { safetyDone = false'), 'a failed read leaves the flag owed')
})
