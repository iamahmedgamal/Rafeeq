import test from 'node:test'
import assert from 'node:assert/strict'
import { EN_SERVICES } from '../src/utils/i18nContent.js'
import { BUILTIN } from '../src/data/services.js'

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/

test('every builtin service has English online/note wherever Arabic exists', () => {
  const missing = []
  for (const s of BUILTIN) {
    const en = EN_SERVICES[s.id]
    if (s.online && !en?.online) missing.push(`${s.id}.online`)
    if (s.note && !en?.note) missing.push(`${s.id}.note`)
  }
  assert.deepEqual(missing, [])
})

test('English online/note carry no Arabic script or Arabic-Indic digits', () => {
  for (const s of BUILTIN) {
    const en = EN_SERVICES[s.id] || {}
    for (const field of ['online', 'note']) {
      if (!en[field]) continue
      assert.ok(!ARABIC.test(en[field]), `Arabic leaked into EN_SERVICES.${s.id}.${field}`)
      assert.ok(!ARABIC_DIGITS.test(en[field]), `Arabic-Indic digits in EN_SERVICES.${s.id}.${field}`)
    }
  }
})
