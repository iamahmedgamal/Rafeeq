import test from 'node:test'
import assert from 'node:assert/strict'
import { cropMushafSvg, MUSHAF_FRAME_ASPECT, MUSHAF_FRAME_MARK, mushafInkBox } from '../src/utils/mushafCache.js'

// The source pages are halves of a printed spread, so the calligraphy sits about 23 units off the centre of the
// page: to the left on an odd page, to the right on an even one. On a phone, one page at a time, that reads as a
// page pushed to one side with a wide empty margin on the other («بقت تبقى جايه على الشمال شويه»). The frame now
// moves the page until its own ink is centred, and keeps the same frame for every page so nothing changes size.

// A page whose ink runs from x1 to x2 and from y 20 to 520, built the way the real pages are: one move, relative
// cubics, a close.
const page = (x1, x2) => `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" viewBox="0 0 382.68 547.09"><g id="md-page-inner" data-rect="0,0,0,0"><g id="md-line-01"><path id="p1" d="M ${x1},20 c 0,0 0,0 ${x2 - x1},0 c 0,0 0,0 0,500 z"/></g></g></svg>`

const viewBoxOf = svg => /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number)

test('the ink box of a page is read from its own path data', () => {
  const ink = mushafInkBox(page(27, 309))
  assert.ok(ink)
  assert.equal(Math.round(ink.x), 27)
  assert.equal(Math.round(ink.y), 20)
  assert.equal(Math.round(ink.w), 282)
  assert.equal(Math.round(ink.h), 500)
})

test('an odd page and an even page are each centred in the frame cut for them', () => {
  const odd = page(27, 309)
  const even = page(73.5, 355.7)
  for (const svg of [odd, even]) {
    const [x, , w] = viewBoxOf(cropMushafSvg(svg))
    const ink = mushafInkBox(svg)
    const left = ink.x - x
    const right = x + w - (ink.x + ink.w)
    assert.ok(Math.abs(left - right) < 0.2, `margins ${left.toFixed(2)} vs ${right.toFixed(2)}`)
    // The frame is the ink plus a hair of padding, not the printed page: that is what puts the text edge to edge
    // on a phone instead of leaving the page's own wide margins on screen.
    assert.ok(w < ink.w * 1.02, `frame ${w.toFixed(1)} vs ink ${ink.w.toFixed(1)}`)
  }
})

test('a page as wide as the frame is held inside it instead of being pushed off the edge', () => {
  const wide = page(4, 380)
  const [fx, fy, fw] = viewBoxOf(cropMushafSvg(wide))
  const ink = mushafInkBox(wide)
  assert.ok(ink.x >= fx - 0.05, 'left edge kept')
  assert.ok(ink.x + ink.w <= fx + fw + 0.05, 'right edge kept')
})

test('framing a page twice does not move it or grow the frame', () => {
  const once = cropMushafSvg(page(27, 309))
  const twice = cropMushafSvg(once)
  assert.equal(twice, once)
  assert.ok(once.includes('data-mushaf-frame'))
})

test('a page with no paths keeps the padding it always had', () => {
  const framed = cropMushafSvg('<svg viewBox="0 0 1000 1500"><path d="M0 0"/></svg>')
  assert.ok(framed.includes('viewBox="-18.0 -22.5 1036.0 1545.0"'))
  // Nothing is added to the root beyond the marker: the padding is the whole change for a page like this.
  assert.ok(!framed.includes('preserveAspectRatio'))
})

test('a path the reader does not understand leaves the page where it was, padded only', () => {
  const withArc = '<svg viewBox="0 0 382.68 547.09"><path d="M 20,20 a 10,10 0 0 1 10,10"/></svg>'
  const [x, , w, h] = viewBoxOf(cropMushafSvg(withArc))
  // No centring can be computed, so the page keeps the plain symmetric padding and is not moved at all.
  assert.ok(Math.abs(x + 6.888) < 0.1, `page moved by ${(x + 6.888).toFixed(2)}`)
  assert.ok(Math.abs(w - 396.456) < 0.1 && Math.abs(h - 563.503) < 0.1)
})

test('the frame is the text column, so its shape is the column shape', () => {
  const svg = page(27, 309)
  const [, , w, h] = viewBoxOf(cropMushafSvg(svg))
  const ink = mushafInkBox(svg)
  assert.ok(Math.abs(w / h - ink.w / ink.h) < 0.01, `frame ${(w / h).toFixed(4)} vs column ${(ink.w / ink.h).toFixed(4)}`)
})

