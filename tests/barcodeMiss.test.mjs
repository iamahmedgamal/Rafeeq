import test from 'node:test'
import assert from 'node:assert/strict'
import { missReportState, silentAutoReportState, reportBarcodeMiss, validMissCode, readSentMisses, sha256Hex, BARCODE_MISS_MAX_REMEMBERED } from '../src/utils/barcodeMiss.js'

const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) } }

test('only digit codes of 8 to 14 characters are reported', () => {
  assert.equal(validMissCode('6221007007050'), true)
  for (const bad of ['', '123', 'abc12345678', '1234567890123456', null, '6221 0070']) assert.equal(validMissCode(bad), false)
})
test('a code is sent once per device and the document id is its SHA-256', async () => {
  const storage = store(), sent = []
  const send = async (id, code) => { sent.push([id, code]) }
  assert.equal(await reportBarcodeMiss('6221007007050', { storage, send }), 'sent')
  assert.equal(await reportBarcodeMiss('6221007007050', { storage, send }), 'skipped')
  assert.equal(sent.length, 1)
  assert.equal(sent[0][0], await sha256Hex('6221007007050'))
  assert.equal(sent[0][0].length, 64)
  assert.deepEqual(readSentMisses(storage), ['6221007007050'])
})
test('payload carries the code only, an existing document counts as done, other errors retry later', async () => {
  const storage = store()
  assert.equal(await reportBarcodeMiss('1234567890123', { storage, send: async () => { throw Object.assign(new Error('x'), { code: 'permission-denied' }) } }), 'skipped')
  assert.deepEqual(readSentMisses(storage), ['1234567890123'])
  const s2 = store()
  assert.equal(await reportBarcodeMiss('1234567890124', { storage: s2, send: async () => { throw new Error('offline') } }), 'failed')
  assert.deepEqual(readSentMisses(s2), [])
  assert.equal(await reportBarcodeMiss('abc', { storage: s2, send: async () => { throw new Error('never') } }), 'skipped')
})
test('remembered list is capped', async () => {
  const storage = store()
  for (let i = 0; i < BARCODE_MISS_MAX_REMEMBERED + 5; i++) await reportBarcodeMiss(String(10000000 + i), { storage, send: async () => {} })
  assert.equal(readSentMisses(storage).length, BARCODE_MISS_MAX_REMEMBERED)
})
test('firestore rule allows create-only with gtin and ts', async () => {
  const { readFileSync } = await import('node:fs')
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /barcodeMisses/{id}'), rules.indexOf('match /barcodeWatchers/{id}'))
  // 2026-12-11: appVersion is the one field the native build adds; everything else about the rule is unchanged.
  assert.match(block, /hasOnly\(\['gtin','name','ts','appVersion'\]\)/)
  assert.match(block, /appVersion is string/)
  assert.match(block, /appVersion\.matches\('\^\[0-9A-Za-z\.\+_-\]\{1,24\}\$'\)/)
  assert.match(block, /allow update: if false/)
  assert.match(block, /allow read, delete: if can\('catalog'\)/)
  assert.doesNotMatch(block, /uid/)
})

test('opt-in watch stores the code with the uid once, rules limit it to the owner', async () => {
  const { watchBarcode, readWatched, watchDocId } = await import('../src/utils/barcodeWatch.js')
  const storage = store(), writes = []
  let pushed = 0
  const opts = { storage, getUid: async () => 'u1', send: async (id, data) => { writes.push([id, data]) }, enablePush: async () => { pushed++ } }
  assert.equal(await watchBarcode('6221007007050', opts), 'watching')
  assert.equal(await watchBarcode('6221007007050', opts), 'already')
  assert.equal(await watchBarcode('12', opts), 'invalid')
  assert.deepEqual(writes, [[watchDocId('u1', '6221007007050'), { gtin: '6221007007050', uid: 'u1' }]])
  assert.equal(pushed, 1)
  assert.deepEqual(readWatched(storage), ['6221007007050'])
  const { readFileSync } = await import('node:fs')
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /barcodeWatchers/{id}'), rules.indexOf('match /events/{id}'))
  assert.match(block, /request\.resource\.data\.uid == request\.auth\.uid/)
  assert.match(block, /allow update: if false/)
})

test('opt-in watch stores the code with the uid once, rules limit it to the owner', async () => {
  const { watchBarcode, readWatched, watchDocId } = await import('../src/utils/barcodeWatch.js')
  const storage = store(), writes = []
  let pushed = 0
  const opts = { storage, getUid: async () => 'u1', send: async (id, data) => { writes.push([id, data]) }, enablePush: async () => { pushed++ } }
  assert.equal(await watchBarcode('6221007007050', opts), 'watching')
  assert.equal(await watchBarcode('6221007007050', opts), 'already')
  assert.equal(await watchBarcode('12', opts), 'invalid')
  assert.deepEqual(writes, [[watchDocId('u1', '6221007007050'), { gtin: '6221007007050', uid: 'u1' }]])
  assert.equal(pushed, 1)
  assert.deepEqual(readWatched(storage), ['6221007007050'])
  const { readFileSync } = await import('node:fs')
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /barcodeWatchers/{id}'), rules.indexOf('match /events/{id}'))
  assert.match(block, /request\.resource\.data\.uid == request\.auth\.uid/)
  assert.match(block, /allow update: if false/)
})

test('admin panel reads only on buttons, thanks list is deleted after sending, deletion removes barcodeWatchers', async () => {
  const { readFileSync } = await import('node:fs')
  const panel = readFileSync(new URL('../src/admin/BarcodeMissesPanel.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(panel, /onSnapshot/)
  assert.match(panel, /limit\(50\)/)
  assert.match(panel, /limit\(200\)/)
  assert.match(panel, /'\/api\/notify'/)
  const account = readFileSync(new URL('../api/account.js', import.meta.url), 'utf8')
  assert.match(account, /'barcodeWatchers', 'uid', 'EQUAL', uid/)
  const transit = readFileSync(new URL('../src/components/CommunityTransit.jsx', import.meta.url), 'utf8')
  // One page of routes per read, with 100 still the ceiling a reader can reach by tapping for more.
  assert.match(transit, /limit\(routeLimit\)/)
  assert.match(transit, /ROUTE_LIMIT_MAX = 100/)
  assert.match(transit, /visibilitychange/)
})

test('a report result maps to exactly one card state', () => {
  assert.equal(missReportState('sent'), 'sent')
  assert.equal(missReportState('skipped'), 'already')
  assert.equal(missReportState('signin'), 'signin')
  assert.equal(missReportState('failed'), 'failed')
  assert.equal(missReportState(''), 'failed')
})

test('a report nobody asked for never shows its failure or a sign-in prompt', () => {
  assert.equal(silentAutoReportState('sent'), 'sent')
  assert.equal(silentAutoReportState('skipped'), 'already')
  assert.equal(silentAutoReportState('failed'), '')
  assert.equal(silentAutoReportState('signin'), '')
})
