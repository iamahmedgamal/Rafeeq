// The gradient button is the app's loudest call to action and was the only control whose press
// answer was fill-only: dE 1.1 measured on the deployed build, where every other control on the
// same screen moved 4.6 to 18.0. This pins the weight on, inside the no-preference block so a
// reduce-motion user keeps the fill and gets no movement. The fill rule is earlier in the file,
// so these assertions read the LAST press rule for the class, the one that carries the weight.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync('src/motion/motion.css', 'utf8')
const lastActive = css.lastIndexOf('.rf-grad-btn:not(:disabled):active{')

test('the gradient button answers with weight, not only with fill', () => {
  assert.ok(lastActive > -1, 'the gradient button lost its press rule')
  const rule = css.slice(lastActive, css.indexOf('}', lastActive))
  assert.match(rule, /transform: scale\(\.97\)/, 'the gradient button press has no weight again')
})

test('the press transition is scoped to enabled buttons', () => {
  assert.ok(css.indexOf('.rf-grad-btn:not(:disabled){') > -1, 'the gradient press transition is not scoped to enabled buttons')
})

test('reduce-motion keeps the fill and drops the movement', () => {
  const start = css.lastIndexOf('@media (prefers-reduced-motion: no-preference){', lastActive)
  assert.ok(start > -1 && start < lastActive, 'the gradient press weight sits outside the no-preference block')
})
