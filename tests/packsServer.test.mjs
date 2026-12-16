import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MANIFEST_CACHE_SECONDS, PACK_CACHE_SECONDS, LIVE_CONTROL_CACHE_SECONDS, PACK_INDEX_PATH, packDocPath,
  packHash, stableJson, etagOf, cacheControl, ifNoneMatch, notModified,
  buildManifest, buildPack, buildPackDocument, buildLiveControl, renderPacks,
  handlePackManifest, handlePack, handleLiveControl, handleAppUpdate
} from '../server/_packs.js'

const res = () => {
  const headers = {}
  const out = { statusCode: 200, body: undefined, headers }
  out.setHeader = (k, v) => { headers[k.toLowerCase()] = v; return out }
  out.status = c => { out.statusCode = c; return out }
  out.json = p => { out.body = p; return out }
  out.send = p => { out.body = p; return out }
  out.end = p => { if (p !== undefined) out.body = p; return out }
  return out
}
const req = (query = {}, headers = {}) => ({ method: 'GET', query, headers })
// A JSON body goes out as text so the ETag is computed over exactly what is sent.
const body = r => (typeof r.body === 'string' ? JSON.parse(r.body) : r.body)
const fixedNow = () => '2026-12-07T00:00:00.000Z'
const V1 = 'abcdef0123456789'
const V2 = '0123456789abcdef'

test('a manifest keeps only the classes the app knows and only real hashes', () => {
  const manifest = buildManifest({ services: V1.toUpperCase(), futureClass: V2, transitData: 'not-a-hash', appContent: V2 }, fixedNow())
  assert.deepEqual(Object.keys(manifest.packs).sort(), ['appContent', 'services'])
  assert.equal(manifest.packs.services, V1)
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.publishedAt, '2026-12-07T00:00:00.000Z')
})

test('cache headers: short for the manifest and the switch, immutable for a pack body', () => {
  assert.match(cacheControl(MANIFEST_CACHE_SECONDS), /s-maxage=300/)
  assert.match(cacheControl(MANIFEST_CACHE_SECONDS), /must-revalidate/)
  assert.match(cacheControl(PACK_CACHE_SECONDS, { immutable: true }), /immutable/)
  assert.match(cacheControl(LIVE_CONTROL_CACHE_SECONDS), /s-maxage=60/)
})

test('a conditional request is recognised in all the forms a proxy sends', () => {
  assert.deepEqual(ifNoneMatch(req({}, { 'if-none-match': '"a", "b"' })), ['"a"', '"b"'])
  assert.deepEqual(ifNoneMatch(req()), [])
  const etag = etagOf('x')
  assert.equal(notModified(req({}, { 'if-none-match': etag }), etag), true)
  assert.equal(notModified(req({}, { 'if-none-match': 'W/' + etag }), etag), true)
  assert.equal(notModified(req({}, { 'if-none-match': '"other"' }), etag), false)
})

test('no index document yet is an empty manifest, not an error', async () => {
  const r = res()
  await handlePackManifest(req(), r, { readDoc: async () => ({ ok: false, status: 404 }), now: fixedNow })
  assert.equal(r.statusCode, 200)
  assert.deepEqual(body(r).packs, {})
  assert.match(r.headers['cache-control'], /s-maxage=300/)
})

test('an empty manifest carries no publish time, because nothing was ever published', async () => {
  const r = res()
  await handlePackManifest(req(), r, { readDoc: async () => ({ ok: false, status: 404 }), now: fixedNow })
  // The fallback to now() printed a publish date for a database that never published: a dashboard read it as "your
  // edits are live". Null is the fact, and the screen turns it into «لسه ما اتنشرش».
  assert.equal(body(r).publishedAt, null)
})

test('a stored index with no publish time is reported as none, not as now', async () => {
  const r = res()
  await handlePackManifest(req(), r, { readDoc: async () => ({ ok: true, data: { packs: { services: V1 } } }), now: fixedNow })
  assert.equal(body(r).publishedAt, null)
  assert.deepEqual(body(r).packs, { services: V1 })
})

