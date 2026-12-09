// The count line answers one question: how many schools the server holds. An unread or failed read must say so and
// must never print a zero, because a zero reads as "the server has no schools".
//
// 2026-12-09 text correction: a ready page whose server total was not read used to print only "100 مدرسة سحابية
// محمّلة", which read as if the loaded page were the whole catalog. The line now names the unread server total. The
// two assertions below were rewritten to match that sentence; this is a text correction, not a loosened guard.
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
  assert.match(schoolCatalogCountText({ state: 'ready', loaded: 0, more: false }), /^0 مدرسة سحابية محمّلة/)
  assert.match(schoolCatalogCountText({ state: 'ready', loaded: 100, more: true }), /100 مدرسة سحابية محمّلة · فيه دفعة تانية/)
})

test('a server total that was not read is named, not left to look like the page count', () => {
  const text = schoolCatalogCountText({ state: 'ready', loaded: 100, more: false, total: null })
  assert.match(text, /عدد الخادم مش مقروء/)
  assert.ok(!/على الخادم/.test(text), 'no number is printed as the server total')
})

test('a server total that was read is printed beside the loaded page', () => {
  const text = schoolCatalogCountText({ state: 'ready', loaded: 100, more: true, total: 954 })
  assert.match(text, /^954 مدرسة على الخادم · 100 محمّلة · فيه دفعة تانية$/)
})
