import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 11, second slice: the family screen switches between nine sections in place (vaccines, meds,
// fever, growth, labs, vitals, emergency, first aid, questions). Two of those panes are components, so
// rather than sprinkle a class on seven of nine, the whole pane container is keyed by the tab: it
// remounts on a switch, every pane arrives, and no component had to grow a className prop. The inactive
// panes were already unmounted, so nothing gains or loses state that it had before.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')

test('the family pane container is keyed by the tab and carries the shared fade',()=>{
  assert.match(src,/<fieldset key=\{tab\} disabled=\{locked&&!\[[^\]]*\]\.includes\(tab\)\} className="rf-pane-in min-w-0 space-y-4">/)
})

test('the nine sections are still the nine sections',()=>{
  const panes=src.match(/\{tab==='(vaccines|meds|fever|growth|labs|vitals|emergency|firstaid|qa)'/g)||[]
  assert.equal(panes.length,9,'no section was dropped while adding the fade')
})

test('the switcher still sets the tab directly, with nothing waiting on an animation',()=>{
  assert.match(src,/<SectionSwitch label=\{tx\('family-sections-label'\)\} value=\{tab\} onChange=\{setTab\}/)
  assert.ok(!/setTimeout\([^)]*setTab/.test(src),'no tap is delayed for the fade')
})
