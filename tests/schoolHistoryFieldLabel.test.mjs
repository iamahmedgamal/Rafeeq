import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const LABEL = 'هوية المدرسة للتاريخ'

// The school-history field is a labelled field, not a sentence: it goes through the shared Field so the
// label is bold and sits clear of the paragraph above it, the same as the services search field.
test('the school history id field is a labelled field, not loose text', () => {
  const s = src('src/admin/SchoolHistory.jsx')
  assert.match(s, new RegExp("<Field label=\\{at\\('" + LABEL + "'\\)\\}>"))
  assert.ok(!s.includes('className="grid gap-1 text-sm">' + LABEL), 'the field must not keep the plain-text wrapper')
  assert.match(s, /import \{Button,Card,Field,inputCls\} from '\.\/ui'/)
})

// An empty search box reads as broken, so it carries an example of what can be typed in it. The label above
// already names the purpose, so the placeholder is an example and not a second label.
test('the services search box shows an example of what to type', () => {
  const s = src('src/admin/AdminServices.jsx')
  const field = s.slice(s.indexOf("<Field label={at('بحث الخدمات بالاسم أو الهوية')}>"))
  const input = field.slice(0, field.indexOf('/>'))
  assert.match(input, /placeholder=\{at\('مثال: استخراج شهادة تحركات'\)\}/)
})
