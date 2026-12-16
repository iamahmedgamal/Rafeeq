import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The page under the cards, 9 Dec. Measured at 390 in light mode, a card at #F0F4F2 sat on a 232 238 234 page at
// 1.06:1: the card surface and the page read as one plane, so no card had an edge to sit on. The card surface is
// untouched and the page drops one step, which takes every theme to 1.26:1. The hairline token moves with it, or the
// borders drawn straight on the page vanish into it. Dark mode gets the same treatment: the page drops, the card
// stays, and the night surface no longer sits a hair above the page.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

const srgb = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const lum = rgb => 0.2126 * srgb(rgb[0]) + 0.7152 * srgb(rgb[1]) + 0.0722 * srgb(rgb[2])
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))

const rootBlock = () => css.slice(css.indexOf(':root, [data-theme="classic"]'), css.indexOf('[data-theme="royal_gold"]'))
const block = name => {
  const i = css.indexOf(`[data-theme="${name}"]`)
  assert.ok(i >= 0, `${name} has a theme block`)
  return css.slice(i, css.indexOf('}', i))
}
const tri = (src, name) => {
  const m = new RegExp(`--${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(src)
  assert.ok(m, `${name} is declared`)
  return [1, 2, 3].map(i => Number(m[i]))
}

const THEMES = ['royal_gold', 'emerald_night', 'midnight_indigo', 'burgundy_velvet', 'royal_violet', 'papyrus_sand',
  'mediterranean_breeze', 'nubian_terracotta', 'emerald_calm', 'nile_mist', 'graphite_slate', 'warm_night']
const CARD_LIGHT = hex('#FFFFFF') // --rf-surface, the token every card reads in light mode
const INK = [23, 42, 46]          // --c-ink from :root, the body text the app draws in every theme

test('every theme keeps the card at least 1.25:1 above the page it sits on', () => {
  for (const name of THEMES) {
    const b = block(name)
    const ratio = contrast(tri(b, 'c-paper'), CARD_LIGHT)
    assert.ok(ratio >= 1.25, `${name}: page ${tri(b, 'c-paper')} vs card #FFFFFF is ${ratio.toFixed(2)}:1`)
    assert.equal(/--rf-surface/.test(b), false, `${name} does not move the card surface`)
  }
})

