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
  const dir = 'src/admin'
  const offenders = []
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.jsx')) continue
    const src = fs.readFileSync(path.join(dir, name), 'utf8')
    let i = 0
    while ((i = src.indexOf('<DateInput', i)) > -1) {
      const tag = src.slice(i, src.indexOf('>', i))
      if (!/\blang=/.test(tag)) offenders.push(name + ': ' + tag.replace(/\s+/g, ' ').slice(0, 70))
      i += '<DateInput'.length
    }
  }
  assert.deepEqual(offenders, [], 'an admin date field would render in the app language, not the panel one')
})
