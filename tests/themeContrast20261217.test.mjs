import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Audit 2026-12-17: every one of the 13 themes, light + dark + amoled, measured.
// The 12 Pro papers are darker than classic, which silently dropped slate-500,
// brass-deep and raw brand text under 4.5:1 on the page (they still passed on white cards).
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const cr = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const tri = (body, name) => { const m = body.match(new RegExp(`--${name}:\\s*(\\d+) (\\d+) (\\d+)`)); return m ? m.slice(1).map(Number) : null }
const root = css.match(/:root, \[data-theme="classic"\] \{([\s\S]*?)\n\}/)[1]
const themes = { classic: root }
for (const [, name, body] of css.matchAll(/\[data-theme="(\w+)"\]\s*\{([^}]*)\}/g)) if (name !== 'classic') themes[name] = body
const tok = (body, name) => tri(body, name) || tri(root, name)
const W = [255, 255, 255], darkWash = [16, 44, 48]

test('13 themes present', () => assert.equal(Object.keys(themes).length, 13))

test('light text tokens clear 4.5 on every theme paper and wash', () => {
  for (const [name, body] of Object.entries(themes)) {
    const paper = tok(body, 'c-paper'), wash = tok(body, 'c-mint-wash')
    assert.ok(cr(tok(body, 'c-ink'), paper) >= 4.5, `${name} ink/paper`)
    assert.ok(cr(W, tok(body, 'c-brand')) >= 4.5, `${name} white/brand`)
    assert.ok(cr(tok(body, 'c-brand-ink'), paper) >= 4.5, `${name} brand-ink/paper`)
    assert.ok(cr(tok(body, 'c-brand-ink'), wash) >= 4.5, `${name} brand-ink/wash`)
    assert.ok(cr([0x54, 0x65, 0x78], paper) >= 4.5, `${name} slate-500/paper`)
    assert.ok(cr(tok(body, 'c-brass-deep'), paper) >= 4.5, `${name} brass-deep/paper`)
  }
})

test('dark and amoled text tokens clear 4.5 on night, night-2, dark wash, black', () => {
  for (const [name, body] of Object.entries(themes)) {
    const night = tok(body, 'c-night'), night2 = tok(body, 'c-night-2'), bl = tok(body, 'c-brand-light')
    assert.ok(cr([0xE8, 0xF1, 0xEF], night) >= 4.5, `${name} ink/night`)
    assert.ok(cr(bl, night) >= 4.5 && cr(bl, night2) >= 4.5, `${name} brand-light/night`)
    assert.ok(cr(bl, darkWash) >= 4.5, `${name} brand-light/dark-wash`)
    assert.ok(cr(W, darkWash) >= 4.5, `${name} white/dark-wash`)
    assert.ok(cr(tok(body, 'c-mint'), darkWash) >= 4.5, `${name} mint/dark-wash`)
    assert.ok(cr(bl, [0, 0, 0]) >= 4.5, `${name} brand-light/amoled`)
  }
})

test('light brand text uses brand-ink, dark wash stays dark', () => {
  assert.match(css, /html:not\(\.dark\) \.text-brand/)
  assert.match(css, /\.dark \{[^}]*--c-mint-wash: 16 44 48;/s)
  assert.match(css, /html\.amoled\.dark[^}]*--c-night: 0 0 0;/s)
})
