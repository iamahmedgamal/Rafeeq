import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
// The account header is the card that carries the name; the plan belongs at its top, before the name is read.
const header = app.slice(app.indexOf('aria-label="حسابك وبروفايلك"'), app.indexOf('rf-num text-lg font-extrabold'))

test('the profile header carries the plan above the name', () => {
  const badge = header.indexOf('data-pro-badge=')
  const name = header.indexOf('truncate text-lg font-extrabold')
  assert.ok(badge > -1, 'the header has a plan badge')
  assert.ok(name > badge, 'the badge comes before the name and the username')
})

test('a Pro member reads «رفيق برو», a free member reads the way in', () => {
  assert.match(header, /data-pro-badge="pro"[\s\S]*?رفيق برو/)
  assert.match(header, /data-pro-badge="free"[\s\S]*?requestOpenSubscription\(\)/)
  assert.match(header, /data-pro-badge="free"[\s\S]*?شوف المزايا/)
})

test('the free badge only exists where the Pro upsell is enabled', () => {
  assert.match(header, /PRO_UPSELL_ENABLED && <button type="button" data-pro-badge="free"/)
})