test('the app-update document says whether it was ever published, and carries no invented date', async () => {
  const missing = res()
  await handleAppUpdate(req(), missing, { readDoc: async () => ({ ok: false, status: 404 }), now: fixedNow })
  assert.equal(missing.statusCode, 200)
  assert.equal(body(missing).published, false)
  assert.equal(body(missing).publishedAt, null)
  const published = res()
  await handleAppUpdate(req(), published, { readDoc: async () => ({ ok: true, data: { updateMode: 'mandatory', minSupportedBuild: 400, publishedAt: '2026-12-09T10:00:00.000Z' } }), now: fixedNow })
  assert.equal(body(published).published, true)
  assert.equal(body(published).publishedAt, '2026-12-09T10:00:00.000Z')
  assert.equal(body(published).updateMode, 'mandatory')
  assert.equal(body(published).minSupportedBuild, 400)
})

test('the kill-switch says it was never published instead of stamping the request time', async () => {
  const r = res()
  await handleLiveControl(req(), r, { readDoc: async () => ({ ok: false, status: 404 }), now: fixedNow })
  assert.equal(r.statusCode, 200)
  assert.equal(body(r).published, false)
  assert.equal(body(r).publishedAt, null)
})

test('the manifest is rendered from the index document', async () => {
  const r = res()
  await handlePackManifest(req(), r, { readDoc: async path => { assert.equal(path, PACK_INDEX_PATH); return { ok: true, data: { packs: { services: V1 }, publishedAt: '2026-12-01T00:00:00.000Z' } } }, now: fixedNow })
  assert.equal(r.statusCode, 200)
  assert.deepEqual(body(r).packs, { services: V1 })
  assert.equal(body(r).publishedAt, '2026-12-01T00:00:00.000Z')
})

test('a Firestore failure is a 503, never an empty manifest', async () => {
  const r = res()
  await handlePackManifest(req(), r, { readDoc: async () => ({ ok: false, status: 500 }) })
  assert.equal(r.statusCode, 503)
  assert.equal(r.body.error, 'service_unavailable')
})

test('a pack request is checked before anything is read', async () => {
  let reads = 0
  const readDoc = async () => { reads++; return { ok: false, status: 404 } }
  for (const query of [{ name: 'nope', v: V1 }, { name: 'services', v: 'x' }, { name: 'services' }, {}]) {
    const r = res()
    await handlePack(req(query), r, { readDoc })
    assert.equal(r.statusCode, 400)
  }
  assert.equal(reads, 0)
})

test('a stored pack is served byte for byte, cached forever, and answers 304 when unchanged', async () => {
  const body = JSON.stringify({ schemaVersion: 1, class: 'services', version: V1, publishedAt: '2026-12-07T00:00:00.000Z', rows: [] })
  const readDoc = async path => { assert.equal(path, packDocPath('services', V1)); return { ok: true, data: { version: V1, body } } }
  const first = res()
  await handlePack(req({ name: 'services', v: V1 }), first, { readDoc })
  assert.equal(first.statusCode, 200)
  assert.equal(first.body, body)
  assert.match(first.headers['cache-control'], /immutable/)
  assert.equal(first.headers.etag, etagOf(body))

  const second = res()
  await handlePack(req({ name: 'services', v: V1 }, { 'if-none-match': etagOf(body) }), second, { readDoc })
  assert.equal(second.statusCode, 304)
  assert.equal(second.body, undefined)
})

test('a pack whose stored version disagrees with its URL is not served', async () => {
  const r = res()
  await handlePack(req({ name: 'services', v: V1 }), r, { readDoc: async () => ({ ok: true, data: { version: V2, body: '{}' } }) })
  assert.equal(r.statusCode, 404)
})

