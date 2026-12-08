import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the station sheet opens tall and can be dragged or tapped to fill the screen', () => {
  // The station sheet moved out of the saved read and into the tab's one search box; the metro sheet in Transit
  // is the control both of them follow.
  for (const file of ['Transit.jsx', 'TrainsSearch.jsx']) {
    const s = read(file)
    assert.match(s, /aria-label="اسحب القائمة لتكبيرها أو تصغيرها"/, `${file} has a grab handle`)
    assert.match(s, /onPointerMove=\{e=>\{if\(!sheetDrag\.current\)return/, `${file} follows the drag`)
    assert.match(s, /setSheetTall\(v=>!v\)/, `${file} also expands on tap`)
    assert.match(s, /height:sheetTall\?'92vh':'70vh'/, `${file} has a collapsed and an expanded height`)
    assert.equal(s.includes('max-h-[82vh]'), false, `${file} no longer caps the sheet at 82vh`)
  }
})
