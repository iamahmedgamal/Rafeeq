import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Measured in the real app with Alexandria loaded: at 320 the card is 53 px wide and the pill needs 46 px, so
// without nowrap «PRO» broke into «PR» / «O» and the pill stood 32 px tall on two lines. At 360 it is one line.
// The pill keeps its 12 px size: typeScaleFloor forbids text-[10px] on the app screens, and 46 px fits in 53.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the PRO pill never wraps', () => {
  const pill = app.match(/<span className="mt-0\.5 inline-flex[^"]*">\{lk&&<ProLockIcon/)
  assert.ok(pill, 'the PRO pill is where it was')
  assert.ok(pill[0].includes('whitespace-nowrap'), 'the pill can wrap again')
})

test('the pill keeps the 12 px size, so the type floor holds', () => {
  const pill = app.match(/<span className="mt-0\.5 inline-flex[^"]*">\{lk&&<ProLockIcon/)
  assert.ok(pill[0].includes('text-xs'), 'the pill lost its 12 px size')
  assert.ok(!pill[0].includes('text-[10px]'), 'a size under the floor came back')
})
