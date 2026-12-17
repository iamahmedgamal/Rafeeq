import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { MAX_RECEIPT_IMAGE_BYTES } from '../src/utils/receiptImage.js'

const read = p => fs.readFileSync(p, 'utf8')

test('receipt photo is refused before decode when oversized', () => {
  assert.equal(MAX_RECEIPT_IMAGE_BYTES, 12 * 1024 * 1024)
  const src = read('src/components/SubscriptionCard.jsx')
  assert.match(src, /file\.size > MAX_RECEIPT_IMAGE_BYTES/)
  assert.match(src, /img\.width \* img\.height > 32000000/)
})

test('valid JSON with the wrong shape cannot crash list screens', () => {
  assert.match(read('src/utils/goalsStore.js'), /Array\.isArray\(v\) \? v\.filter/)
  assert.match(read('src/components/BudgetPanel.jsx'), /rfq_household_budget_history[\s\S]{0,120}Array\.isArray\(v\)/)
  assert.match(read('src/components/Places.jsx'), /rfq_fav_places[\s\S]{0,120}Array\.isArray\(v\)/)
  assert.match(read('src/components/DailyCardHome.jsx'), /Array\.isArray\(previous\['daily-card'\]\)/)
})

test('quota-full storage writes in click handlers do not throw', () => {
  assert.match(read('src/components/BudgetPanel.jsx'), /try\{localStorage\.setItem\('rfq_budget_alert'/)
  assert.match(read('src/components/Transit.jsx'), /try\{localStorage\.setItem\('rfq_metro_saved'/)
})
