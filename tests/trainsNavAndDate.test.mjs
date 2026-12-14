import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { monthCells, shiftMonth, monthKey } from '../src/utils/monthGrid.js'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const read = name => fs.readFileSync(path.join(root, 'src/components', name), 'utf8')

// Two things Ahmed hit on build 416: the date asked him to type it with a numeric keypad, and pressing the trains
// screen put him back on the metro one. Both are held here: the picker's own grid, and the tab remembering where
// it was.
test('the day field is a month grid, not a keyboard', () => {
  const cells = monthCells('2026-12')
  assert.equal(cells.filter(Boolean).length, 31, 'December has 31 days')
  // 1 December 2026 is a Tuesday; the week starts on Saturday, so Saturday, Sunday and Monday are blank.
  assert.equal(cells.filter(Boolean)[0].iso, '2026-12-01')
  assert.equal(cells.indexOf(cells.filter(Boolean)[0]), 3)
  assert.equal(monthCells('2026-02').filter(Boolean).length, 28)
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
  assert.equal(shiftMonth('2026-01', -1), '2025-12')
  assert.equal(monthKey('2026-12-09'), '2026-12')
})

const picker = await (async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'picker-'))
  const out = path.join(dir, 'p.cjs')
  await build({ stdin: { contents: `import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import P from './src/components/ui/DatePicker.jsx';export const r=p=>renderToStaticMarkup(React.createElement(P,p))`, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'silent' })
  return require(out).r
})()

// Decision, 9 Dec: every day a reader sees is written in words, the picker's own label included. The field is
// still a button that opens a picker and still asks for no keyboard; only the day's shape changed.
test('the day field shows the day in words and opens a picker, with no typing field', () => {
  const markup = picker({ value: '2026-12-09', min: '2026-12-09' })
  assert.match(markup, /9 ديسمبر 2026/, 'the day is written in words')
  assert.match(markup, /data-testid="date-picker-open"/, 'it is a button that opens a picker')
  assert.doesNotMatch(markup, /inputMode="numeric"/, 'nothing asks for a numeric keyboard')
  assert.doesNotMatch(markup, /type="date"/, 'and it is not a native date input either')
})

test('the trains search uses the picker, not the typed field', () => {
  const search = read('TrainsSearch.jsx')
  assert.ok(search.includes("import DatePicker from './ui/DatePicker'"), 'the picker is the day field')
  assert.equal(search.includes('DateInput'), false, 'the typed field is gone from this box')
})

test('the transit tab remembers its own screen, so trains opens trains', () => {
  const transit = read('Transit.jsx')
  assert.ok(transit.includes("localStorage.getItem('rfq_transit_sub')"), 'the last screen is read back')
  assert.ok(transit.includes("localStorage.setItem('rfq_transit_sub',key)"), 'and written when it changes')
  assert.ok(transit.includes("useState(()=>focus?.sub==='trains'&&focus.query?focus.query:'')"), 'a deep link still lands on trains')
})
