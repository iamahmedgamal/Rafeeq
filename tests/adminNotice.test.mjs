import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { familySyncNotice, serverFailureLine, FAMILY_SYNC_FAILED } from '../src/utils/adminNotice.js'

const FALLBACK = 'تحديث حالة الطلب ما تمش. جرّب تاني.'

test('a clean save adds nothing to the success line', () => {
  assert.equal(familySyncNotice(true), '')
  assert.equal(familySyncNotice(undefined), '', 'an answer that does not say is not a failure')
})

test('a family sync that failed is said on the same line as the success', () => {
  const notice = familySyncNotice(false)
  assert.equal(notice, ' ' + FAMILY_SYNC_FAILED)
  assert.match(notice, /مزامنة أفراد الأسرة/)
})

test('the server\'s own Arabic sentence is kept', () => {
  assert.equal(serverFailureLine({ message: 'الطلب مش موجود' }, FALLBACK), 'الطلب مش موجود')
  assert.equal(serverFailureLine({ message: '  المرجع ده اتعمد قبل كده  ' }, FALLBACK), 'المرجع ده اتعمد قبل كده')
})

test('a browser sentence never reaches the owner', () => {
  for (const text of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.', 'The operation was aborted.']) {
    assert.equal(serverFailureLine({ message: text }, FALLBACK), FALLBACK, text)
  }
})

test('an empty or missing message falls back too', () => {
  assert.equal(serverFailureLine(undefined, FALLBACK), FALLBACK)
  assert.equal(serverFailureLine({}, FALLBACK), FALLBACK)
  assert.equal(serverFailureLine({ message: '' }, FALLBACK), FALLBACK)
  assert.equal(serverFailureLine({ message: '   ' }, FALLBACK), FALLBACK)
  assert.equal(serverFailureLine('Failed to fetch', FALLBACK), FALLBACK, 'a bare string is not a server sentence')
})

test('the dashboard uses these lines on the payment paths', () => {
  const source = readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')
  assert.match(source, /familySyncNotice\(data\.familySynced, lang\)/, 'the approval answer is read')
  assert.match(source, /familySyncNotice\(j\.familySynced, lang\)/, 'the status update answer is read')
  assert.doesNotMatch(source, /'خطأ: ' \+ e\.message/, 'the raw browser message is gone')
  assert.match(source, /serverFailureLine\(e, at\('تحديث حالة الطلب ما تمش\. جرّب تاني\.'\), lang\)/)
})
