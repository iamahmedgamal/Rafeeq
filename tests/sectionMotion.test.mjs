import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, 8 Dec: «لو في حاجة تتعمل تخلي الدنيا فيها أنيميشنز أكتر بشكل عام». The two screens that moved least were the
// community feed and the family card when you switch member. Both now use the app's own pane rise, the same one the
// worship sections use, so the taste is identical and reduce-motion already knows about it.
const community=readFileSync(new URL('../src/components/Community.jsx',import.meta.url),'utf8')
const family=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')
const motionCss=readFileSync(new URL('../src/motion/motion.css',import.meta.url),'utf8')

test('the community screen settles in like the other sections',()=>{
  assert.equal((community.match(/className="rf-pane-in space-y-3"/g)||[]).length,2,'both the signed-out gate and the feed')
})

test('switching member in the family card is a change, not a new screen',()=>{
  // 9 Dec (app-screens pass): the pane that changes with the member is the opening «اللي مستني منك» block now, not
  // the grey strip inside the card. Same intent: keyed by the member, so switching a member reads as a change.
  assert.match(family,/<section key=\{active\.id\} data-testid="family-waiting"[^>]*className="rf-pane-in/,'keyed by the member, so the pane animates on a change of member')
})

test('the animation is the app\'s own, and reduce-motion turns it off',()=>{
  assert.match(motionCss,/\.rf-pane-in\{ animation: m-fade/, 'the shared pane rise')
  const reduce=/\.rf-pane-in\{ animation: m-fade var\(--m-state\) linear both !important; \}/.exec(motionCss)
  assert.ok(reduce, 'and a reduce-motion branch that keeps it to a fade')
  const before=motionCss.slice(0,reduce.index)
  assert.ok(before.lastIndexOf('prefers-reduced-motion')>before.lastIndexOf('@keyframes'), 'the branch sits inside a reduced-motion block')
})
