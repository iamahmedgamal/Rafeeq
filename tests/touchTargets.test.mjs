import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: nothing a finger has to hit is under 44px. These were 24px and 16px.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the community filter row is 44px tall', () => {
  const src = read('src/components/Community.jsx')
  // 9 Dec: the two rows of tag chips became one row of three segments. Same rule (nothing a finger
  // hits is under 44px), new shape: each segment and each option in its panel carries min-h-11.
  assert.equal((src.match(/flex min-h-11 w-full items-center justify-between gap-1 rounded-xl border/g) || []).length, 1, 'the filter segment lost its 44px height')
  assert.equal((src.match(/flex min-h-11 w-full items-center rounded-lg px-2\.5 text-start text-xs font-bold/g) || []).length, 1, 'a filter option lost its 44px height')
  assert.ok(!src.includes("className={'rounded-full px-2.5 py-1 text-xs font-bold "), 'a filter chip is still 24px')
})

test('the skip button in the permissions sheet is 44px tall', () => {
  const src = read('src/components/FirstRunPermissions.jsx')
  assert.match(src, /className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-slate-500">\{en \? 'Skip' : 'تخطي'\}/)
})

test('the three home controls that were under 44px carry a 44px hit area', () => {
  // 9 Dec: measured on the home at 390 and 320, the live-notice close was 23x23, «ترتيب» 73x28 and
  // «سجّل مصروف» 316x36. The same rule as above, and nothing on screen changes size: the hit area grows
  // through a ::after that belongs to the same button.
  const css = read('src/index.css')
  assert.match(css, /\.rf-hit::after \{[^}]*inset-block: calc\(\(44px - 100%\) \/ -2\)/, 'the 44px hit area is not defined in the stylesheet')
  assert.match(read('src/App.jsx'), /aria-label="إغلاق" onClick=\{\(\)=>setLiveNotice\(null\)\} className="rf-hit shrink-0/, 'the live-notice close lost its hit area')
  // «ترتيب» was the third of the three; Muse removed it on 13 Dec. The other two still have to keep their hit area,
  // and the header row that replaced it as the way into arranging takes the whole row, not a 28dp button.
  assert.doesNotMatch(read('src/components/HomeSectionsHeader.jsx'), /rf-reorder-enter/, '«ترتيب» is gone')
  assert.match(read('src/components/HomeSectionsHeader.jsx'), /className="rf-hold flex items-center justify-between gap-2 px-0\.5"/, 'the heading row is the target now')
  assert.match(read('src/components/HomeHub.jsx'), /className="rf-hit rf-tap inline-flex min-h-9 shrink-0[^"]*">سجّل مصروف/, '«سجّل مصروف» lost its hit area')
})
