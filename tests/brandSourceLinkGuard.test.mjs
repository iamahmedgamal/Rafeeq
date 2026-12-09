import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// The brand card used to print a source link whatever the data held, so a row whose source was
// empty, null or a bare path rendered an anchor that went nowhere. The rule now: an anchor only when
// the value is an https address, plain text otherwise.
test('the brand card prints a source link only when the source is an https address', () => {
  const src = read('src/components/BrandReference.jsx')
  assert.ok(src.includes('export const officialHref'), 'the guard helper is missing')
  assert.ok(src.includes('https'), 'the guard must test for https')
  for (const bare of ['href={row.source}', 'href={logo.source}', 'href={row.relationship.source}']) {
    assert.ok(!src.includes(bare), bare + ' is still unguarded')
  }
  const hrefs = src.match(/href=\{[^}]*\}/g) || []
  assert.ok(hrefs.length > 0, 'no hrefs found at all - the file shape changed')
  const unguarded = hrefs.filter(h => !h.includes('officialHref('))
  assert.deepEqual(unguarded, [], 'these hrefs skip the guard: ' + unguarded.join(', '))
})

test('the no-source case has words, not an empty space', () => {
  assert.ok(read('src/components/BrandReference.jsx').includes('مفيش صفحة رسمية منشورة'), 'the plain-text fallback is missing')
})
