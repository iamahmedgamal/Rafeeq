import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const overview = read('src/admin/AdminOverview.jsx')
const admin = read('src/Admin.jsx')
const radar = read('src/AdminRadar.jsx')
const products = read('src/admin/AdminProducts.jsx')
const panel = read('src/admin/BarcodeMissesPanel.jsx')

// A queue card counts one filtered collection. Two of them landed on a screen whose top showed something else: the
// radar card opened on the extraction form with the pending list far below, and the barcode card opened on a panel
// that reads nothing until a button is pressed. The card now hands the destination what it counted.
test('a queue card hands over the block it counted and the number it counted', () => {
  assert.match(overview, /\{ tab: 'radar',[^}]*anchor: 'radar-queue' \}/)
  assert.match(overview, /\{ tab: 'products',[^}]*anchor: 'barcode-misses'[^}]*autoLoad: true \}/)
  assert.match(overview, /setTab\(item\.tab, \{ anchor: item\.anchor \|\| '', autoLoad: !!item\.autoLoad, total: count \}\)/)
})

test('the dashboard carries that focus to the destination tab and no further', () => {
  assert.match(admin, /const go=\(k,focus\)=>\{/)
  assert.match(admin, /setQueueFocus\(focus\?\{tab:k,\.\.\.focus\}:null\)/)
  assert.match(admin, /<AdminRadar[^>]*focus=\{queueFocus\?\.tab==='radar'\?queueFocus:null\}/)
  assert.match(admin, /<AdminProducts[^>]*focus=\{queueFocus\?\.tab==='products'\?queueFocus:null\}/)
})

test('the radar queue opens on the list instead of the form above it', () => {
  assert.match(radar, /focus = null/)
  assert.match(radar, /focus\?\.anchor !== 'radar-queue'/)
  assert.match(radar, /id="radar-queue"/)
})

test('the barcode panel opens itself and says how much of the counted queue it is showing', () => {
  assert.match(products, /focus = null/)
  assert.match(products, /<BarcodeMissesPanel canClearWatchers=\{canClearWatchers\} focus=\{focus\}\/>/)
  assert.match(panel, /const focusAuto = focus\?\.anchor === 'barcode-misses' && !!focus\?\.autoLoad/)
  assert.match(panel, /if \(!focusAuto\) return/)
  assert.match(panel, /id="barcode-misses"/)
  assert.match(panel, /معروض \{rows\.length\} من أصل \{focusTotal\}/)
})
