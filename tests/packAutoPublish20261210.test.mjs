// الوعد: تعديل من الداشبورد يوصل للمستخدم في دقايق. فحص النسخة على الجهاز مبيعملش حاجة لو المانيفست نفسه مبيتغيرش،
// وده اللي الاختبار ده بيحرسه: كل حفظ إداري بيطلب نشر، النشر بياخد الأقسام اللي اتغيرت بس، والنشر اللي مالوش تغيير
// بيكتب صفر حاجة عشان الأجهزة ما تنزّلش باكدج هي عندها أصلًا. والتجميع خمس دقايق لأن كل نشر بيكلّف قراءة قسم كامل.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPackPublishQueue, packClassOf, flushOnHide, PACK_PUBLISH_WINDOW_MS } from '../src/admin/packPublishQueue.js'
import { renderPacks, packScope, mergePublishedPacks, samePacks, publishPlan, PACK_COLLECTIONS } from '../server/_packs.js'

const now = () => '2026-12-10T12:00:00.000Z'
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('a save that names one class publishes that class only', () => {
  const { manifest, writes } = renderPacks({ documents: { appContent: { items: [{ id: 'a' }] }, brandReference: { rows: [] } }, now, only: ['appContent'] })
  assert.deepEqual(Object.keys(manifest.packs), ['appContent'])
  assert.equal(writes.filter(write => write.path.startsWith('packs/')).length, 1)
  assert.ok(writes.every(write => !write.path.startsWith('packs/brandReference')))
  const full = renderPacks({ documents: { appContent: { items: [] }, brandReference: { rows: [] } }, now })
  assert.deepEqual(Object.keys(full.manifest.packs).sort(), ['appContent', 'brandReference'])
})

test('the classes a publish did not read keep the version they already had', () => {
  const stored = { services: 'a1b2c3d4e5f60718', transitData: 'ffff0000aaaa1111' }
  assert.deepEqual(mergePublishedPacks(stored, { services: 'c1c2c3c4c5c6c7c8' }, ['services']), { services: 'c1c2c3c4c5c6c7c8', transitData: 'ffff0000aaaa1111' })
  assert.deepEqual(mergePublishedPacks(stored, {}, ['services']), { transitData: 'ffff0000aaaa1111' })
  assert.deepEqual(mergePublishedPacks(stored, { services: 'a1b2c3d4e5f60718' }, null), { services: 'a1b2c3d4e5f60718' })
})

test('a publish whose merged manifest is the stored one changes nothing', () => {
  const stored = { services: 'a1b2c3d4e5f60718' }
  assert.equal(publishPlan({ storedPacks: stored, rendered: { services: 'a1b2c3d4e5f60718' }, scope: ['services'] }).changed, false)
  assert.equal(publishPlan({ storedPacks: stored, rendered: { services: 'b1b2b3b4b5b6b7b8' }, scope: ['services'] }).changed, true)
  assert.equal(publishPlan({ storedPacks: {}, rendered: {}, scope: null }).changed, false)
  assert.equal(samePacks({ a: '1' }, { a: '1' }), true)
  assert.equal(samePacks({ a: '1' }, { a: '1', b: '2' }), false)
  assert.equal(samePacks(null, {}), true)
})

test('the scope is exactly the classes the caller named', () => {
  assert.equal(packScope(undefined), null)
  assert.equal(packScope([]), null)
  assert.deepEqual(packScope(['services']), ['services'])
  assert.deepEqual(packScope(['services', 'services', 'appContent']), ['services', 'appContent'])
  assert.equal(packScope(['products']), null)
  for (const name of PACK_COLLECTIONS) assert.deepEqual(packScope([name]), [name])
})

test('the handler writes nothing when nothing changed, and reads only the classes it was asked about', () => {
  const server = source('server/_packs.js')
  assert.match(server, /if \(!plan\.changed\)/)
  assert.match(server, /unchanged: true, manifest: kept, written: 0/)
  assert.ok(server.indexOf('if (!plan.changed)') < server.indexOf('for (const write of writes)'), 'the unchanged return comes before any write')
  assert.match(server, /const collectionScope = PACK_COLLECTIONS\.filter\(name => !scope \|\| scope\.includes\(name\)\)/)
  assert.match(server, /for \(const name of collectionScope\) counts\[name\] = await access\.countCollection\(name\)/)
  assert.match(server, /indexWrite\.data = \{ schemaVersion: 1, publishedAt: manifest\.publishedAt, packs: manifest\.packs \}/)
  assert.match(server, /if \(Array\.isArray\(requested\) && requested\.length && !scope\) return res\.status\(400\)/)
})

