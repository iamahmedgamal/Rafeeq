// Main, 10 Dec (item 22): on the offices screen the only yellow left was decoration, a star in the «المفضلة» chip
// and an amber favourite label in the sheet. The actions stay; the yellow goes. The ambers that remain are the ones
// that carry information (a location failure, an unconfirmed phone, an unverified pin).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync(new URL('../src/components/Places.jsx',import.meta.url),'utf8')

test('the favourite control is not painted yellow', () => {
  const at=src.indexOf('toggleFavPlace(e,sheet)')
  assert.ok(at>0,'the action is still there')
  const tag=src.slice(src.lastIndexOf('<button',at),src.indexOf('>',at)+1)
  assert.ok(!/amber|brass|yellow/.test(tag),'no yellow on the favourite control')
  assert.match(tag,/text-brand/,'it uses the one accent instead')
})

test('the «المفضلة» chip lost its star', () => {
  assert.ok(!src.includes('⭐'),'the decorative star is gone')
  assert.match(src,/trEn\('المفضلة', lang\)\} \(\{favCount\}\)/,'the chip keeps its label and count')
})

test('the ambers that say something stay', () => {
  assert.match(src,/data-testid="place-phone-unconfirmed"[^>]*text-amber-800/,'an unconfirmed number still warns')
  assert.match(src,/data-testid="place-coordinate-unverified"[^>]*text-amber-800/,'an unverified pin still warns')
  assert.match(src,/role="status" className="rounded-xl bg-amber-50/,'a failed location still warns')
})
