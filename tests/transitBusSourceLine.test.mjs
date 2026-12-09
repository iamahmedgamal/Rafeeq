import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('no source line is printed beside a bus or an intercity route, and the tab prints none either', () => {
  assert.equal(src.includes('transit-source-line'), false, 'the per-tab source line is gone from the screen')
  assert.equal(src.includes('مصادر البيانات:'), false, 'the screen no longer prints «مصادر البيانات»')
  assert.equal(src.includes('والمصدر مكتوب مع كل خط'), false, 'the line no longer promises a source beside every route')
})
