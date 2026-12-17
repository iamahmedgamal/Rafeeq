import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

test('مواصلات explains a missing location instead of showing an empty planner', () => {
  assert.ok(src.includes('تعذر تحديد موقعك. فعّل الـ GPS واسمح للمتصفح أو رفيق بالوصول للموقع.'))
  assert.ok(src.includes('وتقدر تختار الموقف أو المحطة بنفسك من القوائم تحت'))
  assert.ok(src.includes('data-testid="transit-location-notice"'))
  // The notice is driven by the failed read, not only by an empty result set.
  assert.ok(src.includes('geoDenied||nearAll?.error'))
  assert.ok(src.includes('setGeoDenied(true)'))
})

test('the nearest pill does not look selected when there is nothing nearest yet', () => {
  const pill = src.slice(src.indexOf('aria-label={ts("الأقرب ليا من كل المواصلات")}'))
  assert.ok(pill.slice(0, 700).includes('nearAll?.hits?"bg-brand text-white":"border border-line bg-transparent'))
  assert.ok(!pill.slice(0, 200).includes('rounded-full bg-brand px-2'))
})
