import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The Quran tab opened with a recitation card: two selects and three buttons above the thing the reader came for.
// It folds behind its own name now, and it opens itself while a recitation runs, so pause is never a tap away.
const src=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')

test('the listen block is a row that names it, not an open card',()=>{
  assert.match(src,/const listenExpanded=listenOpen\|\|on\|\|paused/,'it opens itself while a recitation is running')
  assert.match(src,/aria-expanded=\{listenExpanded\}/,'the row says whether it is open')
  assert.match(src,/\{listenExpanded&&<div className="mt-3 space-y-3 text-center">/,'the body is behind the row')
  assert.equal(/<h3 className="text-base font-extrabold">\{en \? 'Listen to Quran Recitations'/.test(src),false,'the heading is the row now, not a heading over an open card')
})

test('the controls are still there once it is open',()=>{
  for(const s of ['السابقة','التالية','RECITERS.map','SURAHS.map']) assert.ok(src.includes(s),`${s} survives the fold`)
})

test('the row is a 44px tap target and the chevron does not animate',()=>{
  assert.match(src,/className="flex min-h-11 w-full items-center justify-between gap-2 text-start"/,'44px row')
  assert.equal(/rotate-180[^']*transition|transition[^']*rotate-180/.test(src),false,'no transition on the chevron, so reduce-motion needs no exception')
})
