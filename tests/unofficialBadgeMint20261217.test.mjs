import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Colour research 2026-12-17: the repeated «غير رسمي» badge is a status, not an alarm.
// Mint wash + teal edge + nile text; gold is reserved for the next prayer and its
// progress bar. Every surface pair is measured, all 13 themes, light and dark.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const quality = readFileSync(new URL('../src/components/PlaceLocationQuality.jsx', import.meta.url), 'utf8')
const microbus = readFileSync(new URL('../src/components/MicrobusLines.jsx', import.meta.url), 'utf8')
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const cr = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const tri = (body, name) => { const m = body.match(new RegExp(`--${name}:\\s*(\\d+) (\\d+) (\\d+)`)); return m ? m.slice(1).map(Number) : null }
const root = css.match(/:root, \[data-theme="classic"\] \{([\s\S]*?)\n\}/)[1]
const themes = { classic: root }
for (const [, name, body] of css.matchAll(/\[data-theme="(\w+)"\]\s*\{([^}]*)\}/g)) if (name !== 'classic') themes[name] = body
const tok = (body, name) => tri(body, name) || tri(root, name)
const W = [255, 255, 255], darkWash = [16, 44, 48]

test('unofficial badges wear mint/teal/nile, never amber/gold', () => {
  assert.match(quality, /warn:'bg-mint-wash text-nile border-brand dark:text-white dark:border-brand-light'/)
  assert.match(microbus, /data-testid="microbus-badge" className="[^"]*border-brand bg-mint-wash[^"]*text-nile dark:border-brand-light dark:text-white"/)
  assert.doesNotMatch(quality, /amber/)
  assert.doesNotMatch(microbus, /amber/)
})

test('badge surface pairs clear AA text and 3:1 edge in all 13 themes', () => {
  assert.equal(Object.keys(themes).length, 13)
  for (const [name, body] of Object.entries(themes)) {
    const wash = tok(body, 'c-mint-wash')
    assert.ok(cr(tok(body, 'c-nile'), wash) >= 4.5, `${name} nile text / mint wash`)
    assert.ok(cr(tok(body, 'c-brand'), wash) >= 3, `${name} teal edge / mint wash`)
    assert.ok(cr(W, darkWash) >= 4.5, `${name} white text / dark wash`)
    assert.ok(cr(tok(body, 'c-brand-light'), darkWash) >= 3, `${name} teal edge / dark wash`)
  }
})