test('a pack that was never rendered is a 404, and a read failure is a 503', async () => {
  const missing = res()
  await handlePack(req({ name: 'services', v: V1 }), missing, { readDoc: async () => ({ ok: false, status: 404 }) })
  assert.equal(missing.statusCode, 404)
  const broken = res()
  await handlePack(req({ name: 'services', v: V1 }), broken, { readDoc: async () => ({ ok: false, status: 500 }) })
  assert.equal(broken.statusCode, 503)
})

test('an absent kill-switch document means nothing is withdrawn', async () => {
  const r = res()
  await handleLiveControl(req(), r, { readDoc: async () => ({ ok: false, status: 404 }), now: fixedNow })
  assert.equal(r.statusCode, 200)
  assert.deepEqual(body(r).config.cards, [])
  assert.match(r.headers['cache-control'], /s-maxage=60/)
})

test('a withdrawn section reaches the device through this path', async () => {
  const r = res()
  const doc = { schemaVersion: 1, cards: [{ id: 'services', state: 'hidden' }] }
  await handleLiveControl(req(), r, { readDoc: async () => ({ ok: true, data: doc }), now: fixedNow })
  assert.equal(r.statusCode, 200)
  assert.equal(body(r).config.cards.find(c => c.id === 'services').state, 'hidden')
})

test('an unchanged kill-switch costs a 304', async () => {
  const doc = { schemaVersion: 1, cards: [{ id: 'services', state: 'hidden' }] }
  const first = res()
  await handleLiveControl(req(), first, { readDoc: async () => ({ ok: true, data: doc }), now: fixedNow })
  const second = res()
  await handleLiveControl(req({}, { 'if-none-match': first.headers.etag }), second, { readDoc: async () => ({ ok: true, data: doc }), now: fixedNow })
  assert.equal(second.statusCode, 304)
})

test('rendering is stable: the same content gives the same version, so no device re-downloads', () => {
  const collections = { services: [{ id: 'a', name: 'خدمة' }], transitData: [{ id: 'b', type: 'hub', name: 'محطة' }], intercityData: [] }
  const documents = { appContent: { schemaVersion: 1, items: [] } }
  const one = renderPacks({ collections, documents, now: fixedNow })
  const two = renderPacks({ collections, documents, now: () => '2027-01-01T00:00:00.000Z' })
  assert.deepEqual(one.manifest.packs, two.manifest.packs)
  // Two populated collections, one published document, plus the index; empty collections are omitted.
  assert.equal(one.writes.length, 4)
  assert.equal(Object.keys(one.manifest.packs).length, 3)
  assert.equal('intercityData' in one.manifest.packs, false)
  assert.equal('familyGuides' in one.manifest.packs, false)
})

test('changed content gives a new version, and only for the class that changed', () => {
  const base = { services: [{ id: 'a', name: 'خدمة' }], transitData: [], intercityData: [] }
  const documents = { appContent: { schemaVersion: 1, items: [] } }
  const one = renderPacks({ collections: base, documents, now: fixedNow })
  const two = renderPacks({ collections: { ...base, services: [{ id: 'a', name: 'خدمة محدثة' }] }, documents, now: fixedNow })
  assert.notEqual(one.manifest.packs.services, two.manifest.packs.services)
  assert.equal(one.manifest.packs.transitData, two.manifest.packs.transitData)
  assert.equal(one.manifest.packs.appContent, two.manifest.packs.appContent)
})

test('rows the device would refuse never reach a pack', () => {
  const collections = { services: [{ id: 'a', name: null }, { id: 'b', name: 'خدمة' }], transitData: [{ id: 'c', type: 'plane' }], intercityData: [] }
  const { writes } = renderPacks({ collections, documents: {}, now: fixedNow })
  const services = JSON.parse(writes.find(w => w.path.startsWith('packs/services_')).data.body)
  assert.deepEqual(services.rows.map(r => r.id), ['b'])
  assert.equal(writes.some(w => w.path.startsWith('packs/transitData_')), false, 'a class with zero valid rows is omitted rather than written as an empty pack')
})

