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

test('an odd page and an even page are both centred in the same frame', () => {
  const odd = page(27, 309)
  const even = page(73.5, 355.7)
  const [ox, oy, ow, oh] = viewBoxOf(cropMushafSvg(odd))
  const [ex, ey, ew, eh] = viewBoxOf(cropMushafSvg(even))
  // One frame size for every page: the page never changes scale from one page to the next.
  assert.equal(ow.toFixed(1), ew.toFixed(1))
  assert.equal(oh.toFixed(1), eh.toFixed(1))
  assert.equal(ey.toFixed(1), oy.toFixed(1))
  // Each page's own ink sits in the middle of that frame, with the same margin on both sides.
  const oddInk = mushafInkBox(odd)
  const evenInk = mushafInkBox(even)
  const oddLeft = oddInk.x - ox
  const oddRight = ox + ow - (oddInk.x + oddInk.w)
  const evenLeft = evenInk.x - ex
  const evenRight = ex + ew - (evenInk.x + evenInk.w)
  assert.ok(Math.abs(oddLeft - oddRight) < 0.2, `odd page margins ${oddLeft.toFixed(2)} / ${oddRight.toFixed(2)}`)
  assert.ok(Math.abs(evenLeft - evenRight) < 0.2, `even page margins ${evenLeft.toFixed(2)} / ${evenRight.toFixed(2)}`)
  // Centred, not cropped: the page still holds its whole ink.
  assert.ok(oddLeft > 0 && oddRight > 0 && evenLeft > 0 && evenRight > 0)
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

test('the frame the reader sizes itself from is the frame the page is drawn in', () => {
  const [, , w, h] = viewBoxOf(cropMushafSvg(page(27, 309)))
  assert.ok(Math.abs(MUSHAF_FRAME_ASPECT - w / h) < 0.001, `aspect ${MUSHAF_FRAME_ASPECT.toFixed(4)} vs ${(w / h).toFixed(4)}`)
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
