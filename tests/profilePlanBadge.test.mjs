import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
// The account header is the card that carries the name; the plan belongs at its top, before the name is read.
const header = app.slice(app.indexOf('aria-label={homeProfileText(lang, "حسابك وبروفايلك")}'), app.indexOf('rf-num text-lg font-extrabold'))

test('the profile header carries the plan above the name', () => {
  const badge = header.indexOf('data-pro-badge=')
  // 9 Dec: the name used to be truncated and lost its tail at 320 («Ahmed Gamal», 130 in 122). It wraps now, so the
  // locator follows the class it actually carries. What this test guards is unchanged: the plan sits above the name.
  const name = header.indexOf('break-words text-lg font-extrabold')
  assert.ok(badge > -1, 'the header has a plan badge')
  assert.ok(name > badge, 'the badge comes before the name and the username')
})

test('a Pro member reads «رفيق Pro», a free member reads the way in', () => {
  assert.match(header, /data-pro-badge="pro"[\s\S]*?رفيق Pro/)
  assert.match(header, /data-pro-badge="free"[\s\S]*?requestOpenSubscription\(\)/)
  assert.match(header, /data-pro-badge="free"[\s\S]*?شوف المزايا/)
})

test('the free badge only exists where the Pro upsell is enabled', () => {
  assert.match(header, /PRO_UPSELL_ENABLED && <button type="button" data-pro-badge="free"/)
})
