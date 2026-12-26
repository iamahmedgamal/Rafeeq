import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  PRODUCT_REVIEW_INTENTS, productReviewIntentProblem, productReviewIntentNote,
} from '../src/utils/productReviewIntent.js'
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('review intent is a closed user-review request, not a classification', () => {
  assert.deepEqual(Object.values(PRODUCT_REVIEW_INTENTS).map(x => x.ar), ['مراجعة المقاطعة','اقتراح بديل','مش متأكد'])
  assert.equal(productReviewIntentProblem(undefined), '')
  assert.equal(productReviewIntentNote(undefined), '')
  assert.equal(productReviewIntentProblem('unsure'), '')
  assert.equal(productReviewIntentProblem('boycott_review'), '')
  assert.notEqual(productReviewIntentProblem('listed'), '')
  assert.notEqual(productReviewIntentProblem('constructor'), '')
})
test('alternative requires its product and the note is explicit', () => {
  assert.notEqual(productReviewIntentProblem('alternative', ''), '')
  assert.notEqual(productReviewIntentProblem('alternative', 'x'), '')
  assert.notEqual(productReviewIntentProblem('alternative', 'x'.repeat(121)), '')
  assert.equal(productReviewIntentProblem('alternative', 'منتج أ'), '')
  assert.match(productReviewIntentNote('alternative','منتج أ'), /طلب المستخدم للمراجعة: اقتراح بديل — بديل عن: منتج أ/)
  assert.equal(productReviewIntentNote('boycott_review',''), 'طلب المستخدم للمراجعة: مراجعة المقاطعة')
})
test('existing Radar pending submission persists only a note, no authoritative classification or bypass', () => {
  const server=read('server/_products.js')
  const branch=server.slice(server.indexOf('    if (submitting) {'),server.indexOf('    if (suggestionId &&'))
  assert.match(branch, /productReviewIntentProblem/)
  assert.match(branch, /status:'pending'/)
  assert.match(branch, /reviewNote \? \{ notes: reviewNote \}/)
  assert.match(branch, /claimSuggestQuota/)
  assert.match(branch, /\(!source && !gtin\)/)
  assert.doesNotMatch(branch, /classification\s*:/)
  assert.match(read('src/admin/AdminProducts.jsx'), /row\.notes\s*&&/)
  assert.match(read('src/components/ProductsDirectory.jsx'), /name="reviewIntent"/)
  assert.match(read('src/components/SuggestionSheet.jsx'), /productReviewIntentNote\(productIntent, alternativeTo\)/)
})
