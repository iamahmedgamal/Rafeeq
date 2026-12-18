// The invitations screen said «محمّل 0 سجل دعوة» at the top of the page, above a table that was counting
// something else (members with a code). The numbers were right and the place was wrong. The count now names
// itself and sits inside the detailed ledger card, next to the button that pages that same ledger.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('the invitations count names itself as the log and sits in the log card', () => {
  const src = read('src/admin/AdminGrowth.jsx')
  assert.doesNotMatch(src, /محمّل \{fmtNum\(ledger\.length\)\} سجل دعوة/, 'the old unlabelled sentence is gone')
  assert.match(src, /\{at\('سجل الدعوات المحمّل:'\)\} \{ledger===null\?at\('لسه'\):at\('\{n\} سجل',\{n:fmtNum\(ledger\.length,lang\)\}\)\}/)
  const card = src.indexOf("title={at('سجل الدعوات التفصيلي')}")
  const count = src.indexOf('سجل الدعوات المحمّل:')
  const more = src.indexOf("ledgerMore&&<Button")
  assert.ok(card > -1 && count > card, 'the count is inside the detailed ledger card')
  assert.ok(more > card, 'the paging button moved with it')
  // A count is never printed before its read: the line says «لسه», and «بيتحمّل» only while the read is
  // actually running, so a failed read is not described as loading.
  assert.match(src, /ledger===null&&ledgerState==='loading'&&<span[^>]*>\{at\('بيتحمّل'\)\}<\/span>/)
})

test('the overview chart toggles and the dashboard tools row are phone-sized', () => {
  const overview = read('src/admin/AdminOverview.jsx')
  const toggles = overview.split('\n').filter(line => line.includes("aria-pressed={chartView ==="))
  assert.equal(toggles.length, 2)
  for (const line of toggles) {
    assert.match(line, /min-h-11/, 'a phone target is 44px')
    assert.match(line, /sm:min-h-9/, 'and the desktop keeps its density')
  }
  const admin = read('src/Admin.jsx')
  const row = admin.split('\n').find(line => line.includes('dashTools:!o.dashTools'))
  assert.ok(row, 'the dashboard tools row is present')
  assert.match(row, /min-h-11/)
  // 18 Dec: Muse's v3 dropped the desktop density override, so the row keeps its 44px target at every width.
  // The guarantee here is the phone target; a stricter desktop size is not a defect.
})
