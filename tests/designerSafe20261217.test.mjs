// Designer review 2026-12-17, the safe part only: landing text is never under 12px,
// its muted grey clears 4.5:1 on porcelain, and the slate scale is the brand's
// greenish grey (blue cast <= 6 levels) at the same luminance tier per step.
// Radius unification and gold reduction deliberately wait for screenshots.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const tw = readFileSync(new URL('../tailwind.config.js', import.meta.url), 'utf8')

const lum = ([r, g, b]) => [r, g, b]
  .map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))

test('landing descriptive and footer text is at least 12px', () => {
  const selectors = ['.rf-proof', '.rf-art-note small', '.rf-intro-strip span', '.rf-steps small',
    '.rf-install-card small', '.rf-privacy p', '.rf-footer-brand small', '.rf-footer-links', '.rf-footer > p']
  for (const sel of selectors) {
    const rule = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{[^}]*font-size: ([0-9.]+)px'))
    assert.ok(rule, sel + ' rule exists')
    assert.ok(Number(rule[1]) >= 12, sel + ' is ' + rule[1] + 'px')
  }
})

test('landing muted grey clears 4.5:1 on porcelain and white', () => {
  for (const weak of ['#708083', '#718083', '#778689', '#849194', '#879396'])
    assert.ok(!css.includes(weak), weak + ' is gone')
  assert.ok(contrast(hex('52707A'), hex('F4F7F6')) >= 4.5)
  assert.ok(contrast(hex('52707A'), hex('FFFFFF')) >= 4.5)
})

test('slate scale is brand greenish grey at the old luminance tiers', () => {
  const old = { 50: 'F8FAFC', 100: 'F1F5F9', 200: 'E2E8F0', 300: 'CBD5E1', 400: '94A3B8', 500: '64748B', 600: '475569', 700: '334155', 800: '1E293B', 900: '0F172A' }
  for (const [step, oldHex] of Object.entries(old)) {
    const m = tw.match(new RegExp(step + ": 'rgb\\((\\d+) (\\d+) (\\d+) / <alpha-value>\\)'"))
    assert.ok(m, 'slate-' + step + ' defined with alpha form')
    const rgb = m.slice(1).map(Number)
    assert.ok(rgb[2] - rgb[1] <= 6, 'slate-' + step + ' has no blue cast')
    assert.ok(Math.abs(lum(rgb) - lum(hex(oldHex))) < 0.02, 'slate-' + step + ' keeps its tier')
  }
})
