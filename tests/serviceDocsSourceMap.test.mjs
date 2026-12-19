import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {BUILTIN} from '../src/data/services.js'

// The sources map: every document line the app may show, with the page that prints it. It is the only place a
// per-line source can live today - a service record carries one page, not one per line - so this file keeps the
// map honest and names exactly which services have been moved onto it.
const map = JSON.parse(fs.readFileSync(new URL('../src/data/serviceSourceMap.json', import.meta.url), 'utf8'))
const MAP = map.services
const docsOf = row => (row.docs || []).map(d => (d && typeof d === 'object' ? String(d.text || '') : String(d)))
const keptOf = id => MAP[id].kept.slice().sort((a, b) => a.n - b.n).map(k => k.text)
// A service the map settles without lines - numbers published with no document list, or no published page at all -
// keeps the lines it has on screen, by decision, and the map carries the reason for it.
const onMap = id => {
  const row = BUILTIN.find(r => r.id === id)
  if (!row) return false
  const kept = keptOf(id), docs = docsOf(row)
  return kept.length > 0 && kept.length === docs.length && kept.every(t => docs.includes(t))
}
const reconciled = id => Boolean(MAP[id].screenKept) || onMap(id)

test('every mapped line names the page that prints it, and the page carries a read date', () => {
  for (const [id, entry] of Object.entries(MAP)) {
    assert.ok(entry.page && /^https:\/\//.test(String(entry.page.url)), id + ': no https page')
    // A numbers-only or no-page service may carry no title; a service with lines to show must name its page.
    if (entry.kept.length) assert.ok(String(entry.page.title || '').trim(), id + ': the page has no title')
    assert.match(String(entry.page.readDate || ''), /^\d{4}-\d{2}-\d{2}$/, id + ': the page has no read date')
    for (const line of entry.kept) {
      assert.ok(String(line.text || '').trim(), id + ' line ' + line.n + ': empty text')
      assert.ok(Array.isArray(line.sources) && line.sources.length, id + ' line ' + line.n + ': no source')
      for (const src of line.sources) {
        assert.match(String(src.url || ''), /^https?:\/\//, id + ' line ' + line.n + ': source is not a URL')
        assert.ok(String(src.title || '').trim(), id + ' line ' + line.n + ': source has no title')
      }
    }
    for (const row of entry.removed) assert.ok(String(row.reason || '').trim(), id + ': a removed line carries no reason')
  }
})

test('a reconciled service shows only mapped lines, and none of the lines the map removed', () => {
  const done = Object.keys(MAP).filter(onMap)
  assert.ok(done.length > 0, 'no service is reconciled with the map')
  for (const id of done) {
    const row = BUILTIN.find(r => r.id === id)
    const kept = new Set(keptOf(id))
    for (const line of docsOf(row)) assert.ok(kept.has(line), id + ': a line is on screen that the map does not carry: ' + line)
    const removed = new Set(MAP[id].removed.map(r => r.text))
    for (const line of docsOf(row)) assert.ok(!removed.has(line), id + ': a line the map removed is still on screen: ' + line)
  }
})

// The services still to be moved onto the map. The list may only shrink: moving a service onto the map means its
// document lines all come from the map, and the count below is the acknowledgement that it happened.
test('the services still waiting for the map are the ones listed, and the list only shrinks', () => {
  const waiting = Object.keys(MAP).filter(id => !reconciled(id)).sort()
  assert.equal(waiting.length, 0, 'the number of services waiting for the map changed: ' + waiting.join(', '))
  assert.deepEqual(waiting, [])
})

// The rule the map exists for, checked from the catalogue side: every service that shows a document line must have a
// map entry, and that entry must carry exactly the lines the service shows. Removing a service's entry - not just a
// line inside it - fails here, which is the regression the line-level checks above cannot see.
test('every service that shows document lines has a map entry that covers them', () => {
  const missing = [], uncovered = []
  for (const row of BUILTIN) {
    const docs = docsOf(row)
    if (!docs.length) continue
    const entry = MAP[row.id]
    if (!entry) { missing.push(row.id); continue }
    if (entry.screenKept) continue
    const kept = keptOf(row.id)
    if (kept.length !== docs.length || !kept.every(t => docs.includes(t))) uncovered.push(row.id)
  }
  assert.deepEqual(missing, [], 'a service shows lines but has no entry in the map: ' + missing.join(', '))
  assert.deepEqual(uncovered, [], 'the map does not carry exactly the lines the service shows: ' + uncovered.join(', '))
})

test('the bundled module is the map, byte for byte', async () => {
  const mod = (await import('../src/data/serviceSourceMap.js')).default
  assert.deepEqual(mod, map, 'serviceSourceMap.js drifted from serviceSourceMap.json - run npm run seo')
})

// 9 Dec: the debt-settlement page answers 404 with no service content at all, so the row left the catalogue
// (a page that does not open is not a service). What the map read that day stays in the map, and a reader who
// follows an old link lands on the services index instead of a dead end.
test('the debt-settlement page left the catalogue, and its old address still answers', async () => {
  assert.equal(BUILTIN.find(r => r.id === 'dg-5dc26a2a'), undefined, 'the 404 page is still in the catalogue')
  assert.equal(MAP['dg-5dc26a2a'].pageGone, true)
  assert.equal(MAP['dg-5dc26a2a'].page.readDate, '2026-12-09')
  const { REMOVED_SERVICES } = await import('../src/data/servicesRemoved.js')
  const record = REMOVED_SERVICES.find(r => r.id === 'dg-5dc26a2a')
  assert.ok(record, 'the removal record does not name the page')
  assert.equal(record.redirectTo, '/services', 'a page that merged nothing still says where a reader goes')
  assert.match(record.why, /404/, 'the record does not say why the page left')
})
