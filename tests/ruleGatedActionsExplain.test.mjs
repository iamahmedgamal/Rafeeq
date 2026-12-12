// Two actions whose rule wants a different permission than the screen: the screen has to say why, not just refuse.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('the radar publish names the missing permission instead of leaving a dead button', () => {
  const radar = read('src/AdminRadar.jsx')
  assert.match(radar, /item\.mode==='family'&&!canPublishFamily&&<p[^>]*>النشر لده محتاج صلاحية «المدارس والمواصلات» أو «إعدادات التطبيق»\./)
  assert.match(radar, /item\.mode==='tips'&&!canPublishTips&&<p[^>]*>النشر لصندوق الرسائل محتاج صلاحية «الرسائل والإشعارات»\./)
})

test('the barcode watcher clear is hidden without the permission the rule wants, and says so', () => {
  const panel = read('src/admin/BarcodeMissesPanel.jsx')
  assert.match(panel, /canClearWatchers = false/)
  assert.match(panel, /watchers\[row\.gtin\] \|\| \[\]\)\.length && canClearWatchers &&/, 'the clear flow is behind the flag')
  assert.match(panel, /!canClearWatchers && <p[^>]*>إرسال الشكر وشطب المنتظرين محتاج صلاحية/, 'and the screen explains the gap')
  const products = read('src/admin/AdminProducts.jsx')
  // The panel also receives the queue focus now; what this line holds is that the permission flag still reaches it.
  assert.match(products, /<BarcodeMissesPanel canClearWatchers=\{canClearWatchers\} focus=\{focus\}\/>/)
  const admin = read('src/Admin.jsx')
  assert.match(admin, /<AdminProducts canSetCriteria=\{can\(s,'settings'\)\} canClearWatchers=\{can\(s,'outbound'\)\|\|can\(s,'catalog'\)\} focus=/)
})
