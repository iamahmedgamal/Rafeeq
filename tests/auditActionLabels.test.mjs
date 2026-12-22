// The audit log printed the action id as it is, so an admin read «price_update» next to their own email.
// This guard keeps every action the code writes covered by an Arabic label.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { AUDIT_ACTION_LABELS, auditActionLabel } from '../src/utils/auditLabels.js'

const walk = dir => readdirSync(dir).flatMap(name => {
  const path = join(dir, name)
  if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : walk(path)
  return /\.(js|jsx)$/.test(name) ? [path] : []
})

// The dashboard was not the only writer: api/notify.js posted an Arabic sentence as the action id of the broadcast
// row, and this guard walked src/ only, so the log read «عملية غير معروفة: إرسال إشعار لكل المستخدمين». The server is
// read too, but only where it writes an audit row: `{action:'preview'}` is a request parameter, not an action.
function apiActions(file, text) {
  const out = []
  const isAuditFile = /\/auditLog|auditLog/.test(text)
  for (const line of text.split('\n')) {
    if (!isAuditFile && !/audit/i.test(line)) continue
    for (const m of line.matchAll(/action:\s*\{\s*stringValue:\s*['"]([^'"]+)['"]/g)) out.push(m[1])
    if (/audit/i.test(line)) for (const m of line.matchAll(/action:\s*['"]([^'"]+)['"]/g)) out.push(m[1])
  }
  return out
}

test('every action the code writes has an Arabic label', () => {
  const used = new Set()
  for (const file of walk('src')) {
    const text = readFileSync(file, 'utf8')
    // `{action:'preview'}` is also the body of an API request (Admin.jsx:1322 posts it to /api/sync-schools), and a
    // request parameter is not an audit action: those lines are skipped, the audit payloads are still read.
    for (const line of text.split('\n')) {
      if (/adminApi\(|fetch\(|\bapi\(|axios\./.test(line)) continue
      for (const match of line.matchAll(/action:\s*['"]([a-z_]+)['"]/g)) used.add(match[1])
    }
    for (const match of text.matchAll(/audit\(\s*['"]([a-z_]+)['"]/g)) used.add(match[1])
  }
  for (const file of walk('api')) for (const action of apiActions(file, readFileSync(file, 'utf8'))) used.add(action)
  const missing = [...used].filter(action => !AUDIT_ACTION_LABELS[action])
  assert.deepEqual(missing, [], 'actions without an Arabic label: ' + missing.join(', '))
})

test('an unknown action still answers in Arabic, and names the id it does not know', () => {
  assert.equal(auditActionLabel('pricing_update'), 'تحديث الأسعار')
  // 2026-12-12: «عملية غير معروفة» on its own left the reader with nothing to look up. The unknown id is printed with
  // it, so the next person can add the label instead of guessing which operation the row meant.
  assert.equal(auditActionLabel('some_new_action'), 'عملية غير معروفة: some_new_action')
})
