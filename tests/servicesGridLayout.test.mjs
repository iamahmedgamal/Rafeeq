// Ahmed, 8 Dec: the services are boxes in a grid again, not a horizontal slider he has to swipe. The screen is
// a place to scan, so the guard pins the shape and the absence of a scroller rather than the exact classes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the services are drawn in a two-column grid', () => {
  const grids = app.match(/data-testid="svc-grid" className="grid grid-cols-2 gap-2"/g) || []
  assert.ok(grids.length >= 2, 'the search results and the sections both draw the grid, found ' + grids.length)
  assert.ok(/className="grid grid-cols-2 gap-2"/.test(app), 'the grid class is gone')
})

test('no service list is a horizontal scroller any more', () => {
  assert.ok(!/overflow-x-auto/.test(app), 'a horizontal scroller came back to the services screen')
  assert.ok(!/snap-x/.test(app), 'a snap slider came back to the services screen')
})

test('a grid cell keeps the 44px tap target and its own favourite label', () => {
  // 9 Dec: same change as serviceRowTouch — the cell's name is a filled button carrying the press answer,
  // and it still has to reach the 44px minimum.
  assert.match(app, /className="rf-tap flex min-h-11[^"]*">\{s\.name\}/)
  assert.match(app, /aria-label=\{isFav\?ts\('شيل \{name\} من المفضلة', \{name: s\.name\}\):ts\('ثبّت \{name\} في المفضلة', \{name: s\.name\}\)\}/)
})
