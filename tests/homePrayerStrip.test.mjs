import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The home prayer card, 7 Dec. Ahmed rejected the two pills under it and drew the shape himself: one light strip
// fused to the card's bottom edge, the place and the temperature at one end. 8 Dec: the card looked empty
// underneath, so the strip became a drawn surface (horizon wash + skyline) and the dollar rate sat on that same line.
// 9 Dec, the 17:11 video: «الجيزة تخرج من الشريط الأخضر... خط رفيع فيه المكان والحرارة من ناحية والدولار من ناحية،
// الاتنين كليكابل». The green foot is gone. The place, its temperature and the dollar share one thin line under the
// card, and each end of that line is its own tap.
// These assertions hold the numbers and the two runs that cannot be left to a stylesheet: the isolate around
// «13°» and around «54.12», and the currency label never separating from its number.
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const face = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
// 13 Dec 2026: the card's markup moved to PrayerCardFace.jsx, the one component both the home screen and the
// dashboard's preview draw, so a preview cannot show a card the app does not have. What is on the card is read there.

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

const LRI = '\u2066'
const PDI = '\u2069'

const srgb = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const lum = rgb => 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2])
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

test('the card is one object: 108dp of body, then one thin 34dp line under it', () => {
  // v5 (13 Dec): the «الصلاة الجاية» label row and its gap left the card, so the body's floor came down 134 -> 108.
  // What this protects, that the card is one object with its own height rather than a stack of bands, is unchanged.
  assert.ok(/\.rf-prayer-body\s*\{[^}]*min-height:\s*148px/.test(css), 'card body is 148dp')
  assert.ok(/\.rf-prayer-body\s*\{[^}]*border-radius:\s*20px;/.test(css), 'the body is the whole card now and rounds all four corners')
  assert.ok(/\.rf-thin-line\s*\{[^}]*height:\s*34px/.test(css), 'the line under the card is 34dp, the height of the rows around it')
  assert.ok(/\.rf-thin-line\s*\{[^}]*padding:\s*0 15px/.test(css), 'the line is inset 15dp, like the rows under it')
  assert.ok(/\.rf-thin-line-end\s*\{[^}]*height:\s*34px/.test(css), 'each end of the line is a 34dp tap target')
  assert.ok(/\.rf-thin-line-end\s*\{[^}]*white-space:\s*nowrap/.test(css), 'neither end may wrap mid-number')
  assert.equal(/\.rf-prayer-strip/.test(css), false, 'no style draws a strip that is not on the screen')
  assert.equal(/\.rf-prayer-wird/.test(css), false, 'the ward line left the card with its style')
})

test('the green strip is gone: the place and the rate share one line under the card', () => {
  assert.equal(home.includes('data-testid="home-prayer-strip"'), false, 'the green strip is still on the card')
  assert.equal(home.includes('rf-prayer-strip'), false, 'the card still references the strip')
  assert.ok(home.includes('data-testid="home-thin-line"'), 'there is no line under the card')
  const lineStart = home.indexOf('data-testid="home-thin-line"')
  const line = home.slice(lineStart, home.indexOf('data-testid="home-trip-row"'))
  assert.ok(line.includes('stripPlace'), 'the place is not on the line')
  assert.ok(line.includes('home-rate-row'), 'the rate is not on the same line')
  assert.ok(line.indexOf('home-place-line') < line.indexOf('home-rate-row'), 'the place is the first end, the rate the second')
  assert.ok(home.indexOf('</section>}') < lineStart, 'the line renders under the card, not inside it')
  assert.ok(/\.rf-thin-line\s*\{[^}]*justify-content:\s*space-between/.test(css), 'the two ends sit at the two ends of one line')
})

test('both ends are their own tap, and neither is decoration', () => {
  assert.ok(/home-place-line[\s\S]{0,300}openPortal\('worship'/.test(home), 'the place end opens the prayer screen it belongs to')
  assert.ok(/home-rate-row[\s\S]{0,300}rf-thin-line-end/.test(home), 'the rate end is one end of the same line')
  assert.ok(/home-rate-row[\s\S]{0,300}openPortal\('abroad',\{section:'currency'\}\)/.test(home), 'the rate end opens العملات')
  assert.equal(home.includes('home-fx-original'), false, 'the dollar pill is gone')
  assert.equal(home.includes('الدولار يساوي'), false, 'the pill wording is gone')
  assert.equal(home.includes('غائم'), false, 'the weather condition left the home')
  assert.equal(home.includes('rf-today'), false, 'the navy card is gone')
})

test('white prayer-card text clears AA contrast against every Nile token in every theme', () => {
  const colors=[...css.matchAll(/--c-nile:\s*(\d+)\s+(\d+)\s+(\d+)/g)].map(m=>m.slice(1).map(Number))
  assert.ok(colors.length>=10, 'all identity theme tokens are included')
  for(const rgb of colors) assert.ok(contrast([255,255,255],rgb)>=4.5, `white text contrast fails on rgb(${rgb.join(' ')})`)
  assert.ok(/--rf-card-2nd-ink:\s*#FFFFFF/i.test(css))
  assert.ok(/--rf-fasting-ink:\s*#FFFFFF/i.test(css))
  // 9 Dec: the track was 30% white, which read as a second panel beside the 100% white fill with a hard edge at
  // x=282 (390) / x=259 (360). It is a groove now, so the fill is the only bright segment.
  assert.ok(/--rf-card-amber-track:\s*rgb\(255 255 255 \/ \.25\)/.test(css))
  assert.ok(/--rf-card-amber:\s*#F4B942/i.test(css))
})

test('the two runs are isolated and the currency label cannot separate from its number', () => {
  assert.ok(home.includes('const LRI=\'\\u2066\', PDI=\'\\u2069\''), 'the isolate pair is written as escapes, not invisible characters')
  assert.ok(home.includes('{LRI}{weather.temp}°{PDI}'), 'the temperature is isolated, degree sign U+00B0')
  assert.ok(home.includes('= {LRI}{homeRate}{PDI} ج.م'), 'the rate is isolated and stays one unit')
  assert.equal(/\.rf-prayer-strip-rate/.test(css), false, 'no style claims a rate on a strip')
  assert.equal(/\.rf-strip-rate-label/.test(css), false, 'and no style for its label either')
})

test('a known rate never creates an empty prayer card when worship is off', () => {
  assert.ok(/\{worshipActive&&<PrayerCardFace/.test(home), 'the prayer card is gated on the worship section')
  assert.ok(home.includes('{(stripPlace||homeRate)&&<div data-testid="home-thin-line"'), 'the line renders with or without the prayer card')
  assert.ok(/\.rf-thin-line-rate\s*\{[^}]*margin-inline-start:\s*auto/.test(css), 'a rate on its own stays at the far end of the line')
  assert.equal(/\{\(worshipActive\|\|homeRate\)&&<section aria-label="النهارده"/.test(home), false, 'a rate alone never renders the prayer card')
})
