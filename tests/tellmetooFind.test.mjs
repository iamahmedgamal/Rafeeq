import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { places } from '../scripts/tellmetoo-places.mjs'
import { CONTROL_TABS, SETTINGS } from '../src/shell/sections/tellmetoo/places.js'
import { findPlaces, fold } from '../src/shell/sections/tellmetoo/words.js'

const controls = fs.readFileSync(new URL('../src/shell/sections/tellmetoo/Controls.jsx', import.meta.url), 'utf8')

test('the search knows every setting on the controls page', () => {
  assert.equal(fs.readFileSync(new URL('../src/shell/sections/tellmetoo/places.js', import.meta.url), 'utf8'), places(controls) + '\n', 'run: node scripts/tellmetoo-places.mjs > src/shell/sections/tellmetoo/places.js')
  for (const key of ['sending', 'sendsPerHour', 'mailPerDay', 'likers', 'plusSale']) assert.ok(SETTINGS.some(row => row[0] === key), key)
  assert.ok(SETTINGS.every(row => CONTROL_TABS.some(([tab]) => tab === row[3])))
})

test('one word, however it is spelled, finds its page and setting', () => {
  assert.equal(fold('إشعار'), fold('اشعار'))
  assert.equal(fold('٣٠'), '30')
  const pages = [['support', 'الدعم'], ['notices', 'الإشعارات']]
  const found = findPlaces('اشعارات', pages, SETTINGS, CONTROL_TABS)
  assert.equal(found[0].kind, 'page')
  assert.equal(found[0].id, 'notices')
  const hour = findPlaces('الساعه', [], SETTINGS, CONTROL_TABS)
  assert.ok(hour.some(row => row.id === 'guard:sendsPerHour'))
  assert.match(hour.find(row => row.id === 'guard:sendsPerHour').about, /^التحكم ← الحماية/)
  assert.deepEqual(findPlaces('  ', pages, SETTINGS, CONTROL_TABS), [])
})
