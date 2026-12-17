import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/admin/AdminNotifications.jsx', import.meta.url), 'utf8')

test('every sample-value preview carries a visible «مثال» badge', () => {
  const badges = panel.split(">{at('مثال')}<").length - 1
  assert.ok(badges >= 2, `both the template cards and the review card must mark the sample values, found ${badges}`)
})

test('the preview says the bracketed values are examples, not a real user', () => {
  assert.ok(panel.includes("at('القيم اللي جوه الأقواس مثال للتوضيح، مش بيانات مستخدم حقيقي.')"))
})

test('the badge sits beside the preview labels, not on the inputs', () => {
  assert.ok(/at\('هيوصل كده \{note\}'[\s\S]{0,400}>\{at\('مثال'\)\}</.test(panel))
  assert.ok(/at\('مراجعة قبل الحفظ'\)[\s\S]{0,2000}>\{at\('مثال'\)\}</.test(panel))
})
