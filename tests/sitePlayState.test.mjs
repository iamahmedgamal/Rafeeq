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
  // 23 Dec 2026 (Ahmed): the app is on Play, so the badge is a link and the site hands out the store first. The rule
  // this file holds is unchanged - the landing page carries no store URL or switch of its own, the address lives in
  // config and the dashboard's published value still wins. What changed is the mechanism: the badge reads the
  // published URL and falls back to that one constant, instead of rendering a dead «قريبًا» mark while the listing is
  // live. playSoonTop went with it: there is no soon state left to label.
  assert.ok(source.includes('const playHref = playStoreUrl || PLAY_STORE_URL'), 'the badge reads the published URL, and the constant only as a fallback')
  assert.equal(source.includes("tx('قريبًا على'"), false, 'no dead «soon» label is left while the app is on Play')
})
