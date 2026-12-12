import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

// The save button is disabled while the transaction runs, and it used to keep saying «حفظ الإعدادات» in that state:
// a greyed-out button with no sign that anything happened until the toast landed. Every other save on the dashboard
// swaps its label; this one now does too.
test('the settings save button says it is saving while it is disabled for that reason', () => {
  assert.match(src, /\{saving\?\(lang==='en'\?'Saving…':'جاري الحفظ…'\):\(lang==='en'\?'Save Settings':'حفظ الإعدادات'\)\}/)
})

test('the other three disable reasons still carry their own message', () => {
  assert.match(src, /الإعدادات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية/)
  assert.match(src, /جاري قراءة الإعدادات من الخادم\. الخانات مقفولة لحد ما توصل/)
  assert.match(src, /الحقول المعدّلة فقط\. أي تغيير متزامن في واحد منها يوقف الحفظ/)
})
