import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const charts = readFileSync(new URL('../src/AdminCharts.jsx', import.meta.url), 'utf8')

// The active nav item was a cyan-to-violet gradient among flat items, and the KPI tiles carried a
// cyan-violet-fuchsia ramp. Both are colours the product does not own: every accent on the dashboard
// must be the brand token or a section identity.
test('the active nav item is the brand tint, not a gradient', () => {
  const pill = css.slice(css.indexOf('.rf-admin-shell .rf-admin-sidebar button[aria-current="page"]'))
  const block = pill.slice(0, pill.indexOf('}'))
  assert.match(block, /background: rgb\(var\(--c-brand\) \/ \.30\) !important/)
  assert.doesNotMatch(block, /gradient/)
  for (const hex of ['#22D3EE', '#8B5CF6', '#D946EF', '#67E8F9', '#C4B5FD']) {
    assert.ok(!css.includes(hex), `${hex} is off-palette and still in the stylesheet`)
  }
})

test('the KPI tiles use the brand token for the bar and the number', () => {
  assert.match(css, /\.rf-a-stat::after \{[^}]*background: rgb\(var\(--c-brand\)\)/)
  assert.match(css, /\.rf-a-stat \.rf-a-stat-num bdi \{\n  display: inline-block;\n  color: rgb\(var\(--c-brand-light\)\);/)
})

test('the charts use the two section identities, not the old off-palette blues', () => {
  assert.ok(!charts.includes('#168B78') && !charts.includes('#6488B9'))
  assert.ok(charts.includes('#4F8D71'), 'user growth is مواصلات')
  assert.ok(charts.includes('#6083B2'), 'daily activity is ورقك')
})
