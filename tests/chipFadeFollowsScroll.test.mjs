import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's last three: the edge fade on a chip row was fixed, so the last chip stayed dim at the end of the strip.
// It follows the scroll position now, and the country search says when nothing matches.
const views = readFileSync(new URL('../src/components/ui/StateViews.jsx', import.meta.url), 'utf8')
const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('the fade is driven by the scroll position', () => {
  assert.match(views, /function useScrollEdgeFade\(enabled\)/)
  assert.match(views, /const max = el\.scrollWidth - el\.clientWidth/)
  assert.match(views, /const rtl = getComputedStyle\(el\)\.direction === 'rtl'/)
  assert.match(views, /el\.addEventListener\('scroll', update, \{ passive: true \}\)/)
  assert.match(views, /const \[rowRef, rowStyle\] = useScrollEdgeFade\(scroll\)/)
})

test('the side with nothing left stops fading', () => {
  assert.match(views, /fade\.left \? 'transparent' : 'black'/)
  assert.match(views, /fade\.right \? 'transparent' : 'black'/)
  assert.match(views, /if \(max <= 2\) \{ setFade/)
})

test('the country search says when nothing matches', () => {
  assert.match(worship, /مفيش دولة بالاسم ده/)
  assert.match(worship, /PRAYER_COUNTRIES\.filter\(c => c\.code !== 'EG' && wordsMatch\(c\.name, countryQ\)\)\.length === 0/)
})
