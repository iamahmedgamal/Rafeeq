import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The section moved to src/admin/AdminAudio.jsx; the copy has to move with it.
const admin = fs.readFileSync(new URL('../src/admin/AdminAudio.jsx', import.meta.url), 'utf8')
const prefs = fs.readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')

// APP_TONES ships only the default tone and the section filters the default out, so the box headed
// «نغمات إشعارات التطبيق المتاحة للمستخدم» rendered an empty panel on every load, for everyone.
test('the tone list explains an empty list instead of showing an empty box', () => {
  assert.ok(admin.includes("!APP_TONES.some(t=>t.id!=='default')&&<p className=\"text-xs\">{at('مفيش نغمات إضافية متاحة دلوقتي"), 'an empty list gets a sentence')
  assert.ok(admin.includes('النغمة الافتراضية للموبايل بس'), 'and says what is actually available')
})
