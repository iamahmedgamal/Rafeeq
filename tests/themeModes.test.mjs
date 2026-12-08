import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const css = read('src/index.css')
const tutorial = read('src/components/SectionTutorial.jsx')
const brandMark = read('src/components/BrandMark.jsx')
const payLogos = read('src/components/PayBrandLogos.jsx')
const transitMap = read('src/components/TransitMap.jsx')
const emergency = read('src/components/EmergencyCard.jsx')

// A surface that looks themed in code and renders a light box is the failure this file guards: every element
// touched here must carry the class for the mode it is in, and must not be overridden by an inline colour.

test('the tutorial sheet follows the mode instead of borrowing the border colour', () => {
  assert.ok(tutorial.includes('rf-sheet-surface'), 'the tutorial panel is marked as its own surface')
  assert.ok(tutorial.includes('dark:bg-night-line'), 'dark keeps the panel it has today')
  assert.match(css, /html\.amoled \.rf-sheet-surface\s*\{\s*background-color: rgb\(var\(--c-night-2\)\)/, 'AMOLED paints the sheet as a card surface, not #262626')
})

test('a brand logo plate is light enough for the artwork and still follows the mode', () => {
  assert.ok(!brandMark.includes("|| '#ffffff'"), 'no inline white default that beats every class')
  assert.ok(brandMark.includes('rf-logo-plate'), 'the plate carries the mode class')
  assert.ok(!/className="[^"]*\bbg-white\b/.test(brandMark), 'and no hardcoded bg-white on the same element')
  assert.ok(payLogos.includes('rf-logo-plate'), 'the payment marks sit on the same plate')
  assert.match(css, /^\.rf-logo-plate \{ background-color: #FFFFFF; \}$/m, 'light is unchanged white')
  assert.match(css, /^html\.dark \.rf-logo-plate \{ background-color: #EDEFEE; \}$/m, 'dark dims the plate')
  assert.match(css, /^html\.amoled \.rf-logo-plate \{ background-color: #E4E6E5; \}$/m, 'AMOLED dims it further')
})

test('the full-screen transit map is not a white screen in dark or AMOLED', () => {
  assert.ok(transitMap.includes('bg-white p-3 dark:bg-night'), 'the full-screen shell follows dark and AMOLED')
  assert.ok(transitMap.includes('dark:border-night-line dark:bg-night-2 dark:text-slate-100'), 'the map plate follows dark and AMOLED')
  assert.ok(transitMap.includes('dark:bg-night/95 dark:text-white'), 'the map header follows dark and AMOLED')
})

test('AMOLED is a mode, not a dark skin: cards reach true black and keep an edge', () => {
  assert.match(css, /html\.amoled \{[^}]*--c-night-2: 0 0 0;/, 'cards are true black in AMOLED')
  assert.match(css, /html\.amoled \.bg-night-2 \{ outline: 1px solid #1c1c1c; outline-offset: -1px; \}/, 'and a hairline keeps them apart')
})

test('things that must not invert are left alone', () => {
  assert.ok(emergency.includes('mx-auto h-60 w-60 rounded-xl bg-white p-2'), 'the QR code keeps its light quiet zone')
  assert.ok(!emergency.includes('mx-auto h-60 w-60 rounded-xl bg-white p-2 dark:bg'), 'and is never repainted by a mode')
})
