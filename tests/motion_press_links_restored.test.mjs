// 963e2831 ("fix: show honest dashboard and fee states") deleted the press answer for action
// links and for the gradient button while it was editing dashboard copy and fee states. Nothing
// failed, because a silent link still works. This test pins both rules back down, plus the one
// exclusion that was chosen rather than missed.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(p, 'utf8')

test('a link that navigates answers on press, and the gradient button keeps its own answer', () => {
  const c = read('src/motion/motion.css')

  const i = c.indexOf('a[href]:not([aria-disabled="true"]):not([class*="break-words"]):active{')
  assert.ok(i > -1, 'links have no press answer again: this is the rule 963e2831 deleted')
  const rule = c.slice(i, c.indexOf('}', i))
  assert.match(rule, /linear-gradient\(rgba\(0,0,0,\.08\)/, 'the link press answer is not the app fill')

  const d = c.indexOf('.dark a[href]:not([aria-disabled="true"]):not([class*="break-words"]):active{')
  assert.ok(d > -1, 'dark themes have no press answer for links')
  assert.match(c.slice(d, c.indexOf('}', d)), /rgba\(255,255,255,\.09\)/, 'dark themes need a light overlay')

  // The one exclusion, chosen on purpose: the product-card source links on the swap screen.
  assert.match(rule, /:not\(\[class\*="break-words"\]\)/, 'the product-card source-link exclusion was dropped, so 143 links light up at once')
  assert.match(c.slice(Math.max(0, i - 1400), i), /break-words/, 'the exclusion is not explained where it is made')

  // The gradient button paints over the overlay, so its answer has to stack the fill in front of
  // the gradient and outrank index.css's !important.
  const g = c.indexOf('.rf-grad-btn:not(:disabled):active{')
  assert.ok(g > -1, 'the gradient button lost its press answer to the same commit')
  const grad = c.slice(g, c.indexOf('}', g))
  assert.match(grad, /var\(--rf-grad\)/, 'the gradient button press answer replaces the gradient instead of stacking over it')
  assert.match(grad, /!important/, 'index.css sets the gradient with !important, so this rule has to outrank it')
  const gd = c.indexOf('.dark .rf-grad-btn:not(:disabled):active{')
  assert.ok(gd > -1, 'dark themes have no press answer on the gradient button')
  assert.match(c.slice(gd, c.indexOf('}', gd)), /rgba\(255,255,255,\.09\)/, 'dark themes need a light overlay on the gradient')

  // Both live outside the reduce-motion block: the fill is the answer a reduce-motion user keeps.
  const reduceStart = c.indexOf('@media (prefers-reduced-motion: reduce)')
  const reduceEnd = c.indexOf('}', c.indexOf('.rf-stagger > *', reduceStart))
  assert.ok(i > reduceEnd && g > reduceEnd, 'a press answer was placed inside the reduce-motion block')
})
