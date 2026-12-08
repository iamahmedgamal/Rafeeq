import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's fifth annex, item 57: two stacked buttons, «رفع صور المستند» and «صوّر صفحة», with no word on how they
// differ. There is one «أضف صورة» now, and it opens the choice: camera or gallery.
const src = readFileSync(new URL('../src/components/Vault.jsx', import.meta.url), 'utf8')

test('one button adds a photo', () => {
  assert.ok(!src.includes('رفع صور المستند (صورة أو أكثر)'), 'the old gallery label is still there')
  assert.ok(!src.includes("'صوّر صفحة'"), 'the old camera label is still there')
  assert.match(src, /\(en\?'Add a photo':'أضف صورة'\)/)
})

test('it opens the two choices, both at 44px', () => {
  assert.match(src, /\{en\?'Camera':'الكاميرا'\}/)
  assert.match(src, /\{en\?'Gallery':'المعرض'\}/)
  assert.match(src, /<summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1\.5 font-bold">/)
})

test('the date field is the shared one, not a free text box', () => {
  assert.match(src, /<DateInput\s+value=\{expiry\}/)
})
