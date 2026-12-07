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

  assert.match(c, /\.rf-tap:active/)
  assert.match(c, /\.rf-press:active/)
  assert.match(c, /\[role="button"\]:not\(\[aria-disabled="true"\]\):active/)
  assert.match(c, /\[data-m-press\]/)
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

// Measured the same way, pressed, in the three themes: the gradient button did not move at all
// (dE 0.0) because index.css paints it with `background: var(--rf-grad) !important`. Stacking the
// overlay in front of the gradient inside the same declaration moves it dE 2.3-7.3 and keeps the
// gradient (span 21.6 -> 19.3-19.7), with no contrast cost: both layers sit under the label.
test('a control that paints its own background still answers, and keeps its gradient', () => {
  const c = read('src/index.css')
  const i = c.indexOf('.rf-grad-btn:not(:disabled):active')
  assert.ok(i > -1, 'the gradient button, which paints over the press answer, has none of its own')
  const rule = c.slice(i, c.indexOf('}', i))
  assert.match(c, /\.rf-grad-btn \{ transition: background-image \.14s/, 'the gradient press has no 140 ms ramp')
  assert.match(rule, /linear-gradient\(rgba\(0,0,0,\.\d+\)/, 'the press answer on the gradient button is not a fill change')
  assert.match(rule, /var\(--rf-grad\)/, 'the press answer replaces the gradient instead of stacking over it')
  assert.match(rule, /!important/, 'index.css sets the gradient with !important, so the press answer has to outrank it')

  const d = c.indexOf('.dark .rf-grad-btn:not(:disabled):active')
  assert.ok(d > -1, 'dark themes have no press answer on the gradient button')
  const darkRule = c.slice(d, c.indexOf('}', d))
  assert.match(darkRule, /rgba\(255,255,255,\.\d+\)/, 'dark themes need a light overlay; a dark one is invisible on the gradient')
  assert.match(darkRule, /var\(--rf-grad\)/, 'the dark press answer drops the gradient')

  // Eleven sites use it. If the class is renamed the rules above stop matching silently.
  const used = ['src/App.jsx', 'src/components/Community.jsx'].map(read).join('\n')
  assert.equal((used.match(/rf-grad-btn/g) || []).length, 11, 'the gradient button class moved or was renamed, so its press answer no longer applies')
})

// Pressed with a real mouse press in Chrome, three themes, current main against this rule:
// a bg-brand action link 0.0 -> 3.3 (light) and 4.6 (dark, AMOLED); a bordered bg-paper link
// 0.0 -> 6.1-8.3; the service row div 0.1 -> 6.4-7.7; the plain button unchanged at 3.4-4.6,
// which is what shows the harness measures at all. An inline text link in a sentence stays at
// 0.0 on purpose: a link inside a paragraph that dims under the thumb reads as a bug.
// 27 of the 111 anchors in the app paint a background; none of them is an underlined inline link.
test('an action link answers on press, and an inline text link does not', () => {
  // Main stylesheet owns anchor selectors because the served motion CSS dropped them.
  const c = read('src/index.css')
  assert.match(c, /a\[href\]\[class\*="bg-"\]:not\(\[aria-disabled="true"\]\):active/)
  assert.match(c, /\.dark a\[href\]\[class\*="bg-"\]:not\(\[aria-disabled="true"\]\):active/)
  assert.ok(!/(^|,\s*)a\[href\]:active/.test(c), 'the press answer reaches every anchor, inline links in a sentence included')
  const motion = read('src/motion/motion.css')
  const i = motion.indexOf('button:not(:disabled):active')
  const rule = motion.slice(i, motion.indexOf('{', i))
  assert.match(rule, /\.rf-tap:active/)
  assert.match(rule, /\.rf-press:active/)
  assert.doesNotMatch(rule, /a\[href\]\[class\*="bg-"\]/, 'anchor selector is duplicated in motion.css')
  const darkStart = motion.indexOf('.dark button:not(:disabled):active')
  const darkRule = motion.slice(darkStart,motion.indexOf('{',darkStart))
  assert.match(darkRule, /\.dark \.rf-tap:active/)
  assert.doesNotMatch(darkRule, /\.dark a\[href\]\[class\*="bg-"\]/, 'dark anchor selector is duplicated in motion.css')

  // The one genuinely silent control the classification found: a div row that opens a service,
  // with no press class of its own, so no selector above can reach it.
  assert.match(read('src/App.jsx'), /className=\{cardCls\+'[^']*rf-tap/,
    'the service row that opens a service has no press class')
})

// Pressed with no rule at all, the vault thumbnail is dE 0.0 in all three themes. The fill answer
// cannot reach it: an overlay painted behind an <img> is invisible. A dim on the image itself reads
// at dE 5.1 light / 5.3 dark / 5.3 AMOLED at .88, inside the 3.7-10.9 band the fill moves every
// other control by, and there is no label to cost contrast to.
test('the document thumbnail answers on press too', () => {
  const v = read('src/components/Vault.jsx')
  const i = v.indexOf('onClick={()=>setView(d)}')
  assert.ok(i > -1, 'the vault thumbnail no longer opens the document')
  const tag = v.slice(v.lastIndexOf('<img', i), v.indexOf('/>', i))
  assert.match(tag, /active:opacity-/, 'the thumbnail is an image, so the fill rule never reaches it and it has no press answer')
})

// The admin data table opens a record when the row is tapped, and the row is a <tr>: no role, no
// press class, so every rule above walked past it. Pressed with no rule it is dE 0.0 in the three
// themes (background-image: none); with the fill it moves 6.8 light / 8.5 dark / 8.5 AMOLED, the
// same numbers the mobile card and the buttons get. Fill only, no scale: a row that shrinks inside
// a bordered table reads as a layout bug, because the cells around it do not move with it. That
// difference is deliberate and recorded here.
test('a non-native row answers with the fill and does not scale', () => {
  const c = read('src/motion/motion.css')
  const i = c.indexOf('button:not(:disabled):active')
  const rule = c.slice(i, c.indexOf('{', i))
  assert.match(rule, /\.rf-press-row:active/, 'a table row that opens a record has no press answer')
  const d = c.indexOf('.dark button:not(:disabled):active')
  assert.match(c.slice(d, c.indexOf('{', d)), /\.dark \.rf-press-row:active/, 'dark themes have no press answer for the row')
  const scale = c.slice(0, c.indexOf('The press answer that is always there'))
  assert.ok(!/\.rf-press-row/.test(scale), 'the row was put in the scale block; it has to answer with the fill only')
  const ui = read('src/admin/ui.jsx')
  assert.match(ui, /onRowClick && 'rf-press-row/, 'the admin table row lost the class the rule matches')
})


test('the gradient button scales on press like the rest of the app', () => {
  const c = read('src/motion/motion.css')
  const group = c.slice(c.indexOf('.rf-tap, .rf-press, .rf-service-card'), c.indexOf('}', c.indexOf('.rf-tap, .rf-press, .rf-service-card')))
  assert.match(group, /\.rf-grad-btn/, 'the gradient button has no release ramp')
  const press = c.slice(c.indexOf('.rf-tap:active, .rf-press:active'), c.indexOf('}', c.indexOf('.rf-tap:active, .rf-press:active')))
  assert.match(press, /\.rf-grad-btn:active/, 'the gradient button does not scale on press')
  assert.match(press, /scale\(\.97\)/, 'the gradient button press scale is not the app value')
  assert.match(read('src/index.css'), /\.rf-grad-btn:active, \[data-m-press\] \{ transform: none !important; \}/, 'reduce-motion still scales the gradient button')
})