// The printed frame: a real page carries the surah name across the top left, the juz name beside it and the page
// number at the foot, each in its own group. Ahmed wants them back («ده اللي بيخلي الصفحة تبان مصحف مش صورة»), at the
// size the page prints them, while the page's own wide margins still leave the screen.
const ornamented = () => '<svg viewBox="0 0 382.68 547.09">'
  + '<g id="md-non-quranic-header-surah-name"><path d="M 27,14 c 0,0 0,0 45,0 c 0,0 0,0 0,15 z"/></g>'
  + '<g id="md-non-quranic-header-juz-name"><path d="M 268,13 c 0,0 0,0 41,0 c 0,0 0,0 0,15 z"/></g>'
  + '<g id="md-page-inner" data-rect="0,0,0,0"><g id="md-line-01"><path id="p1" d="M 93,74 c 0,0 0,0 242,0 c 0,0 0,0 0,398 z"/></g></g>'
  + '<g id="md-non-quranic-page-number"><path d="M 207,516 c 0,0 0,0 15,0 c 0,0 0,0 0,8 z"/></g>'
  + '</svg>'

test('the surah name, the juz name and the page number come back inside the frame', () => {
  const svg = ornamented()
  const [x, y, w, h] = viewBoxOf(cropMushafSvg(svg))
  assert.ok(x <= 27 && x + w >= 309, `the surah and juz names are inside the frame: ${x.toFixed(1)}..${(x + w).toFixed(1)}`)
  assert.ok(y <= 13 && y + h >= 524, `the page number is inside the frame: ${y.toFixed(1)}..${(y + h).toFixed(1)}`)
  // The page's own wide margins still leave the screen, which is what put the text edge to edge on a phone.
  assert.ok(w < 382.68 * 0.85, `frame ${w.toFixed(1)} still carries the page margins`)
  // And a page without them is framed exactly as before.
  assert.ok(viewBoxOf(cropMushafSvg(page(27, 309)))[2] < mushafInkBox(page(27, 309)).w * 1.02)
})

test('a framed page keeps exactly one preserveAspectRatio, so the file still parses', () => {
  const framed = cropMushafSvg(page(27, 309))
  const rootTag = /<svg\b[^>]*>/.exec(framed)[0]
  // The real pages carry preserveAspectRatio on the root already. A second copy is a redefined attribute: the
  // browser refuses the whole file, the <img> fires onError, and the reader drops back to the raw CDN page.
  assert.equal((rootTag.match(/preserveAspectRatio=/g) || []).length, 1)
  const bare = '<svg viewBox="0 0 382.68 547.09"><path d="M 27,20 c 0,0 0,0 282,0 z"/></svg>'
  const bareRoot = /<svg\b[^>]*>/.exec(cropMushafSvg(bare))[0]
  assert.equal((bareRoot.match(/preserveAspectRatio=/g) || []).length, 0)
})

// The rule behind the preserveAspectRatio bug, written so the next padding change cannot bring it back: the crop
// may only rewrite the viewBox value. It must never add an attribute to the root, because the real pages already
// carry preserveAspectRatio, style, width and height, and a repeated attribute makes the file invalid SVG.
const rootAttrs = svg => {
  const tag = /<svg\b[^>]*>/.exec(svg)[0]
  return [...tag.matchAll(/([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=/g)].map(m => m[1])
}

test('the crop adds no attribute to the root, whatever the root already carries', () => {
  const roots = [
    '<svg version="1.1" id="Mushaf_Page_003" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" preserveAspectRatio="xMidYMid meet" viewBox="0 0 382.68 547.09" data-md-version="1.01"><path d="M 27,20 c 0,0 0,0 282,0 c 0,0 0,0 0,500 z"/></svg>',
    '<svg width="100%" height="100%" style="background:#fff" preserveAspectRatio="none" class="page" viewBox="0 0 382.68 547.09"><path d="M 73.5,20 c 0,0 0,0 282,0 c 0,0 0,0 0,500 z"/></svg>',
    '<svg viewBox="0 0 382.68 547.09"><path d="M 27,20 c 0,0 0,0 282,0 c 0,0 0,0 0,500 z"/></svg>'
  ]
  for (const root of roots) {
    const before = rootAttrs(root)
    const after = rootAttrs(cropMushafSvg(root))
    assert.equal(new Set(after).size, after.length, `duplicate attribute in ${after.join(',')}`)
    assert.deepEqual([...after].sort(), [...before, MUSHAF_FRAME_MARK].sort())
  }
})
