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

test('the arrange control is gone from the home, and the hold went with it', () => {
  // These two tests used to guard the «ترتيب» control - that it carried the word and not only the glyph, and that
  // arranging took a held press rather than a single touch. Muse removed the control on 13 Dec, so both protections
  // are moot and are replaced by this one rather than deleted silently. The open item they now point at: that
  // control was the only way into reorder mode, so the reorder bar can no longer be opened from here.
  assert.equal(header.includes('home-reorder-enter'), false, 'the arrange control is not on the home')
  assert.equal(header.includes('rf-reorder-enter'), false, 'the old control class is still gone')
  assert.ok(/data-testid="home-sections-header-hold"/.test(header), 'the heading row is the entry point now')
  assert.ok(/onPointerDown=\{startHold\}/.test(header), 'and it starts the same half-second hold')
  assert.ok(/\{editOrder&&<span data-testid="home-reorder-bar"/.test(header), 'the reorder bar is still gated on editOrder')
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
