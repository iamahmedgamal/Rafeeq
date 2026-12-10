// الوعد المعلن: تعديل من الداشبورد يوصل للمستخدم من غير تحديث للتطبيق. الواقع كان: الكاش المحلي بيرجّع نفسه
// من غير أي سؤال شبكة لمدة يوم كامل (REF_TTL_MS.services = 24 ساعة)، والـmanifest نفسه مش بيتسأل غير مرة كل يوم
// (MANIFEST_TTL_MS). النتيجة إن تعديل سعر البنزين النهاردة كان ممكن يظهر بكرة. الاختبار ده بيحرس إن النسخة
// بتتسأل حتى مع كاش طازة، وإن السؤال الرخيص هو اللي بيقرر: نسخة زي ما هي = صفر تنزيل، نسخة مختلفة = تنزيل واحد.
import test from 'node:test'
import assert from 'node:assert/strict'

const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
const C = await import('../src/utils/refCache.js')
const { MANIFEST_TTL_MS, manifestFresh } = await import('../src/utils/packManifest.js')
const { MANIFEST_CACHE_SECONDS } = await import('../server/_packs.js')

const snapOf = rows => ({ empty: !rows.length, docs: rows.map(r => ({ id: r.id, data: () => { const { id, ...rest } = r; return rest } })) })
const reset = () => { mem.clear(); C.__resetRefCacheForTests() }

test('the manifest is asked every five minutes, and the server caches it for the same five', () => {
  assert.equal(MANIFEST_TTL_MS, 5 * 60e3, 'a day was the bug')
  assert.ok(MANIFEST_TTL_MS >= MANIFEST_CACHE_SECONDS * 1000, 'asking faster than the edge cache only adds requests')
  assert.equal(manifestFresh(1000, 1000 + 4 * 60e3), true)
  assert.equal(manifestFresh(1000, 1000 + 6 * 60e3), false)
})

test('a fresh cache still asks which version is current, and pays nothing when it did not change', async () => {
  reset(); let reads = 0
  C.__setPackVersionLoaderForTests(async () => 'aaaaaaaaaaaaaaaa')
  const fetcher = async () => { reads++; return { ...snapOf([{ id: 'a', v: 1 }]), version: 'aaaaaaaaaaaaaaaa' } }
  await C.loadRefCollection('services', { fetcher })
  const again = await C.loadRefCollection('services', { fetcher })
  assert.equal(again[0].v, 1)
  assert.equal(reads, 1, 'the second load downloaded nothing')
})

test('a new version is downloaded once, and the copy records which version it holds', async () => {
  reset(); let reads = 0; let version = 'aaaaaaaaaaaaaaaa'; let t = 1000
  const now = () => t
  C.__setPackVersionLoaderForTests(async () => version)
  const fetcher = async () => { reads++; return { ...snapOf([{ id: 'a', v: reads }]), version } }
  await C.loadRefCollection('services', { fetcher, now })
  assert.equal(C.readRefCache('services', now()).v, 'aaaaaaaaaaaaaaaa')
  version = 'bbbbbbbbbbbbbbbb'; t += 60e3
  const fresh = await C.loadRefCollection('services', { fetcher, now })
  assert.equal(reads, 2, 'the changed version was fetched')
  assert.equal(fresh[0].v, 2)
  assert.equal(C.readRefCache('services', now()).v, 'bbbbbbbbbbbbbbbb', 'and the cache moved to the new version')
})

test('offline: no answer about the version keeps the copy on the device and reads nothing', async () => {
  reset(); let reads = 0
  C.__setPackVersionLoaderForTests(async () => null)
  const fetcher = async () => { reads++; return { ...snapOf([{ id: 'a', v: 1 }]), version: 'aaaaaaaaaaaaaaaa' } }
  await C.loadRefCollection('services', { fetcher })
  const offline = await C.loadRefCollection('services', { fetcher })
  assert.equal(offline[0].v, 1)
  assert.equal(reads, 1, 'a failed version check is not a reason to read Firestore')
})

test('a copy written before this change carries no version, so it is replaced once', async () => {
  reset(); let reads = 0
  C.__setPackVersionLoaderForTests(async () => 'cccccccccccccccc')
  mem.set('rfq_refcache_v1:services', JSON.stringify({ at: Date.now(), docs: [{ id: 'old' }] }))
  const fetcher = async () => { reads++; return { ...snapOf([{ id: 'new' }]), version: 'cccccccccccccccc' } }
  const docs = await C.loadRefCollection('services', { fetcher })
  assert.equal(reads, 1)
  assert.equal(docs[0].id, 'new')
  assert.equal(C.readRefCache('services').v, 'cccccccccccccccc')
})
