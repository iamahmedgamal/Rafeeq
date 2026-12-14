import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applyLiveCards, LIVE_CARD_IDS, liveConfiguration } from '../src/utils/liveControl.js'
import { instapayUrlFor, paypalUrlFor } from '../src/utils/paymentLinks.js'
import { PACK_CLASSES } from '../src/utils/packManifest.js'
import { INSTAPAY, PAYPAL } from '../src/config.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('dashboard home-card order reaches the app, unlisted cards keep app order, hidden stay hidden', () => {
  const cards = [{ id: 'services' }, { id: 'transit' }, { id: 'worship' }, { id: 'expenses' }]
  const config = liveConfiguration({ schemaVersion: 1, banner: {}, cards: [
    { id: 'worship' }, { id: 'services', state: 'hidden' }, { id: 'transit' }
  ] })
  assert.deepEqual(applyLiveCards(cards, config, 'ar').map(c => c.id), ['worship', 'transit', 'expenses'])
})

test('family is cancelled from live cards and pack classes', () => {
  assert.equal(LIVE_CARD_IDS.includes('family'), false)
  assert.equal(PACK_CLASSES.includes('familyGuides'), false)
  const config = liveConfiguration({ schemaVersion: 1, banner: {}, cards: [{ id: 'family' }, { id: 'services' }] })
  assert.deepEqual(config.cards.map(c => c.id), ['services'])
})

test('payment destinations only honour HTTPS links on the service host', () => {
  assert.equal(instapayUrlFor({ instapayHandle: 'https://evil.example/pay' }), INSTAPAY)
  assert.equal(instapayUrlFor({ instapayHandle: 'http://ipn.eg/S/x' }), INSTAPAY)
  assert.equal(instapayUrlFor({ instapayHandle: 'ipn.eg/S/iamahmedgamal/instapay/7vhhFI' }), INSTAPAY)
  assert.equal(paypalUrlFor({ paypalUrl: 'javascript:alert(1)' }), PAYPAL)
  assert.equal(paypalUrlFor({ paypalUrl: 'https://paypal.me/iamahmedgamal' }), PAYPAL)
})

test('sweep fails on a non-Rafeeq capture and has no family focus', () => {
  const sweep = read('scripts/native-screen-sweep.py')
  assert.ok(sweep.includes('FAILURES'))
  assert.ok(sweep.includes('screen_is_rafeeq'))
  assert.ok(sweep.includes('sys.exit(1 if FAILURES else 0)'))
  assert.equal(sweep.includes('بيتك'), false)
  assert.ok(sweep.includes('clickable_labels(root)'))
  assert.ok(sweep.includes("swipe((0.5, 0.80, 0.5, 0.25))"))
})

test('deletion queue offers no early execution, only cancel or retry after failure', () => {
  const queue = read('src/admin/AdminDeletionQueue.jsx')
  assert.equal(queue.includes('نفّذ دلوقتي'), false)
  assert.ok(queue.includes("r.state === 'failed'"))
  assert.ok(queue.includes('إعادة تنفيذ الحذف'))
})

test('landing download ignores settings apkUrl and a failed screenshot collapses', () => {
  const landing = read('src/site/SiteLanding.jsx')
  assert.ok(landing.includes('const dlUrl = androidRelease?.apkUrl || APK_URL'))
  assert.ok(landing.includes('if (!src || failed) return null'))
  assert.equal(read('public/install.html').includes('services.webp'), false)
})
