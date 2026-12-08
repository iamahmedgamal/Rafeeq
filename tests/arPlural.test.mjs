import test from 'node:test'
import assert from 'node:assert/strict'
import { arCount, MEMBERS_FORMS, REQUEST_TYPES_FORMS } from '../src/utils/arPlural.js'
test('arabic counted nouns', () => {
  assert.equal(arCount(1, MEMBERS_FORMS), 'فرد واحد')
  assert.equal(arCount(2, MEMBERS_FORMS), 'فردان')
  assert.equal(arCount(3, MEMBERS_FORMS), '3 أفراد')
  assert.equal(arCount(10, MEMBERS_FORMS), '10 أفراد')
  assert.equal(arCount(11, MEMBERS_FORMS), '11 فردًا')
  assert.equal(arCount(0, MEMBERS_FORMS), 'لا أفراد')
  assert.equal(arCount(5, REQUEST_TYPES_FORMS), '5 أنواع من الطلبات')
  assert.equal(arCount(2, REQUEST_TYPES_FORMS), 'نوعان')
  assert.equal(arCount('x', REQUEST_TYPES_FORMS), '0 نوعًا')
})
