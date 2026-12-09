import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ANNOUNCEMENTS_LIMIT, ANNOUNCEMENTS_PAGE, ANNOUNCEMENTS_TTL_MS, ANNOUNCEMENTS_NO_SIGNAL_TTL_MS, ANNOUNCEMENTS_BACKOFF_MS,
  POPUP_PAGE, announcementsNeedRefresh, clearAnnouncements, mergeAnnouncementRows, nextScheduledAt, popupQuery,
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
  assert.deepEqual(later.rows, [])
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
  assert.ok(src.includes("orderBy('ts', 'desc'), limit(ANNOUNCEMENTS_PAGE)"), 'the indexed read is a page')
  assert.ok(src.includes("limit(ANNOUNCEMENTS_LIMIT)"), 'the fallback is the read the app always made')
  assert.ok(src.includes("!== 'failed-precondition') throw error"), 'only a missing index falls back, nothing else')
  const load = src.split('async function defaultLoad(')[1]
  assert.ok(load.indexOf("orderBy('ts', 'desc')") < load.indexOf('limit(ANNOUNCEMENTS_LIMIT)'), 'the ordered read is tried first')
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
  assert.deepEqual(asked, { held: [announcement(1, 10)], full: true }, 'the first read after the upgrade asks for the whole set')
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
  assert.ok(grants.includes('limit(50)'))
})
