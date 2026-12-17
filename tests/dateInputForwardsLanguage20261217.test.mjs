// 17 Dec, English dashboard on the emulator: General settings and Customer data export still showed «يوم/شهر/سنة»
// on their date fields while the DatePicker itself had been fixed. The picker was right; the wrapper was not.
// src/components/ui/DateInput.jsx renders DatePicker with a hardcoded lang="ar", and the admin screens go through
// that wrapper, so the panel's language never reached the picker. The wrapper now takes lang and passes it on.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const wrapper = fs.readFileSync('src/components/ui/DateInput.jsx', 'utf8')

test('DateInput passes the caller language to the picker instead of pinning Arabic', () => {
  assert.match(wrapper, /lang = 'ar'/, 'DateInput takes a lang prop with the app default')
  assert.match(wrapper, /<DatePicker[^>]*lang=\{lang\}/, 'the picker receives the caller language')
  assert.ok(!/<DatePicker[^>]*lang="ar"/.test(wrapper), 'the picker is still pinned to Arabic')
})

test('every admin date field names its language', () => {
  // Both places admin screens live: src/admin/ and the two root files Admin.jsx and AdminPromos.jsx. The first
  // version of this test only scanned src/admin, which is why General settings kept its Arabic placeholder.
  // Every file whose name starts with Admin, anywhere under src/. Scanning one directory left the root files
  // unguarded, which is exactly how General settings kept its Arabic placeholder after the first fix.
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : (/^Admin.*\.jsx$/.test(e.name) ? [full] : [])
  })
  const files = walk('src')
  const offenders = []
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8')
    const name = path.basename(file)
    let i = 0
    while ((i = src.indexOf('<DateInput', i)) > -1) {
      const tag = src.slice(i, src.indexOf('>', i))
      if (!/\blang=/.test(tag)) offenders.push(name + ': ' + tag.replace(/\s+/g, ' ').slice(0, 70))
      i += '<DateInput'.length
    }
  }
  assert.deepEqual(offenders, [], 'an admin date field would render in the app language, not the panel one')
})
