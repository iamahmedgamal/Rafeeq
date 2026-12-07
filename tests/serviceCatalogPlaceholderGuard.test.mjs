import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeServiceCatalog, remoteServiceFields, isPlaceholderValue} from '../src/utils/serviceCatalog.js'

// A value typed into the dashboard is not source, so tests/placeholderValues.test.mjs never sees it. These cases
// pin the other end: whatever the dashboard sends, a word standing where a fact belongs must not reach the screen.
const WORD = 'غير محدد'
const UNAVAILABLE = 'غير متوفر'

const BUILTIN = [
  {id: 'id-card', name: 'بطاقة الرقم القومي', docs: ['بطاقة قديمة أو شهادة ميلاد'], note: 'شروط الجهة المنشورة'},
  {id: 'passport', name: 'جواز السفر', docs: ['بطاقة الرقم القومي']},
]

test('a dashboard field that is only a placeholder does not replace the built-in value', () => {
  const merged = mergeServiceCatalog(BUILTIN, [{id: 'id-card', note: WORD, docs: [UNAVAILABLE]}])
  const row = merged.find(r => r.id === 'id-card')
  assert.equal(row.note, 'شروط الجهة المنشورة')
  assert.deepEqual(row.docs, ['بطاقة قديمة أو شهادة ميلاد'])
})

test('a real dashboard value still wins over the built-in value', () => {
  const merged = mergeServiceCatalog(BUILTIN, [{id: 'id-card', note: 'شروط محدثة من الجهة'}])
  assert.equal(merged.find(r => r.id === 'id-card').note, 'شروط محدثة من الجهة')
})

test('a dashboard row of only placeholders adds no field to a new service', () => {
  const merged = mergeServiceCatalog(BUILTIN, [{id: 'cloud-only', name: WORD, note: UNAVAILABLE}])
  assert.deepEqual(merged.find(r => r.id === 'cloud-only'), {id: 'cloud-only'})
})

test('a field the merge dropped is not reported as a dashboard choice', () => {
  const fields = remoteServiceFields([{id: 'id-card', name: 'بطاقة الرقم القومي', note: WORD}])
  assert.deepEqual(fields['id-card'], ['name'])
})

test('the check reads a whole value, never a sentence that mentions the words', () => {
  assert.equal(isPlaceholderValue(WORD), true)
  assert.equal(isPlaceholderValue(UNAVAILABLE), true)
  assert.equal(isPlaceholderValue('العام الدراسي غير محدد'), false)
  assert.equal(isPlaceholderValue(['ملف', 'صورة']), false)
})
