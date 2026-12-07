import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The home prayer card, 7 Dec. Ahmed rejected the two pills under it and drew the shape himself: one thin light
// strip fused to the card's bottom edge, the place and the temperature at its right end, the dollar rate at its
// left, and the trip as a bare row under it. These assertions hold the numbers and the two runs that cannot be
// left to a stylesheet: the isolate around «13°» and around «54.12», and the currency label never separating
// from its number.
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

const LRI = '\u2066'
const PDI = '\u2069'

const srgb = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const lum = rgb => 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2])
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const token = name => (css.match(new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1]

// The three fills the card body actually composites to: rgb(var(--c-mint-wash) / .30) over each mode's page.
const BODY = { light: [229, 237, 233], dark: [75, 93, 94], black: [68, 73, 71] }

test('the card is one object: 134dp of body, 28dp of strip, then a bare 34dp trip row', () => {
  assert.ok(/\.rf-prayer-body\s*\{[^}]*height:\s*134px/.test(css), 'card body is 134dp')
  assert.ok(/\.rf-prayer-body\s*\{[^}]*border-radius:\s*20px 20px 0 0/.test(css), 'card keeps its top corners')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*height:\s*28px/.test(css), 'strip is 28dp')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*border-radius:\s*0 0 20px 20px/.test(css), 'strip squares the join and rounds the bottom')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*padding:\s*0 15px/.test(css), 'strip side padding is 15dp')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*font-size:\s*12px/.test(css), 'strip text is 12sp, the floor R6 and R66 set')
  assert.ok(/\.rf-trip-row\s*\{[^}]*height:\s*34px/.test(css), 'trip row is 34dp')
  assert.ok(/\.rf-trip-row\s*\{[^}]*margin-top:\s*8px/.test(css), 'trip row sits 8dp under the strip')
  assert.equal(/\.rf-trip-row\s*\{[^}]*background/.test(css), false, 'the trip row carries no fill')
})

test('the strip is the light surface in every mode, on a token no mode rewrites', () => {
  assert.equal(token('rf-strip'), '#F0F4F2')
  const rewrites = css.split('\n').filter(line => /--rf-strip\s*:/.test(line))
  assert.equal(rewrites.length, 1, 'a mode must not rewrite the strip fill')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background:\s*var\(--rf-strip\)/.test(css))
  assert.ok(contrast(hex('#5B6B68'), hex('#F0F4F2')) >= 4.5, 'strip ink clears 4.5:1 on the strip')
})

test('every ink on the card clears 4.5:1 on the fill it sits on, in all three modes', () => {
  const inks = ['rf-card-ink', 'rf-card-2nd-ink', 'rf-fasting-ink']
  for (const name of inks) {
    assert.ok(token(name), name + ' has a value')
    for (const [i, mode] of ['light', 'dark', 'black'].entries()) {
      const value = css.match(new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})', 'g'))
      // :root first, then .dark, then html.amoled — one value per mode, in that order.
      assert.equal(value.length, 3, name + ' has one value per mode')
      const colour = hex(value[i].split(':')[1].trim())
      const measured = contrast(colour, BODY[mode])
      assert.ok(measured >= 4.5, name + ' in ' + mode + ' measures ' + measured.toFixed(2) + ':1')
    }
  }
})

test('the body wash is 30% by day and 20% at night, and the strip keeps its own fill', () => {
  assert.ok(/--rf-card-wash:\s*\.30/.test(css))
  const values = css.match(/--rf-card-wash:\s*\.\d+/g)
  assert.equal(values.length, 3, 'one wash per mode')
  assert.equal(values[1].includes('.20'), true, 'dark drops to 20%')
  assert.equal(values[2].includes('.20'), true, 'black drops to 20%')
  assert.ok(/\.rf-prayer-body\s*\{[^}]*background:\s*rgb\(var\(--c-mint-wash\) \/ var\(--rf-card-wash\)\)/.test(css))
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background:\s*var\(--rf-strip\)/.test(css), 'the strip is not the body wash')
})

test('the amber is its own token per mode, and the bar has a track to read against', () => {
  assert.ok(token('rf-card-amber'))
  assert.ok(/--rf-card-amber-track:\s*rgba\(122,78,18,\.20\)/.test(css))
  assert.ok(/--rf-card-amber-track:\s*rgba\(232,184,122,\.20\)/.test(css))
  assert.ok(/--rf-card-amber-track:\s*rgba\(224,174,110,\.20\)/.test(css))
  assert.equal(css.includes('#F4B94224'), false, 'the old halo is gone')
  assert.equal(/#EFC964/.test(css), false, 'the gold drawn against the navy card is dead')
})

test('the two runs are isolated and the currency label cannot separate from its number', () => {
  assert.ok(home.includes('const LRI=\'\\u2066\', PDI=\'\\u2069\''), 'the isolate pair is written as escapes, not invisible characters')
  assert.ok(home.includes('`${stripPlace} ${LRI}${weather.temp}°${PDI}`'), 'the temperature is isolated, degree sign U+00B0')
  assert.ok(home.includes('`دولار = ${LRI}${stripRate}${PDI} ج.م`'), 'the rate is isolated and stays one unit')
  assert.ok(home.includes('data-testid="home-rate-link"'), 'the rate end is its own tap target')
  assert.ok(/home-rate-link[\s\S]{0,200}openPortal\('abroad',\{section:'currency'\}\)/.test(home), 'and it opens العملات')
  assert.ok(/\.rf-prayer-strip-end\s*\{[^}]*white-space:\s*nowrap/.test(css), 'neither end may wrap mid-number')
})

test('the pills are gone, the weather condition left the home, and the trip is a row of its own', () => {
  assert.equal(home.includes('home-fx-original'), false, 'the dollar pill is gone')
  assert.equal(home.includes('الدولار يساوي'), false, 'the pill wording is gone')
  assert.equal(home.includes('غائم'), false, 'the weather condition left the home')
  assert.equal(home.includes('rf-today'), false, 'the navy card is gone')
  assert.ok(home.includes('data-testid="home-prayer-strip"'))
  assert.ok(home.indexOf('data-testid="home-trip-row"') > home.indexOf('data-testid="home-prayer-strip"'), 'the trip row comes after the card')
})
