import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 79 (18:57): «أنت بتدوس هنا تفاصيل … ده ينفع يتحطه بالمنظر ده ولا لا؟». It was a bare underlined
// text link sitting inside a sentence, 24px tall, which breaks the app's own 44px touch floor and reads
// as part of the paragraph rather than as something you can press. The words did not change and the note
// it opens did not change: only the control did. The subscription «التفاصيل» pill was left alone because
// a pill with a chevron is already a control.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')
const line=src.split('\n').find(l=>l.includes('family-details-note')&&l.includes('<button'))

test('the family details toggle is a real control with a 44px target',()=>{
  assert.ok(line,'the toggle is still on the family screen')
  assert.match(line,/min-h-11/,'it meets the 44px touch floor')
  assert.match(line,/rounded-xl/,'it has weight, not a line of text')
})

test('it no longer looks like part of the sentence',()=>{
  assert.ok(!/underline/.test(line),'no underline text link')
  assert.match(line,/aria-controls="family-details-note"/,'it says which note it opens')
  assert.match(line,/aria-expanded=\{familyDetailsOpen\}/,'it still reports open state')
})

test('the words and the note behind it are unchanged',()=>{
  assert.ok(line.includes("'إخفاء':'التفاصيل'"),'the label is still التفاصيل / إخفاء')
  assert.match(src,/id="family-details-note" className="text-xs leading-5[^"]*">\{lang==='en'\?"This section is for organising your family's records/,'the note is the same note')
})
