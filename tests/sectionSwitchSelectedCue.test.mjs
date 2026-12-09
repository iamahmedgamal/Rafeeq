import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/ui/StateViews.jsx', import.meta.url), 'utf8')

// 9 Dec (app-screens pass, Ahmed): the selected section is «you are here», not «press me». It stopped being a solid
// nile pill because that made every screen carry a second accent beside its primary action. The requirement that
// replaced it: the state is still visible without colour alone (a ring and a heavier weight), still exposed to
// assistive tech, and no longer a filled accent block.
test('a selected section tile reads as current, not as the thing to press', () => {
  const start = src.indexOf('{options.map(([key, name, Icon])')
  const label = src.slice(start, src.indexOf('</div>', start))
  assert.ok(label.includes('aria-pressed={selected}'), 'the state is exposed to assistive tech')
  assert.ok(!label.includes('underline'), 'the active tab has no underline')
  assert.match(src, /selected \? 'bg-white text-nile font-extrabold ring-1 ring-nile/, 'the active state is a ring, not a fill')
  assert.ok(!/selected \? 'bg-nile/.test(src), 'the active state is not a solid accent fill')
})
