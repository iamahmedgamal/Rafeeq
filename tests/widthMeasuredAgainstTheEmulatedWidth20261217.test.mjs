// 17 Dec, third time this class of bug in one session: a width measurement that cannot fail.
// scrollWidth compared against innerWidth moves both sides at once, so a page that is wider than the phone
// still measured "fits". One reading even came back 605/588 because innerWidth reported a width the emulation
// never set. The rule Ahmed set: measure clientWidth against the width we asked for, as a fixed constant.
// This test guards the guard: it fails if the script ever goes back to a moving baseline.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('scripts/smoke-ui.mjs', 'utf8')

test('no width assertion compares against a value that moves with the content', () => {
  const lines = src.split('\n')
  const offenders = []
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // a comment may name the bug it explains
    if (!/scrollWidth/.test(line)) return
    // The only legal baseline is the fixed width passed to assertFitsWidth.
    if (/innerWidth|window\.innerWidth|documentElement\.clientWidth\s*\+/.test(line)) offenders.push((i + 1) + ': ' + line.trim())
  })
  assert.deepEqual(offenders, [], 'width compared against a moving baseline')
  assert.ok(!/scrollWidth\s*<=\s*innerWidth/.test(src), 'scrollWidth <= innerWidth is still in the script')
})

test('every measured width is compared to the width that was emulated', () => {
  const calls = [...src.matchAll(/assertFitsWidth\((\d+)\)/g)].map(m => Number(m[1]))
  assert.deepEqual(calls, [390, 320], 'the measured widths changed: ' + JSON.stringify(calls))
  const helper = src.slice(src.indexOf('const assertFitsWidth'), src.indexOf('const assertFitsWidth') + 700)
  assert.match(helper, /documentElement\.clientWidth/, 'the helper does not read clientWidth')
  assert.match(helper, /client,expected|client\s*!==\s*expected|client===expected/, 'the helper does not assert the emulated width')
  assert.match(helper, /scroll<=expected|scroll\s*<=\s*expected/, 'the helper does not compare scrollWidth to the fixed width')
})
