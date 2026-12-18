// The live-control limits table (src/admin/LiveLimitRow.jsx) draws three state sentences from
// src/admin/liveReadState.js. They were Arabic-only, so an English screen showed «فاضي فعلًا» beside English
// field labels. Every sentence the reader can see is checked here in both languages, and the dictionary entry
// for the empty-value sentence is checked directly, so deleting it fails this test instead of leaking again.
import test from 'node:test'
import assert from 'node:assert/strict'
import { liveFieldText, liveReadText, LIVE_EMPTY_TEXT } from '../src/admin/liveReadState.js'
import { adminText } from '../src/admin/adminI18n.js'

test('an English live field never shows an Arabic state word', () => {
  assert.equal(liveFieldText({ readState: 'loading', value: null, lang: 'en' }), 'Not read yet')
  assert.equal(liveFieldText({ readState: 'failed', value: null, lang: 'en' }), 'Reading failed')
  assert.equal(liveFieldText({ readState: 'ready', value: null, lang: 'en' }), adminText('en', LIVE_EMPTY_TEXT))
  assert.equal(liveFieldText({ readState: 'ready', value: '', lang: 'en' }), adminText('en', LIVE_EMPTY_TEXT))
  assert.equal(liveReadText('loading', 'en'), 'Not read yet')
  assert.equal(liveReadText('failed', 'en'), 'Reading failed')
})

test('a ready field with a value still shows the number, not a sentence', () => {
  assert.equal(liveFieldText({ readState: 'ready', value: 40, lang: 'en' }), '40')
  assert.equal(liveFieldText({ readState: 'ready', value: 0, lang: 'en' }), '0')
})

test('the Arabic screen keeps the Arabic sentences', () => {
  assert.equal(liveFieldText({ readState: 'ready', value: null, lang: 'ar' }), 'فاضي فعلًا')
  assert.equal(liveFieldText({ readState: 'loading', lang: 'ar' }), 'لسه ما اتقرأش')
  assert.equal(liveReadText('failed', 'ar'), 'فشلت القراءة')
})

test('every live state sentence has an English entry', () => {
  for (const sentence of [LIVE_EMPTY_TEXT, 'لسه ما اتقرأش', 'فشلت القراءة']) {
    assert.notEqual(adminText('en', sentence), sentence, `no English entry for ${sentence}`)
  }
})
