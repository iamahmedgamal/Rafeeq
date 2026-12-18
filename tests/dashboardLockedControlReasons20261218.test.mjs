import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// Dashboard review, 18 Dec 2026: a control the user can never operate must say why on screen.
// On «المنتجات» the «الحملات المعلنة» criterion checkbox is locked on purpose (productCriteria in
// utils/products.js requires it), and it said nothing about it: measured live, the checkbox had no
// title and no aria-describedby.
const products = fs.readFileSync(new URL('../src/admin/AdminProducts.jsx', import.meta.url), 'utf8')
const REASON_ID = 'product-criteria-campaign-reason'
const REASON = '«الحملات المعلنة» إلزامي: التصنيف ما بيتحسبش من غير دليل من الحملة نفسها، فالمعيار ده ثابت ومش بيتشال.'

test('the locked campaign criterion is tied to its reason', () => {
  assert.match(products, /disabled=\{key==='campaign'\|\|busy\}/, 'the campaign criterion is still the locked one')
  assert.match(products, new RegExp(`aria-describedby=\\{key==='campaign'\\?'${REASON_ID}':undefined\\}`), 'locked checkbox names its reason')
  assert.match(products, new RegExp(`id="${REASON_ID}"`), 'the reason element exists')
  assert.ok(products.includes(REASON), 'the reason text is rendered')
})

test('the reason has an English entry', () => {
  assert.equal(ADMIN_EN[REASON], '"Announced campaigns" is mandatory: a product is not classified without evidence from the campaign itself, so this criterion is fixed and cannot be removed.')
})
