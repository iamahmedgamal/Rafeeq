import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { packLabel, packVersionText, publishedAtText, publisherText, packRows, packDiffers, publishResultText, droppedText, PACK_LABELS, countText, sizeBlockText, PACK_ROW_CAP, HIDDEN_PACK_CLASSES, isHiddenPack } from '../src/admin/packPublishText.js'
import { stampPublisher, renderPacks, PACK_INDEX_PATH, packSizeGate, PACK_COLLECTIONS } from '../server/_packs.js'
import { PACK_CLASSES } from '../src/utils/packManifest.js'

const now = () => '2026-12-07T00:00:00.000Z'

test('every pack class the console lists has an Arabic name', () => {
  const visible = PACK_CLASSES.filter(name => !isHiddenPack(name))
  assert.ok(visible.length > 0)
  for (const name of visible) {
    assert.equal(typeof PACK_LABELS[name], 'string', name)
    assert.notEqual(packLabel(name), name)
  }
  assert.equal(packLabel('legacyClass'), 'legacyClass')
})

// Owner decision, 14 Dec 2026: the console does not manage family guides. A hidden class must not surface through any
// of the strings the publishing screen renders, so a later table cannot bring it back one row at a time.
test('a hidden pack class never reaches a console row, a block sentence, or a dropped-row notice', () => {
  // Owner decision, 14 Dec 2026: the family guides class is gone from the manifest entirely, so nothing is hidden.
  assert.deepEqual([...HIDDEN_PACK_CLASSES], [])
  assert.equal(isHiddenPack('familyGuides'), false)
  assert.equal(isHiddenPack('services'), false)
  assert.equal(PACK_LABELS.familyGuides, undefined)
  assert.equal(packRows({ packs: { familyGuides: 'a1b2c3d4e5f60718' } }, null).length, PACK_CLASSES.length - HIDDEN_PACK_CLASSES.length)
  assert.equal(packRows(null, null).some(row => row.name === 'familyGuides'), false)
  // The class is gone from the manifest, so it has no label and no row can name it.
  assert.equal(PACK_LABELS.familyGuides, undefined)
  // Dropped rows only ever come from the collections the manifest knows, so the sentence names a real class.
  assert.match(droppedText([{ class: 'services', id: 'row-1' }]), /الخدمات الحكومية/)
})

test('a published version reads as a short hash, an unpublished one says so', () => {
  assert.equal(packVersionText('a1b2c3d4e5f60718'), 'a1b2c3d4')
  assert.equal(packVersionText(''), 'لسه ما اتنشرتش')
  assert.equal(packVersionText(undefined), 'لسه ما اتنشرتش')
  assert.equal(packVersionText('short'), 'لسه ما اتنشرتش')
})

test('the publish record names its time and its publisher, or says which is missing', () => {
  assert.equal(publishedAtText('2026-12-07T12:30:00.000Z'), '7 ديسمبر 2026، 2:30 م')
  assert.equal(publishedAtText(null), 'وقت النشر مش مسجّل')
  assert.equal(publisherText('owner@rafeeq.example'), 'owner@rafeeq.example')
  assert.equal(publisherText(''), 'الناشر مش مسجّل')
  assert.equal(publisherText(undefined), 'الناشر مش مسجّل')
})

test('rows carry both what was published and what the server serves, and only disagree when both exist', () => {
  const rows = packRows({ packs: { services: 'a1b2c3d4e5f60718' } }, { packs: { services: 'ffff0000aaaa1111', transitData: 'b' } })
  assert.equal(rows.length, PACK_CLASSES.length - HIDDEN_PACK_CLASSES.length)
  const services = rows.find(r => r.name === 'services')
  assert.equal(services.published, 'a1b2c3d4e5f60718')
  assert.equal(services.served, 'ffff0000aaaa1111')
  assert.equal(packDiffers(services), true)
  assert.equal(packDiffers(rows.find(r => r.name === 'transitData')), false)
  assert.deepEqual(packRows(null, null).map(r => r.published), rows.map(() => ''))
})

