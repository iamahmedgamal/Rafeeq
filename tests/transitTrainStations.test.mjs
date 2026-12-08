import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

test('the trains block is steered by a boarding station and an alighting station', () => {
  assert.equal(src.includes('اتجاه الرحلة'), false, 'the direction control is gone')
  assert.equal(/<select aria-label="اتجاه الرحلة"/.test(src), false, 'no direction select is left')
  assert.match(src, /محطة الركوب/, 'boarding station control is there')
  assert.match(src, /محطة النزول/, 'alighting station control is there')
  assert.match(src, /const routeKey=`\$\{fromKey\}->\$\{to\}`/, 'the two stations make the direction key')
  assert.match(src, /evidence\.dates\[d\]\[routeKey\]/, 'rows are read for that pair')
})

test('the station sheet matches the metro one: search, list, close', () => {
  assert.match(src, /aria-label="اسم محطة القطار"/)
  assert.match(src, /aria-label=\{sheet==='from'\?'محطة الركوب':'محطة النزول'\}/)
  assert.match(src, /rf-sheet-panel/)
  assert.match(src, /const pickFrom=/, 'choosing a boarding station re-points the destination when it has no such route')
})
