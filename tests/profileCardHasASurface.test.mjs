import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 81 (19:22): «حتى الكارت نفسه لسه ستيل كارت فارغ كده، فاضي، الكارت الأخضر ده فاضي». The card already carries
// the name, the plan, the stats and the badges, so what was left empty was its surface: one flat green rectangle
// when the member owns no background of their own. The app's own gradient fills it, and a member's background
// still wins when there is one.
const src=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
const card=src.slice(src.indexOf("id=\"pf-account\""),src.indexOf("id=\"pf-account\"")+1500)

test('the profile card has a surface even with no custom background',()=>{
  assert.match(card,/'relative px-4 pb-4 pt-5 text-white '\+\(studioBackground\?'bg-nile':'bg-gradient-to-br from-nile to-emerald'\)/)
})

test('a member\'s own background still wins',()=>{
  assert.ok(card.indexOf('studioBackground?')<card.indexOf('<img'),'the image renders under the same condition')
  assert.match(card,/\{studioBackground&&<img/)
})

test('the card is no longer a single flat fill',()=>{
  assert.doesNotMatch(card,/className="relative bg-nile px-4 pb-4 pt-5 text-white"/)
})
