import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { contrast, parseHex } from '../src/utils/nameColor.js'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const css = read('src/index.css')

// A surface is the nearest OPAQUE background behind the text, not the direct parent: the light page, the white
// card sitting on it and the mint row inside that card are three different answers, and the app draws all three.
const rgb = (r, g, b) => `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`
const triplet = (name, from = css) => {
  const m = from.match(new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`))
  assert.ok(m, `--${name} is declared`)
  return rgb(+m[1], +m[2], +m[3])
}
const block = sel => {
  const i = css.indexOf(sel)
  assert.ok(i >= 0, `${sel} is in index.css`)
  return css.slice(i, css.indexOf('}', i))
}
const light = block('html.rf-app-on[data-theme="classic"]:not(.dark)')

const LIGHT = { page: triplet('c-paper', light), row: triplet('c-mint-wash', light), card: '#ffffff' }
const brand = triplet('c-brand')
const brandInk = triplet('c-brand-ink')

for (const [name, bg] of [['page', LIGHT.page], ['card', LIGHT.card], ['mint row', LIGHT.row]]) {
  test(`brand-ink on the light ${name} clears AA`, () => {
    const r = contrast(parseHex(brandInk), parseHex(bg))
    assert.ok(r >= 4.5, `${brandInk} on ${bg} is ${r.toFixed(2)}:1, needs 4.5`)
  })
}

// 16 Dec: the light page is Porcelain #F4F7F6, not the grey-green #D4DCD7 it was. On the lighter page brand measures
// 5.09:1, so it now clears AA as text where it did not before (4.31:1 on the old page). That does not change what the
// app paints: the text answer is still brand-ink, and the tests below hold every place that reads it.
test('brand clears AA on the Porcelain page, and the ink is still what carries text there', () => {
  const onPage = contrast(parseHex(brand), parseHex(LIGHT.page))
  assert.ok(onPage >= 4.5, `brand on the page is ${onPage.toFixed(2)}:1 - on Porcelain it clears AA`)
  assert.ok(contrast(parseHex(brandInk), parseHex(LIGHT.page)) >= 4.5, 'the ink is the text answer')
})

// Dark measured clean at 360 on the same three screens; this pins it so a later tweak cannot drop it.
test('dark keeps the brand ink above AA on the night page', () => {
  const night = triplet('c-night')
  const ink = triplet('c-brand-light')
  const r = contrast(parseHex(ink), parseHex(night))
  assert.ok(r >= 4.5, `${ink} on the dark page is ${r.toFixed(2)}:1`)
})

// The sites that failed on this head, pinned so the fix cannot drift back to the fill colour.
test('the prayer times and the profile headings carry the readable ink, not the fill colour', () => {
  const worship = read('src/components/Worship.jsx')
  // The cell prints the time only on a day the high-latitude rule can settle (19 Dec 2026: the six dashed cells are
  // gone and the grid is not drawn at all), and the ink it prints with is unchanged, which is what this line guards.
  assert.match(worship, /font-bold text-brand-ink dark:text-mint" dir="ltr">\{formatPrayerTime/,
    'the prayer times read brand-ink on the page')
  const app = read('src/App.jsx')
  assert.doesNotMatch(app, /mb-2 px-1 text-\[12px\] font-bold tracking-wide text-slate-500/,
    'the profile section headings are not left at slate-500 on the light page')
})

// The independence banner and the official-sources list sit on the light page itself, not on a white card, so
// the fill colour cannot carry their text: brand measures 3.91:1 there and brand-ink 4.93:1.
test('the banner and the official sources carry the ink, not the fill colour', () => {
  const banner = read('src/components/IndependenceBanner.jsx')
  assert.match(banner, /font-bold text-brand-ink underline dark:text-mint/, 'the banner summary reads brand-ink on the page')
  const sources = read('src/components/OfficialSources.jsx')
  assert.match(sources, /p-3 font-bold text-brand-ink dark:text-mint/, 'each source link reads brand-ink on the page')
  // 21 Dec 2026 (Ahmed): the edit-source control became the filled sources control - white on its own brand fill,
  // which is a surface, not brand-coloured text on the light page. The guarantee stays: nothing here paints text
  // with the fill colour.
  assert.match(sources, /p-3 font-bold text-white dark:bg-brand/, 'the sources control reads white on its own fill')
  assert.doesNotMatch(sources, /\btext-brand\b(?!-)/, 'no text on the sources list is painted with the fill colour')
  const app = read('src/App.jsx')
  assert.doesNotMatch(app, /text-xs font-extrabold text-slate-500 dark:text-slate-400">\{g\.name\}/,
    'the service family headings are not left at slate-500 on the light page')
})
