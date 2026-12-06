import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex } from '../src/utils/globalSearch.js'

// D3: the index makes one record per service × office and the row rendered the title alone, so «سجل مدني»
// returned nine pixel-identical rows for the same building, each opening a different service. A row now
// carries the name of what it opens: the service for an office row, the mode for a station row.
const records = buildGlobalSearchIndex({})

test('every office row names the service it handles', () => {
  const offices = records.filter(r => r.group === 'offices')
  assert.ok(offices.length > 1000, `office rows: ${offices.length}`)
  assert.deepEqual(offices.filter(r => !String(r.subtitle || '').trim()).map(r => r.id), [])
  // the subtitle is the service's own name, derived from the same index the service row comes from
  const svcName = new Map(records.filter(r => r.group === 'services').map(r => [r.id.slice('svc:'.length), r.title]))
  assert.deepEqual(offices.filter(r => svcName.get(r.id.split(':')[1]) !== r.subtitle).map(r => r.id), [])
  // one building, several services: the rows must differ by what they open
  const samePlace = offices.filter(r => r.title === 'سجل مدني الساحل')
  assert.ok(samePlace.length > 1, `rows for سجل مدني الساحل: ${samePlace.length}`)
  assert.equal(new Set(samePlace.map(r => r.subtitle)).size, samePlace.length)
})

test('every station row names its mode', () => {
  for (const [prefix, re] of [['metro:', /مترو/], ['trainstation:', /قطار/], ['brt:', /BRT/]]) {
    const rows = records.filter(r => r.id.startsWith(prefix))
    assert.ok(rows.length > 0, prefix)
    assert.deepEqual(rows.filter(r => !re.test(r.title + ' ' + (r.subtitle || ''))).map(r => r.title), [])
  }
  for (const group of ['lrt', 'monorail']) {
    const rows = records.filter(r => r.group === group)
    assert.ok(rows.length > 0, group)
    assert.deepEqual(rows.filter(r => !/LRT|مونوريل|القطار/.test(r.title + ' ' + (r.subtitle || ''))).map(r => r.title), [])
  }
})

test('a station subtitle adds the line or the network, it does not repeat the title', () => {
  const metro = records.filter(r => r.id.startsWith('metro:'))
  assert.deepEqual(metro.filter(r => !/الخط \d/.test(r.subtitle || '')).map(r => r.title), [])
  assert.deepEqual(records.filter(r => r.group === 'monorail' && !/مونوريل/.test(r.subtitle || '')).map(r => r.title), [])
})
