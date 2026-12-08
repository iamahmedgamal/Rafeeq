import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
const search = fs.readFileSync(new URL('../src/components/TrainsSearch.jsx', import.meta.url), 'utf8')

test('the trains block is steered by a boarding station and an alighting station', () => {
  assert.equal(src.includes('اتجاه الرحلة'), false, 'the direction control is gone')
  assert.equal(/<select aria-label="اتجاه الرحلة"/.test(src), false, 'no direction select is left')
  // The two station controls are on the tab's one search box now; the read still builds its direction from them.
  assert.match(search, /محطة القيام/, 'boarding station control is there')
  assert.match(search, /محطة النزول/, 'alighting station control is there')
  assert.equal(src.includes('stationButton('), false, 'the read keeps no station control of its own')
  assert.match(src, /const routeKey=`\$\{fromKey\}->\$\{to\}`/, 'the two stations make the direction key')
  assert.match(src, /const sample=useMemo\(\(\)=>mergeTrainSample\(evidence\.dates,remoteRows\)/, 'the recorded read is the base the dashboard rows are merged into')
  assert.match(src, /sample\.dates\[d\]\[routeKey\]/, 'rows are read for that pair')
})

test('the station sheet matches the metro one: search, list, close', () => {
  assert.match(search, /aria-label=\{trEn\('اكتب اسم المحطة', lang\)\}/)
  assert.match(search, /aria-label=\{picker === 'from' \? trEn\('محطة القيام', lang\) : trEn\('محطة النزول', lang\)\}/)
  assert.match(search, /rf-sheet-panel/)
  assert.equal(src.includes('rf-sheet-panel'), false, 'the read has no second station sheet')
})
