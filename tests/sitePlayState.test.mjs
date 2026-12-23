import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The Play badge may only be a link when the dashboard says the listing is live. A constant in the code is the
// wrong source for that fact: the day Play goes live the site is wrong until someone ships a build, and if the
// listing goes back into review the site promises a download that is not there.
const source = fs.readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')

test('the Play badge follows the published setting instead of a switch in the code', () => {
  assert.equal(source.includes('SITE_PLAY_LIVE'), false, 'a hardcoded Play switch is back in the landing page')
  assert.equal(source.includes('SITE_PLAY_URL'), false, 'a hardcoded Play store URL is back in the landing page')
  // 23 Dec 2026, evening: a constant was tried here for a few hours, on the reading that the app was already on Play.
  // Checked before shipping: play.google.com/store/apps/details?id=eg.rafeeq.app answers 404, and the dashboard's
  // published settings say playStoreEnabled:false. So the constant is gone again and the badge is a link only when the
  // dashboard publishes Rafeeq's own listing - the day it does, the badge appears with no build. Until then the hero
  // hands out the APK button, and no badge claims a store the app is not in.
  assert.ok(source.includes('const playHref = playStoreUrl'), 'the badge reads the published URL and nothing else')
  assert.equal(source.includes('PLAY_STORE_URL'), false, 'a store address is hardcoded in the landing page again')
})
