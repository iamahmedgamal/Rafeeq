import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

// The panel's floor is 44. The app had ten controls sitting at 40, which is the same defect one surface over: a chip
// you have to aim at. This holds the floor on the app side so it cannot drift back.
test('no tappable control in the app is under 44', () => {
  const files = ['src/App.jsx', 'src/components/Schools.jsx', 'src/components/Family.jsx', 'src/components/RewardsCenter.jsx', 'src/components/EnrDatedSamples.jsx']
  for (const f of files) {
    const src = read(f)
    assert.ok(!/min-h-10\b/.test(src), `${f}: no 40px tap target left`)
  }
})

// The category chips are the ones a thumb hits most, so they are named on their own.
test('the category chips are 44 tall', () => {
  const app = read('src/App.jsx')
  assert.match(app, /rf-tap min-h-11 rounded-2xl/, 'category chips are 44')
  assert.match(app, /min-h-11 shrink-0 whitespace-nowrap rounded-2xl/, 'the categories toggle is 44')
})
