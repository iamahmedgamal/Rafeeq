import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The home prayer card, 7 Dec. Ahmed rejected the two pills under it and drew the shape himself: one light strip
// fused to the card's bottom edge, the place and the temperature at one end. 8 Dec: he said the card looked empty
// underneath, so the strip is now a drawn surface (horizon wash + skyline) and the dollar rate sits on that same
// line, beside the place, instead of alone in a bare row under the card.
// These assertions hold the numbers and the two runs that cannot be left to a stylesheet: the isolate around
// «13°» and around «54.12», and the currency label never separating from its number.
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

const LRI = '\u2066'
const PDI = '\u2069'

const srgb = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const lum = rgb => 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2])
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

test('the card is one object: 134dp of body, a 34dp strip, then a bare 34dp trip row', () => {
  assert.ok(/\.rf-prayer-body\s*\{[^}]*height:\s*134px/.test(css), 'card body is 134dp')
  assert.ok(/\.rf-prayer-body\s*\{[^}]*border-radius:\s*20px 20px 0 0/.test(css), 'card keeps its top corners')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*height:\s*34px/.test(css), 'strip is 34dp, tall enough for both ends on one line')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*border-radius:\s*0 0 20px 20px/.test(css), 'strip squares the join and rounds the bottom')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*padding:\s*0 15px/.test(css), 'strip side padding is 15dp')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*font-size:\s*13px/.test(css), 'location text on the strip is at least 13px')
  assert.ok(/\.rf-trip-row\s*\{[^}]*height:\s*34px/.test(css), 'trip row is 34dp')
  assert.ok(/\.rf-trip-row\s*\{[^}]*margin-top:\s*8px/.test(css), 'trip row sits 8dp under the strip')
  assert.equal(/\.rf-trip-row\s*\{[^}]*background/.test(css), false, 'the trip row carries no fill')
})

test('the strip is a drawn surface, not a bare band', () => {
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background-color:\s*rgb\(var\(--c-nile\)\)/.test(css), 'the strip keeps the identity fill')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background-image:\s*url\("data:image\/svg\+xml,/.test(css), 'the strip carries a drawn skyline')
  // 9 Dec: the requirement changed. The skyline was a 160dp tile repeated along the strip; on a 358dp strip that is
  // 2.24 repeats, so the third one was sliced through a dome at the card's right edge and the shapes ran under the
  // place label. It is now one drawing authored at the card's width, drawn once, with a flat end above the ground
  // line on both sides so the place and the rate each sit on plain nile.
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background-repeat:\s*no-repeat,\s*no-repeat/.test(css), 'the skyline is one drawing: nothing repeats, so no dome is sliced at the card edge')
  // 9 Dec: the requirement changed. The drawing was 34dp tall in a 33dp padding box and bottom-anchored, so its top
  // 1dp was outside the box and the dome crowns sat against the strip's top edge. It is authored at 358x38 with the
  // skyline 4 units lower and drawn at 100% 100%, so it maps onto the box exactly and nothing is clipped.
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*background-size:\s*100% 100%/.test(css), 'the drawing fills the strip box exactly, so no edge of it is clipped')
  assert.ok(/viewBox='0 0 358 38'/.test(css), 'the skyline is authored at the card width, not tiled from a narrow strip')
  assert.ok(/transform='translate\(0,4\)'/.test(css), 'the skyline sits 4 units lower, so its crowns clear the strip\u2019s top edge')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*linear-gradient\(180deg/.test(css), 'a horizon wash gives the strip a top and a foot')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*box-shadow:\s*inset 0 1px 0/.test(css), 'the join to the body is a hairline, not a gap')
  assert.ok(/\.rf-prayer-strip\s*\{[^}]*color:\s*#fff/.test(css))
})

