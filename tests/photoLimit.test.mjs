// A record is measured before it is sent, so one phone photo in a lab result cannot take a whole
// batch down with it. These tests stand on their own fixtures rather than the restore tests, so the
// file can be added without touching a test file another lane is already editing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SYNC_COLLECTIONS, planDocument, documentBytes, sizeLimitLine, MAX_DOCUMENT_BYTES,
} from '../src/utils/userSync.js'
import { writeUserEntries } from '../src/utils/userSyncStore.js'
import { runUserDataSync, SYNC_EVENT } from '../src/utils/userDataSyncRunner.js'

// A plain object standing in for localStorage, the same way the screens read it.
const memoryStorage = (values = {}) => {
  const map = new Map(Object.entries(values))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
    value: (key) => {
      const raw = map.get(key)
      return raw == null ? undefined : JSON.parse(raw)
    },
  }
}

const account = { uid: 'uid-ahmed', isAnonymous: false }

// Shapes copied field for field from the screens that write them.
const realGrowth = { id: 'gr_1764936000000', memberId: 'm_1764936000000', date: '2026-12-05', w: 18.4, h: 104, head: 51 }
const realLab = {
  id: 'lb_1764936000000', memberId: 'self', name: 'هيموجلوبين', val: '12.5', min: '11', max: '15',
  date: '2026-12-05', labCenter: 'معمل النور', photo: 'data:image/jpeg;base64,AAAA', note: 'صايم',
}

// A phone photo inside a lab result, the way Family.jsx addLab writes it: a base64 data URL on the
// entry itself. This is the record that used to take a whole batch down with it.
const bigPhoto = 'data:image/jpeg;base64,' + 'A'.repeat(1400000)
const labWithPhoto = { ...realLab, photo: bigPhoto }

// A fake that groups writes the way firebase does: several documents to one commit. The other fake
// counts individual sets, which is fine for reading but cannot show that a commit happened.
function fakeFirestoreBatched(remote = {}) {
  const batches = []
  let pending = []
  const api = {
    collection: (db, ...path) => ({ path: path.join('/') }),
    doc: (db, ...path) => ({ path: path.join('/') }),
    getDocs: async (ref) => ({ docs: (remote[ref.path] || []).map((item) => ({ id: item.id, data: () => item.data })) }),
    writeBatch: () => ({
      set(ref, data) { pending.push({ path: ref.path, data }) },
      async commit() { batches.push(pending); pending = [] },
    }),
    setDoc: async (ref, data) => { batches.push([{ path: ref.path, data }]) },
  }
  return { api, batches }
}

test('a lab result with a phone photo is measured before it is sent, and the photo stays behind', () => {
  const planned = planDocument(SYNC_COLLECTIONS.family, labWithPhoto, { uid: 'uid-ahmed', deviceId: 'phone', now: '2026-12-05T10:00:00.000Z' })
  assert.deepEqual(planned.dropped, ['photo'])
  assert.equal(planned.tooLarge, undefined)
  assert.ok(documentBytes(planned.document) <= MAX_DOCUMENT_BYTES, 'the record fits once the photo is out')
  assert.equal(planned.document.name, realLab.name)
  assert.equal(planned.document.val, realLab.val)
  assert.equal('photo' in planned.document, false)
})

test('a record over the limit still saves and the batch still commits', async () => {
  const { api, batches } = fakeFirestoreBatched()
  const result = await writeUserEntries({
    db: {}, uid: 'uid-ahmed', collection: SYNC_COLLECTIONS.family,
    entries: [labWithPhoto, realGrowth], deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api,
  })
  assert.equal(result.ok, true)
  assert.equal(result.written, 2, 'both records are written')
  assert.equal(batches.length, 1, 'one commit, and it succeeded')
  assert.equal(batches[0].length, 2, 'with both records in it')
  assert.equal(result.trimmed.length, 1)
  assert.deepEqual(result.trimmed[0].dropped, ['photo'])
  const sentLab = batches.flat().find((commit) => commit.data.name === realLab.name)
  assert.ok(sentLab, 'the lab result is on its way')
  assert.equal('photo' in sentLab.data, false, 'without the photo')
  assert.equal(sentLab.data.val, realLab.val, 'and with everything else')
  const sentGrowth = batches.flat().find((commit) => commit.data.id === realGrowth.id)
  assert.ok(sentGrowth, 'the record beside it is untouched')
})

test('a record too large even without its photo is reported, and the batch still commits', async () => {
  const { api, batches } = fakeFirestoreBatched()
  const impossible = { ...realLab, id: 'lb_huge', note: 'ن'.repeat(600000) }
  const result = await writeUserEntries({
    db: {}, uid: 'uid-ahmed', collection: SYNC_COLLECTIONS.family,
    entries: [impossible, realGrowth], deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api,
  })
  assert.equal(result.ok, true)
  assert.equal(result.written, 1, 'the record that fits is written')
  assert.equal(result.skipped.length, 1)
  assert.equal(result.skipped[0].reason, 'too-large')
  assert.equal(batches.length, 1, 'and the commit is not lost to it')
  assert.equal(batches[0].length, 1, 'the record that fits is in it')
})

test('a batch is closed before it grows past what one commit can carry', async () => {
  const { api, batches } = fakeFirestoreBatched()
  const fat = (id) => ({ ...realLab, id, note: 'x'.repeat(400) })
  const result = await writeUserEntries({
    db: {}, uid: 'uid-ahmed', collection: SYNC_COLLECTIONS.family,
    entries: [fat('a'), fat('b'), fat('c')], deviceId: 'phone', now: '2026-12-05T10:00:00.000Z', api,
    maxBatchBytes: 700,
  })
  assert.equal(result.written, 3)
  assert.equal(batches.length, 3, 'one record per commit when the budget is one record')
  assert.equal(batches.every((batch) => batch.length === 1), true)
})

test('the line about a photo staying on the phone is plain Arabic and carries no Arabic-Indic digits', () => {
  const one = sizeLimitLine([{ dropped: ['photo'] }])
  assert.equal(one, 'نتيجة معمل اترفعت من غير الصورة، والصورة فضلت على التليفون.')
  const many = sizeLimitLine([{ dropped: ['photo'] }, { dropped: ['photo'] }])
  assert.equal(many, '2 نتائج معمل اترفعت من غير صور، والصور فضلت على التليفون.')
  assert.equal(/[٠-٩]/.test(one + many), false)
  assert.equal(sizeLimitLine([]), null)
  assert.equal(sizeLimitLine([{ dropped: [] }]), null)
})

test('the photo line reaches the screen through the sync event', async () => {
  const { api } = fakeFirestoreBatched()
  const storage = memoryStorage({ rfq_fam_labs: JSON.stringify([labWithPhoto]) })
  const events = []
  globalThis.window = { dispatchEvent: (event) => events.push(event) }
  try {
    const result = await runUserDataSync({ user: account, storage, db: {}, api, now: Date.parse('2026-12-05T10:00:00.000Z') })
    assert.equal(result.ok, true)
    assert.equal(result.keptOnDeviceLine, 'نتيجة معمل اترفعت من غير الصورة، والصورة فضلت على التليفون.')
    const detail = events.find((event) => event.type === SYNC_EVENT).detail
    assert.equal(detail.keptOnDeviceLine, 'نتيجة معمل اترفعت من غير الصورة، والصورة فضلت على التليفون.')
    assert.equal(detail.keptOnDevice.length, 1)
    assert.deepEqual(detail.keptOnDevice[0].dropped, ['photo'])
  } finally {
    delete globalThis.window
  }
})
