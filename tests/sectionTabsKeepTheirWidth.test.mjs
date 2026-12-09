import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 9 Dec, measured at 360: «دليل المدارس (12)» made its tab wider than its two neighbours, and the row shifted
// whenever the count changed or a label wrapped to two lines. A tab row shares its width evenly; the label wraps
// inside its own tab instead of resizing it.
test('section tabs share the row evenly instead of sizing to their label', () => {
  const src = readFileSync('src/components/ui/StateViews.jsx', 'utf8')
  const line = src.split('\n').find(l => l.includes("rf-press inline-flex min-h-11")) || ''
  assert.ok(line, 'the tab button line disappeared')
  assert.match(line, /flex-1 basis-0/, 'a default-mode tab does not take an equal share of the row')
})
