import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sectionText, auditField } from '../src/admin/exportAuditText.js'

const labels = Object.fromEntries([['all', 'كل الأقسام'], ['payments', 'الاشتراكات والمدفوعات']])

test('an audit section is named in Arabic, and an unknown one is labelled, not silent', () => {
  assert.equal(sectionText('payments', labels), 'الاشتراكات والمدفوعات')
  assert.equal(sectionText('legacy', labels), 'قسم: legacy')
  assert.equal(sectionText('', labels), 'القسم مش مسجّل')
  assert.equal(sectionText(undefined, labels), 'القسم مش مسجّل')
})

test('a missing audit value is named instead of printing nothing or undefined', () => {
  assert.equal(auditField('abc123', 'مش مسجّل'), 'abc123')
  assert.equal(auditField('', 'مش مسجّل'), 'مش مسجّل')
  assert.equal(auditField(null, 'مش مسجّل'), 'مش مسجّل')
  assert.equal(auditField(0, 'مش مسجّل'), '0')
})

test('the audit row labels the id, the operator, the section and the collection', () => {
  const src = readFileSync(new URL('../src/admin/AdminCustomerExport.jsx', import.meta.url), 'utf8')
  assert.match(src, /معرّف العملية/)
  // 19 Dec 2026: the section is localised through at() before it is named, so the assertion follows the call that
  // does it. Same guarantee: the row says which section the action touched.
  assert.match(src, /sectionText\(row\.section,Object\.fromEntries\(SECTIONS\.map\(\(\[k,v\]\)=>\[k,at\(v\)\]\)\),lang\)/)
  assert.match(src, /بواسطة/)
  assert.match(src, /المجموعة/)
  assert.ok(!/<bdi>\{row\.section\}<\/bdi>/.test(src))
  assert.ok(!/<bdi>\{row\.by\}<\/bdi>/.test(src))
})
