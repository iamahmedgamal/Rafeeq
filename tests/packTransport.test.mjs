import test from 'node:test'
import assert from 'node:assert/strict'

const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
const C = await import('../src/utils/refCache.js')
const D = await import('../src/utils/packDocuments.js')

const snapOf = rows => ({ empty: !rows.length, docs: rows.map(r => ({ id: r.id, data: () => { const { id, ...rest } = r; return rest } })) })
const packAnswer = rows => ({ source: 'pack', version: 'aaaaaaaaaaaaaaaa', publishedAt: '2026-12-06T12:00:00.000Z', value: { rows } })
const reset = () => { mem.clear(); C.__resetRefCacheForTests(); C.__resetPackAvailabilityForTests() }

test('a pack that answers is used and Firestore is never asked', async () => {
  reset()
  let firestore = 0
  const snap = await C.fetchRefSnapshot('services', {
    packLoader: async () => packAnswer([{ id: 'a', name: 'خدمة' }]),
    firestoreLoader: async () => { firestore++; return snapOf([]) }
  })
  assert.equal(firestore, 0)
  assert.equal(snap.empty, false)
  assert.equal(snap.docs.length, 1)
  assert.equal(snap.docs[0].id, 'a')
  assert.equal(snap.docs[0].data().name, 'خدمة')
})

test('a pack that publishes nothing is an empty read, not a missing one', async () => {
  reset()
  let firestore = 0
  const snap = await C.fetchRefSnapshot('services', {
    packLoader: async () => packAnswer([]),
    firestoreLoader: async () => { firestore++; return snapOf([{ id: 'z' }]) }
  })
  assert.equal(firestore, 0)
  assert.equal(snap.empty, true)
  assert.deepEqual(snap.docs, [])
})

test('no manifest means Firestore answers, and the pack is not asked again this session', async () => {
  reset()
  let pack = 0, firestore = 0
  const options = {
    packLoader: async () => { pack++; return { source: 'none', reason: 'no-manifest' } },
    firestoreLoader: async () => { firestore++; return snapOf([{ id: 'a', name: 'خدمة' }]) }
  }
  await C.fetchRefSnapshot('services', options)
  await C.fetchRefSnapshot('transitData', options)
  assert.equal(pack, 1)
  assert.equal(firestore, 2)
})

test('a class the manifest does not name yet still asks again, because the endpoint is there', async () => {
  reset()
  let pack = 0, firestore = 0
  const options = {
    packLoader: async () => { pack++; return { source: 'none', reason: 'not-published' } },
    firestoreLoader: async () => { firestore++; return snapOf([]) }
  }
  await C.fetchRefSnapshot('services', options)
  await C.fetchRefSnapshot('services', options)
  assert.equal(pack, 2)
  assert.equal(firestore, 2)
})

test('a pack that throws is a server that could not answer, so the database is not read instead', async () => {
  reset()
  let firestore = 0
  const snap = await C.fetchRefSnapshot('services', {
    packLoader: async () => { throw new Error('offline') },
    firestoreLoader: async () => { firestore++; return snapOf([{ id: 'a', name: 'خدمة' }]) }
  })
  assert.equal(firestore, 0, 'the database that just failed is not asked for a whole collection')
  assert.equal(snap, null)
})

test('an answer that says the server cannot serve does not turn into a Firestore read', async () => {
  reset()
  let firestore = 0
  const snap = await C.fetchRefSnapshot('services', {
    packLoader: async () => ({ source: 'none', reason: 'unavailable' }),
    firestoreLoader: async () => { firestore++; return snapOf([{ id: 'a' }]) }
  })
  assert.equal(firestore, 0)
  assert.equal(snap, null)
})

test('inside the backoff neither the pack nor Firestore is asked', async () => {
  reset()
  let pack = 0, firestore = 0
  let clock = 1000000
  const options = {
    now: () => clock,
    packLoader: async () => { pack++; return { source: 'none', reason: 'unavailable' } },
    firestoreLoader: async () => { firestore++; return snapOf([]) }
  }
  await C.fetchRefSnapshot('services', options)
  clock += 60e3
  assert.equal(await C.fetchRefSnapshot('services', options), null)
  assert.equal(pack, 1, 'a minute later the pack is not asked again')
  assert.equal(firestore, 0)
  clock += 15 * 60e3
  await C.fetchRefSnapshot('services', options)
  assert.equal(pack, 2, 'the window ends and the pack is tried again')
  assert.equal(firestore, 0)
})

test('after three failed answers the session allows one full read, and only one', async () => {
  reset()
  let firestore = 0
  let clock = 1000000
  const options = {
    now: () => clock,
    packLoader: async () => ({ source: 'none', reason: 'unavailable' }),
    firestoreLoader: async () => { firestore++; return snapOf([{ id: 'a' }]) }
  }
  for (let i = 0; i < 3; i += 1) { await C.fetchRefSnapshot('services', options); clock += 16 * 60e3 }
  assert.equal(firestore, 1, 'the third failure buys the one read the session is allowed')
  clock += 16 * 60e3
  await C.fetchRefSnapshot('services', options)
  assert.equal(firestore, 1, 'the session has had its one read')
})

