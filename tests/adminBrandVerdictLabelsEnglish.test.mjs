// The brand-reference editor draws its verdict names through at(variable): PRIMARY_VERDICTS/WIDER_VERDICTS hold the
// Arabic label in a table and the screen wraps it at render. A literal-based coverage test cannot see those, so one
// verdict ('قاعدة الشركة الأم المقاطعة') shipped with no English entry and an English screen showed Arabic inside an
// otherwise English dropdown. Every verdict label and every tier name is checked here in both languages.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PRIMARY_VERDICTS, WIDER_VERDICTS, tierLabel } from '../src/admin/brandDraftRows.js'
import { adminText } from '../src/admin/adminI18n.js'

test('every verdict label has an English entry', () => {
  const missing = []
  for (const [tier, label] of [...PRIMARY_VERDICTS, ...WIDER_VERDICTS]) {
    if (adminText('en', label) === label) missing.push(`${tier}: ${label}`)
  }
  assert.deepEqual(missing, [], `verdict labels with no English: ${missing.join(' | ')}`)
})

test('every verdict name the hint draws has an English entry', () => {
  const missing = []
  for (const [tier] of [...PRIMARY_VERDICTS, ...WIDER_VERDICTS]) {
    const name = tierLabel(tier)
    if (name && adminText('en', name) === name) missing.push(`${tier}: ${name}`)
  }
  assert.deepEqual(missing, [], `tier names with no English: ${missing.join(' | ')}`)
})

test('the Arabic screen keeps the Arabic labels', () => {
  const label = WIDER_VERDICTS.find(([tier]) => tier === 'parent-company-rule')[1]
  assert.equal(adminText('ar', label), 'قاعدة الشركة الأم المقاطعة')
  assert.equal(adminText('en', label), 'Boycotted parent company rule')
})
