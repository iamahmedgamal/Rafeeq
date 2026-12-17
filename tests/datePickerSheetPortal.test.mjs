import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/ui/DatePicker.jsx', import.meta.url), 'utf8')

// Measured on the trains tab at 390: tapping «9 ديسمبر 2026» opened the «يوم السفر» sheet at y=5063 in a
// 5979px document, because the page wrapper carries a filled page-enter animation and a filled transform
// (even the identity matrix) makes it the containing block for a position:fixed child. The sheet is portalled
// to the body so no ancestor transform can move it, and the day cells are 44px so a day is a full tap target.
test('the day sheet is portalled to the body, not drawn inside the page', () => {
  assert.match(src, /import \{ createPortal \} from 'react-dom'/, 'DatePicker imports createPortal')
  assert.match(src, /\{open && createPortal\(<div/, 'the sheet opens through createPortal')
  assert.match(src, /, document\.body\)\}/, 'the sheet is portalled to document.body')
  assert.doesNotMatch(src, /\{open && <div/, 'no sheet is rendered inline in the page flow')
})

test('every day in the grid is a 44px target', () => {
  const cell = src.match(/<button key=\{cell\.iso\}[\s\S]*?<\/button>/)
  assert.ok(cell, 'the day cell is in DatePicker')
  assert.match(cell[0], /min-h-11/, 'the day cell is at least 44px tall')
  assert.match(cell[0], /min-w-11/, 'the day cell is at least 44px wide')
  assert.doesNotMatch(cell[0], /min-h-10\b/, 'the 40px height is gone')
})

// Measured at 390 on the trains tab: the label drew «9» at x=121 and the year's last digit at x=155, so the day
// sat on the left of its own words. An Arabic reader takes the first number from the right, so the label follows
// the page direction instead of forcing ltr.
test('the day label runs in the reading direction, so the day comes first', () => {
  const label = src.match(/<bdi[^>]*>\{value \? arDate\(value, lang\)/)
  assert.ok(label, 'the date label is in DatePicker')
  assert.match(label[0], /dir="auto"/, 'the label follows the page direction')
  assert.doesNotMatch(label[0], /dir="ltr"/, 'the label no longer forces ltr')
})
