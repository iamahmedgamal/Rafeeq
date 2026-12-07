// Phase 1 of the motion pass: every press answers on itself, the answer is an explicit
// signal rather than something the user infers, and the shake is its own setting instead
// of a side effect of reduce-motion.
//
// The tree it guards: 275 of 326 <button>s in the twelve screen files sampled for this
// pass carried no press class at all, index.css removes the transform press answer under
// reduce-motion, and motion.js fired its own navigator.vibrate that the إيقاف setting could
// not reach.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(p, 'utf8')

test('one haptic path: the motion runtime goes through the app haptics module', () => {
  const m = read('src/motion/motion.js')
  assert.ok(m.includes("from '../utils/haptics.js'"), 'motion.js does not import the app haptic path')
  assert.ok(!/navigator\.vibrate/.test(m), 'motion.js still fires its own vibration, around the level the user chose')
  // The runtime keeps the 10-20 ms band from its own spec before handing the shot over.
  assert.ok(/HAPTIC_MIN = 10/.test(m) && /HAPTIC_MAX = 20/.test(m), 'the haptic band moved')
})

test('the shake is not gated on reduce-motion; the level setting is what governs it', () => {
  const h = read('src/utils/haptics.js')
  assert.ok(!/prefers-reduced-motion/.test(h), 'haptics.js still returns early under reduce-motion')
  for (const s of ["const HAPTIC_KEY='rfq_haptic_level'", "if(level==='off')return", 'lastHapticAt']) assert.ok(h.includes(s), s)
})

test('no vibration outside the haptics module, so إيقاف silences every buzz', () => {
  const hh = read('src/components/HomeHub.jsx')
  assert.ok(!/navigator\.vibrate/.test(hh), 'HomeHub vibrates around the level setting')
  assert.ok(hh.includes("import { haptic } from '../utils/haptics'"), 'HomeHub lost the haptic import')
})

// Measured on the three themes with :active forced in Chrome, reduced motion emulated.
// opacity .72: white label on the brand fill 3.3:1 (light), 4.2:1 (dark), 4.4:1 (AMOLED),
// and the fill of a card that already sits near the page moves by dE 1.0-1.4, so the press
// reads as the label greying out. A fill overlay leaves every label where it was and moves
// every fill by dE 3.7-10.9.
test('every press answers: a control that never opted into a press class still changes its fill', () => {
  const c = read('src/motion/motion.css')
  const i = c.indexOf('button:not(:disabled):active')
  assert.ok(i > -1, 'no press answer for plain buttons')
  const rule = c.slice(i, c.indexOf('}', i))
  assert.match(rule, /background-image:\s*linear-gradient\(rgba\(0,0,0,\.\d+\)/, 'the press answer is not a fill change')
  assert.ok(!/transform/.test(rule), 'the always-on press answer uses a transform, which index.css removes under reduce-motion')
  assert.ok(!/opacity/.test(rule), 'opacity dims the label: at .72 a white label on the brand fill falls under 4.5:1 in all three themes')

  const d = c.indexOf('.dark button:not(:disabled):active')
  assert.ok(d > -1, 'dark themes have no press answer of their own')
  const darkRule = c.slice(d, c.indexOf('}', d))
  assert.match(darkRule, /rgba\(255,255,255,\.\d+\)/, 'dark themes need a light overlay; a dark one is invisible on a night-2 card')

  assert.match(c, /\[role="button"\]:not\(\[aria-disabled="true"\]\):active/, 'tappable role=button elements are left out')
  assert.match(c, /\[data-m-press\]/, 'motion.press() has no press answer of its own')
})

test('explicit signals are not dropped for a reduce-motion user', () => {
  const m = read('src/motion/motion.js')
  for (const fn of ['press', 'done', 'roll', 'count', 'pop', 'sweep']) {
    const i = m.indexOf(`  ${fn}(el`)
    assert.ok(i > -1, `${fn}() is gone`)
    const body = m.slice(i, m.indexOf('\n  },', i))
    assert.ok(!/motionOn\(\)/.test(body), `${fn}() still returns early under reduce-motion, so the reduce-motion branch in motion.css can never be reached`)
  }
  const s = m.indexOf('  stagger(el)')
  assert.ok(s > -1 && !/motionOn\(\)/.test(m.slice(s, m.indexOf('\n  },', s))), 'stagger() is still gated')
})

test('an expense save calls the runtime with the shape it has', () => {
  const e = read('src/components/Expenses.jsx')
  assert.ok(!/motion\.done\([^)]*,\s*null\s*,/.test(e), 'motion.done(el, null, {...}) passes null as the options object; the runtime then reads opts.haptic off null and throws on the line that follows')
  assert.equal((e.match(/motion\.done\(submitRef\.current, \{ haptic:false \}\)/g) || []).length, 2, 'an expense save no longer asks for the explicit signal')
  assert.ok(/if \(opts && opts\.haptic !== false\)/.test(read('src/motion/motion.js')), 'the runtime does not survive a missing options object')
})

test('a reduce-motion user still gets the ring and the buzz, and إيقاف still silences it', async () => {
  const g = globalThis
  const before = {}
  for (const k of ['window', 'document', 'navigator', 'localStorage']) before[k] = Object.getOwnPropertyDescriptor(g, k)
  const put = (k, v) => Object.defineProperty(g, k, { value: v, configurable: true, writable: true })
  const buzzes = []
  const marks = []
  let level = 'light'
  put('window', { matchMedia: () => ({ matches: true, addEventListener() {} }), setTimeout: (fn, ms) => { marks.push(ms); return 0 } })
  put('document', { readyState: 'complete', addEventListener() {}, querySelectorAll: () => [] })
  put('navigator', { vibrate: ms => buzzes.push(ms) })
  put('localStorage', { getItem: () => level, setItem() {} })
  try {
    const { motion } = await import('../src/motion/motion.js')
    const el = {
      attrs: new Set(),
      setAttribute(a) { this.attrs.add(a) },
      removeAttribute(a) { this.attrs.delete(a) },
      classList: { add(c) { this.attrs.add(c) } }
    }
    motion.done(el)
    assert.ok(el.attrs.has('data-m-done'), 'done() set nothing under reduce-motion, so motion.css can never show the ring it defines')
    assert.equal(marks[0], 700, 'the done mark has to outlive its animation')
    assert.equal(buzzes.length, 1, 'the tap did not buzz for a reduce-motion user')
    assert.ok(buzzes[0] >= 4 && buzzes[0] <= 20, `haptic out of band: ${buzzes[0]}`)

    level = 'off'
    await new Promise(r => setTimeout(r, 400)) // past the 350 ms "already buzzed" throttle
    motion.done(el)
    assert.equal(buzzes.length, 1, 'إيقاف did not silence the shake')
  } finally {
    for (const k of Object.keys(before)) {
      if (before[k]) Object.defineProperty(g, k, before[k])
      else delete g[k]
    }
  }
})
