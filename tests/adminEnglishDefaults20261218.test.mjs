// 2026-12-18: defaults rendered outside at() leaked Arabic into the English dashboard —
// the same class as cardState.js, found by scanning every admin file for Arabic literals
// with no dictionary entry and tracing each one to its render site.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ADMIN_EN } from '../src/admin/adminI18n.js'
import { attachAdminDraftProtection, ADMIN_DRAFT_NAVIGATION } from '../src/admin/draftNavigation.js'
import { sectionText } from '../src/admin/exportAuditText.js'
import { exportAuditDate } from '../src/admin/exportAuditPages.js'

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const ARABIC = /[؀-ۿ]/

test('limit row states follow the dashboard language', () => {
  const row = read('src/admin/LiveLimitRow.jsx')
  assert.match(row, /lang = 'ar'/)
  assert.match(row, /at\(liveFieldText/)
  assert.match(row, /at\(liveReadText\(readState\)\)/)
  assert.ok(ADMIN_EN['فاضي فعلًا'], 'dictionary entry for the really-empty default')
  assert.ok(read('src/admin/AdminLiveSettings.jsx').includes('<LiveLimitRow lang={lang}'))
})

test('draft guard speaks the dashboard language', () => {
  const target = new EventTarget()
  let asked = '', told = ''
  attachAdminDraftProtection(target, { dirty: true, saving: false, lang: 'en', confirm: m => { asked = m; return false }, alert: m => { told = m } })
  target.dispatchEvent(new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true }))
  assert.doesNotMatch(asked, ARABIC)
  const target2 = new EventTarget()
  attachAdminDraftProtection(target2, { dirty: true, saving: true, lang: 'en', confirm: () => true, alert: m => { told = m } })
  target2.dispatchEvent(new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true }))
  assert.doesNotMatch(told, ARABIC)
  assert.match(read('src/admin/useAdminDraftProtection.js'), /getAdminLang\(\)/)
})

test('chart axis dates follow the dashboard language', () => {
  assert.match(read('src/AdminCharts.jsx'), /arDate\(d, \{ lang, time: false, year: false \}\)/)
  assert.match(read('src/admin/LineChart.jsx'), /arDateTime\(g\.dots\[i\]\.key, \{ time: false, year: false, lang \}\)/)
  const overview = read('src/admin/AdminOverview.jsx')
  assert.equal((overview.match(/<LineChart lang=\{lang\}/g) || []).length, 4)
})

test('users table and confirm modals receive lang', () => {
  assert.match(read('src/admin/AdminUsers.jsx'), /<DataTable lang=\{lang\}/)
  for (const f of ['src/AdminPromos.jsx', 'src/admin/AdminGrowth.jsx']) {
    const src = read(f)
    assert.equal((src.match(/<ConfirmModal /g) || []).length, (src.match(/<ConfirmModal lang=\{lang\}/g) || []).length, f)
  }
})

test('export audit row follows the dashboard language', () => {
  assert.equal(sectionText('', {}, 'en'), 'Section not recorded')
  assert.equal(sectionText('x', {}, 'en'), 'Section: x')
  assert.equal(sectionText('accounts', { accounts: 'Accounts' }, 'en'), 'Accounts')
  assert.doesNotMatch(exportAuditDate(new Date('2026-12-18T10:00:00Z'), 'en'), ARABIC)
  assert.equal(exportAuditDate(null, 'en'), 'Date not available')
  const screen = read('src/admin/AdminCustomerExport.jsx')
  assert.match(screen, /exportAuditDate\(row\.ts,lang\)/)
})

test('unnamed product fallback is translated', () => {
  assert.ok(ADMIN_EN['منتج بدون اسم نصي'])
  const products = read('src/admin/AdminProducts.jsx')
  assert.equal((products.match(/at\(productLookupLabel\(/g) || []).length, 2)
})
