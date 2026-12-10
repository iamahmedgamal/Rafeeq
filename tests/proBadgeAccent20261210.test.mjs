// أحمد، 10 ديسمبر، بند 22: شارة «رفيق برو» في «حسابي» كانت rgb(244,185,66) — أصفر ملوش لازمة.
// الأكسنت الأخضر بتاع التطبيق هو اللون الوحيد المسموح في الشارة.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const badge = app.match(/<span data-pro-badge="pro"[^>]*>/)?.[0] || ''

test('the pro badge wears the app accent, not brass', () => {
  assert.ok(badge, 'the badge is still there')
  assert.match(badge, /\bbg-brand\b/, 'the fill is the brand accent')
  assert.ok(!/\bbg-brass\b/.test(badge), 'the brass fill is gone')
  assert.match(badge, /\btext-white\b/, 'and the label is readable on the accent')
})
