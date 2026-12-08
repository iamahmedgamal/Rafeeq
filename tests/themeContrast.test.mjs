import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { liftForDark, contrast, parseHex } from '../src/utils/nameColor.js'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const css = read('src/index.css')
const home = read('src/components/HomeHub.jsx')
const app = read('src/App.jsx')
const tailwind = read('tailwind.config.js')

const PALETTES = ['classic', 'royal_gold', 'emerald_night', 'midnight_indigo', 'burgundy_velvet',
  'royal_violet', 'papyrus_sand', 'mediterranean_breeze', 'nubian_terracotta',
  'emerald_calm', 'nile_mist', 'graphite_slate', 'warm_night']

function walk(dir, out = []) {
  for (const e of fs.readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.jsx')) out.push(p)
  }
  return out
}

// The palette's character is the whole point: a Pro name may not go grey or pick up a new colour just to pass AA.
test('a Pro name keeps its hue and clears AA on the header', () => {
  const out = liftForDark('#F43F5E', '#123F46')
  assert.notEqual(out, '#F43F5E', 'the failing rose is lifted')
  assert.ok(contrast(parseHex(out), parseHex('#123F46')) >= 4.6, `${out} clears 4.6:1`)
  const [r, g, b] = parseHex(out)
  assert.ok(r > g && r > b, 'still a rose, not a grey')
})

test('a name colour that already passes is left exactly as chosen', () => {
  assert.equal(liftForDark('#FBBF24', '#123F46'), '#FBBF24')
  assert.equal(liftForDark('#5EEAD4', '#123F46'), '#5EEAD4')
})

test('an unparseable colour falls through untouched instead of turning white', () => {
  assert.equal(liftForDark('var(--x)', '#123F46'), 'var(--x)')
})

test('every palette defines a brand ink, and dark points it at the light brand', () => {
  for (const p of PALETTES) {
    const block = css.slice(css.indexOf(`[data-theme="${p}"]`))
    assert.match(block.slice(0, block.indexOf('}')), /--c-brand-ink:\s*\d+ \d+ \d+/, `${p} defines --c-brand-ink`)
  }
  assert.match(css, /--c-brand-ink: 13 101 95/, 'classic keeps a default')
  assert.match(css, /html\.dark\s*\{\s*--c-brand-ink: var\(--c-brand-light\)/, 'dark reuses the light brand')
  assert.match(tailwind, /'brand-ink':\s*v\('brand-ink'\)/, 'the token is exposed to Tailwind')
})

test('brand text on a brand or emerald tint uses the ink token, never the plain brand', () => {
  for (const f of walk('src')) {
    if (/admin|site/i.test(f)) continue
    for (const m of read(f).matchAll(/className="([^"]*)"/g)) {
      const tokens = m[1].split(/\s+/)
      const tinted = tokens.some(x => x.startsWith('bg-brand/1') || x.startsWith('bg-emerald/1'))
      if (tinted && tokens.includes('text-brand')) {
        assert.fail(`${f} puts plain text-brand on a tint: ${m[1].slice(0, 90)}`)
      }
    }
  }
})

// The size and the exact shade belong to whoever owns the type scale; this test owns one thing only: the date
// and the Hijri line read at full strength, in both appearances, instead of at 80% of a mid slate.
test('neither home date line keeps the 80% slate alpha', () => {
  assert.ok(!/text-slate-\d00\/\d0/.test(home), 'no alpha-suffixed slate left in HomeHub')
  const lines = [...home.matchAll(/<p [^>]*text-slate-600[^>]*>/g)].filter(m => m[0].includes('dark:text-slate-400'))
  assert.ok(lines.length >= 2, `the date and the Hijri line both use a solid light colour, found ${lines.length}`)
})

test('brass-deep is the darkened value that clears AA on the light paper', () => {
  assert.match(css, /--c-brass-deep: 131 101 41/)
})

test('the profile name goes through the lift, not the raw picker colour', () => {
  assert.match(app, /import \{ liftForDark, nileHex \} from '\.\/utils\/nameColor'/)
  assert.match(app, /NAME_ON_DARK\[cColor\.toUpperCase\(\)\]\|\|liftForDark\(cColor,nileHex\(\)\)/)
})