test('classic, the theme the app ships in, is measured through its app override', () => {
  // 16 Dec, the owner's spec: the light app page is Porcelain #F4F7F6 from the brand kit and its cards are white.
  // White on Porcelain is 1.0779:1 on the fill alone, which is the whole point of porcelain - it is a paper, not a
  // plane to separate from. So the card is held by its hairline instead, and the hairline has to clear 1.10 against
  // the page or the card would have no edge at all. Both halves are measured here.
  const m = /html\.rf-app-on\[data-theme="classic"\]:not\(\.dark\)\{--c-paper:(\d+) (\d+) (\d+);--c-line:(\d+) (\d+) (\d+)[^}]*--rf-surface:(#[0-9A-Fa-f]{6})/.exec(css)
  assert.ok(m, 'the classic app override declares the page, its hairline and the card surface together')
  const page = [Number(m[1]), Number(m[2]), Number(m[3])]
  const line = [Number(m[4]), Number(m[5]), Number(m[6])]
  assert.equal(m[7].toUpperCase(), '#FFFFFF', 'the light app card is white')
  const fill = contrast(page, hex(m[7]))
  assert.ok(fill >= 1.05, `classic: page vs card is ${fill.toFixed(4)}:1 - below 1.05 the white card disappears into the page`)
  const edge = contrast(line, page)
  assert.ok(edge >= 1.10, `classic: the card hairline against the page is ${edge.toFixed(4)}:1`)
})

test('the hairline moves with the page, so a border drawn on the page is still a border', () => {
  // 9 Dec: the first pass darkened the page and left --c-line where it was, which put a 1.03:1 hairline on the page.
  // The line is darkened by the same factor as its own page, which keeps each theme's separation where it was.
  for (const name of THEMES) {
    const b = block(name)
    const ratio = contrast(tri(b, 'c-line'), tri(b, 'c-paper'))
    assert.ok(ratio >= 1.10, `${name}: hairline on the page is ${ratio.toFixed(2)}:1`)
  }
  const m = /html\.rf-app-on\[data-theme="classic"\]:not\(\.dark\)\{--c-paper:(\d+) (\d+) (\d+);--c-line:(\d+) (\d+) (\d+)/.exec(css)
  assert.ok(m, 'classic declares the page and its hairline together')
  const ratio = contrast([Number(m[4]), Number(m[5]), Number(m[6])], [Number(m[1]), Number(m[2]), Number(m[3])])
  assert.ok(ratio >= 1.10, `classic: hairline on the page is ${ratio.toFixed(2)}:1`)
})

test('the darker page keeps body text readable in every theme', () => {
  for (const name of THEMES) {
    const ratio = contrast(tri(block(name), 'c-paper'), INK)
    assert.ok(ratio >= 4.5, `${name}: ink on the page is ${ratio.toFixed(2)}:1`)
  }
  const m = /html\.rf-app-on\[data-theme="classic"\]:not\(\.dark\)\{--c-paper:(\d+) (\d+) (\d+)[^}]*--c-ink:(\d+) (\d+) (\d+)/.exec(css)
  assert.ok(m, 'classic declares the page and the ink together')
  const ratio = contrast([Number(m[1]), Number(m[2]), Number(m[3])], [Number(m[4]), Number(m[5]), Number(m[6])])
  assert.ok(ratio >= 4.5, `classic: ink on the page is ${ratio.toFixed(2)}:1`)
})

test('the card surface itself was left alone', () => {
  assert.ok(/--rf-surface: #FFFFFF;/.test(css), 'light cards are still #FFFFFF')
  assert.ok(/\.dark \{\s*--rf-bg: rgb\(var\(--c-night\)\);\s*--rf-surface: rgb\(var\(--c-night-2\)\);/.test(css), 'dark cards still read --c-night-2')
  assert.ok(/html\.rf-app-on\[data-theme="classic"\]:not\(\.dark\)\{[^}]*--rf-surface:#FFFFFF\}/.test(css), 'the classic app card is white on Porcelain')
})

test('dark mode: the page drops under the cards, and the edge carries the rest', () => {
  // 16 Dec: the page token is back on 9 29 32 (#091D20, the owner's default), and the card surface moved with it to
  // 15 50 45, which measures 1.2535:1 - the smallest change that keeps the page under the cards. Five themes clear 1.25
  // on the fill alone. The other eight cannot: their own card surface is already dark, so the page would have to go to
  // black to get there, and that kills the colour the theme was picked for. For those eight the edge does the work: the
  // card's own dark border, in the theme's own border token, sits between the fill and the page.
  const root = rootBlock()
  const classic = contrast(tri(root, 'c-night'), tri(root, 'c-night-2'))
  assert.ok(classic >= 1.25, `classic dark: page vs card is ${classic.toFixed(4)}:1`)
  const REACH = ['emerald_night', 'mediterranean_breeze', 'emerald_calm', 'warm_night']
  for (const name of THEMES) {
    const b = block(name)
    const ratio = contrast(tri(b, 'c-night'), tri(b, 'c-night-2'))
    assert.ok(ratio >= 1.10, `${name} dark: page vs card is ${ratio.toFixed(2)}:1`)
    if (REACH.includes(name)) assert.ok(ratio >= 1.25, `${name} dark: page vs card is ${ratio.toFixed(2)}:1`)
  }
})

test('the eight themes that cannot clear 1.25 in dark are edged by the card border, not by the fill', () => {
  // Measured on the live app at 390 on 9 Dec: these eight sit at 1.1163-1.2181 between the card and their own night
  // page - royal_gold 1.2181, midnight_indigo 1.2175, nile_mist 1.2175, papyrus_sand 1.1910, nubian_terracotta 1.1711,
  // royal_violet 1.1547, burgundy_velvet 1.1417, graphite_slate 1.1163. Their card surface is already dark, so the page
  // would have to reach black to clear 1.25 on the fill alone, and that is the colour the theme was picked for.
  // The edge carries it instead: every home card is drawn `border border-line dark:border-night-line`, so the border
  // paints one pixel of --c-night-line between the fill and the page. That pixel measures 1.4722:1 at the lowest of the
  // thirteen and 1.6970:1 for these eight. This test pins both halves so neither can be dropped without a failure.
  const HAIRLINE = ['royal_gold', 'midnight_indigo', 'nile_mist', 'papyrus_sand', 'nubian_terracotta', 'royal_violet',
    'burgundy_velvet', 'graphite_slate']
  const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  assert.ok(/dark:border-night-line/.test(home), 'the home cards draw their dark edge with the night border token')
  for (const name of HAIRLINE) {
    const b = block(name)
    const fill = contrast(tri(b, 'c-night'), tri(b, 'c-night-2'))
    assert.ok(fill >= 1.10, `${name} dark: page vs card is ${fill.toFixed(4)}:1`)
    assert.ok(fill < 1.25, `${name} dark: page vs card is now ${fill.toFixed(4)}:1 on the fill alone - it clears 1.25 without the edge, so it belongs out of this list and the note above needs revisiting`)
  }
  for (const name of THEMES) {
    const b = block(name)
    const edge = contrast(tri(b, 'c-night'), tri(b, 'c-night-line'))
    assert.ok(edge >= 1.25, `${name} dark: the card border against the page is ${edge.toFixed(4)}:1`)
  }
  const root = rootBlock()
  const classicEdge = contrast(tri(root, 'c-night'), tri(root, 'c-night-line'))
  assert.ok(classicEdge >= 1.25, `classic dark: the card border against the page is ${classicEdge.toFixed(4)}:1`)
})
