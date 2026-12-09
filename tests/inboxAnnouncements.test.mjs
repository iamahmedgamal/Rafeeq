import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ANNOUNCEMENTS_TTL_MS, ANNOUNCEMENTS_NO_SIGNAL_TTL_MS, ANNOUNCEMENTS_BACKOFF_MS, announcementsNeedRefresh,
  clearAnnouncements, nextScheduledAt, readAnnouncements, refreshAnnouncements, writeAnnouncements,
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

test('a popup is read live and on its own, bounded to a page', () => {
  const src = read('../src/App.jsx')
  const inbox = src.split('function useInbox(){')[1].split('function Support(')[0]
  assert.ok(inbox.includes("sub('p'"), 'the popup has its own listener')
  assert.ok(inbox.includes("where('kind','==','popup')") && inbox.includes('limit(10)'), 'bounded to a page of popups')
  assert.ok(inbox.includes("where('to','==','all'),where('kind','==','popup')"), 'the popup query must stay inside what the rules allow')
})

test('a refresh reads the newest page when the index answers, and the whole collection when it does not', () => {
  const src = read('../src/utils/inboxAnnouncements.js')
  assert.ok(src.includes("orderBy('ts', 'desc'), limit(ANNOUNCEMENTS_PAGE)"), 'the indexed read is a page')
  assert.ok(src.includes("limit(ANNOUNCEMENTS_LIMIT)"), 'the fallback is the read the app always made')
  assert.ok(src.includes("!== 'failed-precondition') throw error"), 'only a missing index falls back, nothing else')
  const load = src.split('async function defaultLoad()')[1]
  assert.ok(load.indexOf("orderBy('ts', 'desc')") < load.indexOf('limit(ANNOUNCEMENTS_LIMIT)'), 'the ordered read is tried first')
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