test('every admin save that changes a pack class asks the server to republish it', () => {
  const wired = [
    ['src/admin/AdminServices.jsx', /afterRefChange\('services'\)/g, 2],
    ['src/admin/AdminFamilyGuides.jsx', /afterRefChange\('familyGuides'\)/g, 2],
    ['src/admin/AdminTransitRecords.jsx', /afterRefChange\(collectionName\)/g, 2],
    ['src/admin/TransportHistory.jsx', /afterRefChange\(collectionName\)/g, 1],
    ['src/AdminPrices.jsx', /afterRefChange\('services'\)/g, 1],
    ['src/AdminRadar.jsx', /afterRefChange\('services'\)/g, 2],
    ['src/admin/AdminAppContent.jsx', /afterRefChange\('appContent'\)/g, 1],
    ['src/admin/AdminBrandReference.jsx', /afterRefChange\('brandReference'\)/g, 1]
  ]
  for (const [file, pattern, count] of wired) {
    const text = source(file)
    assert.equal((text.match(pattern) || []).length, count, file + ' calls the trigger')
    assert.match(text, /from '\.\.?\/(admin\/)?packAutoPublish'/, file + ' imports the trigger')
  }
  for (const file of ['src/admin/AdminServices.jsx', 'src/admin/AdminFamilyGuides.jsx', 'src/admin/AdminTransitRecords.jsx', 'src/admin/TransportHistory.jsx', 'src/AdminPrices.jsx']) {
    assert.equal(/invalidateRefCache\(/.test(source(file)), false, file + ' no longer invalidates without publishing')
  }
  const auto = source('src/admin/packAutoPublish.js')
  assert.match(auto, /action: 'publish_packs', only: classes/)
  assert.match(auto, /flushOnHide\(queue\)/, 'leaving the page publishes what is waiting')
})

test('the window is five minutes, so a session of edits costs a handful of publishes', () => {
  assert.equal(PACK_PUBLISH_WINDOW_MS, 5 * 60e3)
})

test('saves that land together collapse into one publish, and a failed publish is queued again', async () => {
  const sent = []
  const queue = createPackPublishQueue({
    send: classes => { sent.push(classes); return classes.includes('transitData') ? { ok: false, error: 'unavailable' } : { ok: true } },
    gapMs: 5
  })
  assert.equal(queue.queue('services'), true)
  assert.equal(queue.queue('transitData'), true)
  assert.equal(queue.queue('services'), true)
  assert.deepEqual(queue.pending().sort(), ['services', 'transitData'])
  assert.equal(sent.length, 0, 'nothing is sent before the window closes')
  queue.flush()
  assert.deepEqual(sent, [['services', 'transitData']])
  await tick()
  // the answer covers the whole request, so a failed publish puts every class it carried back on the queue
  assert.deepEqual(queue.pending(), ['services', 'transitData'], 'a failed publish goes back on the queue')
  assert.equal(packClassOf('products'), null)
  assert.equal(packClassOf('services'), 'services')
  assert.equal(queue.queue('products'), false)
  queue.queue('services')
  queue.flush()
  assert.deepEqual(sent[1], ['services', 'transitData'], 'the next save retries what failed')
})

test('a publish that throws never reaches the save that asked for it', async () => {
  const sent = []
  const queue = createPackPublishQueue({ send: classes => { sent.push(classes); throw new Error('server down') }, gapMs: 5 })
  queue.queue('services')
  assert.doesNotThrow(() => queue.flush())
  await tick()
  assert.deepEqual(queue.pending(), ['services'])
  queue.flush()
  assert.equal(sent.length, 2)
})

test('the queue waits its window instead of sending on every save', async () => {
  const sent = []
  const queue = createPackPublishQueue({ send: classes => { sent.push(classes); return { ok: true } }, gapMs: 10 })
  queue.queue('services')
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.deepEqual(sent, [['services']])
  queue.queue('familyGuides')
  queue.queue('intercityData')
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.deepEqual(sent, [['services'], ['familyGuides', 'intercityData']])
})

test('leaving the page publishes what is waiting, and a tab that stays visible does not', () => {
  const sent = []
  const queue = createPackPublishQueue({ send: classes => { sent.push(classes); return { ok: true } }, gapMs: 60e3 })
  const listeners = {}
  const doc = { visibilityState: 'visible', addEventListener: (type, fn) => { listeners['doc:' + type] = fn }, removeEventListener: type => { delete listeners['doc:' + type] } }
  const win = { addEventListener: (type, fn) => { listeners['win:' + type] = fn }, removeEventListener: type => { delete listeners['win:' + type] } }
  const off = flushOnHide(queue, { doc, win })
  queue.queue('services')
  listeners['doc:visibilitychange']()
  assert.equal(sent.length, 0, 'a tab that is still visible keeps its window')
  doc.visibilityState = 'hidden'
  listeners['doc:visibilitychange']()
  assert.deepEqual(sent, [['services']])
  queue.queue('familyGuides')
  listeners['win:pagehide']()
  assert.deepEqual(sent, [['services'], ['familyGuides']])
  off()
  assert.deepEqual(Object.keys(listeners), [], 'nothing stays attached after cleanup')
})

test('a publish with no change reads as such on the screen, not as an empty publish', async () => {
  const { publishResultText } = await import('../src/admin/packPublishText.js')
  assert.match(publishResultText({ unchanged: true, manifest: { packs: { services: 'a'.repeat(32) } } }), /مفيش تغيير في المحتوى/)
  assert.match(publishResultText({ manifest: { packs: { services: 'a'.repeat(32) } } }), /اتنشر 1 باكدج/)
})
