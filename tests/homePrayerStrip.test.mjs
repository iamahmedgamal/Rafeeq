import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The home prayer card, 7 Dec. Ahmed rejected the two pills under it and drew the shape himself: one thin light
// strip fused to the card's bottom edge, the place and the temperature at its right end, and the trip as a bare
// row under it. 8 Dec: the dollar rate left the strip and became its own bare row under the trip.
// These assertions hold the numbers and the two runs that cannot be left to a stylesheet: the isolate around
// «13°» and around «54.12», and the currency label never separating from its number.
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
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*font-size:\s*13px/.test(css), 'location text on the strip is at least 13px')
  assert.ok(/\.rf-trip-row\s*\{[^}]*height:\s*34px/.test(css), 'trip row is 34dp')
  assert.ok(/\.rf-trip-row\s*\{[^}]*margin-top:\s*8px/.test(css), 'trip row sits 8dp under the strip')
  assert.equal(/\.rf-trip-row\s*\{[^}]*background/.test(css), false, 'the trip row carries no fill')
})

test('the prayer card and strip use the identity surface with white text', () => {
  assert.ok(/\.rf-prayer-body\s*\{[^}]*background:\s*rgb\(var\(--c-nile\)\);\s*color:\s*#fff/.test(css))
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background:\s*rgb\(var\(--c-nile\)\);\s*color:\s*#fff/.test(css))
  assert.ok(/\.rf-prayer-body\s*\*,\s*\.rf-prayer-strip\s*\*\s*\{[^}]*color:\s*#fff\s*!important/.test(css), 'local text colors cannot darken descendants')
})

test('white prayer-card text clears AA contrast against every Nile token in every theme', () => {
  const colors=[...css.matchAll(/--c-nile:\s*(\d+)\s+(\d+)\s+(\d+)/g)].map(m=>m.slice(1).map(Number))
  assert.ok(colors.length>=10, 'all identity theme tokens are included')
  for(const rgb of colors) assert.ok(contrast([255,255,255],rgb)>=4.5, `white text contrast fails on rgb(${rgb.join(' ')})`)
  assert.ok(/--rf-card-2nd-ink:\s*#FFFFFF/i.test(css))
  assert.ok(/--rf-fasting-ink:\s*#FFFFFF/i.test(css))
  assert.ok(/--rf-card-amber-track:\s*rgb\(255 255 255 \/ \.30\)/.test(css))
  assert.ok(/--rf-card-amber:\s*#fff/i.test(css))
  assert.ok(/border-bottom:\s*1px solid rgb\(255 255 255 \/ \.18\)/.test(css))
})

test('the two runs are isolated and the currency label cannot separate from its number', () => {
  assert.ok(home.includes('const LRI=\'\\u2066\', PDI=\'\\u2069\''), 'the isolate pair is written as escapes, not invisible characters')
  assert.ok(home.includes('`${stripPlace} ${LRI}${weather.temp}°${PDI}`'), 'the temperature is isolated, degree sign U+00B0')
  assert.ok(home.includes('= {LRI}{homeRate}{PDI} ج.م'), 'the rate is isolated and stays one unit')
  assert.ok(home.includes('data-testid="home-rate-row"'), 'the rate is its own tap target, in its own row')
  assert.ok(/home-rate-row[\s\S]{0,200}openPortal\('abroad',\{section:'currency'\}\)/.test(home), 'and it opens العملات')
  assert.ok(/\.rf-prayer-strip-end\s*\{[^}]*white-space:\s*nowrap/.test(css), 'neither end may wrap mid-number')
})

test('the pills are gone, the weather condition left the home, and the trip is a row of its own', () => {
  assert.equal(home.includes('home-fx-original'), false, 'the dollar pill is gone')
  assert.equal(home.includes('الدولار يساوي'), false, 'the pill wording is gone')
  assert.equal(home.includes('غائم'), false, 'the weather condition left the home')
  assert.equal(home.includes('rf-today'), false, 'the navy card is gone')
  assert.ok(home.includes('data-testid="home-prayer-strip"'))
  assert.ok(home.indexOf('data-testid="home-trip-row"') > home.indexOf('data-testid="home-prayer-strip"'), 'the trip row comes after the card')
  const strip = home.slice(home.indexOf('data-testid="home-prayer-strip"'), home.indexOf('data-testid="home-trip-row"'))
  assert.equal(strip.includes('home-rate-row'), false, 'the currency line is no longer inside the card strip')
  assert.ok(home.indexOf('data-testid="home-rate-row"') > home.indexOf('data-testid="home-trip-row"'), 'the rate row sits under the card, after the trip row')
})
