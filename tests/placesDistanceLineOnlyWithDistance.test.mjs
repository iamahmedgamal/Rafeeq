import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// The offices list ended with «المسافة خط مستقيم تقريبي، اتصل بالمكتب قبل ما تتحرك» and no distance anywhere on the
// screen, because the screen has no location until the reader presses «أقرب مكتب». A caveat for a number that is
// not there reads as a leftover. The caveat now rides on the nearest-office card, the one place a distance prints.
// Decision (main, 9 Dec, item 22 of Ahmed's list): the amber «دبوس المكتب محتاج تأكيد، مش تقدير لوقت القيادة»
// line is gone - the nearest card states the straight-line distance and nothing else.

test('the straight-line caveat only shows when a distance is shown', () => {
  const src = read('src/components/Places.jsx')
  assert.ok(!/^\s*<p [^\n]*>المسافة خط مستقيم/m.test(src), 'the caveat still renders on its own, with no distance above it')
  assert.ok(/\{nearest&&<p [^\n]*>\{trEn\('المسافة خط مستقيم تقريبي، اتصل بالمكتب قبل ما تتحرك\.', lang\)\}<\/p>\}/.test(src), 'the caveat rides on the nearest-office card')
})

test('the distance the caveat describes is still printed, without the amber pin banner', () => {
  const src = read('src/components/Places.jsx')
  assert.ok(src.includes('كم خط مستقيم تقريبًا'), 'the nearest card still states the distance')
  assert.ok(!src.includes('مش تقدير لوقت القيادة'), 'the amber pin caveat is gone')
  assert.ok(!src.includes('دبوس المكتب محتاج تأكيد'), 'the amber pin caveat is gone in its other wording too')
})

test('Places.jsx still parses as JSX with the caveat guarded', async () => {
  await transform(read('src/components/Places.jsx'), { loader: 'jsx' })
})
