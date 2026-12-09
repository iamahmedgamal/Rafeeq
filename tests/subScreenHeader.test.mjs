import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: on a sub-screen the brand is the mark, not a word glued to the title.
// Ahmed, 9 Dec (17:11 video): «اللوجو فوق يرجع للرئيسية». The mark is the logo again on every header - the
// assistant stopped borrowing it - and pressing it goes home. The assistant's entry is at the bottom of the screen.
test('the sub-screen header does not print the brand word next to the title', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes("رجوع للرئيسية'}><Logo s={22}/><span className=\"text-sm font-bold"), 'the brand word still sits beside the title')
  assert.match(src, /<button type="button" onClick=\{goHome\} aria-label=\{t\('backHome'\)\} className="rf-press flex shrink-0 items-center rounded-\[28%\]"><Logo s=\{22\}\/><\/button>/)
  assert.match(src, /<span aria-hidden="true" className="mx-0\.5 h-4 w-px shrink-0/)
  assert.equal(src.includes('<AskEntry onOpen={()=>openPortal(\'ask\')} mark={24}/>'), false, 'the assistant entry is still in the app bar')
})
