import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, 8 Dec, 18:57: «أنت بتدوس هنا تفاصيل … ده ينفع يتحطه بالمنظر ده ولا لا». The header row is one button that
// opens the details; the word inside it was drawn as a pill with a surface of its own, so the row looked like two
// controls stacked. The word keeps its place and its colour, and loses the surface that made it look pressable.
const src=readFileSync(new URL('../src/components/SubscriptionCard.jsx',import.meta.url),'utf8')
const lines=src.split('\n')
const labelAt=lines.findIndex(l=>l.includes("{loading ? null : isPro ? pt('التفاصيل والتجديد') : pt('الباقات')}"))

test('the label inside the row is not drawn as a second control',()=>{
  assert.ok(labelAt>0,'the label is still there')
  const span=lines[labelAt-1]
  assert.ok(span.includes('<span'),'the label still sits in its own span')
  for (const look of ['rounded-full','bg-paper','bg-night','px-3','py-1']) {
    assert.equal(span.includes(look),false,`the label no longer carries ${look}`)
  }
})

test('the label keeps its colour and the row stays the one control',()=>{
  assert.ok(lines[labelAt-1].includes('text-nile'),'the label keeps its colour')
  assert.ok(src.includes('aria-expanded={expanded}'),'the row still says whether it is open')
  assert.ok(src.includes('onClick={() => setExpanded(e => !e)}'),'the row still toggles the details')
})
