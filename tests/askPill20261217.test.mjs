import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const ai=read('src/components/AiAssistant.jsx'), css=read('src/index.css'), app=read('src/App.jsx')
// Ahmed 17 Dec: «اسأل رفيق» must read as tappable; name allowed; permanent
// pulse not needed; hide on scroll down, show on stop/top; never cover content.
test('labelled pill, 48px, no permanent pulse',()=>{
  assert.match(ai,/const label = homeProfileText\(getSavedLang\(\), tx\('ai-ask'\)\)/)
  assert.match(ai,/aria-label=\{label\}.*rf-ask-entry-label">\{label\}/s)
  assert.ok(!ai.includes('rf-ask-entry-pulse'))
  assert.ok(!css.includes('@keyframes rf-ask-pulse')&&!css.includes('@keyframes rf-ask-fab'))
  assert.match(css,/\.rf-ask-entry-btn \{[^}]*min-height: 48px/)
  assert.match(css,/\.rf-ask-entry-btn \{[^}]*min-width: 44px/)
  assert.match(css,/\.rf-ask-entry-btn \{[^}]*cursor: pointer/)
})
test('hides while scrolling, returns on stop, stays off the last control',()=>{
  assert.match(app,/const onScroll=\(\)=>\{setMarkHidden\(true\);settle\(\)\}/)
  assert.match(app,/setTimeout\(\(\)=>setMarkHidden\(atEnd\(\)\),350\)/)
  assert.match(app,/bottom-\[93px\] right-4/)
})