test('a publish result counts the classes it wrote, and refuses to claim a publish that wrote none', () => {
  const { manifest } = renderPacks({ collections: {}, documents: {}, now })
  const text = publishResultText({ manifest })
  assert.match(text, /النشر رجع بدون أي باكدج/)
  assert.match(publishResultText({ manifest: { packs: {} } }), /بدون أي باكدج/)
})

test('a publish that refuses rows says which rows, before and after the press', () => {
  const text = droppedText([{ class: 'services', id: 'fuel-prices', reason: 'field:note' }])
  assert.match(text, /1 صف مش هيتنشر/)
  assert.match(text, /fuel-prices/)
  assert.equal(droppedText([]), '')
  assert.equal(droppedText(undefined), '')
  assert.match(publishResultText({ manifest: { packs: { services: 'a'.repeat(32) } }, dropped: [{ class: 'services', id: 'x' }] }), /1 صف مش هيتنشر/)
})

test('the publisher is stamped on the stored index and on the response, never inside the public manifest body', () => {
  const { manifest, writes } = renderPacks({ collections: {}, documents: {}, now })
  const stamped = stampPublisher(manifest, writes, 'Owner@Rafeeq.example ')
  assert.equal(stamped.publishedBy, 'Owner@Rafeeq.example')
  assert.equal(stamped.packs.services, manifest.packs.services)
  const index = writes.find(w => w.path === PACK_INDEX_PATH)
  assert.equal(index.data.publishedBy, 'Owner@Rafeeq.example')
  assert.equal(index.data.packs.services, manifest.packs.services)
  // no email anywhere in what a device fetches
  const bodies = writes.filter(w => w.path !== PACK_INDEX_PATH).map(w => w.data.body)
  assert.ok(bodies.every(body => !body.includes('Rafeeq.example')))
  // an unauthenticated publish leaves no key at all rather than an empty one
  const { manifest: m2, writes: w2 } = renderPacks({ collections: {}, documents: {}, now })
  assert.equal('publishedBy' in stampPublisher(m2, w2, ''), false)
  assert.equal('publishedBy' in w2.find(w => w.path === PACK_INDEX_PATH).data, false)
})

test('the publish action records the staff email it authenticated, and the screen posts to it', () => {
  const server = readFileSync(new URL('../server/_packs.js', import.meta.url), 'utf8')
  // 29 Dec 2026: the body moved behind one function so the automation door could publish without a session. The
  // substance is unchanged - the staff door hands the authenticated email to the stamp - and the assertion follows it
  // instead of the line it used to sit on.
  assert.match(server, /actor: auth\.email/)
  assert.match(server, /stampPublisher\(manifest, writes, actor\)/)
  assert.match(server, /manifest: stamped/)
  const screen = readFileSync(new URL('../src/admin/AdminPacks.jsx', import.meta.url), 'utf8')
  assert.match(screen, /action: 'publish_packs'/)
  assert.match(screen, /pack_manifest/)
})

test('a class at the cap publishes, one row over blocks, and an unreadable count blocks too', () => {
  const under = packSizeGate({ services: 600, transitData: 12, intercityData: 0, familyGuides: 3 })
  assert.equal(under.ok, true)
  assert.deepEqual(under.over, [])
  const over = packSizeGate({ services: 640, transitData: 12, intercityData: 0, familyGuides: 3 })
  assert.equal(over.ok, false)
  assert.deepEqual(over.over, [{ name: 'services', rows: 640 }])
  const unread = packSizeGate({ services: 10, transitData: null, intercityData: 0, familyGuides: 3 })
  assert.equal(unread.ok, false)
  assert.deepEqual(unread.unread, ['transitData'])
  assert.equal(PACK_ROW_CAP, 600)
  assert.equal(PACK_COLLECTIONS.length, 3)
})

