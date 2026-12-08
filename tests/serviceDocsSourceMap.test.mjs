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

test('the bundled module is the map, byte for byte', async () => {
  const mod = (await import('../src/data/serviceSourceMap.js')).default
  assert.deepEqual(mod, map, 'serviceSourceMap.js drifted from serviceSourceMap.json - run npm run seo')
})

// dg-5dc26a2a: the official page the app links to is not there any more. Read in the browser on 2026-12-09 it
// answers 404 Not Found with no service content at all, so there is no document list to record - and the card
// must not go on saying the page carries the papers.
test('the debt-settlement page is marked gone, and the card does not claim it carries papers', () => {
  const entry = MAP['dg-5dc26a2a']
  assert.equal(entry.pageGone, true)
  assert.equal(entry.page.readDate, '2026-12-09')
  assert.deepEqual(entry.kept, [])
  const row = BUILTIN.find(r => r.id === 'dg-5dc26a2a')
  assert.deepEqual(row.docs, [])
  assert.ok(!row.online.includes('فيها الأوراق'), 'the card still claims the page carries the papers')
  assert.match(row.online, /404/)
})

// These six pages were read in the browser on 2026-12-09. What the «المستندات المطلوبة» section prints is the
// paper list; the conditions, steps and prose around it are not papers and do not belong in «الورق المطلوب».
// dg-446c7c53 carries one row because its page answers «لا يوجد» - the row holds that answer, not a list.
const PAGE_LISTS = { 'dg-7551f8c9': 10, 'dg-e315192c': 5, 'dg-0aa92537': 3, 'dg-d586f7cd': 2, 'dg-33434c39': 2, 'dg-446c7c53': 1 }

test('the recorded papers are the page section, not the conditions and prose around it', () => {
  for (const [id, n] of Object.entries(PAGE_LISTS)) {
    const row = BUILTIN.find(r => r.id === id)
    assert.equal(docsOf(row).length, n, id + ': the paper list does not match the page')
    assert.equal(MAP[id].kept.length, n, id + ': the map does not match the list')
    assert.equal(MAP[id].page.readDate, '2026-12-09', id + ': the read date is not in the field')
  }
})

// The guard for this class of bug: a service that carries papers must never print the sentence that speaks for
// the authority and says it published none.
test('no service with a paper list is told the authority published none', async () => {
  const { docsNotice } = await import('../src/utils/servicePapers.js')
  for (const row of BUILTIN) {
    if (!docsOf(row).length) continue
    assert.equal(docsNotice(row, null), null, row.id + ': a service with papers still prints the no-list sentence')
  }
})

test('the gone page keeps its read date in the field and claims nothing', () => {
  const entry = MAP['dg-5dc26a2a']
  assert.equal(entry.pageGone, true)
  assert.equal(entry.page.readDate, '2026-12-09')
  assert.deepEqual(entry.kept, [])
  const row = BUILTIN.find(r => r.id === 'dg-5dc26a2a')
  assert.deepEqual(row.docs, [])
  assert.ok(!row.online.includes('فيها الأوراق'), 'the card still claims the page carries the papers')
})
