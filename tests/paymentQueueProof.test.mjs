import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('a payment row says when the proof came in and which account decided', () => {
  const src = read('src/AdminPromos.jsx')
  assert.match(src, /\{at\('تاريخ إرسال الإثبات:'\)\}<bdi>\{paymentDay\(rq\.createdAt, lang\) \|\| at\('مش مسجّل'\)\}<\/bdi>/)
  assert.match(src, /\{at\(\'آخر قرار من:\'\)\}<bdi dir="ltr">\{rq\.handledBy \|\| rq\.reviewedBy\}<\/bdi>/)
  // the day is the Cairo day in Egyptian order, not a UTC slice
  assert.match(src, /arDateTime\(date, \{ time: false, timeZone: 'Africa\/Cairo', lang \}\)/)
  assert.match(src, /\{at\('تاريخ الطلب:'\)\}<bdi>\{paymentDay\(decision\?\.item\?\.createdAt, lang\)/)
})

test('the approval screen shows the destination from the dashboard settings', () => {
  const src = read('src/AdminPromos.jsx')
  assert.match(src, /\{at\(\'الوجهة اللي المستخدم اتبعتلها:\'\)\}<bdi dir="ltr">\{paymentDestination\(decision\?\.item\?\.method, pricing\)\}<\/bdi>/)
  assert.match(src, /\{at\('الوجهة الفعلية للمستخدم:'\)\}<bdi dir="ltr">\{paymentDestination\('InstaPay', pricing\)\}<\/bdi>/)
  assert.match(src, /paymentDestination\('PayPal', pricing\)/)
})

test('the app and the dashboard resolve the payment links in one place', () => {
  const card = read('src/components/SubscriptionCard.jsx')
  const links = read('src/utils/paymentLinks.js')
  assert.match(card, /const resolveInstaUrl = \(\) => instapayUrlFor\(pricing\)/)
  assert.match(card, /const resolvePaypalUrl = \(\) => paypalUrlFor\(pricing\)/)
  assert.match(links, /if \(!raw \|\| raw === STALE_INSTAPAY\) return INSTAPAY/)
  assert.match(links, /export function paymentDestination/)
})

test('the payment card and the support dialog read the destination from the server', () => {
  const card = read('src/components/SubscriptionCard.jsx')
  const dialog = read('src/components/SupportChoiceDialog.jsx')
  assert.match(card, /getDocFromServer\(doc\(db, 'settings', 'pricing'\)\)/)
  assert.ok(!/getDoc\(doc\(db, 'settings', 'pricing'\)\)/.test(card))
  assert.match(dialog, /href=\{instapayUrlFor\(links\)\}/)
  assert.match(dialog, /href=\{paypalUrlFor\(links\)\}/)
  assert.match(dialog, /getDocFromServer\(doc\(db,'settings','supportLinks'\)\)/)
  assert.doesNotMatch(dialog, /doc\(db,'settings','pricing'\)/, 'support dialog never receives the full pricing document')
})

test('no screen ships the stale InstaPay handle as a default', () => {
  const promos = read('src/AdminPromos.jsx')
  const links = read('src/utils/paymentLinks.js')
  const config = read('src/config.js')
  assert.equal((promos.match(/instapay\.me\/rafeeq/g) || []).length, 0)
  assert.equal((links.match(/instapay\.me\/rafeeq/g) || []).length, 1)
  // the dashboard's empty-state default is the real account, taken from the one config constant
  assert.match(promos, /instapayHandle: INSTAPAY,/)
  assert.match(promos, /paypalUrl: PAYPAL,/)
  assert.match(config, /export const INSTAPAY='https:\/\/ipn\.eg\/S\/iamahmedgamal\/instapay\/7vhhFI'/)
  assert.match(config, /export const PAYPAL='https:\/\/paypal\.me\/iamahmedgamal'/)
})
