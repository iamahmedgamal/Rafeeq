import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the station sheet opens tall and can be dragged or tapped to fill the screen', () => {
  // The station sheet moved out of the saved read and into the tab's one search box; the metro sheet in Transit
  // is the control both of them follow.
  //
  // 2026-12-09: the trains station sheet is now as tall as its results, up to 70vh, instead of standing at a fixed
  // 70vh. Measured at 390x844: a one-station search left 391px of blank sheet under the single row, which is the
  // «الفراغ الكبير» Ahmed pointed at in the 00:09 video; the sheet is 216px now, with nothing blank under the row.
  // The full 39-station list still opens at 70vh (591px) and scrolls, so the tall sheet this test protects is
  // intact. The handle still fills the screen, because the tall state carries its own 92vh height: a max-height
  // alone left the tap doing nothing on a short list (measured: 216px before and after the tap). The metro sheet
  // in Transit was designed at a fixed height and keeps it.
  //
  // The same day, measured on the app itself (not a bare harness): the sheet was a position:fixed box inside the
  // tab's page container, which carries a transform, so it was laid out against that 3,796px box instead of the
  // screen — its bottom sat 14px BELOW the screen at 390x844 and 26px ABOVE it at 320x640. It is portaled to the
  // body now (like the metro sheet and the date sheet), so the bottom edge is the screen's bottom edge again.
  const trains = read('TrainsSearch.jsx')
  assert.match(trains, /aria-label=\{ts\("اسحب القائمة لتكبيرها أو تصغيرها"\)\}/, 'TrainsSearch.jsx has a grab handle')
  assert.match(trains, /onPointerMove=\{e=>\{if\(!sheetDrag\.current\)return/, 'TrainsSearch.jsx follows the drag')
  assert.match(trains, /setSheetTall\(v=>!v\)/, 'TrainsSearch.jsx also expands on tap')
  assert.match(trains, /picker && createPortal\(/, 'TrainsSearch.jsx portals the sheet so it is anchored to the screen')
  assert.match(trains, /: \{ maxHeight: '70vh' \}/, 'TrainsSearch.jsx caps the sheet at 70vh instead of fixing it there')
  assert.match(trains, /\? \{ height: '92vh', maxHeight: '92vh' \}/, 'TrainsSearch.jsx fills the screen when it is tall')
  assert.match(trains, /min-h-0 flex-1 space-y-1 overflow-y-auto/, 'TrainsSearch.jsx scrolls the list inside the cap')
  assert.equal(trains.includes('max-h-[82vh]'), false, 'TrainsSearch.jsx no longer caps the sheet at 82vh')

  const metro = read('Transit.jsx')
  assert.match(metro, /aria-label=\{ts\("اسحب القائمة لتكبيرها أو تصغيرها"\)\}/, 'Transit.jsx has a grab handle')
  assert.match(metro, /onPointerMove=\{e=>\{if\(!sheetDrag\.current\)return/, 'Transit.jsx follows the drag')
  assert.match(metro, /setSheetTall\(v=>!v\)/, 'Transit.jsx also expands on tap')
  assert.match(metro, /height:sheetTall\?'92vh':'70vh'/, 'Transit.jsx keeps its fixed collapsed and expanded height')
  assert.equal(metro.includes('max-h-[82vh]'), false, 'Transit.jsx no longer caps the sheet at 82vh')
})
