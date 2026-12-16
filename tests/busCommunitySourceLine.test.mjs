import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PUBLIC_BUSES } from '../src/data/transit.js'

const parts = readFileSync(new URL('../src/components/BusRowParts.jsx', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const LINE = 'مصدر مجتمعي غير رسمي — اتأكد من التشغيل قبل ما تتحرك'

test('a community row says where it comes from, in the same words everywhere', () => {
  assert.equal(parts.split(LINE).length - 1, 1, 'the sentence is written once, not twice')
  const body = parts.slice(parts.indexOf('export function BusSourceTierLine'))
  assert.ok(body.slice(0, 400).includes("row.sourceTier !== 'community'"), 'the line is not limited to community rows')
  assert.ok(body.slice(0, 400).includes('row.hidden === true'), 'a hidden row would print a line about itself')
  // muted, not a warning: no amber and no red anywhere in the line
  assert.ok(!/amber|red-/.test(body.slice(0, 400)), 'the line is styled as a warning')
})

test('a community row says one thing about its source, not three', () => {
  // the note, the amber warning and the provenance line all give way to the single sentence
  assert.ok(transit.includes("{b.note&&b.sourceTier!=='community'&&"), 'the note still prints on a community row')
  assert.ok(transit.includes("b.unconfirmed&&!b.contentEdit&&b.sourceTier!=='community'&&"), 'the amber warning still prints on a community row')
  assert.ok(transit.includes("{b.sourceTier!=='community'&&<BusProvenanceNote"), 'the provenance line still prints on a community row')
})

test('both bus cards carry it, and the search text does not', () => {
  assert.ok(transit.includes('<BusSourceTierLine row={b}/>'), 'the full card lost the line')
  assert.ok(parts.includes('<BusSourceTierLine row={row}/>'), 'the compact card lost the line')
  // the search reads the number, the operator and the route, never this sentence
  assert.ok(transit.includes('`${b.no} ${b.type} ${b.route}`'), 'the search line changed')
  assert.ok(!transit.includes(`busQn}`) && !transit.includes(LINE), 'the sentence is inside the search text')
})

test('the rows that carry the line are the community ones, and none of them is hidden', () => {
  const community = PUBLIC_BUSES.filter((row) => row.sourceTier === 'community')
  assert.ok(community.length > 0)
  for (const row of community) assert.ok(String(row.source || '').trim(), `${row.id} is community with no source`)
  const official = PUBLIC_BUSES.filter((row) => row.sourceTier === 'official')
  assert.ok(official.every((row) => row.sourceTier !== 'community'))
  console.log(`community=${community.length} official=${official.length} hidden=${PUBLIC_BUSES.filter((r) => r.hidden).length}`)
})
