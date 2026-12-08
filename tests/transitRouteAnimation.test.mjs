import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the route result arrives as a card, and its steps follow one another', () => {
  const css = read('src/index.css')
  const comp = read('src/components/MetroRouteSummary.jsx')
  assert.match(css, /@keyframes rf-route-in/)
  assert.match(css, /\.rf-route-step \{ animation: rf-route-in/)
  assert.match(css, /\.rf-route-card \{ animation: rf-route-in/)
  assert.match(comp, /className="rf-route-card overflow-hidden rounded-3xl/, 'the summary card uses the entrance')
  assert.match(comp, /className="rf-route-step"/, 'each step keeps its staggered entrance')
  assert.match(comp, /animationDelay: `\$\{Math\.min\(index,9\)\*70\}ms`/, 'the stagger is unchanged')
})

test('reduced motion still wins', () => {
  const css = read('src/index.css')
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\* \{ transition: none !important; animation: none !important; \}/)
})
