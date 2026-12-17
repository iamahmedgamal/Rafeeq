import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const ai=read('src/components/AiAssistant.jsx'), css=read('src/index.css'), app=read('src/App.jsx')
// Ahmed (recorded 7 Dec, confirmed 13 Dec): circular R logo, 44px visual
// inside a 48px touch target, no text pill; hide on scroll down.
test('circular R logo, 44 visual / 48 touch, no label pill',()=>{
  assert.match(ai,/const label = homeProfileText\(getSavedLang\(\), tx\('ai-ask'\)\)/)
  assert.match(ai,/aria-label=\{label\}.*rf-ask-entry-disc/s)
  assert.ok(!ai.includes('rf-ask-entry-label'))
  assert.match(css,/\.rf-ask-entry-btn \{[^}]*width: 48px[^}]*height: 48px/)
  assert.match(css,/\.rf-ask-entry-disc \{[^}]*width: 44px[^}]*height: 44px[^}]*border-radius: 50%/)
  assert.match(css,/\.rf-ask-entry-btn \{[^}]*cursor: pointer/)
})
test('hides while scrolling, returns on stop, stays off the last control',()=>{
  assert.match(app,/const onScroll=\(\)=>\{setMarkHidden\(true\);settle\(\)\}/)
  assert.match(app,/setTimeout\(\(\)=>setMarkHidden\(atEnd\(\)\),350\)/)
  assert.match(app,/bottom-\[93px\] right-4/)
})