test('white prayer-card text clears AA contrast against every Nile token in every theme', () => {
  const colors=[...css.matchAll(/--c-nile:\s*(\d+)\s+(\d+)\s+(\d+)/g)].map(m=>m.slice(1).map(Number))
  assert.ok(colors.length>=10, 'all identity theme tokens are included')
  for(const rgb of colors) assert.ok(contrast([255,255,255],rgb)>=4.5, `white text contrast fails on rgb(${rgb.join(' ')})`)
  assert.ok(/--rf-card-2nd-ink:\s*#FFFFFF/i.test(css))
  assert.ok(/--rf-fasting-ink:\s*#FFFFFF/i.test(css))
  // 9 Dec: the requirement changed. The track was 30% white, which read as a second panel beside the 100% white
  // fill with a hard edge at x=282 (390) / x=259 (360). It is a groove now, so the fill is the only bright segment.
  assert.ok(/--rf-card-amber-track:\s*rgb\(255 255 255 \/ \.14\)/.test(css))
  assert.ok(/--rf-card-amber:\s*#fff/i.test(css))
  assert.ok(/border-bottom:\s*1px solid rgb\(255 255 255 \/ \.18\)/.test(css))
})

test('the two runs are isolated and the currency label cannot separate from its number', () => {
  assert.ok(home.includes('const LRI=\'\\u2066\', PDI=\'\\u2069\''), 'the isolate pair is written as escapes, not invisible characters')
  assert.ok(home.includes('`${stripPlace} ${LRI}${weather.temp}°${PDI}`'), 'the temperature is isolated, degree sign U+00B0')
  assert.ok(home.includes('= {LRI}{homeRate}{PDI} ج.م'), 'the rate is isolated and stays one unit')
  assert.ok(/\.rf-prayer-strip-end\s*\{[^}]*white-space:\s*nowrap/.test(css), 'neither end may wrap mid-number')
  // 9 Dec: the requirement changed. The strip has one end now - the rate left it for a bare row under the card -
  // so the hairline that separated two ends has nothing left to separate. Asserted as absent, not just unused in
  // the markup: a style for something that is not drawn reads as a claim that it still is.
  assert.equal(/\.rf-prayer-strip-rate/.test(css), false, 'no style claims a rate on the strip')
  assert.equal(/\.rf-strip-rate-label/.test(css), false, 'and no style for its label either')
})

test('the dollar rate is its own thin white row under the prayer card, not on its green', () => {
  // 9 Dec, the 00:09 video: «عايز الجيزة بالدولار دي تبقى بره... تبقى مش لونهم اخضر زيه... كارت بس رفيع».
  // The rate left the card's footer. The place and its temperature stay on the strip; the currency is a bare
  // row under the card, the same shape as «مشوار قادم», and it is still its own tap target.
  assert.ok(home.includes('data-testid="home-prayer-strip"'))
  const stripStart = home.indexOf('data-testid="home-prayer-strip"')
  const cardEnd = home.indexOf('</section>}', stripStart)
  const strip = home.slice(stripStart, cardEnd)
  assert.ok(strip.includes('stripPlace'), 'the place stays on the strip')
  assert.equal(strip.includes('home-rate-row'), false, 'the rate is no longer drawn on the strip')
  assert.equal(strip.includes('rf-prayer-strip-rate'), false, 'and the strip rate style is gone with it')
  assert.ok(home.indexOf('data-testid="home-rate-row"') > cardEnd, 'the rate row renders after the card')
  assert.ok(/home-rate-row[\s\S]{0,240}rf-trip-row/.test(home), 'the rate row is a bare row, not a card surface')
  assert.ok(/home-rate-row[\s\S]{0,240}openPortal\('abroad',\{section:'currency'\}\)/.test(home), 'and it opens العملات')
  assert.equal(home.includes('home-fx-original'), false, 'the dollar pill is gone')
  assert.equal(home.includes('الدولار يساوي'), false, 'the pill wording is gone')
  assert.equal(home.includes('غائم'), false, 'the weather condition left the home')
  assert.equal(home.includes('rf-today'), false, 'the navy card is gone')
})

test('a known rate never creates an empty prayer card when worship is off', () => {
  assert.ok(/\{worshipActive&&<section aria-label="النهارده"/.test(home), 'the prayer card is gated on the worship section')
  assert.ok(home.includes("{homeRate&&<button type=\"button\" data-testid=\"home-rate-row\""), 'the rate row renders with or without the prayer card')
  assert.ok(home.includes("className={'rf-trip-row rf-tap '+TAP}"), 'the rate-only row has no prayer-card surface or countdown area')
  assert.equal(/\{\(worshipActive\|\|homeRate\)&&<section aria-label="النهارده"/.test(home), false, 'a rate alone never renders the prayer card')
})
