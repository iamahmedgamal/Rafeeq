import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The two rows under the prayer card and the way into arranging the grid, 9 Dec, from Ahmed's review at 360.
// The rows sat flush on the card edge - padding: 0 - so the chevron that opens a row was the card's first pixel.
// The arrange control was a bare 24dp icon: no word on it, so it read as leftover UI, and one brush on it put the
// grid into arrange mode. And a one-line label truncated inside a word, because CSS ellipsis lands wherever the box
// ends. All three are held here.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const header = readFileSync(new URL('../src/components/HomeSectionsHeader.jsx', import.meta.url), 'utf8')
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const fit = readFileSync(new URL('../src/components/FitWords.jsx', import.meta.url), 'utf8')

test('the trip rows sit 15dp inside the card, on the thin line\u2019s own inset', () => {
  assert.ok(/\.rf-trip-row\s*\{[^}]*padding:\s*0 15px/.test(css), 'trip rows are inset 15dp on both sides')
  // 9 Dec (17:11 video): the green strip that set this inset is gone, and the line that replaced it under the card
  // keeps the same 15dp, so the rows and the line still line up on one edge.
  assert.ok(/\.rf-thin-line\s*\{[^}]*padding:\s*0 15px/.test(css), 'the line under the card uses the same 15dp inset')
  assert.ok(/\.rf-trip-row\s*\{[^}]*height:\s*34px/.test(css), 'the row is still 34dp tall')
})

test('the arrange control carries the word, not just the glyph', () => {
  assert.ok(/data-testid="home-reorder-enter"/.test(header), 'the control is still the one entry point')
  assert.ok(/<span>\{ar\?'ترتيب':'Arrange'\}<\/span>/.test(header), 'the word «ترتيب» sits beside the icon')
  assert.ok(/h-7 shrink-0/.test(header), 'the control is 28dp tall, big enough for the word')
})

test('arranging takes a held press, never a single touch', () => {
  assert.ok(/const HOLD_MS = 500/.test(header), 'the hold is half a second')
  assert.ok(/onPointerDown=\{startHold\}/.test(header), 'a press starts the hold')
  assert.ok(/onPointerUp=\{endHold\}/.test(header), 'letting go early cancels it')
  assert.equal(/onClick=\{onEnter\}/.test(header), false, 'no single tap enters arrange mode')
  assert.ok(/setTimeout\(\(\)=>\{ hold\.current=null; setNudge\(false\); onEnter\(\) \},HOLD_MS\)/.test(header), 'only the hold reaches onEnter')
  assert.ok(/\(editOrder\|\|nudge\)/.test(header), 'a plain tap shows the hint instead of entering')
})

test('a one-line label truncates on a word, not inside one', () => {
  // 9 Dec: «مشوار قادم · تجديد رخصة السيارة والفحص ال…» was cut inside «الفني». CSS text-overflow always lands
  // where the box ends, so the label is fitted to whole words instead and the … goes on the gap.
  assert.ok(/import FitWords from '\.\/FitWords'/.test(home), 'the trip row uses the word fitter')
  assert.ok(/<FitWords text=\{'· '\+nextTrip\.name\}/.test(home), 'the trip label is fitted, not clipped by CSS')
  assert.equal(/nextTrip\.name\}\}<\/span>/.test(home), false, 'the old CSS-truncated span is gone')
  assert.ok(/const words = text\.split\(' '\)/.test(fit), 'the cut is made between words')
  assert.ok(/if \(ctx\.measureText\(candidate\)\.width \+ ellWidth <= maxWidth\) return candidate \+ ell/.test(fit), 'the longest run of whole words that fits wins')
  assert.ok(/font = font/.test(fit) && /getComputedStyle\(el\)/.test(fit), 'measured with the element\u2019s own computed font')
  assert.ok(/document\.fonts\.ready/.test(fit), 're-measured once the webfont lands')
})
