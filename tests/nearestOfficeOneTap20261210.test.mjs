// Ahmed, 9 Dec, item 20 of the 25: «أقرب مكتب ليا» يفتح أقرب مكتب على طول مش قايمة.
// The service card carried a filled button that unfolded «المكاتب والخدمات القريبة» and scrolled to it, so a tap
// that asked «which office is closest» answered with a list of everything nearby. The button now asks the
// nearest-office component for one office, and the fold stays as the way to browse the whole directory.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the card button asks for one office instead of opening the offices fold', () => {
  const app = read('src/App.jsx')
  const at = app.indexOf('data-testid="service-nearest-office"')
  assert.ok(at > 0, 'the card still has its nearest-office button')
  const line = app.slice(at, app.indexOf('\n', at))
  assert.ok(!line.includes('svc-places-fold'), 'it no longer opens the fold')
  assert.ok(!line.includes(".open=true"), 'and no longer forces the fold open')
  assert.match(line, /setNearAsk\(/, 'it asks the nearest-office component')
})

test('the card renders one office answer, with no second button of its own', () => {
  const app = read('src/App.jsx')
  const at = app.indexOf('data-testid="service-nearest-office"')
  const after = app.slice(at, app.indexOf('data-testid="service-places-fold"', at))
  assert.match(after, /<NearestOffice lang=\{lang\} single hideButton ask=\{nearAsk\}\/>/, 'one office, no duplicate button, triggered by the card button')
})

test('single mode ranks one office, not three', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.match(src, /const many = single \? \{ perKind: 1, total: 1 \} : \{ perKind: 3, total: 3 \}/, 'single asks the ranker for one')
  assert.match(src, /nearest-office-one/, 'the single answer is marked for the tests and for the screen')
  assert.match(src, /أقرب مكتب ليك/, 'it says «the office closest to you», not «closest offices»')
})

test('a caller with its own button still gets the locate run, and the fold stays for browsing', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.match(src, /useEffect\(\(\) => \{ if \(ask > 0\) locate\(\) \}, \[ask\]\)/, 'the ask counter triggers the same locate')
  assert.match(src, /\{!hideButton && <button/, 'the component hides its own button when the caller owns one')
  const app = read('src/App.jsx')
  assert.ok(app.includes('data-testid="service-places-fold"'), 'the offices fold is still on the card for the full directory')
})

test('the straight-line caveat survives the single answer', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.match(src, /مسافة خط مستقيم تقريبية/, 'the distance is still labelled approximate')
  assert.match(src, /اتأكد من المكتب قبل ما تتحرك/, 'and the card still says to confirm before moving')
})
