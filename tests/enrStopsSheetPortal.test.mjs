import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')

// Measured on the trains tab at 390: tapping «المحطات» on a trip opened the stops sheet at y=15693 in a 16300px
// document, so the person tapped and nothing appeared. The board renders inside the page wrapper, and rf-page-enter
// carries a filled transform, which makes that wrapper the containing block for a position:fixed child. The sheet is
// portalled to the body, so no ancestor transform can move it. Without this test the portal can be dropped again and
// nothing else fails: the ENR tests check what the sheet says, not where it is drawn.
test('the stops sheet is portalled to the body, not drawn inside the board', () => {
  assert.match(src, /import \{ createPortal \} from 'react-dom'/, 'EnrDayBoard imports createPortal')
  assert.match(src, /\{stopsTrain && createPortal\(<div onClick=\{\(\) => setStopsTrain\(null\)\}/, 'the sheet opens through createPortal')
  assert.match(src, /, document\.body\)\}/, 'the sheet is portalled to document.body')
  assert.doesNotMatch(src, /\{stopsTrain && <div onClick=\{\(\) => setStopsTrain\(null\)\}/, 'no stops sheet is drawn inline in the board')
})

test('the sheet keeps its dialog, its test id and its close control', () => {
  assert.match(src, /data-testid="enr-day-stops-sheet"/, 'the sheet keeps the test id')
  assert.match(src, /role="dialog" aria-modal="true"/, 'the sheet is a modal dialog')
  assert.match(src, /onClick=\{\(\) => setStopsTrain\(null\)\}[^>]*aria-label=\{trEn\('إغلاق'/, 'the sheet still has its close button')
})
