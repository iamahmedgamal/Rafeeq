// The count line answers one question: how many schools the server holds. An unread or failed read must say so and
// must never print a zero, because a zero reads as "the server has no schools".
import test from 'node:test'
import assert from 'node:assert/strict'
import { schoolCatalogCountText } from '../src/admin/schoolCatalogText.js'

test('an unread catalog says so and prints no number', () => {
  const text = schoolCatalogCountText({ state: 'idle', loaded: 0, more: false })
  assert.match(text, /لسه ما اتقرأش/)
  assert.doesNotMatch(text, /\d/)
})

test('a failed read is its own sentence, not a zero', () => {
  const text = schoolCatalogCountText({ state: 'error', loaded: 0, more: false })
  assert.match(text, /فشلت قراءة المدارس السحابية/)
  assert.doesNotMatch(text, /\d/)
})

test('a read catalog prints the count, and says when a second page exists', () => {
  assert.match(schoolCatalogCountText({ state: 'ready', loaded: 0, more: false }), /^0 مدرسة سحابية محمّلة$/)
  assert.match(schoolCatalogCountText({ state: 'ready', loaded: 100, more: true }), /100 مدرسة سحابية محمّلة · فيه دفعة تانية/)
})
