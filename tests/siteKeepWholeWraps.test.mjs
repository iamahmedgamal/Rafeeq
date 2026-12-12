import test from 'node:test'
import assert from 'node:assert/strict'
import { keepWhole, KEEP_WHOLE_MAX } from '../src/site/keepWhole.js'

// The service pages set overflow-wrap:anywhere, so a parenthesised breakdown is kept on one line or it breaks in
// the middle of its arithmetic. Keeping it whole is only safe while it fits a phone: the 61-character breakdown on
// /services/electricity-tariff/ rendered 440px wide inside a 314px list item and pushed the whole document to 498px
// at a 390px viewport (measured on the live site 2026-12-13). So no single nowrap run may exceed the guard.

const nowrapRuns = html => [...html.matchAll(/white-space:nowrap[^>]*>([^<]*)</g)].map(m => m[1])

const ELECTRICITY = '95 قرشًا للك.و.س للجزء من صفر إلى 200 (150 ك.و.س = 142.5 جنيهًا، 200 ك.و.س = 190 جنيهًا قبل الرسوم)'

test('the breakdown that broke the phone page no longer becomes one nowrap run', () => {
  const out = keepWhole(ELECTRICITY)
  const runs = nowrapRuns(out)
  assert.ok(!runs.some(r => r.includes('150 ك.و.س') && r.includes('200 ك.و.س')), 'both quantities stayed in one run: ' + runs.join(' | '))
  for (const run of runs) assert.ok(run.length <= KEEP_WHOLE_MAX, 'a nowrap run is wider than the guard: ' + run)
})

test('a short breakdown still stays on one line', () => {
  const out = keepWhole('68 قرشًا للك.و.س (50 ك.و.س = 34 جنيهًا قبل الرسوم)')
  assert.deepEqual(nowrapRuns(out), ['(50 ك.و.س = 34 جنيهًا قبل الرسوم)'])
})

test('a long parenthetical with no comma is left to wrap instead of overflowing', () => {
  const out = keepWhole('رسم (كلام طويل جدًا من غير أي فاصلة عربية خالص في النص ده كله)')
  assert.equal(nowrapRuns(out).length, 0)
  assert.ok(out.includes('كلام طويل جدًا'), 'the words survive')
})

test('escaping still happens before the wrapping', () => {
  const out = keepWhole('سعر (5 < 6 & "نص")')
  assert.ok(out.includes('&lt;') && out.includes('&amp;') && out.includes('&quot;'), out)
  assert.ok(!out.includes('<6'), out)
})

test('a price with no parenthetical is untouched apart from escaping', () => {
  assert.equal(keepWhole('95 قرشًا للك.و.س'), '95 قرشًا للك.و.س')
})
