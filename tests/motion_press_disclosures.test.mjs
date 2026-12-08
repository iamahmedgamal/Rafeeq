// A <summary> is the one control in the tree that was still answering with nothing of its own:
// pressing it toggles the disclosure, but the press itself gave no feedback. Measured on the
// deployed build (630ca4ca): 55 disclosure rows across 6 screens had no :active change in any
// computed property, while every button, link and role=button on the same screens did. This
// test pins the fill onto summary, in both themes, in the list that reduce-motion cannot take away.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync('src/motion/motion.css', 'utf8')

test('a disclosure row answers on press', () => {
  const i = css.indexOf('button:not(:disabled):active,')
  assert.ok(i > -1, 'the always-on press fill list is gone')
  const list = css.slice(i, css.indexOf('}', i))
  assert.match(list, /(^|\n)summary:active,/, 'summary lost its press answer')
  assert.match(list, /rgba\(0,0,0,\.08\)/, 'the disclosure press answer is not the app fill')
})

test('dark themes answer too', () => {
  const d = css.indexOf('.dark button:not(:disabled):active,')
  assert.ok(d > -1, 'the dark press fill list is gone')
  const list = css.slice(d, css.indexOf('}', d))
  assert.match(list, /\.dark summary:active,/, 'dark themes have no press answer on disclosures')
  assert.match(list, /rgba\(255,255,255,\.09\)/, 'dark themes need a light overlay')
})

test('the disclosure answer survives reduce-motion', () => {
  const i = css.indexOf('summary:active,')
  const reduceStart = css.indexOf('@media (prefers-reduced-motion: reduce)')
  assert.ok(reduceStart > -1)
  assert.ok(i > reduceStart, 'the disclosure press answer sits inside the reduce-motion block')
})
