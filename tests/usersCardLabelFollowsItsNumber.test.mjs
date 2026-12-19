// The card's label has to describe the number under it.
//
// The value is the recorded sign-ins (Google + email/password). When that split could not be read the card fell back to
// `usersTotal - usersAnonymous` while still saying «حسابات مسجّلة» - the exact arithmetic the file's own comment calls
// wrong, because the remainder includes anonymous opens and rows written before the provider field existed. A fallback
// is allowed; a fallback wearing the label of the number it is not is not (19 Dec 2026, review).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the label is chosen by the same condition as the value', () => {
  assert.match(src, /label=\{at\(summarySplit && Number\.isFinite\(summary\.usersPassword\) \? 'حسابات مسجّلة' : 'كل السجلات'\)\}/)
  assert.match(src, /value=\{summarySplit && Number\.isFinite\(summary\.usersPassword\) \?/, 'the value starts from the same test')
})

test('the fallback does not claim to be registered accounts', () => {
  const stat = src.slice(src.indexOf("label={at(summarySplit && Number.isFinite(summary.usersPassword) ? 'حسابات مسجّلة'"))
  const card = stat.slice(0, stat.indexOf('/>'))
  assert.ok(card.includes("'كل السجلات'"), 'the fallback label is in the same element')
  assert.ok(!/label=\{at\('حسابات مسجّلة'\)\}/.test(src), 'no unconditional registered-accounts label is left')
})
