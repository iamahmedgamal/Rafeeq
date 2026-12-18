// Two dashboard labels used to be Arabic on an English screen: the three Nile starter asset names (stored Arabic
// because they are published data the app reads, drawn through at() so the dashboard can translate them) and the
// record picker in the travel reference editor, whose directory word was hardcoded Arabic inside a composed label.
// The dictionary entries are checked directly, so deleting one fails here instead of leaking back onto the screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { adminText } from '../src/admin/adminI18n.js'
import { directoryWord } from '../src/admin/travelRecordLabels.js'

test('the Nile starter asset names have English labels', () => {
  assert.equal(adminText('en', 'شراع النيل'), 'Nile Sail')
  assert.equal(adminText('en', 'بوصلة النعناع'), 'Mint Compass')
  assert.equal(adminText('en', 'أفق النيل'), 'Nile Horizon')
  assert.equal(adminText('ar', 'شراع النيل'), 'شراع النيل')
})

test('the asset screen draws the stored name through at(), not raw', () => {
  const src = fs.readFileSync(new URL('../src/admin/AdminProfileAssets.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes('{at(row.name)}'), 'the asset list button draws the stored name raw')
  assert.ok(src.includes('{at(item.name)}'), 'the review modal draws the stored name raw')
})

test('the travel record picker directory word follows the screen language', () => {
  assert.equal(directoryWord('medical', 'en'), 'Inspection')
  assert.equal(directoryWord('visa', 'en'), 'Visa')
  assert.equal(directoryWord('medical', 'ar'), 'فحص')
  assert.equal(directoryWord('visa', 'ar'), 'تأشيرة')
})
