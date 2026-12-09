// The templates screen must never turn an unread server into "there is no custom text". Each read state has its own
// sentence, and a real zero is only printed after a successful read.
import test from 'node:test'
import assert from 'node:assert/strict'
import { templatesReadText } from '../src/admin/templatesReadText.js'

test('before the read the line names the unknown state and prints no number', () => {
  const text = templatesReadText({ state: 'idle', stored: {}, total: 5 })
  assert.match(text, /لسه ما اتقرأش/)
  assert.doesNotMatch(text, /\d/)
})

test('a failed read is its own sentence and never claims zero', () => {
  const text = templatesReadText({ state: 'error', stored: {}, total: 5 })
  assert.match(text, /فشلت قراءة نصوص الرسائل/)
  assert.doesNotMatch(text, /\d/)
})

test('a successful read with nothing stored says zero out of the total', () => {
  assert.match(templatesReadText({ state: 'ready', stored: {}, total: 5 }), /0 من 5/)
})

test('a successful read with stored texts prints the count', () => {
  const text = templatesReadText({ state: 'ready', stored: { a: 'x', b: 'y' }, total: 5 })
  assert.match(text, /2 نص مخصص محفوظ من 5/)
})

test('a ready read with no count in the payload says so instead of guessing', () => {
  assert.match(templatesReadText({ state: 'ready', stored: null, total: 5 }), /مفيش عدد متاح/)
})
