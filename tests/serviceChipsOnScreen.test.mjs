// 9 Dec: the category chips are the tap targets a thumb hits most, and the two that are on screen without opening
// anything are the current category and the toggle. Both measured 44 at 320 and 360 in a real render, so the rule
// holds and this test states it on those two elements by name.
// The chips inside the opened panel keep their own coverage in tests/appTapFloor.test.mjs; this file adds the two
// that are reachable without opening anything, and touches no existing test.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

// The class list is read off the element itself. Slicing the tag to its next '>' cuts it short, because the toggle
// carries an arrow function in onClick.
const classList = (id) => {
  const at = app.indexOf(`data-testid="${id}"`)
  if (at < 0) return ''
  const cls = app.indexOf('className="', at)
  return cls < 0 ? '' : app.slice(cls + 11, app.indexOf('"', cls + 11))
}

for (const id of ['service-cat-current', 'service-cats-toggle']) {
  test(`${id} clears the 44px floor`, () => {
    const classes = classList(id)
    assert.ok(classes, `${id} is on the services screen and carries a class list`)
    assert.match(classes, /min-h-11/, `${id} is at least 44 tall`)
  })
}
