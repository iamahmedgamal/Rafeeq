import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The three moves and the two colour changes Ahmed approved on 9 Dec, after his note that the home read flat.
// Each move is held here to the shape he agreed: transform and opacity only so the compositor carries it, a
// stated duration, and removal - not softening - under prefers-reduced-motion. The countdown's flip also has to
// stay out of a hidden tab: the app is open on his phone all day and a minute-tick nobody is watching is
// battery spent for nothing.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

const keyframes = (name) => {
  const m = css.match(new RegExp('@keyframes ' + name + '\\s*\\{([\\s\\S]*?)\\n\\}'))
  return m ? m[1] : ''
}

test('the prayer card fills from empty to its width in 600ms, once', () => {
  const k = keyframes('rf-prayer-fill')
  assert.ok(k, 'the fill has its own keyframes')
  assert.ok(/from\s*\{\s*transform:\s*scaleX\(0\)/.test(k), 'it starts at scaleX(0)')
  assert.ok(/to\s*\{\s*transform:\s*scaleX\(1\)/.test(k), 'it ends at scaleX(1)')
  assert.ok(/\.rf-prayer-fill\s*\{[^}]*animation:\s*rf-prayer-fill\s*\.6s/.test(css), '600ms')
  assert.ok(/\.rf-prayer-fill\s*\{[^}]*transform-origin:\s*right center/.test(css), 'it grows out of the right end, the Arabic reading start')
  assert.ok(/className="rf-prayer-fill h-full rounded-full"/.test(home), 'the bar itself carries it')
})

test('the ten tiles rise 6dp and fade in over 220ms, 20ms apart', () => {
  const k = keyframes('rf-tile-in')
  assert.ok(k, 'the tiles have their own keyframes')
  assert.ok(/translateY\(6px\)/.test(k), '6dp of rise')
  assert.ok(/opacity:\s*0/.test(k), 'from nothing')
  assert.ok(/\.rf-tile-in\s*\{[^}]*animation:\s*rf-tile-in\s*\.22s/.test(css), '220ms')
  assert.ok(/tiles\.map\(\(c,i\)=>/.test(home), 'each tile knows its place in the row')
  assert.ok(/style=\{\{animationDelay:`\$\{i\*20\}ms`\}\}/.test(home), '20ms between neighbours')
  assert.ok(/rf-service-card rf-tile-in rf-tap/.test(home), 'the grid tile carries it')
})

test('the countdown flips over 160ms on the minute', () => {
  const k = keyframes('rf-tick')
  assert.ok(k, 'the flip has its own keyframes')
  assert.ok(/translateY\(-4px\)/.test(k), '4dp up')
  assert.ok(/\.rf-tick\s*\{[^}]*animation:\s*rf-tick\s*\.16s/.test(css), '160ms')
})

test('no move animates anything but transform and opacity', () => {
  for (const name of ['rf-prayer-fill', 'rf-tile-in', 'rf-tick']) {
    const k = keyframes(name)
    for (const prop of ['width', 'height', 'margin', 'padding', 'top:', 'left:', 'right:', 'box-shadow', 'background']) {
      assert.equal(k.includes(prop), false, `${name} does not animate ${prop}`)
    }
  }
})

test('prefers-reduced-motion removes all three, it does not shorten them', () => {
  const block = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.rf-prayer-fill, \.rf-tile-in, \.rf-tick \{([^}]*)\}/)
  assert.ok(block, 'the three are named together in a reduce block')
  assert.ok(/animation:\s*none !important/.test(block[1]), 'none, not a shorter duration')
})

test('the countdown flip never runs in a hidden tab', () => {
  // The screen reuses the app's own page-visibility gate instead of a second copy of it. That gate also lowers the
  // answer when the Android app goes to the background, which is the case that matters on a phone left open all day:
  // the WebView can keep reporting a visible document while the app itself is not on screen.
  assert.ok(/import \{ usePageVisible \} from '\.\.\/utils\/usePageVisible'/.test(home), 'the screen reuses the app-wide gate')
  assert.equal(/function usePageVisible|function useDocumentVisible/.test(home), false, 'no second copy of the gate lives here')
  assert.ok(/const docVisible=usePageVisible\(\)/.test(home), 'the screen asks once')
  assert.ok(/key=\{docVisible\?remainingText:'still'\}/.test(home), 'the flip is replayed by remount, and only while visible')
  assert.ok(/'\+\(docVisible\?' rf-tick':''\)/.test(home), 'a hidden tab renders the number without the class')
  assert.ok(/const remainingText=remainingAr\(\(hrs\|\|0\)\*60\+mins\)/.test(home), 'the same number either way')
})

test('the paper carries a 5% wash of the theme\u2019s own nile down to 240dp, and it does not move', () => {
  // 9 Dec, measured on the built page before choosing: the mint-wash at 6% moved the paper by one RGB level and
  // nothing below y=61, so it did not read at all. The same wash at 24% reached 2-3 levels and pulled the paper
  // toward the card colour instead of away from it. Nile at 5% measures -7 at the top of the page, -5 at 120dp,
  // -2 at 200dp and 0 by 239dp: a surface the cards stand on, without tinting the page.
  const rule = css.match(/html:not\(\.dark\) body \{([^}]*)\}/)
  assert.ok(rule, 'light themes only')
  assert.ok(/linear-gradient\(180deg, rgb\(var\(--c-nile\) \/ \.05\) 0, rgb\(var\(--c-nile\) \/ 0\) 240px\)/.test(rule[1]), '5% nile, gone by 240dp')
  assert.ok(/background-repeat:\s*no-repeat/.test(rule[1]), 'one pass, no tiling')
  assert.equal(/animation/.test(rule[1]), false, 'a static background, no motion of its own')
  assert.equal(/c-mint-wash/.test(rule[1]), false, 'the mint wash is not in the shipped rule')
})

test('the prayer card\u2019s seam is a brass hairline in both themes', () => {
  assert.ok(/\.rf-prayer-body \{[^}]*border-bottom: 1px solid rgb\(var\(--c-brass\) \/ \.55\)/.test(css), 'brass at 55% on the day seam')
  assert.ok(/\.dark \.rf-prayer-body \{[^}]*border-bottom-color: rgb\(var\(--c-brass\) \/ \.45\)/.test(css), 'and in the night themes, a little quieter')
})
