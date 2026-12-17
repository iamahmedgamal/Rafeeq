import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The form is locked until the policy read answers, and it used to say nothing about why: for up to the
// twenty-second request timeout an admin saw a dead form with an unchecked box and an empty number, which reads
// as a policy that is off rather than a read that has not answered.
const source = readFileSync(new URL('../src/admin/BestAnswerPolicySettings.jsx', import.meta.url), 'utf8')

test('a read in flight says the fields are locked and why', () => {
  assert.match(source, /readState==='reading'&&<p role="status"[^>]*>\{at\('جاري تحميل السياسة من الخادم… الحقول مقفولة/)
})

test('a failed read says the policy was not read, not that it is off', () => {
  assert.match(source, /readState==='error'&&<p role="status"[^>]*>\{at\('السياسة مش مقروءة من الخادم/)
  assert.match(source, /setReadState\('error'\)/)
})

test('a finished read clears the loading line', () => {
  assert.match(source, /setReadState\('ready'\)/)
})

test('the bonus range is written in words with spaces', () => {
  assert.match(source, /قيمة البونص الجديد \(من 0 إلى 100\)/)
  assert.doesNotMatch(source, /إلى100/)
})
