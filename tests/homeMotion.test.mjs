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
const face = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
// 13 Dec 2026: the card's markup moved to PrayerCardFace.jsx, the one component both the home screen and the
// dashboard's preview draw, so a preview cannot show a card the app does not have. What is on the card is read there.


const keyframes = (name) => {
  const m = css.match(new RegExp('@keyframes ' + name + '\\s*\\{([\\s\\S]*?)\\n\\}'))
  return m ? m[1] : ''
}

test('the prayer bar fills once, under the width transition, and the timer never animates', () => {
  // v5 §1.1 item 2 (final): the bar is back at 2dp. Its class and keyframes stay, but the 600ms mount animation is off
  // this element - the width carries a 1s linear transition instead, so it advances with the clock. The timer has no
  // animation at all: no flip, no pulse, no colour change on the last minute.
  const k = keyframes('rf-prayer-fill')
  assert.ok(k, 'the fill keeps its keyframes')
  assert.ok(/scaleX\(0\)/.test(k) && /scaleX\(1\)/.test(k), 'transform only, so nothing repaints')
  const rule = (css.match(/\.rf-prayer-fill \{[^}]*\}/g) || []).filter(r => r.includes('transform-origin'))
  assert.equal(rule.length, 1, 'the fill has its own rule')
  assert.equal(/animation:/.test(rule[0]), false, 'no mount animation on the bar any more')
  assert.match(rule[0], /transition: width 1s linear/, 'the width transitions instead')
  assert.equal(face.includes('rf-prayer-fill'), true, 'the bar carries the class')
  assert.equal(/\.rf-prayer-timer\s*\{[^}]*animation:/.test(css), false, 'the timer has no animation')
})

test('the ten tiles rise 6dp and fade in over 220ms, 20ms apart', () => {
  const k = keyframes('rf-tile-in')
  assert.ok(k, 'the tiles have their own keyframes')
  assert.ok(/translateY\(6px\)/.test(k), '6dp of rise')
  assert.ok(/opacity:\s*0/.test(k), 'from nothing')
  assert.ok(/\.rf-tile-in\s*\{[^}]*animation:\s*rf-tile-in\s*\.22s/.test(css), '220ms')
  assert.ok(/row\.map\(\(c,i\)=>/.test(home), 'each tile knows its place in its row')
  assert.ok(/animationDelay:`\$\{i\*20\}ms`/.test(home), '20ms between neighbours')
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
  const block = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.rf-tile-in, \.rf-tick \{([^}]*)\}/)
  assert.ok(block, 'the two that remain are named together in a reduce block')
  assert.ok(/animation:\s*none !important/.test(block[1]), 'none, not a shorter duration')
  assert.ok(/\.rf-prayer-fill \{ transition: none !important; \}/.test(css), 'and the bar stops transitioning')
})

test('the countdown flip never runs in a hidden tab', () => {
  // The screen reuses the app's own page-visibility gate instead of a second copy of it. That gate also lowers the
  // answer when the Android app goes to the background, which is the case that matters on a phone left open all day:
  // the WebView can keep reporting a visible document while the app itself is not on screen.
  assert.ok(/import \{ usePageVisible \} from '\.\.\/utils\/usePageVisible'/.test(home), 'the screen reuses the app-wide gate')
  assert.equal(/function usePageVisible|function useDocumentVisible/.test(home), false, 'no second copy of the gate lives here')
  assert.ok(/const docVisible=usePageVisible\(\)/.test(home), 'the screen asks once')
  // v5 (13 Dec): the countdown is a live 1s clock now. It must still cost nothing in a hidden tab: the interval only
  // exists while the page is visible, and the value is recomputed from the prayer's own instant on the way back.
  assert.ok(/if\(!docVisible\)return/.test(home), 'a hidden tab starts no interval')
  assert.ok(/setInterval\(\(\)\s*=>\s*setClockMs\(Date\.now\(\)\),\s*1000\)/.test(home), 'one second, no faster')
  assert.ok(/setClockMs\(Date\.now\(\)\)/.test(home), 'the value is recomputed from the clock when it becomes visible again')
  // `np.at` is a Date, so it has to be turned into epoch ms before it can be subtracted: feeding the Date straight
  // in made Number.isFinite() false and the timer rendered nothing at all (caught in the 390dp frame, 13 Dec 12:45).
  assert.ok(/const nextAtMs=np\?new Date\(np\.at\)\.getTime\(\):NaN/.test(home), 'the target instant is read as epoch ms')
  assert.ok(/Math\.max\(0,nextAtMs-clockMs\)/.test(home), 'the number comes from the target instant, never a counter')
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
