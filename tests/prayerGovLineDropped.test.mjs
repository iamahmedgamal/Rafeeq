import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed: «أنا جايب لي الجيزة، والمحافظة دي مالهاش لازمه» (15:11). The picker above the times already
// names where they came from («حسب موقعي», or the governorate he chose), so the extra line printed
// the same answer twice. Reading أ: the line goes, the picker stays.
const src=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')

test('the governorate is not printed a second time under the picker',()=>{
  assert.ok(!/\{prayers\?\.gov&&!\(city===''&&!prayers\?\.locationIsGps\)&&<p/.test(src),'the duplicate line is removed')
})

test('the picker still offers the location default and the governorate list',()=>{
  assert.ok(src.includes('wt("حسب موقعي")'),'«حسب موقعي» is still the default option')
  assert.ok(src.includes('aria-label={wt("مدينة مواقيت الصلاة")}'),'the governorate picker is still there')
})

test('the place the times were computed for is still named where it explains a fallback',()=>{
  assert.ok(src.includes('fallbackPlace'),'the fallback banner still names the place')
  assert.ok(src.includes("المواقيت دي محسوبة على:"),'the travel note still names the place')
})
