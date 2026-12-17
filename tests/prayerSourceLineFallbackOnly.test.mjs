import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, 8 Dec: «أنا جايب لي الجيزة، والمحافظة دي مالهاش لازمه». The picker above the times already names the place,
// so the sentence under them names it only when the times are a fallback (nothing chosen, no location) rather than
// his own pick or his location. tests/prayerGovLineDropped.test.mjs holds the other half: the place is still named
// wherever the screen explains a fallback.
const src=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')

test('the travel note names the place only when the times are a fallback',()=>{
  assert.ok(src.includes('محسوبة على: {usingFallbackLocation(prayers,country,city)&&'),'the place is gated on the fallback')
  assert.equal(/محسوبة على: \{prayers\?\.gov/.test(src),false,'the place is not printed unconditionally')
})

test('the zone and the warning are untouched',()=>{
  assert.ok(src.includes('prayers.timezone===\'Africa/Cairo\'?wt("توقيت مصر (Africa/Cairo)")'),'the zone is still named')
  assert.ok(src.includes('المدينة دي جاية من توقيت الموبايل مش من موقعك'),'the warning survives')
})
