import test from 'node:test'
import assert from 'node:assert/strict'
import { feeCaveat, feeAskLine, papersFootnote } from '../src/utils/submissionChannel.js'

// The traffic-fines papers screen is online end to end, and it told the reader «فاسأل المكتب قبل ما تدفع» and
// «واتأكد من المكتب» — an office that this service has no route through.
test('an online service is never told to ask the office about its fees', () => {
  assert.match(feeCaveat(true), /صفحة الخدمة/, 'the fee caveat points at the service page')
  assert.doesNotMatch(feeCaveat(true), /المكتب/, 'the fee caveat does not send anyone to an office')
  assert.match(feeAskLine(true), /صفحة الخدمة/, 'the ask line points at the service page')
  assert.match(papersFootnote(true), /صفحة الخدمة/, 'the footnote points at the service page')
  assert.doesNotMatch(papersFootnote(true), /من المكتب/, 'the footnote does not send anyone to an office')
})

test('an in-person service keeps the office wording', () => {
  assert.match(feeCaveat(false), /فاسأل المكتب/, 'the fee caveat keeps the office')
  assert.match(feeAskLine(false), /اسأل المكتب/, 'the ask line keeps the office')
  assert.match(papersFootnote(false), /من المكتب/, 'the footnote keeps the office')
})
