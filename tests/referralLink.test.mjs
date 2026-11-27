import test from 'node:test'
import assert from 'node:assert/strict'
import { withReferral, referralFromInstallReferrer } from '../src/utils/referralLink.js'
test('play and web links carry the code', () => {
  assert.equal(withReferral('https://play.google.com/store/apps/details?id=eg.rafeeq.app', 'ab12cd'), 'https://play.google.com/store/apps/details?id=eg.rafeeq.app&referrer=ref%3DAB12CD')
  assert.equal(withReferral('https://rafeeq-eg.vercel.app/', 'AB12CD'), 'https://rafeeq-eg.vercel.app/?ref=AB12CD')
})
test('bad or empty codes leave the link alone', () => {
  assert.equal(withReferral('https://rafeeq-eg.vercel.app/', ''), 'https://rafeeq-eg.vercel.app/')
  assert.equal(withReferral('https://x.y/', 'a b;'), 'https://x.y/')
})
test('install referrer string parses back to the code', () => {
  assert.equal(referralFromInstallReferrer('ref%3Dab12cd'), 'AB12CD')
  assert.equal(referralFromInstallReferrer('utm_source=x'), '')
})
import { referralFromSearch } from '../src/utils/referralLink.js'
test('web ?ref= is read and validated', () => {
  assert.equal(referralFromSearch('?ref=ab12cd&x=1'), 'AB12CD')
  assert.equal(referralFromSearch('?ref=<script>'), '')
  assert.equal(referralFromSearch(''), '')
})
test('own code helpers do not throw without storage', async () => {
  const m = await import('../src/utils/referralLink.js')
  assert.equal(m.ownReferral(), '')
  m.rememberOwnReferral('AB12CD')
})
