import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8')
const sheet = read('../src/components/ProductSheet.jsx')
const directory = read('../src/components/ProductsDirectory.jsx')
const offices = read('../src/components/OfficesDirectory.jsx')
const places = read('../src/components/Places.jsx')
const gold = read('../src/components/LocalGold.jsx')
const mushaf = read('../src/components/MushafOfflineBar.jsx')
const suggestions = read('../src/components/SuggestionSheet.jsx')
const schools = read('../src/components/Schools.jsx')

// The dashboard review of 22 Dec 2026 (items 1-9 of the first pass, plus the suggestion P0 of the second). Each
// assertion below is a defect that shipped: a nameless alternative, a cursor that stepped back, a sheet that left an
// empty back press, a network blip that erased the prices, and a re-sent suggestion that erased a review.

test('an alternative prints its own name, not only the reason it was named', () => {
  assert.match(sheet, /items\.map\(item => <li key=\{item\.name \+ item\.source\}>\s*\n\s*\{\/\*[^]*?\*\/\}\s*\n\s*<span className="font-semibold[^"]*">\{item\.name\}<\/span>/)
  assert.match(directory, /items\.map\(item=><li key=\{item\.name\+item\.source\}><span className="font-semibold">\{item\.name\}<\/span>/)
})

test('the office page cursor follows the documents read, not the visible rows', () => {
  assert.match(offices, /const docs=snap\.docs\.slice\(0,OFFICE_PAGE_LIMIT\)/)
  assert.match(offices, /const page=docs\.map\(/)
  assert.match(offices, /cursor\.current=docs\.length\?docs\[docs\.length-1\]:null/)
  assert.doesNotMatch(offices, /cursor\.current=snap\.docs\.length\?snap\.docs\[Math\.min\(page\.length/)
  // An empty first page means the server holds nothing; a page whose rows are all hidden is not that.
  assert.match(offices, /if\(!docs\.length&&!append\)\{/)
})

test('a governorate change is read with its own value and is not dropped mid-read', () => {
  assert.match(offices, /const loadSlice=async\(append=false,nextGroup\)=>\{\s*\n\s*if\(!cat\|\|\(append&&\(lock\.current\|\|!cursor\.current\)\)\)return/)
  assert.match(offices, /const wantedGroup=nextGroup===undefined\?group:nextGroup/)
  assert.match(offices, /officeSliceFilters\(\{cat,group:wantedGroup\}\)/)
  assert.match(offices, /onChange=\{e=>\{const next=e\.target\.value;setGroup\(next\);loadSlice\(false,next\)\}\}/)
})

test('the failed-read fallback hides deleted offices, and a failed section can be retried', () => {
  assert.match(offices, /setRows\(\(all\|\|\[\]\)\.filter\(r=>r\.cat===cat&&!r\.hidden&&officeRowVisible\(r\)\)\)/)
  assert.match(offices, /const load=e=>\{if\(!e\.target\.open\)return;if\(state==='idle'\|\|state==='failed'\)loadSlice\(false\)\}/)
})

test('closing a place sheet takes back the history entry it pushed', () => {
  assert.match(places, /const sheetPushed=useRef\(false\)/)
  assert.match(places, /const closeSheet=\(\)=>\{if\(sheetPushed\.current\)\{sheetPushed\.current=false;try\{window\.history\.back\(\);return\}catch\{\}\}setSheet\(null\)\}/)
  assert.match(places, /pushState\(\{rfqSheet:true\},''\);sheetPushed\.current=true/)
  assert.match(places, /\{sheet&&createPortal\(<div onClick=\{closeSheet\}/)
  assert.match(places, /<button onClick=\{closeSheet\} className="rounded-xl bg-slate-100/)
})

test('every hook runs before the empty-list return', () => {
  const returnAt = places.indexOf('if(!list?.length)return null')
  const lastHook = places.indexOf('useEffect(()=>{if(autoLocate)locate()},[autoLocate])')
  assert.ok(returnAt > 0 && lastHook > 0)
  assert.ok(returnAt > lastHook, 'the early return must come after the last hook')
})

test('place rows are keyed by their id and the coordinate note is not printed when there is none', () => {
  assert.match(places, /return <div key=\{p\.id\} onClick=\{\(\)=>\{haptic\(8\);setSheet\(p\)\}\}/)
  assert.doesNotMatch(places, /\(sheet\.coordinateNote\|\|true\)/)
  assert.match(places, /\{sheet\.coordinateNote&&<details data-testid="place-coordinate-why-verified"/)
})

test('no English string is passed in the trEn values slot', () => {
  for (const [name, source] of [['Places', places], ['Schools', schools]]) {
    const threeArg = [...source.matchAll(/trEn\(\s*'[^']*',\s*lang,\s*'/g)]
    assert.equal(threeArg.length, 0, `${name}: ${threeArg.length} trEn calls pass an English string as values`)
  }
  assert.match(places, /\{trEn\('الرقم مش من الجهة نفسها — اتصل وتأكد', lang\)\}/)
})

test('a failed gold refresh keeps the prices on screen and marks them stale', () => {
  assert.doesNotMatch(gold, /catch\{if\(live&&controller===current\)setValue\(null\)\}/)
  assert.match(gold, /setValue\(previous=>previous\?\{\.\.\.previous,stale:true\}:null\)/)
})

test('dismissing the mushaf progress belongs to one download, not the session', () => {
  assert.match(mushaf, /useEffect\(\(\) => \{ if \(!run\.busy\) setDismissed\(false\) \}, \[run\.busy\]\)/)
})

test('re-sending a suggestion leaves an existing row, and its review, alone', () => {
  assert.match(suggestions, /const existing = await getDocFromServer\(ref\)/)
  assert.match(suggestions, /if \(!existing\.exists\(\)\) \{\s*\n\s*await setDoc\(ref, payload, \{ merge: true \}\)/)
  assert.doesNotMatch(suggestions, /await setDoc\(ref, payload\)\n/)
})