test('a class with no published document is simply absent from the manifest', () => {
  const { manifest, writes } = renderPacks({ collections: {}, documents: {}, now: fixedNow })
  assert.equal('appContent' in manifest.packs, false)
  assert.equal('brandReference' in manifest.packs, false)
  // No populated collections and no optional documents: only the index remains.
  assert.equal(writes.length, 1)
  assert.deepEqual(manifest.packs, {})
  assert.equal(writes.at(-1).path, PACK_INDEX_PATH)
})

test('empty or fully rejected collection packs are not written or listed in the manifest', () => {
  const { manifest, writes } = renderPacks({ collections: {
    services: [{ id: 'bad', name: null }],
    transitData: [{ id: 'bad', type: 'plane' }],
    intercityData: [],
  }, documents: {}, now: fixedNow })
  for (const name of ['services', 'transitData', 'intercityData']) {
    assert.equal(name in manifest.packs, false, `${name} must be absent from the manifest`)
    assert.equal(writes.some(write => write.path.startsWith(`packs/${name}_`)), false, `${name} must not get a stored pack document`)
  }
  assert.deepEqual(writes.map(write => write.path), [PACK_INDEX_PATH])
})

test('the pack body carries the envelope the client checks', () => {
  const { version, body } = buildPack('services', [{ id: 'a', name: 'خدمة' }], fixedNow())
  assert.equal(body.schemaVersion, 1)
  assert.equal(body.class, 'services')
  assert.equal(body.version, version)
  assert.equal(body.publishedAt, '2026-12-07T00:00:00.000Z')
  assert.equal(version, packHash(stableJson(body.rows)))
  const doc = buildPackDocument('appContent', { schemaVersion: 1, items: [] }, fixedNow())
  assert.equal(doc.body.class, 'appContent')
  assert.deepEqual(doc.body.document, { schemaVersion: 1, items: [] })
})

test('a verdict fee row with an empty price survives the pack', () => {
  const fees = [{ label: 'الكيروسين (لتر)', price: '', state: 'not_published', verdictText: 'مفيش تعريفة منشورة', source: 'https://www.maspero.eg/x' }]
  const { body, droppedRows } = buildPack('services', [{ id: 'fuel-prices', name: 'أسعار البنزين', fees }], fixedNow())
  assert.equal(droppedRows.length, 0)
  assert.equal(body.rows.length, 1)
  assert.equal(body.rows[0].fees[0].price, '')
})

test('a long note is kept, and a note past the ceiling is refused by name', () => {
  const kept = buildPack('services', [{ id: 'a', name: 'خدمة', note: 'س'.repeat(900) }], fixedNow())
  assert.equal(kept.body.rows.length, 1)
  const { body, droppedRows } = buildPack('services', [{ id: 'b', name: 'خدمة', note: 'س'.repeat(1300) }], fixedNow())
  assert.equal(body.rows.length, 0)
  assert.deepEqual(droppedRows.map(row => [row.id, row.reason]), [['b', 'field:note']])
})

test('a refused row is named in the publish, not just counted', () => {
  const { dropped } = renderPacks({ collections: { services: [{ id: 'bad', name: null }, { id: 'ok', name: 'خدمة' }] }, documents: {}, now: fixedNow })
  assert.deepEqual(dropped.map(row => [row.class, row.id, row.reason]), [['services', 'bad', 'field:name']])
})

test('key order is not content: the same row keeps its version', () => {
  const one = buildPack('services', [{ id: 'a', name: 'خدمة' }], fixedNow())
  const two = buildPack('services', [{ name: 'خدمة', id: 'a' }], fixedNow())
  assert.equal(one.version, two.version)
  const docOne = buildPackDocument('appContent', { schemaVersion: 1, items: [] }, fixedNow())
  const docTwo = buildPackDocument('appContent', { items: [], schemaVersion: 1 }, fixedNow())
  assert.equal(docOne.version, docTwo.version)
})

test('an unreadable kill-switch document falls back to "nothing withdrawn", not to a broken switch', () => {
  const { config } = buildLiveControl({ schemaVersion: 9 }, fixedNow())
  assert.deepEqual(config.cards, [])
})
