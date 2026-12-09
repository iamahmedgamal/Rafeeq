// Two chip rows were cut or loose on a 360 screen (measured on the head, 9 Dec 2026):
//  - the worship row's five chips needed 337px inside a 326px box, so «المسبحة» was sliced by 11px at the edge;
//  - the services category row left 115px of empty band beside its two pills, so it read as a broken control.
// These pin the chrome budget and the even split, so a later edit cannot silently bring either back.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the compact chip row keeps its chrome inside a 360 screen', () => {
  const src = read('src/components/ui/StateViews.jsx')
  const row = src.match(/compact \? "([^"]+)"/)
  assert.ok(row, 'the compact chip row class must stay findable')
  const cls = row[1]
  assert.match(cls, /gap-0\.5/, 'gap budget stays at 0.5: five chips at gap-1 overflow a 360 box')
  assert.match(cls, /(^| )px-1( |$)/, 'the row keeps one unit of side padding, not 1.5')
  assert.match(cls, /overflow-x-auto/, 'narrower screens still scroll the row instead of clipping it')
})

test('compact chips carry one unit of side padding', () => {
  const src = read('src/components/ui/StateViews.jsx')
  assert.match(src, /compact \? 'px-1' : 'px-2\.5'/, 'compact chips stay at px-1 so five labels fit at 360')
})

test('the services category row splits evenly instead of leaving a dead band', () => {
  const app = read('src/App.jsx')
  const current = app.match(/service-cat-current"[\s\S]{0,400}?className="([^"]+)"/)
  const toggle = app.match(/service-cats-toggle"[\s\S]{0,400}?className="([^"]+)"/)
  assert.ok(current, 'the current-category pill must stay findable')
  assert.ok(toggle, 'the categories toggle must stay findable')
  for (const [name, cls] of [['current', current[1]], ['toggle', toggle[1]]]) {
    assert.match(cls, /flex-1/, `${name} pill must share the row with the other`)
    assert.match(cls, /min-w-0/, `${name} pill must be allowed to shrink inside the row`)
  }
})
