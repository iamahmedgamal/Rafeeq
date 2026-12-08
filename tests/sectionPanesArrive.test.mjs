import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 11 (2:14): «تشوف لو في حاجة تتعمل تخلي الدنيا فيها أنيميشنز أكتر بشكل عام». The app already had
// the motion system and the screen arrival; what it did not have was anything happening when a section
// swaps in place. These panes now fade in. Fade only: the screen around them already rises 14px, and a
// transform here would compound with it and move the content twice as far. 180 ms, no loop, no stagger.
const css=readFileSync(new URL('../src/motion/motion.css',import.meta.url),'utf8')
const worship=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')
const schools=readFileSync(new URL('../src/components/Schools.jsx',import.meta.url),'utf8')

test('the section fade is opacity only, so it cannot compound with the screen arrival',()=>{
  const rule=css.slice(css.indexOf('.rf-pane-in{ animation: m-fade'),css.indexOf('}',css.indexOf('.rf-pane-in{ animation: m-fade'))+1)
  assert.ok(rule.includes('m-fade'),'it uses the shared fade')
  assert.ok(!rule.includes('transform'),'no transform on a pane inside an arriving screen')
  assert.ok(rule.includes('var(--m-state)'),'180 ms from the one duration scale')
  assert.ok(!rule.includes('infinite'),'nothing loops')
})

test('the fade it uses is opacity and nothing else',()=>{
  assert.ok(css.includes('@keyframes m-fade        { from{ opacity:0; } to{ opacity:1; } }'))
})

test('reduce-motion keeps the fade, because it is already only opacity',()=>{
  const reduce=css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
  assert.ok(reduce.includes('.rf-pane-in{ animation: m-fade var(--m-state) linear both !important; }'),'the pane still fades under reduce')
})

test('every section pane in Worship and Schools arrives the same way',()=>{
  const worshipPanes=worship.match(/rf-pane-in /g)||[]
  assert.equal(worshipPanes.length,5,'five Worship sections')
  const schoolPanes=schools.match(/rf-pane-in /g)||[]
  assert.equal(schoolPanes.length,3,'three Schools sections')
})

test('a tap still gets its answer before any animation starts',()=>{
  // The switcher hands the new section to the same handler it always did; nothing was wrapped in a
  // timeout to let an animation finish first.
  assert.match(worship,/onChange=\{key=>\{haptic\(6\);setSub\(key\)\}\}/)
  assert.ok(!/setTimeout\([^)]*setSub/.test(worship),'no tap is delayed for the fade')
})