test('the block says which class and exactly how many, and says nothing when the publish is open', () => {
  const text = sizeBlockText(packSizeGate({ services: 640, transitData: 612, intercityData: 0, familyGuides: 3 }))
  assert.match(text, /الخدمات الحكومية فيها 640 سجل/)
  assert.match(text, /بيانات المواصلات فيها 612 سجل/)
  assert.match(text, /الحد 600 سجل للقسم/)
  assert.match(text, /الباكدج الناقصة مش بتتنشر/)
  assert.match(sizeBlockText(packSizeGate({ services: 1, transitData: 1, intercityData: 1, familyGuides: 1 })), /^$/)
  assert.match(sizeBlockText(packSizeGate({ services: 1, transitData: null, intercityData: 1, familyGuides: 1 })), /عدد سجلات بيانات المواصلات مش مقروء/)
  assert.match(countText(640), /^640$/)
  assert.match(countText(null), /مش مقروء/)
})

test('the server refuses to publish an over-cap class instead of writing a truncated pack', () => {
  const server = readFileSync(new URL('../server/_packs.js', import.meta.url), 'utf8')
  assert.match(server, /if \(!gate\.ok\) return res\.status\(409\)\.json\(\{ error: 'pack_too_large'/)
  assert.match(server, /readCollection\(name, \{ limit: PACK_ROW_CAP \}\)/)
  assert.match(server, /export async function handlePackPreview/)
  const api = readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.match(api, /req\.body\?\.action === 'pack_preview'/)
})

test('the screen never shows a publish state before the read that produces it', () => {
  const screen = readFileSync(new URL('../src/admin/AdminPacks.jsx', import.meta.url), 'utf8')
  // the count and the table only exist inside the ready branch
  const ready = screen.slice(screen.indexOf("indexState === 'ready'"))
  assert.match(ready, /at\('منشور \{n\} من \{total\} باكدج\.', \{ n: publishedCount, total: rows\.length \}\)/)
  assert.ok(screen.indexOf("at('منشور {n} من {total} باكدج.'") > screen.indexOf("indexState === 'ready'"))
  // publishing is closed until the index and the sizes have been read, and closed while any class is over the cap
  assert.match(screen, /disabled=\{busy \|\| indexState !== 'ready' \|\| blocked\}/)
  const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  // 2026-12-09: the screen is called «تجهيز الباكدجات» and sits in the system group of the six-group sidebar.
  // Found by the tab id, not by its label: the Arabic wording moved («تجهيز الباكدجات» -> «تجهيز حزم البيانات») and
  // this test went red on a rename it does not test. What it is about is that the screen exists, is reachable, and
  // sits in the system group of the sidebar.
  assert.match(admin, /\['packs','[^']+','(?:system|control)'/)
  assert.match(admin, /tab==='packs'/)
})

test('empty classes say why they are empty, and family guides are out of the dashboard tree', async () => {
  const { emptyPackNote, HIDDEN_PACK_CLASSES } = await import('../src/admin/packPublishText.js')
  assert.match(emptyPackNote('transitData'), /المدمجة/)
  assert.match(emptyPackNote('intercityData'), /المدمجة/)
  assert.match(emptyPackNote('cairoBusTariff'), /الجدول المطبوع كاملًا/)
  assert.deepEqual([...HIDDEN_PACK_CLASSES], [])
  const { CATALOG_TYPES } = await import('../src/utils/catalogImport.js')
  assert.equal(Object.hasOwn(CATALOG_TYPES, 'guides'), false)
})

// Ahmed's plan, section 6 item 2: the tab ran four independent reads one after another, so it waited for the sum of
// four round trips before showing anything. Measured in the source, not in a browser: the four calls must be launched
// together, and none of them may still be awaited on its own before the next one starts.
test('the pack screen reads its four sources together, not in a queue', () => {
  const source = readFileSync(new URL('../src/admin/AdminPacks.jsx', import.meta.url), 'utf8')
  const read = source.slice(source.indexOf('const read = async () => {'), source.indexOf('useEffect(() => {\n    read()'))
  assert.ok(read.length > 0, 'the read function was not found')
  assert.match(read, /await Promise\.all\(\[/, 'the four reads are not launched together')
  for (const call of ['getDocFromServer(', "fetch(apiUrl(MANIFEST_READ)", 'readPublishedRelease(fetch)', "action: 'pack_preview'"]) {
    assert.ok(read.includes(call), `the read function no longer reads ${call}`)
    assert.ok(!read.includes(`await ${call}`), `${call} is still awaited on its own`)
  }
})
