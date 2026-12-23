// Muse review abfedec0, items 11 and 19-22: five small defects that shipped together - a failure message pinned to
// Arabic, a read with no catch, an error with no way back, three buttons that could be pressed twice, and a branch that
// answered the same thing in both arms.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('a failed suggestion says it in the reader’s language', () => {
  const src = read('src/components/ProductsDirectory.jsx')
  assert.match(src, /failureText\(error, en \? 'en' : 'ar'\)/)
  assert.doesNotMatch(src, /failureText\(error, 'ar'\)/)
})

test('the correction read cannot leave an unhandled rejection', () => {
  const src = read('src/components/MicrobusLines.jsx')
  const at = src.indexOf("loadRefCollection('transitData')")
  assert.ok(at > -1)
  assert.match(src.slice(at, at + 260), /\.catch\(\(\)=>\{\}\)/)
})

test('a failed suggestions read has a way back', () => {
  const src = read('src/components/MySuggestions.jsx')
  assert.match(src, /const \[attempt, setAttempt\] = useState\(0\)/)
  assert.match(src, /\}, \[uid, refreshKey, attempt\]\)/)
  assert.match(src, /setAttempt\(n => n \+ 1\)/)
})

test('the three route actions cannot be pressed twice', () => {
  const src = read('src/components/MetroRouteSummary.jsx')
  for (const name of ['onShare', 'onSave', 'onExpense']) {
    assert.match(src, new RegExp(`onClick=\\{run\\(${name}\\)\\} disabled=\\{busy\\}`), `${name} is guarded`)
  }
  assert.match(src, /const \[busy, setBusy\] = useState\(false\)/)
})

test('the wrapper no longer claims a branch it does not have', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.doesNotMatch(src, /const Wrap = inline \? 'div' : 'div'/)
  assert.match(src, /const Wrap = 'div'/)
})