test('a pack answer with no rows field falls through to Firestore', async () => {
  reset()
  let firestore = 0
  await C.fetchRefSnapshot('services', {
    packLoader: async () => ({ source: 'pack', value: { document: {} } }),
    firestoreLoader: async () => { firestore++; return snapOf([]) }
  })
  assert.equal(firestore, 1)
})

test('a packed read goes through the same cache, the same rules and the same refusal', async () => {
  reset()
  const rows = [{ id: 'a', name: 'خدمة' }, { id: 'b', name: null }]
  const docs = await C.loadRefCollection('services', {
    fetcher: name => C.fetchRefSnapshot(name, { packLoader: async () => packAnswer(rows), firestoreLoader: async () => { throw new Error('should not be asked') } })
  })
  assert.deepEqual(docs.map(r => r.id), ['a'])
  assert.deepEqual(C.readRefCache('services', Date.now()).docs.map(r => r.id), ['a'])
})

test('a pack document is read for the two settings kinds that travel as packs', async () => {
  reset()
  const good = { kind: 'variants', serviceId: 'id-card', variantId: 'renew', patch: { note: 'ملاحظة' }, sourceUrl: 'https://digital.gov.eg/', sourceDate: '2026-11-22' }
  const document = { schemaVersion: 1, items: [good] }
  const seen = []
  const packed = await D.readPackDocument('appContent', { loader: async (kind, accept) => { seen.push(kind); return accept({ document }) ? { source: 'pack', publishedAt: '2026-12-06T12:00:00.000Z', value: { document } } : { source: 'none' } } })
  assert.deepEqual(seen, ['appContent'])
  assert.equal(packed.document.schemaVersion, 1)
  assert.equal(packed.source, 'pack')
})

test('a damaged appContent document is refused, so the caller falls back to the document read', async () => {
  reset()
  const document = { schemaVersion: 1, items: [{ kind: 'variants' }, { kind: 'variants' }] }
  const packed = await D.readPackDocument('appContent', { loader: async (kind, accept) => (accept({ document }) ? { source: 'pack', value: { document } } : { source: 'none', reason: 'refused' }) })
  assert.equal(packed, null)
})

test('an empty appContent publication is not damaged', async () => {
  reset()
  const document = { schemaVersion: 1, items: [] }
  const packed = await D.readPackDocument('appContent', { loader: async (kind, accept) => (accept({ document }) ? { source: 'pack', value: { document } } : { source: 'none' }) })
  assert.equal(packed.document.items.length, 0)
})

test('a brand reference overlay is read the same way, and a damaged one is refused', async () => {
  reset()
  // The dashboard's overlay validator, stubbed: the point under test is the transport, not the overlay rules.
  const validator = raw => (raw && raw.schemaVersion === 1 && Array.isArray(raw.rows) ? { rows: raw.rows } : null)
  const empty = { schemaVersion: 1, rows: [] }
  const packed = await D.readPackDocument('brandReference', { validator, loader: async (kind, accept) => (accept({ document: empty }) ? { source: 'pack', value: { document: empty } } : { source: 'none', reason: 'refused' }) })
  assert.equal(packed.document.rows.length, 0)
  const junk = { schemaVersion: 9, rows: [{ brand: '' }] }
  const refused = await D.readPackDocument('brandReference', { validator, loader: async (kind, accept) => (accept({ document: junk }) ? { source: 'pack', value: { document: junk } } : { source: 'none', reason: 'refused' }) })
  assert.equal(refused, null)
})

test('kinds that do not travel as packs are not asked for', async () => {
  reset()
  for (const kind of ['liveControl', 'entitlements', 'cardTemplates', 'profileAssets', 'siteContent']) {
    assert.equal(await D.readPackDocument(kind, { loader: async () => { throw new Error('must not be called') } }), null)
  }
})

test('no answer from the pack is null, and the caller keeps its existing read', async () => {
  reset()
  assert.equal(await D.readPackDocument('appContent', { loader: async () => ({ source: 'none', reason: 'no-manifest' }) }), null)
  assert.equal(await D.readPackDocument('appContent', { loader: async () => { throw new Error('offline') } }), null)
  assert.equal(await D.readPackDocument('appContent', { loader: async () => ({ source: 'pack', value: {} }) }), null)
})

test('the pack answer is presented in the shape the config hook already applies', () => {
  const document = { schemaVersion: 1, items: [] }
  const snapshot = D.snapshotOf(document)
  assert.equal(snapshot.exists(), true)
  assert.equal(snapshot.data(), document)
})
