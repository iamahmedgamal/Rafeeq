import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: the screen arrival animated a horizontal translate, which widened the document by 6px for the
// length of the animation; the fixed tab bar stretched to that width and clipped «حسابي». Proof: injecting
// animation:none returned documentElement.scrollWidth from 366 to 360 at a 360px viewport. The arrival must not
// move horizontally, and the fix is not overflow-x:clip on html - that would hide real overflow too.
test('no screen arrival animates sideways, and nothing hides overflow on html', () => {
  const css = readFileSync('src/motion/motion.css', 'utf8')
  for (const name of ['m-arrive-fwd', 'm-arrive-back', 'm-arrive-up']) {
    const m = new RegExp('@keyframes ' + name + '\\s*\\{([^}]*\\}[^}]*)\\}').exec(css)
    assert.ok(m, name + ' keyframes disappeared')
    const body = m[1]
    assert.ok(!/translateX\(/.test(body), name + ' still translates on the x axis')
    const t3 = /translate3d\(\s*(-?[\d.]+)px/.exec(body)
    assert.ok(!t3 || Number(t3[1]) === 0, name + ' still translates horizontally by ' + (t3 && t3[1]) + 'px')
  }
  const index = readFileSync('src/index.css', 'utf8')
  assert.ok(!/html[^{]*\{[^}]*overflow-x:\s*clip/.test(index), 'overflow-x:clip was put on html to hide the widening')
})
