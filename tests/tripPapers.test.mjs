import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { docKey, missingTripDocs, tripDocs, tripRows } from '../src/utils/tripPapers.js'

const service = { id: 'passport', name: 'جواز السفر', docs: ['صورة البطاقة', 'شهادة الميلاد'], documentKeys: ['photo', 'birth'] }
const variant = { id: 'renew', name: 'تجديد', docs: ['الجواز القديم'] }
const custom = { id: 'custom-1', name: 'حالة', docs: ['ورقة'], customVariant: true, documentKeys: ['custom-key'] }
const find = id => (id === 'passport' ? service : null)
const variantsOf = () => [variant, custom]

test('مفتاح الورقة زي اللي الشاشة بتخزّن بيه بالظبط', () => {
  assert.equal(docKey(service, null, 0), 'passport.x.photo', 'الخدمة العادية بمفتاحها')
  assert.equal(docKey(service, variant, 0), 'passport.renew.0', 'الحالة الإضافية من غير مفاتيح بترجع الرقم')
  assert.equal(docKey(service, custom, 0), 'passport.custom-1.custom-key', 'الحالة المخصّصة بمفتاحها')
  assert.equal(docKey({ id: 'x', docs: ['a'] }, null, 0), 'x.x.0', 'خدمة من غير مفاتيح بترجع رقم الورقة')
})

test('أوراق الحالة الإضافية بتحل محل أوراق الخدمة، ولو مفيش حالة بتيجي أوراق الخدمة', () => {
  assert.deepEqual(tripDocs(service, null), ['صورة البطاقة', 'شهادة الميلاد'])
  assert.deepEqual(tripDocs(service, variant), ['الجواز القديم'])
})

test('اللي ناقص في المشوار بيتحسب من الأوراق اللي معاه، واللي خلص ما بيتعدّش', () => {
  const rows = tripRows([{ k: 'passport.x', svc: 'passport', v: null, fee: 0 }], find, variantsOf)
  assert.equal(rows.length, 1)
  const none = missingTripDocs(rows, {})
  assert.deepEqual(Object.keys(none.missing).sort(), ['شهادة الميلاد', 'صورة البطاقة'])
  assert.equal(none.rows[0].done, 0)
  const one = missingTripDocs(rows, { 'passport.x.photo': true })
  assert.deepEqual(Object.keys(one.missing), ['شهادة الميلاد'], 'الورقة اللي معاه ما بتظهرش كناقصة')
  assert.equal(one.rows[0].done, 1)
  assert.equal(missingTripDocs([], {}).rows.length, 0, 'مفيش مشاوير مفيش حاجة ناقصة')
})

test('الحالة اللي اتشالت بترجع معلّمة، مش كل أوراقها ناقصة', () => {
  const rows = tripRows([{ k: 'passport.custom-9', svc: 'passport', v: 'custom-9', fee: 0 }], find, variantsOf)
  assert.equal(rows[0].variant.removedVariant, true)
  assert.deepEqual(rows[0].variant.docs, [])
})

test('شاشة المشاوير بتستخدم نفس الدالة، مش نسخة تانية', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.match(app, /from '\.\/utils\/tripPapers'/, 'الاستيراد موجود')
  assert.match(app, /const dk=docKey/, 'المفتاح واحد في المكانين')
  assert.doesNotMatch(app, /const dk=\(s,v,i\)=>/, 'مفيش نسخة قديمة من المفتاح')
  // 09/12/2026: the screen used to hand missingTripDocs its {t,s,v} rows, which is a shape that function
  // cannot read (it wants {service, variant}), so the screen crashed with one errand in the basket. The call
  // is pinned to the rows tripRows returns, which is the shape the shared function documents.
  assert.match(app, /missingTripDocs\(tripRows\(/, 'الناقص بيتحسب من الدالة المشتركة على صفوف tripRows')
})

test('صف خدمته مابقتش في الكتالوج ما بيترسمش، فالعداد والصفوف من نفس القائمة', () => {
  const ghost = { k: 'gone.x', svc: 'gone', v: null }
  const live = { k: 'passport.x', svc: 'passport', v: null }
  const rows = tripRows([ghost, live], id => (id === 'passport' ? service : undefined), () => [])
  assert.equal(rows.length, 1, 'الصف اللي مفيش خدمة له ما بيترسمش')
  assert.equal(rows[0].service.id, 'passport')
  assert.equal(tripRows(null, find, variantsOf).length, 0, 'قائمة مش موجودة = مفيش صفوف')
})
