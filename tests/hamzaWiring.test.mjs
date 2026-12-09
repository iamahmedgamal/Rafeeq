// Wiring guard for the hamza dictionary.
// Decision (Main, this session): the dictionary touches displayed data fields only
// (name, address, place labels) — never tr()/tx() output, because a translated
// string may be used in a comparison or as a key. Unknown words pass through
// untouched (see tests/arabicHamza.test.mjs for the dictionary behaviour).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

const WIRED = [
  ['Abroad.jsx', 'fixHamza(s.name)'],
  ['BusLiveTrips.jsx', 'fixHamza(place.name)'],
  ['CairoTerminalsCard.jsx', 'fixHamza(row.name)'],
  ['CommunityTransit.jsx', 'fixHamza(r.name)'],
  ['HolidaysCard.jsx', 'fixHamza(h.name)'],
  ['NearestOffice.jsx', 'fixHamza(h.name)'],
  ['OfficesDirectory.jsx', 'fixHamza(r.name)'],
  ['Places.jsx', 'fixHamza(p.name)'],
  ['Schools.jsx', 'fixHamza(p.name)'],
  ['Schools.jsx', 'fixHamza(s.address)'],
  ['SourcesPage.jsx', 'fixHamza(row.name)'],
  ['Transit.jsx', 'fixHamza(s.name)'],
]

test('every wired screen imports fixHamza and applies it to its data field', () => {
  for (const [file, call] of WIRED) {
    const src = read(file)
    assert.match(src, /import \{ fixHamza \} from '\.\.\/utils\/arabicHamza'/, `${file} must import fixHamza`)
    assert.ok(src.includes(call), `${file} must render ${call}`)
  }
})

test('the hamza dictionary is never applied to tr()/tx() output', () => {
  for (const [file] of WIRED) {
    const src = read(file)
    assert.equal(/fixHamza\(\s*(tr|tx)\(/.test(src), false, `${file} must not wrap tr()/tx() in fixHamza`)
  }
})

test('station picker keeps raw names as keys and option values', () => {
  const src = read('Transit.jsx')
  // key/value feed the from/to matching state; only the label is corrected.
  assert.ok(src.includes('value={s.name}'), 'option value must stay the raw name')
  assert.match(src, /key=\{s\.name\}|key=\{i\}/)
})
